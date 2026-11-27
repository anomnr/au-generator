import { useCallback, useEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react'
import type { Asset, Character } from './types'
import { loadJSON, saveJSON } from './storage'
import { ensureImageStore, loadAssets, saveAssets, storageErrorMessage } from './imageStore'

/**
 * Gambar panel Gambar, disimpan di IndexedDB. Saat pertama dibuka, gambar & foto
 * profil lama di localStorage dipindah otomatis (lihat imageStore.migrateLegacyImages).
 */
export function useImageLibrary(
  setCharacters: Dispatch<SetStateAction<Character[]>>,
  onError: (message: string) => void,
) {
  const [assets, setAssetsState] = useState<Asset[]>([])
  const [status, setStatus] = useState<'loading' | 'idb' | 'local'>('loading')
  const dirty = useRef(false)
  const errRef = useRef(onError)
  errRef.current = onError

  useEffect(() => {
    let alive = true
    ensureImageStore()
      .then(async (st) => {
        // Foto profil lama (data URL) → referensi IndexedDB
        if (st.avatarRefs.size)
          setCharacters((cs) =>
            cs.map((c) => (c.avatar && st.avatarRefs.has(c.avatar) ? { ...c, avatar: st.avatarRefs.get(c.avatar) } : c)),
          )
        let loaded: Asset[]
        if (st.persistent) loaded = (await loadAssets()) ?? []
        else {
          loaded = loadJSON<Asset[]>('assets', [])
          errRef.current('Browser ini tidak mengizinkan IndexedDB, jadi gambar disimpan di penyimpanan kecil (±5 MB). Ekspor proyek secara berkala sebagai cadangan.')
        }
        if (!alive) return
        // Kalau user sudah sempat menambah gambar sebelum selesai dimuat, gabungkan
        setAssetsState((prev) => (dirty.current ? [...loaded.filter((a) => !prev.some((p) => p.name === a.name)), ...prev] : loaded))
        setStatus(st.persistent ? 'idb' : 'local')
      })
      .catch((err) => {
        console.error(err)
        if (alive) setStatus('local')
      })
    return () => {
      alive = false
    }
  }, [setCharacters])

  // Simpan setiap kali berubah (setelah selesai dimuat)
  const latest = useRef(assets)
  latest.current = assets
  const pending = useRef(false)
  const persist = useCallback(async (value: Asset[], mode: 'idb' | 'local') => {
    pending.current = false
    if (mode === 'local') {
      const err = saveJSON('assets', value)
      if (err) errRef.current(err)
      return
    }
    try {
      await saveAssets(value)
    } catch (err) {
      errRef.current(storageErrorMessage(err))
    }
  }, [])

  useEffect(() => {
    if (status === 'loading' || !dirty.current) return
    pending.current = true
    const t = setTimeout(() => persist(assets, status), 250)
    return () => clearTimeout(t)
  }, [assets, status, persist])

  useEffect(() => {
    const flush = () => {
      if (pending.current && status !== 'loading') persist(latest.current, status)
    }
    window.addEventListener('pagehide', flush)
    return () => {
      window.removeEventListener('pagehide', flush)
      flush()
    }
  }, [status, persist])

  const setAssets = useCallback<Dispatch<SetStateAction<Asset[]>>>((next) => {
    dirty.current = true
    setAssetsState(next)
  }, [])

  return { assets, setAssets, ready: status !== 'loading', persistent: status === 'idb' }
}
