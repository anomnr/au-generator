/**
 * Penyimpanan gambar di IndexedDB (lewat idb-keyval).
 *
 * localStorage hanya muat ±5 MB, jadi semua gambar dipindah ke sini:
 * - foto profil & foto grup  → key "img:<id>"  (data URL), dirujuk karakter lewat "idb:<id>"
 * - gambar panel Gambar       → key "assets"    (Asset[])
 * Naskah, data karakter (tanpa gambar), dan pengaturan tetap di localStorage.
 *
 * Kalau IndexedDB tidak tersedia (mis. mode privat browser lama), aplikasi jatuh
 * ke perilaku lama: gambar disimpan sebagai data URL di localStorage.
 */
import { createStore, del, delMany, get, getMany, keys, set, type UseStore } from 'idb-keyval'
import type { Asset, Character } from './types'
import { isStoredRef, markStoredReady, setStored, storedId, storedRef } from '../lib/imageCache'

const DB_NAME = 'au-generator'
const STORE_NAME = 'data'
const IMG_PREFIX = 'img:'
const ASSETS_KEY = 'assets'
/** Prefix key localStorage (sama dengan src/state/storage.ts) */
const LS_PREFIX = 'au-generator:'

let store: UseStore | null = null
function idb(): UseStore {
  if (typeof indexedDB === 'undefined') throw new Error('IndexedDB tidak tersedia')
  return (store ??= createStore(DB_NAME, STORE_NAME))
}

/** Khusus test: buang koneksi & hasil inisialisasi yang di-cache */
export function resetImageStoreForTests() {
  store = null
  initPromise = null
}

export function newImageId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8)
}

// ---------------------------------------------------------------------------
// Pesan error
// ---------------------------------------------------------------------------

export const STORAGE_FULL_MESSAGE =
  'Penyimpanan browser penuh, gambar tidak tersimpan. Hapus gambar yang tidak dipakai di panel Gambar, atau ekspor proyek sebagai cadangan lalu hapus sebagian.'

export function isQuotaError(err: unknown): boolean {
  const e = err as { name?: string; code?: number; inner?: { name?: string } } | null
  return (
    e?.name === 'QuotaExceededError' ||
    e?.code === 22 ||
    e?.inner?.name === 'QuotaExceededError' ||
    // Firefox
    e?.name === 'NS_ERROR_DOM_QUOTA_REACHED'
  )
}

export function storageErrorMessage(err: unknown): string {
  return isQuotaError(err) ? STORAGE_FULL_MESSAGE : 'Gagal menyimpan gambar di browser. Coba lagi, atau ekspor proyek sebagai cadangan.'
}

/** Minta browser tidak menghapus data otomatis saat ruang menipis (sekali saja) */
let persistAsked = false
function requestPersist() {
  if (persistAsked) return
  persistAsked = true
  navigatorStorage()?.persist?.().catch(() => {})
}
function navigatorStorage(): StorageManager | undefined {
  return typeof navigator !== 'undefined' ? navigator.storage : undefined
}

// ---------------------------------------------------------------------------
// Operasi dasar
// ---------------------------------------------------------------------------

/** Simpan gambar, kembalikan referensi "idb:<id>" */
export async function saveImage(dataUrl: string, id = newImageId()): Promise<string> {
  await set(IMG_PREFIX + id, dataUrl, idb())
  setStored(id, dataUrl)
  requestPersist()
  return storedRef(id)
}

export async function loadImages(): Promise<Map<string, string>> {
  const s = idb()
  const ks = (await keys<IDBValidKey>(s)).filter((k): k is string => typeof k === 'string' && k.startsWith(IMG_PREFIX))
  const vals = await getMany<string>(ks, s)
  const out = new Map<string, string>()
  ks.forEach((k, i) => {
    const v = vals[i]
    if (typeof v === 'string') out.set(k.slice(IMG_PREFIX.length), v)
  })
  return out
}

export async function deleteImages(ids: string[]) {
  if (ids.length) await delMany(ids.map((id) => IMG_PREFIX + id), idb())
}

export async function loadAssets(): Promise<Asset[] | undefined> {
  const v = await get<Asset[]>(ASSETS_KEY, idb())
  return Array.isArray(v) ? v.filter(isAsset) : undefined
}

export async function saveAssets(assets: Asset[]) {
  await set(ASSETS_KEY, assets, idb())
  if (assets.length) requestPersist()
}

export async function clearAssets() {
  await del(ASSETS_KEY, idb())
}

function isAsset(a: unknown): a is Asset {
  const x = a as Asset
  return !!x && typeof x.name === 'string' && typeof x.dataUrl === 'string'
}

// ---------------------------------------------------------------------------
// Migrasi dari localStorage
// ---------------------------------------------------------------------------

export type LegacyStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

export interface MigrationResult {
  /** Jumlah gambar panel Gambar yang dipindah */
  assets: number
  /** data URL lama → referensi "idb:<id>" baru (untuk foto profil) */
  avatars: Map<string, string>
}

function readLegacy<T>(ls: LegacyStorage, key: string): T | undefined {
  try {
    const raw = ls.getItem(LS_PREFIX + key)
    return raw == null ? undefined : (JSON.parse(raw) as T)
  } catch {
    return undefined
  }
}

/**
 * Pindahkan gambar lama dari localStorage ke IndexedDB. Data lama baru dihapus /
 * diganti setelah penulisan ke IndexedDB berhasil, jadi kalau gagal di tengah
 * jalan tidak ada yang hilang (migrasi dicoba lagi saat halaman dibuka lagi).
 */
export async function migrateLegacyImages(ls: LegacyStorage): Promise<MigrationResult> {
  const result: MigrationResult = { assets: 0, avatars: new Map() }

  const legacyAssets = readLegacy<unknown[]>(ls, 'assets')
  if (Array.isArray(legacyAssets)) {
    const incoming = legacyAssets.filter(isAsset)
    if (incoming.length) {
      const current = (await loadAssets()) ?? []
      const names = new Set(current.map((a) => a.name))
      const merged = [...current, ...incoming.filter((a) => !names.has(a.name))]
      await saveAssets(merged)
      result.assets = incoming.length
    }
    ls.removeItem(LS_PREFIX + 'assets')
  }

  const chars = readLegacy<Character[]>(ls, 'characters')
  if (Array.isArray(chars)) {
    let changed = false
    const next: Character[] = []
    for (const c of chars) {
      if (c?.avatar?.startsWith('data:')) {
        const ref = result.avatars.get(c.avatar) ?? (await saveImage(c.avatar))
        result.avatars.set(c.avatar, ref)
        next.push({ ...c, avatar: ref })
        changed = true
      } else next.push(c)
    }
    if (changed) ls.setItem(LS_PREFIX + 'characters', JSON.stringify(next))
  }
  return result
}

/** Hapus foto yang tidak lagi dipakai karakter mana pun */
export async function collectGarbage(characters: Character[], images: Map<string, string>): Promise<string[]> {
  const used = new Set(characters.filter((c) => isStoredRef(c.avatar)).map((c) => storedId(c.avatar!)))
  const unused = [...images.keys()].filter((id) => !used.has(id))
  await deleteImages(unused)
  return unused
}

// ---------------------------------------------------------------------------
// Inisialisasi (sekali per sesi)
// ---------------------------------------------------------------------------

export interface ImageStoreState {
  /** false = IndexedDB tidak bisa dipakai, gambar disimpan cara lama */
  persistent: boolean
  /** Hasil migrasi foto profil: data URL lama → "idb:<id>" */
  avatarRefs: Map<string, string>
}

let initPromise: Promise<ImageStoreState> | null = null

export function ensureImageStore(ls: LegacyStorage = localStorage): Promise<ImageStoreState> {
  return (initPromise ??= init(ls))
}

async function init(ls: LegacyStorage): Promise<ImageStoreState> {
  try {
    const migration = await migrateLegacyImages(ls)
    const images = await loadImages()
    const chars = readLegacy<Character[]>(ls, 'characters') ?? []
    const removed = new Set(await collectGarbage(chars, images).catch(() => [] as string[]))
    for (const [id, url] of images) if (!removed.has(id)) setStored(id, url)
    markStoredReady()
    return { persistent: true, avatarRefs: migration.avatars }
  } catch (err) {
    console.warn('[au-generator] IndexedDB tidak bisa dipakai, gambar disimpan di localStorage', err)
    markStoredReady()
    return { persistent: false, avatarRefs: new Map() }
  }
}

/**
 * Simpan foto profil/grup. Di mode IndexedDB hasilnya "idb:<id>";
 * kalau IndexedDB tidak tersedia, data URL apa adanya (cara lama).
 */
export async function storeAvatar(dataUrl: string): Promise<string> {
  const st = await ensureImageStore()
  return st.persistent ? saveImage(dataUrl) : dataUrl
}
