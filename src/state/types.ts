import type { ThemeName } from '../parser'

export interface Character {
  id: string
  /** Nama tampilan, dipakai juga untuk mencocokkan nama di naskah */
  name: string
  /** Username tanpa @ */
  username: string
  /** "idb:<id>" (foto tersimpan di IndexedDB), URL gambar, atau data URL (format lama) */
  avatar?: string
  /** Warna nama di chat grup */
  color: string
  verified: boolean
  /** true = "Aku", pemilik HP (dipakai untuk nama Aku/Saya/Anda di naskah) */
  self?: boolean
}

export type WatermarkPosition = 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left'

export interface Settings {
  theme: ThemeName
  scale: 1 | 2 | 3
  frame: boolean
  watermark: {
    enabled: boolean
    text: string
    position: WatermarkPosition
  }
}

/** Gambar yang di-upload user, dipanggil di naskah lewat namanya: [img: nama.jpg] */
export interface Asset {
  name: string
  dataUrl: string
}

export const DEFAULT_SETTINGS: Settings = {
  theme: 'light',
  scale: 2,
  frame: false,
  watermark: { enabled: true, text: 'AU • fiksi', position: 'bottom-right' },
}
