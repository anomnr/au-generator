import { describe, expect, it } from 'vitest'
import { parseScript, type ChatScreenData, type MessageItem, type Screen } from './index'
import { serializeScreen, serializeScript } from './serialize'
import { SAMPLE_SCRIPT } from '../sample'
import { TEMPLATES } from '../templates'
import { DEMO_SCRIPT } from '../pages/Home/demoScript'

/** Buang info posisi (id, nomor baris) supaya yang dibandingkan hanya isi */
export function strip<T>(v: T): T {
  if (Array.isArray(v)) return v.map(strip) as T
  if (v && typeof v === 'object') {
    const out: Record<string, unknown> = {}
    for (const [k, val] of Object.entries(v)) {
      if (k === 'id' || k === 'line' || k === 'endLine') continue
      out[k] = strip(val)
    }
    return out as T
  }
  return v
}

function roundTrip(src: string) {
  const a = parseScript(src)
  const text = serializeScript(a.screens)
  const b = parseScript(text)
  return { a, b, text }
}

/** Naskah yang memakai semua jenis layar + kasus pinggiran */
const EDGE = `[chat: Grup | grup | 18:30 | dark]
! Hari ini
Raka: halo
> Aku: hai (18:45)
Raka: [img: a.jpg] caption
Bima: [vn: 0:12]
Raka: [deleted]
Bima: [reply: Aku | hai] iya
Bima: [react: 😂]
Raka: [react: ❤️]
Raka: jam 7:30 ya
Raka: baris 1\\nbaris 2
~ Bima sedang mengetik...

[chat: Sena | personal | lastseen 17:00 | jam 21:00]
Sena: p

[chat: Sena | personal | 08:00 | aktif tadi]
Sena: p

[dm: Tara | aktif 5 menit lalu | 20:15 | light]
Tara: kak
> Aku: apa (20:30)
Tara: [story-reply: s.jpg] lucu
Tara: [react: ❤️]
! Kemarin
Tara: [seen]
~ mengetik

[dm: Kosong]

[tweet: Sena | 2j | jam 19:00]
baris satu
baris #dua @tiga
[img: 1.jpg, 2.jpg, 3.jpg]
[quote: Raka | kutipan]
likes: 12rb | rt: 340 | reply: 89 | views: 200rb | quote: 5 | bookmark: 7
-- reply
Bima: kasian (1j)
Raka: sama
[img: r.jpg]
likes: 3

[thread: Raka | 18:30]
satu
---
dua
[img: x.jpg]
---
tiga
[quote: Sena | q]
likes: 1

[notif: 23:47 | Jumat, 27 November | wall.jpg]
Chat | Raka | woy
X | Sena | suka | 5m lalu

[notif: 07:00 | https://contoh.com/w.png]
Telepon | Mama | 3 panggilan

[telepon: Mama | masuk]
[telepon: Raka | berlangsung | 03:21 | jam 22:00]
[telepon: Sena | videocall]
[telepon: Bima | tak terjawab | light]
[telepon: Dimas | keluar]

[log-telepon: dark]
Mama (3) | tak terjawab | 23:40
Raka | keluar | 22:10
Sena | masuk | video | Kemarin
Bima | masuk

[iklan-story: Sena | foto.jpg | 5j | teks pertama]
baris kedua

[story: Raka]

[catatan: belanja | jam 10:00]
- [x] indomie
- [ ] panci
# Judul

[narasi]
Paragraf satu.

[narasi: Bab 2 | dark]
Paragraf.

[pencarian: cara move on]
cara cepat
Judul | contoh.com | cuplikan
Tanpa cuplikan | url.com
`

describe('serializer round-trip', () => {
  it('naskah pinggiran: semua jenis layar', () => {
    const { a, b } = roundTrip(EDGE)
    expect(a.warnings).toEqual([])
    expect(b.warnings).toEqual([])
    expect(strip(b.screens)).toEqual(strip(a.screens))
    expect(new Set(a.screens.map((s) => s.kind)).size).toBe(11)
  })

  it.each([
    ['contoh naskah', SAMPLE_SCRIPT],
    ['demo homepage', DEMO_SCRIPT],
    ...TEMPLATES.map((t) => [`template ${t.id}`, t.script] as [string, string]),
  ])('%s', (_, src) => {
    const { a, b } = roundTrip(src)
    expect(b.warnings).toEqual([])
    expect(strip(b.screens)).toEqual(strip(a.screens))
  })

  it('serialize ulang hasilnya stabil (idempoten)', () => {
    const once = roundTrip(SAMPLE_SCRIPT).text
    expect(serializeScript(parseScript(once).screens)).toBe(once)
  })

  it('jam pesan hanya ditulis kalau beda dari jam otomatis', () => {
    const text = serializeScript(parseScript('[chat: A | personal | 10:00]\nA: satu\nA: dua (10:05)\nA: tiga').screens)
    expect(text).toContain('A: satu\n')
    expect(text).toContain('A: dua (10:05)\n')
    expect(text).toContain('A: tiga\n')
  })

  it('teks yang kebetulan diakhiri "(HH:MM)" tetap aman', () => {
    const s = parseScript('[chat: A | personal | 10:00]\nA: x').screens[0] as ChatScreenData
    const m = s.items[0] as MessageItem
    const edited: ChatScreenData = { ...s, items: [{ ...m, content: { type: 'text', text: 'ketemu (12:30)' } }] }
    const back = parseScript(serializeScreen(edited)).screens[0] as ChatScreenData
    expect((back.items[0] as MessageItem).content).toEqual({ type: 'text', text: 'ketemu (12:30)' })
    expect((back.items[0] as MessageItem).time).toBe('10:00')
  })

  it('pesan multi-baris pakai \\n', () => {
    const s = parseScript('[chat: A | personal | 10:00]\nA: x').screens[0] as ChatScreenData
    const m = s.items[0] as MessageItem
    const edited: ChatScreenData = { ...s, items: [{ ...m, content: { type: 'text', text: 'satu\ndua' } }] }
    const text = serializeScreen(edited)
    expect(text).toContain('A: satu\\ndua')
    const back = parseScript(text).screens[0] as ChatScreenData
    expect((back.items[0] as MessageItem).content).toEqual({ type: 'text', text: 'satu\ndua' })
  })

  it('layar buatan (bukan hasil parse) bisa diserialisasi', () => {
    const screen: Screen = {
      kind: 'call',
      id: 'x',
      line: 0,
      endLine: 0,
      clock: '23:00',
      name: 'Mama',
      mode: 'tak-terjawab',
    }
    const text = serializeScreen(screen, '09:41')
    expect(text).toBe('[telepon: Mama | tak terjawab | jam 23:00]')
    expect(strip(parseScript(text).screens[0])).toEqual(strip(screen))
  })
})

describe('foto grup', () => {
  it('opsi foto ditulis ulang dan tetap round-trip', () => {
    const src = '[chat: Kosan Lt. 2 | grup | 18:30 | foto: kosan.jpg]\nRaka: halo\nSena: hai\n'
    expect(serializeScript(parseScript(src).screens)).toBe(src)
    const s = parseScript('[chat: Raka | personal | 09:00 | online]\nRaka: p').screens[0] as ChatScreenData
    expect(serializeScreen({ ...s, photo: 'raka.webp' })).toContain('[chat: Raka | personal | 09:00 | online | foto: raka.webp]')
  })
})

describe('gaya WA (ios / android)', () => {
  it('opsi platform ditulis ulang dan tetap round-trip', () => {
    const src = '[chat: Raka | personal | 09:00 | online | ios]\nRaka: p\n'
    expect(serializeScript(parseScript(src).screens)).toBe(src)
    const s = parseScript('[chat: Raka | personal | 09:00]\nRaka: p').screens[0] as ChatScreenData
    expect(serializeScreen({ ...s, platform: 'android' })).toContain('[chat: Raka | personal | 09:00 | android]')
    expect(serializeScreen({ ...s, platform: undefined })).toContain('[chat: Raka | personal | 09:00]')
  })
})
