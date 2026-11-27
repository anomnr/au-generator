/**
 * Alur ganti foto yang dipakai di mana saja (preview, Mode Visual, panel Karakter):
 * klik avatar → menu "Ganti foto / Hapus foto" → pilih/seret/tempel foto →
 * modal crop → foto dikecilkan (256×256, WebP/JPEG) → disimpan di IndexedDB.
 */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from 'react'
import { createPortal } from 'react-dom'
import { ImagePlus, Trash2, Upload } from 'lucide-react'
import type { Asset, Character } from '../state/types'
import { isSelfName } from '../screens/context'
import { findSubjectCharacter, setSubjectAvatar, undoAvatarChange, type CharacterSubject } from './photoState'
import { storageErrorMessage, storeAvatar } from '../state/imageStore'
import { convertHeic, cropToDataUrl, extensionOf, HEIC_MESSAGE, imageFileFrom, isHeic, photoFileProblem } from '../lib/photo'
import { cx } from '../lib/util'
import { CropDialog } from './CropDialog'

/** Siapa yang fotonya diganti */
export type PhotoSubject =
  | { kind: 'character'; name: string; id?: string }
  | { kind: 'group'; title: string; photo?: string; apply: (photo: string | undefined) => void }

export interface PhotoApi {
  /** Buka menu kecil "Ganti foto / Hapus foto" di dekat elemen */
  openMenu: (subject: PhotoSubject, anchor: HTMLElement) => void
  /** Langsung buka pemilih file */
  choose: (subject: PhotoSubject) => void
  /** Pakai file (hasil seret / tempel) → modal crop */
  takeFile: (subject: PhotoSubject, file: File) => void | Promise<void>
  /** Pasang foto dari URL (tanpa crop) */
  setUrl: (subject: PhotoSubject, url: string) => void
  remove: (subject: PhotoSubject) => void
  /** Referensi foto saat ini (idb:…, URL, nama gambar) atau undefined */
  current: (subject: PhotoSubject) => string | undefined
}

const PhotoContext = createContext<PhotoApi | null>(null)

export function usePhotoApi(): PhotoApi | null {
  return useContext(PhotoContext)
}

type Notify = (msg: string, type?: 'info' | 'error', action?: { label: string; onClick: () => void }) => void

interface Props {
  characters: Character[]
  setCharacters: Dispatch<SetStateAction<Character[]>>
  setAssets: Dispatch<SetStateAction<Asset[]>>
  notify: Notify
  children: ReactNode
}

const slug = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40) || 'grup'

export const subjectLabel = (s: PhotoSubject) =>
  s.kind === 'group' ? `Foto grup ${s.title}` : isSelfName(s.name) ? 'Foto kamu (Aku)' : `Foto ${s.name}`

export function PhotoProvider({ characters, setCharacters, setAssets, notify, children }: Props) {
  const fileRef = useRef<HTMLInputElement>(null)
  const pendingSubject = useRef<PhotoSubject | null>(null)
  const [menu, setMenu] = useState<{ subject: PhotoSubject; anchor: HTMLElement } | null>(null)
  const [crop, setCrop] = useState<{ subject: PhotoSubject; src: string } | null>(null)
  const charsRef = useRef(characters)
  charsRef.current = characters

  /**
   * Pasang/hapus foto karakter, lalu tampilkan toast dengan tombol "Urungkan".
   * Foto lama tetap ada di IndexedDB (dibersihkan baru saat editor dibuka lagi),
   * jadi bisa dikembalikan selama toast masih tampil.
   */
  const setCharacterPhoto = useCallback(
    (s: CharacterSubject, ref: string | undefined, message: string) => {
      const change = setSubjectAvatar(charsRef.current, s, ref)
      if (!change.id) return
      charsRef.current = change.list
      setCharacters(change.list)
      notify(message, 'info', {
        label: 'Urungkan',
        onClick: () => setCharacters((cur) => undoAvatarChange(cur, change)),
      })
    },
    [setCharacters, notify],
  )

  const current = useCallback((s: PhotoSubject) => {
    if (s.kind === 'group') return s.photo
    return findSubjectCharacter(charsRef.current, s)?.avatar
  }, [])

  const takeFile = useCallback(
    async (subject: PhotoSubject, input: File) => {
      let file = input
      setMenu(null)
      // HEIC/HEIF (iPhone): konversi ke JPEG dulu; heic2any baru dimuat saat dibutuhkan
      if (isHeic(file)) {
        notify('Mengonversi foto HEIC…')
        try {
          file = await convertHeic(file)
        } catch (err) {
          console.warn(err)
          return notify(HEIC_MESSAGE, 'error')
        }
      }
      const problem = photoFileProblem(file)
      if (problem) return notify(problem, 'error')
      setCrop({ subject, src: URL.createObjectURL(file) })
    },
    [notify],
  )

  const choose = useCallback((subject: PhotoSubject) => {
    pendingSubject.current = subject
    setMenu(null)
    fileRef.current?.click()
  }, [])

  const remove = useCallback(
    (s: PhotoSubject) => {
      setMenu(null)
      if (s.kind === 'group') {
        const prev = s.photo
        s.apply(undefined)
        notify('Foto grup dihapus', 'info', prev ? { label: 'Urungkan', onClick: () => s.apply(prev) } : undefined)
      } else setCharacterPhoto(s, undefined, isSelfName(s.name) ? 'Foto kamu dihapus' : `Foto ${s.name} dihapus`)
    },
    [notify, setCharacterPhoto],
  )

  const setUrl = useCallback(
    (s: PhotoSubject, url: string) => {
      const u = url.trim() || undefined
      if (s.kind === 'group') s.apply(u)
      else setCharacterPhoto(s, u, 'Foto diganti')
    },
    [setCharacterPhoto],
  )

  const closeMenu = useCallback(() => setMenu(null), [])

  const closeCrop = () =>
    setCrop((c) => {
      if (c) URL.revokeObjectURL(c.src)
      return null
    })

  const applyCrop = async (area: { x: number; y: number; width: number; height: number }) => {
    if (!crop) return
    const { subject, src } = crop
    let dataUrl: string
    try {
      dataUrl = await cropToDataUrl(src, area)
    } catch {
      notify('Foto tidak bisa diproses. Coba foto lain (JPG/PNG/WebP).', 'error')
      return
    }
    try {
      if (subject.kind === 'group') {
        const name = `foto-grup-${slug(subject.title)}.${extensionOf(dataUrl)}`
        setAssets((prev) => [...prev.filter((a) => a.name !== name), { name, dataUrl }])
        subject.apply(name)
        notify('Foto grup dipasang')
      } else {
        const ref = await storeAvatar(dataUrl)
        setCharacterPhoto(subject, ref, isSelfName(subject.name) ? 'Foto kamu dipasang' : `Foto ${subject.name} dipasang`)
      }
      closeCrop()
    } catch (err) {
      notify(storageErrorMessage(err), 'error')
    }
  }

  const api = useMemo<PhotoApi>(
    () => ({ openMenu: (subject, anchor) => setMenu({ subject, anchor }), choose, takeFile, setUrl, remove, current }),
    [choose, takeFile, setUrl, remove, current],
  )

  return (
    <PhotoContext.Provider value={api}>
      {children}
      <input
        ref={fileRef}
        type="file"
        accept="image/*,.heic,.heif"
        className="hidden"
        aria-hidden
        tabIndex={-1}
        onChange={(e) => {
          const f = e.target.files?.[0]
          e.target.value = ''
          const s = pendingSubject.current
          if (f && s) takeFile(s, f)
        }}
      />
      {menu && <PhotoMenu {...menu} api={api} onClose={closeMenu} />}
      {crop && <CropDialog src={crop.src} title={subjectLabel(crop.subject)} onCancel={closeCrop} onApply={applyCrop} />}
    </PhotoContext.Provider>
  )
}

// ---------------------------------------------------------------------------
// Menu kecil "Ganti foto / Hapus foto"
// ---------------------------------------------------------------------------

function PhotoMenu({
  subject,
  anchor,
  api,
  onClose,
}: {
  subject: PhotoSubject
  anchor: HTMLElement
  api: PhotoApi
  onClose: () => void
}) {
  const ref = useRef<HTMLDivElement>(null)
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null)
  const has = !!api.current(subject)

  useLayoutEffect(() => {
    const r = anchor.getBoundingClientRect()
    const w = ref.current?.offsetWidth ?? 220
    const h = ref.current?.offsetHeight ?? 120
    let top = r.bottom + 6
    if (top + h > window.innerHeight - 8) top = Math.max(8, r.top - h - 6)
    const left = Math.min(Math.max(8, r.left), window.innerWidth - w - 8)
    setPos({ left, top })
  }, [anchor])

  useEffect(() => {
    ref.current?.querySelector<HTMLButtonElement>('button')?.focus()
    const onDown = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node) && !anchor.contains(e.target as Node)) onClose()
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        onClose()
        anchor.focus?.()
      }
    }
    // Tempel foto (Ctrl+V) selama menu terbuka
    const onPaste = (e: ClipboardEvent) => {
      const f = imageFileFrom(e.clipboardData)
      if (f) {
        e.preventDefault()
        api.takeFile(subject, f)
      }
    }
    const onScroll = (e: Event) => {
      if (!ref.current?.contains(e.target as Node)) onClose()
    }
    document.addEventListener('pointerdown', onDown, true)
    document.addEventListener('keydown', onKey, true)
    window.addEventListener('paste', onPaste)
    window.addEventListener('scroll', onScroll, true)
    window.addEventListener('resize', onClose)
    return () => {
      document.removeEventListener('pointerdown', onDown, true)
      document.removeEventListener('keydown', onKey, true)
      window.removeEventListener('paste', onPaste)
      window.removeEventListener('scroll', onScroll, true)
      window.removeEventListener('resize', onClose)
    }
  }, [anchor, api, subject, onClose])

  const item = 'flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm hover:bg-zinc-800 focus-visible:bg-zinc-800 focus-visible:outline-none'
  return createPortal(
    <div
      ref={ref}
      role="menu"
      aria-label={subjectLabel(subject)}
      data-photo-menu
      className="fixed z-[70] w-56 rounded-xl border border-zinc-700 bg-zinc-900 p-1 text-zinc-100 shadow-2xl"
      style={pos ?? { left: -9999, top: -9999 }}
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault()
        const f = imageFileFrom(e.dataTransfer)
        if (f) api.takeFile(subject, f)
      }}
    >
      <div className="truncate px-2.5 pb-1 pt-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
        {subjectLabel(subject)}
      </div>
      <button type="button" role="menuitem" className={item} onClick={() => api.choose(subject)}>
        {has ? <Upload size={16} className="text-violet-300" /> : <ImagePlus size={16} className="text-violet-300" />}
        {has ? 'Ganti foto' : 'Pasang foto'}
      </button>
      {has && (
        <button type="button" role="menuitem" className={cx(item, 'text-red-300')} onClick={() => api.remove(subject)}>
          <Trash2 size={16} /> Hapus foto
        </button>
      )}
      <p className="px-2.5 pb-1.5 pt-1 text-[11px] leading-snug text-zinc-500">Bisa juga seret foto ke sini atau tempel (Ctrl+V).</p>
    </div>,
    document.body,
  )
}
