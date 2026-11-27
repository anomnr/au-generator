import { describe, expect, it } from 'vitest'
import { setSubjectAvatar, undoAvatarChange } from './photoState'
import type { Character } from '../state/types'

const char = (name: string, avatar?: string, extra: Partial<Character> = {}): Character => ({
  id: 'id-' + name.toLowerCase(),
  name,
  username: name.toLowerCase(),
  color: '#7c3aed',
  verified: false,
  avatar,
  ...extra,
})

const list = (): Character[] => [char('Raka', 'idb:lama'), char('Sena'), char('Aku', 'idb:aku-lama', { self: true })]

describe('urungkan ganti/hapus foto', () => {
  it('ganti foto lalu urungkan → foto lama kembali', () => {
    const before = list()
    const ch = setSubjectAvatar(before, { kind: 'character', name: 'Raka' }, 'idb:baru')
    expect(ch.list[0].avatar).toBe('idb:baru')
    expect(ch.previous).toBe('idb:lama')
    expect(undoAvatarChange(ch.list, ch)).toEqual(before)
  })

  it('hapus foto lalu urungkan', () => {
    const before = list()
    const ch = setSubjectAvatar(before, { kind: 'character', name: 'Raka' }, undefined)
    expect(ch.list[0].avatar).toBeUndefined()
    expect(undoAvatarChange(ch.list, ch)).toEqual(before)
  })

  it('foto "Aku" ditemukan lewat alias (aku/saya) dan bisa diurungkan', () => {
    const before = list()
    const ch = setSubjectAvatar(before, { kind: 'character', name: 'saya' }, 'idb:aku-baru')
    expect(ch.list[2].avatar).toBe('idb:aku-baru')
    expect(undoAvatarChange(ch.list, ch)).toEqual(before)
  })

  it('karakter yang dibuat otomatis ikut dihapus saat diurungkan', () => {
    const before = list()
    const ch = setSubjectAvatar(before, { kind: 'character', name: 'Bima' }, 'idb:bima')
    expect(ch.created).toBe(true)
    expect(ch.list).toHaveLength(4)
    expect(undoAvatarChange(ch.list, ch)).toEqual(before)
  })

  it('urungkan tidak menimpa perubahan lain yang terjadi setelahnya', () => {
    const ch = setSubjectAvatar(list(), { kind: 'character', name: 'Raka' }, 'idb:baru')
    const edited = ch.list.map((c) => (c.name === 'Sena' ? { ...c, verified: true } : c))
    const undone = undoAvatarChange(edited, ch)
    expect(undone[0].avatar).toBe('idb:lama')
    expect(undone[1].verified).toBe(true)
  })

  it('hapus foto karakter yang tidak ada → tidak berubah apa pun', () => {
    const before = list()
    const ch = setSubjectAvatar(before, { kind: 'character', name: 'Dimas' }, undefined)
    expect(ch.id).toBeNull()
    expect(undoAvatarChange(ch.list, ch)).toBe(before)
  })
})
