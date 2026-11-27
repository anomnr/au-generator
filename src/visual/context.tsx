import { createContext, useContext } from 'react'
import type { Asset, Character } from '../state/types'

export interface ToastAction {
  label: string
  onClick: () => void
}

export interface VisualEnv {
  characters: Character[]
  setCharacters: (c: Character[]) => void
  assets: Asset[]
  setAssets: (a: Asset[]) => void
  notify: (msg: string, type?: 'info' | 'error', action?: ToastAction) => void
  /** Semua nama: karakter terdaftar + nama yang muncul di naskah */
  names: string[]
  /** Jam status bar default untuk layar baru */
  clock: string
}

export const VisualContext = createContext<VisualEnv | null>(null)

export function useVisual(): VisualEnv {
  const v = useContext(VisualContext)
  if (!v) throw new Error('VisualContext belum dipasang')
  return v
}
