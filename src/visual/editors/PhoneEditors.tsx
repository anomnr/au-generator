import type { CallLogEntry, CallLogScreenData, CallMode, CallScreenData, NotifItem, NotifScreenData } from '../../parser'
import { AppIcon } from '../../screens/appIcons'
import { todayLabel } from '../../lib/util'
import { DraftInput, Field, Segmented, SectionTitle, TimeInput, Toggle, inputCls } from '../ui'
import { ImagePickerButton, NamePicker } from '../pickers'
import { ListRows } from './ListRows'
import { Row, ThemeField } from './common'
import type { ScreenEditorProps } from './index'

const APPS = ['Chat', 'X', 'Instagram', 'Telepon', 'SMS', 'Email', 'Musik', 'Belanja']

function AppSelect({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const known = APPS.some((a) => a.toLowerCase() === value.toLowerCase())
  return (
    <div className="flex items-center gap-2">
      <AppIcon app={value} size={30} radius={8} />
      <select
        aria-label="Aplikasi"
        className={inputCls}
        value={known ? APPS.find((a) => a.toLowerCase() === value.toLowerCase()) : '__lain'}
        onChange={(e) => onChange(e.target.value === '__lain' ? 'Aplikasi' : e.target.value)}
      >
        {APPS.map((a) => (
          <option key={a} value={a}>
            {a}
          </option>
        ))}
        <option value="__lain">Lainnya…</option>
      </select>
      {!known && <DraftInput value={value} onCommit={(v) => v.trim() && onChange(v.trim())} ariaLabel="Nama aplikasi" className="w-28" />}
    </div>
  )
}

export function NotifEditor({ screen: s, onChange }: ScreenEditorProps<NotifScreenData>) {
  return (
    <div className="space-y-3">
      <Row>
        <div className="flex gap-3">
          <Field label="Jam">
            <TimeInput value={s.time} onCommit={(v) => onChange({ ...s, time: v, clock: v })} ariaLabel="Jam lock screen" />
          </Field>
          <Field label="Tanggal" className="flex-1">
            <DraftInput value={s.date ?? ''} placeholder={todayLabel()} onCommit={(v) => onChange({ ...s, date: v.trim() || undefined })} />
          </Field>
        </div>
        <Field label="Wallpaper" hint="kosong = gradasi bawaan">
          <ImagePickerButton value={s.wallpaper} label="Wallpaper" allowClear onChange={(v) => onChange({ ...s, wallpaper: v })} />
        </Field>
      </Row>
      <ThemeField screen={s} onChange={onChange} />
      <SectionTitle>Notifikasi ({s.items.length})</SectionTitle>
      <ListRows<NotifItem>
        items={s.items}
        itemLabel="Notifikasi"
        addLabel="Tambah notifikasi"
        onChange={(items, key) => onChange({ ...s, items }, key)}
        create={() => ({ line: 0, app: 'Chat', title: 'Raka', body: 'pesan baru' })}
        render={(n, set) => (
          <div className="grid gap-2 sm:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
            <AppSelect value={n.app} onChange={(app) => set({ ...n, app })} />
            <DraftInput value={n.title} placeholder="Judul / nama" ariaLabel="Judul notifikasi" onCommit={(v) => set({ ...n, title: v.trim() }, 'judul')} />
            <DraftInput
              value={n.body}
              placeholder="Isi notifikasi"
              ariaLabel="Isi notifikasi"
              className="sm:col-span-1"
              onCommit={(v) => v.trim() && set({ ...n, body: v.trim() }, 'isi')}
            />
            <DraftInput
              value={n.time ?? ''}
              placeholder="waktu (otomatis)"
              ariaLabel="Waktu notifikasi"
              onCommit={(v) => set({ ...n, time: v.trim() || undefined })}
            />
          </div>
        )}
      />
    </div>
  )
}

const CALL_MODES: { value: CallMode; label: string }[] = [
  { value: 'masuk', label: 'Masuk' },
  { value: 'keluar', label: 'Memanggil' },
  { value: 'berlangsung', label: 'Berlangsung' },
  { value: 'videocall', label: 'Video call' },
  { value: 'tak-terjawab', label: 'Tak terjawab' },
]

export function CallEditor({ screen: s, onChange }: ScreenEditorProps<CallScreenData>) {
  const needsDuration = s.mode === 'berlangsung' || s.mode === 'videocall'
  return (
    <div className="space-y-3">
      <Row>
        <Field label="Penelepon">
          <NamePicker value={s.name} onChange={(name) => onChange({ ...s, name })} label="Penelepon" />
        </Field>
        {needsDuration && (
          <Field label="Durasi">
            <DraftInput value={s.duration ?? ''} placeholder="03:21" onCommit={(v) => onChange({ ...s, duration: v.trim() || '00:00' })} />
          </Field>
        )}
      </Row>
      <Field label="Mode">
        <Segmented<CallMode>
          label="Mode panggilan"
          value={s.mode}
          options={CALL_MODES}
          onChange={(mode) =>
            onChange({
              ...s,
              mode,
              duration: mode === 'berlangsung' || mode === 'videocall' ? (s.duration ?? '00:00') : undefined,
            })
          }
        />
      </Field>
      <ThemeField screen={s} onChange={onChange} />
    </div>
  )
}

export function CallLogEditor({ screen: s, onChange }: ScreenEditorProps<CallLogScreenData>) {
  return (
    <div className="space-y-3">
      <ThemeField screen={s} onChange={onChange} />
      <SectionTitle>Panggilan ({s.entries.length})</SectionTitle>
      <ListRows<CallLogEntry>
        items={s.entries}
        itemLabel="Panggilan"
        addLabel="Tambah panggilan"
        onChange={(entries, key) => onChange({ ...s, entries }, key)}
        create={() => ({ line: 0, name: 'Raka', type: 'tak-terjawab', time: s.clock, video: false })}
        render={(e, set) => (
          <div className="grid gap-2 sm:grid-cols-2">
            <NamePicker value={e.name} onChange={(name) => set({ ...e, name })} />
            <select
              aria-label="Jenis panggilan"
              className={inputCls}
              value={e.type}
              onChange={(ev) => set({ ...e, type: ev.target.value as CallLogEntry['type'] })}
            >
              <option value="masuk">Masuk (panah hijau)</option>
              <option value="keluar">Keluar (panah hijau)</option>
              <option value="tak-terjawab">Tak terjawab (merah)</option>
            </select>
            <DraftInput value={e.time} placeholder="23:40 / Kemarin" ariaLabel="Waktu" onCommit={(v) => set({ ...e, time: v.trim() })} />
            <div className="flex items-center gap-3">
              <Toggle checked={e.video} onChange={(video) => set({ ...e, video })} label="Video" />
              <label className="flex items-center gap-1.5 text-xs text-zinc-400">
                Jumlah
                <input
                  type="number"
                  min={1}
                  max={99}
                  value={e.count ?? ''}
                  placeholder="1"
                  onChange={(ev) => set({ ...e, count: ev.target.value ? Math.max(1, Number(ev.target.value)) : undefined }, 'jumlah')}
                  className={inputCls + ' w-16'}
                />
              </label>
            </div>
          </div>
        )}
      />
    </div>
  )
}
