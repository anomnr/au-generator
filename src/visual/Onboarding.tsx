import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { loadJSON, saveJSON } from '../state/storage'

export const ONBOARDING_KEY = 'onboarding-visual'

interface Step {
  target: string
  title: string
  text: string
  /** dipanggil sebelum langkah ditampilkan (mis. membuka kartu chat) */
  prepare?: () => void
}

export function useOnboardingDone() {
  const [done, setDone] = useState(() => loadJSON<boolean>(ONBOARDING_KEY, false))
  const finish = useCallback(() => {
    saveJSON(ONBOARDING_KEY, true)
    setDone(true)
  }, [])
  return [done, finish] as const
}

/** Tooltip bertahap dengan sorotan elemen target. Langkah yang target-nya tidak ada akan dilewati. */
export function Onboarding({ steps, onFinish }: { steps: Step[]; onFinish: () => void }) {
  const [i, setI] = useState(0)
  const [rect, setRect] = useState<DOMRect | null>(null)
  const btnRef = useRef<HTMLButtonElement>(null)
  const step = steps[i]

  const locate = useCallback(() => {
    if (!step) return
    const el = document.querySelector<HTMLElement>(step.target)
    if (!el || !el.getClientRects().length) {
      setRect(null)
      return false
    }
    setRect(el.getBoundingClientRect())
    return true
  }, [step])

  // Siapkan langkah, gulir target ke tengah, lalu ukur posisinya
  useLayoutEffect(() => {
    if (!step) return
    step.prepare?.()
    let tries = 0
    let raf = 0
    const tick = () => {
      const el = document.querySelector<HTMLElement>(step.target)
      if (el && el.getClientRects().length) {
        el.scrollIntoView({ block: 'center', behavior: 'auto' })
        requestAnimationFrame(() => {
          locate()
          btnRef.current?.focus()
        })
      } else if (tries++ < 20) raf = requestAnimationFrame(tick)
      else setI((n) => n + 1) // target tidak ada → lewati
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [i])

  useEffect(() => {
    const on = () => locate()
    window.addEventListener('resize', on)
    window.addEventListener('scroll', on, true)
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onFinish()
    document.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('resize', on)
      window.removeEventListener('scroll', on, true)
      document.removeEventListener('keydown', onKey)
    }
  }, [locate, onFinish])

  useEffect(() => {
    if (i >= steps.length) onFinish()
  }, [i, steps.length, onFinish])

  if (!step) return null
  const pad = 6
  const vw = window.innerWidth
  const vh = window.innerHeight
  const cardW = Math.min(300, vw - 24)
  let top = 0
  let left = 12
  if (rect) {
    const below = rect.bottom + pad + 12
    top = below + 170 < vh ? below : Math.max(12, rect.top - pad - 12 - 170)
    left = Math.min(Math.max(12, rect.left + rect.width / 2 - cardW / 2), vw - cardW - 12)
  }

  return (
    <div className="fixed inset-0 z-[80]" role="dialog" aria-modal="true" aria-labelledby="onboarding-judul" aria-describedby="onboarding-isi">
      {rect ? (
        <div
          className="pointer-events-none fixed rounded-xl ring-2 ring-violet-400 transition-all duration-200 motion-reduce:transition-none"
          style={{
            top: rect.top - pad,
            left: rect.left - pad,
            width: rect.width + pad * 2,
            height: rect.height + pad * 2,
            boxShadow: '0 0 0 9999px rgba(0,0,0,0.62)',
          }}
        />
      ) : (
        <div className="fixed inset-0 bg-black/60" />
      )}
      <div
        className="fixed rounded-2xl border border-zinc-700 bg-zinc-900 p-4 text-zinc-100 shadow-2xl"
        style={{ top: rect ? top : '40%', left: rect ? left : `calc(50% - ${cardW / 2}px)`, width: cardW }}
      >
        <p className="text-[11px] font-semibold uppercase tracking-wider text-violet-300">
          Langkah {i + 1} dari {steps.length}
        </p>
        <h2 id="onboarding-judul" className="mt-1 text-base font-bold">
          {step.title}
        </h2>
        <p id="onboarding-isi" className="mt-1 text-sm leading-relaxed text-zinc-300">
          {step.text}
        </p>
        <div className="mt-4 flex items-center gap-2">
          <button type="button" onClick={onFinish} className="rounded-lg px-2 py-1.5 text-sm text-zinc-400 hover:text-zinc-100">
            Lewati
          </button>
          <span className="flex-1" />
          {i > 0 && (
            <button type="button" onClick={() => setI(i - 1)} className="rounded-lg bg-zinc-800 px-3 py-1.5 text-sm text-zinc-200 hover:bg-zinc-700">
              Kembali
            </button>
          )}
          <button
            ref={btnRef}
            type="button"
            onClick={() => (i === steps.length - 1 ? onFinish() : setI(i + 1))}
            className="rounded-lg bg-violet-600 px-3.5 py-1.5 text-sm font-semibold text-white hover:bg-violet-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-300"
          >
            {i === steps.length - 1 ? 'Mulai!' : 'Lanjut'}
          </button>
        </div>
      </div>
    </div>
  )
}
