import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react'
import { AlertTriangle, ChevronDown, Eye, FileText } from 'lucide-react'
import { collectNames, parseScript, screenIndexAtLine, type Screen } from '../parser'
import { SAMPLE_SCRIPT } from '../sample'
import { saveJSON, usePersistentState } from '../state/storage'
import { SCRIPT_UPDATED_KEY } from '../state/settings'
import { DEFAULT_SETTINGS, type Asset, type Character, type Settings } from '../state/types'
import { Editor, type EditorHandle } from '../components/Editor'
import { Toolbar } from '../components/Toolbar'
import { PreviewPane } from '../components/PreviewPane'
import { CharacterPanel, type PanelTab } from '../components/CharacterPanel'
import { RenderProvider } from '../screens/context'
import { collectExportNodes, exportAllAsZip, exportNodes } from '../export/exportImage'
import { cx } from '../lib/util'
import { EDITOR_META, useDocumentMeta } from '../lib/meta'
import { useSearchParams } from 'react-router-dom'
import { saveAs } from 'file-saver'
import { getTemplate, isPristineScript, type Template } from '../templates'
import { ConfirmDialog } from '../components/ConfirmDialog'

/**
 * Parameter URL khusus mode dev untuk pengecekan visual: ?only=chat,tweet&theme=dark&frame=1&tab=preview
 * Dibaca dari query biasa (/?only=chat#/editor) maupun query di hash (#/editor?only=chat).
 */
function readDevParams(): URLSearchParams | null {
  if (!import.meta.env.DEV) return null
  const p = new URLSearchParams(location.search)
  const q = location.hash.indexOf('?')
  if (q >= 0) new URLSearchParams(location.hash.slice(q + 1)).forEach((v, k) => p.set(k, v))
  return p
}

type Toast = { id: number; msg: string; type: 'info' | 'error' }

/** Pertahankan referensi objek layar yang isinya tidak berubah (mengurangi render ulang) */
function useStableScreens(screens: Screen[]): Screen[] {
  const prev = useRef<{ json: string; screen: Screen }[]>([])
  return useMemo(() => {
    const next = screens.map((s, i) => {
      const json = JSON.stringify(s)
      const old = prev.current[i]
      return old && old.json === json ? old : { json, screen: s }
    })
    prev.current = next
    return next.map((n) => n.screen)
  }, [screens])
}

function mergeSettings(s: Partial<Settings> | null | undefined): Settings {
  return {
    ...DEFAULT_SETTINGS,
    ...s,
    watermark: { ...DEFAULT_SETTINGS.watermark, ...(s?.watermark ?? {}) },
  }
}

export default function EditorPage() {
  const DEV_PARAMS = useMemo(readDevParams, [])
  useDocumentMeta(EDITOR_META)
  const [toasts, setToasts] = useState<Toast[]>([])
  const notify = useCallback((msg: string, type: 'info' | 'error' = 'info') => {
    const id = Date.now() + Math.random()
    setToasts((t) => [...t.filter((x) => x.msg !== msg), { id, msg, type }])
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), type === 'error' ? 6000 : 3500)
  }, [])
  const onStorageError = useCallback((m: string) => notify(m, 'error'), [notify])

  const [script, setScript] = usePersistentState<string>('script', SAMPLE_SCRIPT, onStorageError)
  const [characters, setCharacters] = usePersistentState<Character[]>('characters', [], onStorageError)
  const [assets, setAssets] = usePersistentState<Asset[]>('assets', [], onStorageError)
  const [rawSettings, setSettings] = usePersistentState<Settings>('settings', DEFAULT_SETTINGS, onStorageError)
  const settings = useMemo(() => {
    const s = mergeSettings(rawSettings)
    const t = DEV_PARAMS?.get('theme')
    if (t === 'dark' || t === 'light') s.theme = t
    if (DEV_PARAMS?.has('frame')) s.frame = DEV_PARAMS.get('frame') === '1'
    return s
  }, [rawSettings])

  // Catat waktu terakhir naskah diedit (dipakai kartu "Lanjutkan" di homepage)
  const lastScript = useRef(script)
  useEffect(() => {
    if (script === lastScript.current) return
    lastScript.current = script
    saveJSON(SCRIPT_UPDATED_KEY, Date.now())
  }, [script])

  const deferredScript = useDeferredValue(script)
  const parsed = useMemo(() => parseScript(deferredScript), [deferredScript])
  const stableScreens = useStableScreens(parsed.screens)
  const screens = useMemo(() => {
    const only = DEV_PARAMS?.get('only')?.split(',')
    return only ? stableScreens.filter((s) => only.includes(s.kind)) : stableScreens
  }, [stableScreens])
  const detectedNames = useMemo(() => collectNames(parsed.screens), [parsed.screens])

  const [activeIndex, setActiveIndex] = useState(0)
  const [scrollNonce, setScrollNonce] = useState(0)
  const [tab, setTab] = useState<'editor' | 'preview'>(DEV_PARAMS?.get('tab') === 'preview' ? 'preview' : 'editor')
  const [panel, setPanel] = useState<PanelTab | null>(null)
  const [busy, setBusy] = useState<string | null>(null)
  const [warningsOpen, setWarningsOpen] = useState(true)
  const editorRef = useRef<EditorHandle>(null)
  const lastCursorScreen = useRef(-1)

  useEffect(() => {
    if (activeIndex >= screens.length && screens.length) setActiveIndex(screens.length - 1)
  }, [screens.length, activeIndex])

  const onCursorLine = useCallback(
    (line: number) => {
      const idx = screenIndexAtLine(parsed.screens, line)
      if (idx >= 0 && idx !== lastCursorScreen.current) {
        lastCursorScreen.current = idx
        setActiveIndex(idx)
        setScrollNonce((n) => n + 1)
      }
    },
    [parsed.screens],
  )

  const onSelectScreen = useCallback(
    (i: number) => {
      setActiveIndex(i)
      lastCursorScreen.current = i
      // Di desktop, lompat ke baris naskah layar tsb
      if (window.matchMedia('(min-width: 768px)').matches) {
        const s = parsed.screens[i]
        if (s) editorRef.current?.jumpToLine(s.line)
      }
    },
    [parsed.screens],
  )

  const runExport = useCallback(
    async (fn: () => Promise<{ count: number; warning?: string }>, label: string) => {
      if (busy) return
      setBusy(label)
      try {
        const r = await fn()
        notify(r.count > 1 ? `${r.count} gambar berhasil dibuat` : 'Gambar berhasil dibuat')
        if (r.warning) notify(r.warning, 'error')
      } catch (err) {
        console.error(err)
        notify(`Ekspor gagal: ${(err as Error).message}`, 'error')
      } finally {
        setBusy(null)
      }
    },
    [busy, notify],
  )

  const downloadAll = () =>
    runExport(
      () => exportAllAsZip(settings.scale, (d, t) => setBusy(`Membuat ${d}/${t}…`)),
      'Menyiapkan…',
    )

  const downloadCurrent = () =>
    runExport(() => {
      const nodes = collectExportNodes().filter((n) => n.dataset.screen === String(activeIndex))
      return exportNodes(nodes, settings.scale)
    }, 'Membuat…')

  const downloadNode = useCallback(
    (node: HTMLElement) => runExport(() => exportNodes([node], settings.scale), 'Membuat…'),
    [runExport, settings.scale],
  )

  const loadSample = () => {
    if (script.trim() && script !== SAMPLE_SCRIPT && !window.confirm('Ganti naskah sekarang dengan contoh naskah?')) return
    setScript(SAMPLE_SCRIPT)
    setActiveIndex(0)
    notify('Contoh naskah dimuat')
  }

  // ---- Template dari URL: #/editor?template=<id> ----
  // Naskah milik user tidak pernah ditimpa tanpa konfirmasi.
  const [searchParams, setSearchParams] = useSearchParams()
  const templateId = searchParams.get('template')
  const [pendingTemplate, setPendingTemplate] = useState<Template | null>(null)

  const clearTemplateParam = useCallback(
    () =>
      setSearchParams(
        (p) => {
          const next = new URLSearchParams(p)
          next.delete('template')
          return next
        },
        { replace: true },
      ),
    [setSearchParams],
  )

  const applyTemplate = useCallback(
    (t: Template) => {
      setScript(t.script)
      setActiveIndex(0)
      notify(`Template "${t.title}" dimuat`)
    },
    [setScript, notify],
  )

  useEffect(() => {
    if (!templateId) return
    const t = getTemplate(templateId)
    if (!t) {
      notify('Template tidak ditemukan', 'error')
      clearTemplateParam()
      return
    }
    if (script === t.script) {
      clearTemplateParam()
    } else if (isPristineScript(script)) {
      applyTemplate(t)
      clearTemplateParam()
    } else {
      setPendingTemplate(t)
    }
    // Hanya saat parameter template berubah
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [templateId])

  const closeTemplateDialog = useCallback(() => {
    setPendingTemplate(null)
    clearTemplateParam()
  }, [clearTemplateParam])

  const downloadScriptTxt = () => {
    const stamp = new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-')
    saveAs(new Blob([script], { type: 'text/plain;charset=utf-8' }), `naskah-au-${stamp}.txt`)
  }

  const warnings = parsed.warnings

  return (
    <RenderProvider settings={settings} characters={characters} assets={assets}>
      <div className="flex h-full flex-col">
        <Toolbar
          settings={settings}
          onSettings={setSettings}
          onSample={loadSample}
          onCharacters={() => setPanel('karakter')}
          onAssets={() => setPanel('gambar')}
          onDownloadAll={downloadAll}
          onDownloadCurrent={downloadCurrent}
          busy={busy}
          screenCount={screens.length}
        />

        {/* Tab khusus HP */}
        <div className="flex shrink-0 border-b border-zinc-800 bg-zinc-900 md:hidden">
          {(
            [
              ['editor', 'Naskah', FileText],
              ['preview', 'Preview', Eye],
            ] as const
          ).map(([key, label, Icon]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={cx(
                'flex flex-1 items-center justify-center gap-1.5 border-b-2 py-2.5 text-sm font-medium',
                tab === key ? 'border-violet-500 text-white' : 'border-transparent text-zinc-400',
              )}
            >
              <Icon size={15} /> {label}
              {key === 'preview' && <span className="rounded-full bg-zinc-800 px-1.5 text-[10px]">{screens.length}</span>}
              {key === 'editor' && warnings.length > 0 && (
                <span className="rounded-full bg-red-500/20 px-1.5 text-[10px] text-red-300">{warnings.length}</span>
              )}
            </button>
          ))}
        </div>

        <main className="relative flex min-h-0 flex-1">
          <section
            className={cx(
              'flex min-w-0 flex-col border-zinc-800 md:w-[46%] md:max-w-[680px] md:border-r lg:w-[42%]',
              tab === 'editor' ? 'w-full' : 'hidden md:flex',
            )}
          >
            <div className="flex shrink-0 items-center justify-between border-b border-zinc-800 bg-zinc-900/60 px-3 py-1.5 text-xs text-zinc-500">
              <span className="font-medium text-zinc-300">Naskah</span>
              <span>
                {screens.length} layar · {script.split('\n').length} baris · tersimpan otomatis
              </span>
            </div>
            <div className="min-h-0 flex-1">
              <Editor ref={editorRef} value={script} onChange={setScript} warnings={warnings} onCursorLine={onCursorLine} />
            </div>
            {warnings.length > 0 && (
              <div className="shrink-0 border-t border-red-900/50 bg-red-950/30">
                <button
                  type="button"
                  onClick={() => setWarningsOpen((o) => !o)}
                  className="flex w-full items-center gap-2 px-3 py-1.5 text-xs font-medium text-red-300"
                >
                  <AlertTriangle size={13} /> {warnings.length} peringatan
                  <ChevronDown size={14} className={cx('ml-auto transition-transform', !warningsOpen && 'rotate-180')} />
                </button>
                {warningsOpen && (
                  <ul className="thin-scroll max-h-32 overflow-y-auto px-2 pb-2">
                    {warnings.map((w, i) => (
                      <li key={i}>
                        <button
                          type="button"
                          onClick={() => editorRef.current?.jumpToLine(w.line)}
                          className="flex w-full gap-2 rounded px-1.5 py-0.5 text-left text-xs text-red-200/80 hover:bg-red-500/10"
                        >
                          <span className="shrink-0 font-mono text-red-400">baris {w.line}</span>
                          <span>{w.message}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </section>

          {/* Preview tetap di-layout (digeser keluar layar) saat tab Naskah aktif di HP, agar ekspor tetap bisa */}
          <section
            className={cx(
              'thin-scroll min-w-0 flex-1 overflow-y-auto bg-zinc-950',
              tab === 'preview' ? 'w-full' : 'max-md:pointer-events-none max-md:fixed max-md:inset-0 max-md:-translate-x-[200vw]',
            )}
            style={{ backgroundImage: 'radial-gradient(#27272a 1px, transparent 1px)', backgroundSize: '22px 22px' }}
          >
            <PreviewPane
              screens={screens}
              activeIndex={activeIndex}
              scrollNonce={scrollNonce}
              onSelect={onSelectScreen}
              onDownload={downloadNode}
            />
          </section>
        </main>

        <CharacterPanel
          open={panel !== null}
          tab={panel ?? 'karakter'}
          onTab={setPanel}
          onClose={() => setPanel(null)}
          characters={characters}
          onCharacters={setCharacters}
          detectedNames={detectedNames}
          assets={assets}
          onAssets={setAssets}
          onInsert={(t) => {
            editorRef.current?.insertAtCursor(t)
            setPanel(null)
            setTab('editor')
          }}
          notify={notify}
        />

        <ConfirmDialog
          open={pendingTemplate !== null}
          title="Ganti naskah sekarang dengan template ini?"
          onCancel={closeTemplateDialog}
          actions={[
            {
              label: 'Ganti',
              variant: 'danger',
              onClick: () => {
                if (pendingTemplate) applyTemplate(pendingTemplate)
                closeTemplateDialog()
              },
            },
            {
              label: 'Simpan naskah lama dulu (download .txt)',
              variant: 'primary',
              onClick: () => {
                downloadScriptTxt()
                if (pendingTemplate) applyTemplate(pendingTemplate)
                closeTemplateDialog()
              },
            },
            { label: 'Batal', onClick: closeTemplateDialog, autoFocus: true },
          ]}
        >
          Naskah lama akan ditimpa.
          {pendingTemplate && (
            <>
              {' '}
              Template: <b className="text-zinc-200">{pendingTemplate.title}</b>.
            </>
          )}
        </ConfirmDialog>

        <div className="pointer-events-none fixed inset-x-0 bottom-4 z-50 flex flex-col items-center gap-2 px-4">
          {toasts.map((t) => (
            <div
              key={t.id}
              className={cx(
                'pointer-events-auto max-w-md rounded-xl px-4 py-2.5 text-sm shadow-2xl',
                t.type === 'error' ? 'bg-red-600 text-white' : 'bg-zinc-100 text-zinc-900',
              )}
            >
              {t.msg}
            </div>
          ))}
        </div>
      </div>
    </RenderProvider>
  )
}
