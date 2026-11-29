// Struktur data hasil parsing naskah AU.
// Setiap jenis layar punya tipe sendiri; semuanya digabung di union `Screen`.

export type ThemeName = 'light' | 'dark'

export interface ParseWarning {
  /** Nomor baris (mulai dari 1) */
  line: number
  message: string
}

interface BaseScreen {
  /** ID stabil selama urutan & posisi layar tidak berubah */
  id: string
  /** Baris tag `[jenis: ...]` */
  line: number
  /** Baris terakhir yang menjadi isi layar ini */
  endLine: number
  /** Jam yang ditampilkan di status bar */
  clock: string
  /** Paksa tema tertentu untuk layar ini (opsi `dark` / `light` di header) */
  theme?: ThemeName
}

// ---------- Chat & DM ----------

export type MessageContent =
  | { type: 'text'; text: string }
  | { type: 'image'; src: string; caption?: string }
  | { type: 'voice'; duration: string }
  | { type: 'deleted' }
  | { type: 'reply'; replyTo: string; quote: string; text: string }
  | { type: 'story-reply'; src: string; text: string }

export interface Reaction {
  emoji: string
  from: string
}

export interface MessageItem {
  type: 'message'
  line: number
  from: string
  outgoing: boolean
  /** Jam pesan, format HH:MM */
  time: string
  content: MessageContent
  reactions: Reaction[]
}

export interface SystemItem {
  type: 'system'
  line: number
  text: string
}

export interface SeenItem {
  type: 'seen'
  line: number
  from: string
}

export type ChatItem = MessageItem | SystemItem
export type DmItem = MessageItem | SystemItem | SeenItem

export type ChatStatus = { type: 'online' } | { type: 'lastseen'; time: string } | { type: 'text'; text: string }

/** Gaya tampilan WA: Android atau iOS */
export type ChatPlatform = 'android' | 'ios'

export interface ChatScreenData extends BaseScreen {
  kind: 'chat'
  title: string
  mode: 'grup' | 'personal'
  startTime: string
  status?: ChatStatus
  /** Foto grup/kontak di header: nama gambar di panel Gambar atau URL (`foto: kosan.jpg`) */
  photo?: string
  /** Gaya tampilan layar ini (`ios` / `android`); kosong = Android */
  platform?: ChatPlatform
  /** Teks indikator mengetik di header (`~ teks`) */
  typing?: string
  items: ChatItem[]
}

export interface DmScreenData extends BaseScreen {
  kind: 'dm'
  name: string
  status?: string
  typing?: string
  items: DmItem[]
}

// ---------- Tweet ----------

export interface TweetStats {
  likes?: string
  retweets?: string
  replies?: string
  views?: string
  quotes?: string
  bookmarks?: string
}

export interface TweetPost {
  line: number
  author: string
  time: string
  text: string
  images: string[]
  quote?: { author: string; text: string }
  stats?: TweetStats
  /** Untuk balasan: username yang dibalas */
  replyingTo?: string
}

export interface TweetScreenData extends BaseScreen {
  kind: 'tweet'
  main: TweetPost
  replies: TweetPost[]
}

export interface ThreadScreenData extends BaseScreen {
  kind: 'thread'
  author: string
  time: string
  posts: TweetPost[]
}

// ---------- Lock screen ----------

export interface NotifItem {
  line: number
  app: string
  title: string
  body: string
  time?: string
}

export interface NotifScreenData extends BaseScreen {
  kind: 'notif'
  time: string
  date?: string
  wallpaper?: string
  items: NotifItem[]
}

// ---------- Telepon ----------

export type CallMode = 'masuk' | 'keluar' | 'berlangsung' | 'videocall' | 'tak-terjawab'

export interface CallScreenData extends BaseScreen {
  kind: 'call'
  name: string
  mode: CallMode
  duration?: string
}

export type CallLogType = 'masuk' | 'keluar' | 'tak-terjawab'

export interface CallLogEntry {
  line: number
  name: string
  type: CallLogType
  time: string
  video: boolean
  count?: number
}

export interface CallLogScreenData extends BaseScreen {
  kind: 'calllog'
  entries: CallLogEntry[]
}

// ---------- Ekstra ----------

export interface StoryScreenData extends BaseScreen {
  kind: 'story'
  name: string
  image?: string
  text: string
  time: string
  sponsored: boolean
}

export interface NotesScreenData extends BaseScreen {
  kind: 'notes'
  title: string
  lines: string[]
}

export interface NarrationScreenData extends BaseScreen {
  kind: 'narration'
  title?: string
  paragraphs: string[]
}

export type SearchItem =
  | { type: 'history'; text: string }
  | { type: 'result'; title: string; url: string; snippet?: string }

export interface SearchScreenData extends BaseScreen {
  kind: 'search'
  query: string
  items: SearchItem[]
}

export type Screen =
  | ChatScreenData
  | DmScreenData
  | TweetScreenData
  | ThreadScreenData
  | NotifScreenData
  | CallScreenData
  | CallLogScreenData
  | StoryScreenData
  | NotesScreenData
  | NarrationScreenData
  | SearchScreenData

export type ScreenKind = Screen['kind']

export interface ParseResult {
  screens: Screen[]
  warnings: ParseWarning[]
  /** Nomor baris yang diabaikan parser (format salah, tag tak dikenal, dll.) */
  droppedLines: number[]
}
