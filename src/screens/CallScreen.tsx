import type { ReactNode } from 'react'
import {
  AlarmClock,
  ArrowDownLeft,
  ArrowUpRight,
  Clock,
  Ellipsis,
  Grid3x3,
  Info,
  MessageCircle,
  MicOff,
  Phone,
  PhoneMissed,
  PhoneOff,
  Star,
  SwitchCamera,
  UserPlus,
  UserRound,
  Video,
  VideoOff,
  Volume2,
} from 'lucide-react'
import type { CallLogEntry, CallLogScreenData, CallScreenData } from '../parser'
import { Avatar, HomeIndicator, StatusBar, shade } from './common'
import { useCharacter, useImage, useIsDark } from './context'
import { ScreenPage } from './ScreenPage'
import { cx, initials } from '../lib/util'

const RED = '#ff3b30'
const GREEN = '#34c759'

function CallBackground({ name, sharp }: { name: string; sharp?: boolean }) {
  const dark = useIsDark()
  const ch = useCharacter(name)
  const img = useImage(ch.avatar)
  const gradient = dark
    ? `linear-gradient(170deg, ${shade(ch.color, -45)} 0%, #121216 60%, #050507 100%)`
    : `linear-gradient(170deg, ${shade(ch.color, 10)} 0%, ${shade(ch.color, -30)} 70%, ${shade(ch.color, -50)} 100%)`
  return (
    <div className="absolute inset-0 overflow-hidden" style={{ background: gradient }}>
      {img.src && (
        <img
          src={img.src}
          alt=""
          className="absolute inset-0 h-full w-full max-w-none object-cover"
          style={{ filter: sharp ? undefined : 'blur(40px) saturate(1.3)', transform: sharp ? undefined : 'scale(1.2)' }}
        />
      )}
      {!sharp && <div className="absolute inset-0" style={{ background: dark ? 'rgba(0,0,0,0.5)' : 'rgba(0,0,0,0.28)' }} />}
    </div>
  )
}

function CircleButton({
  icon,
  label,
  bg = 'rgba(255,255,255,0.18)',
  size = 72,
}: {
  icon: ReactNode
  label?: string
  bg?: string
  size?: number
}) {
  return (
    <div className="flex flex-col items-center gap-2">
      <div className="flex items-center justify-center rounded-full" style={{ width: size, height: size, background: bg }}>
        {icon}
      </div>
      {label && <span className="text-[13px] font-medium opacity-90">{label}</span>}
    </div>
  )
}

function CallerInfo({ s, subtitle }: { s: CallScreenData; subtitle: ReactNode }) {
  const ch = useCharacter(s.name)
  return (
    <div className="relative flex flex-col items-center px-6 pt-14 text-center">
      <div className="text-[15px] font-medium opacity-75">{subtitle}</div>
      <div className="mt-1 text-[34px] font-semibold leading-tight tracking-tight">{ch.name}</div>
      <div className="mt-8">
        <Avatar name={s.name} size={116} ring="rgba(255,255,255,0.25)" />
      </div>
    </div>
  )
}

const ICON = { size: 30, strokeWidth: 1.8, color: '#fff' }

function ControlGrid() {
  return (
    <div className="grid grid-cols-3 gap-x-8 gap-y-6">
      <CircleButton icon={<Volume2 {...ICON} />} label="speaker" />
      <CircleButton icon={<Video {...ICON} />} label="video" />
      <CircleButton icon={<MicOff {...ICON} />} label="bisukan" />
      <CircleButton icon={<UserPlus {...ICON} />} label="tambah" />
      <CircleButton icon={<Grid3x3 {...ICON} />} label="keypad" />
      <CircleButton icon={<Ellipsis {...ICON} />} label="lainnya" />
    </div>
  )
}

function EndButton() {
  return <CircleButton icon={<PhoneOff size={32} color="#fff" fill="#fff" strokeWidth={1.5} />} bg={RED} label="akhiri" />
}

function VoiceCall({ s }: { s: CallScreenData }) {
  let subtitle: ReactNode
  let bottom: ReactNode
  switch (s.mode) {
    case 'masuk':
      subtitle = 'Panggilan suara masuk'
      bottom = (
        <>
          <div className="mb-10 flex justify-between px-14">
            <CircleButton icon={<AlarmClock size={24} color="#fff" />} label="Ingatkan" size={56} />
            <CircleButton icon={<MessageCircle size={24} color="#fff" />} label="Pesan" size={56} />
          </div>
          <div className="flex justify-between px-12">
            <CircleButton
              icon={<Phone size={32} color="#fff" fill="#fff" strokeWidth={1.5} style={{ transform: 'rotate(135deg)' }} />}
              bg={RED}
              label="Tolak"
              size={76}
            />
            <CircleButton icon={<Phone size={32} color="#fff" fill="#fff" strokeWidth={1.5} />} bg={GREEN} label="Terima" size={76} />
          </div>
        </>
      )
      break
    case 'tak-terjawab':
      subtitle = (
        <span className="inline-flex items-center gap-1.5 text-[#ff8a80]">
          <PhoneMissed size={16} /> Panggilan tak terjawab
        </span>
      )
      bottom = (
        <div className="flex justify-center gap-16">
          <CircleButton icon={<MessageCircle size={28} color="#fff" />} label="Pesan" />
          <CircleButton icon={<Phone size={30} color="#fff" fill="#fff" strokeWidth={1.5} />} bg={GREEN} label="Telepon balik" />
        </div>
      )
      break
    default:
      subtitle = s.mode === 'keluar' ? 'Memanggil…' : <span style={{ fontFeatureSettings: '"tnum"' }}>{s.duration}</span>
      bottom = (
        <div className="flex flex-col items-center gap-10">
          <ControlGrid />
          <EndButton />
        </div>
      )
  }
  return (
    <ScreenPage className="text-white">
      <CallBackground name={s.name} />
      <StatusBar time={s.clock} tone="light" />
      <CallerInfo s={s} subtitle={subtitle} />
      <div className="absolute inset-x-0 bottom-[60px]">{bottom}</div>
      <div className="absolute inset-x-0 bottom-0">
        <HomeIndicator tone="light" />
      </div>
    </ScreenPage>
  )
}

function SelfPreview() {
  const ch = useCharacter('Aku')
  const img = useImage(ch.avatar)
  return (
    <div
      className="absolute right-4 top-[104px] z-10 overflow-hidden rounded-[18px]"
      style={{ width: 108, height: 160, boxShadow: '0 6px 24px rgba(0,0,0,0.35)', background: `linear-gradient(160deg, ${ch.color}, ${shade(ch.color, -50)})` }}
    >
      {img.src ? (
        <img src={img.src} alt="" className="h-full w-full object-cover" />
      ) : (
        <div className="flex h-full items-center justify-center text-[30px] font-semibold text-white/90">{initials(ch.name)}</div>
      )}
    </div>
  )
}

function VideoCall({ s }: { s: CallScreenData }) {
  const ch = useCharacter(s.name)
  const img = useImage(ch.avatar)
  return (
    <ScreenPage className="text-white">
      <CallBackground name={s.name} sharp />
      {!img.src && (
        <div className="absolute inset-0 flex items-center justify-center">
          <Avatar name={s.name} size={180} />
        </div>
      )}
      <div className="absolute inset-x-0 top-0 h-[200px]" style={{ background: 'linear-gradient(180deg, rgba(0,0,0,0.55), transparent)' }} />
      <div className="absolute inset-x-0 bottom-0 h-[220px]" style={{ background: 'linear-gradient(0deg, rgba(0,0,0,0.55), transparent)' }} />
      <StatusBar time={s.clock} tone="light" />
      <div className="relative px-5 pt-3 [text-shadow:0_1px_6px_rgba(0,0,0,0.4)]">
        <div className="text-[26px] font-semibold leading-tight">{ch.name}</div>
        <div className="mt-0.5 flex items-center gap-1.5 text-[15px] opacity-90" style={{ fontFeatureSettings: '"tnum"' }}>
          <Video size={15} /> {s.duration}
        </div>
      </div>
      <SelfPreview />
      <div className="absolute inset-x-4 bottom-[40px] flex items-center justify-between rounded-[30px] px-4 py-3" style={{ background: 'rgba(30,30,30,0.55)' }}>
        <CircleButton icon={<SwitchCamera size={24} color="#fff" />} size={54} />
        <CircleButton icon={<VideoOff size={24} color="#fff" />} size={54} />
        <CircleButton icon={<MicOff size={24} color="#fff" />} size={54} />
        <CircleButton icon={<Volume2 size={24} color="#fff" />} size={54} />
        <CircleButton icon={<PhoneOff size={24} color="#fff" fill="#fff" />} size={54} bg={RED} />
      </div>
      <div className="absolute inset-x-0 bottom-0">
        <HomeIndicator tone="light" />
      </div>
    </ScreenPage>
  )
}

export function CallScreen({ data }: { data: CallScreenData }) {
  return data.mode === 'videocall' ? <VideoCall s={data} /> : <VoiceCall s={data} />
}

// ---------------------------------------------------------------------------
// Riwayat panggilan
// ---------------------------------------------------------------------------

const logPalette = (dark: boolean) => ({
  bg: dark ? '#000000' : '#ffffff',
  text: dark ? '#ffffff' : '#000000',
  sub: '#8e8e93',
  sep: dark ? '#2c2c2e' : '#e5e5ea',
  seg: dark ? '#1c1c1e' : '#eeeef0',
  segOn: dark ? '#636366' : '#ffffff',
  accent: '#0a84ff',
})

const TYPE_LABEL: Record<CallLogEntry['type'], string> = {
  masuk: 'Masuk',
  keluar: 'Keluar',
  'tak-terjawab': 'Tak terjawab',
}

function LogRow({ e }: { e: CallLogEntry }) {
  const dark = useIsDark()
  const p = logPalette(dark)
  const ch = useCharacter(e.name)
  const missed = e.type === 'tak-terjawab'
  const Arrow = e.type === 'keluar' ? ArrowUpRight : ArrowDownLeft
  return (
    <div className="flex items-center gap-3 pl-4">
      <Avatar name={e.name} size={42} />
      <div className="flex min-w-0 flex-1 items-center gap-2 py-[11px] pr-4" style={{ borderBottom: `1px solid ${p.sep}` }}>
        <div className="min-w-0 flex-1">
          <div className="truncate text-[17px] font-semibold leading-[22px]" style={{ color: missed ? RED : p.text }}>
            {ch.name}
            {e.count && e.count > 1 && <span className="font-normal"> ({e.count})</span>}
          </div>
          <div className="mt-0.5 flex items-center gap-1 text-[14px]" style={{ color: p.sub }}>
            <Arrow size={16} strokeWidth={2.4} color={missed ? RED : GREEN} />
            {e.video ? <Video size={14} /> : <Phone size={13} />}
            <span>{TYPE_LABEL[e.type]}</span>
          </div>
        </div>
        <span className="shrink-0 text-[15px]" style={{ color: p.sub }}>
          {e.time}
        </span>
        <Info size={22} color={p.accent} className="shrink-0" />
      </div>
    </div>
  )
}

export function CallLogScreen({ data }: { data: CallLogScreenData }) {
  const dark = useIsDark()
  const p = logPalette(dark)
  const tabs: [ReactNode, string, boolean][] = [
    [<Star size={24} />, 'Favorit', false],
    [<Clock size={24} />, 'Terbaru', true],
    [<UserRound size={24} />, 'Kontak', false],
    [<Grid3x3 size={24} />, 'Keypad', false],
  ]
  return (
    <ScreenPage style={{ background: p.bg, color: p.text }}>
      <StatusBar time={data.clock} tone={dark ? 'light' : 'dark'} />
      <div className="grid grid-cols-[1fr_auto_1fr] items-center px-4 pt-1 text-[17px]" style={{ color: p.accent }}>
        <span>Edit</span>
        <div className="flex rounded-[9px] p-[2px] text-[13px] font-semibold" style={{ background: p.seg, color: p.text }}>
          <span className="rounded-[7px] px-4 py-[5px]" style={{ background: p.segOn, boxShadow: dark ? undefined : '0 1px 3px rgba(0,0,0,0.12)' }}>
            Semua
          </span>
          <span className="px-4 py-[5px]">Tak terjawab</span>
        </div>
        <span />
      </div>
      <div className="px-4 pb-2 pt-3 text-[34px] font-bold tracking-tight">Terbaru</div>
      <div className="min-h-0 flex-1 overflow-hidden">
        {data.entries.map((e, i) => (
          <LogRow key={i} e={e} />
        ))}
      </div>
      <div className="flex shrink-0 justify-around pt-2" style={{ borderTop: `1px solid ${p.sep}`, background: dark ? '#0c0c0c' : '#f9f9f9' }}>
        {tabs.map(([icon, label, active]) => (
          <div key={label} className={cx('flex flex-col items-center gap-0.5 text-[10px] font-medium')} style={{ color: active ? p.accent : p.sub }}>
            {icon}
            {label}
          </div>
        ))}
      </div>
      <HomeIndicator tone={dark ? 'light' : 'dark'} className={dark ? 'bg-[#0c0c0c]' : 'bg-[#f9f9f9]'} />
    </ScreenPage>
  )
}
