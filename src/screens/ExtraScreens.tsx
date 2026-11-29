import { Fragment } from 'react'
import {
  ArrowLeft,
  ArrowUpLeft,
  Camera,
  Check,
  ChevronLeft,
  ChevronUp,
  Ellipsis,
  Globe,
  Heart,
  History,
  ListChecks,
  Mic,
  PenLine,
  Search,
  Send,
  Share,
  SquarePen,
  X,
} from 'lucide-react'
import type { NarrationScreenData, NotesScreenData, SearchItem, SearchScreenData, StoryScreenData } from '../parser'
import { Avatar, HOME_H, HomeIndicator, Img, SCREEN_H, STATUS_H, StatusBar } from './common'
import { Paginated } from './Paginated'
import { useCharacter, useIsDark } from './context'
import { ScreenPage } from './ScreenPage'
import { cx, longDateLabel } from '../lib/util'

// ---------------------------------------------------------------------------
// Story Instagram
// ---------------------------------------------------------------------------

export function StoryScreen({ data }: { data: StoryScreenData }) {
  const ch = useCharacter(data.name)
  const segments = 3
  return (
    <ScreenPage className="bg-black text-white">
      <StatusBar time={data.clock} tone="light" />
      <div className="relative mx-[2px] min-h-0 flex-1 overflow-hidden rounded-[10px]">
        <Img src={data.image} className="absolute inset-0 h-full w-full" />
        <div className="absolute inset-x-0 top-0 h-[130px]" style={{ background: 'linear-gradient(180deg, rgba(0,0,0,0.45), transparent)' }} />
        <div className="absolute inset-x-0 bottom-0 h-[160px]" style={{ background: 'linear-gradient(0deg, rgba(0,0,0,0.45), transparent)' }} />

        {/* progress bar */}
        <div className="absolute inset-x-2 top-2 flex gap-[3px]">
          {Array.from({ length: segments }, (_, i) => (
            <div key={i} className="h-[2.5px] flex-1 overflow-hidden rounded-full bg-white/35">
              <div className="h-full bg-white" style={{ width: i === 0 ? '100%' : i === 1 ? '45%' : '0%' }} />
            </div>
          ))}
        </div>

        <div className="absolute inset-x-3 top-[18px] flex items-center gap-2.5 [text-shadow:0_1px_3px_rgba(0,0,0,0.35)]">
          <Avatar name={data.name} size={34} />
          <div className="min-w-0 flex-1 leading-tight">
            <div className="flex items-center gap-1.5 text-[14px] font-semibold">
              <span className="truncate">{ch.username}</span>
              <span className="font-normal opacity-75">{data.time}</span>
            </div>
            {data.sponsored && <div className="text-[12px] opacity-90">Bersponsor</div>}
          </div>
          <Ellipsis size={22} />
          <X size={26} />
        </div>

        {data.text && (
          <div className="absolute inset-x-6 top-[56%] flex -translate-y-1/2 justify-center">
            <div className="whitespace-pre-wrap rounded-[10px] bg-black/50 px-3.5 py-2 text-center text-[20px] font-semibold leading-[1.3]">
              {data.text}
            </div>
          </div>
        )}

        {data.sponsored && (
          <div className="absolute inset-x-0 bottom-5 flex flex-col items-center gap-1">
            <ChevronUp size={22} />
            <div className="rounded-full bg-white px-5 py-2 text-[14px] font-semibold text-black">Pelajari selengkapnya</div>
          </div>
        )}
      </div>
      {!data.sponsored ? (
        <div className="flex h-[62px] shrink-0 items-center gap-4 px-3">
          <div className="flex h-[44px] flex-1 items-center rounded-full border border-white/50 px-4 text-[15px] text-white/85">
            Kirim pesan
          </div>
          <Heart size={26} strokeWidth={1.8} />
          <Send size={24} strokeWidth={1.8} />
        </div>
      ) : (
        <div className="h-[16px] shrink-0" />
      )}
      <HomeIndicator tone="light" />
    </ScreenPage>
  )
}

// ---------------------------------------------------------------------------
// Catatan
// ---------------------------------------------------------------------------

function NoteLine({ text, accent, sub }: { text: string; accent: string; sub: string }) {
  const check = /^[-*]\s*\[( |x|X)\]\s*(.*)$/.exec(text)
  if (check) {
    const done = check[1].toLowerCase() === 'x'
    return (
      <div className="flex items-start gap-3 py-[5px]">
        <div
          className="mt-[1px] flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full"
          style={done ? { background: accent } : { border: `1.5px solid ${sub}` }}
        >
          {done && <Check size={14} strokeWidth={3} color="#fff" />}
        </div>
        <span style={done ? { color: sub } : undefined}>{check[2]}</span>
      </div>
    )
  }
  const bullet = /^[-*•]\s+(.*)$/.exec(text)
  if (bullet)
    return (
      <div className="flex gap-2.5 py-[2px] pl-1">
        <span>•</span>
        <span>{bullet[1]}</span>
      </div>
    )
  const heading = /^#+\s+(.*)$/.exec(text)
  if (heading) return <div className="pb-1 pt-3 text-[21px] font-bold">{heading[1]}</div>
  return <div className="whitespace-pre-wrap py-[2px]">{text}</div>
}

export function NotesScreen({ data }: { data: NotesScreenData }) {
  const dark = useIsDark()
  const p = {
    bg: dark ? '#000000' : '#ffffff',
    text: dark ? '#ffffff' : '#1c1c1e',
    sub: '#8e8e93',
    accent: dark ? '#ffd60a' : '#e3a400',
    bar: dark ? '#0d0d0d' : '#f7f7f7',
  }
  // Perkiraan awal; ukuran asli diambil dari DOM (area di bawah judul halaman pertama)
  const available = SCREEN_H - STATUS_H - 48 - 50 - HOME_H - 80
  return (
    <Paginated
      items={data.lines}
      available={available}
      listClassName="px-5 text-[17px] leading-[24px]"
      renderItem={(l) => <NoteLine text={l} accent={p.accent} sub={p.sub} />}
      renderPage={(content, page, total) => (
        <ScreenPage page={page} total={total} style={{ background: p.bg, color: p.text }}>
          <StatusBar time={data.clock} tone={dark ? 'light' : 'dark'} />
          <div className="flex h-[48px] shrink-0 items-center justify-between px-2" style={{ color: p.accent }}>
            <div className="flex items-center text-[17px]">
              <ChevronLeft size={30} strokeWidth={2.2} />
              Catatan
            </div>
            <div className="flex items-center gap-5 pr-2">
              <Share size={22} />
              <div className="flex h-[26px] w-[26px] items-center justify-center rounded-full" style={{ border: `1.8px solid ${p.accent}` }}>
                <Ellipsis size={16} strokeWidth={2.6} />
              </div>
            </div>
          </div>
          <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
            {page === 0 && (
              <div className="shrink-0 px-5">
                <div className="pb-3 pt-1 text-center text-[13px]" style={{ color: p.sub }}>
                  {longDateLabel()} pukul {data.clock.replace(':', '.')}
                </div>
                <div className="mb-2 text-[28px] font-bold leading-tight">{data.title}</div>
              </div>
            )}
            <div className="min-h-0 flex-1 overflow-hidden" style={{ paddingTop: page === 0 ? 0 : 4 }}>
              {content}
            </div>
          </div>
          <div className="flex h-[50px] shrink-0 items-center justify-between px-6" style={{ color: p.accent, background: p.bar }}>
            <ListChecks size={23} />
            <Camera size={23} />
            <PenLine size={23} />
            <SquarePen size={23} />
          </div>
          <HomeIndicator tone={dark ? 'light' : 'dark'} className={dark ? 'bg-[#0d0d0d]' : 'bg-[#f7f7f7]'} />
        </ScreenPage>
      )}
    />
  )
}

// ---------------------------------------------------------------------------
// Narasi
// ---------------------------------------------------------------------------

/** Kelas ukuran teks narasi (ditulis lengkap supaya terbaca Tailwind) */
const NARRATION_SIZE: Record<number, string> = {
  14: 'text-[14px]',
  16: 'text-[16px]',
  18: 'text-[18px]',
  20: 'text-[20px]',
}
const NARRATION_PAD_Y = 64 // py-16
const NARRATION_TITLE_H = 48 // judul 16px + mb-8
const NARRATION_END_H = 60 // mt-10 + ✦ 20px

export function NarrationScreen({ data }: { data: NarrationScreenData }) {
  const dark = useIsDark()
  const chars = data.paragraphs.join(' ').length
  const size = chars > 1400 ? 14 : chars > 900 ? 16 : chars > 500 ? 18 : 20
  const ink = dark ? '#e9e5dc' : '#2c2721'
  // Ruang teks per halaman: anggap judul & ✦ selalu ada (aman untuk semua halaman)
  const available = SCREEN_H - NARRATION_PAD_Y * 2 - (data.title ? NARRATION_TITLE_H : 0) - NARRATION_END_H
  const bg = dark
    ? 'radial-gradient(120% 90% at 50% 0%, #1f1d1a 0%, #111110 70%)'
    : 'radial-gradient(120% 90% at 50% 0%, #fffdf7 0%, #f3ede1 75%)'
  return (
    <Paginated
      items={data.paragraphs}
      available={available}
      fixedArea
      listClassName={cx('px-10 font-serif leading-[1.7]', NARRATION_SIZE[size])}
      renderItem={(t, _i, pageStart) => (
        <p className="whitespace-pre-wrap" style={{ paddingTop: pageStart ? 0 : '0.9em' }}>
          {t}
        </p>
      )}
      renderPage={(content, page, total) => (
        <ScreenPage page={page} total={total} frameless className="justify-center" style={{ background: bg, color: ink }}>
          <div style={{ paddingTop: NARRATION_PAD_Y, paddingBottom: NARRATION_PAD_Y }}>
            {data.title && page === 0 && (
              <div className="mb-8 px-10 text-center text-[12px] font-semibold uppercase leading-[16px] tracking-[0.3em] opacity-60">
                {data.title}
              </div>
            )}
            {content}
            {page === total - 1 && (
              <div className="mt-10 text-center text-[14px] leading-[20px] tracking-[0.6em] opacity-40">✦ ✦ ✦</div>
            )}
          </div>
        </ScreenPage>
      )}
    />
  )
}

// ---------------------------------------------------------------------------
// Pencarian browser
// ---------------------------------------------------------------------------

function domainOf(url: string) {
  return url.replace(/^https?:\/\//, '').replace(/^www\./, '').split('/')[0] || url
}

export function SearchScreen({ data }: { data: SearchScreenData }) {
  const dark = useIsDark()
  const p = {
    bg: dark ? '#1f1f1f' : '#ffffff',
    text: dark ? '#e8eaed' : '#202124',
    sub: dark ? '#9aa0a6' : '#5f6368',
    field: dark ? '#303134' : '#f1f3f4',
    link: dark ? '#8ab4f8' : '#1a0dab',
    accent: dark ? '#8ab4f8' : '#1a73e8',
    sep: dark ? '#3c4043' : '#ebebeb',
  }
  const groups: { type: SearchItem['type']; items: SearchItem[] }[] = []
  for (const it of data.items) {
    const last = groups[groups.length - 1]
    if (last && last.type === it.type) last.items.push(it)
    else groups.push({ type: it.type, items: [it] })
  }
  const tabs = ['Semua', 'Gambar', 'Video', 'Berita', 'Lainnya']
  return (
    <ScreenPage style={{ background: p.bg, color: p.text }}>
      <StatusBar time={data.clock} tone={dark ? 'light' : 'dark'} />
      <div className="flex shrink-0 items-center gap-2 px-3 pb-2 pt-1">
        <ArrowLeft size={22} color={p.sub} />
        <div className="flex h-[46px] flex-1 items-center gap-2.5 rounded-full px-4" style={{ background: p.field }}>
          <Search size={18} color={p.sub} />
          <span className="min-w-0 truncate text-[16px]">{data.query}</span>
          <span className="-ml-2 h-[20px] w-[2px] shrink-0" style={{ background: p.accent }} />
          <span className="flex-1" />
          <X size={20} color={p.sub} />
          <Mic size={20} color={p.accent} />
        </div>
      </div>
      <div className="flex shrink-0 gap-6 px-5 text-[14px]" style={{ borderBottom: `1px solid ${p.sep}`, color: p.sub }}>
        {tabs.map((t, i) => (
          <div
            key={t}
            className={cx('pb-2.5 pt-1', i === 0 && 'font-semibold')}
            style={i === 0 ? { color: p.accent, borderBottom: `3px solid ${p.accent}` } : undefined}
          >
            {t}
          </div>
        ))}
      </div>
      <div className="min-h-0 flex-1 overflow-hidden">
        {groups.map((g, gi) => (
          <Fragment key={gi}>
            {g.type === 'history' ? (
              <div className="pb-1 pt-3">
                <div className="px-5 pb-1 text-[13px] font-medium" style={{ color: p.sub }}>
                  Penelusuran terbaru
                </div>
                {g.items.map((it, i) =>
                  it.type === 'history' ? (
                    <div key={i} className="flex items-center gap-4 px-5 py-[11px]">
                      <History size={19} color={p.sub} className="shrink-0" />
                      <span className="min-w-0 flex-1 truncate text-[16px]">{it.text}</span>
                      <ArrowUpLeft size={19} color={p.sub} className="shrink-0" />
                    </div>
                  ) : null,
                )}
              </div>
            ) : (
              g.items.map((it, i) =>
                it.type === 'result' ? (
                  <div key={i} className="px-5 py-3.5" style={{ borderTop: `1px solid ${p.sep}` }}>
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-[26px] w-[26px] items-center justify-center rounded-full" style={{ background: p.field }}>
                        <Globe size={15} color={p.sub} />
                      </div>
                      <div className="min-w-0 leading-tight">
                        <div className="truncate text-[14px]">{domainOf(it.url)}</div>
                        <div className="truncate text-[12px]" style={{ color: p.sub }}>
                          {it.url.startsWith('http') ? it.url : `https://${it.url}`}
                        </div>
                      </div>
                    </div>
                    <div className="mt-2 text-[19px] leading-[25px]" style={{ color: p.link }}>
                      {it.title}
                    </div>
                    {it.snippet && (
                      <div className="mt-1 line-clamp-3 text-[14px] leading-[21px]" style={{ color: p.sub }}>
                        {it.snippet}
                      </div>
                    )}
                  </div>
                ) : null,
              )
            )}
          </Fragment>
        ))}
      </div>
      <HomeIndicator tone={dark ? 'light' : 'dark'} />
    </ScreenPage>
  )
}
