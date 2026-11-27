/**
 * Resolver gambar dari URL.
 * Gambar eksternal diambil lewat fetch lalu diubah ke data URL, supaya saat
 * diekspor ke PNG tidak kena masalah CORS / gambar kosong.
 */

type Entry = { status: 'loading' } | { status: 'ok'; dataUrl: string } | { status: 'failed' }

const cache = new Map<string, Entry>()
const pending = new Map<string, Promise<void>>()
const listeners = new Set<() => void>()

const notify = () => listeners.forEach((l) => l())

export function subscribeImages(fn: () => void) {
  listeners.add(fn)
  return () => {
    listeners.delete(fn)
  }
}

export function isUrl(s: string) {
  return /^(https?:)?\/\//i.test(s)
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader()
    r.onload = () => resolve(r.result as string)
    r.onerror = () => reject(r.error)
    r.readAsDataURL(blob)
  })
}

export function getUrlEntry(url: string): Entry {
  const hit = cache.get(url)
  if (hit) return hit
  cache.set(url, { status: 'loading' })
  const p = fetch(url, { mode: 'cors' })
    .then((r) => {
      if (!r.ok) throw new Error(String(r.status))
      return r.blob()
    })
    .then((b) => {
      if (!b.type.startsWith('image/')) throw new Error('bukan gambar')
      return blobToDataUrl(b)
    })
    .then((dataUrl) => {
      cache.set(url, { status: 'ok', dataUrl })
    })
    .catch(() => {
      cache.set(url, { status: 'failed' })
    })
    .finally(() => {
      pending.delete(url)
      notify()
    })
  pending.set(url, p)
  return cache.get(url)!
}

/** Tunggu semua gambar URL yang sedang diambil */
export async function waitForPendingImages(timeoutMs = 15000) {
  const all = Promise.all([...pending.values()])
  await Promise.race([all, new Promise((r) => setTimeout(r, timeoutMs))])
}

export function hasFailedUrls(): boolean {
  for (const e of cache.values()) if (e.status === 'failed') return true
  return false
}
