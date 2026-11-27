/** Komponen form kecil yang dipakai semua editor Mode Visual */
import { useEffect, useId, useRef, useState, type ReactNode, type TextareaHTMLAttributes } from 'react'
import { cx } from '../lib/util'

export const inputCls =
  'w-full rounded-lg border border-zinc-700 bg-zinc-950 px-2.5 py-1.5 text-sm text-zinc-100 outline-none placeholder:text-zinc-600 focus:border-violet-500 focus-visible:outline-none'

/**
 * Nilai lokal yang tidak ditimpa dari luar selama sedang difokus.
 * Perubahan dikirim setelah jeda singkat (preview tetap live) dan saat blur.
 */
export function useDraft(value: string, commit: (v: string) => void, delay = 350) {
  const [draft, setDraft] = useState(value)
  const focused = useRef(false)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const latest = useRef(draft)
  const commitRef = useRef(commit)
  commitRef.current = commit

  useEffect(() => {
    if (!focused.current) {
      setDraft(value)
      latest.current = value
    }
  }, [value])

  useEffect(() => () => clearTimeout(timer.current), [])

  return {
    value: draft,
    onFocus: () => {
      focused.current = true
    },
    onChange: (v: string) => {
      setDraft(v)
      latest.current = v
      clearTimeout(timer.current)
      timer.current = setTimeout(() => commitRef.current(v), delay)
    },
    onBlur: () => {
      focused.current = false
      clearTimeout(timer.current)
      if (latest.current !== value) commitRef.current(latest.current)
    },
  }
}

export function Field({ label, children, hint, className }: { label: string; children: ReactNode; hint?: string; className?: string }) {
  return (
    <label className={cx('block min-w-0', className)}>
      <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-zinc-500">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-[11px] text-zinc-500">{hint}</span>}
    </label>
  )
}

export function DraftInput({
  value,
  onCommit,
  placeholder,
  className,
  ariaLabel,
  maxLength,
}: {
  value: string
  onCommit: (v: string) => void
  placeholder?: string
  className?: string
  ariaLabel?: string
  maxLength?: number
}) {
  const d = useDraft(value, onCommit)
  return (
    <input
      value={d.value}
      onFocus={d.onFocus}
      onBlur={d.onBlur}
      onChange={(e) => d.onChange(e.target.value)}
      onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
      placeholder={placeholder}
      aria-label={ariaLabel}
      maxLength={maxLength}
      className={cx(inputCls, className)}
    />
  )
}

export function DraftTextarea({
  value,
  onCommit,
  className,
  rows = 3,
  ...rest
}: {
  value: string
  onCommit: (v: string) => void
  className?: string
  rows?: number
} & Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'value' | 'onChange' | 'onBlur' | 'onFocus'>) {
  const d = useDraft(value, onCommit)
  return (
    <textarea
      {...rest}
      rows={rows}
      value={d.value}
      onFocus={d.onFocus}
      onBlur={d.onBlur}
      onChange={(e) => d.onChange(e.target.value)}
      className={cx(inputCls, 'resize-y leading-relaxed', className)}
    />
  )
}

/** Input jam HH:MM (kosong = otomatis bila `allowEmpty`) */
export function TimeInput({
  value,
  onCommit,
  allowEmpty,
  ariaLabel,
  className,
}: {
  value: string
  onCommit: (v: string) => void
  allowEmpty?: boolean
  ariaLabel?: string
  className?: string
}) {
  const [draft, setDraft] = useState(value)
  useEffect(() => setDraft(value), [value])
  const valid = (v: string) => (allowEmpty && !v.trim()) || /^([01]?\d|2[0-3])[:.][0-5]\d$/.test(v.trim())
  const commit = () => {
    if (!valid(draft)) {
      setDraft(value)
      return
    }
    const v = draft.trim().replace('.', ':')
    const norm = v ? v.padStart(5, '0') : ''
    if (norm !== value) onCommit(norm)
  }
  return (
    <input
      value={draft}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
      inputMode="numeric"
      placeholder={allowEmpty ? 'otomatis' : 'HH:MM'}
      aria-label={ariaLabel}
      aria-invalid={!valid(draft)}
      style={{ width: 84 }}
      className={cx(inputCls, 'tabular-nums', !valid(draft) && 'border-red-500', className)}
    />
  )
}

export function Segmented<T extends string>({
  value,
  options,
  onChange,
  label,
}: {
  value: T
  options: { value: T; label: ReactNode; title?: string }[]
  onChange: (v: T) => void
  label: string
}) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex flex-wrap rounded-lg bg-zinc-800 p-0.5">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          title={o.title}
          onClick={() => onChange(o.value)}
          className={cx(
            'rounded-md px-2.5 py-1 text-xs font-medium transition-colors',
            value === o.value ? 'bg-zinc-600 text-white shadow' : 'text-zinc-400 hover:text-zinc-200',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

export function IconBtn({
  label,
  onClick,
  children,
  className,
  disabled,
  danger,
}: {
  label: string
  onClick: () => void
  children: ReactNode
  className?: string
  disabled?: boolean
  danger?: boolean
}) {
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation()
        onClick()
      }}
      disabled={disabled}
      title={label}
      aria-label={label}
      className={cx(
        'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-zinc-400 transition hover:bg-zinc-800 hover:text-zinc-100 disabled:pointer-events-none disabled:opacity-30',
        danger && 'hover:bg-red-500/15 hover:text-red-300',
        className,
      )}
    >
      {children}
    </button>
  )
}

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: ReactNode }) {
  const id = useId()
  return (
    <label htmlFor={id} className="inline-flex cursor-pointer select-none items-center gap-2 text-sm text-zinc-300">
      <input id={id} type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="peer sr-only" />
      <span
        aria-hidden
        className="relative h-5 w-9 rounded-full bg-zinc-700 transition-colors peer-checked:bg-violet-600 peer-focus-visible:ring-2 peer-focus-visible:ring-violet-400 after:absolute after:left-0.5 after:top-0.5 after:h-4 after:w-4 after:rounded-full after:bg-white after:transition-transform peer-checked:after:translate-x-4"
      />
      {label}
    </label>
  )
}

export function SectionTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-2 mt-4 flex items-center justify-between gap-2">
      <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-400">{children}</h4>
      {action}
    </div>
  )
}
