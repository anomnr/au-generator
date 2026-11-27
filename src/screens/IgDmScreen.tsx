import type { CSSProperties, ReactNode } from 'react'
import { ArrowLeft, Camera, Image as ImageIcon, Mic, Phone, Play, Smile, Video } from 'lucide-react'
import type { DmItem, DmScreenData, MessageItem } from '../parser'
import { Avatar, HomeIndicator, HOME_H, Img, SCREEN_H, STATUS_H, StatusBar, Waveform } from './common'
import { useCharacter, useIsDark } from './context'
import { Paginated } from './Paginated'
import { ScreenPage } from './ScreenPage'
import { cx } from '../lib/util'

const HEADER_H = 60
const COMPOSER_H = 64
const AVAILABLE = SCREEN_H - STATUS_H - HEADER_H - COMPOSER_H - HOME_H - 24

const OUT_GRADIENT = 'linear-gradient(135deg, #a033ff 0%, #6c4cf5 50%, #3d84f7 100%)'

const igPalette = (dark: boolean) => ({
  bg: dark ? '#000000' : '#ffffff',
  text: dark ? '#f5f5f5' : '#000000',
  sub: dark ? '#a8a8a8' : '#737373',
  inBubble: dark ? '#262626' : '#efefef',
  border: dark ? '#262626' : '#dbdbdb',
  accent: '#3797f0',
})

type Item = DmItem | { type: 'typing'; line: number; from: string }

const sameSender = (a?: Item, b?: Item) =>
  !!a && !!b && a.type === 'message' && b.type === 'message' && a.from.toLowerCase() === b.from.toLowerCase() && a.outgoing === b.outgoing

function bubbleRadius(outgoing: boolean, first: boolean, last: boolean): CSSProperties {
  const big = 22
  const small = 4
  const top = first ? big : small
  const bottom = last ? big : small
  return outgoing
    ? { borderRadius: `${big}px ${top}px ${bottom}px ${big}px` }
    : { borderRadius: `${top}px ${big}px ${big}px ${bottom}px` }
}

function Bubble({ msg, first, last }: { msg: MessageItem; first: boolean; last: boolean }) {
  const dark = useIsDark()
  const p = igPalette(dark)
  const c = msg.content
  const base: CSSProperties = {
    ...bubbleRadius(msg.outgoing, first, last),
    background: msg.outgoing ? OUT_GRADIENT : p.inBubble,
    color: msg.outgoing ? '#ffffff' : p.text,
  }
  const textBubble = (text: string) => (
    <div className="whitespace-pre-wrap break-words px-3 py-[8px] text-[15px] leading-[20px]" style={base}>
      {text}
    </div>
  )

  switch (c.type) {
    case 'text':
      return textBubble(c.text)
    case 'image':
      return (
        <div className="flex flex-col gap-[2px]" style={{ alignItems: msg.outgoing ? 'flex-end' : 'flex-start' }}>
          <Img src={c.src} className="h-[280px] w-[210px]" style={{ borderRadius: 18 }} />
          {c.caption && textBubble(c.caption)}
        </div>
      )
    case 'deleted':
      return (
        <div
          className="px-3 py-[8px] text-[14px] italic"
          style={{ ...bubbleRadius(msg.outgoing, first, last), border: `1px solid ${p.border}`, color: p.sub }}
        >
          {msg.outgoing ? 'Anda membatalkan kirim pesan' : 'Pesan ini telah dihapus'}
        </div>
      )
    case 'voice':
      return (
        <div className="flex w-[210px] items-center gap-2.5 px-3 py-[9px]" style={base}>
          <Play size={18} fill="currentColor" />
          <div className="flex-1">
            <Waveform
              seed={msg.from + c.duration}
              bars={24}
              height={20}
              color={msg.outgoing ? 'rgba(255,255,255,0.85)' : dark ? '#f5f5f5' : '#262626'}
            />
          </div>
          <span className="text-[13px]">{c.duration}</span>
        </div>
      )
    case 'reply':
      return (
        <div className="flex flex-col" style={{ alignItems: msg.outgoing ? 'flex-end' : 'flex-start' }}>
          <ReplyLabel msg={msg} replyTo={c.replyTo} />
          <div
            className="-mb-2 max-w-full rounded-[18px] px-3 pb-4 pt-[8px] text-[14px] leading-[18px]"
            style={{ background: dark ? '#1a1a1a' : '#f5f5f5', color: p.sub, border: `1px solid ${p.border}` }}
          >
            <div className="line-clamp-2">{c.quote}</div>
          </div>
          <div className="relative">{textBubble(c.text)}</div>
        </div>
      )
    case 'story-reply':
      return (
        <div className="flex flex-col" style={{ alignItems: msg.outgoing ? 'flex-end' : 'flex-start' }}>
          <div className="mb-1 px-1 text-[12px]" style={{ color: p.sub }}>
            {msg.outgoing ? 'Anda membalas story-nya' : 'Membalas story Anda'}
          </div>
          <div className={cx('mb-1 flex gap-2', msg.outgoing && 'flex-row-reverse')}>
            <div className="w-[3px] rounded-full" style={{ background: p.border }} />
            <Img src={c.src} className="h-[200px] w-[115px]" style={{ borderRadius: 14 }} showLabel={false} />
          </div>
          {c.text && textBubble(c.text)}
        </div>
      )
  }
}

function ReplyLabel({ msg, replyTo }: { msg: MessageItem; replyTo: string }) {
  const dark = useIsDark()
  const p = igPalette(dark)
  const target = useCharacter(replyTo)
  const self = /^(aku|anda|saya|kamu)$/i.test(replyTo)
  const who = msg.outgoing ? 'Anda' : msg.from
  return (
    <div className="mb-1 px-1 text-[12px]" style={{ color: p.sub }}>
      {who} membalas {self ? (msg.outgoing ? 'diri sendiri' : 'Anda') : target.name}
    </div>
  )
}

function Reactions({ msg }: { msg: MessageItem }) {
  const dark = useIsDark()
  const p = igPalette(dark)
  if (!msg.reactions.length) return null
  const emojis = [...new Set(msg.reactions.map((r) => r.emoji))]
  return (
    <div
      className={cx('relative z-10 -mt-[6px] flex w-fit items-center rounded-full px-[6px] py-[1px] text-[13px]', msg.outgoing ? 'ml-auto mr-2' : 'ml-2')}
      style={{ background: dark ? '#262626' : '#efefef', boxShadow: `0 0 0 2.5px ${p.bg}` }}
    >
      {emojis.join('')}
      {msg.reactions.length > 1 && <span className="ml-0.5 text-[11px]" style={{ color: p.sub }}>{msg.reactions.length}</span>}
    </div>
  )
}

function DmRow({ items, i, pageStart }: { items: Item[]; i: number; pageStart: boolean }) {
  const dark = useIsDark()
  const p = igPalette(dark)
  const it = items[i]

  if (it.type === 'system') {
    return (
      <div className="py-3 text-center text-[12px] font-medium" style={{ color: p.sub }}>
        {it.text}
      </div>
    )
  }
  if (it.type === 'seen') {
    return (
      <div className="px-4 pb-1 pt-[3px] text-right text-[12px]" style={{ color: p.sub }}>
        Dilihat
      </div>
    )
  }
  if (it.type === 'typing') {
    return (
      <div className="flex items-end gap-2 px-3 pt-2">
        <Avatar name={it.from} size={28} />
        <div className="flex h-[38px] items-center gap-[5px] rounded-[22px] px-4" style={{ background: p.inBubble }}>
          {[0.9, 0.6, 0.35].map((o, k) => (
            <span key={k} className="h-[7px] w-[7px] rounded-full" style={{ background: p.sub, opacity: o }} />
          ))}
        </div>
      </div>
    )
  }

  const first = pageStart || !sameSender(items[i - 1], it)
  const last = !sameSender(it, items[i + 1])
  const showAvatar = !it.outgoing && last
  return (
    <div className={cx('flex items-end gap-2 px-3', it.outgoing ? 'justify-end' : 'justify-start')} style={{ paddingTop: first ? 8 : 2 }}>
      {!it.outgoing && <div className="w-7 shrink-0">{showAvatar && <Avatar name={it.from} size={28} />}</div>}
      <div className={cx('flex max-w-[72%] flex-col', it.outgoing ? 'items-end' : 'items-start')}>
        <Bubble msg={it} first={first} last={last} />
        <Reactions msg={it} />
      </div>
    </div>
  )
}

function DmHeader({ s }: { s: DmScreenData }) {
  const dark = useIsDark()
  const p = igPalette(dark)
  const ch = useCharacter(s.name)
  return (
    <div
      className="flex shrink-0 items-center gap-3 px-3"
      style={{ height: HEADER_H, color: p.text, borderBottom: `1px solid ${p.border}` }}
    >
      <ArrowLeft size={26} strokeWidth={1.8} />
      <Avatar name={s.name} size={34} />
      <div className="min-w-0 flex-1 leading-tight">
        <div className="truncate text-[16px] font-semibold">{ch.name}</div>
        <div className="truncate text-[12px]" style={{ color: p.sub }}>
          {s.status ?? ch.username}
        </div>
      </div>
      <Phone size={23} strokeWidth={1.8} />
      <Video size={27} strokeWidth={1.8} className="ml-3" />
    </div>
  )
}

function Composer() {
  const dark = useIsDark()
  const p = igPalette(dark)
  return (
    <div className="flex shrink-0 items-center px-3" style={{ height: COMPOSER_H }}>
      <div
        className="flex h-[46px] flex-1 items-center gap-2 rounded-full pl-[5px] pr-4"
        style={{ background: dark ? '#262626' : '#efefef', color: p.text }}
      >
        <div className="flex h-9 w-9 items-center justify-center rounded-full" style={{ background: p.accent }}>
          <Camera size={20} color="#fff" />
        </div>
        <span className="ml-1 flex-1 text-[15px]" style={{ color: p.sub }}>
          Kirim pesan...
        </span>
        <Mic size={22} strokeWidth={1.8} />
        <ImageIcon size={22} strokeWidth={1.8} className="ml-2" />
        <Smile size={22} strokeWidth={1.8} className="ml-2" />
      </div>
    </div>
  )
}

export function IgDmScreen({ data }: { data: DmScreenData }) {
  const dark = useIsDark()
  const p = igPalette(dark)
  const items: Item[] = data.typing ? [...data.items, { type: 'typing', line: 0, from: data.name }] : data.items

  const renderItem = (_it: Item, i: number, pageStart: boolean): ReactNode => (
    <DmRow items={items} i={i} pageStart={pageStart} />
  )

  return (
    <Paginated
      items={items}
      available={AVAILABLE}
      renderItem={renderItem}
      renderPage={(content, page, total, [s, e]) => {
        const last = items
          .slice(s, e)
          .filter((x): x is MessageItem => x.type === 'message')
          .pop()
        return (
          <ScreenPage page={page} total={total} style={{ background: p.bg, color: p.text }}>
            <StatusBar time={last?.time ?? data.clock} tone={dark ? 'light' : 'dark'} />
            <DmHeader s={data} />
            <div className="min-h-0 flex-1 overflow-hidden pt-2">{content}</div>
            <Composer />
            <HomeIndicator tone={dark ? 'light' : 'dark'} />
          </ScreenPage>
        )
      }}
    />
  )
}
