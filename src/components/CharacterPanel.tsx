import { useEffect, useMemo, useRef, useState } from 'react'
import { BadgeCheck, Copy, Download, FolderOpen, ImagePlus, Link2, Plus, Trash2, UserPlus, X } from 'lucide-react'
import type { Asset, Character } from '../state/types'
import { cx, fileToDataUrl, NAME_COLORS } from '../lib/util'
import { newCharacter, newSelfCharacter } from '../state/characters'
import { PhotoButton, PhotoDropZone } from '../photos/PhotoWidgets'
import { usePhotoApi, type PhotoSubject } from '../photos/PhotoProvider'
import { isSelfName } from '../screens/context'

export { newCharacter }

export type PanelTab = 'karakter' | 'gambar'

interface Props {
  open: boolean
  tab: PanelTab
  onTab: (t: PanelTab) => void
  onClose: () => void
  characters: Character[]
  onCharacters: (c: Character[]) => void
  detectedNames: string[]
  assets: Asset[]
  onAssets: (a: Asset[]) => void
  onInsert: (text: string) => void
  notify: (msg: string, type?: 'info' | 'error') => void
  onExportProject: () => void
  onImportProject: (file: File) => void
  /** false = IndexedDB tidak tersedia (gambar di localStorage) */
  persistent: boolean
}

const input =
  'w-full rounded-lg border border-zinc-700 bg-zinc-950 px-2.5 py-1.5 text-sm text-zinc-100 outline-none placeholder:text-zinc-600 focus:border-violet-500'

const isWebUrl = (s?: string) => !!s && /^(https?:)?\/\//i.test(s)

function CharacterCard({ c, onChange, onDelete }: { c: Character; onChange: (c: Character) => void; onDelete: () => void }) {
  const api = usePhotoApi()
  const [urlMode, setUrlMode] = useState(false)
  const subject: PhotoSubject = { kind: 'character', name: c.name, id: c.id }

  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-3" data-character-card={c.name}>
      {c.self && (
        <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-emerald-400">Aku · pemilik HP</div>
      )}
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <PhotoDropZone c={c} subject={subject} />
        </div>
        <button
          type="button"
          onClick={onDelete}
          className="h-8 w-8 shrink-0 rounded-lg text-zinc-500 hover:bg-red-500/10 hover:text-red-400"
          title="Hapus karakter"
          aria-label={`Hapus karakter ${c.name}`}
        >
          <Trash2 size={16} className="mx-auto" />
        </button>
      </div>
      <div className="mt-2 grid gap-1.5 sm:grid-cols-2">
        <input
          className={input}
          value={c.name}
          onChange={(e) => onChange({ ...c, name: e.target.value })}
          placeholder="Nama tampilan"
          aria-label="Nama tampilan"
        />
        <div className="flex items-center gap-1.5">
          <span className="text-sm text-zinc-500">@</span>
          <input
            className={input}
            value={c.username}
            onChange={(e) => onChange({ ...c, username: e.target.value.replace(/\s/g, '') })}
            placeholder="username"
            aria-label="Username"
          />
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
        <label className="flex cursor-pointer items-center gap-1.5 text-xs text-zinc-300">
          <input
            type="checkbox"
            checked={c.verified}
            onChange={(e) => onChange({ ...c, verified: e.target.checked })}
            className="h-4 w-4 accent-sky-500"
          />
          <BadgeCheck size={14} className="text-sky-400" /> Verified
        </label>
        <div className="flex items-center gap-1.5 text-xs text-zinc-400">
          Warna
          <div className="flex gap-1">
            {NAME_COLORS.slice(0, 6).map((col) => (
              <button
                key={col}
                type="button"
                onClick={() => onChange({ ...c, color: col })}
                className={cx('h-4 w-4 rounded-full', c.color === col && 'ring-2 ring-white ring-offset-1 ring-offset-zinc-900')}
                style={{ background: col }}
                aria-label={`Warna ${col}`}
              />
            ))}
            <input
              type="color"
              value={c.color}
              onChange={(e) => onChange({ ...c, color: e.target.value })}
              className="h-4 w-5 cursor-pointer rounded border-0 bg-transparent p-0"
              title="Warna lain"
            />
          </div>
        </div>
        <button
          type="button"
          onClick={() => setUrlMode((v) => !v)}
          aria-expanded={urlMode}
          className="flex items-center gap-1 text-xs text-zinc-400 hover:text-zinc-200"
        >
          <Link2 size={13} /> Foto via URL
        </button>
        {c.avatar && (
          <button type="button" onClick={() => api?.remove(subject)} className="text-xs text-zinc-500 hover:text-red-400">
            Hapus foto
          </button>
        )}
      </div>
      {urlMode && (
        <input
          className={cx(input, 'mt-2')}
          value={isWebUrl(c.avatar) ? c.avatar : ''}
          aria-label="URL foto profil"
          placeholder={c.avatar && !isWebUrl(c.avatar) ? 'Foto hasil upload dipakai. Tempel URL untuk mengganti' : 'https://…/foto.jpg'}
          onChange={(e) => onChange({ ...c, avatar: e.target.value.trim() || undefined })}
        />
      )}
    </div>
  )
}

/** Ajakan memasang foto "Aku" kalau karakter pemilik HP belum ada */
function SelfPrompt() {
  const placeholder = useMemo(() => ({ ...newSelfCharacter(), id: 'aku-baru' }), [])
  return (
    <div className="rounded-xl border border-emerald-900/60 bg-emerald-950/20 p-3">
      <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-emerald-400">Aku · pemilik HP</div>
      <PhotoDropZone c={placeholder} subject={{ kind: 'character', name: 'Aku' }} />
      <p className="mt-2 text-xs leading-relaxed text-zinc-500">
        Dipakai untuk tweet & balasan dari <b className="text-zinc-300">Aku</b> dan kolom balas di layar tweet.
      </p>
    </div>
  )
}

function formatSize(bytes: number) {
  return bytes >= 1024 * 1024
    ? `${(bytes / 1024 / 1024).toFixed(1).replace('.', ',')} MB`
    : `${Math.max(1, Math.round(bytes / 1024))} KB`
}

/** Ekspor / impor proyek (.zip) */
function ProjectBackup({ onExport, onImport, persistent }: { onExport: () => void; onImport: (f: File) => void; persistent: boolean }) {
  const fileRef = useRef<HTMLInputElement>(null)
  const [usage, setUsage] = useState<string | null>(null)
  useEffect(() => {
    navigator.storage
      ?.estimate?.()
      .then((e) => {
        if (e.usage != null) setUsage(`Terpakai ±${formatSize(e.usage)}`)
      })
      .catch(() => {})
  }, [])
  return (
    <section className="mt-6 rounded-xl border border-zinc-800 bg-zinc-900/60 p-3" aria-labelledby="cadangan-proyek">
      <h3 id="cadangan-proyek" className="text-sm font-semibold text-zinc-100">
        Cadangan proyek
      </h3>
      <p className="mt-1 text-xs leading-relaxed text-zinc-400">
        Semua data cuma tersimpan di browser ini. Ekspor naskah, karakter, dan semua foto/gambar jadi satu file .zip untuk
        pindah perangkat atau berjaga-jaga kalau data browser terhapus.
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={onExport}
          data-export-project
          className="flex items-center gap-1.5 rounded-lg bg-violet-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-violet-500"
        >
          <Download size={15} /> Ekspor proyek
        </button>
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="flex items-center gap-1.5 rounded-lg bg-zinc-800 px-3 py-1.5 text-sm font-medium text-zinc-100 hover:bg-zinc-700"
        >
          <FolderOpen size={15} /> Impor proyek
        </button>
        <input
          ref={fileRef}
          type="file"
          accept=".zip,application/zip"
          className="hidden"
          data-import-project
          onChange={(e) => {
            const f = e.target.files?.[0]
            e.target.value = ''
            if (f) onImport(f)
          }}
        />
      </div>
      <p className="mt-2 text-[11px] text-zinc-500">
        {persistent ? 'Foto & gambar disimpan di IndexedDB browser.' : 'Browser ini menyimpan gambar di localStorage (±5 MB).'}
        {usage && <> {usage}.</>}
      </p>
    </section>
  )
}

function AssetsTab({ assets, onAssets, onInsert, notify }: Pick<Props, 'assets' | 'onAssets' | 'onInsert' | 'notify'>) {
  const fileRef = useRef<HTMLInputElement>(null)
  const [loading, setLoading] = useState(false)
  const totalKb = Math.round(assets.reduce((n, a) => n + a.dataUrl.length * 0.75, 0) / 1024)

  const add = async (files: FileList | null) => {
    if (!files?.length) return
    setLoading(true)
    const next = [...assets]
    for (const f of Array.from(files)) {
      try {
        const dataUrl = await fileToDataUrl(f)
        const name = f.name.replace(/\s+/g, '-').toLowerCase()
        const i = next.findIndex((a) => a.name === name)
        if (i >= 0) next[i] = { name, dataUrl }
        else next.push({ name, dataUrl })
      } catch {
        notify(`Gagal membaca ${f.name}`, 'error')
      }
    }
    onAssets(next)
    setLoading(false)
  }

  return (
    <div className="space-y-3">
      <p className="text-xs leading-relaxed text-zinc-400">
        Upload gambar lalu panggil di naskah dengan namanya, misalnya{' '}
        <code className="rounded bg-zinc-800 px-1 text-sky-300">[img: dapur.jpg]</code>. Bisa juga dipakai untuk wallpaper
        notifikasi, story, dan balasan story. Gambar otomatis dikecilkan agar muat di penyimpanan browser.
      </p>
      <button
        type="button"
        onClick={() => fileRef.current?.click()}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault()
          add(e.dataTransfer.files)
        }}
        className="flex w-full flex-col items-center gap-1 rounded-xl border-2 border-dashed border-zinc-700 py-6 text-sm text-zinc-400 hover:border-violet-500 hover:text-zinc-200"
      >
        <ImagePlus size={22} />
        {loading ? 'Memproses…' : 'Klik atau seret gambar ke sini'}
      </button>
      <input ref={fileRef} type="file" accept="image/*" multiple className="hidden" onChange={(e) => {
        add(e.target.files)
        e.target.value = ''
      }} />
      {assets.length > 0 && <div className="text-[11px] text-zinc-500">{assets.length} gambar · ±{totalKb} KB</div>}
      <div className="grid grid-cols-2 gap-2">
        {assets.map((a) => (
          <div key={a.name} className="overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900">
            <img src={a.dataUrl} alt="" className="h-28 w-full object-cover" />
            <div className="flex items-center gap-1 p-1.5">
              <span className="min-w-0 flex-1 truncate text-xs text-zinc-300" title={a.name}>
                {a.name}
              </span>
              <button
                type="button"
                title="Sisipkan ke naskah"
                onClick={() => onInsert(`[img: ${a.name}]`)}
                className="rounded p-1 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100"
              >
                <Plus size={14} />
              </button>
              <button
                type="button"
                title="Salin nama"
                onClick={() => {
                  navigator.clipboard?.writeText(a.name).then(
                    () => notify(`"${a.name}" disalin`),
                    () => notify('Gagal menyalin', 'error'),
                  )
                }}
                className="rounded p-1 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100"
              >
                <Copy size={14} />
              </button>
              <button
                type="button"
                title="Hapus"
                onClick={() => onAssets(assets.filter((x) => x.name !== a.name))}
                className="rounded p-1 text-zinc-500 hover:bg-red-500/10 hover:text-red-400"
              >
                <Trash2 size={14} />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export function CharacterPanel(p: Props) {
  if (!p.open) return null
  const update = (id: string, c: Character) => p.onCharacters(p.characters.map((x) => (x.id === id ? c : x)))
  const registered = new Set(p.characters.map((c) => c.name.trim().toLowerCase()))
  // "Aku" punya kotak sendiri (pemilik HP), jadi tidak ikut daftar ini
  const autoNames = p.detectedNames.filter((n) => !registered.has(n.toLowerCase()) && !isSelfName(n))
  // Kartu "Aku" selalu paling atas
  const ordered = [...p.characters.filter((c) => c.self), ...p.characters.filter((c) => !c.self)]

  return (
    <div className="fixed inset-0 z-40 flex justify-end">
      <div className="absolute inset-0 bg-black/60" onClick={p.onClose} />
      <aside className="relative flex h-full w-full max-w-md flex-col border-l border-zinc-800 bg-zinc-950 shadow-2xl">
        <div className="flex items-center gap-2 border-b border-zinc-800 px-4 py-3">
          <div className="flex flex-1 gap-1 rounded-lg bg-zinc-900 p-0.5">
            {(['karakter', 'gambar'] as PanelTab[]).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => p.onTab(t)}
                className={cx(
                  'flex-1 rounded-md py-1.5 text-sm font-medium capitalize',
                  p.tab === t ? 'bg-zinc-700 text-white' : 'text-zinc-400 hover:text-zinc-200',
                )}
              >
                {t}
              </button>
            ))}
          </div>
          <button type="button" onClick={p.onClose} className="rounded-lg p-2 text-zinc-400 hover:bg-zinc-800" aria-label="Tutup">
            <X size={18} />
          </button>
        </div>

        <div className="thin-scroll flex-1 overflow-y-auto p-4">
          {p.tab === 'gambar' ? (
            <AssetsTab assets={p.assets} onAssets={p.onAssets} onInsert={p.onInsert} notify={p.notify} />
          ) : (
            <div className="space-y-3">
              <p className="text-xs leading-relaxed text-zinc-400">
                Klik foto atau seret foto ke kotaknya untuk memasang foto profil. Nama tampilan dipakai untuk mencocokkan
                nama di naskah (tidak peka huruf besar/kecil).
              </p>

              {autoNames.length > 0 && (
                <div className="rounded-xl border border-zinc-800 p-3">
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Ada di naskah, belum punya foto</h3>
                    <button
                      type="button"
                      onClick={() => p.onCharacters([...p.characters, ...autoNames.map(newCharacter)])}
                      className="shrink-0 text-xs text-violet-300 hover:text-violet-200"
                    >
                      Daftarkan semua
                    </button>
                  </div>
                  <ul className="space-y-1.5">
                    {autoNames.map((n) => (
                      <li key={n} className="flex items-center gap-2">
                        <PhotoButton subject={{ kind: 'character', name: n }} size={34} />
                        <span className="min-w-0 flex-1 truncate text-sm text-zinc-200">{n}</span>
                        <button
                          type="button"
                          onClick={() => p.onCharacters([...p.characters, newCharacter(n)])}
                          className="flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-xs text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100"
                          title="Daftarkan untuk mengedit username, warna, centang biru"
                        >
                          <UserPlus size={13} /> Daftarkan
                        </button>
                      </li>
                    ))}
                  </ul>
                  <p className="mt-2 text-[11px] text-zinc-500">Klik avatar untuk langsung pasang foto.</p>
                </div>
              )}

              {!p.characters.some((c) => c.self) && <SelfPrompt />}
              {ordered.map((c) => (
                <CharacterCard
                  key={c.id}
                  c={c}
                  onChange={(n) => update(c.id, n)}
                  onDelete={() => p.onCharacters(p.characters.filter((x) => x.id !== c.id))}
                />
              ))}
              <button
                type="button"
                onClick={() => p.onCharacters([...p.characters, newCharacter('Karakter Baru')])}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-zinc-700 py-3 text-sm text-zinc-300 hover:border-violet-500"
              >
                <Plus size={16} /> Tambah karakter
              </button>

              <ProjectBackup onExport={p.onExportProject} onImport={p.onImportProject} persistent={p.persistent} />
            </div>
          )}
        </div>
      </aside>
    </div>
  )
}
