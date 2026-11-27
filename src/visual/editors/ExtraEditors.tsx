import type { NarrationScreenData, NotesScreenData, SearchItem, SearchScreenData, StoryScreenData } from '../../parser'
import { DraftInput, DraftTextarea, Field, Segmented, SectionTitle, Toggle } from '../ui'
import { ImagePickerButton, NamePicker } from '../pickers'
import { ListRows } from './ListRows'
import { Row, ThemeField } from './common'
import type { ScreenEditorProps } from './index'

/** Pecah textarea jadi baris naskah (baris kosong dibuang, sama seperti parser) */
const toLines = (v: string) =>
  v
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)

export function StoryEditor({ screen: s, onChange }: ScreenEditorProps<StoryScreenData>) {
  return (
    <div className="space-y-3">
      <Row>
        <Field label="Pemilik story">
          <NamePicker value={s.name} onChange={(name) => onChange({ ...s, name })} />
        </Field>
        <Field label="Waktu">
          <DraftInput value={s.time} placeholder="2j" onCommit={(v) => onChange({ ...s, time: v.trim() || '2j' })} />
        </Field>
      </Row>
      <Field label="Gambar story" hint="kosong = placeholder berwarna">
        <ImagePickerButton value={s.image} label="Gambar story" allowClear onChange={(image) => onChange({ ...s, image })} />
      </Field>
      <Field label="Teks di story">
        <DraftTextarea value={s.text} rows={3} onCommit={(v) => onChange({ ...s, text: toLines(v).join('\n') }, 'story-teks')} />
      </Field>
      <Toggle
        checked={s.sponsored}
        onChange={(sponsored) => onChange({ ...s, sponsored })}
        label="Iklan story (label “Bersponsor” + tombol “Pelajari selengkapnya”)"
      />
      <ThemeField screen={s} onChange={onChange} />
    </div>
  )
}

export function NotesEditor({ screen: s, onChange }: ScreenEditorProps<NotesScreenData>) {
  return (
    <div className="space-y-3">
      <Field label="Judul catatan">
        <DraftInput value={s.title} onCommit={(v) => onChange({ ...s, title: v.trim() || 'Catatan Baru' })} />
      </Field>
      <Field label="Isi" hint="Satu baris per poin. “- [ ] ” checklist, “- [x] ” sudah dicentang, “- ” bullet, “# ” subjudul.">
        <DraftTextarea
          value={s.lines.join('\n')}
          rows={9}
          className="font-mono text-[13px]"
          onCommit={(v) => onChange({ ...s, lines: toLines(v) }, 'catatan-isi')}
        />
      </Field>
      <ThemeField screen={s} onChange={onChange} />
    </div>
  )
}

export function NarrationEditor({ screen: s, onChange }: ScreenEditorProps<NarrationScreenData>) {
  return (
    <div className="space-y-3">
      <Field label="Judul kecil (opsional)">
        <DraftInput value={s.title ?? ''} placeholder="mis. Bagian 2" onCommit={(v) => onChange({ ...s, title: v.trim() || undefined })} />
      </Field>
      <Field label="Narasi" hint="Satu baris = satu paragraf. Ukuran huruf otomatis mengecil kalau teksnya panjang.">
        <DraftTextarea
          value={s.paragraphs.join('\n')}
          rows={8}
          className="font-serif text-[15px]"
          onCommit={(v) => onChange({ ...s, paragraphs: toLines(v) }, 'narasi-isi')}
        />
      </Field>
      <ThemeField screen={s} onChange={onChange} />
    </div>
  )
}

export function SearchEditor({ screen: s, onChange }: ScreenEditorProps<SearchScreenData>) {
  return (
    <div className="space-y-3">
      <Field label="Kata kunci di kolom pencarian">
        <DraftInput value={s.query} onCommit={(v) => v.trim() && onChange({ ...s, query: v.trim() })} />
      </Field>
      <ThemeField screen={s} onChange={onChange} />
      <SectionTitle>Daftar ({s.items.length})</SectionTitle>
      <ListRows<SearchItem>
        items={s.items}
        itemLabel="Item"
        addLabel="Tambah item"
        onChange={(items, key) => onChange({ ...s, items }, key)}
        create={() => ({ type: 'history', text: 'pencarian lain' })}
        render={(it, set) => (
          <div className="space-y-2">
            <Segmented<SearchItem['type']>
              label="Jenis item"
              value={it.type}
              options={[
                { value: 'history', label: 'Riwayat' },
                { value: 'result', label: 'Hasil' },
              ]}
              onChange={(t) =>
                set(
                  t === 'history'
                    ? { type: 'history', text: it.type === 'result' ? it.title : it.text }
                    : { type: 'result', title: it.type === 'history' ? it.text : it.title, url: 'contoh.com' },
                )
              }
            />
            {it.type === 'history' ? (
              <DraftInput value={it.text} ariaLabel="Teks riwayat" onCommit={(v) => v.trim() && set({ ...it, text: v.trim() }, 'teks')} />
            ) : (
              <div className="grid gap-2 sm:grid-cols-2">
                <DraftInput value={it.title} placeholder="Judul" ariaLabel="Judul hasil" onCommit={(v) => v.trim() && set({ ...it, title: v.trim() }, 'judul')} />
                <DraftInput value={it.url} placeholder="contoh.com/halaman" ariaLabel="URL" onCommit={(v) => set({ ...it, url: v.trim() }, 'url')} />
                <DraftInput
                  value={it.snippet ?? ''}
                  placeholder="Cuplikan (opsional)"
                  ariaLabel="Cuplikan"
                  className="sm:col-span-2"
                  onCommit={(v) => set({ ...it, snippet: v.trim() || undefined }, 'cuplikan')}
                />
              </div>
            )}
          </div>
        )}
      />
    </div>
  )
}
