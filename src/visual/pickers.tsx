import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Check, ChevronDown, ImagePlus, Link2, Plus, Smile, Upload, UserPlus, X } from 'lucide-react'
import { Avatar } from '../screens/common'
import { PhotoButton } from '../photos/PhotoWidgets'
import { newCharacter } from '../state/characters'
import { cx, fileToDataUrl } from '../lib/util'
import { useVisual } from './context'
import { inputCls } from './ui'

/** Panel melayang sederhana; tertutup saat klik di luar atau Esc */
export function Popover({
  open,
  onClose,
  children,
  className,
  align = 'left',
}: {
  open: boolean
  onClose: () => void
  children: ReactNode
  className?: string
  align?: 'left' | 'right'
}) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent | TouchEvent) => {
      if (!ref.current?.contains(e.target as Node)) onClose()
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        onClose()
      }
    }
    // tunda supaya klik pembuka tidak langsung menutup
    const t = setTimeout(() => {
      document.addEventListener('mousedown', onDown)
      document.addEventListener('touchstart', onDown)
    })
    document.addEventListener('keydown', onKey)
    return () => {
      clearTimeout(t)
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('touchstart', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open, onClose])
  if (!open) return null
  return (
    <div
      ref={ref}
      className={cx(
        'absolute z-40 mt-1 rounded-xl border border-zinc-700 bg-zinc-900 p-2 shadow-2xl',
        align === 'right' ? 'right-0' : 'left-0',
        className,
      )}
    >
      {children}
    </div>
  )
}

const SELF = new Set(['aku', 'anda', 'saya'])

/** Nama yang bisa dipilih: karakter terdaftar dulu, lalu nama dari naskah */
export function useNameOptions(extra: string[] = []): string[] {
  const { characters, names } = useVisual()
  const seen = new Set<string>()
  const out: string[] = []
  for (const n of [...characters.map((c) => c.name), ...extra, ...names]) {
    const k = n.trim().toLowerCase()
    if (!k || SELF.has(k) || seen.has(k)) continue
    seen.add(k)
    out.push(n.trim())
  }
  return out
}

/** Baris "+ Karakter baru": daftarkan ke panel Karakter lalu pilih */
export function NewCharacterRow({ onCreated }: { onCreated: (name: string) => void }) {
  const { characters, setCharacters } = useVisual()
  const [editing, setEditing] = useState(false)
  const [name, setName] = useState('')
  const save = () => {
    const n = name.trim()
    if (!n) return setEditing(false)
    if (!characters.some((c) => c.name.toLowerCase() === n.toLowerCase())) setCharacters([...characters, newCharacter(n)])
    onCreated(n)
    setName('')
    setEditing(false)
  }
  if (!editing)
    return (
      <button
        type="button"
        onClick={() => setEditing(true)}
        className="flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-dashed border-zinc-600 px-2.5 py-1 text-xs text-zinc-300 hover:border-violet-500 hover:text-white"
      >
        <UserPlus size={13} /> Karakter baru
      </button>
    )
  return (
    <span className="flex items-center gap-1">
      <input
        autoFocus
        value={name}
        onChange={(e) => setName(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault()
            save()
          }
          if (e.key === 'Escape') setEditing(false)
        }}
        onBlur={save}
        placeholder="Nama karakter"
        aria-label="Nama karakter baru"
        className={cx(inputCls, 'h-7 w-36 py-0 text-xs')}
      />
    </span>
  )
}

/** Pilih satu karakter (dropdown) */
export function NamePicker({
  value,
  onChange,
  label = 'Pilih karakter',
  allowSelf,
}: {
  value: string
  onChange: (name: string) => void
  label?: string
  allowSelf?: boolean
}) {
  const [open, setOpen] = useState(false)
  const options = useNameOptions(value && !SELF.has(value.toLowerCase()) ? [value] : [])
  const all = allowSelf ? ['Aku', ...options] : options
  return (
    <div className="relative flex items-center gap-2">
      {value && <PhotoButton subject={{ kind: 'character', name: value }} size={32} />}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`${label}: ${value || 'belum dipilih'}`}
        className={cx(inputCls, 'flex min-w-0 flex-1 items-center gap-2 text-left')}
      >
        <span className="min-w-0 flex-1 truncate">{value || 'Pilih…'}</span>
        <ChevronDown size={14} className="shrink-0 text-zinc-500" />
      </button>
      <Popover open={open} onClose={() => setOpen(false)} className="w-64">
        <ul role="listbox" aria-label={label} className="thin-scroll max-h-60 overflow-y-auto">
          {all.map((n) => (
            <li key={n}>
              <button
                type="button"
                role="option"
                aria-selected={n === value}
                onClick={() => {
                  onChange(n)
                  setOpen(false)
                }}
                className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm text-zinc-200 hover:bg-zinc-800"
              >
                <Avatar name={n} size={22} />
                <span className="flex-1 truncate">{n}</span>
                {n === value && <Check size={14} className="text-violet-400" />}
              </button>
            </li>
          ))}
        </ul>
        <div className="mt-2 border-t border-zinc-800 pt-2">
          <NewCharacterRow
            onCreated={(n) => {
              onChange(n)
              setOpen(false)
            }}
          />
        </div>
      </Popover>
    </div>
  )
}

// ---------------------------------------------------------------------------

/** Pilih gambar dari panel Gambar, upload baru, atau URL */
export function ImagePickerPanel({ onPick, onClose }: { onPick: (name: string) => void; onClose: () => void }) {
  const { assets, setAssets, notify } = useVisual()
  const fileRef = useRef<HTMLInputElement>(null)
  const [url, setUrl] = useState('')
  const [busy, setBusy] = useState(false)
  const upload = async (files: FileList | null) => {
    const f = files?.[0]
    if (!f) return
    setBusy(true)
    try {
      const dataUrl = await fileToDataUrl(f)
      const name = f.name.replace(/\s+/g, '-').toLowerCase()
      setAssets([...assets.filter((a) => a.name !== name), { name, dataUrl }])
      onPick(name)
      onClose()
    } catch {
      notify('Gambar tidak bisa dibaca', 'error')
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="w-72">
      <div className="mb-2 flex items-center justify-between">
        <span className="text-xs font-semibold text-zinc-300">Pilih gambar</span>
        <button type="button" onClick={onClose} aria-label="Tutup" className="rounded p-1 text-zinc-500 hover:text-zinc-200">
          <X size={14} />
        </button>
      </div>
      {assets.length > 0 ? (
        <div className="thin-scroll grid max-h-44 grid-cols-4 gap-1.5 overflow-y-auto">
          {assets.map((a) => (
            <button
              key={a.name}
              type="button"
              title={a.name}
              onClick={() => {
                onPick(a.name)
                onClose()
              }}
              className="overflow-hidden rounded-lg ring-1 ring-zinc-700 hover:ring-violet-500"
            >
              <img src={a.dataUrl} alt={a.name} className="h-14 w-full object-cover" />
            </button>
          ))}
        </div>
      ) : (
        <p className="text-xs text-zinc-500">Belum ada gambar di panel Gambar.</p>
      )}
      <button
        type="button"
        onClick={() => fileRef.current?.click()}
        className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-lg bg-zinc-800 py-2 text-xs font-semibold text-zinc-200 hover:bg-zinc-700"
      >
        <Upload size={14} /> {busy ? 'Memproses…' : 'Upload gambar'}
      </button>
      <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => upload(e.target.files)} />
      <div className="mt-2 flex gap-1.5">
        <div className="relative flex-1">
          <Link2 size={13} className="absolute left-2 top-1/2 -translate-y-1/2 text-zinc-500" />
          <input
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="atau tempel URL / nama file"
            aria-label="URL atau nama file gambar"
            className={cx(inputCls, 'pl-7 text-xs')}
          />
        </div>
        <button
          type="button"
          disabled={!url.trim()}
          onClick={() => {
            onPick(url.trim())
            onClose()
          }}
          className="rounded-lg bg-violet-600 px-2.5 text-xs font-semibold text-white disabled:opacity-40"
        >
          Pakai
        </button>
      </div>
    </div>
  )
}

/** Tombol + popover pemilih gambar */
export function ImagePickerButton({
  value,
  onChange,
  label = 'Gambar',
  allowClear,
}: {
  value?: string
  onChange: (v: string | undefined) => void
  label?: string
  allowClear?: boolean
}) {
  const [open, setOpen] = useState(false)
  const { assets } = useVisual()
  const asset = value ? assets.find((a) => a.name.toLowerCase() === value.toLowerCase()) : undefined
  return (
    <div className="relative flex items-center gap-2">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label={`${label}: ${value || 'belum dipilih'}`}
        className={cx(inputCls, 'flex items-center gap-2 text-left')}
      >
        {asset ? (
          <img src={asset.dataUrl} alt="" className="h-6 w-6 shrink-0 rounded object-cover" />
        ) : (
          <ImagePlus size={15} className="shrink-0 text-zinc-500" />
        )}
        <span className="min-w-0 flex-1 truncate">{value || 'Pilih gambar…'}</span>
      </button>
      {allowClear && value && (
        <button type="button" onClick={() => onChange(undefined)} aria-label="Hapus gambar" className="rounded p-1 text-zinc-500 hover:text-red-300">
          <X size={14} />
        </button>
      )}
      <Popover open={open} onClose={() => setOpen(false)}>
        <ImagePickerPanel onPick={(n) => onChange(n)} onClose={() => setOpen(false)} />
      </Popover>
    </div>
  )
}

// ---------------------------------------------------------------------------

export const EMOJIS = [
  '😂', '🤣', '😭', '🥺', '😍', '🥰', '😘', '😊', '🙂', '🙃', '😅', '😆',
  '😳', '😱', '😤', '😡', '🤔', '🙄', '😴', '🤫', '😎', '🤡', '💀', '👀',
  '❤️', '💔', '💕', '🔥', '✨', '🙏', '👍', '👏', '🙌', '💪', '🤝', '✌️',
  '🎉', '🎂', '🍜', '☕', '🌧️', '🌙', '📚', '📱', '💸', '🏃', '🫶', '🥲',
]

export function EmojiPicker({ onPick, label = 'Emoji' }: { onPick: (e: string) => void; label?: string }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label={label}
        title={label}
        aria-expanded={open}
        className="flex h-9 w-9 items-center justify-center rounded-full text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100"
      >
        <Smile size={19} />
      </button>
      <Popover open={open} onClose={() => setOpen(false)} className="bottom-full mb-1 w-[264px]">
        <div className="grid grid-cols-8 gap-0.5">
          {EMOJIS.map((e) => (
            <button
              key={e}
              type="button"
              onClick={() => {
                onPick(e)
                setOpen(false)
              }}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-lg hover:bg-zinc-800"
              aria-label={`Emoji ${e}`}
            >
              {e}
            </button>
          ))}
        </div>
      </Popover>
    </div>
  )
}

export function AddChipButton({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-zinc-700 py-2 text-xs font-semibold text-zinc-300 hover:border-violet-500 hover:text-white"
    >
      <Plus size={14} /> {children}
    </button>
  )
}
