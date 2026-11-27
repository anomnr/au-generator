import type { ReactNode } from 'react'
import {
  ArrowLeft,
  Bookmark,
  ChartNoAxesColumn,
  Ellipsis,
  Heart,
  ImageIcon,
  MessageCircle,
  Repeat2,
  Share,
} from 'lucide-react'
import type { ThreadScreenData, TweetPost, TweetScreenData, TweetStats } from '../parser'
import { Avatar, HomeIndicator, HOME_H, Img, RichText, SCREEN_H, STATUS_H, StatusBar, VerifiedBadge } from './common'
import { useCharacter, useIsDark } from './context'
import { Paginated } from './Paginated'
import { ScreenPage } from './ScreenPage'
import { cx } from '../lib/util'

const NAV_H = 53
const COMPOSER_H = 58
const AVAILABLE = SCREEN_H - STATUS_H - NAV_H - COMPOSER_H - HOME_H - 10

export const xPalette = (dark: boolean) => ({
  bg: dark ? '#000000' : '#ffffff',
  text: dark ? '#e7e9ea' : '#0f1419',
  sub: dark ? '#71767b' : '#536471',
  border: dark ? '#2f3336' : '#eff3f4',
  threadLine: dark ? '#333639' : '#cfd9de',
  accent: '#1d9bf0',
  like: '#f91880',
})

// ---------------------------------------------------------------------------

function MediaGrid({ images, height }: { images: string[]; height: number }) {
  const dark = useIsDark()
  const p = xPalette(dark)
  if (!images.length) return null
  const n = images.length
  const cell = (src: string, i: number, cls = '') => <Img key={i} src={src} className={cx('h-full w-full', cls)} />
  return (
    <div
      className="mt-3 overflow-hidden rounded-2xl"
      style={{ height: n === 1 ? height : height * 0.82, border: `1px solid ${p.border}` }}
    >
      {n === 1 && cell(images[0], 0)}
      {n === 2 && <div className="grid h-full grid-cols-2 gap-[2px]">{images.map((s, i) => cell(s, i))}</div>}
      {n === 3 && (
        <div className="grid h-full grid-cols-2 grid-rows-2 gap-[2px]">
          {cell(images[0], 0, 'row-span-2')}
          {cell(images[1], 1)}
          {cell(images[2], 2)}
        </div>
      )}
      {n >= 4 && <div className="grid h-full grid-cols-2 grid-rows-2 gap-[2px]">{images.slice(0, 4).map((s, i) => cell(s, i))}</div>}
    </div>
  )
}

function NameLine({ name, time, big }: { name: string; time?: string; big?: boolean }) {
  const dark = useIsDark()
  const p = xPalette(dark)
  const ch = useCharacter(name)
  if (big) {
    return (
      <div className="min-w-0 leading-[20px]">
        <div className="flex items-center gap-1 text-[16px] font-bold" style={{ color: p.text }}>
          <span className="truncate">{ch.name}</span>
          {ch.verified && <VerifiedBadge size={18} color={p.accent} />}
        </div>
        <div className="truncate text-[15px]" style={{ color: p.sub }}>
          @{ch.username}
        </div>
      </div>
    )
  }
  return (
    <div className="flex min-w-0 items-center gap-1 text-[15px] leading-[20px]">
      <span className="truncate font-bold" style={{ color: p.text }}>
        {ch.name}
      </span>
      {ch.verified && <VerifiedBadge size={17} color={p.accent} />}
      <span className="min-w-0 shrink truncate" style={{ color: p.sub }}>
        @{ch.username}
      </span>
      {time && (
        <span className="shrink-0" style={{ color: p.sub }}>
          · {time}
        </span>
      )}
    </div>
  )
}

function QuoteCard({ author, text }: { author: string; text: string }) {
  const dark = useIsDark()
  const p = xPalette(dark)
  return (
    <div className="mt-3 rounded-2xl px-3 py-2.5" style={{ border: `1px solid ${p.border}` }}>
      <div className="flex items-center gap-1.5">
        <Avatar name={author} size={20} />
        <NameLine name={author} />
      </div>
      <div className="mt-1 text-[15px] leading-[20px]" style={{ color: p.text }}>
        <RichText text={text} linkColor={p.accent} />
      </div>
    </div>
  )
}

function ActionBar({ stats, size = 'sm' }: { stats?: TweetStats; size?: 'sm' | 'lg' }) {
  const dark = useIsDark()
  const p = xPalette(dark)
  const ic = size === 'lg' ? 21 : 18
  const items: [ReactNode, string | undefined][] = [
    [<MessageCircle size={ic} strokeWidth={1.8} />, stats?.replies],
    [<Repeat2 size={ic} strokeWidth={1.8} />, stats?.retweets],
    [<Heart size={ic} strokeWidth={1.8} />, stats?.likes],
    [<ChartNoAxesColumn size={ic} strokeWidth={1.8} />, size === 'sm' ? stats?.views : stats?.bookmarks],
  ]
  return (
    <div className="flex items-center justify-between text-[13px]" style={{ color: p.sub }}>
      {items.map(([icon, count], i) => (
        <div key={i} className="flex min-w-[52px] items-center gap-1">
          {size === 'lg' && i === 3 ? <Bookmark size={ic} strokeWidth={1.8} /> : icon}
          {count && <span>{count}</span>}
        </div>
      ))}
      <div className="flex items-center gap-4">
        {size === 'sm' && <Bookmark size={ic} strokeWidth={1.8} />}
        <Share size={ic - 1} strokeWidth={1.8} />
      </div>
    </div>
  )
}

/** Baris tweet gaya timeline (untuk balasan & thread) */
function FeedPost({
  post,
  lineAbove,
  lineBelow,
  replying,
}: {
  post: TweetPost
  lineAbove?: boolean
  lineBelow?: boolean
  replying?: string
}) {
  const dark = useIsDark()
  const p = xPalette(dark)
  const target = useCharacter(replying ?? '')
  return (
    <div className="relative flex gap-2.5 px-4 pt-3" style={{ borderBottom: lineBelow ? undefined : `1px solid ${p.border}` }}>
      <div className="relative flex w-10 shrink-0 flex-col items-center">
        {lineAbove && <div className="absolute -top-3 h-3 w-[2px]" style={{ background: p.threadLine }} />}
        <Avatar name={post.author} size={40} />
        {lineBelow && <div className="mt-1 w-[2px] flex-1" style={{ background: p.threadLine }} />}
      </div>
      <div className="min-w-0 flex-1 pb-3">
        <div className="flex items-center gap-1">
          <div className="min-w-0 flex-1">
            <NameLine name={post.author} time={post.time} />
          </div>
          <Ellipsis size={17} color={p.sub} className="shrink-0" />
        </div>
        {replying && (
          <div className="text-[15px] leading-[20px]" style={{ color: p.sub }}>
            Membalas <span style={{ color: p.accent }}>@{target.username}</span>
          </div>
        )}
        {post.text && (
          <div className="mt-0.5 text-[15px] leading-[20px]" style={{ color: p.text }}>
            <RichText text={post.text} linkColor={p.accent} />
          </div>
        )}
        <MediaGrid images={post.images} height={220} />
        {post.quote && <QuoteCard author={post.quote.author} text={post.quote.text} />}
        <div className="mt-2.5">
          <ActionBar stats={post.stats} />
        </div>
      </div>
    </div>
  )
}

function MainTweet({ post }: { post: TweetPost }) {
  const dark = useIsDark()
  const p = xPalette(dark)
  return (
    <div className="px-4 pt-3" style={{ borderBottom: `1px solid ${p.border}` }}>
      <div className="flex items-center gap-2.5">
        <Avatar name={post.author} size={40} />
        <div className="min-w-0 flex-1">
          <NameLine name={post.author} big />
        </div>
        <div
          className="rounded-full px-4 py-1.5 text-[14px] font-bold"
          style={{ background: p.text, color: p.bg }}
        >
          Ikuti
        </div>
        <Ellipsis size={18} color={p.sub} />
      </div>
      {post.text && (
        <div className="mt-3 text-[17px] leading-[24px]" style={{ color: p.text }}>
          <RichText text={post.text} linkColor={p.accent} />
        </div>
      )}
      <MediaGrid images={post.images} height={290} />
      {post.quote && <QuoteCard author={post.quote.author} text={post.quote.text} />}
      <div className="mt-3.5 text-[15px]" style={{ color: p.sub }}>
        {post.time}
        {post.stats?.views && (
          <>
            {' · '}
            <span className="font-bold" style={{ color: p.text }}>
              {post.stats.views}
            </span>{' '}
            Tayangan
          </>
        )}
      </div>
      <div className="mt-3 py-3" style={{ borderTop: `1px solid ${p.border}` }}>
        <ActionBar stats={post.stats} size="lg" />
      </div>
    </div>
  )
}

function TopNav({ title }: { title: string }) {
  const dark = useIsDark()
  const p = xPalette(dark)
  return (
    <div className="flex shrink-0 items-center gap-6 px-4" style={{ height: NAV_H, color: p.text }}>
      <ArrowLeft size={22} />
      <span className="flex-1 text-[19px] font-bold">{title}</span>
    </div>
  )
}

function Composer() {
  const dark = useIsDark()
  const p = xPalette(dark)
  return (
    <div className="flex shrink-0 items-center gap-3 px-4" style={{ height: COMPOSER_H, borderTop: `1px solid ${p.border}` }}>
      <Avatar name="Aku" size={32} />
      <span className="flex-1 text-[16px]" style={{ color: p.sub }}>
        Posting balasan Anda
      </span>
      <ImageIcon size={20} color={p.accent} />
    </div>
  )
}

function XPage({
  page,
  total,
  clock,
  title,
  children,
}: {
  page: number
  total: number
  clock: string
  title: string
  children: ReactNode
}) {
  const dark = useIsDark()
  const p = xPalette(dark)
  return (
    <ScreenPage page={page} total={total} style={{ background: p.bg, color: p.text }}>
      <StatusBar time={clock} tone={dark ? 'light' : 'dark'} />
      <TopNav title={title} />
      <div className="min-h-0 flex-1 overflow-hidden">{children}</div>
      <Composer />
      <HomeIndicator tone={dark ? 'light' : 'dark'} />
    </ScreenPage>
  )
}

type TweetItem = { kind: 'main'; post: TweetPost } | { kind: 'reply'; post: TweetPost }

export function TweetScreen({ data }: { data: TweetScreenData }) {
  const items: TweetItem[] = [
    { kind: 'main', post: data.main },
    ...data.replies.map((r) => ({ kind: 'reply' as const, post: r })),
  ]
  return (
    <Paginated
      items={items}
      available={AVAILABLE}
      renderItem={(it) =>
        it.kind === 'main' ? <MainTweet post={it.post} /> : <FeedPost post={it.post} replying={it.post.replyingTo} />
      }
      renderPage={(content, page, total) => (
        <XPage page={page} total={total} clock={data.clock} title="Postingan">
          {content}
        </XPage>
      )}
    />
  )
}

export function ThreadScreen({ data }: { data: ThreadScreenData }) {
  return (
    <Paginated
      items={data.posts}
      available={AVAILABLE}
      renderItem={(post, i) => (
        <FeedPost post={post} lineAbove={i > 0} lineBelow={i < data.posts.length - 1} />
      )}
      renderPage={(content, page, total) => (
        <XPage page={page} total={total} clock={data.clock} title="Postingan">
          {content}
        </XPage>
      )}
    />
  )
}
