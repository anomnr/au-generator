import type {
  CallLogEntry,
  CallLogType,
  CallMode,
  ChatItem,
  ChatScreenData,
  ChatPlatform,
  ChatStatus,
  DmItem,
  MessageContent,
  MessageItem,
  NotifItem,
  ParseResult,
  ParseWarning,
  Screen,
  ScreenKind,
  SearchItem,
  ThemeName,
  TweetPost,
  TweetStats,
} from './types'
import { addMinutes, isTime, normalizeTime } from './time'

export * from './types'
export { addMinutes, normalizeTime, parseTime, formatTime, isTime } from './time'

/** Jam status bar default untuk layar pertama yang tidak menyebutkan jam */
export const DEFAULT_CLOCK = '09:41'

/** Nama tag layar (dan aliasnya) → jenis layar */
const SCREEN_TAGS: Record<string, ScreenKind> = {
  chat: 'chat',
  wa: 'chat',
  tweet: 'tweet',
  x: 'tweet',
  thread: 'thread',
  utas: 'thread',
  dm: 'dm',
  'ig-dm': 'dm',
  notif: 'notif',
  notifikasi: 'notif',
  lockscreen: 'notif',
  telepon: 'call',
  call: 'call',
  'log-telepon': 'calllog',
  'riwayat-telepon': 'calllog',
  'iklan-story': 'story',
  story: 'story',
  catatan: 'notes',
  notes: 'notes',
  narasi: 'narration',
  pencarian: 'search',
  search: 'search',
}

export const isScreenTag = (name: string) => Object.hasOwn(SCREEN_TAGS, name.toLowerCase())

/** Token yang boleh muncul di awal baris isi layar (bukan tag layar baru) */
const INLINE_TOKENS = new Set([
  'img',
  'gambar',
  'foto',
  'vn',
  'voice',
  'deleted',
  'dihapus',
  'reply',
  'balas',
  'quote',
  'story-reply',
  'react',
  'seen',
  'dilihat',
])

const TAG_RE = /^\[([a-zA-Z][\w-]*)(?:\s*:\s*(.*?))?\s*\]$/
const INLINE_RE = /^\[([a-zA-Z][\w-]*)(?:\s*:\s*([^\]]*?))?\s*\]\s*(.*)$/
const TRAILING_TIME_RE = /\s*\((\d{1,2}[:.]\d{2})\)\s*$/
const TRAILING_PAREN_RE = /\s*\(([^()]{1,12})\)\s*$/

interface BodyLine {
  text: string
  line: number
}

interface Block {
  tag: string
  kind: ScreenKind
  args: string
  line: number
  body: BodyLine[]
}

interface Ctx {
  clock: string
  warn: (line: number, message: string) => void
  /** Peringatan untuk baris yang DIBUANG (tidak masuk data layar) */
  drop: (line: number, message: string) => void
}

/** Ambil nilai map tanpa ikut properti prototype (mis. 'constructor') */
const lookup = <V,>(map: Record<string, V>, key: string): V | undefined =>
  Object.hasOwn(map, key.toLowerCase()) ? map[key.toLowerCase()] : undefined

const splitParts = (s: string) => s.split('|').map((p) => p.trim())

/** Opsi umum yang berlaku di semua header: tema & `jam HH:MM` */
function takeCommonOption(part: string): { theme?: ThemeName; clock?: string } | null {
  const lower = part.toLowerCase()
  if (lower === 'dark' || lower === 'gelap') return { theme: 'dark' }
  if (lower === 'light' || lower === 'terang') return { theme: 'light' }
  const m = /^jam\s+(\S+)$/i.exec(part)
  if (m) {
    const t = normalizeTime(m[1])
    if (t) return { clock: t }
  }
  return null
}

/** Memecah teks naskah menjadi blok-blok per layar. */
function splitBlocks(src: string, warnings: ParseWarning[], dropped: number[]): Block[] {
  const lines = src.replace(/\r\n?/g, '\n').split('\n')
  const blocks: Block[] = []
  let current: Block | null = null
  let warnedOutside = false

  lines.forEach((raw, i) => {
    const lineNo = i + 1
    const text = raw.trim()
    if (!text || text.startsWith('//')) return

    const m = TAG_RE.exec(text)
    if (m) {
      const tag = m[1].toLowerCase()
      const kind = Object.hasOwn(SCREEN_TAGS, tag) ? SCREEN_TAGS[tag] : undefined
      if (kind) {
        current = { tag, kind, args: (m[2] ?? '').trim(), line: lineNo, body: [] }
        blocks.push(current)
        return
      }
      if (!INLINE_TOKENS.has(tag)) {
        warnings.push({ line: lineNo, message: `Jenis layar "[${m[1]}]" tidak dikenal, baris diabaikan` })
        dropped.push(lineNo)
        return
      }
    }

    if (!current) {
      dropped.push(lineNo)
      if (!warnedOutside) {
        warnings.push({
          line: lineNo,
          message: 'Baris ini ada sebelum tag layar mana pun (mis. [chat: ...]) dan diabaikan',
        })
        warnedOutside = true
      }
      return
    }
    ;(current as Block).body.push({ text, line: lineNo })
  })

  return blocks
}

// ---------------------------------------------------------------------------
// Pesan (chat & DM)
// ---------------------------------------------------------------------------

interface RawMessage {
  outgoing: boolean
  from: string
  body: string
}

/** `Nama: pesan` atau `> Nama: pesan` */
export function splitMessageLine(text: string): RawMessage | null {
  let rest = text
  let outgoing = false
  if (rest.startsWith('>')) {
    outgoing = true
    rest = rest.slice(1).trim()
  }
  const idx = rest.indexOf(':')
  if (idx <= 0) return null
  const from = rest.slice(0, idx).trim()
  if (!from || from.startsWith('[') || from.length > 40) return null
  return { outgoing, from, body: rest.slice(idx + 1).trim() }
}

/** "\\n" di teks pesan = baris baru di dalam satu gelembung */
const unescapeNewlines = (t: string) => t.replace(/\\n/g, '\n')

function parseContent(body: string): MessageContent {
  const m = INLINE_RE.exec(body)
  if (m) {
    const name = m[1].toLowerCase()
    const arg = (m[2] ?? '').trim()
    const rest = (m[3] ?? '').trim()
    switch (name) {
      case 'img':
      case 'gambar':
      case 'foto':
        return { type: 'image', src: arg, caption: rest ? unescapeNewlines(rest) : undefined }
      case 'vn':
      case 'voice':
        return { type: 'voice', duration: arg || '0:05' }
      case 'deleted':
      case 'dihapus':
        return { type: 'deleted' }
      case 'reply':
      case 'balas': {
        const [replyTo, ...quote] = splitParts(arg)
        return { type: 'reply', replyTo: replyTo ?? '', quote: quote.join(' | '), text: unescapeNewlines(rest) }
      }
      case 'story-reply':
        return { type: 'story-reply', src: arg, text: unescapeNewlines(rest) }
    }
  }
  return { type: 'text', text: unescapeNewlines(body) }
}

interface MessageParseOptions {
  allowSeen: boolean
  kindLabel: string
}

/** Parser bersama untuk isi layar chat & DM */
function parseMessages(
  body: BodyLine[],
  startTime: string,
  ctx: Ctx,
  opts: MessageParseOptions,
): { items: DmItem[]; typing?: string; lastTime: string } {
  const items: DmItem[] = []
  let typing: string | undefined
  let nextTime = startTime
  let lastTime = startTime
  let lastMessage: MessageItem | null = null

  for (const { text, line } of body) {
    if (text.startsWith('!')) {
      const t = text.slice(1).trim()
      if (t) items.push({ type: 'system', line, text: t })
      else ctx.drop(line, 'Pesan sistem ("! teks") kosong')
      continue
    }
    if (text.startsWith('~')) {
      typing = text.slice(1).trim() || undefined
      continue
    }

    const raw = splitMessageLine(text)
    if (!raw) {
      ctx.drop(line, `Format pesan ${opts.kindLabel} harus "Nama: pesan" atau "> Nama: pesan"`)
      continue
    }

    let msgBody = raw.body
    let explicitTime: string | null = null
    const tm = TRAILING_TIME_RE.exec(msgBody)
    if (tm) {
      explicitTime = normalizeTime(tm[1])
      if (explicitTime) msgBody = msgBody.slice(0, tm.index).trim()
    }

    // Reaksi & "dilihat" bukan pesan baru
    const token = INLINE_RE.exec(msgBody)
    const tokenName = token?.[1].toLowerCase()
    if (tokenName === 'react') {
      const emoji = (token?.[2] ?? '').trim()
      if (!emoji) ctx.drop(line, 'Reaksi kosong, contoh: [react: ❤️]')
      else if (!lastMessage) ctx.drop(line, 'Reaksi butuh pesan sebelumnya')
      else lastMessage.reactions.push({ emoji, from: raw.from })
      continue
    }
    if (tokenName === 'seen' || tokenName === 'dilihat') {
      if (opts.allowSeen) items.push({ type: 'seen', line, from: raw.from })
      else ctx.drop(line, '[seen] hanya didukung di layar DM')
      continue
    }

    if (!msgBody) {
      ctx.drop(line, 'Pesan kosong')
      continue
    }

    const content = parseContent(msgBody)
    if (content.type === 'image' && !content.src) ctx.warn(line, 'Gambar tanpa sumber, contoh: [img: foto.jpg]')
    if (content.type === 'story-reply' && !opts.allowSeen)
      ctx.warn(line, '[story-reply] sebaiknya dipakai di layar DM')

    const time = explicitTime ?? nextTime
    nextTime = addMinutes(time, 1)
    lastTime = time

    const msg: MessageItem = {
      type: 'message',
      line,
      from: raw.from,
      outgoing: raw.outgoing,
      time,
      content,
      reactions: [],
    }
    items.push(msg)
    lastMessage = msg
  }

  return { items, typing, lastTime }
}

// ---------------------------------------------------------------------------
// Builder per jenis layar
// ---------------------------------------------------------------------------

type Builder = (block: Block, ctx: Ctx, id: string) => Screen | null

const endLineOf = (b: Block) => (b.body.length ? b.body[b.body.length - 1].line : b.line)

const buildChat: Builder = (b, ctx, id) => {
  const [titleRaw, ...opts] = splitParts(b.args)
  let title = titleRaw
  if (!title) {
    ctx.warn(b.line, 'Nama chat kosong, contoh: [chat: Jeno | personal | 18:30]')
    title = 'Chat'
  }
  let mode: 'grup' | 'personal' | undefined
  let startTime: string | undefined
  let status: ChatStatus | undefined
  let photo: string | undefined
  let platform: ChatPlatform | undefined
  let theme: ThemeName | undefined
  let clock: string | undefined

  for (const p of opts) {
    if (!p) continue
    const lower = p.toLowerCase()
    const common = takeCommonOption(p)
    const photoOpt = /^(?:foto|photo)s*:s*(.*)$/i.exec(p)
    if (common) {
      theme = common.theme ?? theme
      clock = common.clock ?? clock
    } else if (photoOpt) {
      if (photoOpt[1].trim()) photo = photoOpt[1].trim()
      else ctx.warn(b.line, 'Foto kosong, contoh: foto: kosan.jpg')
    } else if (lower === 'ios' || lower === 'iphone') platform = 'ios'
    else if (lower === 'android') platform = 'android'
    else if (lower === 'grup' || lower === 'group') mode = 'grup'
    else if (lower === 'personal' || lower === 'pribadi') mode = 'personal'
    else if (isTime(p)) startTime = normalizeTime(p)!
    else if (lower === 'online') status = { type: 'online' }
    else {
      const ls = /^(?:lastseen|last seen|terakhir dilihat)\s*(.*)$/i.exec(p)
      if (ls) status = { type: 'lastseen', time: normalizeTime(ls[1]) ?? ls[1].trim() }
      else status = { type: 'text', text: p }
    }
  }

  const start = startTime ?? ctx.clock
  const { items, typing, lastTime } = parseMessages(b.body, start, ctx, { allowSeen: false, kindLabel: 'chat' })

  if (!mode) {
    const senders = new Set(
      items.filter((i): i is MessageItem => i.type === 'message' && !i.outgoing).map((i) => i.from.toLowerCase()),
    )
    mode = senders.size > 1 ? 'grup' : 'personal'
  }

  ctx.clock = clock ?? lastTime
  const screen: ChatScreenData = {
    kind: 'chat',
    id,
    line: b.line,
    endLine: endLineOf(b),
    clock: clock ?? lastTime,
    theme,
    title,
    mode,
    startTime: start,
    status,
    photo,
    platform,
    typing,
    items: items as ChatItem[],
  }
  return screen
}

const buildDm: Builder = (b, ctx, id) => {
  const [nameRaw, ...opts] = splitParts(b.args)
  let name = nameRaw
  if (!name) {
    ctx.warn(b.line, 'Nama DM kosong, contoh: [dm: Renjun | aktif 5 menit lalu]')
    name = 'Pengguna'
  }
  let status: string | undefined
  let theme: ThemeName | undefined
  let clock: string | undefined
  let startTime: string | undefined
  for (const p of opts) {
    if (!p) continue
    const common = takeCommonOption(p)
    if (common) {
      theme = common.theme ?? theme
      clock = common.clock ?? clock
    } else if (isTime(p)) startTime = normalizeTime(p)!
    else status = p
  }
  const start = startTime ?? ctx.clock
  const { items, typing, lastTime } = parseMessages(b.body, start, ctx, { allowSeen: true, kindLabel: 'DM' })
  const finalClock = clock ?? lastTime
  ctx.clock = finalClock
  return { kind: 'dm', id, line: b.line, endLine: endLineOf(b), clock: finalClock, theme, name, status, typing, items }
}

const STAT_KEYS: Record<string, keyof TweetStats> = {
  like: 'likes',
  likes: 'likes',
  suka: 'likes',
  love: 'likes',
  rt: 'retweets',
  retweet: 'retweets',
  retweets: 'retweets',
  repost: 'retweets',
  reposts: 'retweets',
  reply: 'replies',
  replies: 'replies',
  balasan: 'replies',
  komentar: 'replies',
  view: 'views',
  views: 'views',
  tayangan: 'views',
  quote: 'quotes',
  quotes: 'quotes',
  kutipan: 'quotes',
  bookmark: 'bookmarks',
  bookmarks: 'bookmarks',
  simpan: 'bookmarks',
}

/** `likes: 12rb | rt: 340 | ...` → TweetStats, atau null jika bukan baris statistik */
export function parseStatsLine(text: string): TweetStats | null {
  const segments = splitParts(text).filter(Boolean)
  if (!segments.length) return null
  const stats: TweetStats = {}
  for (const seg of segments) {
    const m = /^([a-zA-Z]+)\s*:\s*(.+)$/.exec(seg)
    if (!m) return null
    const key = lookup(STAT_KEYS, m[1])
    if (!key) return null
    stats[key] = m[2].trim()
  }
  return stats
}

function parsePostBody(
  lines: BodyLine[],
  ctx: Ctx,
): Pick<TweetPost, 'text' | 'images' | 'quote' | 'stats'> {
  const textLines: string[] = []
  const images: string[] = []
  let quote: TweetPost['quote']
  let stats: TweetStats | undefined
  for (const { text, line } of lines) {
    const m = INLINE_RE.exec(text)
    const name = m?.[1].toLowerCase()
    if (m && (name === 'img' || name === 'gambar' || name === 'foto')) {
      const srcs = (m[2] ?? '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
      if (!srcs.length) ctx.warn(line, 'Gambar tanpa sumber, contoh: [img: foto.jpg]')
      images.push(...srcs)
      if (m[3]) textLines.push(m[3])
      continue
    }
    if (m && name === 'quote') {
      const [author, ...rest] = splitParts(m[2] ?? '')
      if (!author) ctx.drop(line, 'Quote butuh nama, contoh: [quote: Nama | isi tweet]')
      else quote = { author, text: rest.join(' | ') }
      continue
    }
    const st = parseStatsLine(text)
    if (st) {
      stats = { ...stats, ...st }
      continue
    }
    textLines.push(text)
  }
  if (images.length > 4) {
    ctx.warn(lines[0]?.line ?? 0, `Tweet maksimal 4 gambar (ada ${images.length}), sisanya diabaikan`)
    images.length = 4
  }
  return { text: textLines.join('\n'), images, quote, stats }
}

function headerTimeAndOptions(opts: string[]) {
  let time: string | undefined
  let theme: ThemeName | undefined
  let clock: string | undefined
  for (const p of opts) {
    if (!p) continue
    const common = takeCommonOption(p)
    if (common) {
      theme = common.theme ?? theme
      clock = common.clock ?? clock
    } else if (!time) {
      time = p
      if (!clock && isTime(p)) clock = normalizeTime(p)!
    }
  }
  return { time, theme, clock }
}

const buildTweet: Builder = (b, ctx, id) => {
  const [authorRaw, ...opts] = splitParts(b.args)
  let author = authorRaw
  if (!author) {
    ctx.warn(b.line, 'Nama penulis tweet kosong, contoh: [tweet: Jaemin | 2j]')
    author = 'Pengguna'
  }
  const { time = '1j', theme, clock } = headerTimeAndOptions(opts)

  const replyIdx = b.body.findIndex((l) => /^--\s*(reply|replies|balasan)\s*$/i.test(l.text))
  const mainLines = replyIdx >= 0 ? b.body.slice(0, replyIdx) : b.body
  const replyLines = replyIdx >= 0 ? b.body.slice(replyIdx + 1) : []

  const main: TweetPost = { line: b.line, author, time, ...parsePostBody(mainLines, ctx) }
  if (!main.text && !main.images.length && !main.quote) ctx.warn(b.line, 'Tweet tidak punya isi')

  const replies: TweetPost[] = []
  for (const { text, line } of replyLines) {
    const m = INLINE_RE.exec(text)
    const last = replies[replies.length - 1]
    if (m && ['img', 'gambar', 'foto'].includes(m[1].toLowerCase())) {
      if (!last) ctx.drop(line, 'Gambar balasan harus setelah baris "Nama: balasan"')
      else last.images.push(...(m[2] ?? '').split(',').map((s) => s.trim()).filter(Boolean))
      continue
    }
    const st = parseStatsLine(text)
    if (st && last) {
      last.stats = { ...last.stats, ...st }
      continue
    }
    const raw = splitMessageLine(text)
    if (!raw) {
      if (last) last.text = last.text ? `${last.text}\n${text}` : text
      else ctx.drop(line, 'Format balasan harus "Nama: isi balasan"')
      continue
    }
    let body = raw.body
    let rtime = time
    const tm = TRAILING_PAREN_RE.exec(body)
    if (tm) {
      rtime = tm[1].trim()
      body = body.slice(0, tm.index).trim()
    }
    const inner = parsePostBody([{ text: body, line }], ctx)
    replies.push({ line, author: raw.from, time: rtime, replyingTo: author, ...inner })
  }

  const finalClock = clock ?? ctx.clock
  ctx.clock = finalClock
  return { kind: 'tweet', id, line: b.line, endLine: endLineOf(b), clock: finalClock, theme, main, replies }
}

const buildThread: Builder = (b, ctx, id) => {
  const [authorRaw, ...opts] = splitParts(b.args)
  let author = authorRaw
  if (!author) {
    ctx.warn(b.line, 'Nama penulis thread kosong, contoh: [thread: Jaemin]')
    author = 'Pengguna'
  }
  const { time = '1j', theme, clock } = headerTimeAndOptions(opts)
  const segments: BodyLine[][] = [[]]
  for (const l of b.body) {
    if (/^-{3,}$/.test(l.text)) segments.push([])
    else segments[segments.length - 1].push(l)
  }
  const posts = segments
    .filter((s) => s.length)
    .map((s) => ({ line: s[0].line, author, time, ...parsePostBody(s, ctx) }))
  if (!posts.length) ctx.warn(b.line, 'Thread kosong. Pisahkan tiap tweet dengan baris "---"')
  const finalClock = clock ?? ctx.clock
  ctx.clock = finalClock
  return { kind: 'thread', id, line: b.line, endLine: endLineOf(b), clock: finalClock, theme, author, time, posts }
}

const buildNotif: Builder = (b, ctx, id) => {
  const parts = splitParts(b.args)
  let time: string | undefined
  let date: string | undefined
  let wallpaper: string | undefined
  let theme: ThemeName | undefined
  for (const p of parts) {
    if (!p) continue
    const common = takeCommonOption(p)
    if (common?.theme) theme = common.theme
    else if (common?.clock) time = common.clock
    else if (!time && isTime(p)) time = normalizeTime(p)!
    else if (!date && !/\.(jpe?g|png|gif|webp|avif)$/i.test(p) && !/^(https?:|data:)/i.test(p)) date = p
    else if (!wallpaper) wallpaper = p
  }
  if (!time) time = ctx.clock

  const items: NotifItem[] = []
  for (const { text, line } of b.body) {
    const p = splitParts(text)
    if (p.length < 2 || !p[0]) {
      ctx.drop(line, 'Format notifikasi harus "Aplikasi | Judul | Isi"')
      continue
    }
    if (p.length === 2) items.push({ line, app: p[0], title: p[0], body: p[1] })
    else items.push({ line, app: p[0], title: p[1], body: p[2], time: p[3] || undefined })
  }
  ctx.clock = time
  return { kind: 'notif', id, line: b.line, endLine: endLineOf(b), clock: time, theme, time, date, wallpaper, items }
}

const CALL_MODES: Record<string, CallMode> = {
  masuk: 'masuk',
  incoming: 'masuk',
  keluar: 'keluar',
  memanggil: 'keluar',
  outgoing: 'keluar',
  berlangsung: 'berlangsung',
  ongoing: 'berlangsung',
  aktif: 'berlangsung',
  videocall: 'videocall',
  vc: 'videocall',
  video: 'videocall',
  'video call': 'videocall',
  'tak terjawab': 'tak-terjawab',
  'tidak terjawab': 'tak-terjawab',
  'tak-terjawab': 'tak-terjawab',
  missed: 'tak-terjawab',
}

const buildCall: Builder = (b, ctx, id) => {
  const [nameRaw, ...opts] = splitParts(b.args)
  let name = nameRaw
  if (!name) {
    ctx.warn(b.line, 'Nama penelepon kosong, contoh: [telepon: Mama | masuk]')
    name = 'Tidak dikenal'
  }
  let mode: CallMode | undefined
  let duration: string | undefined
  let theme: ThemeName | undefined
  let clock: string | undefined
  for (const p of opts) {
    if (!p) continue
    const common = takeCommonOption(p)
    if (common) {
      theme = common.theme ?? theme
      clock = common.clock ?? clock
      continue
    }
    const m = lookup(CALL_MODES, p)
    if (m && !mode) mode = m
    else if (/^\d{1,2}:\d{2}(:\d{2})?$/.test(p)) duration = p
    else ctx.warn(b.line, `Opsi telepon "${p}" tidak dikenal (pakai: masuk, keluar, berlangsung, videocall, tak terjawab)`)
  }
  if (b.body.length) {
    ctx.drop(b.body[0].line, 'Layar telepon tidak punya isi; baris ini diabaikan')
    for (const l of b.body.slice(1)) ctx.drop(l.line, '')
  }
  const finalClock = clock ?? ctx.clock
  ctx.clock = finalClock
  return {
    kind: 'call',
    id,
    line: b.line,
    endLine: endLineOf(b),
    clock: finalClock,
    theme,
    name,
    mode: mode ?? 'masuk',
    duration: duration ?? (mode === 'berlangsung' || mode === 'videocall' ? '00:00' : undefined),
  }
}

const LOG_TYPES: Record<string, CallLogType> = {
  masuk: 'masuk',
  incoming: 'masuk',
  keluar: 'keluar',
  outgoing: 'keluar',
  'tak terjawab': 'tak-terjawab',
  'tidak terjawab': 'tak-terjawab',
  'tak-terjawab': 'tak-terjawab',
  missed: 'tak-terjawab',
}

const buildCallLog: Builder = (b, ctx, id) => {
  const opts = splitParts(b.args)
  let theme: ThemeName | undefined
  let clock: string | undefined
  for (const p of opts) {
    const common = p ? takeCommonOption(p) : null
    if (common) {
      theme = common.theme ?? theme
      clock = common.clock ?? clock
    }
  }
  const entries: CallLogEntry[] = []
  for (const { text, line } of b.body) {
    const [nameRaw, ...rest] = splitParts(text)
    if (!nameRaw || !rest.length) {
      ctx.drop(line, 'Format riwayat harus "Nama | masuk/keluar/tak terjawab | jam"')
      continue
    }
    let name = nameRaw
    let count: number | undefined
    const cm = /\s*\((\d+)\)$/.exec(name)
    if (cm) {
      count = Number(cm[1])
      name = name.slice(0, cm.index).trim()
    }
    let type: CallLogType | undefined
    let time = ''
    let video = false
    for (const p of rest) {
      const lower = p.toLowerCase()
      if (lower === 'video' || lower === 'videocall') video = true
      else if (lookup(LOG_TYPES, lower) && !type) type = lookup(LOG_TYPES, lower)
      else if (!time) time = p
    }
    if (!type) {
      ctx.warn(line, `Jenis panggilan tidak dikenal, dianggap "masuk"`)
      type = 'masuk'
    }
    entries.push({ line, name, type, time, video, count })
  }
  const finalClock = clock ?? ctx.clock
  ctx.clock = finalClock
  return { kind: 'calllog', id, line: b.line, endLine: endLineOf(b), clock: finalClock, theme, entries }
}

const buildStory: Builder = (b, ctx, id) => {
  const [nameRaw, imageRaw, ...rest] = splitParts(b.args)
  let name = nameRaw
  if (!name) {
    ctx.warn(b.line, 'Nama story kosong, contoh: [iklan-story: Nama | gambar.jpg | teks]')
    name = 'Pengguna'
  }
  let theme: ThemeName | undefined
  let clock: string | undefined
  let time = '2j'
  const textParts: string[] = []
  for (const p of rest) {
    if (!p) continue
    const common = takeCommonOption(p)
    if (common) {
      theme = common.theme ?? theme
      clock = common.clock ?? clock
    } else if (/^\d+\s?(j|jam|m|mnt|menit|d|dtk|h|hari)$/i.test(p)) time = p
    else textParts.push(p)
  }
  const text = [textParts.join(' | '), ...b.body.map((l) => l.text)].filter(Boolean).join('\n')
  const finalClock = clock ?? ctx.clock
  ctx.clock = finalClock
  return {
    kind: 'story',
    id,
    line: b.line,
    endLine: endLineOf(b),
    clock: finalClock,
    theme,
    name,
    image: imageRaw || undefined,
    text,
    time,
    sponsored: b.tag === 'iklan-story',
  }
}

function titleAndOptions(b: Block, ctx: Ctx) {
  const [title, ...opts] = splitParts(b.args)
  let theme: ThemeName | undefined
  let clock: string | undefined
  for (const p of opts) {
    if (!p) continue
    const common = takeCommonOption(p)
    if (common) {
      theme = common.theme ?? theme
      clock = common.clock ?? clock
    } else if (isTime(p)) clock = normalizeTime(p)!
    else ctx.warn(b.line, `Opsi "${p}" tidak dikenal`)
  }
  const finalClock = clock ?? ctx.clock
  ctx.clock = finalClock
  return { title: title ?? '', theme, clock: finalClock }
}

const buildNotes: Builder = (b, ctx, id) => {
  const { title, theme, clock } = titleAndOptions(b, ctx)
  return {
    kind: 'notes',
    id,
    line: b.line,
    endLine: endLineOf(b),
    clock,
    theme,
    title: title || 'Catatan Baru',
    lines: b.body.map((l) => l.text),
  }
}

const buildNarration: Builder = (b, ctx, id) => {
  const { title, theme, clock } = titleAndOptions(b, ctx)
  if (!b.body.length) ctx.warn(b.line, 'Narasi kosong; tulis teks di baris setelah [narasi]')
  return {
    kind: 'narration',
    id,
    line: b.line,
    endLine: endLineOf(b),
    clock,
    theme,
    title: title || undefined,
    paragraphs: b.body.map((l) => l.text),
  }
}

const buildSearch: Builder = (b, ctx, id) => {
  const { title, theme, clock } = titleAndOptions(b, ctx)
  if (!title) ctx.warn(b.line, 'Kata kunci pencarian kosong, contoh: [pencarian: cara move on]')
  const items: SearchItem[] = b.body.map(({ text }) => {
    if (text.includes('|')) {
      const [t, url, ...snippet] = splitParts(text)
      return { type: 'result', title: t, url: url ?? '', snippet: snippet.join(' | ') || undefined }
    }
    return { type: 'history', text }
  })
  return { kind: 'search', id, line: b.line, endLine: endLineOf(b), clock, theme, query: title, items }
}

const BUILDERS: Record<ScreenKind, Builder> = {
  chat: buildChat,
  dm: buildDm,
  tweet: buildTweet,
  thread: buildThread,
  notif: buildNotif,
  call: buildCall,
  calllog: buildCallLog,
  story: buildStory,
  notes: buildNotes,
  narration: buildNarration,
  search: buildSearch,
}

/**
 * Parse naskah lengkap menjadi daftar layar.
 * Tidak pernah melempar error: baris yang salah dilaporkan di `warnings`.
 */
export function parseScript(src: string, options: { defaultClock?: string } = {}): ParseResult {
  const warnings: ParseWarning[] = []
  const droppedLines: number[] = []
  const ctx: Ctx = {
    clock: normalizeTime(options.defaultClock ?? '') ?? DEFAULT_CLOCK,
    warn: (line, message) => warnings.push({ line, message }),
    drop: (line, message) => {
      droppedLines.push(line)
      // baris lanjutan tanpa pesan (mis. isi layar telepon) cukup dicatat
      if (message) warnings.push({ line, message })
    },
  }
  const blocks = splitBlocks(src, warnings, droppedLines)
  const screens: Screen[] = []
  blocks.forEach((block, i) => {
    try {
      const screen = BUILDERS[block.kind](block, ctx, `${i}-${block.kind}-${block.line}`)
      if (screen) screens.push(screen)
    } catch (err) {
      warnings.push({ line: block.line, message: `Layar ini gagal diproses: ${(err as Error).message}` })
    }
  })
  warnings.sort((a, b) => a.line - b.line)
  return { screens, warnings, droppedLines: [...new Set(droppedLines)].sort((a, b) => a - b) }
}

/** Semua nama orang yang muncul di naskah (untuk karakter otomatis). */
export function collectNames(screens: Screen[]): string[] {
  const names = new Map<string, string>()
  // Nama grup chat bukan karakter (mis. judul notifikasi grup)
  const groups = new Set(screens.flatMap((s) => (s.kind === 'chat' && s.mode === 'grup' ? [s.title.toLowerCase()] : [])))
  const add = (n?: string) => {
    const name = n?.trim()
    if (name && !names.has(name.toLowerCase())) names.set(name.toLowerCase(), name)
  }
  for (const s of screens) {
    switch (s.kind) {
      case 'chat':
        if (s.mode === 'personal') add(s.title)
        for (const it of s.items) {
          if (it.type !== 'message') continue
          add(it.from)
          if (it.content.type === 'reply') add(it.content.replyTo)
        }
        break
      case 'dm':
        add(s.name)
        for (const it of s.items) if (it.type === 'message') add(it.from)
        break
      case 'tweet':
        for (const p of [s.main, ...s.replies]) {
          add(p.author)
          add(p.quote?.author)
        }
        break
      case 'thread':
        add(s.author)
        for (const p of s.posts) add(p.quote?.author)
        break
      case 'notif':
        for (const it of s.items) if (it.title !== it.app && !groups.has(it.title.toLowerCase())) add(it.title)
        break
      case 'call':
      case 'story':
        add(s.name)
        break
      case 'calllog':
        for (const e of s.entries) add(e.name)
        break
    }
  }
  return [...names.values()]
}

/** Label pendek per jenis layar (dipakai untuk nama file ekspor) */
export const KIND_SLUG: Record<ScreenKind, string> = {
  chat: 'chat',
  dm: 'dm',
  tweet: 'tweet',
  thread: 'thread',
  notif: 'notif',
  call: 'telepon',
  calllog: 'log-telepon',
  story: 'story',
  notes: 'catatan',
  narration: 'narasi',
  search: 'pencarian',
}

/** Cari layar yang memuat baris tertentu */
export function screenIndexAtLine(screens: Screen[], line: number): number {
  let found = -1
  for (let i = 0; i < screens.length; i++) {
    if (screens[i].line <= line) found = i
    else break
  }
  return found
}
