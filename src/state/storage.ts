import { useEffect, useRef, useState } from 'react'

const PREFIX = 'au-generator:'

export function loadJSON<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(PREFIX + key)
    if (raw == null) return fallback
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

/** Mengembalikan pesan error jika gagal (mis. penyimpanan penuh) */
export function saveJSON(key: string, value: unknown): string | null {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value))
    return null
  } catch (err) {
    const e = err as DOMException
    if (e?.name === 'QuotaExceededError' || e?.code === 22) {
      return 'Penyimpanan browser penuh. Hapus beberapa gambar/foto atau pakai URL gambar.'
    }
    return 'Gagal menyimpan ke localStorage.'
  }
}

/**
 * State yang otomatis tersimpan ke localStorage (debounce).
 * `onError` dipanggil kalau penyimpanan gagal.
 */
export function usePersistentState<T>(
  key: string,
  initial: T | (() => T),
  onError?: (message: string) => void,
  delay = 400,
) {
  const [value, setValue] = useState<T>(() =>
    loadJSON<T>(key, typeof initial === 'function' ? (initial as () => T)() : initial),
  )
  const errRef = useRef(onError)
  errRef.current = onError
  const first = useRef(true)

  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    const t = setTimeout(() => {
      const err = saveJSON(key, value)
      if (err) errRef.current?.(err)
    }, delay)
    return () => clearTimeout(t)
  }, [key, value, delay])

  return [value, setValue] as const
}
