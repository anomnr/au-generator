import { useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { ArrowDown, ArrowUp, Dices, ImagePlus, Quote, SendHorizontal, Trash2, X } from 'lucide-react'
import type { ThreadScreenData, TweetPost, TweetScreenData, TweetStats } from '../../parser'
import { Avatar } from '../../screens/common'
import { useAssetsImage } from './useAssetImage'
import { cx } from '../../lib/util'
import { DraftInput, DraftTextarea, Field, IconBtn, SectionTitle, Toggle } from '../ui'
import { EmojiPicker, ImagePickerPanel, NamePicker, NewCharacterRow, Popover, useNameOptions, AddChipButton } from '../pickers'
import { Row, ThemeField } from './common'
import type { ScreenEditorProps } from './index'

// ---------------------------------------------------------------------------
// Statistik acak yang terasa realistis
// ---------------------------------------------------------------------------

/** 1234 → "1,2rb", 56000 → "56rb", 2100000 → "2,1jt" */
export function formatCount(n: number): string {
  const fmt = (v: number, unit: string) => {
    const s = v < 10 ? v.toFixed(1).replace('.', ',').replace(/,0$/, '') : String(Math.round(v))
    return s + unit
  }
  if (n >= 1_000_000) return fmt(n / 1_000_000, 'jt')
  if (n >= 1_000) return fmt(n / 1_000, 'rb')
  return String(Math.round(n))
}

export function randomStats(rand: () => number = Math.random): TweetStats {
  // tayangan 2rb – 3jt (skala log), interaksi sebanding dengan tayangan
  const views = Math.round(10 ** (3.3 + rand() * 3.2))
  const likes = Math.round(views * (0.01 + rand() * 0.05))
  const retweets = Math.round(likes * (0.05 + rand() * 0.2))
  const replies = Math.round(likes * (0.02 + rand() * 0.08))
  return { likes: formatCount(likes), retweets: formatCount(retweets), replies: formatCount(replies), views: formatCount(views) }
}

const STAT_FIELDS: [keyof TweetStats, string][] = [
  ['likes', 'Suka'],
  ['retweets', 'Repost'],
  ['replies', 'Balasan'],
  ['views', 'Tayangan'],
]

function StatsFields({ stats, onChange }: { stats?: TweetStats; onChange: (s: TweetStats | undefined) => void }) {
  const set = (k: keyof TweetStats, v: string) => {
    const next = { ...stats, [k]: v.trim() || undefined }
    const clean = Object.fromEntries(Object.entries(next).filter(([, x]) => x)) as TweetStats
    onChange(Object.keys(clean).length ? clean : undefined)
  }
  return (
    <div>
      <SectionTitle
        action={
          <button
            type="button"
            onClick={() => onChange({ ...stats, ...randomStats() })}
            title="Isi angka acak yang realistis"
            className="flex items-center gap-1 rounded-lg bg-zinc-800 px-2 py-1 text-xs text-zinc-200 hover:bg-zinc-700"
          >
            <Dices size={13} /> Acak
          </button>
        }
      >
        Statistik
      </SectionTitle>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {STAT_FIELDS.map(([k, label]) => (
          <Field key={k} label={label}>
            <DraftInput value={stats?.[k] ?? ''} placeholder="-" onCommit={(v) => set(k, v)} ariaLabel={label} />
          </Field>
        ))}
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------

function ImageThumb({ name, onRemove }: { name: string; onRemove: () => void }) {
  const src = useAssetsImage(name)
  return (
    <span className="relative inline-flex h-16 w-16 overflow-hidden rounded-lg bg-zinc-800 ring-1 ring-zinc-700" title={name}>
      {src ? <img src={src} alt={name} className="h-full w-full object-cover" /> : <span className="m-auto px-1 text-center text-[10px] text-zinc-400">{name}</span>}
      <button
        type="button"
        onClick={onRemove}
        aria-label={`Hapus gambar ${name}`}
        className="absolute right-0.5 top-0.5 rounded-full bg-black/70 p-0.5 text-white hover:bg-red-600"
      >
        <X size={11} />
      </button>
    </span>
  )
}

function ImagesField({ images, onChange, max = 4 }: { images: string[]; onChange: (imgs: string[]) => void; max?: number }) {
  const [open, setOpen] = useState(false)
  return (
    <div>
      <SectionTitle>Gambar ({images.length}/{max})</SectionTitle>
      <div className="flex flex-wrap items-center gap-2">
        {images.map((img, i) => (
          <ImageThumb key={i + img} name={img} onRemove={() => onChange(images.filter((_, j) => j !== i))} />
        ))}
        {images.length < max && (
          <div className="relative">
            <button
              type="button"
              onClick={() => setOpen((o) => !o)}
              aria-label="Tambah gambar"
              className="flex h-16 w-16 flex-col items-center justify-center gap-0.5 rounded-lg border border-dashed border-zinc-600 text-[10px] text-zinc-400 hover:border-violet-500 hover:text-zinc-100"
            >
              <ImagePlus size={18} /> Tambah
            </button>
            <Popover open={open} onClose={() => setOpen(false)}>
              <ImagePickerPanel onPick={(n) => onChange([...images, n])} onClose={() => setOpen(false)} />
            </Popover>
          </div>
        )}
      </div>
    </div>
  )
}

/** Isi tweet: teks, gambar, quote, statistik */
function PostFields({ post, onChange, idx }: { post: TweetPost; onChange: (p: TweetPost, key?: string) => void; idx: string }) {
  const [len, setLen] = useState(post.text.length)
  return (
    <div className="space-y-3">
      <div>
        <DraftTextarea
          value={post.text}
          rows={3}
          aria-label="Isi tweet"
          placeholder="Lagi mikirin apa?"
          onInput={(e) => setLen((e.target as HTMLTextAreaElement).value.length)}
          onCommit={(v) => {
            setLen(v.length)
            onChange({ ...post, text: v.split('\n').map((l) => l.trim()).filter(Boolean).join('\n') }, `tweet-${idx}`)
          }}
        />
        <div className={cx('mt-1 text-right text-[11px] tabular-nums', len > 280 ? 'font-semibold text-amber-400' : 'text-zinc-500')}>
          {len}/280{len > 280 && ' · lebih panjang dari batas tweet biasa'}
        </div>
      </div>
      <ImagesField images={post.images} onChange={(images) => onChange({ ...post, images })} />
      <div>
        <Toggle
          checked={!!post.quote}
          onChange={(on) => onChange({ ...post, quote: on ? { author: 'Raka', text: 'isi tweet yang dikutip' } : undefined })}
          label={
            <span className="flex items-center gap-1.5">
              <Quote size={14} /> Quote tweet
            </span>
          }
        />
        {post.quote && (
          <div className="mt-2 grid gap-2 rounded-xl border border-zinc-800 p-3 sm:grid-cols-[180px_1fr]">
            <NamePicker value={post.quote.author} onChange={(n) => onChange({ ...post, quote: { ...post.quote!, author: n } })} label="Penulis yang dikutip" />
            <DraftInput
              value={post.quote.text}
              ariaLabel="Isi tweet yang dikutip"
              onCommit={(v) => v.trim() && onChange({ ...post, quote: { ...post.quote!, text: v.trim() } }, `quote-${idx}`)}
            />
          </div>
        )}
      </div>
      <StatsFields stats={post.stats} onChange={(stats) => onChange({ ...post, stats })} />
    </div>
  )
}

// ---------------------------------------------------------------------------
// Balasan (composer seperti chat)
// ---------------------------------------------------------------------------

function ReplyRow({
  r,
  i,
  total,
  open,
  onToggle,
  onChange,
  onRemove,
  onMove,
}: {
  r: TweetPost
  i: number
  total: number
  open: boolean
  onToggle: () => void
  onChange: (p: TweetPost, key?: string) => void
  onRemove: () => void
  onMove: (to: number) => void
}) {
  return (
    <li className={cx('rounded-xl', open && 'bg-zinc-950 ring-1 ring-violet-500/50')}>
      <button type="button" onClick={onToggle} aria-expanded={open} className="flex w-full items-start gap-2 rounded-xl p-2 text-left hover:bg-zinc-800/50">
        <Avatar name={r.author} size={26} />
        <span className="min-w-0 flex-1 text-[13px] leading-snug">
          <span className="font-semibold text-zinc-100">{r.author}</span> <span className="text-zinc-500">· {r.time}</span>
          <span className="block whitespace-pre-wrap break-words text-zinc-300">{r.text || <i className="text-zinc-500">(tanpa teks)</i>}</span>
          {r.images.length > 0 && <span className="text-[11px] text-zinc-500">{r.images.length} gambar</span>}
        </span>
      </button>
      {open && (
        <div className="space-y-3 px-3 pb-3">
          <Row>
            <Field label="Penulis">
              <NamePicker value={r.author} onChange={(n) => onChange({ ...r, author: n })} allowSelf />
            </Field>
            <Field label="Waktu">
              <DraftInput value={r.time} onCommit={(v) => v.trim() && onChange({ ...r, time: v.trim() })} placeholder="1j" />
            </Field>
          </Row>
          <DraftTextarea
            value={r.text}
            rows={2}
            aria-label="Isi balasan"
            onCommit={(v) => onChange({ ...r, text: v.split('\n').map((l) => l.trim()).filter(Boolean).join('\n') }, `reply-${i}`)}
          />
          <ImagesField images={r.images} onChange={(images) => onChange({ ...r, images })} />
          <div className="flex items-center gap-1">
            <IconBtn label="Naikkan" onClick={() => onMove(i - 1)} disabled={i === 0}>
              <ArrowUp size={15} />
            </IconBtn>
            <IconBtn label="Turunkan" onClick={() => onMove(i + 1)} disabled={i === total - 1}>
              <ArrowDown size={15} />
            </IconBtn>
            <button type="button" onClick={onRemove} className="ml-auto flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-red-300 hover:bg-red-500/10">
              <Trash2 size={13} /> Hapus balasan
            </button>
          </div>
        </div>
      )}
    </li>
  )
}

function Replies({
  replies,
  mainAuthor,
  mainTime,
  onChange,
}: {
  replies: TweetPost[]
  mainAuthor: string
  mainTime: string
  onChange: (r: TweetPost[], key?: string) => void
}) {
  const participants = useMemo(() => [...new Set(replies.map((r) => r.author))], [replies])
  const others = useNameOptions(participants)
  const chips = useMemo(() => [...new Set([...participants, ...others])], [participants, others])
  const [author, setAuthor] = useState(() => chips.find((c) => c !== mainAuthor) ?? chips[0] ?? 'Raka')
  const [text, setText] = useState('')
  const [open, setOpen] = useState<number | null>(null)
  const taRef = useRef<HTMLTextAreaElement>(null)

  const send = () => {
    const t = text.trim()
    if (!t) return
    onChange([...replies, { line: 0, author, time: mainTime, text: t, images: [], replyingTo: mainAuthor }])
    setText('')
    taRef.current?.focus()
  }
  const onKey = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault()
      send()
    } else if (e.key === 'Tab') {
      e.preventDefault()
      const list = participants.length > 1 ? participants : chips
      const i = list.indexOf(author)
      setAuthor(list[(i + (e.shiftKey ? -1 : 1) + list.length) % list.length])
    } else if (e.key === 'Escape') (e.target as HTMLTextAreaElement).blur()
  }
  const move = (from: number, to: number) => {
    if (to < 0 || to >= replies.length) return
    const next = [...replies]
    const [x] = next.splice(from, 1)
    next.splice(to, 0, x)
    onChange(next)
    setOpen(to)
  }

  return (
    // `contents`: composer balasan menempel di bawah sepanjang editor tweet
    <div className="contents">
      <SectionTitle>Balasan ({replies.length})</SectionTitle>
      {replies.length > 0 && (
        <ul className="mb-2 flex flex-col gap-1">
          {replies.map((r, i) => (
            <ReplyRow
              key={i}
              r={r}
              i={i}
              total={replies.length}
              open={open === i}
              onToggle={() => setOpen(open === i ? null : i)}
              onChange={(p, key) => onChange(replies.map((x, j) => (j === i ? p : x)), key)}
              onRemove={() => {
                onChange(replies.filter((_, j) => j !== i))
                setOpen(null)
              }}
              onMove={(to) => move(i, to)}
            />
          ))}
        </ul>
      )}
      <div className="sticky bottom-0 z-20 -mx-3 border-t border-zinc-800 bg-zinc-900/95 px-3 pb-2 pt-2 backdrop-blur">
        <div role="radiogroup" aria-label="Penulis balasan" className="thin-scroll flex items-center gap-1.5 overflow-x-auto pb-1">
          {chips.map((n) => (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={n === author}
              onClick={() => setAuthor(n)}
              className={cx(
                'flex shrink-0 items-center gap-1.5 rounded-full py-0.5 pl-0.5 pr-2.5 text-xs font-medium',
                n === author ? 'bg-violet-600 text-white' : 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700',
              )}
            >
              <Avatar name={n} size={24} /> {n}
            </button>
          ))}
          <NewCharacterRow onCreated={setAuthor} />
        </div>
        <div className="flex items-end gap-1">
          <EmojiPicker onPick={(e) => setText((t) => t + e)} label="Sisipkan emoji" />
          <textarea
            ref={taRef}
            data-native-undo=""
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={onKey}
            rows={1}
            placeholder={`Balasan dari ${author}…`}
            aria-label="Ketik balasan. Enter kirim, Tab ganti penulis"
            className="thin-scroll max-h-32 min-h-9 flex-1 resize-none rounded-2xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 outline-none placeholder:text-zinc-600 focus:border-violet-500 [field-sizing:content]"
          />
          <button
            type="button"
            onClick={send}
            disabled={!text.trim()}
            aria-label="Kirim balasan"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-violet-600 text-white hover:bg-violet-500 disabled:opacity-40"
          >
            <SendHorizontal size={17} />
          </button>
        </div>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------

export function TweetEditor({ screen: s, onChange }: ScreenEditorProps<TweetScreenData>) {
  const main = s.main
  return (
    <div className="space-y-3">
      <Row>
        <Field label="Penulis">
          <NamePicker
            value={main.author}
            onChange={(n) => onChange({ ...s, main: { ...main, author: n }, replies: s.replies.map((r) => ({ ...r, replyingTo: n })) })}
            allowSelf
          />
        </Field>
        <Field label="Waktu" hint="mis. 2j, 18:30, atau 27 Nov">
          <DraftInput value={main.time} onCommit={(v) => v.trim() && onChange({ ...s, main: { ...main, time: v.trim() } })} />
        </Field>
      </Row>
      <PostFields post={main} idx="main" onChange={(p, key) => onChange({ ...s, main: p }, key)} />
      <ThemeField screen={s} onChange={onChange} />
      <Replies
        replies={s.replies}
        mainAuthor={main.author}
        mainTime={main.time}
        onChange={(replies, key) => onChange({ ...s, replies }, key)}
      />
    </div>
  )
}

export function ThreadEditor({ screen: s, onChange }: ScreenEditorProps<ThreadScreenData>) {
  const setPost = (i: number, p: TweetPost, key?: string) => onChange({ ...s, posts: s.posts.map((x, j) => (j === i ? p : x)) }, key)
  const move = (from: number, to: number) => {
    if (to < 0 || to >= s.posts.length) return
    const posts = [...s.posts]
    const [x] = posts.splice(from, 1)
    posts.splice(to, 0, x)
    onChange({ ...s, posts })
  }
  return (
    <div className="space-y-3">
      <Row>
        <Field label="Penulis thread">
          <NamePicker
            value={s.author}
            onChange={(n) => onChange({ ...s, author: n, posts: s.posts.map((p) => ({ ...p, author: n })) })}
            allowSelf
          />
        </Field>
        <Field label="Waktu">
          <DraftInput
            value={s.time}
            onCommit={(v) => v.trim() && onChange({ ...s, time: v.trim(), posts: s.posts.map((p) => ({ ...p, time: v.trim() })) })}
          />
        </Field>
      </Row>
      <ThemeField screen={s} onChange={onChange} />
      <ol className="space-y-3">
        {s.posts.map((p, i) => (
          <li key={i} className="relative rounded-xl border border-zinc-800 bg-zinc-950 p-3">
            {i < s.posts.length - 1 && <span aria-hidden className="absolute -bottom-3 left-6 h-3 w-0.5 bg-zinc-700" />}
            <div className="mb-2 flex items-center gap-1">
              <span className="text-xs font-bold text-zinc-400">Tweet {i + 1}</span>
              <span className="flex-1" />
              <IconBtn label="Naikkan" onClick={() => move(i, i - 1)} disabled={i === 0}>
                <ArrowUp size={15} />
              </IconBtn>
              <IconBtn label="Turunkan" onClick={() => move(i, i + 1)} disabled={i === s.posts.length - 1}>
                <ArrowDown size={15} />
              </IconBtn>
              <IconBtn label="Hapus tweet" danger disabled={s.posts.length === 1} onClick={() => onChange({ ...s, posts: s.posts.filter((_, j) => j !== i) })}>
                <Trash2 size={15} />
              </IconBtn>
            </div>
            <PostFields post={p} idx={String(i)} onChange={(np, key) => setPost(i, np, key)} />
          </li>
        ))}
      </ol>
      <AddChipButton onClick={() => onChange({ ...s, posts: [...s.posts, { line: 0, author: s.author, time: s.time, text: 'lanjutan thread', images: [] }] })}>
        Tambah tweet
      </AddChipButton>
    </div>
  )
}

