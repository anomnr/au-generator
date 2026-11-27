import 'fake-indexeddb/auto'
import { IDBFactory } from 'fake-indexeddb'
import { beforeEach, describe, expect, it } from 'vitest'
import {
  collectGarbage,
  ensureImageStore,
  isQuotaError,
  loadAssets,
  loadImages,
  migrateLegacyImages,
  resetImageStoreForTests,
  saveAssets,
  saveImage,
  STORAGE_FULL_MESSAGE,
  storageErrorMessage,
} from './imageStore'
import { getStored, isStoredRef, storedId } from '../lib/imageCache'
import type { Asset, Character } from './types'

const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=='
const JPG = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA='

function memoryStorage(init: Record<string, string> = {}) {
  const m = new Map(Object.entries(init))
  return {
    getItem: (k: string) => (m.has(k) ? m.get(k)! : null),
    setItem: (k: string, v: string) => void m.set(k, String(v)),
    removeItem: (k: string) => void m.delete(k),
    dump: () => Object.fromEntries(m),
  }
}

const char = (name: string, avatar?: string): Character => ({
  id: name.toLowerCase(),
  name,
  username: name.toLowerCase(),
  color: '#ff0000',
  verified: false,
  avatar,
})

beforeEach(() => {
  // Database baru yang kosong untuk setiap test
  globalThis.indexedDB = new IDBFactory()
  resetImageStoreForTests()
})

describe('simpan & muat dari IndexedDB', () => {
  it('foto profil tersimpan dan bisa dimuat lagi', async () => {
    const ref = await saveImage(PNG)
    expect(isStoredRef(ref)).toBe(true)
    // langsung tersedia di cache memori
    expect(getStored(storedId(ref))).toBe(PNG)

    resetImageStoreForTests() // seolah halaman dibuka ulang
    const all = await loadImages()
    expect(all.get(storedId(ref))).toBe(PNG)
  })

  it('gambar panel Gambar tersimpan apa adanya', async () => {
    const assets: Asset[] = [
      { name: 'dapur.jpg', dataUrl: JPG },
      { name: 'kosan.png', dataUrl: PNG },
    ]
    expect(await loadAssets()).toBeUndefined()
    await saveAssets(assets)
    resetImageStoreForTests()
    expect(await loadAssets()).toEqual(assets)
  })

  it('foto yang tidak dipakai karakter mana pun dibersihkan', async () => {
    const used = await saveImage(PNG)
    const unused = await saveImage(JPG)
    const removed = await collectGarbage([char('Raka', used), char('Sena', 'https://contoh.com/a.jpg')], await loadImages())
    expect(removed).toEqual([storedId(unused)])
    const left = await loadImages()
    expect([...left.keys()]).toEqual([storedId(used)])
  })
})

describe('migrasi dari localStorage', () => {
  it('memindah gambar & foto profil lama tanpa ada yang hilang', async () => {
    const legacyAssets: Asset[] = [
      { name: 'dapur.jpg', dataUrl: JPG },
      { name: 'story-sena.jpg', dataUrl: PNG },
    ]
    const legacyChars = [char('Raka', PNG), char('Sena', JPG), char('Bima', 'https://contoh.com/bima.jpg'), char('Dimas')]
    const ls = memoryStorage({
      'au-generator:assets': JSON.stringify(legacyAssets),
      'au-generator:characters': JSON.stringify(legacyChars),
      'au-generator:script': '[chat: Kosan]\nRaka: halo',
    })

    const res = await migrateLegacyImages(ls)
    expect(res.assets).toBe(2)
    expect(res.avatars.size).toBe(2)

    // gambar pindah ke IndexedDB, key lama dihapus
    expect(await loadAssets()).toEqual(legacyAssets)
    expect(ls.getItem('au-generator:assets')).toBeNull()

    // karakter sekarang merujuk ke IndexedDB, foto lain tidak berubah
    const chars: Character[] = JSON.parse(ls.getItem('au-generator:characters')!)
    expect(chars.map((c) => c.name)).toEqual(['Raka', 'Sena', 'Bima', 'Dimas'])
    expect(isStoredRef(chars[0].avatar)).toBe(true)
    expect(isStoredRef(chars[1].avatar)).toBe(true)
    expect(chars[2].avatar).toBe('https://contoh.com/bima.jpg')
    expect(chars[3].avatar).toBeUndefined()
    const images = await loadImages()
    expect(images.get(storedId(chars[0].avatar!))).toBe(PNG)
    expect(images.get(storedId(chars[1].avatar!))).toBe(JPG)

    // naskah tidak disentuh
    expect(ls.getItem('au-generator:script')).toBe('[chat: Kosan]\nRaka: halo')
  })

  it('aman dijalankan berkali-kali dan tidak menimpa gambar yang sudah ada', async () => {
    await saveAssets([{ name: 'dapur.jpg', dataUrl: PNG }])
    const ls = memoryStorage({
      'au-generator:assets': JSON.stringify([
        { name: 'dapur.jpg', dataUrl: JPG },
        { name: 'baru.jpg', dataUrl: JPG },
      ]),
    })
    await migrateLegacyImages(ls)
    await migrateLegacyImages(ls)
    expect(await loadAssets()).toEqual([
      { name: 'dapur.jpg', dataUrl: PNG },
      { name: 'baru.jpg', dataUrl: JPG },
    ])
  })

  it('ensureImageStore memigrasi lalu mengisi cache foto', async () => {
    const ls = memoryStorage({ 'au-generator:characters': JSON.stringify([char('Raka', PNG)]) })
    const st = await ensureImageStore(ls)
    expect(st.persistent).toBe(true)
    const ref = st.avatarRefs.get(PNG)!
    expect(getStored(storedId(ref))).toBe(PNG)
  })

  it('kalau IndexedDB gagal, data lama tetap utuh', async () => {
    // @ts-expect-error: simulasikan browser tanpa IndexedDB
    delete globalThis.indexedDB
    const raw = JSON.stringify([char('Raka', PNG)])
    const ls = memoryStorage({ 'au-generator:characters': raw, 'au-generator:assets': '[{"name":"a.jpg","dataUrl":"x"}]' })
    const st = await ensureImageStore(ls)
    expect(st.persistent).toBe(false)
    expect(ls.getItem('au-generator:characters')).toBe(raw)
    expect(ls.getItem('au-generator:assets')).not.toBeNull()
  })
})

describe('pesan error penyimpanan', () => {
  it('penyimpanan penuh dikenali dan diberi pesan jelas', () => {
    const err = new DOMException('penuh', 'QuotaExceededError')
    expect(isQuotaError(err)).toBe(true)
    expect(storageErrorMessage(err)).toBe(STORAGE_FULL_MESSAGE)
    expect(storageErrorMessage(new Error('lain'))).not.toBe(STORAGE_FULL_MESSAGE)
  })
})
