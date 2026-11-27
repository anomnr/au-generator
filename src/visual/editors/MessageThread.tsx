import { useMemo, useRef, useState, type KeyboardEvent } from 'react'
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
import {
  ArrowDown,
  ArrowUp,
  Ban,
  BookImage,
  CheckCheck,
  Clock,
  CornerUpLeft,
  Eye,
  GripVertical,
  Image as ImageIcon,
  Info,
  Mic,
  MoreHorizontal,
  Plus,
  SendHorizontal,
  SmilePlus,
  Trash2,
  X,
} from 'lucide-react'
import type { DmItem, MessageContent, MessageItem } from '../../parser'
import { Avatar } from '../../screens/common'
import { PhotoButton } from '../../photos/PhotoWidgets'
import { useCharacter } from '../../screens/context'
import { cx } from '../../lib/util'
import { DraftInput, DraftTextarea, Field, IconBtn, Segmented, TimeInput, inputCls } from '../ui'
import { EmojiPicker, EMOJIS, ImagePickerButton, ImagePickerPanel, NamePicker, NewCharacterRow, Popover, useNameOptions } from '../pickers'
import { autoTimeAt, convertContent, fromEntries, isSelf, newMessage, quoteOf, toEntries, type Entry } from './messages'

interface Props {
  variant: 'chat' | 'dm'
  items: DmItem[]
  /** Jam pesan pertama bila otomatis */
  start: string
  group: boolean
  /** Lawan bicara (DM / chat personal) */
  contact?: string
  typing?: string
  onChange: (items: DmItem[], typing: string | undefined, mergeKey?: string) => void
}

// ---------------------------------------------------------------------------
// Gelembung mini
// ---------------------------------------------------------------------------

function ContentPreview({ c }: { c: MessageContent }) {
  switch (c.type) {
    case 'text':
      return <span className="whitespace-pre-wrap break-words">{c.text}</span>
    case 'image':
      return (
        <span className="flex items-center gap-1.5">
          <ImageIcon size={14} className="shrink-0 opacity-70" />
          <span className="truncate opacity-80">{c.src}</span>
          {c.caption && <span className="whitespace-pre-wrap break-words">· {c.caption}</span>}
        </span>
      )
    case 'voice':
      return (
        <span className="flex items-center gap-1.5">
          <Mic size={14} className="opacity-70" /> Pesan suara {c.duration}
        </span>
      )
    case 'deleted':
      return (
        <span className="flex items-center gap-1.5 italic opacity-70">
          <Ban size={13} /> Pesan dihapus
        </span>
      )
    case 'reply':
      return (
        <span className="block">
          <span className="mb-1 block rounded border-l-2 border-current/60 bg-black/20 px-1.5 py-0.5 text-[11px] opacity-80">
            <b>{c.replyTo}</b>: {c.quote}
          </span>
          <span className="whitespace-pre-wrap break-words">{c.text}</span>
        </span>
      )
    case 'story-reply':
      return (
        <span className="block">
          <span className="mb-1 flex items-center gap-1 text-[11px] opacity-70">
            <BookImage size={12} /> balas story · {c.src}
          </span>
          <span className="whitespace-pre-wrap break-words">{c.text}</span>
        </span>
      )
  }
}

function SenderName({ name }: { name: string }) {
  const ch = useCharacter(name)
  return (
    <span className="mb-0.5 block text-[11px] font-semibold" style={{ color: ch.color }}>
      {ch.name}
    </span>
  )
}

function MiniItem({
  entry,
  variant,
  group,
  showName,
  time,
}: {
  entry: Entry
  variant: 'chat' | 'dm'
  group: boolean
  showName: boolean
  time?: string
}) {
  const it = entry.item
  if (it.type === 'system')
    return (
      <div className="flex justify-center">
        <span className="rounded-md bg-zinc-800 px-2 py-0.5 text-[11px] text-zinc-400">{it.text}</span>
      </div>
    )
  if (it.type === 'seen')
    return (
      <div className="flex items-center justify-end gap-1 pr-1 text-[11px] text-zinc-500">
        <Eye size={12} /> Dilihat
      </div>
    )
  const out = it.outgoing
  const bubble = out
    ? variant === 'dm'
      ? 'bg-gradient-to-br from-violet-600 to-blue-600 text-white'
      : 'bg-emerald-800 text-emerald-50'
    : 'bg-zinc-800 text-zinc-100'
  return (
    <div className={cx('flex items-end gap-1.5', out ? 'justify-end' : 'justify-start')}>
      {!out && <Avatar name={it.from} size={22} className={cx(!showName && 'invisible')} />}
      <div className="max-w-[82%]">
        <div className={cx('rounded-2xl px-3 py-1.5 text-[13px] leading-snug', bubble, out ? 'rounded-br-md' : 'rounded-bl-md')}>
          {!out && group && showName && <SenderName name={it.from} />}
          <ContentPreview c={it.content} />
          <span className="ml-2 inline-flex translate-y-0.5 items-center gap-0.5 whitespace-nowrap text-[10px] opacity-60">
            {entry.explicit && <Clock size={9} aria-label="jam manual" />}
            {time}
            {out && variant === 'chat' && <CheckCheck size={11} />}
          </span>
        </div>
        {it.reactions.length > 0 && (
          <div className={cx('-mt-1 flex', out ? 'justify-end pr-2' : 'pl-2')}>
            <span className="rounded-full bg-zinc-700 px-1.5 text-xs ring-2 ring-zinc-900">
              {[...new Set(it.reactions.map((r) => r.emoji))].join('')}
            </span>
          </div>
        )}
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Editor satu pesan (inline)
// ---------------------------------------------------------------------------

const TYPE_OPTIONS = (dm: boolean) =>
  [
    { value: 'text', label: 'Teks' },
    { value: 'image', label: 'Gambar' },
    { value: 'voice', label: 'VN' },
    { value: 'deleted', label: 'Dihapus' },
    { value: 'reply', label: 'Balasan' },
    ...(dm ? [{ value: 'story-reply', label: 'Balas story' }] : []),
  ] as { value: MessageContent['type']; label: string }[]

function MessageEdit({
  entry,
  index,
  entries,
  autoTime,
  variant,
  onUpdate,
  onRemove,
  onMove,
  onClose,
}: {
  entry: Entry
  index: number
  entries: Entry[]
  autoTime: string
  variant: 'chat' | 'dm'
  onUpdate: (e: Entry, mergeKey?: string) => void
  onRemove: () => void
  onMove: (to: number) => void
  onClose: () => void
}) {
  const it = entry.item
  const tools = (
    <div className="mt-3 flex flex-wrap items-center gap-1">
      <IconBtn label="Naikkan" onClick={() => onMove(index - 1)} disabled={index === 0}>
        <ArrowUp size={15} />
      </IconBtn>
      <IconBtn label="Turunkan" onClick={() => onMove(index + 1)} disabled={index === entries.length - 1}>
        <ArrowDown size={15} />
      </IconBtn>
      <button
        type="button"
        onClick={onRemove}
        className="ml-auto flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-red-300 hover:bg-red-500/10"
      >
        <Trash2 size={13} /> Hapus
      </button>
      <button type="button" onClick={onClose} className="rounded-lg bg-zinc-800 px-2.5 py-1 text-xs text-zinc-200 hover:bg-zinc-700">
        Selesai
      </button>
    </div>
  )

  if (it.type === 'system')
    return (
      <div className="rounded-xl border border-zinc-700 bg-zinc-950 p-3">
        <Field label="Pesan sistem (di tengah)">
          <DraftInput value={it.text} onCommit={(v) => v.trim() && onUpdate({ ...entry, item: { ...it, text: v.trim() } })} />
        </Field>
        {tools}
      </div>
    )
  if (it.type === 'seen')
    return (
      <div className="rounded-xl border border-zinc-700 bg-zinc-950 p-3">
        <p className="text-xs text-zinc-400">Label “Dilihat” di bawah pesan terakhir.</p>
        {tools}
      </div>
    )

  const m = it
  const set = (patch: Partial<MessageItem>, mergeKey?: string) => onUpdate({ ...entry, item: { ...m, ...patch } }, mergeKey)
  const setContent = (c: MessageContent, mergeKey?: string) => set({ content: c }, mergeKey)
  const c = m.content
  const previous = entries.slice(0, index).flatMap((e) => (e.item.type === 'message' ? [e.item] : []))

  return (
    <div className="rounded-xl border border-zinc-700 bg-zinc-950 p-3">
      <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
        <Field label="Pengirim">
          <NamePicker
            value={m.outgoing ? 'Aku' : m.from}
            allowSelf
            onChange={(n) => set(isSelf(n) ? { from: 'Aku', outgoing: true } : { from: n, outgoing: false })}
          />
        </Field>
        <Field label="Jam" hint={entry.explicit ? 'manual' : `otomatis: ${autoTime}`}>
          <div className="flex items-center gap-1">
            <TimeInput
              value={entry.explicit ? m.time : ''}
              allowEmpty
              ariaLabel="Jam pesan (kosongkan untuk otomatis)"
              onCommit={(v) => onUpdate(v ? { item: { ...m, time: v }, explicit: true } : { item: m, explicit: false })}
            />
          </div>
        </Field>
      </div>
      <div className="mt-3">
        <Segmented<MessageContent['type']>
          label="Jenis pesan"
          value={c.type}
          options={TYPE_OPTIONS(variant === 'dm')}
          onChange={(t) => setContent(convertContent(c, t))}
        />
      </div>
      <div className="mt-3 grid gap-3">
        {c.type === 'text' && (
          <DraftTextarea
            value={c.text}
            rows={2}
            aria-label="Isi pesan"
            onCommit={(v) => v.trim() && setContent({ type: 'text', text: v.replace(/\s+$/, '') }, `pesan-${index}`)}
          />
        )}
        {c.type === 'image' && (
          <>
            <ImagePickerButton value={c.src} onChange={(v) => v && setContent({ ...c, src: v })} />
            <DraftInput
              value={c.caption ?? ''}
              placeholder="Caption (opsional)"
              ariaLabel="Caption gambar"
              onCommit={(v) => setContent({ ...c, caption: v.trim() || undefined }, `pesan-${index}`)}
            />
          </>
        )}
        {c.type === 'voice' && (
          <Field label="Durasi">
            <DraftInput value={c.duration} placeholder="0:15" onCommit={(v) => v.trim() && setContent({ ...c, duration: v.trim() })} />
          </Field>
        )}
        {c.type === 'reply' && (
          <>
            <Field label="Membalas pesan">
              <select
                className={inputCls}
                value=""
                onChange={(e) => {
                  const target = previous[Number(e.target.value)]
                  if (target) setContent({ ...c, replyTo: target.outgoing ? 'Aku' : target.from, quote: quoteOf(target) })
                }}
              >
                <option value="">
                  {c.replyTo}: {c.quote}
                </option>
                {previous.map((p, i) => (
                  <option key={i} value={i}>
                    {(p.outgoing ? 'Aku' : p.from) + ': ' + quoteOf(p, 50)}
                  </option>
                ))}
              </select>
            </Field>
            <DraftTextarea
              value={c.text}
              rows={2}
              aria-label="Isi balasan"
              onCommit={(v) => setContent({ ...c, text: v.replace(/\s+$/, '') }, `pesan-${index}`)}
            />
          </>
        )}
        {c.type === 'story-reply' && (
          <>
            <ImagePickerButton value={c.src} label="Gambar story" onChange={(v) => v && setContent({ ...c, src: v })} />
            <DraftTextarea value={c.text} rows={2} aria-label="Isi balasan story" onCommit={(v) => setContent({ ...c, text: v.trim() }, `pesan-${index}`)} />
          </>
        )}
      </div>
      <div className="mt-3">
        <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-zinc-500">Reaksi</span>
        <div className="flex flex-wrap items-center gap-1.5">
          {m.reactions.map((r, i) => (
            <span key={i} className="flex items-center gap-1 rounded-full bg-zinc-800 py-0.5 pl-2 pr-1 text-xs text-zinc-300">
              {r.emoji} <span className="text-zinc-500">{r.from}</span>
              <button
                type="button"
                aria-label={`Hapus reaksi ${r.emoji} dari ${r.from}`}
                onClick={() => set({ reactions: m.reactions.filter((_, j) => j !== i) })}
                className="rounded-full p-0.5 hover:bg-zinc-700"
              >
                <X size={11} />
              </button>
            </span>
          ))}
          <ReactionAdder onAdd={(emoji, from) => set({ reactions: [...m.reactions, { emoji, from }] })} />
        </div>
      </div>
      {tools}
    </div>
  )
}

function ReactionAdder({ onAdd }: { onAdd: (emoji: string, from: string) => void }) {
  const [open, setOpen] = useState(false)
  const [from, setFrom] = useState('')
  const options = useNameOptions()
  const who = from || options[0] || 'Aku'
  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-1 rounded-full border border-dashed border-zinc-600 px-2 py-0.5 text-xs text-zinc-400 hover:text-zinc-100"
      >
        <SmilePlus size={13} /> Reaksi
      </button>
      <Popover open={open} onClose={() => setOpen(false)} className="w-72">
        <Field label="Dari">
          <NamePicker value={who} allowSelf onChange={setFrom} />
        </Field>
        <div className="mt-2 grid grid-cols-8 gap-0.5">
          {EMOJIS.slice(0, 32).map((e) => (
            <button
              key={e}
              type="button"
              aria-label={`Reaksi ${e}`}
              onClick={() => {
                onAdd(e, isSelf(who) ? 'Aku' : who)
                setOpen(false)
              }}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-lg hover:bg-zinc-800"
            >
              {e}
            </button>
          ))}
        </div>
      </Popover>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Baris yang bisa diseret
// ---------------------------------------------------------------------------

function SortableRow({ id, children, onOpen, selected }: { id: string; children: React.ReactNode; onOpen: () => void; selected: boolean }) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id })
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cx('group relative flex items-start gap-0.5', isDragging && 'z-10 opacity-80')}
    >
      <button
        ref={setActivatorNodeRef}
        type="button"
        {...attributes}
        {...listeners}
        aria-label="Seret untuk memindahkan pesan"
        className="mt-1 flex h-6 w-5 shrink-0 cursor-grab touch-none items-center justify-center rounded text-zinc-700 opacity-60 hover:text-zinc-300 group-hover:opacity-100 focus-visible:opacity-100"
      >
        <GripVertical size={13} />
      </button>
      <button
        type="button"
        onClick={onOpen}
        aria-expanded={selected}
        className={cx(
          'min-w-0 flex-1 rounded-xl p-1 text-left transition',
          selected ? 'bg-violet-500/10 ring-1 ring-violet-500/60' : 'hover:bg-zinc-800/50',
        )}
        title="Klik untuk mengedit"
      >
        {children}
      </button>
    </li>
  )
}

// ---------------------------------------------------------------------------
// Composer
// ---------------------------------------------------------------------------

type Menu = null | 'plus' | 'image' | 'vn' | 'reply' | 'react' | 'story'

function SenderChips({
  chips,
  current,
  onPick,
}: {
  chips: string[]
  current: string
  onPick: (name: string) => void
}) {
  return (
    <div data-onboarding="pengirim" role="radiogroup" aria-label="Pengirim pesan" className="thin-scroll flex items-center gap-1.5 overflow-x-auto pb-1">
      {['Aku', ...chips].map((n) => {
        const on = n === current
        // Avatar = tombol ganti foto; nama = pilih pengirim
        return (
          <div
            key={n}
            className={cx(
              'flex shrink-0 items-center rounded-full p-0.5 text-xs font-medium transition',
              on ? 'bg-violet-600 text-white' : 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700',
            )}
          >
            <PhotoButton subject={{ kind: 'character', name: n }} size={24} />
            <button
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => onPick(n)}
              title={n === 'Aku' ? 'Pesan keluar (kanan)' : `Pesan dari ${n}`}
              className="self-stretch rounded-full pl-1.5 pr-2.5"
            >
              {n === 'Aku' ? 'Aku (kanan)' : n}
            </button>
          </div>
        )
      })}
      <NewCharacterRow onCreated={onPick} />
    </div>
  )
}

// ---------------------------------------------------------------------------

export function MessageThread({ variant, items, start, group, contact, typing, onChange }: Props) {
  const entries = useMemo(() => toEntries(items, start), [items, start])
  const [editIdx, setEditIdx] = useState<number | null>(null)
  const participants = useMemo(() => {
    const out: string[] = []
    if (contact && !isSelf(contact)) out.push(contact)
    for (const it of items) if (it.type === 'message' && !it.outgoing && !out.includes(it.from)) out.push(it.from)
    return out
  }, [items, contact])
  const others = useNameOptions(participants)
  const chips = useMemo(() => [...new Set([...participants, ...others])], [participants, others])
  const [sender, setSender] = useState<string>(() => participants[0] ?? 'Aku')
  const [text, setText] = useState('')
  const [replyTo, setReplyTo] = useState<number | null>(null)
  const [menu, setMenu] = useState<Menu>(null)
  const [vn, setVn] = useState('0:15')
  const taRef = useRef<HTMLTextAreaElement>(null)

  const commit = (next: Entry[], mergeKey?: string, nextTyping = typing) => onChange(fromEntries(next, start), nextTyping, mergeKey)
  const outgoing = isSelf(sender)
  const fromName = outgoing ? 'Aku' : sender

  const send = (content: MessageContent) => {
    commit([...entries, { item: newMessage(fromName, outgoing, content), explicit: false }])
    setReplyTo(null)
  }

  const sendText = () => {
    const t = text.replace(/\s+$/, '')
    if (!t.trim()) return
    const target = replyTo !== null ? entries[replyTo]?.item : null
    if (target && target.type === 'message') {
      send({ type: 'reply', replyTo: target.outgoing ? 'Aku' : target.from, quote: quoteOf(target), text: t })
    } else send({ type: 'text', text: t })
    setText('')
    taRef.current?.focus()
  }

  // Tab berputar di antara "Aku" dan peserta chat ini (bukan semua karakter)
  const cycleSender = (dir: 1 | -1) => {
    const people = participants.length ? participants : chips
    const list = ['Aku', ...people, ...(people.includes(sender) || isSelf(sender) ? [] : [sender])]
    const i = list.indexOf(sender)
    setSender(list[(i + dir + list.length) % list.length])
  }

  const onKey = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault()
      sendText()
    } else if (e.key === 'Tab') {
      e.preventDefault()
      cycleSender(e.shiftKey ? -1 : 1)
    } else if (e.key === 'Escape') {
      ;(e.target as HTMLTextAreaElement).blur()
    }
  }

  const insertEmoji = (emo: string) => {
    const ta = taRef.current
    if (!ta) return setText((t) => t + emo)
    const s = ta.selectionStart
    const next = text.slice(0, s) + emo + text.slice(ta.selectionEnd)
    setText(next)
    requestAnimationFrame(() => {
      ta.focus()
      ta.setSelectionRange(s + emo.length, s + emo.length)
    })
  }

  const messages = entries.flatMap((e, i) => (e.item.type === 'message' ? [{ m: e.item, i }] : []))
  const lastMsgIdx = messages.length ? messages[messages.length - 1].i : null
  const typingText = variant === 'dm' || !group ? 'mengetik...' : `${outgoing ? participants[0] ?? 'Seseorang' : sender} sedang mengetik...`

  // ---- DnD
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 180, tolerance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )
  const ids = entries.map((_, i) => `pesan-${i}`)
  const moveTo = (from: number, to: number) => {
    if (to < 0 || to >= entries.length || from === to) return
    const next = [...entries]
    const [x] = next.splice(from, 1)
    next.splice(to, 0, x)
    commit(next)
    if (editIdx === from) setEditIdx(to)
  }
  const onDragEnd = (e: DragEndEvent) => {
    if (!e.over) return
    moveTo(ids.indexOf(String(e.active.id)), ids.indexOf(String(e.over.id)))
  }

  const menuItem = (icon: React.ReactNode, label: string, onClick: () => void, hint?: string) => (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left text-sm text-zinc-200 hover:bg-zinc-800"
    >
      <span className="text-zinc-400">{icon}</span>
      <span className="flex-1">{label}</span>
      {hint && <span className="text-[11px] text-zinc-500">{hint}</span>}
    </button>
  )

  return (
    // `contents`: composer sticky memakai seluruh editor layar sebagai batasnya,
    // jadi tetap menempel di bawah walau daftar pesan belum terlihat
    <div className="contents">
      {entries.length === 0 ? (
        <p className="rounded-xl border border-dashed border-zinc-700 p-4 text-center text-xs text-zinc-500">
          Belum ada pesan. Pilih pengirim di bawah, lalu ketik pesannya.
        </p>
      ) : (
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
          <SortableContext items={ids} strategy={verticalListSortingStrategy}>
            <ul className="flex flex-col gap-1" aria-label="Daftar pesan">
              {entries.map((e, i) => {
                const prev = entries[i - 1]?.item
                const showName =
                  e.item.type === 'message' &&
                  !(prev?.type === 'message' && prev.from === e.item.from && prev.outgoing === e.item.outgoing)
                return (
                  <SortableRow key={ids[i]} id={ids[i]} selected={editIdx === i} onOpen={() => setEditIdx(editIdx === i ? null : i)}>
                    <MiniItem
                      entry={e}
                      variant={variant}
                      group={group}
                      showName={showName}
                      time={e.item.type === 'message' ? e.item.time : undefined}
                    />
                    {editIdx === i && <span className="sr-only">(sedang diedit)</span>}
                  </SortableRow>
                )
              }).flatMap((row, i) =>
                editIdx === i
                  ? [
                      row,
                      <li key={`edit-${i}`} className="pl-5">
                        <MessageEdit
                          entry={entries[i]}
                          index={i}
                          entries={entries}
                          autoTime={autoTimeAt(entries, i, start)}
                          variant={variant}
                          onUpdate={(ne, key) => commit(entries.map((x, j) => (j === i ? ne : x)), key)}
                          onRemove={() => {
                            commit(entries.filter((_, j) => j !== i))
                            setEditIdx(null)
                          }}
                          onMove={(to) => moveTo(i, to)}
                          onClose={() => setEditIdx(null)}
                        />
                      </li>,
                    ]
                  : [row],
              )}
            </ul>
          </SortableContext>
        </DndContext>
      )}

      {typing && (
        <div className="mt-2 flex items-center gap-2 rounded-lg bg-zinc-800/60 px-2.5 py-1.5 text-xs text-zinc-300">
          <MoreHorizontal size={14} className="text-emerald-400" />
          <span className="flex-1">Indikator mengetik di header: “{typing}”</span>
          <button type="button" onClick={() => commit(entries, undefined, undefined)} className="text-zinc-500 hover:text-red-300" aria-label="Hapus indikator mengetik">
            <X size={14} />
          </button>
        </div>
      )}

      {/* ---- Composer ---- */}
      <div className="sticky bottom-0 z-20 -mx-3 mt-3 border-t border-zinc-800 bg-zinc-900/95 px-3 pb-2 pt-2 backdrop-blur">
        <SenderChips chips={chips} current={sender} onPick={setSender} />
        {replyTo !== null && entries[replyTo]?.item.type === 'message' && (
          <div className="mb-1.5 flex items-center gap-2 rounded-lg border-l-2 border-violet-500 bg-zinc-800 px-2 py-1 text-xs text-zinc-300">
            <CornerUpLeft size={13} className="shrink-0 text-violet-400" />
            <span className="min-w-0 flex-1 truncate">
              Membalas <b>{(entries[replyTo].item as MessageItem).outgoing ? 'Aku' : (entries[replyTo].item as MessageItem).from}</b>:{' '}
              {quoteOf(entries[replyTo].item as MessageItem)}
            </span>
            <button type="button" onClick={() => setReplyTo(null)} aria-label="Batal membalas" className="text-zinc-500 hover:text-zinc-200">
              <X size={13} />
            </button>
          </div>
        )}
        <div className="flex items-end gap-1">
          <div className="relative">
            <button
              type="button"
              onClick={() => setMenu(menu ? null : 'plus')}
              aria-label="Jenis pesan lain"
              aria-expanded={menu !== null}
              title="Gambar, voice note, balasan, reaksi, dll."
              className="flex h-9 w-9 items-center justify-center rounded-full bg-zinc-800 text-zinc-300 hover:bg-zinc-700"
            >
              <Plus size={19} />
            </button>
            <Popover open={menu !== null} onClose={() => setMenu(null)} className="bottom-full mb-2 w-72">
              {menu === 'plus' && (
                <div>
                  {menuItem(<ImageIcon size={16} />, 'Gambar', () => setMenu('image'), text ? 'teks jadi caption' : undefined)}
                  {menuItem(<Mic size={16} />, 'Voice note', () => setMenu('vn'))}
                  {menuItem(<Ban size={16} />, 'Pesan dihapus', () => {
                    send({ type: 'deleted' })
                    setMenu(null)
                  })}
                  {menuItem(<CornerUpLeft size={16} />, 'Balasan', () => setMenu('reply'), messages.length ? undefined : 'belum ada pesan')}
                  {menuItem(<SmilePlus size={16} />, 'Reaksi', () => setMenu('react'), messages.length ? undefined : 'belum ada pesan')}
                  {menuItem(<Info size={16} />, 'Pesan sistem (tengah)', () => {
                    commit([...entries, { item: { type: 'system', line: 0, text: text.trim() || 'Hari ini' }, explicit: false }])
                    setText('')
                    setMenu(null)
                  }, text.trim() ? 'pakai teks' : '"Hari ini"')}
                  {menuItem(<MoreHorizontal size={16} />, typing ? 'Hapus indikator mengetik' : 'Indikator mengetik', () => {
                    commit(entries, undefined, typing ? undefined : typingText)
                    setMenu(null)
                  })}
                  {variant === 'dm' && (
                    <>
                      {menuItem(<Eye size={16} />, 'Label “Dilihat”', () => {
                        commit([...entries, { item: { type: 'seen', line: 0, from: contact ?? sender }, explicit: false }])
                        setMenu(null)
                      })}
                      {menuItem(<BookImage size={16} />, 'Balas story', () => setMenu('story'))}
                    </>
                  )}
                </div>
              )}
              {(menu === 'image' || menu === 'story') && (
                <ImagePickerPanel
                  onClose={() => setMenu(null)}
                  onPick={(src) => {
                    const t = text.replace(/\s+$/, '')
                    send(menu === 'story' ? { type: 'story-reply', src, text: t } : { type: 'image', src, caption: t || undefined })
                    setText('')
                  }}
                />
              )}
              {menu === 'vn' && (
                <div className="flex items-end gap-2">
                  <Field label="Durasi voice note">
                    <input value={vn} onChange={(e) => setVn(e.target.value)} className={inputCls} placeholder="0:15" autoFocus />
                  </Field>
                  <button
                    type="button"
                    onClick={() => {
                      send({ type: 'voice', duration: vn.trim() || '0:15' })
                      setMenu(null)
                    }}
                    className="rounded-lg bg-violet-600 px-3 py-1.5 text-sm font-semibold text-white"
                  >
                    Kirim
                  </button>
                </div>
              )}
              {menu === 'reply' && (
                <div>
                  <p className="mb-1 px-1 text-xs text-zinc-400">Pilih pesan yang dibalas:</p>
                  <ul className="thin-scroll max-h-60 overflow-y-auto">
                    {[...messages].reverse().map(({ m, i }) => (
                      <li key={i}>
                        <button
                          type="button"
                          onClick={() => {
                            setReplyTo(i)
                            setMenu(null)
                            taRef.current?.focus()
                          }}
                          className="w-full truncate rounded-lg px-2 py-1.5 text-left text-xs text-zinc-200 hover:bg-zinc-800"
                        >
                          <b>{m.outgoing ? 'Aku' : m.from}</b>: {quoteOf(m, 70)}
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {menu === 'react' && lastMsgIdx !== null && (
                <ReactPanel
                  messages={messages}
                  defaultTarget={lastMsgIdx}
                  from={fromName}
                  onReact={(target, emoji) => {
                    commit(
                      entries.map((x, j) =>
                        j === target && x.item.type === 'message'
                          ? { ...x, item: { ...x.item, reactions: [...x.item.reactions, { emoji, from: fromName }] } }
                          : x,
                      ),
                    )
                    setMenu(null)
                  }}
                />
              )}
            </Popover>
          </div>
          <EmojiPicker onPick={insertEmoji} label="Sisipkan emoji" />
          <textarea
            ref={taRef}
            data-onboarding="ketik-pesan"
            data-native-undo=""
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={onKey}
            rows={1}
            placeholder={outgoing ? 'Pesan dari Aku…' : `Pesan dari ${sender}…`}
            aria-label="Ketik pesan. Enter kirim, Shift+Enter baris baru, Tab ganti pengirim, Esc keluar"
            title="Enter: kirim · Shift+Enter: baris baru · Tab: ganti pengirim · Esc: keluar"
            className="thin-scroll max-h-32 min-h-9 flex-1 resize-none rounded-2xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm leading-snug text-zinc-100 outline-none placeholder:text-zinc-600 focus:border-violet-500 [field-sizing:content]"
          />
          <button
            type="button"
            onClick={sendText}
            disabled={!text.trim()}
            aria-label="Kirim pesan"
            title="Kirim (Enter)"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-violet-600 text-white transition hover:bg-violet-500 disabled:opacity-40"
          >
            <SendHorizontal size={17} />
          </button>
        </div>
        <p className="mt-1 hidden text-[10px] text-zinc-500 sm:block">
          Enter kirim · Shift+Enter baris baru · Tab ganti pengirim · klik pesan untuk mengedit
        </p>
      </div>
    </div>
  )
}

function ReactPanel({
  messages,
  defaultTarget,
  from,
  onReact,
}: {
  messages: { m: MessageItem; i: number }[]
  defaultTarget: number
  from: string
  onReact: (target: number, emoji: string) => void
}) {
  const [target, setTarget] = useState(defaultTarget)
  return (
    <div>
      <Field label={`Reaksi dari ${from} ke pesan`}>
        <select className={inputCls} value={target} onChange={(e) => setTarget(Number(e.target.value))}>
          {[...messages].reverse().map(({ m, i }) => (
            <option key={i} value={i}>
              {(m.outgoing ? 'Aku' : m.from) + ': ' + quoteOf(m, 50)}
            </option>
          ))}
        </select>
      </Field>
      <div className="mt-2 grid grid-cols-8 gap-0.5">
        {EMOJIS.slice(0, 32).map((e) => (
          <button
            key={e}
            type="button"
            aria-label={`Reaksi ${e}`}
            onClick={() => onReact(target, e)}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-lg hover:bg-zinc-800"
          >
            {e}
          </button>
        ))}
      </div>
    </div>
  )
}
