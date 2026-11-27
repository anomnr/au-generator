import type { Screen } from '../../parser'
import { ChatEditor, DmEditor } from './ChatEditors'
import { ThreadEditor, TweetEditor } from './TweetEditors'
import { CallEditor, CallLogEditor, NotifEditor } from './PhoneEditors'
import { NarrationEditor, NotesEditor, SearchEditor, StoryEditor } from './ExtraEditors'

export interface ScreenEditorProps<S extends Screen = Screen> {
  screen: S
  onChange: (next: S, mergeKey?: string) => void
}

/** Editor per jenis layar */
export function ScreenEditor({ screen, onChange }: ScreenEditorProps) {
  const set = onChange as (s: Screen, k?: string) => void
  switch (screen.kind) {
    case 'chat':
      return <ChatEditor screen={screen} onChange={set} />
    case 'dm':
      return <DmEditor screen={screen} onChange={set} />
    case 'tweet':
      return <TweetEditor screen={screen} onChange={set} />
    case 'thread':
      return <ThreadEditor screen={screen} onChange={set} />
    case 'notif':
      return <NotifEditor screen={screen} onChange={set} />
    case 'call':
      return <CallEditor screen={screen} onChange={set} />
    case 'calllog':
      return <CallLogEditor screen={screen} onChange={set} />
    case 'story':
      return <StoryEditor screen={screen} onChange={set} />
    case 'notes':
      return <NotesEditor screen={screen} onChange={set} />
    case 'narration':
      return <NarrationEditor screen={screen} onChange={set} />
    case 'search':
      return <SearchEditor screen={screen} onChange={set} />
  }
}
