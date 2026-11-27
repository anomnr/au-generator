import { useEffect, useState, type CSSProperties, type ReactNode } from 'react'
import { useSeen } from '../../components/ScreenThumbnail'
import { cx } from '../../lib/util'

export function usePrefersReducedMotion() {
  const query = '(prefers-reduced-motion: reduce)'
  const [reduced, setReduced] = useState(() => typeof matchMedia !== 'undefined' && matchMedia(query).matches)
  useEffect(() => {
    const mq = matchMedia(query)
    const on = () => setReduced(mq.matches)
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [])
  return reduced
}

/** Gulir ke section (link anchor tidak dipakai karena HashRouter memakai hash untuk route) */
export function scrollToId(id: string) {
  const el = document.getElementById(id)
  if (!el) return
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' })
  el.focus({ preventScroll: true })
}

/** Fade + slide halus saat masuk layar */
export function Reveal({
  children,
  className,
  delay = 0,
  style,
}: {
  children: ReactNode
  className?: string
  delay?: number
  style?: CSSProperties
}) {
  const [ref, seen] = useSeen<HTMLDivElement>('-40px')
  return (
    <div
      ref={ref}
      className={cx(
        'transition-[opacity,transform] duration-700 ease-out motion-reduce:transform-none motion-reduce:opacity-100 motion-reduce:transition-none',
        seen ? 'translate-y-0 opacity-100' : 'translate-y-5 opacity-0',
        className,
      )}
      style={{ transitionDelay: seen ? `${delay}ms` : undefined, ...style }}
    >
      {children}
    </div>
  )
}

export function SectionHeading({
  id,
  eyebrow,
  title,
  children,
}: {
  id: string
  eyebrow: string
  title: ReactNode
  children?: ReactNode
}) {
  return (
    <Reveal className="mx-auto max-w-2xl text-center">
      <p className="text-xs font-bold uppercase tracking-[0.2em] text-violet-600 dark:text-violet-400">{eyebrow}</p>
      <h2 id={`${id}-judul`} className="mt-3 text-3xl font-extrabold tracking-tight text-balance sm:text-4xl">
        {title}
      </h2>
      {children && <p className="mt-4 text-base text-zinc-600 text-pretty sm:text-lg dark:text-zinc-400">{children}</p>}
    </Reveal>
  )
}

export function Section({
  id,
  children,
  className,
}: {
  id: string
  children: ReactNode
  className?: string
}) {
  return (
    <section
      id={id}
      tabIndex={-1}
      aria-labelledby={`${id}-judul`}
      className={cx('scroll-mt-20 px-4 py-20 outline-none sm:px-6 sm:py-24', className)}
    >
      <div className="mx-auto max-w-6xl">{children}</div>
    </section>
  )
}

export const btnPrimary =
  'inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-violet-600 to-fuchsia-500 px-6 py-3.5 text-base font-bold text-white shadow-lg shadow-violet-600/25 transition hover:brightness-110 hover:-translate-y-0.5 motion-reduce:hover:translate-y-0 active:translate-y-0'

export const btnSecondary =
  'inline-flex items-center justify-center gap-2 rounded-2xl border border-zinc-300 bg-white/70 px-6 py-3.5 text-base font-semibold text-zinc-800 transition hover:border-violet-400 hover:text-violet-700 dark:border-zinc-700 dark:bg-zinc-900/70 dark:text-zinc-100 dark:hover:border-violet-500 dark:hover:text-white'

export function Logo({ size = 32 }: { size?: number }) {
  return (
    <span
      aria-hidden
      className="flex shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-violet-500 to-fuchsia-500 font-black text-white"
      style={{ width: size, height: size, fontSize: Math.round(size * 0.34) }}
    >
      AU
    </span>
  )
}
