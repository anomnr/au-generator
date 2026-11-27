/** Logika murni ganti/hapus foto karakter + urungkan (bisa dites tanpa DOM). */
import type { Character } from '../state/types'
import { findCharacter, isSelfName } from '../screens/context'
import { newCharacter, newSelfCharacter } from '../state/characters'

export type CharacterSubject = { kind: 'character'; name: string; id?: string }

export function findSubjectCharacter(list: Character[], s: CharacterSubject): Character | undefined {
  return (s.id ? list.find((c) => c.id === s.id) : undefined) ?? (s.name.trim() ? findCharacter(list, s.name) : undefined)
}

export interface AvatarChange {
  list: Character[]
  /** Karakter yang berubah (null kalau tidak ada yang berubah) */
  id: string | null
  /** Foto sebelumnya (rujukan "idb:…", URL, atau undefined) */
  previous: string | undefined
  /** true = karakter baru dibuat karena foto ini */
  created: boolean
}

/** Pasang/hapus foto; karakter dibuat otomatis kalau belum terdaftar */
export function setSubjectAvatar(list: Character[], s: CharacterSubject, ref: string | undefined): AvatarChange {
  const ex = findSubjectCharacter(list, s)
  if (ex) {
    return { list: list.map((c) => (c.id === ex.id ? { ...c, avatar: ref } : c)), id: ex.id, previous: ex.avatar, created: false }
  }
  if (!ref) return { list, id: null, previous: undefined, created: false }
  const base = isSelfName(s.name) ? newSelfCharacter() : newCharacter(s.name.trim())
  const c = { ...base, avatar: ref }
  return { list: [...list, c], id: c.id, previous: undefined, created: true }
}

/** Kembalikan foto sebelumnya (karakter yang dibuat otomatis ikut dihapus lagi) */
export function undoAvatarChange(list: Character[], change: AvatarChange): Character[] {
  if (!change.id) return list
  if (change.created) return list.filter((c) => c.id !== change.id)
  return list.map((c) => (c.id === change.id ? { ...c, avatar: change.previous } : c))
}
