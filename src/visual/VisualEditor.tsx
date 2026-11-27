import { useEffect, useMemo, useRef, useState } from 'react'
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core'
import { SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { AlertTriangle, ArrowDown, ArrowUp, ChevronDown, Copy, GripVertical, Plus, Trash2, X } from 'lucide-react'
import type { ParseResult, Screen, ScreenKind } from '../parser'
import { cx } from '../lib/util'
import { KIND_META, KIND_ORDER, newScreenSnippet, summarize } from './kinds'
import { deleteScreen, duplicateScreen, insertScreenAfter, moveScreen, replaceScreen } from './scriptOps'
import { IconBtn } from './ui'
import { ScreenEditor } from './editors'
import { useVisual } from './context'
import { Onboarding, useOnboardingDone } from './Onboarding'

interface Props {
  script: string
  parsed: ParseResult
  onChange: (next: string, mergeKey?: string) => void
  activeIndex: number
  /** Pilih layar (dari kartu) → preview ikut menggulir */
  onActivate: (i: number) => void
  /** Naik setiap kali kartu harus dibuka & digulir dari luar (klik di preview) */
  focusNonce: number
  onShowWarnings: () => void
}

// ---------------------------------------------------------------------------

function AddScreenDialog({ onPick, onClose }: { onPick: (k: ScreenKind) => void; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    ref.current?.querySelector<HTMLButtonElement>('button[data-kind]')?.focus()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])
  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center p-3 sm:items-center">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby="tambah-layar-judul"
        className="relative max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-zinc-700 bg-zinc-900 p-4 shadow-2xl"
      >
        <div className="mb-3 flex items-center justify-between">
          <h2 id="tambah-layar-judul" className="text-base font-bold text-zinc-100">
            Tambah layar
          </h2>
          <IconBtn label="Tutup" onClick={onClose}>
            <X size={18} />
          </IconBtn>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {KIND_ORDER.map((k) => {
            const m = KIND_META[k]
            const Icon = m.icon
            return (
              <button
                key={k}
                type="button"
                data-kind={k}
                onClick={() => onPick(k)}
                className="flex flex-col items-start gap-1.5 rounded-xl border border-zinc-800 bg-zinc-950 p-3 text-left transition hover:border-violet-500 hover:bg-zinc-900 focus-visible:outline-2 focus-visible:outline-violet-400"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-lg" style={{ background: m.color + '22', color: m.color }}>
                  <Icon size={17} />
                </span>
                <span className="text-sm font-semibold text-zinc-100">{m.label}</span>
                <span className="text-[11px] leading-snug text-zinc-500">{m.desc}</span>
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------

interface CardProps {
  id: string
  index: number
  total: number
  screen: Screen
  active: boolean
  open: boolean
  warn: boolean
  onToggle: () => void
  onMove: (to: number) => void
  onDuplicate: () => void
  onDelete: () => void
  onEdit: (next: Screen, mergeKey?: string) => void
}

function ScreenCard(p: CardProps) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id: p.id })
  const m = KIND_META[p.screen.kind]
  const Icon = m.icon
  const sum = summarize(p.screen)
  return (
    <li
      ref={setNodeRef}
      data-visual-card={p.index}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cx(
        'rounded-2xl border bg-zinc-900 transition-colors',
        p.active ? 'border-violet-500/70 shadow-lg shadow-violet-900/20' : 'border-zinc-800',
        isDragging && 'relative z-10 opacity-90 shadow-2xl',
      )}
    >
      <div className="flex items-center gap-1 py-1.5 pl-1 pr-1.5">
        <button
          ref={setActivatorNodeRef}
          type="button"
          {...attributes}
          {...listeners}
          aria-label={`Seret untuk memindahkan layar ${p.index + 1}`}
          title="Seret untuk mengubah urutan"
          className="flex h-9 w-7 shrink-0 cursor-grab touch-none items-center justify-center rounded-lg text-zinc-600 hover:bg-zinc-800 hover:text-zinc-300 active:cursor-grabbing"
        >
          <GripVertical size={16} />
        </button>
        <button
          type="button"
          onClick={p.onToggle}
          aria-expanded={p.open}
          className="flex min-w-0 flex-1 items-center gap-2.5 rounded-lg py-1 text-left"
          title={p.open ? 'Tutup editor' : 'Edit layar ini'}
        >
          <span
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
            style={{ background: m.color + '22', color: m.color }}
          >
            <Icon size={16} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="flex items-center gap-1.5 text-sm font-semibold text-zinc-100">
              <span className="font-mono text-[10px] text-zinc-500">{String(p.index + 1).padStart(2, '0')}</span>
              <span className="truncate">
                {m.label} · {sum.title}
              </span>
              {p.warn && <AlertTriangle size={13} className="shrink-0 text-amber-400" aria-label="Ada baris yang perlu dicek" />}
            </span>
            <span className="block truncate text-xs text-zinc-500">{sum.detail}</span>
          </span>
          <ChevronDown size={16} className={cx('shrink-0 text-zinc-500 transition-transform', p.open && 'rotate-180')} />
        </button>
        <div className="flex shrink-0 items-center">
          <IconBtn label="Naikkan" onClick={() => p.onMove(p.index - 1)} disabled={p.index === 0} className="max-sm:hidden">
            <ArrowUp size={15} />
          </IconBtn>
          <IconBtn label="Turunkan" onClick={() => p.onMove(p.index + 1)} disabled={p.index === p.total - 1} className="max-sm:hidden">
            <ArrowDown size={15} />
          </IconBtn>
          <IconBtn label="Duplikat" onClick={p.onDuplicate}>
            <Copy size={15} />
          </IconBtn>
          <IconBtn label="Hapus" onClick={p.onDelete} danger>
            <Trash2 size={15} />
          </IconBtn>
        </div>
      </div>
      {p.open && (
        <div className="border-t border-zinc-800 px-3 pb-4 pt-3">
          {/* tombol naik/turun versi HP */}
          <div className="mb-3 flex gap-2 sm:hidden">
            <button
              type="button"
              disabled={p.index === 0}
              onClick={() => p.onMove(p.index - 1)}
              className="flex flex-1 items-center justify-center gap-1 rounded-lg bg-zinc-800 py-1.5 text-xs text-zinc-300 disabled:opacity-40"
            >
              <ArrowUp size={14} /> Naikkan
            </button>
            <button
              type="button"
              disabled={p.index === p.total - 1}
              onClick={() => p.onMove(p.index + 1)}
              className="flex flex-1 items-center justify-center gap-1 rounded-lg bg-zinc-800 py-1.5 text-xs text-zinc-300 disabled:opacity-40"
            >
              <ArrowDown size={14} /> Turunkan
            </button>
          </div>
          <ScreenEditor screen={p.screen} onChange={p.onEdit} />
        </div>
      )}
    </li>
  )
}

// ---------------------------------------------------------------------------

export function VisualEditor({ script, parsed, onChange, activeIndex, onActivate, focusNonce, onShowWarnings }: Props) {
  const env = useVisual()
  const [open, setOpen] = useState<number | null>(null)
  const [adding, setAdding] = useState(false)
  const listRef = useRef<HTMLUListElement>(null)
  const screens = parsed.screens

  // Dibuka dari luar (klik layar di preview)
  useEffect(() => {
    if (!focusNonce) return
    setOpen(activeIndex)
    requestAnimationFrame(() =>
      listRef.current
        ?.querySelector(`[data-visual-card="${activeIndex}"]`)
        ?.scrollIntoView({ behavior: 'smooth', block: 'start' }),
    )
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusNonce])

  useEffect(() => {
    if (open !== null && open >= screens.length) setOpen(screens.length ? screens.length - 1 : null)
  }, [open, screens.length])

  // ---- Onboarding pertama kali (khusus dev: ?onboarding=0 untuk melewati)
  const [onboardingDone, finishOnboarding] = useOnboardingDone()
  const skipOnboarding = import.meta.env.DEV && /onboarding=0/.test(location.href)
  const firstChat = screens.findIndex((s) => s.kind === 'chat' || s.kind === 'dm')
  const openFirstChat = () => {
    if (firstChat < 0) return
    setOpen(firstChat)
    onActivate(firstChat)
  }
  const onboardingSteps = [
    { target: '[data-onboarding="tambah-layar"]', title: 'Tambah layar', text: 'Mulai dari sini: tambah chat, tweet, DM, notifikasi, telepon, dan lainnya. Layar baru muncul setelah layar yang sedang dipilih.' },
    { target: '[data-onboarding="pengirim"]', title: 'Pilih karakter', text: 'Pilih siapa yang mengirim pesan. “Aku” berarti pesan keluar di sebelah kanan. Karakter baru bisa ditambah langsung dari sini.', prepare: openFirstChat },
    { target: '[data-onboarding="ketik-pesan"]', title: 'Ketik pesan', text: 'Enter untuk kirim, Shift+Enter untuk baris baru, Tab untuk ganti pengirim. Preview di kanan langsung ikut berubah.', prepare: openFirstChat },
    { target: '[data-onboarding="download"]', title: 'Download', text: 'Kalau sudah jadi, download semua layar sekaligus dalam satu file .zip, lalu upload ke thread.' },
  ]

  const warnLines = useMemo(() => parsed.warnings.map((w) => w.line), [parsed.warnings])
  const screenHasWarning = (s: Screen) => warnLines.some((l) => l >= s.line && l <= s.endLine)

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 180, tolerance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )
  const ids = screens.map((_, i) => `layar-${i}`)

  const move = (from: number, to: number) => {
    if (to < 0 || to >= screens.length || from === to) return
    onChange(moveScreen(script, from, to))
    if (open === from) setOpen(to)
    onActivate(to)
  }

  const onDragEnd = (e: DragEndEvent) => {
    if (!e.over) return
    const from = ids.indexOf(String(e.active.id))
    const to = ids.indexOf(String(e.over.id))
    if (from >= 0 && to >= 0) move(from, to)
  }

  const remove = (i: number) => {
    const before = script
    const after = deleteScreen(script, i)
    onChange(after)
    setOpen(null)
    env.notify(`Layar ${i + 1} dihapus`, 'info', {
      label: 'Urungkan',
      onClick: () => onChange(before),
    })
  }

  const duplicate = (i: number) => {
    const r = duplicateScreen(script, i)
    onChange(r.text)
    setOpen(r.index)
    onActivate(r.index)
  }

  const add = (kind: ScreenKind) => {
    setAdding(false)
    const after = screens.length ? Math.min(Math.max(activeIndex, 0), screens.length - 1) : -1
    const clock = screens[after]?.clock ?? env.clock
    const r = insertScreenAfter(script, after, newScreenSnippet(kind, env.names, clock))
    onChange(r.text)
    setOpen(r.index)
    onActivate(r.index)
    requestAnimationFrame(() =>
      listRef.current?.querySelector(`[data-visual-card="${r.index}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }),
    )
  }

  const edit = (i: number, next: Screen, mergeKey?: string) => {
    onChange(replaceScreen(script, i, next), mergeKey ?? `edit-${i}`)
  }

  return (
    <div className="thin-scroll h-full overflow-y-auto bg-zinc-950">
      <div className="mx-auto max-w-3xl px-3 pb-28 pt-3 sm:px-4">
        {parsed.warnings.length > 0 && (
          <div role="status" className="mb-3 flex items-center gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-sm text-amber-200">
            <AlertTriangle size={16} className="shrink-0" />
            <span className="flex-1">
              Ada {new Set(warnLines).size} baris yang perlu dicek di Mode Naskah.
            </span>
            <button
              type="button"
              onClick={onShowWarnings}
              className="shrink-0 rounded-lg bg-amber-500/20 px-2.5 py-1 text-xs font-semibold hover:bg-amber-500/30"
            >
              Lihat
            </button>
          </div>
        )}

        {screens.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-zinc-700 p-8 text-center text-sm text-zinc-400">
            Belum ada layar. Mulai dengan <b className="text-zinc-200">+ Tambah Layar</b>.
          </div>
        ) : (
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
            <SortableContext items={ids} strategy={verticalListSortingStrategy}>
              <ul ref={listRef} className="flex flex-col gap-2" aria-label="Daftar layar">
                {screens.map((s, i) => (
                  <ScreenCard
                    key={ids[i]}
                    id={ids[i]}
                    index={i}
                    total={screens.length}
                    screen={s}
                    active={i === activeIndex}
                    open={open === i}
                    warn={screenHasWarning(s)}
                    onToggle={() => {
                      setOpen(open === i ? null : i)
                      onActivate(i)
                    }}
                    onMove={(to) => move(i, to)}
                    onDuplicate={() => duplicate(i)}
                    onDelete={() => remove(i)}
                    onEdit={(next, key) => edit(i, next, key)}
                  />
                ))}
              </ul>
            </SortableContext>
          </DndContext>
        )}

        <button
          type="button"
          data-onboarding="tambah-layar"
          onClick={() => setAdding(true)}
          className="mt-3 flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-zinc-700 py-3.5 text-sm font-semibold text-zinc-300 transition hover:border-violet-500 hover:text-white"
          title="Tambah layar baru setelah layar yang dipilih"
        >
          <Plus size={18} /> Tambah Layar
        </button>
      </div>
      {adding && <AddScreenDialog onPick={add} onClose={() => setAdding(false)} />}
      {!onboardingDone && !skipOnboarding && screens.length > 0 && <Onboarding steps={onboardingSteps} onFinish={finishOnboarding} />}
    </div>
  )
}
