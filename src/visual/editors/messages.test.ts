import { describe, expect, it } from 'vitest'
import { parseScript, type ChatScreenData, type MessageItem } from '../../parser'
import { serializeScreen } from '../../parser/serialize'
import { autoTimeAt, fromEntries, newMessage, toEntries } from './messages'

const chat = (src: string) => parseScript(src).screens[0] as ChatScreenData
const times = (s: ChatScreenData) => s.items.flatMap((i) => (i.type === 'message' ? [i.time] : []))

describe('jam otomatis vs manual di Mode Visual', () => {
  const s = chat('[chat: A | personal | 10:00]\nA: satu\nA: dua (10:30)\nA: tiga\nA: empat')

  it('mengenali jam manual', () => {
    expect(toEntries(s.items, s.startTime).map((e) => e.explicit)).toEqual([false, true, false, false])
  })

  it('menyisipkan pesan di awal: jam otomatis bergeser, jam manual tetap', () => {
    const e = toEntries(s.items, s.startTime)
    const next = fromEntries([{ item: newMessage('A', false, { type: 'text', text: 'nol' }), explicit: false }, ...e], s.startTime)
    expect(next.map((i) => (i as MessageItem).time)).toEqual(['10:00', '10:01', '10:30', '10:31', '10:32'])
    // hasil naskah: hanya jam manual yang tertulis
    const text = serializeScreen({ ...s, items: next as ChatScreenData['items'] })
    expect(text.match(/\(\d\d:\d\d\)/g)).toEqual(['(10:30)'])
  })

  it('mengurutkan ulang tidak membuat semua jam jadi manual', () => {
    const e = toEntries(s.items, s.startTime)
    const moved = fromEntries([e[2], e[0], e[1], e[3]], s.startTime)
    const text = serializeScreen({ ...s, items: moved as ChatScreenData['items'] })
    expect(text.match(/\(\d\d:\d\d\)/g)).toEqual(['(10:30)'])
    expect(times(chat(text))).toEqual(['10:00', '10:01', '10:30', '10:31'])
  })

  it('placeholder jam otomatis', () => {
    const e = toEntries(s.items, s.startTime)
    expect(autoTimeAt(e, 0, s.startTime)).toBe('10:00')
    expect(autoTimeAt(e, 2, s.startTime)).toBe('10:31')
  })
})
