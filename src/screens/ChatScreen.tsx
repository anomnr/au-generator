import { createContext, useContext, type CSSProperties, type ReactNode } from 'react'
import {
  ArrowLeft,
  Ban,
  Camera,
  CheckCheck,
  ChevronLeft,
  EllipsisVertical,
  Mic,
  Paperclip,
  Phone,
  Play,
  Plus,
  Smile,
  Sticker,
  Users,
  Video,
} from 'lucide-react'
import type { ChatItem, ChatScreenData, MessageItem } from '../parser'
import { Avatar, CameraHint, HomeIndicator, Img, SCREEN_H, STATUS_H, HOME_H, StatusBar, usePhotoTrigger, Waveform } from './common'
import { useCharacter, useImage, useIsDark, useScreenSlot } from './context'
import { Paginated } from './Paginated'
import { ScreenPage } from './ScreenPage'
import { cx } from '../lib/util'

const HEADER_H = 60
const INPUT_H = 62
const LIST_PAD = 8
const AVAILABLE = SCREEN_H - STATUS_H - HEADER_H - INPUT_H - HOME_H - LIST_PAD * 2

const SELF_NAMES = new Set(['aku', 'anda', 'saya', 'me', 'kamu'])

/** true = gaya iOS, false = gaya Android (bawaan) */
const IosContext = createContext(false)
const useIos = () => useContext(IosContext)

const androidPalette = (dark: boolean) => ({
  header: dark ? '#1f2c34' : '#008069',
  bg: dark ? '#0b141a' : '#efeae2',
  inBubble: dark ? '#202c33' : '#ffffff',
  outBubble: dark ? '#005c4b' : '#d9fdd3',
  text: dark ? '#e9edef' : '#111b21',
  meta: dark ? 'rgba(233,237,239,0.6)' : '#667781',
  system: dark ? '#182229' : '#ffffffee',
  systemText: dark ? '#8696a0' : '#54656f',
  input: dark ? '#1f2c34' : '#ffffff',
  accent: '#00a884',
  tick: '#53bdeb',
  headerFg: dark ? '#e9edef' : '#ffffff',
})

const iosPalette = (dark: boolean): ReturnType<typeof androidPalette> => ({
  header: dark ? '#1c1c1e' : '#f6f6f6',
  bg: dark ? '#0b0b0b' : '#efeae2',
  inBubble: dark ? '#262628' : '#ffffff',
  outBubble: dark ? '#005c4b' : '#d9fdd3',
  text: dark ? '#ffffff' : '#000000',
  meta: dark ? 'rgba(255,255,255,0.55)' : '#7c8287',
  system: dark ? '#262628' : '#ffffffee',
  systemText: dark ? '#a1a1a6' : '#54656f',
  input: dark ? '#1c1c1e' : '#f6f6f6',
  accent: '#25d366',
  tick: '#53bdeb',
  headerFg: dark ? '#ffffff' : '#000000',
})

const palette = (dark: boolean, ios = false) => (ios ? iosPalette(dark) : androidPalette(dark))

/** Palet sesuai gaya layar yang sedang dirender */
function usePalette() {
  const dark = useIsDark()
  const ios = useIos()
  return { dark, ios, p: palette(dark, ios) }
}

/** Pola latar halus (generik) */
const doodle = (dark: boolean) => {
  const c = dark ? '%23ffffff' : '%23000000'
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='120' height='120' viewBox='0 0 120 120'><g fill='none' stroke='${c}' stroke-opacity='0.045' stroke-width='2'><circle cx='20' cy='22' r='8'/><path d='M70 15l8 8-8 8-8-8z'/><path d='M100 60c6 0 10 4 10 10s-4 10-10 10'/><rect x='18' y='70' width='16' height='12' rx='3'/><path d='M60 95l6-10 6 10z'/><circle cx='95' cy='105' r='4'/></g></svg>`
  return `url("data:image/svg+xml,${svg.replace(/</g, '%3C').replace(/>/g, '%3E').replace(/"/g, "'")}")`
}

function Tail({ side, color }: { side: 'left' | 'right'; color: string }) {
  return (
    <svg
      width="8"
      height="13"
      viewBox="0 0 8 13"
      className="absolute top-0"
      style={side === 'left' ? { left: -8 } : { right: -8, transform: 'scaleX(-1)' }}
      aria-hidden
    >
      <path d="M5.19 1H0v11.19l6.47-8.62C7.53 2.16 6.96 1 5.19 1z" fill={color} />
    </svg>
  )
}

/** Ekor gelembung gaya iOS: melengkung di pojok bawah pesan terakhir */
function IosTail({ side, color }: { side: 'left' | 'right'; color: string }) {
  return (
    <svg
      width="14"
      height="18"
      viewBox="0 0 14 18"
      className="absolute bottom-0"
      style={side === 'left' ? { left: -8 } : { right: -8, transform: 'scaleX(-1)' }}
      aria-hidden
    >
      <path d="M14 0V18H0C5 17.5 9 14.5 9.5 7V0z" fill={color} />
    </svg>
  )
}

interface MsgProps {
  msg: MessageItem
  group: boolean
  first: boolean
  /** pesan terakhir dari pengirim yang sama berturut-turut (dipakai gaya iOS) */
  last: boolean
}

function TimeStamp({ msg, overlay }: { msg: MessageItem; overlay?: boolean }) {
  const { p } = usePalette()
  return (
    <span
      className={cx(
        'absolute bottom-[5px] right-[8px] flex items-center gap-[3px] text-[11px] leading-none',
        overlay && 'rounded-full px-1.5 py-[3px]',
      )}
      style={{
        color: overlay ? '#fff' : p.meta,
        background: overlay ? 'rgba(0,0,0,0.25)' : undefined,
      }}
    >
      {msg.time}
      {msg.outgoing && <CheckCheck size={16} strokeWidth={2.2} color={overlay ? '#fff' : p.tick} />}
    </span>
  )
}

/** Spacer agar teks tidak menimpa jam di pojok kanan bawah */
const MetaSpacer = ({ outgoing }: { outgoing: boolean }) => (
  <span className="inline-block" style={{ width: outgoing ? 64 : 44, height: 1 }} />
)

function ReplyQuote({ replyTo, quote }: { replyTo: string; quote: string }) {
  const dark = useIsDark()
  const ch = useCharacter(replyTo)
  const self = SELF_NAMES.has(replyTo.toLowerCase())
  const color = self ? '#06cf9c' : ch.color
  return (
    <div
      className="mb-1 flex overflow-hidden rounded-[6px]"
      style={{ background: dark ? 'rgba(255,255,255,0.06)' : 'rgba(11,20,26,0.05)' }}
    >
      <div className="w-1 shrink-0" style={{ background: color }} />
      <div className="min-w-0 px-2 py-1.5">
        <div className="text-[13px] font-semibold leading-tight" style={{ color }}>
          {self ? 'Anda' : ch.name}
        </div>
        <div className="line-clamp-2 text-[13px] leading-snug opacity-75">{quote}</div>
      </div>
    </div>
  )
}

function MessageBody({ msg }: { msg: MessageItem }) {
  const { p } = usePalette()
  const c = msg.content
  switch (c.type) {
    case 'text':
      return (
        <div className="whitespace-pre-wrap break-words px-[9px] pb-[7px] pt-[6px]">
          {c.text}
          <MetaSpacer outgoing={msg.outgoing} />
          <TimeStamp msg={msg} />
        </div>
      )
    case 'reply':
      return (
        <div className="px-[5px] pt-[5px]">
          <ReplyQuote replyTo={c.replyTo} quote={c.quote} />
          <div className="whitespace-pre-wrap break-words px-[4px] pb-[7px]">
            {c.text}
            <MetaSpacer outgoing={msg.outgoing} />
          </div>
          <TimeStamp msg={msg} />
        </div>
      )
    case 'deleted':
      return (
        <div className="flex items-center gap-1.5 px-[9px] pb-[7px] pt-[6px] italic" style={{ color: p.meta }}>
          <Ban size={15} />
          <span>{msg.outgoing ? 'Anda menghapus pesan ini' : 'Pesan ini telah dihapus'}</span>
          <MetaSpacer outgoing={msg.outgoing} />
          <TimeStamp msg={msg} />
        </div>
      )
    case 'image':
      return (
        <div className="p-[3px]">
          <Img src={c.src} className="h-[250px] w-[250px]" rounded="rounded-[6px]" />
          {c.caption ? (
            <div className="whitespace-pre-wrap break-words px-[6px] pb-[5px] pt-[4px]">
              {c.caption}
              <MetaSpacer outgoing={msg.outgoing} />
              <TimeStamp msg={msg} />
            </div>
          ) : (
            <TimeStamp msg={msg} overlay />
          )}
        </div>
      )
    case 'voice':
      return <VoiceNote msg={msg} duration={c.duration} />
    case 'story-reply':
      return (
        <div className="p-[3px]">
          <Img src={c.src} className="h-[160px] w-[110px]" rounded="rounded-[6px]" />
          <div className="whitespace-pre-wrap break-words px-[6px] pb-[7px] pt-[4px]">
            {c.text}
            <MetaSpacer outgoing={msg.outgoing} />
            <TimeStamp msg={msg} />
          </div>
        </div>
      )
  }
}

function VoiceNote({ msg, duration }: { msg: MessageItem; duration: string }) {
  const { dark, p } = usePalette()
  const wave = dark ? 'rgba(233,237,239,0.35)' : 'rgba(17,27,33,0.25)'
  return (
    <div className="flex w-[280px] items-center gap-2 px-[8px] pb-[20px] pt-[8px]">
      <div className="relative">
        <Avatar name={msg.from} size={44} />
        <Mic
          size={18}
          className="absolute -bottom-0.5 -right-1"
          color={msg.outgoing ? p.tick : p.accent}
          fill={msg.outgoing ? p.tick : p.accent}
          strokeWidth={1.5}
        />
      </div>
      <Play size={26} fill={p.meta} color={p.meta} className="shrink-0" />
      <div className="relative flex flex-1 items-center">
        <Waveform seed={msg.from + duration} bars={28} color={wave} played={0} />
        <div className="absolute left-0 top-1/2 h-[13px] w-[13px] -translate-y-1/2 rounded-full" style={{ background: p.tick }} />
      </div>
      <span className="absolute bottom-[5px] left-[64px] text-[11px]" style={{ color: p.meta }}>
        {duration}
      </span>
      <TimeStamp msg={msg} />
    </div>
  )
}

function Reactions({ msg }: { msg: MessageItem }) {
  const { dark, p } = usePalette()
  if (!msg.reactions.length) return null
  const emojis = [...new Set(msg.reactions.map((r) => r.emoji))]
  return (
    <div
      className={cx('absolute -bottom-[16px] flex items-center gap-0.5 rounded-full px-1.5 py-[1px] text-[14px]', msg.outgoing ? 'right-3' : 'left-3')}
      style={{
        background: p.inBubble,
        boxShadow: dark ? `0 0 0 2px ${p.bg}` : `0 1px 2px rgba(0,0,0,0.15), 0 0 0 2px ${p.bg}`,
      }}
    >
      {emojis.join('')}
      {msg.reactions.length > 1 && <span className="ml-0.5 text-[11px] opacity-70">{msg.reactions.length}</span>}
    </div>
  )
}

function ChatMessage({ msg, group, first, last }: MsgProps) {
  const { ios, p } = usePalette()
  const ch = useCharacter(msg.from)
  const bubble = msg.outgoing ? p.outBubble : p.inBubble
  const showAvatarCol = group && !msg.outgoing
  if (ios) return <IosChatMessage msg={msg} group={group} first={first} last={last} />

  return (
    <div
      className={cx('flex px-[14px]', msg.outgoing ? 'justify-end' : 'justify-start')}
      style={{ paddingTop: first ? 8 : 2, paddingBottom: msg.reactions.length ? 16 : 0 }}
    >
      {showAvatarCol && (
        <div className="mr-[6px] w-[28px] shrink-0">{first && <Avatar name={msg.from} size={28} />}</div>
      )}
      <div
        className={cx('relative max-w-[78%] text-[16px] leading-[21px] shadow-[0_1px_0.5px_rgba(11,20,26,0.13)]')}
        style={{
          background: bubble,
          color: p.text,
          borderRadius: 8,
          borderTopLeftRadius: first && !msg.outgoing ? 0 : 8,
          borderTopRightRadius: first && msg.outgoing ? 0 : 8,
          marginLeft: !showAvatarCol && !msg.outgoing ? 8 : 0,
          marginRight: msg.outgoing ? 8 : 0,
        }}
      >
        {first && <Tail side={msg.outgoing ? 'right' : 'left'} color={bubble} />}
        {group && first && !msg.outgoing && (
          <div className="-mb-[5px] px-[9px] pt-[5px] text-[13px] font-semibold leading-[17px]" style={{ color: ch.color }}>
            {ch.name}
          </div>
        )}
        <MessageBody msg={msg} />
        <Reactions msg={msg} />
      </div>
    </div>
  )
}

function IosChatMessage({ msg, group, first, last }: MsgProps) {
  const { p } = usePalette()
  const ch = useCharacter(msg.from)
  const bubble = msg.outgoing ? p.outBubble : p.inBubble
  const showAvatarCol = group && !msg.outgoing
  const side = msg.outgoing ? 'right' : 'left'
  return (
    <div
      className={cx('flex items-end px-[12px]', msg.outgoing ? 'justify-end' : 'justify-start')}
      style={{ paddingTop: first ? 8 : 2, paddingBottom: msg.reactions.length ? 16 : 0 }}
    >
      {showAvatarCol && <div className="mr-[8px] w-[28px] shrink-0">{last && <Avatar name={msg.from} size={28} />}</div>}
      <div
        className="relative max-w-[78%] text-[16px] leading-[21px] shadow-[0_1px_0.5px_rgba(11,20,26,0.13)]"
        style={{
          background: bubble,
          color: p.text,
          borderRadius: 14,
          borderBottomLeftRadius: last && !msg.outgoing ? 4 : 14,
          borderBottomRightRadius: last && msg.outgoing ? 4 : 14,
          marginLeft: !showAvatarCol && !msg.outgoing ? 6 : 0,
          marginRight: msg.outgoing ? 6 : 0,
        }}
      >
        {last && <IosTail side={side} color={bubble} />}
        {group && first && !msg.outgoing && (
          <div className="-mb-[5px] px-[9px] pt-[5px] text-[13px] font-semibold leading-[17px]" style={{ color: ch.color }}>
            {ch.name}
          </div>
        )}
        <MessageBody msg={msg} />
        <Reactions msg={msg} />
      </div>
    </div>
  )
}

function SystemPill({ text }: { text: string }) {
  const { p } = usePalette()
  return (
    <div className="flex justify-center px-10 py-[8px]">
      <div
        className="rounded-[8px] px-3 py-[5px] text-center text-[13px] leading-[17px] shadow-[0_1px_0.5px_rgba(11,20,26,0.13)]"
        style={{ background: p.system, color: p.systemText }}
      >
        {text}
      </div>
    </div>
  )
}

const sameSender = (a: ChatItem | undefined, b: MessageItem) =>
  !!a && a.type === 'message' && a.from.toLowerCase() === b.from.toLowerCase() && a.outgoing === b.outgoing

const isGroupStart = (items: ChatItem[], i: number) => {
  const cur = items[i]
  if (cur.type !== 'message') return false
  return !sameSender(items[i - 1], cur)
}

const isGroupEnd = (items: ChatItem[], i: number) => {
  const cur = items[i]
  if (cur.type !== 'message') return false
  return !sameSender(items[i + 1], cur)
}

function subtitleFor(s: ChatScreenData): string {
  if (s.typing) return s.typing
  if (s.mode === 'grup') {
    const names = new Set<string>()
    for (const it of s.items) if (it.type === 'message' && !it.outgoing) names.add(it.from)
    return [...names, 'Anda'].join(', ')
  }
  if (!s.status) return ''
  if (s.status.type === 'online') return 'online'
  if (s.status.type === 'lastseen')
    return /^\d{2}:\d{2}$/.test(s.status.time)
      ? `terakhir dilihat hari ini pukul ${s.status.time.replace(':', '.')}`
      : `terakhir dilihat ${s.status.time}`
  return s.status.text
}

/** Foto grup (opsi `foto:`) atau ikon grup bawaan; bisa diklik di preview untuk menggantinya */
function GroupPhoto({ s, dark }: { s: ChatScreenData; dark: boolean }) {
  const img = useImage(s.photo)
  const slot = useScreenSlot()
  const trigger = usePhotoTrigger({ type: 'group', screenIndex: slot.index }, img.src ? 'Ganti foto grup' : 'Pasang foto grup')
  const style: CSSProperties = { width: 38, height: 38, cursor: trigger ? 'pointer' : undefined }
  if (img.src) return <img src={img.src} alt="" draggable={false} className="shrink-0 rounded-full object-cover" style={style} {...trigger} />
  return (
    <div
      className={cx('flex shrink-0 items-center justify-center rounded-full', trigger && 'group/photo relative outline-none')}
      style={{ ...style, background: dark ? '#6a7175' : '#dfe5e7' }}
      {...trigger}
    >
      <Users size={21} color={dark ? '#cfd4d6' : '#ffffff'} fill={dark ? '#cfd4d6' : '#ffffff'} />
      {trigger && <CameraHint size={38} />}
    </div>
  )
}

function ChatHeader({ s }: { s: ChatScreenData }) {
  const { dark, ios, p } = usePalette()
  const ch = useCharacter(s.title)
  const sub = subtitleFor(s)
  const fg = p.headerFg
  if (ios)
    return (
      <div
        className="flex shrink-0 items-center gap-1 pl-1 pr-4"
        style={{ height: HEADER_H, background: p.header, color: fg, borderBottom: `1px solid ${dark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.1)'}` }}
      >
        <ChevronLeft size={30} strokeWidth={2.2} className="-mr-1 shrink-0" />
        {s.mode === 'grup' || s.photo ? <GroupPhoto s={s} dark={dark} /> : <Avatar name={s.title} size={38} />}
        <div className="ml-2 min-w-0 flex-1">
          <div className="truncate text-[17px] font-semibold leading-[21px]">{s.mode === 'grup' ? s.title : ch.name}</div>
          {sub && (
            <div className="truncate text-[12px] leading-[16px]" style={{ color: p.meta }}>
              {sub}
            </div>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-6">
          <Video size={25} strokeWidth={1.8} />
          <Phone size={21} strokeWidth={1.8} />
        </div>
      </div>
    )
  return (
    <div className="flex shrink-0 items-center gap-1 pl-1.5 pr-3" style={{ height: HEADER_H, background: p.header, color: fg }}>
      <ArrowLeft size={24} className="shrink-0" />
      {s.mode === 'grup' || s.photo ? (
        <GroupPhoto s={s} dark={dark} />
      ) : (
        <Avatar name={s.title} size={38} />
      )}
      <div className="ml-2 min-w-0 flex-1">
        <div className="truncate text-[17px] font-semibold leading-[21px]">{s.mode === 'grup' ? s.title : ch.name}</div>
        {sub && <div className="truncate text-[13px] leading-[17px] opacity-80">{sub}</div>}
      </div>
      <div className="flex shrink-0 items-center gap-5">
        <Video size={23} />
        <Phone size={20} />
        <EllipsisVertical size={21} />
      </div>
    </div>
  )
}

function InputBar() {
  const { dark, ios, p } = usePalette()
  const iconC = dark ? '#8696a0' : '#54656f'
  if (ios)
    return (
      <div
        className="flex shrink-0 items-center gap-3 px-3"
        style={{ height: INPUT_H, background: p.input, borderTop: `1px solid ${dark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)'}`, color: p.headerFg }}
      >
        <Plus size={28} strokeWidth={1.8} className="shrink-0" />
        <div
          className="flex h-[36px] flex-1 items-center justify-end rounded-full px-3"
          style={{ background: dark ? '#2c2c2e' : '#ffffff', border: `1px solid ${dark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.12)'}` }}
        >
          <Sticker size={20} strokeWidth={1.8} />
        </div>
        <Camera size={25} strokeWidth={1.8} className="shrink-0" />
        <Mic size={24} strokeWidth={1.8} className="shrink-0" />
      </div>
    )
  return (
    <div className="flex shrink-0 items-center gap-[6px] px-[6px]" style={{ height: INPUT_H }}>
      <div className="flex h-[48px] flex-1 items-center gap-3 rounded-full px-3" style={{ background: p.input }}>
        <Smile size={24} color={iconC} />
        <span className="flex-1 text-[16px]" style={{ color: iconC }}>
          Ketik pesan
        </span>
        <Paperclip size={21} color={iconC} className="-rotate-45" />
        <Camera size={22} color={iconC} />
      </div>
      <div className="flex h-[48px] w-[48px] items-center justify-center rounded-full" style={{ background: p.accent }}>
        <Mic size={22} color={dark ? '#111b21' : '#ffffff'} />
      </div>
    </div>
  )
}

export function ChatScreen({ data }: { data: ChatScreenData }) {
  const ios = data.platform === 'ios'
  return (
    <IosContext.Provider value={ios}>
      <ChatScreenBody data={data} />
    </IosContext.Provider>
  )
}

function ChatScreenBody({ data }: { data: ChatScreenData }) {
  const { dark, ios, p } = usePalette()
  const group = data.mode === 'grup'
  const bgStyle: CSSProperties = { background: p.bg, backgroundImage: doodle(dark) }

  const renderItem = (it: ChatItem, i: number, pageStart: boolean): ReactNode => {
    if (it.type === 'system') return <SystemPill text={it.text} />
    return <ChatMessage msg={it} group={group} first={pageStart || isGroupStart(data.items, i)} last={isGroupEnd(data.items, i)} />
  }

  return (
    <Paginated
      items={data.items}
      available={AVAILABLE}
      renderItem={renderItem}
      listClassName="font-sans"
      renderPage={(content, page, total, [s, e]) => {
        const last = data.items.slice(s, e).filter((x): x is MessageItem => x.type === 'message').pop()
        return (
          <ScreenPage page={page} total={total} style={bgStyle}>
            <StatusBar
              time={last?.time ?? data.clock}
              tone={ios && !dark ? 'dark' : 'light'}
              variant={ios ? 'ios' : 'android'}
              style={{ background: p.header }}
            />
            <ChatHeader s={data} />
            <div className="min-h-0 flex-1 overflow-hidden" style={{ paddingTop: LIST_PAD, paddingBottom: LIST_PAD }}>
              {content}
            </div>
            <InputBar />
            <HomeIndicator
              tone={dark ? 'light' : 'dark'}
              variant={ios ? 'ios' : 'android'}
              style={ios ? { background: p.input } : undefined}
            />
          </ScreenPage>
        )
      }}
    />
  )
}
