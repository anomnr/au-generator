import { useCallback, useState } from 'react'
import { loadJSON, saveJSON } from './storage'
import { DEFAULT_SETTINGS, type Settings } from './types'

export function mergeSettings(s: Partial<Settings> | null | undefined): Settings {
  return {
    ...DEFAULT_SETTINGS,
    ...s,
    watermark: { ...DEFAULT_SETTINGS.watermark, ...(s?.watermark ?? {}) },
  }
}

/**
 * Pengaturan yang sama dengan editor (key localStorage "settings"),
 * tapi langsung disimpan tanpa debounce — dipakai homepage untuk toggle tema.
 */
export function useSharedSettings() {
  const [settings, setState] = useState<Settings>(() => mergeSettings(loadJSON<Partial<Settings>>('settings', {})))
  const setSettings = useCallback((next: Settings) => {
    setState(next)
    saveJSON('settings', next)
  }, [])
  return [settings, setSettings] as const
}

/** Key localStorage untuk waktu terakhir naskah diedit */
export const SCRIPT_UPDATED_KEY = 'script-updated'
