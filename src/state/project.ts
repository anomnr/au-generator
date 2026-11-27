/**
 * Ekspor / impor proyek sebagai .zip: naskah + karakter + semua gambar (+ pengaturan).
 *
 * Isi zip:
 *   naskah.txt          naskah apa adanya
 *   proyek.json         karakter, daftar gambar, pengaturan
 *   foto/<id>.<ext>     foto profil (referensi "idb:<id>" di data karakter)
 *   gambar/<n>-<nama>   gambar panel Gambar (nama aslinya ada di proyek.json)
 *   BACA-AKU.txt        petunjuk singkat
 *
 * Modul ini murni (tanpa DOM/IndexedDB) supaya bisa dites di Node.
 */
import JSZip from 'jszip'
import type { Asset, Character, Settings } from './types'
import { isStoredRef, storedId } from '../lib/imageCache'
import { MIME_EXT } from '../lib/photo'

export const PROJECT_APP = 'au-generator'
export const PROJECT_VERSION = 1

export interface ProjectData {
  script: string
  characters: Character[]
  assets: Asset[]
  /** Foto profil: id → data URL (untuk karakter yang avatarnya "idb:<id>") */
  images: Record<string, string>
  settings?: Settings
}

interface ProjectJson {
  app: typeof PROJECT_APP
  version: number
  exportedAt: string
  characters: Character[]
  assets: { name: string; file: string }[]
  photos: { id: string; file: string }[]
  settings?: Settings
}

// ---------------------------------------------------------------------------
// data URL ↔ bytes
// ---------------------------------------------------------------------------

export function dataUrlToBytes(dataUrl: string): { mime: string; bytes: Uint8Array } {
  const m = /^data:([^;,]*)((?:;[^;,]*)*?)(;base64)?,(.*)$/s.exec(dataUrl)
  if (!m) throw new Error('Data gambar rusak')
  const mime = m[1] || 'application/octet-stream'
  if (m[3]) {
    const bin = atob(m[4])
    const bytes = new Uint8Array(bin.length)
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
    return { mime, bytes }
  }
  return { mime, bytes: new TextEncoder().encode(decodeURIComponent(m[4])) }
}

export function bytesToDataUrl(bytes: Uint8Array, mime: string): string {
  let bin = ''
  const CHUNK = 0x8000
  for (let i = 0; i < bytes.length; i += CHUNK) bin += String.fromCharCode(...bytes.subarray(i, i + CHUNK))
  return `data:${mime};base64,${btoa(bin)}`
}

const EXT_MIME: Record<string, string> = Object.fromEntries(
  Object.entries(MIME_EXT).map(([mime, ext]) => [ext, mime]),
)
EXT_MIME.jpeg = 'image/jpeg'

const extOfMime = (mime: string) => MIME_EXT[mime] ?? 'bin'
const mimeOfPath = (path: string) => EXT_MIME[path.split('.').pop()?.toLowerCase() ?? ''] ?? 'application/octet-stream'
const safeName = (s: string) => s.replace(/[\\/:*?"<>|\u0000-\u001f]+/g, '-').slice(0, 80) || 'gambar'

// ---------------------------------------------------------------------------
// Ekspor
// ---------------------------------------------------------------------------

export async function buildProjectZip(p: ProjectData, now = new Date()): Promise<Uint8Array> {
  const zip = new JSZip()
  zip.file('naskah.txt', p.script)

  const photos: ProjectJson['photos'] = []
  const usedIds = new Set<string>()
  const addPhoto = (id: string, dataUrl: string) => {
    const { mime, bytes } = dataUrlToBytes(dataUrl)
    const file = `foto/${id}.${extOfMime(mime)}`
    zip.file(file, bytes)
    photos.push({ id, file })
    usedIds.add(id)
  }

  // Foto lama yang masih berupa data URL ikut dijadikan file juga
  let legacy = 0
  const characters = p.characters.map((c) => {
    if (isStoredRef(c.avatar)) {
      const id = storedId(c.avatar!)
      const url = p.images[id]
      if (url && !usedIds.has(id)) addPhoto(id, url)
      return url ? c : { ...c, avatar: undefined }
    }
    if (c.avatar?.startsWith('data:')) {
      const id = `lama${++legacy}`
      addPhoto(id, c.avatar)
      return { ...c, avatar: `idb:${id}` }
    }
    return c
  })

  const assets = p.assets.map((a, i) => {
    const { mime, bytes } = dataUrlToBytes(a.dataUrl)
    const base = safeName(a.name)
    const file = `gambar/${String(i + 1).padStart(3, '0')}-${/\.[a-z0-9]+$/i.test(base) ? base : `${base}.${extOfMime(mime)}`}`
    zip.file(file, bytes)
    return { name: a.name, file }
  })

  const json: ProjectJson = {
    app: PROJECT_APP,
    version: PROJECT_VERSION,
    exportedAt: now.toISOString(),
    characters,
    assets,
    photos,
    settings: p.settings,
  }
  zip.file('proyek.json', JSON.stringify(json, null, 2))
  zip.file(
    'BACA-AKU.txt',
    'Cadangan proyek AU Generator.\n\nUntuk membuka lagi: buka editor AU Generator → panel Karakter → "Impor proyek", lalu pilih file .zip ini.\n' +
      'naskah.txt bisa juga dibuka dan disalin manual.\n',
  )
  return zip.generateAsync({ type: 'uint8array', compression: 'DEFLATE', compressionOptions: { level: 6 } })
}

// ---------------------------------------------------------------------------
// Impor
// ---------------------------------------------------------------------------

export class ProjectError extends Error {}

export async function readProjectZip(data: Uint8Array | ArrayBuffer | Blob): Promise<ProjectData> {
  let zip: JSZip
  try {
    zip = await JSZip.loadAsync(data)
  } catch {
    throw new ProjectError('File ini bukan .zip yang valid.')
  }
  const jsonFile = zip.file('proyek.json')
  const scriptFile = zip.file('naskah.txt')
  if (!jsonFile || !scriptFile) throw new ProjectError('Zip ini bukan ekspor proyek AU Generator (proyek.json / naskah.txt tidak ada).')

  let json: ProjectJson
  try {
    json = JSON.parse(await jsonFile.async('string'))
  } catch {
    throw new ProjectError('proyek.json rusak.')
  }
  if (json.app !== PROJECT_APP) throw new ProjectError('Zip ini bukan ekspor proyek AU Generator.')
  if (json.version > PROJECT_VERSION) throw new ProjectError('Proyek ini dibuat versi AU Generator yang lebih baru. Muat ulang halaman lalu coba lagi.')

  const readImage = async (path: string): Promise<string | undefined> => {
    const f = zip.file(path)
    if (!f) return undefined
    return bytesToDataUrl(await f.async('uint8array'), mimeOfPath(path))
  }

  const images: Record<string, string> = {}
  for (const ph of json.photos ?? []) {
    const url = await readImage(ph.file)
    if (url) images[ph.id] = url
  }
  const assets: Asset[] = []
  for (const a of json.assets ?? []) {
    const url = await readImage(a.file)
    if (url) assets.push({ name: a.name, dataUrl: url })
  }
  const characters = (Array.isArray(json.characters) ? json.characters : []).map((c) =>
    isStoredRef(c.avatar) && !images[storedId(c.avatar!)] ? { ...c, avatar: undefined } : c,
  )

  return {
    script: (await scriptFile.async('string')).replace(/\r\n?/g, '\n'),
    characters,
    assets,
    images,
    settings: json.settings,
  }
}

export function projectFileName(script: string, now = new Date()): string {
  const first = /^\s*\[[^:\]]+:\s*([^|\]]+)/m.exec(script)?.[1]?.trim() ?? 'proyek'
  const slug = first
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 30)
  return `au-proyek-${slug || 'proyek'}-${now.toISOString().slice(0, 10)}.zip`
}
