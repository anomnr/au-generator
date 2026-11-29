import { describe, expect, it } from 'vitest'
import {
  addMinutes,
  collectNames,
  parseScript,
  parseStatsLine,
  screenIndexAtLine,
  splitMessageLine,
  type CallLogScreenData,
  type CallScreenData,
  type ChatScreenData,
  type DmScreenData,
  type MessageItem,
  type NarrationScreenData,
  type NotesScreenData,
  type NotifScreenData,
  type SearchScreenData,
  type StoryScreenData,
  type ThreadScreenData,
  type TweetScreenData,
} from './index'
import { SAMPLE_SCRIPT } from '../sample'

const one = <T,>(src: string) => {
  const r = parseScript(src)
  return { screen: r.screens[0] as T, warnings: r.warnings, screens: r.screens }
}

describe('utilitas', () => {
  it('menambah menit dan melewati tengah malam', () => {
    expect(addMinutes('18:30', 1)).toBe('18:31')
    expect(addMinutes('23:59', 2)).toBe('00:01')
    expect(addMinutes('9.05', 0)).toBe('09:05')
  })

  it('memecah baris pesan', () => {
    expect(splitMessageLine('Jeno: jam 7:30 ya')).toEqual({ outgoing: false, from: 'Jeno', body: 'jam 7:30 ya' })
    expect(splitMessageLine('> Aku: oke')).toEqual({ outgoing: true, from: 'Aku', body: 'oke' })
    expect(splitMessageLine('[img: a.jpg]')).toBeNull()
    expect(splitMessageLine('tanpa titik dua')).toBeNull()
  })

  it('membaca baris statistik tweet', () => {
    expect(parseStatsLine('likes: 12rb | rt: 340 | reply: 89 | views: 200rb')).toEqual({
      likes: '12rb',
      retweets: '340',
      replies: '89',
      views: '200rb',
    })
    expect(parseStatsLine('Haechan: kasian')).toBeNull()
  })
})

describe('struktur umum', () => {
  it('mengabaikan baris kosong dan komentar', () => {
    const { screens, warnings } = one('// komentar\n\n[narasi]\n// juga komentar\nHalo\n\n')
    expect(warnings).toEqual([])
    expect((screens[0] as NarrationScreenData).paragraphs).toEqual(['Halo'])
  })

  it('memberi peringatan untuk teks sebelum tag pertama', () => {
    const { screens, warnings } = one('halo\n[narasi]\nisi')
    expect(screens).toHaveLength(1)
    expect(warnings[0]).toMatchObject({ line: 1 })
  })

  it('memberi peringatan untuk tag tidak dikenal tanpa crash', () => {
    const { screens, warnings } = one('[chatt: Jeno]\n[narasi]\nisi')
    expect(screens).toHaveLength(1)
    expect(warnings[0].line).toBe(1)
    expect(warnings[0].message).toContain('chatt')
  })

  it('mendukung CRLF', () => {
    const { screen } = one<ChatScreenData>('[chat: Jeno | 10:00]\r\nJeno: halo\r\n')
    expect(screen.items).toHaveLength(1)
  })

  it('menyimpan rentang baris dan bisa mencari layar dari baris', () => {
    const { screens } = one('[narasi]\na\nb\n\n[catatan: x]\nc')
    expect(screens[0]).toMatchObject({ line: 1, endLine: 3 })
    expect(screens[1]).toMatchObject({ line: 5, endLine: 6 })
    expect(screenIndexAtLine(screens, 4)).toBe(0)
    expect(screenIndexAtLine(screens, 6)).toBe(1)
  })

  it('jam status bar diteruskan antar layar', () => {
    const { screens } = one('[notif: 23:47]\nChat | Jeno | woy\n[telepon: Mama | masuk]\n[narasi]\nx')
    expect(screens.map((s) => s.clock)).toEqual(['23:47', '23:47', '23:47'])
  })

  it('opsi tema per layar', () => {
    const { screen } = one<ChatScreenData>('[chat: Jeno | dark]\nJeno: a')
    expect(screen.theme).toBe('dark')
  })
})

describe('chat', () => {
  const src = `[chat: Grup Kosan | grup | 18:30]
Jeno: woy siapa yang ngabisin indomie gw
Haechan: bukan gw
> Aku: bukan aku juga
Haechan: kucing kali (19:02)
Jeno: [img: indomie.jpg]
Jeno: [vn: 0:12]
Mark: [deleted]
Renjun: [reply: Jeno | woy siapa yang ngabisin] gw liat chenle tadi
! Chenle keluar dari grup
~ Jaemin sedang mengetik...`

  it('mem-parsing header dan semua jenis pesan', () => {
    const { screen, warnings } = one<ChatScreenData>(src)
    expect(warnings).toEqual([])
    expect(screen).toMatchObject({ kind: 'chat', title: 'Grup Kosan', mode: 'grup', startTime: '18:30' })
    expect(screen.typing).toBe('Jaemin sedang mengetik...')
    const msgs = screen.items.filter((i): i is MessageItem => i.type === 'message')
    expect(msgs.map((m) => m.content.type)).toEqual(['text', 'text', 'text', 'text', 'image', 'voice', 'deleted', 'reply'])
    expect(msgs[2].outgoing).toBe(true)
    expect(msgs[4].content).toEqual({ type: 'image', src: 'indomie.jpg', caption: undefined })
    expect(msgs[5].content).toEqual({ type: 'voice', duration: '0:12' })
    expect(msgs[7].content).toEqual({
      type: 'reply',
      replyTo: 'Jeno',
      quote: 'woy siapa yang ngabisin',
      text: 'gw liat chenle tadi',
    })
    expect(screen.items[8]).toEqual({ type: 'system', line: 10, text: 'Chenle keluar dari grup' })
  })

  it('jam otomatis naik 1 menit dan mengikuti jam eksplisit', () => {
    const { screen } = one<ChatScreenData>(src)
    const times = screen.items.filter((i): i is MessageItem => i.type === 'message').map((m) => m.time)
    expect(times).toEqual(['18:30', '18:31', '18:32', '19:02', '19:03', '19:04', '19:05', '19:06'])
    expect(screen.clock).toBe('19:06')
    // teks jam dihapus dari isi pesan
    const m = screen.items[3] as MessageItem
    expect(m.content).toEqual({ type: 'text', text: 'kucing kali' })
  })

  it('status personal: online dan lastseen', () => {
    expect(one<ChatScreenData>('[chat: Jeno | personal | online]\nJeno: a').screen.status).toEqual({ type: 'online' })
    expect(one<ChatScreenData>('[chat: Jeno | personal | lastseen 17:00]\nJeno: a').screen.status).toEqual({
      type: 'lastseen',
      time: '17:00',
    })
  })

  it('mode otomatis: grup jika pengirim masuk lebih dari satu', () => {
    expect(one<ChatScreenData>('[chat: A]\nJeno: a\nMark: b').screen.mode).toBe('grup')
    expect(one<ChatScreenData>('[chat: Jeno]\nJeno: a\n> Aku: b').screen.mode).toBe('personal')
  })

  it('baris salah format memberi peringatan tapi tetap merender sisanya', () => {
    const { screen, warnings } = one<ChatScreenData>('[chat: Jeno]\nJeno: a\nini salah\n[img: x.jpg]\nJeno: b')
    expect(screen.items).toHaveLength(2)
    expect(warnings.map((w) => w.line)).toEqual([3, 4])
  })

  it('reaksi menempel ke pesan sebelumnya', () => {
    const { screen } = one<ChatScreenData>('[chat: Jeno]\n> Aku: halo\nJeno: [react: 😂]')
    expect(screen.items).toHaveLength(1)
    expect((screen.items[0] as MessageItem).reactions).toEqual([{ emoji: '😂', from: 'Jeno' }])
  })
})

describe('tweet & thread', () => {
  it('mem-parsing tweet dengan gambar, statistik, dan balasan', () => {
    const { screen, warnings } = one<TweetScreenData>(`[tweet: Jaemin | 2j]
gak ada yang lebih nyakitin dari indomie yang ilang
[img: foto.jpg]
likes: 12rb | rt: 340 | reply: 89 | views: 200rb
-- reply
Haechan: kasian bgt wkwk
Jeno: ITU INDOMIE GW (1j)`)
    expect(warnings).toEqual([])
    expect(screen.main).toMatchObject({
      author: 'Jaemin',
      time: '2j',
      text: 'gak ada yang lebih nyakitin dari indomie yang ilang',
      images: ['foto.jpg'],
      stats: { likes: '12rb', retweets: '340', replies: '89', views: '200rb' },
    })
    expect(screen.replies.map((r) => [r.author, r.text, r.time])).toEqual([
      ['Haechan', 'kasian bgt wkwk', '2j'],
      ['Jeno', 'ITU INDOMIE GW', '1j'],
    ])
  })

  it('mendukung quote, banyak gambar, dan batas 4 gambar', () => {
    const { screen, warnings } = one<TweetScreenData>(
      '[tweet: A]\nlihat ini\n[img: 1.jpg, 2.jpg]\n[img: 3.jpg]\n[img: 4.jpg, 5.jpg]\n[quote: Jeno | ITU INDOMIE GW]',
    )
    expect(screen.main.images).toEqual(['1.jpg', '2.jpg', '3.jpg', '4.jpg'])
    expect(screen.main.quote).toEqual({ author: 'Jeno', text: 'ITU INDOMIE GW' })
    expect(warnings).toHaveLength(1)
  })

  it('teks multi-baris di tweet utama dipertahankan', () => {
    const { screen } = one<TweetScreenData>('[tweet: A]\nbaris 1\nJeno: ini bukan balasan')
    expect(screen.main.text).toBe('baris 1\nJeno: ini bukan balasan')
  })

  it('thread dipisah dengan ---', () => {
    const { screen } = one<ThreadScreenData>('[thread: Jaemin | 5j]\n1/ awal\n---\n2/ tengah\n[img: a.jpg]\n---\n3/ akhir')
    expect(screen.posts.map((p) => p.text)).toEqual(['1/ awal', '2/ tengah', '3/ akhir'])
    expect(screen.posts[1].images).toEqual(['a.jpg'])
    expect(screen.time).toBe('5j')
  })
})

describe('DM Instagram', () => {
  it('mem-parsing story reply, reaksi, dan seen', () => {
    const { screen, warnings } = one<DmScreenData>(`[dm: Renjun | aktif 5 menit lalu]
Renjun: kak
> Aku: apa
Renjun: [story-reply: story.jpg] lucu bgt
Renjun: [react: ❤️]
Renjun: [seen]`)
    expect(warnings).toEqual([])
    expect(screen).toMatchObject({ name: 'Renjun', status: 'aktif 5 menit lalu' })
    expect(screen.items).toHaveLength(4)
    const story = screen.items[2] as MessageItem
    expect(story.content).toEqual({ type: 'story-reply', src: 'story.jpg', text: 'lucu bgt' })
    expect(story.reactions).toEqual([{ emoji: '❤️', from: 'Renjun' }])
    expect(screen.items[3]).toMatchObject({ type: 'seen', from: 'Renjun' })
  })

  it('reaksi tanpa pesan sebelumnya memberi peringatan', () => {
    const { warnings } = one<DmScreenData>('[dm: A]\nA: [react: ❤️]')
    expect(warnings).toHaveLength(1)
  })
})

describe('notifikasi', () => {
  it('mem-parsing lock screen', () => {
    const { screen, warnings } = one<NotifScreenData>(`[notif: 23:47 | Jumat, 27 November | wallpaper.jpg]
Chat | Jeno | woy bangun
X | Jaemin | menyukai tweet kamu
Telepon | Mama | 3 panggilan tak terjawab | 5m lalu
rusak`)
    expect(screen).toMatchObject({ time: '23:47', date: 'Jumat, 27 November', wallpaper: 'wallpaper.jpg' })
    expect(screen.items).toHaveLength(3)
    expect(screen.items[2]).toMatchObject({ app: 'Telepon', title: 'Mama', body: '3 panggilan tak terjawab', time: '5m lalu' })
    expect(warnings).toEqual([{ line: 5, message: expect.stringContaining('Aplikasi | Judul | Isi') }])
  })

  it('wallpaper opsional', () => {
    const { screen } = one<NotifScreenData>('[notif: 07:00 | Senin, 1 Desember]\nChat | A | b')
    expect(screen.wallpaper).toBeUndefined()
  })
})

describe('telepon', () => {
  it('semua mode telepon', () => {
    const { screens, warnings } = one(`[telepon: Mama | masuk]
[telepon: Jeno | berlangsung | 03:21]
[telepon: Haechan | videocall]
[telepon: Mark | tak terjawab]
[telepon: Renjun | keluar]`)
    expect(warnings).toEqual([])
    const calls = screens as CallScreenData[]
    expect(calls.map((c) => c.mode)).toEqual(['masuk', 'berlangsung', 'videocall', 'tak-terjawab', 'keluar'])
    expect(calls[1].duration).toBe('03:21')
    expect(calls[2].duration).toBe('00:00')
  })

  it('log telepon', () => {
    const { screen, warnings } = one<CallLogScreenData>(`[log-telepon]
Mama (3) | tak terjawab | 23:40
Jeno | keluar | 22:10
Haechan | masuk | video | Kemarin`)
    expect(warnings).toEqual([])
    expect(screen.entries).toEqual([
      { line: 2, name: 'Mama', type: 'tak-terjawab', time: '23:40', video: false, count: 3 },
      { line: 3, name: 'Jeno', type: 'keluar', time: '22:10', video: false, count: undefined },
      { line: 4, name: 'Haechan', type: 'masuk', time: 'Kemarin', video: true, count: undefined },
    ])
  })
})

describe('ekstra', () => {
  it('story & iklan story', () => {
    const story = one<StoryScreenData>('[iklan-story: Renjun | foto.jpg | lagi di pantai]').screen
    expect(story).toMatchObject({ name: 'Renjun', image: 'foto.jpg', text: 'lagi di pantai', sponsored: true })
    expect(one<StoryScreenData>('[story: Renjun | foto.jpg]').screen.sponsored).toBe(false)
  })

  it('catatan, narasi, pencarian', () => {
    const { screens } = one(`[catatan: hal yang harus dilupain]
- dia
- [x] semuanya
[narasi: Bab 2]
Malam itu hujan.
[pencarian: cara move on]
cara move on cepat
Cara Move On | contoh.com/move-on | 10 cara ampuh`)
    const notes = screens[0] as NotesScreenData
    expect(notes).toMatchObject({ title: 'hal yang harus dilupain', lines: ['- dia', '- [x] semuanya'] })
    expect(screens[1]).toMatchObject({ kind: 'narration', title: 'Bab 2', paragraphs: ['Malam itu hujan.'] })
    const search = screens[2] as SearchScreenData
    expect(search.query).toBe('cara move on')
    expect(search.items).toEqual([
      { type: 'history', text: 'cara move on cepat' },
      { type: 'result', title: 'Cara Move On', url: 'contoh.com/move-on', snippet: '10 cara ampuh' },
    ])
  })
})

describe('karakter otomatis & contoh naskah', () => {
  it('mengumpulkan nama unik', () => {
    const { screens } = one('[chat: Grup | grup]\nJeno: a\njeno: b\n> Aku: c\n[telepon: Mama]')
    expect(collectNames(screens)).toEqual(['Jeno', 'Aku', 'Mama'])
  })

  it('contoh naskah memakai semua jenis layar tanpa peringatan', () => {
    const { screens, warnings } = parseScript(SAMPLE_SCRIPT)
    expect(warnings).toEqual([])
    const kinds = new Set(screens.map((s) => s.kind))
    expect([...kinds].sort()).toEqual(
      ['call', 'calllog', 'chat', 'dm', 'narration', 'notes', 'notif', 'search', 'story', 'thread', 'tweet'].sort(),
    )
  })
})

describe('karakter otomatis', () => {
  it('judul notifikasi yang sama dengan nama grup tidak dianggap karakter', () => {
    const { screens } = parseScript('[chat: Kosan | grup]\nRaka: a\nBima: b\n[notif: 23:00]\nChat | Kosan | 5 pesan baru\nChat | Raka | woy')
    expect(collectNames(screens)).toEqual(['Raka', 'Bima'])
  })
})

describe('baris yang dibuang & pesan multi-baris', () => {
  it('droppedLines berisi baris yang diabaikan parser', () => {
    const r = parseScript('halo\n[chat: A]\nA: ok\nformat salah\n[ngawur]\n! \n// komentar\n[telepon: B]\nisi1\nisi2')
    expect(r.droppedLines).toEqual([1, 4, 5, 6, 9, 10])
    // peringatan tetap sama seperti sebelumnya (isi2 tidak memunculkan peringatan baru)
    expect(r.warnings.map((w) => w.line)).toEqual([1, 4, 5, 6, 9])
  })

  it('"\\n" di teks pesan menjadi baris baru dalam satu gelembung', () => {
    const s = parseScript('[chat: A]\nA: satu\\ndua\nA: [img: x.jpg] cap\\ntion').screens[0] as ChatScreenData
    expect((s.items[0] as MessageItem).content).toEqual({ type: 'text', text: 'satu\ndua' })
    expect((s.items[1] as MessageItem).content).toEqual({ type: 'image', src: 'x.jpg', caption: 'cap\ntion' })
  })
})

describe('foto grup di header chat', () => {
  it('opsi "foto:" dibaca sebagai foto, bukan status', () => {
    const r = parseScript('[chat: Kosan Lt. 2 | grup | 18:30 | foto: kosan.jpg]\nRaka: halo\nSena: hai')
    const s = r.screens[0] as ChatScreenData
    expect(r.warnings).toEqual([])
    expect(s.photo).toBe('kosan.jpg')
    expect(s.status).toBeUndefined()
    expect(s.mode).toBe('grup')
    expect(s.startTime).toBe('18:30')
  })

  it('urutan bebas, URL boleh, dan "foto:" kosong diberi peringatan', () => {
    const a = parseScript('[chat: Raka | Foto: https://contoh.com/raka.jpg | online]\nRaka: p').screens[0] as ChatScreenData
    expect(a.photo).toBe('https://contoh.com/raka.jpg')
    expect(a.status).toEqual({ type: 'online' })
    const b = parseScript('[chat: Kosan | grup | foto: ]\nRaka: p')
    expect((b.screens[0] as ChatScreenData).photo).toBeUndefined()
    expect(b.warnings).toHaveLength(1)
  })
})

describe('gaya WA di header chat', () => {
  it('"ios" / "iphone" / "android" dibaca sebagai gaya, bukan status', () => {
    const a = parseScript('[chat: Raka | online | iOS]\nRaka: p')
    expect(a.warnings).toEqual([])
    const s = a.screens[0] as ChatScreenData
    expect(s.platform).toBe('ios')
    expect(s.status).toEqual({ type: 'online' })
    expect((parseScript('[wa: Raka | iphone]\nRaka: p').screens[0] as ChatScreenData).platform).toBe('ios')
    expect((parseScript('[chat: Raka | android]\nRaka: p').screens[0] as ChatScreenData).platform).toBe('android')
    const none = parseScript('[chat: Raka]\nRaka: p').screens[0] as ChatScreenData
    expect(none.platform).toBeUndefined()
    expect(none.status).toBeUndefined()
  })
})
