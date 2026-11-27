import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { Screen, ThemeName } from '../parser'
import { RenderProvider } from '../screens/context'
import { ScreenRenderer } from '../screens/ScreenRenderer'
import { SCREEN_H, SCREEN_W } from '../screens/common'
import { DEFAULT_SETTINGS, type Asset, type Character, type Settings } from '../state/types'
import { cx } from '../lib/util'

/** Render asli (bukan gambar) tanpa watermark/frame; karakter/aset opsional (default kosong) */
export function ThumbnailEnv({
  theme,
  characters = EMPTY,
  assets = EMPTY,
  children,
}: {
  theme: ThemeName
  characters?: Character[]
  assets?: Asset[]
  children: ReactNode
}) {
  const settings = useMemo<Settings>(
    () => ({ ...DEFAULT_SETTINGS, theme, frame: false, watermark: { ...DEFAULT_SETTINGS.watermark, enabled: false } }),
    [theme],
  )
  return (
    <RenderProvider settings={settings} characters={characters} assets={assets}>
      {children}
    </RenderProvider>
  )
}
const EMPTY: never[] = []

/** Hook: true setelah elemen pernah masuk viewport (untuk lazy-render) */
export function useSeen<T extends Element>(rootMargin = '300px') {
  const ref = useRef<T>(null)
  const [seen, setSeen] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el || seen) return
    if (typeof IntersectionObserver === 'undefined') {
      setSeen(true)
      return
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setSeen(true)
          io.disconnect()
        }
      },
      { rootMargin },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [seen, rootMargin])
  return [ref, seen] as const
}

interface Props {
  /** Layar hasil parser; hanya halaman pertamanya yang terlihat */
  screen: Screen
  /** Lebar tampilan (px); tinggi mengikuti rasio 390×844 */
  width: number
  theme: ThemeName
  /** Teks alternatif untuk pembaca layar */
  label: string
  lazy?: boolean
  className?: string
  /** Karakter contoh (mis. dengan foto) untuk demo */
  characters?: Character[]
  assets?: Asset[]
}

/**
 * Thumbnail layar memakai parser + komponen layar asli, diperkecil dengan CSS transform.
 */
export function ScreenThumbnail({ screen, width, theme, label, lazy = true, className, characters, assets }: Props) {
  const scale = width / SCREEN_W
  const height = Math.round(SCREEN_H * scale)
  const [ref, seen] = useSeen<HTMLDivElement>()
  const show = !lazy || seen
  return (
    <div
      ref={ref}
      role="img"
      aria-label={label}
      className={cx('relative shrink-0 overflow-hidden', className)}
      style={{ width, height }}
    >
      {show ? (
        <div
          aria-hidden
          inert
          className="pointer-events-none absolute left-0 top-0 select-none"
          style={{ width: SCREEN_W, height: SCREEN_H, transform: `scale(${scale})`, transformOrigin: '0 0' }}
        >
          <ThumbnailEnv theme={theme} characters={characters} assets={assets}>
            <ScreenRenderer screen={screen} index={0} />
          </ThumbnailEnv>
        </div>
      ) : (
        <div className="absolute inset-0 animate-pulse bg-zinc-500/10 motion-reduce:animate-none" />
      )}
    </div>
  )
}
