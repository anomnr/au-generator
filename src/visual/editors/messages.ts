import { addMinutes, type DmItem, type MessageContent, type MessageItem } from '../../parser'

/** Item + penanda apakah jamnya ditulis manual */
export interface Entry {
  item: DmItem
  explicit: boolean
}

/** Tandai pesan yang jamnya manual (beda dari jam otomatis) */
export function toEntries(items: DmItem[], start: string): Entry[] {
  let expected = start
  return items.map((item) => {
    if (item.type !== 'message') return { item, explicit: false }
    const explicit = item.time !== expected
    expected = addMinutes(item.time, 1)
    return { item, explicit }
  })
}

/** Hitung ulang jam otomatis; jam manual dipertahankan */
export function fromEntries(entries: Entry[], start: string): DmItem[] {
  let expected = start
  return entries.map(({ item, explicit }) => {
    if (item.type !== 'message') return item
    const time = explicit ? item.time : expected
    expected = addMinutes(time, 1)
    return time === item.time ? item : { ...item, time }
  })
}

/** Jam otomatis yang akan didapat item ke-`index` (untuk placeholder) */
export function autoTimeAt(entries: Entry[], index: number, start: string): string {
  let expected = start
  for (let i = 0; i < index; i++) {
    const { item, explicit } = entries[i]
    if (item.type !== 'message') continue
    expected = addMinutes(explicit ? item.time : expected, 1)
  }
  return expected
}

export function newMessage(from: string, outgoing: boolean, content: MessageContent): MessageItem {
  return { type: 'message', line: 0, from, outgoing, time: '', content, reactions: [] }
}

/** Ringkasan isi pesan untuk kutipan balasan */
export function quoteOf(m: MessageItem, max = 60): string {
  const c = m.content
  const raw =
    c.type === 'text'
      ? c.text
      : c.type === 'image'
        ? (c.caption ?? 'Foto')
        : c.type === 'voice'
          ? `Pesan suara (${c.duration})`
          : c.type === 'deleted'
            ? 'Pesan dihapus'
            : c.text
  const one = raw.replace(/\s*\n\s*/g, ' ').trim()
  return one.length > max ? one.slice(0, max - 1).trimEnd() + '…' : one
}

/** Ubah jenis isi pesan sambil mempertahankan teks sebisanya */
export function convertContent(c: MessageContent, to: MessageContent['type']): MessageContent {
  const text =
    c.type === 'text' ? c.text : c.type === 'image' ? (c.caption ?? '') : c.type === 'reply' || c.type === 'story-reply' ? c.text : ''
  switch (to) {
    case 'text':
      return { type: 'text', text: text || 'pesan' }
    case 'image':
      return { type: 'image', src: c.type === 'story-reply' ? c.src : 'foto.jpg', caption: text || undefined }
    case 'voice':
      return { type: 'voice', duration: c.type === 'voice' ? c.duration : '0:15' }
    case 'deleted':
      return { type: 'deleted' }
    case 'reply':
      return { type: 'reply', replyTo: c.type === 'reply' ? c.replyTo : 'Aku', quote: c.type === 'reply' ? c.quote : '…', text: text || 'balasan' }
    case 'story-reply':
      return { type: 'story-reply', src: c.type === 'image' ? c.src : 'story.jpg', text }
  }
}

export const isSelf = (name: string) => /^(aku|anda|saya)$/i.test(name.trim())
