import { describe, expect, it } from 'vitest'
import { parseScript, type ChatScreenData, type MessageItem, type NotesScreenData } from '../parser'
import { deleteScreen, duplicateScreen, insertScreenAfter, moveScreen, replaceScreen } from './scriptOps'
import { SAMPLE_SCRIPT } from '../sample'
import { strip } from '../parser/serialize.test'

const SCRIPT = `// pembuka naskah
// baris kedua pembuka

// komentar milik A
[chat: A | personal | 10:00]
A: satu
// komentar di tengah chat
> Aku: dua

baris ngawur tanpa titik dua
A: tiga
[tagngawur]

[narasi: B]
paragraf B

// komentar milik C
[catatan: C]
- isi C
// penutup
`

const titles = (t: string) =>
  parseScript(t).screens.map((s) => (s.kind === 'chat' ? s.title : s.kind === 'narration' ? s.title : s.kind === 'notes' ? s.title : s.kind))

describe('edit lewat Mode Visual', () => {
  it('mengubah satu pesan tanpa menghilangkan komentar, baris kosong, dan baris tak dikenal', () => {
    const chat = parseScript(SCRIPT).screens[0] as ChatScreenData
    const items = chat.items.map((it, i) =>
      i === 1 && it.type === 'message' ? { ...it, content: { type: 'text' as const, text: 'DUA DIEDIT' } } : it,
    )
    const out = replaceScreen(SCRIPT, 0, { ...chat, items })
    for (const keep of [
      '// pembuka naskah',
      '// komentar milik A',
      '// komentar di tengah chat',
      'baris ngawur tanpa titik dua',
      '[tagngawur]',
      '// komentar milik C',
      '// penutup',
    ]) {
      expect(out).toContain(keep)
    }
    expect(out).toContain('> Aku: DUA DIEDIT')
    // urutan relatif komentar tengah tetap: setelah pesan pertama
    expect(out.indexOf('A: satu')).toBeLessThan(out.indexOf('// komentar di tengah chat'))
    expect(out.indexOf('// komentar di tengah chat')).toBeLessThan(out.indexOf('> Aku: DUA DIEDIT'))
    // layar lain tidak berubah sama sekali
    expect(out.slice(out.indexOf('[narasi: B]'))).toBe(SCRIPT.slice(SCRIPT.indexOf('[narasi: B]')))
    const b = parseScript(out)
    expect(b.warnings.map((w) => w.message)).toEqual(parseScript(SCRIPT).warnings.map((w) => w.message))
  })

  it('menambah pesan di akhir chat', () => {
    const chat = parseScript(SCRIPT).screens[0] as ChatScreenData
    const last = chat.items[chat.items.length - 1] as MessageItem
    const added: MessageItem = { ...last, line: 0, from: 'A', content: { type: 'text', text: 'empat' }, time: '10:03', reactions: [] }
    const out = replaceScreen(SCRIPT, 0, { ...chat, items: [...chat.items, added] })
    const after = parseScript(out).screens[0] as ChatScreenData
    expect(after.items.map((i) => (i.type === 'message' && i.content.type === 'text' ? i.content.text : ''))).toEqual([
      'satu',
      'dua',
      'tiga',
      'empat',
    ])
    expect(out).toContain('baris ngawur tanpa titik dua')
  })

  it('edit layar di contoh naskah hanya mengubah blok layar itu', () => {
    const parsed = parseScript(SAMPLE_SCRIPT)
    const idx = parsed.screens.findIndex((s) => s.kind === 'notes')
    const notes = parsed.screens[idx] as NotesScreenData
    const out = replaceScreen(SAMPLE_SCRIPT, idx, { ...notes, title: 'judul baru' })
    const a = SAMPLE_SCRIPT.split('\n')
    const b = out.split('\n')
    expect(b.length).toBe(a.length)
    const diff = a.flatMap((l, i) => (l !== b[i] ? [i + 1] : []))
    expect(diff).toEqual([notes.line])
    const before = strip(parsed.screens)
    const after = strip(parseScript(out).screens)
    expect(after.filter((_, i) => i !== idx)).toEqual(before.filter((_, i) => i !== idx))
  })
})

describe('tambah / hapus / duplikat / urutkan layar', () => {
  it('menyisipkan layar baru setelah layar terpilih', () => {
    const { text, index } = insertScreenAfter(SCRIPT, 0, '[telepon: Mama | masuk]')
    expect(index).toBe(1)
    expect(parseScript(text).screens.map((s) => s.kind)).toEqual(['chat', 'call', 'narration', 'notes'])
    expect(text).toContain('[tagngawur]\n\n[telepon: Mama | masuk]\n\n[narasi: B]')
  })

  it('menyisipkan di awal dan di naskah kosong', () => {
    expect(parseScript(insertScreenAfter(SCRIPT, -1, '[narasi]\nx').text).screens[0].kind).toBe('narration')
    const empty = insertScreenAfter('', 0, '[narasi]\nx')
    expect(empty.index).toBe(0)
    expect(parseScript(empty.text).screens).toHaveLength(1)
  })

  it('menghapus layar beserta komentar yang menempel di atasnya', () => {
    const out = deleteScreen(SCRIPT, 2)
    expect(titles(out)).toEqual(['A', 'B'])
    expect(out).not.toContain('// komentar milik C')
    expect(out).toContain('// penutup')
    expect(out).toContain('// pembuka naskah')
  })

  it('menduplikat layar', () => {
    const { text, index } = duplicateScreen(SCRIPT, 1)
    expect(index).toBe(2)
    expect(titles(text)).toEqual(['A', 'B', 'B', 'C'])
  })

  it('mengurutkan ulang layar, komentar ikut layarnya, pembuka tetap di atas', () => {
    const out = moveScreen(SCRIPT, 2, 0)
    expect(titles(out)).toEqual(['C', 'A', 'B'])
    expect(out.indexOf('// komentar milik C')).toBeLessThan(out.indexOf('[catatan: C]'))
    expect(out.indexOf('// pembuka naskah')).toBe(0)
    expect(out.indexOf('// pembuka naskah')).toBeLessThan(out.indexOf('// komentar milik C'))

    const out2 = moveScreen(SCRIPT, 0, 2)
    expect(titles(out2)).toEqual(['B', 'C', 'A'])
    expect(out2).toContain('// komentar milik A\n[chat: A')
    expect(out2).toContain('baris ngawur tanpa titik dua')

    const out3 = moveScreen(SCRIPT, 1, 2)
    expect(titles(out3)).toEqual(['A', 'C', 'B'])
    // isi tiap layar tetap sama, hanya urutannya
    const byTitle = (t: string) => Object.fromEntries(strip(parseScript(t).screens).map((s) => [JSON.stringify(titles(t)), s]))
    expect(Object.keys(byTitle(out3))).toHaveLength(1)
  })

  it('urutan acak berulang tetap menghasilkan naskah valid tanpa kehilangan baris', () => {
    let t = SAMPLE_SCRIPT
    const n = parseScript(t).screens.length
    const moves: [number, number][] = [
      [0, n - 1],
      [5, 1],
      [n - 1, 3],
      [2, 10],
      [7, 0],
    ]
    for (const [f, to] of moves) t = moveScreen(t, f, to)
    const after = parseScript(t)
    expect(after.warnings).toEqual([])
    expect(after.screens).toHaveLength(n)
    const sig = (src: string) => src.split('\n').filter((l) => l.trim()).sort()
    expect(sig(t)).toEqual(sig(SAMPLE_SCRIPT))
  })
})
