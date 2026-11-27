import {
  AtSign,
  BellRing,
  BookOpen,
  CircleDashed,
  History,
  ListOrdered,
  MessageCircle,
  Phone,
  Search,
  Send,
  StickyNote,
  type LucideIcon,
} from 'lucide-react'
import type { Screen, ScreenKind } from '../parser'

export interface KindMeta {
  label: string
  icon: LucideIcon
  desc: string
  /** warna aksen ikon */
  color: string
}

export const KIND_META: Record<ScreenKind, KindMeta> = {
  chat: { label: 'Chat', icon: MessageCircle, desc: 'Obrolan pribadi atau grup', color: '#22c55e' },
  tweet: { label: 'Tweet', icon: AtSign, desc: 'Postingan + balasan', color: '#38bdf8' },
  thread: { label: 'Thread', icon: ListOrdered, desc: 'Beberapa tweet bersambung', color: '#60a5fa' },
  dm: { label: 'DM IG', icon: Send, desc: 'Pesan langsung + balas story', color: '#c084fc' },
  notif: { label: 'Lock Screen', icon: BellRing, desc: 'Jam besar + notifikasi', color: '#f472b6' },
  call: { label: 'Telepon', icon: Phone, desc: 'Masuk, berlangsung, video call, tak terjawab', color: '#4ade80' },
  calllog: { label: 'Riwayat Panggilan', icon: History, desc: 'Daftar panggilan masuk & keluar', color: '#2dd4bf' },
  story: { label: 'Story', icon: CircleDashed, desc: 'Story IG atau iklan story', color: '#fb923c' },
  notes: { label: 'Catatan', icon: StickyNote, desc: 'Aplikasi catatan + checklist', color: '#facc15' },
  narration: { label: 'Narasi', icon: BookOpen, desc: 'Kartu teks di antara screenshot', color: '#d6d3d1' },
  search: { label: 'Pencarian', icon: Search, desc: 'Riwayat pencarian browser', color: '#a3a3a3' },
}

export const KIND_ORDER: ScreenKind[] = [
  'chat',
  'tweet',
  'thread',
  'dm',
  'notif',
  'call',
  'calllog',
  'story',
  'notes',
  'narration',
  'search',
]

const CALL_LABEL = { masuk: 'masuk', keluar: 'memanggil', berlangsung: 'berlangsung', videocall: 'video call', 'tak-terjawab': 'tak terjawab' }

const cut = (t: string, n = 36) => (t.length > n ? t.slice(0, n - 1).trimEnd() + '…' : t)

/** Judul & ringkasan singkat untuk kartu layar */
export function summarize(s: Screen): { title: string; detail: string } {
  switch (s.kind) {
    case 'chat': {
      const n = s.items.filter((i) => i.type === 'message').length
      return { title: s.title, detail: `${s.mode === 'grup' ? 'grup' : 'personal'} · ${n} pesan` }
    }
    case 'dm':
      return { title: s.name, detail: `${s.items.filter((i) => i.type === 'message').length} pesan` }
    case 'tweet':
      return { title: s.main.author, detail: `${cut(s.main.text || 'tweet')} · ${s.replies.length} balasan` }
    case 'thread':
      return { title: s.author, detail: `${s.posts.length} tweet` }
    case 'notif':
      return { title: s.time.replace(':', '.'), detail: `${s.items.length} notifikasi` }
    case 'call':
      return { title: s.name, detail: CALL_LABEL[s.mode] + (s.duration ? ` · ${s.duration}` : '') }
    case 'calllog':
      return { title: `${s.entries.length} panggilan`, detail: cut([...new Set(s.entries.map((e) => e.name))].join(', ') || 'kosong', 44) }
    case 'story':
      return { title: s.name, detail: (s.sponsored ? 'iklan · ' : '') + cut(s.text || 'tanpa teks') }
    case 'notes':
      return { title: s.title, detail: `${s.lines.length} baris` }
    case 'narration':
      return { title: s.title || 'Narasi', detail: cut(s.paragraphs[0] ?? 'kosong', 44) }
    case 'search':
      return { title: s.query || 'Pencarian', detail: `${s.items.length} item` }
  }
}

/** Teks naskah untuk layar baru */
export function newScreenSnippet(kind: ScreenKind, names: string[], clock: string): string {
  const [a = 'Raka', b = 'Sena'] = names.filter((n) => !/^(aku|anda|saya)$/i.test(n))
  switch (kind) {
    case 'chat':
      return `[chat: ${a} | personal | ${clock} | online]\n${a}: halo`
    case 'dm':
      return `[dm: ${a} | aktif sekarang | ${clock}]\n${a}: hai`
    case 'tweet':
      return `[tweet: ${a} | 1j]\ntulis tweet di sini\nlikes: 120 | rt: 8 | reply: 3 | views: 2,1rb`
    case 'thread':
      return `[thread: ${a} | 1j]\nthread: tulis judul thread 🧵\n---\nlanjutan thread`
    case 'notif':
      return `[notif: ${clock}]\nChat | ${a} | halo`
    case 'call':
      return `[telepon: ${a} | masuk]`
    case 'calllog':
      return `[log-telepon]\n${a} | tak terjawab | ${clock}\n${b} | keluar | Kemarin`
    case 'story':
      return `[story: ${a}]\ntulis teks story`
    case 'notes':
      return `[catatan: Catatan baru]\n- [ ] hal pertama\n- [ ] hal kedua`
    case 'narration':
      return `[narasi]\nTulis narasi di sini.`
    case 'search':
      return `[pencarian: kata kunci]\nriwayat pencarian pertama`
  }
}
