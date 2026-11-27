import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { Camera, Flashlight, LockKeyhole } from 'lucide-react'
import type { NotifItem, NotifScreenData } from '../parser'
import { Avatar, HomeIndicator, SCREEN_H, SCREEN_W, StatusBar } from './common'
import { useCharacter, useImage, useIsDark } from './context'
import { ScreenPage } from './ScreenPage'
import { AppIcon } from './appIcons'
import { todayLabel } from '../lib/util'

const LIST_TOP = 300
const LIST_X = 10
const MAX_CARDS = 6

export const defaultWallpaper = (dark: boolean) =>
  dark
    ? 'radial-gradient(120% 80% at 20% 10%, #3b2d7a 0%, transparent 60%), radial-gradient(100% 70% at 90% 90%, #6b1f5b 0%, transparent 60%), linear-gradient(170deg, #0d0b1f 0%, #1a1440 55%, #0b0a18 100%)'
    : 'radial-gradient(120% 80% at 15% 5%, #ffd29d 0%, transparent 55%), radial-gradient(110% 70% at 95% 95%, #b38cff 0%, transparent 60%), linear-gradient(170deg, #ff9eb5 0%, #b59bff 55%, #6f8cff 100%)'

/** Latar wallpaper: gambar (jika ada) atau gradasi default */
export function Wallpaper({ src, blur = 0, offset }: { src?: string; blur?: number; offset?: { x: number; y: number } }) {
  const dark = useIsDark()
  const img = useImage(src)
  const style = {
    position: 'absolute' as const,
    left: -(offset?.x ?? 0),
    top: -(offset?.y ?? 0),
    width: SCREEN_W,
    height: SCREEN_H,
    filter: blur ? `blur(${blur}px) saturate(1.5)` : undefined,
    transform: blur ? 'scale(1.08)' : undefined,
  }
  if (img.src) return <img src={img.src} alt="" style={style} className="max-w-none object-cover" />
  return <div style={{ ...style, background: defaultWallpaper(dark) }} />
}

/** Kartu kaca buram yang ikut ter-render saat ekspor */
export function GlassCard({
  wallpaper,
  children,
  className,
  originX,
  originY,
}: {
  wallpaper?: string
  children: ReactNode
  className?: string
  originX: number
  originY: number
}) {
  const dark = useIsDark()
  const ref = useRef<HTMLDivElement>(null)
  const [top, setTop] = useState(0)
  useLayoutEffect(() => {
    if (ref.current) setTop(ref.current.offsetTop)
  })
  return (
    <div ref={ref} className={`relative overflow-hidden ${className ?? ''}`}>
      <Wallpaper src={wallpaper} blur={26} offset={{ x: originX, y: originY + top }} />
      <div className="absolute inset-0" style={{ background: dark ? 'rgba(28,28,30,0.62)' : 'rgba(255,255,255,0.58)' }} />
      <div className="relative">{children}</div>
    </div>
  )
}

/**
 * Ikon notifikasi. Kalau judulnya karakter yang punya foto, tampil seperti notifikasi
 * pesan di iPhone: foto pengirim dengan ikon aplikasi kecil di pojok.
 */
function NotifIcon({ n }: { n: NotifItem }) {
  const ch = useCharacter(n.title)
  const photo = useImage(ch.registered ? ch.avatar : undefined)
  if (!photo.src) return <AppIcon app={n.app} size={38} radius={9} />
  return (
    <div className="relative shrink-0" style={{ width: 38, height: 38 }}>
      <Avatar name={n.title} size={38} />
      <div className="absolute overflow-hidden rounded-[5px] ring-2 ring-white/80" style={{ right: -3, bottom: -3 }}>
        <AppIcon app={n.app} size={17} radius={5} />
      </div>
    </div>
  )
}

function NotifCard({ n, i, wallpaper }: { n: NotifItem; i: number; wallpaper?: string }) {
  const dark = useIsDark()
  const time = n.time ?? (i === 0 ? 'sekarang' : `${i * 3} mnt lalu`)
  return (
    <GlassCard wallpaper={wallpaper} originX={LIST_X} originY={LIST_TOP} className="mb-2 rounded-[22px]">
      <div className="flex gap-3 px-3.5 py-3" style={{ color: dark ? '#fff' : '#000' }}>
        <NotifIcon n={n} />
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline gap-2">
            <span className="min-w-0 flex-1 truncate text-[15px] font-semibold leading-[20px]">{n.title}</span>
            <span className="shrink-0 text-[13px] opacity-55">{time}</span>
          </div>
          <div className="line-clamp-2 text-[15px] leading-[20px] opacity-90">{n.body}</div>
        </div>
      </div>
    </GlassCard>
  )
}

function RoundButton({ children }: { children: ReactNode }) {
  return (
    <div className="flex h-[50px] w-[50px] items-center justify-center rounded-full" style={{ background: 'rgba(0,0,0,0.28)' }}>
      {children}
    </div>
  )
}

export function LockScreen({ data }: { data: NotifScreenData }) {
  const shown = data.items.slice(0, MAX_CARDS)
  const more = data.items.length - shown.length
  return (
    <ScreenPage className="text-white">
      <Wallpaper src={data.wallpaper} />
      <div className="absolute inset-0" style={{ background: 'linear-gradient(180deg, rgba(0,0,0,0.18), transparent 30%, transparent 70%, rgba(0,0,0,0.25))' }} />
      <StatusBar time="" tone="light" />
      <div className="relative flex flex-col items-center">
        <LockKeyhole size={20} strokeWidth={2.2} className="mt-1 opacity-90" />
        <div className="mt-3 text-[21px] font-semibold opacity-90 [text-shadow:0_1px_8px_rgba(0,0,0,0.15)]">
          {data.date || todayLabel()}
        </div>
        <div
          className="-mt-1 text-[96px] font-semibold leading-[1.05] tracking-[-0.02em] [text-shadow:0_2px_20px_rgba(0,0,0,0.15)]"
          style={{ fontFeatureSettings: '"tnum"' }}
        >
          {data.time.replace(':', '.')}
        </div>
      </div>
      <div className="absolute" style={{ top: LIST_TOP, left: LIST_X, right: LIST_X }}>
        {shown.map((n, i) => (
          <NotifCard key={i} n={n} i={i} wallpaper={data.wallpaper} />
        ))}
        {more > 0 && (
          <div className="mx-auto mt-1 w-fit rounded-full bg-black/25 px-3 py-1 text-[13px] font-medium">
            +{more} notifikasi lainnya
          </div>
        )}
      </div>
      <div className="absolute inset-x-0 bottom-[34px] flex items-center justify-between px-12">
        <RoundButton>
          <Flashlight size={22} />
        </RoundButton>
        <RoundButton>
          <Camera size={22} />
        </RoundButton>
      </div>
      <div className="absolute inset-x-0 bottom-0">
        <HomeIndicator tone="light" />
      </div>
    </ScreenPage>
  )
}
