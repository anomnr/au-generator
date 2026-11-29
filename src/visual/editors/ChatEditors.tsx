import type { ChatPlatform, ChatScreenData, ChatStatus, DmScreenData, MessageItem } from '../../parser'
import { DraftInput, Field, Segmented, TimeInput } from '../ui'
import { NamePicker } from '../pickers'
import { PhotoButton } from '../../photos/PhotoWidgets'
import { MessageThread } from './MessageThread'
import { Row, ThemeField } from './common'
import type { ScreenEditorProps } from './index'

type StatusChoice = 'none' | 'online' | 'lastseen' | 'text'

export function ChatEditor({ screen: s, onChange }: ScreenEditorProps<ChatScreenData>) {
  const status: StatusChoice = s.status?.type ?? 'none'
  const setStatus = (st: ChatStatus | undefined) => onChange({ ...s, status: st })
  const group = s.mode === 'grup'

  return (
    <div className="space-y-3">
      <Row>
        <Field label={group ? 'Nama grup' : 'Lawan chat'}>
          {group ? (
            <div className="flex items-center gap-2">
              <PhotoButton
                size={32}
                subject={{ kind: 'group', title: s.title, photo: s.photo, apply: (photo) => onChange({ ...s, photo }) }}
              />
              <div className="min-w-0 flex-1">
                <DraftInput value={s.title} onCommit={(v) => v.trim() && onChange({ ...s, title: v.trim() })} ariaLabel="Nama grup" />
              </div>
            </div>
          ) : (
            <NamePicker value={s.title} onChange={(n) => onChange({ ...s, title: n })} label="Lawan chat" />
          )}
        </Field>
        <div className="flex items-end gap-3">
          <Field label="Jenis">
            <Segmented
              label="Jenis chat"
              value={s.mode}
              options={[
                { value: 'personal', label: 'Personal' },
                { value: 'grup', label: 'Grup' },
              ]}
              onChange={(mode) => onChange({ ...s, mode })}
            />
          </Field>
          <Field label="Jam mulai">
            <TimeInput value={s.startTime} onCommit={(v) => onChange({ ...s, startTime: v })} ariaLabel="Jam mulai chat" />
          </Field>
        </div>
      </Row>
      {!group && (
        <div className="flex flex-wrap items-end gap-3">
          <Field label="Status">
            <Segmented<StatusChoice>
              label="Status lawan chat"
              value={status}
              options={[
                { value: 'none', label: 'Tidak ada' },
                { value: 'online', label: 'Online' },
                { value: 'lastseen', label: 'Terakhir dilihat' },
                { value: 'text', label: 'Teks bebas' },
              ]}
              onChange={(v) =>
                setStatus(
                  v === 'none'
                    ? undefined
                    : v === 'online'
                      ? { type: 'online' }
                      : v === 'lastseen'
                        ? { type: 'lastseen', time: s.status?.type === 'lastseen' ? s.status.time : s.startTime }
                        : { type: 'text', text: s.status?.type === 'text' ? s.status.text : 'sedang sibuk' },
                )
              }
            />
          </Field>
          {s.status?.type === 'lastseen' && (
            <Field label="Jam">
              <TimeInput value={s.status.time} onCommit={(v) => setStatus({ type: 'lastseen', time: v })} ariaLabel="Terakhir dilihat jam" />
            </Field>
          )}
          {s.status?.type === 'text' && (
            <Field label="Teks status" className="min-w-40 flex-1">
              <DraftInput value={s.status.text} onCommit={(v) => v.trim() && setStatus({ type: 'text', text: v.trim() })} />
            </Field>
          )}
        </div>
      )}
      <div className="flex flex-wrap items-end gap-3">
        <ThemeField screen={s} onChange={onChange} />
        <Field label="Gaya HP">
          <Segmented<ChatPlatform>
            label="Gaya HP layar ini"
            value={s.platform ?? 'android'}
            options={[
              { value: 'android', label: 'Android' },
              { value: 'ios', label: 'iPhone' },
            ]}
            onChange={(v) => onChange({ ...s, platform: v === 'ios' ? 'ios' : undefined })}
          />
        </Field>
      </div>
      <MessageThread
        variant="chat"
        items={s.items}
        start={s.startTime}
        group={group}
        contact={group ? undefined : s.title}
        typing={s.typing}
        onChange={(items, typing, key) =>
          onChange({ ...s, items: items.filter((i) => i.type !== 'seen') as ChatScreenData['items'], typing }, key)
        }
      />
    </div>
  )
}

export function DmEditor({ screen: s, onChange }: ScreenEditorProps<DmScreenData>) {
  const first = s.items.find((i): i is MessageItem => i.type === 'message')
  const start = first?.time ?? s.clock
  return (
    <div className="space-y-3">
      <Row>
        <Field label="Lawan DM">
          <NamePicker value={s.name} onChange={(n) => onChange({ ...s, name: n })} label="Lawan DM" />
        </Field>
        <Field label="Status di header">
          <DraftInput value={s.status ?? ''} placeholder="aktif 5 menit lalu" onCommit={(v) => onChange({ ...s, status: v.trim() || undefined })} />
        </Field>
      </Row>
      <ThemeField screen={s} onChange={onChange} />
      <MessageThread
        variant="dm"
        items={s.items}
        start={start}
        group={false}
        contact={s.name}
        typing={s.typing}
        onChange={(items, typing, key) => onChange({ ...s, items, typing }, key)}
      />
    </div>
  )
}
