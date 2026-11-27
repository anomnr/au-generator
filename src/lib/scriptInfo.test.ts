import { describe, expect, it } from 'vitest'
import { scriptTitle, timeAgo } from './scriptInfo'

describe('info naskah untuk kartu "Lanjutkan"', () => {
  it('judul dari komentar pertama', () => {
    expect(scriptTitle('// ===== AU: "Misteri Indomie" =====\n[chat: A]')).toBe('AU: "Misteri Indomie"')
  })
  it('tanpa komentar → baris pertama', () => {
    expect(scriptTitle('\n[chat: Kosan | grup]\nA: b')).toBe('[chat: Kosan | grup]')
  })
  it('naskah kosong', () => {
    expect(scriptTitle('   \n')).toBe('Naskah tanpa judul')
  })
  it('waktu relatif', () => {
    const now = Date.UTC(2026, 10, 27, 12)
    expect(timeAgo(now - 10_000, now)).toBe('barusan')
    expect(timeAgo(now - 5 * 60_000, now)).toBe('5 menit yang lalu')
    expect(timeAgo(now - 86_400_000, now)).toBe('kemarin')
  })
})
