/**
 * Cache gambar tersimpan (foto profil) di memori.
 *
 * Foto profil disimpan di IndexedDB (lihat src/state/imageStore.ts) dan dirujuk
 * dari data karakter lewat referensi "idb:<id>". Modul ini sengaja tidak
 * bergantung pada IndexedDB supaya komponen layar tetap ringan dan bisa dites.
 */

export const STORED_PREFIX = 'idb:'

export const isStoredRef = (ref: string | undefined): boolean => !!ref && ref.startsWith(STORED_PREFIX)
export const storedId = (ref: string) => ref.slice(STORED_PREFIX.length)
export const storedRef = (id: string) => STORED_PREFIX + id

const images = new Map<string, string>()
const listeners = new Set<() => void>()
let ready = false
let resolveReady: () => void = () => {}
const readyPromise = new Promise<void>((r) => (resolveReady = r))

const emit = () => listeners.forEach((l) => l())

export function subscribeStored(fn: () => void) {
  listeners.add(fn)
  return () => {
    listeners.delete(fn)
  }
}

export function getStored(id: string): string | undefined {
  return images.get(id)
}

export function setStored(id: string, dataUrl: string) {
  images.set(id, dataUrl)
  emit()
}

export function deleteStored(id: string) {
  if (images.delete(id)) emit()
}

export function allStored(): Map<string, string> {
  return new Map(images)
}

/** Tandai cache sudah terisi dari IndexedDB (atau gagal dimuat) */
export function markStoredReady() {
  if (ready) return
  ready = true
  resolveReady()
  emit()
}

export const isStoredReady = () => ready

/** Tunggu cache terisi (dipakai sebelum ekspor) */
export function whenStoredReady(timeoutMs = 8000): Promise<void> {
  return Promise.race([readyPromise, new Promise<void>((r) => setTimeout(r, timeoutMs))])
}
