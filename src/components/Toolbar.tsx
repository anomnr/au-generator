import { useEffect, useRef, useState, type ReactNode } from 'react'
import {
  BookOpen,
  Download,
  FileArchive,
  Image as ImageIcon,
  Loader2,
  Moon,
  Settings2,
  Smartphone,
  Sun,
  Users,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import type { Settings, WatermarkPosition } from '../state/types'
import { cx } from '../lib/util'

interface ToolbarProps {
  settings: Settings
  onSettings: (s: Settings) => void
  onSample: () => void
  onCharacters: () => void
  onAssets: () => void
  onDownloadAll: () => void
  onDownloadCurrent: () => void
  busy: string | null
  screenCount: number
}

function Segmented<T extends string | number>({
  value,
  options,
  onChange,
  label,
}: {
  value: T
  options: { value: T; label: ReactNode; title?: string }[]
  onChange: (v: T) => void
  label: string
}) {
  return (
    <div role="group" aria-label={label} className="flex shrink-0 rounded-lg bg-zinc-800 p-0.5">
      {options.map((o) => (
        <button
          key={String(o.value)}
          type="button"
          title={o.title}
          onClick={() => onChange(o.value)}
          className={cx(
            'flex h-7 items-center gap-1 rounded-md px-2 text-xs font-medium transition-colors',
            value === o.value ? 'bg-zinc-600 text-white shadow' : 'text-zinc-400 hover:text-zinc-200',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

const btn =
  'flex h-8 shrink-0 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium transition-colors disabled:opacity-50'

function WatermarkSettings({ settings, onSettings }: { settings: Settings; onSettings: (s: Settings) => void }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const close = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [open])
  const wm = settings.watermark
  const setWm = (patch: Partial<Settings['watermark']>) => onSettings({ ...settings, watermark: { ...wm, ...patch } })
  const positions: { v: WatermarkPosition; l: string }[] = [
    { v: 'top-left', l: 'Kiri atas' },
    { v: 'top-right', l: 'Kanan atas' },
    { v: 'bottom-left', l: 'Kiri bawah' },
    { v: 'bottom-right', l: 'Kanan bawah' },
  ]
  return (
    <div className="relative shrink-0" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className={cx(btn, 'bg-zinc-800 text-zinc-200 hover:bg-zinc-700', open && 'bg-zinc-700')}
        title="Pengaturan watermark"
      >
        <Settings2 size={15} /> <span className="hidden lg:inline">Watermark</span>
      </button>
      {open && (
        <div className="fixed left-2 right-2 top-14 z-50 rounded-xl border border-zinc-700 bg-zinc-900 p-4 shadow-2xl sm:absolute sm:left-auto sm:right-0 sm:top-10 sm:w-72">
          <label className="flex items-center justify-between gap-2 text-sm font-medium text-zinc-200">
            Tampilkan watermark
            <input
              type="checkbox"
              checked={wm.enabled}
              onChange={(e) => setWm({ enabled: e.target.checked })}
              className="h-4 w-4 accent-violet-500"
            />
          </label>
          <label className="mt-3 block text-xs text-zinc-400">
            Teks
            <input
              value={wm.text}
              onChange={(e) => setWm({ text: e.target.value })}
              placeholder="@usernamekamu"
              maxLength={40}
              className="mt-1 w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 outline-none focus:border-violet-500"
            />
          </label>
          <div className="mt-3 text-xs text-zinc-400">Posisi</div>
          <div className="mt-1 grid grid-cols-2 gap-1.5">
            {positions.map((p) => (
              <button
                key={p.v}
                type="button"
                onClick={() => setWm({ position: p.v })}
                className={cx(
                  'rounded-lg px-2 py-1.5 text-xs',
                  wm.position === p.v ? 'bg-violet-600 text-white' : 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700',
                )}
              >
                {p.l}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

export function Toolbar(p: ToolbarProps) {
  const { settings, onSettings } = p
  return (
    <header className="relative z-30 flex shrink-0 flex-wrap items-center gap-2 border-b border-zinc-800 bg-zinc-900/95 px-3 py-2 backdrop-blur">
      <Link to="/" className="mr-1 flex shrink-0 items-center gap-2 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-400" title="Kembali ke beranda" aria-label="AU Generator — kembali ke beranda">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-violet-500 to-fuchsia-500 text-[11px] font-black text-white">
          AU
        </div>
        <div className="leading-tight md:hidden xl:block">
          <div className="text-sm font-semibold text-white">AU Generator</div>
          <div className="text-[10px] text-zinc-500">screenshot fiksi untuk X</div>
        </div>
      </Link>

      <div className="thin-scroll order-last -mx-3 flex w-[calc(100%+1.5rem)] min-w-0 items-center gap-2 overflow-x-auto px-3 py-0.5 md:order-none md:mx-0 md:w-auto md:flex-1 md:px-0">
        <button type="button" onClick={p.onSample} className={cx(btn, 'bg-zinc-800 text-zinc-200 hover:bg-zinc-700')}>
          <BookOpen size={15} /> <span>Contoh Naskah</span>
        </button>
        <button type="button" onClick={p.onCharacters} className={cx(btn, 'bg-zinc-800 text-zinc-200 hover:bg-zinc-700')}>
          <Users size={15} /> <span>Karakter</span>
        </button>
        <button type="button" onClick={p.onAssets} className={cx(btn, 'bg-zinc-800 text-zinc-200 hover:bg-zinc-700')}>
          <ImageIcon size={15} /> <span>Gambar</span>
        </button>

        <div className="mx-1 h-6 w-px shrink-0 bg-zinc-700" />

        <Segmented
          label="Tema"
          value={settings.theme}
          onChange={(theme) => onSettings({ ...settings, theme })}
          options={[
            { value: 'light', label: <Sun size={14} />, title: 'Tema terang' },
            { value: 'dark', label: <Moon size={14} />, title: 'Tema gelap' },
          ]}
        />
        <Segmented
          label="Ukuran ekspor"
          value={settings.scale}
          onChange={(scale) => onSettings({ ...settings, scale })}
          options={[1, 2, 3].map((v) => ({
            value: v as 1 | 2 | 3,
            label: `${v}x`,
            title: `Ekspor ${390 * v}×${844 * v}px`,
          }))}
        />
        <button
          type="button"
          onClick={() => onSettings({ ...settings, frame: !settings.frame })}
          className={cx(
            btn,
            settings.frame ? 'bg-violet-600 text-white hover:bg-violet-500' : 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700',
          )}
          aria-pressed={settings.frame}
          title="Tampilkan frame HP"
        >
          <Smartphone size={15} /> <span>Frame</span>
        </button>
        <WatermarkSettings settings={settings} onSettings={onSettings} />
      </div>

      <div className="ml-auto flex shrink-0 items-center gap-2">
        <button
          type="button"
          onClick={p.onDownloadCurrent}
          disabled={!!p.busy || !p.screenCount}
          className={cx(btn, 'bg-zinc-800 text-zinc-100 hover:bg-zinc-700')}
          title="Download layar yang sedang dipilih"
        >
          <Download size={15} /> <span className="hidden sm:inline">Download layar ini</span>
        </button>
        <button
          type="button"
          data-onboarding="download"
          onClick={p.onDownloadAll}
          disabled={!!p.busy || !p.screenCount}
          className={cx(btn, 'bg-violet-600 text-white hover:bg-violet-500')}
          title="Download semua layar dalam satu file .zip"
        >
          {p.busy ? <Loader2 size={15} className="animate-spin" /> : <FileArchive size={15} />}
          <span className="hidden sm:inline">{p.busy ?? 'Download Semua (.zip)'}</span>
          <span className="sm:hidden">{p.busy ?? '.zip'}</span>
        </button>
      </div>
    </header>
  )
}
