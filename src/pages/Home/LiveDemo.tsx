import { useEffect, useMemo, useRef, useState } from 'react'
import { parseScript, type ThemeName } from '../../parser'
import { highlightLine } from '../../components/Editor'
import { ThumbnailEnv } from '../../components/ScreenThumbnail'
import { ScreenRenderer } from '../../screens/ScreenRenderer'
import { SCREEN_H, SCREEN_W } from '../../screens/common'
import { cx } from '../../lib/util'
import { usePrefersReducedMotion } from './ui'

export const DEMO_SCRIPT = `[chat: Grup Nugas 📚 | grup | 21:04]
Nadia: guys ppt kelompok udah sampe mana
Bagas: ppt?? emang ada tugas?
> Aku: deadline besok jam 7 pagi loh
Nadia: [react: 😭]
Rendra: tenang, gw udah bikin 2 slide
Bagas: [vn: 0:07]
Nadia: 2 slide dari 20 ren 🙃
~ Bagas sedang mengetik...`

const CHARS = Array.from(DEMO_SCRIPT)
const START = Array.from(DEMO_SCRIPT.split('\n')[0]).length + 1
const CHAR_MS = 32
const LINE_PAUSE_MS = 480
const END_HOLD_MS = 3200

/** Langkah berikutnya: isi [...] diketik sekaligus agar tidak muncul tag setengah jadi */
function nextPos(pos: number): number {
  if (CHARS[pos] === '[') {
    const close = CHARS.indexOf(']', pos)
    if (close > 0) return close + 1
  }
  return pos + 1
}

function useTypewriter(active: boolean, reduced: boolean) {
  const [pos, setPos] = useState(START)
  useEffect(() => {
    if (reduced) {
      setPos(CHARS.length)
      return
    }
    if (!active) return
    let delay = CHAR_MS
    let next: number
    if (pos >= CHARS.length) {
      delay = END_HOLD_MS
      next = START
    } else {
      next = nextPos(pos)
      if (CHARS[next - 1] === '\n') delay = LINE_PAUSE_MS
    }
    const t = setTimeout(() => setPos(next), delay)
    return () => clearTimeout(t)
  }, [pos, active, reduced])
  return reduced ? CHARS.length : pos
}

/** Lebar phone: lebih kecil di HP */
function usePhoneWidth() {
  const query = '(min-width: 640px)'
  const [wide, setWide] = useState(() => matchMedia(query).matches)
  useEffect(() => {
    const mq = matchMedia(query)
    const on = () => setWide(mq.matches)
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [])
  return wide ? 236 : 200
}

/** `frozen` = tampilkan hasil akhir tanpa animasi (dipakai untuk gambar OG) */
export function LiveDemo({ theme, frozen = false }: { theme: ThemeName; frozen?: boolean }) {
  const reduced = usePrefersReducedMotion() || frozen
  const phoneWidth = usePhoneWidth()
  const boxRef = useRef<HTMLDivElement>(null)
  const [visible, setVisible] = useState(true)

  // Jeda animasi saat demo tidak terlihat atau tab disembunyikan
  useEffect(() => {
    const el = boxRef.current
    if (!el || typeof IntersectionObserver === 'undefined') return
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting))
    io.observe(el)
    return () => io.disconnect()
  }, [])
  const [pageVisible, setPageVisible] = useState(() => document.visibilityState !== 'hidden')
  useEffect(() => {
    const on = () => setPageVisible(document.visibilityState !== 'hidden')
    document.addEventListener('visibilitychange', on)
    return () => document.removeEventListener('visibilitychange', on)
  }, [])

  const pos = useTypewriter(visible && pageVisible, reduced)
  const typed = useMemo(() => CHARS.slice(0, pos).join(''), [pos])
  const screen = useMemo(() => parseScript(typed).screens[0], [typed])
  const lines = typed.split('\n')
  const done = pos >= CHARS.length

  return (
    <div
      ref={boxRef}
      className="relative mx-auto flex w-full max-w-[560px] flex-col items-center gap-4 sm:flex-row sm:items-stretch"
    >
      {/* Kotak naskah */}
      <div className="flex w-full min-w-0 flex-col overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-950 shadow-2xl shadow-violet-900/20 sm:flex-1">
        <div className="flex items-center gap-1.5 border-b border-zinc-800 px-3 py-2">
          <span className="h-2.5 w-2.5 rounded-full bg-red-400/80" />
          <span className="h-2.5 w-2.5 rounded-full bg-amber-400/80" />
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/80" />
          <span className="ml-2 text-[11px] font-medium text-zinc-500">naskah.txt</span>
        </div>
        <pre
          aria-label="Contoh naskah yang sedang diketik"
          className="m-0 h-[176px] overflow-hidden whitespace-pre-wrap break-words px-3 py-2.5 font-mono text-[11.5px] leading-[19px] text-zinc-200 sm:h-auto sm:flex-1"
        >
          {lines.map((l, i) => (
            <div key={i}>
              {highlightLine(l)}
              {i === lines.length - 1 && (
                <span
                  aria-hidden
                  className={cx(
                    'ml-px inline-block h-[14px] w-[7px] translate-y-[2px] bg-violet-400',
                    !reduced && 'animate-pulse',
                    done && 'opacity-60',
                  )}
                />
              )}
            </div>
          ))}
        </pre>
      </div>

      {/* Layar hasil render asli */}
      <Phone theme={theme} width={phoneWidth} label="Preview layar chat yang ikut bertambah sesuai naskah">
        {screen && <ScreenRenderer screen={screen} index={0} />}
      </Phone>
    </div>
  )
}

const PHONE_W = 236

export function Phone({
  theme,
  label,
  children,
  width = PHONE_W,
}: {
  theme: ThemeName
  label: string
  children: React.ReactNode
  width?: number
}) {
  const scale = width / SCREEN_W
  return (
    <div
      role="img"
      aria-label={label}
      className="relative shrink-0 overflow-hidden rounded-[26px] bg-zinc-900 shadow-2xl shadow-violet-900/30 ring-[5px] ring-zinc-900 dark:ring-zinc-800"
      style={{ width, height: Math.round(SCREEN_H * scale) }}
    >
      <div
        aria-hidden
        inert
        className="pointer-events-none absolute left-0 top-0 select-none"
        style={{ width: SCREEN_W, height: SCREEN_H, transform: `scale(${scale})`, transformOrigin: '0 0' }}
      >
        <ThumbnailEnv theme={theme}>{children}</ThumbnailEnv>
      </div>
    </div>
  )
}
