import { memo } from 'react'
import type { Screen, ThemeName } from '../parser'
import { ScreenSlotContext, useRenderEnv } from './context'
import { ChatScreen } from './ChatScreen'
import { ThreadScreen, TweetScreen } from './TweetScreen'
import { IgDmScreen } from './IgDmScreen'
import { LockScreen } from './LockScreen'
import { CallLogScreen, CallScreen } from './CallScreen'
import { NarrationScreen, NotesScreen, SearchScreen, StoryScreen } from './ExtraScreens'

export function screenTitle(s: Screen): string {
  switch (s.kind) {
    case 'chat':
      return `Chat · ${s.title}`
    case 'dm':
      return `DM · ${s.name}`
    case 'tweet':
      return `Tweet · ${s.main.author}`
    case 'thread':
      return `Thread · ${s.author}`
    case 'notif':
      return `Notifikasi · ${s.time}`
    case 'call':
      return `Telepon · ${s.name}`
    case 'calllog':
      return 'Riwayat telepon'
    case 'story':
      return `${s.sponsored ? 'Iklan story' : 'Story'} · ${s.name}`
    case 'notes':
      return `Catatan · ${s.title}`
    case 'narration':
      return s.title ? `Narasi · ${s.title}` : 'Narasi'
    case 'search':
      return `Pencarian · ${s.query}`
  }
}

function Body({ screen }: { screen: Screen }) {
  switch (screen.kind) {
    case 'chat':
      return <ChatScreen data={screen} />
    case 'dm':
      return <IgDmScreen data={screen} />
    case 'notif':
      return <LockScreen data={screen} />
    case 'call':
      return <CallScreen data={screen} />
    case 'calllog':
      return <CallLogScreen data={screen} />
    case 'tweet':
      return <TweetScreen data={screen} />
    case 'thread':
      return <ThreadScreen data={screen} />
    case 'story':
      return <StoryScreen data={screen} />
    case 'notes':
      return <NotesScreen data={screen} />
    case 'narration':
      return <NarrationScreen data={screen} />
    case 'search':
      return <SearchScreen data={screen} />
  }
}

export const ScreenRenderer = memo(function ScreenRenderer({ screen, index }: { screen: Screen; index: number }) {
  const { settings } = useRenderEnv()
  const theme: ThemeName = screen.theme ?? settings.theme
  return (
    <ScreenSlotContext.Provider value={{ index, kind: screen.kind, title: screenTitle(screen), theme }}>
      <Body screen={screen} />
    </ScreenSlotContext.Provider>
  )
})
