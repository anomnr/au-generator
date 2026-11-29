import type { CSSProperties, HTMLAttributes, KeyboardEvent, MouseEvent, ReactNode } from 'react'
import { Camera, ImageIcon, Wifi } from 'lucide-react'
import { useCharacter, useImage, usePhotoActions, type PhotoTarget } from './context'
import { cx, hashString, initials } from '../lib/util'

export const SCREEN_W = 390
export const SCREEN_H = 844
export const STATUS_H = 44
export const HOME_H = 22

// ---------------------------------------------------------------------------
// Status bar
// ---------------------------------------------------------------------------

function SignalIcon({ color }: { color: string }) {
  return (
    <svg width="18" height="12" viewBox="0 0 18 12" fill={color} aria-hidden>
      <rect x="0" y="8" width="3" height="4" rx="1" />
      <rect x="5" y="5.5" width="3" height="6.5" rx="1" />
      <rect x="10" y="3" width="3" height="9" rx="1" />
      <rect x="15" y="0" width="3" height="12" rx="1" />
    </svg>
  )
}

function BatteryIcon({ color, level = 0.8 }: { color: string; level?: number }) {
  return (
    <svg width="27" height="13" viewBox="0 0 27 13" aria-hidden>
      <rect x="0.5" y="0.5" width="23" height="12" rx="3.5" fill="none" stroke={color} strokeOpacity="0.4" />
      <rect x="2" y="2" width={20 * level} height="9" rx="2" fill={color} />
      <path d="M25 4.5v4c.8-.3 1.5-1.1 1.5-2s-.7-1.7-1.5-2z" fill={color} fillOpacity="0.45" />
    </svg>
  )
}

/** Baterai tegak kecil ala status bar Android */
function AndroidBattery({ color }: { color: string }) {
  return (
    <svg width="9" height="15" viewBox="0 0 9 15" aria-hidden>
      <rect x="3" y="0" width="3" height="2" rx="0.5" fill={color} />
      <rect x="0" y="1.5" width="9" height="13.5" rx="1.5" fill={color} fillOpacity="0.35" />
      <rect x="0" y="4" width="9" height="11" rx="1.5" fill={color} />
    </svg>
  )
}

/** Sinyal segitiga ala Android */
function AndroidSignal({ color }: { color: string }) {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden>
      <path d="M14 0v14H0z" fill={color} />
    </svg>
  )
}

export function StatusBar({
  time,
  tone = 'dark',
  variant = 'ios',
  className,
  style,
}: {
  time: string
  /** warna ikon: 'dark' = ikon hitam (untuk latar terang) */
  tone?: 'dark' | 'light'
  /** gaya status bar: iOS (bawaan) atau Android */
  variant?: 'ios' | 'android'
  className?: string
  style?: CSSProperties
}) {
  const color = tone === 'dark' ? '#000000' : '#ffffff'
  if (variant === 'android')
    return (
      <div
        className={cx('relative z-10 flex shrink-0 items-center justify-between pl-6 pr-5', className)}
        style={{ height: STATUS_H, color, ...style }}
      >
        <span className="text-[15px] font-medium" style={{ fontFeatureSettings: '"tnum"' }}>
          {time}
        </span>
        <div className="flex items-center gap-[7px]">
          <Wifi size={16} strokeWidth={2.8} color={color} />
          <AndroidSignal color={color} />
          <AndroidBattery color={color} />
        </div>
      </div>
    )
  return (
    <div
      className={cx('relative z-10 flex shrink-0 items-center justify-between pl-9 pr-7', className)}
      style={{ height: STATUS_H, color, ...style }}
    >
      <span className="text-[16px] font-semibold tracking-tight" style={{ fontFeatureSettings: '"tnum"' }}>
        {time}
      </span>
      <div className="flex items-center gap-[6px]">
        <SignalIcon color={color} />
        <Wifi size={17} strokeWidth={2.6} color={color} />
        <BatteryIcon color={color} />
      </div>
    </div>
  )
}

export function HomeIndicator({
  tone = 'dark',
  variant = 'ios',
  className,
  style,
}: {
  tone?: 'dark' | 'light'
  /** Android: garis navigasi gestur yang lebih tipis & pendek */
  variant?: 'ios' | 'android'
  className?: string
  style?: CSSProperties
}) {
  const android = variant === 'android'
  return (
    <div className={cx('flex shrink-0 items-end justify-center', android ? 'pb-[8px]' : 'pb-[7px]', className)} style={{ height: HOME_H, ...style }}>
      <div
        className={cx('rounded-full', android ? 'h-[4px] w-[108px]' : 'h-[5px] w-[134px]')}
        style={{ background: tone === 'dark' ? '#000' : '#fff', opacity: tone === 'dark' ? 0.85 : 0.9 }}
      />
    </div>
  )
}

// ---------------------------------------------------------------------------
// Avatar
// ---------------------------------------------------------------------------

/**
 * Props agar sebuah gambar/avatar di preview bisa diklik untuk mengganti foto.
 * Di luar editor (homepage, thumbnail) konteksnya null → tidak ada efek apa pun.
 */
export function usePhotoTrigger(target: PhotoTarget, label: string): HTMLAttributes<HTMLElement> | null {
  const open = usePhotoActions()
  if (!open) return null
  const fire = (e: MouseEvent<HTMLElement> | KeyboardEvent<HTMLElement>) => {
    e.stopPropagation()
    e.preventDefault()
    open(target, e.currentTarget)
  }
  return {
    role: 'button',
    tabIndex: 0,
    title: label,
    'aria-label': label,
    onClick: fire,
    onKeyDown: (e) => {
      if (e.key === 'Enter' || e.key === ' ') fire(e)
    },
  }
}

/** Ikon kamera kecil di pojok avatar tanpa foto (muncul saat hover, tidak ikut ekspor) */
export function CameraHint({ size }: { size: number }) {
  const d = Math.max(14, Math.min(26, Math.round(size * 0.42)))
  return (
    <span
      data-export-ignore
      aria-hidden
      className="pointer-events-none absolute flex items-center justify-center rounded-full bg-zinc-900 text-white opacity-0 shadow ring-2 ring-white transition-opacity group-hover/photo:opacity-100 group-focus-visible/photo:opacity-100"
      style={{ width: d, height: d, right: -2, bottom: -2 }}
    >
      <Camera size={Math.round(d * 0.6)} strokeWidth={2.4} />
    </span>
  )
}

export function Avatar({
  name,
  size = 40,
  className,
  ring,
}: {
  name: string
  size?: number
  className?: string
  ring?: string
}) {
  const ch = useCharacter(name)
  const img = useImage(ch.avatar)
  const trigger = usePhotoTrigger({ type: 'character', name }, img.src ? `Ganti foto ${ch.name}` : `Pasang foto ${ch.name}`)
  const style: CSSProperties = {
    width: size,
    height: size,
    boxShadow: ring ? `0 0 0 2px ${ring}` : undefined,
    cursor: trigger ? 'pointer' : undefined,
  }
  if (img.src) {
    return (
      <img
        src={img.src}
        alt=""
        draggable={false}
        className={cx('shrink-0 rounded-full object-cover', className)}
        style={style}
        {...trigger}
      />
    )
  }
  return (
    <div
      className={cx(
        'flex shrink-0 select-none items-center justify-center rounded-full font-semibold text-white',
        trigger && 'group/photo relative outline-none',
        className,
      )}
      style={{
        ...style,
        background: `linear-gradient(135deg, ${ch.color}, ${shade(ch.color, -28)})`,
        fontSize: Math.round(size * 0.38),
      }}
      {...trigger}
    >
      {initials(ch.name)}
      {trigger && <CameraHint size={size} />}
    </div>
  )
}

/** Gelapkan/terangkan warna hex */
export function shade(hex: string, percent: number): string {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex)
  if (!m) return hex
  const num = parseInt(m[1], 16)
  const f = (c: number) => Math.max(0, Math.min(255, Math.round(c + (percent / 100) * (percent < 0 ? c : 255 - c))))
  const r = f(num >> 16)
  const g = f((num >> 8) & 0xff)
  const b = f(num & 0xff)
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, '0')}`
}

// ---------------------------------------------------------------------------
// Gambar dengan placeholder
// ---------------------------------------------------------------------------

const PLACEHOLDER_GRADIENTS = [
  ['#fbc2eb', '#a6c1ee'],
  ['#fdcbf1', '#e6dee9'],
  ['#a1c4fd', '#c2e9fb'],
  ['#d4fc79', '#96e6a1'],
  ['#ffecd2', '#fcb69f'],
  ['#cfd9df', '#e2ebf0'],
  ['#f6d365', '#fda085'],
  ['#84fab0', '#8fd3f4'],
]

export function placeholderGradient(seed: string) {
  const [a, b] = PLACEHOLDER_GRADIENTS[hashString(seed) % PLACEHOLDER_GRADIENTS.length]
  return `linear-gradient(135deg, ${a}, ${b})`
}

export function Img({
  src,
  className,
  style,
  showLabel = true,
  rounded,
}: {
  src?: string
  className?: string
  style?: CSSProperties
  showLabel?: boolean
  rounded?: string
}) {
  const img = useImage(src)
  if (img.src) {
    return <img src={img.src} alt="" className={cx('block object-cover', rounded, className)} style={style} />
  }
  return (
    <div
      className={cx('flex flex-col items-center justify-center gap-1 overflow-hidden text-black/45', rounded, className)}
      style={{ background: placeholderGradient(src || 'x'), ...style }}
    >
      <ImageIcon size={28} strokeWidth={1.6} />
      {showLabel && img.label && (
        <span className="max-w-[85%] truncate text-[11px] font-medium">
          {img.status === 'loading' ? 'memuat…' : img.label}
        </span>
      )}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Lain-lain
// ---------------------------------------------------------------------------

/** Lencana centang (generik, bukan logo resmi) */
export function VerifiedBadge({ size = 18, color = '#1d9bf0' }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-label="verified" className="inline-block shrink-0">
      <path
        fill={color}
        d="M12 1.5l2.4 1.8 3-.2 1 2.8 2.6 1.6-.8 2.9 1.2 2.7-2.3 1.9-.4 3-3 .5-1.9 2.3-2.8-1.1-2.8 1.1-1.9-2.3-3-.5-.4-3L2.6 12.1l1.2-2.7-.8-2.9 2.6-1.6 1-2.8 3 .2z"
      />
      <path d="M8 12.3l2.6 2.6L16.2 9.3" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

/** Teks dengan @mention, #hashtag, dan link berwarna */
export function RichText({ text, linkColor, className }: { text: string; linkColor: string; className?: string }) {
  const parts: ReactNode[] = []
  const re = /(@[\w.]+|#[\p{L}\p{N}_]+|https?:\/\/\S+|www\.\S+)/gu
  let last = 0
  let m: RegExpExecArray | null
  let k = 0
  while ((m = re.exec(text))) {
    if (m.index > last) parts.push(text.slice(last, m.index))
    parts.push(
      <span key={k++} style={{ color: linkColor }}>
        {m[0]}
      </span>,
    )
    last = m.index + m[0].length
  }
  if (last < text.length) parts.push(text.slice(last))
  return <span className={cx('whitespace-pre-wrap break-words', className)}>{parts}</span>
}

/** Bentuk gelombang voice note yang konsisten untuk durasi yang sama */
export function Waveform({
  seed,
  bars = 30,
  color,
  played = 0,
  playedColor,
  height = 22,
}: {
  seed: string
  bars?: number
  color: string
  played?: number
  playedColor?: string
  height?: number
}) {
  let h = hashString(seed)
  const heights = Array.from({ length: bars }, () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0
    return 0.2 + ((h % 1000) / 1000) * 0.8
  })
  return (
    <div className="flex items-center gap-[2px]" style={{ height }}>
      {heights.map((v, i) => (
        <div
          key={i}
          className="w-[3px] rounded-full"
          style={{ height: Math.max(3, v * height), background: i / bars < played ? (playedColor ?? color) : color }}
        />
      ))}
    </div>
  )
}
