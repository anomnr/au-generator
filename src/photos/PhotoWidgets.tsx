import { useState } from 'react'
import { Camera, ImagePlus, Users } from 'lucide-react'
import type { Character } from '../state/types'
import { Avatar, shade } from '../screens/common'
import { isSelfName, useCharacter, useImage } from '../screens/context'
import { cx, initials } from '../lib/util'
import { imageFileFrom } from '../lib/photo'
import { subjectLabel, usePhotoApi, type PhotoSubject } from './PhotoProvider'

/** Ikon kamera kecil di pojok (petunjuk foto bisa diganti) */
function CornerCamera({ size, always }: { size: number; always?: boolean }) {
  const d = Math.max(14, Math.min(24, Math.round(size * 0.42)))
  return (
    <span
      aria-hidden
      className={cx(
        'pointer-events-none absolute flex items-center justify-center rounded-full bg-violet-600 text-white ring-2 ring-zinc-900 transition-opacity',
        always ? 'opacity-100' : 'opacity-0 group-hover/pb:opacity-100 group-focus-visible/pb:opacity-100',
      )}
      style={{ width: d, height: d, right: -3, bottom: -3 }}
    >
      <Camera size={Math.round(d * 0.58)} strokeWidth={2.4} />
    </span>
  )
}

/** Badge hijau "Aku" (pemilik HP belum punya foto) */
export function SelfBadge({ size }: { size: number }) {
  return (
    <span
      className="flex shrink-0 items-center justify-center rounded-full bg-emerald-600 font-bold text-white"
      style={{ width: size, height: size, fontSize: Math.max(9, Math.round(size * 0.38)) }}
    >
      Aku
    </span>
  )
}

function GroupThumb({ photo, size }: { photo?: string; size: number }) {
  const img = useImage(photo)
  if (img.src) return <img src={img.src} alt="" className="shrink-0 rounded-full object-cover" style={{ width: size, height: size }} />
  return (
    <span className="flex shrink-0 items-center justify-center rounded-full bg-zinc-700" style={{ width: size, height: size }}>
      <Users size={Math.round(size * 0.52)} className="text-zinc-300" />
    </span>
  )
}

/** Avatar karakter berdasarkan nama di naskah (atau "Aku") */
function SubjectAvatar({ subject, size }: { subject: PhotoSubject; size: number }) {
  if (subject.kind === 'group') return <GroupThumb photo={subject.photo} size={size} />
  return <NameAvatar name={subject.name} size={size} />
}

function NameAvatar({ name, size }: { name: string; size: number }) {
  const ch = useCharacter(name)
  const img = useImage(ch.avatar)
  if (!img.src && isSelfName(name)) return <SelfBadge size={size} />
  return <Avatar name={name} size={size} />
}

function useHasPhoto(subject: PhotoSubject): boolean {
  const ch = useCharacter(subject.kind === 'character' ? subject.name : '')
  const img = useImage(subject.kind === 'group' ? subject.photo : ch.avatar)
  return !!img.src
}

/**
 * Avatar yang bisa diklik untuk ganti/hapus foto (Mode Visual: chip pengirim,
 * form tweet/telepon, header chat grup). Bisa juga menerima foto yang diseret.
 */
export function PhotoButton({ subject, size = 32, className }: { subject: PhotoSubject; size?: number; className?: string }) {
  const api = usePhotoApi()
  const has = useHasPhoto(subject)
  const [over, setOver] = useState(false)
  if (!api) return <SubjectAvatar subject={subject} size={size} />
  const label = `${subjectLabel(subject)}: ${has ? 'ganti atau hapus' : 'pasang foto'}`
  return (
    <button
      type="button"
      title={has ? 'Ganti / hapus foto' : 'Pasang foto'}
      aria-label={label}
      aria-haspopup="menu"
      data-photo-button={subject.kind === 'group' ? 'grup' : subject.name}
      onClick={(e) => {
        e.stopPropagation()
        api.openMenu(subject, e.currentTarget)
      }}
      onDragOver={(e) => {
        e.preventDefault()
        setOver(true)
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault()
        setOver(false)
        const f = imageFileFrom(e.dataTransfer)
        if (f) api.takeFile(subject, f)
      }}
      className={cx(
        'group/pb relative shrink-0 rounded-full outline-none focus-visible:ring-2 focus-visible:ring-violet-400',
        over && 'ring-2 ring-violet-400',
        className,
      )}
      style={{ width: size, height: size }}
    >
      <SubjectAvatar subject={subject} size={size} />
      {!has && <CornerCamera size={size} />}
    </button>
  )
}

/** Foto karakter dari data panel (by object, bukan nama) */
export function CharacterPhoto({ c, size }: { c: Character; size: number }) {
  const img = useImage(c.avatar)
  if (img.src)
    return <img src={img.src} alt="" className="shrink-0 rounded-full object-cover" style={{ width: size, height: size }} />
  if (c.self && !c.avatar) return <SelfBadge size={size} />
  return (
    <span
      className="flex shrink-0 select-none items-center justify-center rounded-full font-semibold text-white"
      style={{
        width: size,
        height: size,
        background: `linear-gradient(135deg, ${c.color}, ${shade(c.color, -28)})`,
        fontSize: Math.round(size * 0.36),
      }}
    >
      {initials(c.name || '?')}
    </span>
  )
}

/**
 * Area foto besar di panel Karakter: klik, seret foto ke sini, atau tempel (Ctrl+V).
 */
export function PhotoDropZone({ c, subject }: { c: Character; subject: PhotoSubject }) {
  const api = usePhotoApi()
  const img = useImage(c.avatar)
  const has = !!img.src
  const [over, setOver] = useState(false)
  if (!api) return <CharacterPhoto c={c} size={64} />
  return (
    <div
      role="button"
      tabIndex={0}
      data-photo-drop={c.name}
      aria-label={`${subjectLabel(subject)}. Klik untuk memilih, seret foto, atau tempel dengan Ctrl+V`}
      onClick={() => api.choose(subject)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          api.choose(subject)
        }
      }}
      onPaste={(e) => {
        const f = imageFileFrom(e.clipboardData)
        if (f) {
          e.preventDefault()
          api.takeFile(subject, f)
        }
      }}
      onDragOver={(e) => {
        e.preventDefault()
        setOver(true)
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault()
        setOver(false)
        const f = imageFileFrom(e.dataTransfer)
        if (f) api.takeFile(subject, f)
      }}
      className={cx(
        'group/pb flex cursor-pointer items-center gap-3 rounded-xl border-2 border-dashed p-2.5 outline-none transition-colors focus-visible:border-violet-400',
        over ? 'border-violet-400 bg-violet-500/10' : 'border-zinc-700 hover:border-violet-500/70 hover:bg-zinc-800/40',
      )}
    >
      <span className="relative shrink-0">
        <CharacterPhoto c={c} size={64} />
        <CornerCamera size={64} always={!has} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1.5 text-sm font-medium text-zinc-100">
          <ImagePlus size={15} className="shrink-0 text-violet-300" />
          {over ? 'Lepas untuk memakai foto ini' : has ? 'Ganti foto' : 'Klik atau seret foto ke sini'}
        </span>
        <span className="mt-0.5 block text-xs leading-snug text-zinc-500">
          {has ? 'atau seret / tempel (Ctrl+V) foto baru' : 'atau tempel dari clipboard (Ctrl+V). Foto dipotong bulat & dikecilkan otomatis.'}
        </span>
      </span>
    </div>
  )
}
