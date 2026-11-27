import { createContext, useContext, useMemo, useSyncExternalStore, type ReactNode } from 'react'
import type { ScreenKind, ThemeName } from '../parser'
import type { Asset, Character, Settings } from '../state/types'
import { colorForName, defaultUsername } from '../lib/util'
import { getUrlEntry, isUrl, subscribeImages } from '../lib/images'
import { getStored, isStoredReady, isStoredRef, storedId, subscribeStored } from '../lib/imageCache'

export interface ResolvedCharacter {
  name: string
  username: string
  avatar?: string
  color: string
  verified: boolean
  /** false = karakter otomatis (belum didaftarkan di panel) */
  registered: boolean
}

interface RenderEnv {
  settings: Settings
  findCharacter: (name: string) => ResolvedCharacter
  assets: Map<string, string>
}

const RenderContext = createContext<RenderEnv | null>(null)

/** Nama di naskah yang berarti pemilik HP */
export const SELF_NAMES = new Set(['aku', 'anda', 'saya', 'me'])
export const isSelfName = (name: string) => SELF_NAMES.has(name.trim().toLowerCase())

export function findCharacter(characters: Character[], name: string): Character | undefined {
  const key = name.trim().replace(/^@/, '').toLowerCase()
  if (SELF_NAMES.has(key)) {
    const self = characters.find((ch) => ch.self)
    if (self) return self
  }
  return characters.find((ch) => ch.name.trim().toLowerCase() === key || ch.username.toLowerCase() === key)
}

export function resolveCharacter(characters: Character[], name: string): ResolvedCharacter {
  const c = findCharacter(characters, name)
  if (c)
    return {
      name: c.name,
      username: c.username || defaultUsername(c.name),
      avatar: c.avatar || undefined,
      color: c.color || colorForName(c.name),
      verified: c.verified,
      registered: true,
    }
  const clean = name.trim() || '?'
  return { name: clean, username: defaultUsername(clean), color: colorForName(clean), verified: false, registered: false }
}

export function RenderProvider({
  settings,
  characters,
  assets,
  children,
}: {
  settings: Settings
  characters: Character[]
  assets: Asset[]
  children: ReactNode
}) {
  const value = useMemo<RenderEnv>(() => {
    const cache = new Map<string, ResolvedCharacter>()
    return {
      settings,
      assets: new Map(assets.map((a) => [a.name.toLowerCase(), a.dataUrl])),
      findCharacter: (name: string) => {
        const k = name.toLowerCase()
        let r = cache.get(k)
        if (!r) {
          r = resolveCharacter(characters, name)
          cache.set(k, r)
        }
        return r
      },
    }
  }, [settings, characters, assets])
  return <RenderContext.Provider value={value}>{children}</RenderContext.Provider>
}

export function useRenderEnv(): RenderEnv {
  const v = useContext(RenderContext)
  if (!v) throw new Error('RenderProvider belum dipasang')
  return v
}

export function useCharacter(name: string): ResolvedCharacter {
  return useRenderEnv().findCharacter(name)
}

export interface ImageState {
  /** src siap pakai (data URL bila memungkinkan) */
  src?: string
  status: 'none' | 'ok' | 'loading' | 'missing' | 'external'
  label: string
}

/**
 * Resolusi referensi gambar dari naskah:
 * 1. nama file yang di-upload di panel Gambar
 * 2. data URL
 * 3. URL http(s) (diambil & di-cache sebagai data URL)
 * selain itu → placeholder.
 */
export function useImage(ref?: string): ImageState {
  const { assets } = useRenderEnv()
  const r = ref?.trim() ?? ''
  const stored = isStoredRef(r)
  const asset = r && !stored ? assets.get(r.toLowerCase()) : undefined
  const needsFetch = !!r && !stored && !asset && isUrl(r)
  const entry = useSyncExternalStore(
    subscribeImages,
    () => (needsFetch ? getUrlEntry(r) : null),
    () => null,
  )
  // Foto profil di IndexedDB ("idb:<id>"), dimuat ke cache memori saat editor dibuka
  const storedSrc = useSyncExternalStore(
    subscribeStored,
    () => (stored ? (getStored(storedId(r)) ?? (isStoredReady() ? 'missing' : 'loading')) : null),
    () => null,
  )
  if (!r) return { status: 'none', label: '' }
  if (stored) {
    if (storedSrc === 'loading') return { status: 'loading', label: 'foto' }
    if (!storedSrc || storedSrc === 'missing') return { status: 'missing', label: 'foto' }
    return { src: storedSrc, status: 'ok', label: 'foto' }
  }
  const label = r.split(/[\\/]/).pop() || r
  if (asset) return { src: asset, status: 'ok', label }
  if (r.startsWith('data:')) return { src: r, status: 'ok', label: 'gambar' }
  if (!needsFetch) return { status: 'missing', label }
  if (entry?.status === 'ok') return { src: entry.dataUrl, status: 'ok', label }
  if (entry?.status === 'failed') return { src: r, status: 'external', label }
  return { status: 'loading', label }
}

// ---- Aksi ganti foto dari preview (hanya dipasang di editor) ----

export type PhotoTarget = { type: 'character'; name: string } | { type: 'group'; screenIndex: number }

/** null = tampilan statis (homepage, thumbnail): avatar tidak bisa diklik */
export const PhotoActionsContext = createContext<((target: PhotoTarget, anchor: HTMLElement) => void) | null>(null)

export const usePhotoActions = () => useContext(PhotoActionsContext)

// ---- Info layar yang sedang dirender (dipakai ScreenPage) ----

export interface ScreenSlot {
  index: number
  kind: ScreenKind
  title: string
  theme: ThemeName
}

export const ScreenSlotContext = createContext<ScreenSlot | null>(null)

export function useScreenSlot(): ScreenSlot {
  const v = useContext(ScreenSlotContext)
  if (!v) throw new Error('ScreenSlotContext belum dipasang')
  return v
}

export const useIsDark = () => useScreenSlot().theme === 'dark'
