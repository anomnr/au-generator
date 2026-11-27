import { useEffect, useId, useRef, type ReactNode } from 'react'
import { cx } from '../lib/util'

export interface DialogAction {
  label: ReactNode
  onClick: () => void
  variant?: 'primary' | 'danger' | 'ghost'
  /** Tombol yang mendapat fokus pertama */
  autoFocus?: boolean
}

interface Props {
  open: boolean
  title: string
  children: ReactNode
  actions: DialogAction[]
  /** Dipanggil saat Esc / klik latar (dianggap batal) */
  onCancel: () => void
}

/** Dialog modal aksesibel (pengganti window.confirm) */
export function ConfirmDialog({ open, title, children, actions, onCancel }: Props) {
  const ref = useRef<HTMLDivElement>(null)
  const titleId = useId()
  const descId = useId()
  const restoreFocus = useRef<Element | null>(null)

  useEffect(() => {
    if (!open) return
    restoreFocus.current = document.activeElement
    const root = ref.current
    const focusables = () => Array.from(root?.querySelectorAll<HTMLElement>('button') ?? [])
    ;(root?.querySelector<HTMLElement>('[data-autofocus]') ?? focusables()[0])?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        onCancel()
      } else if (e.key === 'Tab') {
        const els = focusables()
        if (!els.length) return
        const first = els[0]
        const last = els[els.length - 1]
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault()
          last.focus()
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault()
          first.focus()
        }
      }
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      ;(restoreFocus.current as HTMLElement | null)?.focus?.()
    }
  }, [open, onCancel])

  if (!open) return null
  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center p-3 sm:items-center">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onCancel} />
      <div
        ref={ref}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descId}
        className="relative w-full max-w-md rounded-2xl border border-zinc-700 bg-zinc-900 p-5 text-zinc-100 shadow-2xl"
      >
        <h2 id={titleId} className="text-lg font-bold">
          {title}
        </h2>
        <div id={descId} className="mt-2 text-sm leading-relaxed text-zinc-400">
          {children}
        </div>
        <div className="mt-5 flex flex-col gap-2">
          {actions.map((a, i) => (
            <button
              key={i}
              type="button"
              onClick={a.onClick}
              data-autofocus={a.autoFocus || undefined}
              className={cx(
                'rounded-xl px-4 py-2.5 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-400',
                a.variant === 'danger' && 'bg-red-600 text-white hover:bg-red-500',
                a.variant === 'primary' && 'bg-violet-600 text-white hover:bg-violet-500',
                (!a.variant || a.variant === 'ghost') && 'bg-zinc-800 text-zinc-200 hover:bg-zinc-700',
              )}
            >
              {a.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
