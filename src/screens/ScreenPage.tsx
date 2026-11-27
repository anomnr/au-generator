import { createContext, useContext, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { Download } from 'lucide-react'
import { useRenderEnv, useScreenSlot } from './context'
import { SCREEN_H, SCREEN_W } from './common'
import { cx } from '../lib/util'
import type { WatermarkPosition } from '../state/types'

export const FRAME_PAD = 13

// ---- Konteks dari panel preview (aktif/klik/download) ----

export interface PreviewActions {
  activeIndex: number
  select: (screenIndex: number) => void
  download: (node: HTMLElement) => void
}

export const PreviewContext = createContext<PreviewActions | null>(null)

// ---------------------------------------------------------------------------

function Watermark({ text, position }: { text: string; position: WatermarkPosition }) {
  const pos: CSSProperties = {
    'bottom-right': { right: 14, bottom: 3 },
    'bottom-left': { left: 14, bottom: 3 },
    'top-right': { right: 12, top: 48 },
    'top-left': { left: 12, top: 48 },
  }[position]
  return (
    <div
      className="pointer-events-none absolute z-50 rounded-full bg-black/35 px-2 py-[1px] text-[10px] font-semibold tracking-wide text-white/90"
      style={pos}
    >
      {text}
    </div>
  )
}

function PhoneFrame({ children }: { children: ReactNode }) {
  return (
    <div
      className="relative"
      style={{
        padding: FRAME_PAD,
        borderRadius: 62,
        background: 'linear-gradient(145deg, #2c2c2e 0%, #111113 45%, #232325 100%)',
        boxShadow: 'inset 0 0 0 1.5px #3a3a3c, inset 0 0 0 4px #0b0b0c',
      }}
    >
      {children}
      {/* kamera depan (punch-hole generik) */}
      <div
        className="absolute left-1/2 z-[60] -translate-x-1/2 rounded-full bg-black"
        style={{ top: FRAME_PAD + 13, width: 12, height: 12, boxShadow: 'inset 0 0 0 2px #1a1a2a' }}
      />
    </div>
  )
}

/** Mengecilkan isi secara visual agar muat di layar kecil (tanpa mengubah ukuran ekspor) */
function ScaledBox({ width, height, children }: { width: number; height: number; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(1)
  useLayoutEffect(() => {
    const parent = ref.current?.parentElement
    if (!parent) return
    const update = () => setScale(Math.min(1, parent.clientWidth / width))
    update()
    const ro = new ResizeObserver(update)
    ro.observe(parent)
    return () => ro.disconnect()
  }, [width])
  return (
    <div ref={ref} style={{ width: width * scale, height: height * scale }}>
      <div style={{ width, height, transform: `scale(${scale})`, transformOrigin: '0 0' }}>{children}</div>
    </div>
  )
}

export interface ScreenPageProps {
  page?: number
  total?: number
  className?: string
  style?: CSSProperties
  /** Layar non-HP (mis. narasi) tidak memakai frame */
  frameless?: boolean
  children: ReactNode
}

/**
 * Satu "layar" yang bisa diekspor menjadi PNG.
 * Elemen dengan atribut data-export-node adalah elemen yang dirender ke gambar.
 */
export function ScreenPage({ page = 0, total = 1, className, style, frameless, children }: ScreenPageProps) {
  const slot = useScreenSlot()
  const { settings } = useRenderEnv()
  const preview = useContext(PreviewContext)
  const nodeRef = useRef<HTMLDivElement>(null)
  const framed = settings.frame && !frameless
  const w = framed ? SCREEN_W + FRAME_PAD * 2 : SCREEN_W
  const h = framed ? SCREEN_H + FRAME_PAD * 2 : SCREEN_H

  const screen = (
    <div
      className={cx(
        'au-screen relative flex flex-col overflow-hidden',
        slot.theme === 'dark' && 'dark',
        framed && 'rounded-[49px]',
        className,
      )}
      style={{ width: SCREEN_W, height: SCREEN_H, ...style }}
    >
      {children}
      {settings.watermark.enabled && settings.watermark.text.trim() && (
        <Watermark text={settings.watermark.text.trim()} position={settings.watermark.position} />
      )}
    </div>
  )

  const node = (
    <div
      ref={nodeRef}
      data-export-node=""
      data-kind={slot.kind}
      data-screen={slot.index}
      data-page={page}
      style={{ width: w, height: h }}
    >
      {framed ? <PhoneFrame>{screen}</PhoneFrame> : screen}
    </div>
  )

  if (!preview) return node

  const active = preview.activeIndex === slot.index
  return (
    <div className="flex max-w-full flex-col gap-2" style={{ width: w }} data-screen-card={slot.index}>
      <div className="flex items-center justify-between gap-2 px-1 text-xs">
        <button
          type="button"
          onClick={() => preview.select(slot.index)}
          className={cx('min-w-0 truncate text-left font-medium', active ? 'text-violet-300' : 'text-zinc-400')}
          title="Pilih layar ini"
        >
          <span className="mr-1.5 rounded bg-zinc-800 px-1.5 py-0.5 font-mono text-[10px] text-zinc-300">
            {String(slot.index + 1).padStart(2, '0')}
          </span>
          {slot.title}
          {total > 1 && <span className="text-zinc-500"> · hal {page + 1}/{total}</span>}
        </button>
        <button
          type="button"
          onClick={() => nodeRef.current && preview.download(nodeRef.current)}
          className="flex shrink-0 items-center gap-1 rounded-md bg-zinc-800 px-2 py-1 text-zinc-200 hover:bg-zinc-700"
          title="Download PNG layar ini"
        >
          <Download size={13} /> PNG
        </button>
      </div>
      <div
        onClick={() => preview.select(slot.index)}
        className={cx(
          'cursor-pointer rounded-[14px] p-0 outline-offset-4 transition-[outline-color]',
          active ? 'outline-2 outline-violet-500' : 'outline-2 outline-transparent hover:outline-zinc-700',
        )}
        style={{ outlineStyle: 'solid' }}
      >
        <ScaledBox width={w} height={h}>
          {node}
        </ScaledBox>
      </div>
    </div>
  )
}
