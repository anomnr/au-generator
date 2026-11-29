/**
 * Serializer: struktur data layar → teks naskah (kebalikan parser).
 * Jaminan: parseScript(serializeScript(layar)) menghasilkan layar yang sama
 * (selain nomor baris/id). Lihat serialize.test.ts.
 */
import type {
  CallLogScreenData,
  CallScreenData,
  ChatScreenData,
  DmScreenData,
  MessageContent,
  MessageItem,
  NarrationScreenData,
  NotesScreenData,
  NotifScreenData,
  Screen,
  SearchScreenData,
  StoryScreenData,
  ThemeName,
  ThreadScreenData,
  TweetPost,
  TweetScreenData,
  TweetStats,
} from './types'
import { addMinutes } from './time'
import { DEFAULT_CLOCK, parseScript } from './index'

const TRAILING_TIME_RE = /\(\d{1,2}[:.]\d{2}\)\s*$/
const TRAILING_PAREN_RE = /\([^()]{1,12}\)\s*$/

const themeOpt = (t?: ThemeName) => (t ? [t] : [])

function tag(name: string, parts: (string | undefined)[]): string {
  // buang bagian kosong di ujung, pertahankan yang di tengah (posisi bisa bermakna)
  const p = parts.map((x) => x ?? '')
  while (p.length && p[p.length - 1] === '') p.pop()
  return p.length ? `[${name}: ${p.join(' | ')}]` : `[${name}]`
}

const escapeNewlines = (t: string) => t.replace(/\r?\n/g, '\\n')

export function serializeContent(c: MessageContent): string {
  switch (c.type) {
    case 'text':
      return escapeNewlines(c.text)
    case 'image':
      return `[img: ${c.src}]${c.caption ? ' ' + escapeNewlines(c.caption) : ''}`
    case 'voice':
      return `[vn: ${c.duration}]`
    case 'deleted':
      return '[deleted]'
    case 'reply':
      return `[reply: ${c.replyTo} | ${c.quote}]${c.text ? ' ' + escapeNewlines(c.text) : ''}`
    case 'story-reply':
      return `[story-reply: ${c.src}]${c.text ? ' ' + escapeNewlines(c.text) : ''}`
  }
}

/** Baris pesan + reaksi; `expected` = jam otomatis bila tidak ditulis */
function messageLines(m: MessageItem, expected: string): string[] {
  let body = serializeContent(m.content)
  // Jam hanya ditulis kalau beda dari jam otomatis, atau kalau teks kebetulan diakhiri "(HH:MM)"
  if (m.time !== expected || TRAILING_TIME_RE.test(body)) body += ` (${m.time})`
  const out = [`${m.outgoing ? '> ' : ''}${m.from}: ${body}`]
  for (const r of m.reactions) out.push(`${r.from}: [react: ${r.emoji}]`)
  return out
}

function itemLines(items: (ChatScreenData | DmScreenData)['items'], start: string): string[] {
  const out: string[] = []
  let expected = start
  for (const it of items) {
    if (it.type === 'system') out.push(`! ${it.text}`)
    else if (it.type === 'seen') out.push(`${it.from}: [seen]`)
    else {
      out.push(...messageLines(it, expected))
      expected = addMinutes(it.time, 1)
    }
  }
  return out
}

function chat(s: ChatScreenData): string[] {
  const status =
    s.status?.type === 'online' ? 'online' : s.status?.type === 'lastseen' ? `lastseen ${s.status.time}` : s.status?.text
  const lines = [tag('chat', [s.title, s.mode, s.startTime, ...(status ? [status] : []), ...(s.photo ? [`foto: ${s.photo}`] : []), ...(s.platform ? [s.platform] : []), ...themeOpt(s.theme)]), ...itemLines(s.items, s.startTime)]
  if (s.typing) lines.push(`~ ${s.typing}`)
  return lines
}

function dm(s: DmScreenData): string[] {
  const first = s.items.find((i): i is MessageItem => i.type === 'message')
  const lines = [
    tag('dm', [s.name, s.status, first?.time, ...themeOpt(s.theme)]),
    ...itemLines(s.items, first?.time ?? ''),
  ]
  if (s.typing) lines.push(`~ ${s.typing}`)
  return lines
}

const STAT_ORDER: [keyof TweetStats, string][] = [
  ['likes', 'likes'],
  ['retweets', 'rt'],
  ['replies', 'reply'],
  ['views', 'views'],
  ['quotes', 'quote'],
  ['bookmarks', 'bookmark'],
]

export function statsLine(st?: TweetStats): string | undefined {
  if (!st) return undefined
  const parts = STAT_ORDER.filter(([k]) => st[k]).map(([k, label]) => `${label}: ${st[k]}`)
  return parts.length ? parts.join(' | ') : undefined
}

function postBody(p: TweetPost): string[] {
  const out: string[] = []
  if (p.text) out.push(...p.text.split('\n'))
  if (p.images.length) out.push(`[img: ${p.images.join(', ')}]`)
  if (p.quote) out.push(`[quote: ${p.quote.author} | ${p.quote.text}]`)
  const st = statsLine(p.stats)
  if (st) out.push(st)
  return out
}

function tweet(s: TweetScreenData): string[] {
  const lines = [tag('tweet', [s.main.author, s.main.time, ...themeOpt(s.theme)]), ...postBody(s.main)]
  if (s.replies.length) {
    lines.push('-- reply')
    for (const r of s.replies) {
      const [first = '', ...more] = r.text.split('\n')
      const needTime = r.time !== s.main.time || TRAILING_PAREN_RE.test(first)
      lines.push(`${r.author}: ${first}${needTime ? ` (${r.time})` : ''}`)
      lines.push(...more)
      if (r.images.length) lines.push(`[img: ${r.images.join(', ')}]`)
      const st = statsLine(r.stats)
      if (st) lines.push(st)
    }
  }
  return lines
}

function thread(s: ThreadScreenData): string[] {
  const lines = [tag('thread', [s.author, s.time, ...themeOpt(s.theme)])]
  s.posts.forEach((p, i) => {
    if (i > 0) lines.push('---')
    lines.push(...postBody(p))
  })
  return lines
}

function notif(s: NotifScreenData): string[] {
  return [
    tag('notif', [s.time, s.date, s.wallpaper, ...themeOpt(s.theme)]),
    ...s.items.map((n) => [n.app, n.title, n.body, ...(n.time ? [n.time] : [])].join(' | ')),
  ]
}

const CALL_MODE_TEXT: Record<CallScreenData['mode'], string> = {
  masuk: 'masuk',
  keluar: 'keluar',
  berlangsung: 'berlangsung',
  videocall: 'videocall',
  'tak-terjawab': 'tak terjawab',
}

function call(s: CallScreenData): string[] {
  return [tag('telepon', [s.name, CALL_MODE_TEXT[s.mode], s.duration, ...themeOpt(s.theme)])]
}

function calllog(s: CallLogScreenData): string[] {
  return [
    tag('log-telepon', [...themeOpt(s.theme)]),
    ...s.entries.map((e) =>
      [
        e.count !== undefined ? `${e.name} (${e.count})` : e.name,
        e.type === 'tak-terjawab' ? 'tak terjawab' : e.type,
        ...(e.video ? ['video'] : []),
        ...(e.time ? [e.time] : []),
      ].join(' | '),
    ),
  ]
}

function story(s: StoryScreenData): string[] {
  // Teks ditaruh di badan (bukan header) supaya tidak tertukar dengan opsi waktu
  return [
    tag(s.sponsored ? 'iklan-story' : 'story', [s.name, s.image ?? '', s.time !== '2j' ? s.time : '', ...themeOpt(s.theme)]),
    ...s.text.split('\n').filter(Boolean),
  ]
}

function notes(s: NotesScreenData): string[] {
  return [tag('catatan', [s.title, ...themeOpt(s.theme)]), ...s.lines]
}

function narration(s: NarrationScreenData): string[] {
  return [tag('narasi', [s.title ?? '', ...themeOpt(s.theme)]), ...s.paragraphs]
}

function search(s: SearchScreenData): string[] {
  return [
    tag('pencarian', [s.query, ...themeOpt(s.theme)]),
    ...s.items.map((it) =>
      it.type === 'history' ? it.text : [it.title, it.url, ...(it.snippet ? [it.snippet] : [])].join(' | '),
    ),
  ]
}

function rawLines(s: Screen): string[] {
  switch (s.kind) {
    case 'chat':
      return chat(s)
    case 'dm':
      return dm(s)
    case 'tweet':
      return tweet(s)
    case 'thread':
      return thread(s)
    case 'notif':
      return notif(s)
    case 'call':
      return call(s)
    case 'calllog':
      return calllog(s)
    case 'story':
      return story(s)
    case 'notes':
      return notes(s)
    case 'narration':
      return narration(s)
    case 'search':
      return search(s)
  }
}

/** Sisipkan opsi `jam HH:MM` ke tag header */
function withClock(header: string, clock: string): string {
  const m = /^\[([\w-]+)(?::\s*(.*))?\]$/.exec(header)!
  const parts = m[2] !== undefined ? [m[2]] : []
  if (m[1] === 'narasi' && !parts.length) parts.push('')
  return `[${m[1]}: ${[...parts, `jam ${clock}`].join(' | ')}]`
}

/**
 * Teks naskah untuk satu layar (tanpa baris kosong di akhir).
 * `prevClock` = jam status bar layar sebelumnya (jam diteruskan antar layar).
 */
export function serializeScreen(s: Screen, prevClock: string = DEFAULT_CLOCK): string {
  const lines = rawLines(s)
  let text = lines.join('\n')
  // Tambahkan `jam` hanya kalau jam status bar tidak bisa diturunkan dengan sendirinya
  const check = parseScript(text, { defaultClock: prevClock }).screens[0]
  if (check && check.clock !== s.clock) {
    lines[0] = withClock(lines[0], s.clock)
    text = lines.join('\n')
  }
  return text
}

/** Naskah utuh dari daftar layar, dipisah satu baris kosong */
export function serializeScript(screens: Screen[]): string {
  let prev = DEFAULT_CLOCK
  return (
    screens
      .map((s) => {
        const t = serializeScreen(s, prev)
        prev = s.clock
        return t
      })
      .join('\n\n') + '\n'
  )
}
