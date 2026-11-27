import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { AlertTriangle, ChevronDown, Eye, FileText, LayoutList, Redo2, Undo2 } from 'lucide-react'
import { collectNames, DEFAULT_CLOCK, parseScript, screenIndexAtLine, type Screen } from '../parser'
import { SAMPLE_SCRIPT } from '../sample'
import { saveJSON, usePersistentState } from '../state/storage'
import { SCRIPT_UPDATED_KEY } from '../state/settings'
import { DEFAULT_SETTINGS, type Character, type Settings } from '../state/types'
import { Editor, type EditorHandle } from '../components/Editor'
import { Toolbar } from '../components/Toolbar'
import { PreviewPane } from '../components/PreviewPane'
import { CharacterPanel, type PanelTab } from '../components/CharacterPanel'
import { PhotoActionsContext, RenderProvider, type PhotoTarget } from '../screens/context'
import { collectExportNodes, exportAllAsZip, exportNodes } from '../export/exportImage'
import { cx } from '../lib/util'
import { EDITOR_META, useDocumentMeta } from '../lib/meta'
import { useSearchParams } from 'react-router-dom'
import { saveAs } from 'file-saver'
import { getTemplate, isPristineScript, type Template } from '../templates'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { VisualEditor } from '../visual/VisualEditor'
import { VisualContext, type ToastAction, type VisualEnv } from '../visual/context'
import { firstDiff, useScriptHistory } from '../visual/history'
import { replaceScreen } from '../visual/scriptOps'
import { PhotoProvider, usePhotoApi, type PhotoSubject } from '../photos/PhotoProvider'
import { useImageLibrary } from '../state/useImageLibrary'
import { ensureImageStore, saveImage, storageErrorMessage } from '../state/imageStore'
import { allStored, isStoredRef, storedId, whenStoredReady } from '../lib/imageCache'
import { buildProjectZip, ProjectError, projectFileName, readProjectZip, type ProjectData } from '../state/project'

/** Avatar di preview → menu ganti foto (butuh PhotoProvider di atasnya) */
function PreviewPhotoBridge({
  groupSubject,
  children,
}: {
  groupSubject: (screenIndex: number) => PhotoSubject | null
  children: ReactNode
}) {
  const api = usePhotoApi()
  const open = useCallback(
    (target: PhotoTarget, anchor: HTMLElement) => {
      if (!api) return
      const subject: PhotoSubject | null =
        target.type === 'group' ? groupSubject(target.screenIndex) : { kind: 'character', name: target.name }
      if (subject) api.openMenu(subject, anchor)
    },
    [api, groupSubject],
  )
  return <PhotoActionsContext.Provider value={api ? open : null}>{children}</PhotoActionsContext.Provider>
}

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

type Toast = { id: number; msg: string; type: 'info' | 'error'; action?: ToastAction }
type EditorMode = 'visual' | 'text'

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
  const notify = useCallback((msg: string, type: 'info' | 'error' = 'info', action?: ToastAction) => {
    const id = Date.now() + Math.random()
    setToasts((t) => [...t.filter((x) => x.msg !== msg), { id, msg, type, action }])
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), action ? 7000 : type === 'error' ? 6000 : 3500)
  }, [])
  const onStorageError = useCallback((m: string) => notify(m, 'error'), [notify])

  const [script, setScript] = usePersistentState<string>('script', SAMPLE_SCRIPT, onStorageError)
  // Semua perubahan naskah (Mode Visual & Mode Naskah) lewat riwayat undo/redo yang sama
  const history = useScriptHistory(script, setScript)
  const updateScript = history.update
  // Mode terakhir disimpan; pengunjung baru mulai dari Mode Visual
  const [mode, setMode] = usePersistentState<EditorMode>('editor-mode', 'visual', onStorageError)
  const [characters, setCharacters] = usePersistentState<Character[]>('characters', [], onStorageError)
  // Gambar (panel Gambar) & foto profil disimpan di IndexedDB, bukan localStorage
  const { assets, setAssets, persistent } = useImageLibrary(setCharacters, onStorageError)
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

  // Mode Visual butuh hasil parse yang selalu sinkron dengan teks terbaru
  const liveParsed = useMemo(() => parseScript(script), [script])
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
  // HP: panel kiri (Visual/Naskah) atau Preview
  const [tab, setTab] = useState<'left' | 'preview'>(DEV_PARAMS?.get('tab') === 'preview' ? 'preview' : 'left')
  const [focusNonce, setFocusNonce] = useState(0)
  const pendingJump = useRef<number | null>(null)

  // ---- Undo / Redo (Ctrl+Z, Ctrl+Shift+Z / Ctrl+Y) — berlaku di Mode Visual & Mode Naskah
  const scriptRef = useRef(script)
  scriptRef.current = script
  const doHistory = useCallback(
    (kind: 'undo' | 'redo') => {
      const active = document.activeElement as HTMLElement | null
      const inScript = active?.getAttribute('aria-label') === 'Editor naskah'
      // Kolom form Mode Visual: kirim dulu isinya (blur) supaya masuk riwayat
      if (active && !inScript && (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA')) active.blur()
      const before = scriptRef.current
      const result = kind === 'undo' ? history.undo() : history.redo()
      if (result === null) {
        notify(kind === 'undo' ? 'Tidak ada yang bisa diurungkan' : 'Tidak ada yang bisa diulang')
        return
      }
      if (inScript) editorRef.current?.setCaret(firstDiff(before, result))
    },
    [history, notify],
  )
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.altKey) return
      const k = e.key.toLowerCase()
      const undo = k === 'z' && !e.shiftKey
      const redo = (k === 'z' && e.shiftKey) || k === 'y'
      if (!undo && !redo) return
      // Kotak ketik composer belum jadi bagian naskah → pakai undo bawaan browser
      if ((e.target as HTMLElement | null)?.closest?.('[data-native-undo]')) return
      e.preventDefault()
      doHistory(undo ? 'undo' : 'redo')
    }
    document.addEventListener('keydown', onKey, true)
    return () => document.removeEventListener('keydown', onKey, true)
  }, [doHistory])

  // ---- HP: tinggi area kerja mengikuti layar yang terlihat (keyboard terbuka)
  useEffect(() => {
    const vv = window.visualViewport
    if (!vv) return
    const root = document.documentElement
    const on = () => root.style.setProperty('--app-h', `${Math.round(vv.height)}px`)
    on()
    vv.addEventListener('resize', on)
    return () => {
      vv.removeEventListener('resize', on)
      root.style.removeProperty('--app-h')
    }
  }, [])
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
      // Mode Visual: buka kartu layar tsb
      if (mode === 'visual') {
        setFocusNonce((n) => n + 1)
        return
      }
      // Mode Naskah di desktop: lompat ke baris naskah layar tsb
      if (window.matchMedia('(min-width: 768px)').matches) {
        const s = parsed.screens[i]
        if (s) editorRef.current?.jumpToLine(s.line)
      }
    },
    [parsed.screens, mode],
  )

  // Pilih layar dari kartu Mode Visual → preview ikut menggulir
  const onVisualActivate = useCallback((i: number) => {
    setActiveIndex(i)
    lastCursorScreen.current = i
    setScrollNonce((n) => n + 1)
  }, [])

  // Banner peringatan di Mode Visual → pindah ke Mode Naskah & lompat ke baris pertama
  const showWarnings = useCallback(() => {
    pendingJump.current = liveParsed.warnings[0]?.line ?? null
    setMode('text')
    setTab('left')
  }, [liveParsed.warnings, setMode])
  useEffect(() => {
    if (mode !== 'text' || pendingJump.current === null) return
    const line = pendingJump.current
    pendingJump.current = null
    const t = setTimeout(() => editorRef.current?.jumpToLine(line), 60)
    return () => clearTimeout(t)
  }, [mode])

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
    updateScript(SAMPLE_SCRIPT)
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
      updateScript(t.script)
      setActiveIndex(0)
      notify(`Template "${t.title}" dimuat`)
    },
    [updateScript, notify],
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

  // ---- Foto grup dari preview: ubah opsi "foto:" di header layar chat ----
  const groupSubject = useCallback(
    (i: number): PhotoSubject | null => {
      const s = parseScript(scriptRef.current).screens[i]
      if (!s || s.kind !== 'chat') return null
      return {
        kind: 'group',
        title: s.title,
        photo: s.photo,
        apply: (photo) => {
          const cur = parseScript(scriptRef.current).screens[i]
          if (cur?.kind === 'chat') updateScript(replaceScreen(scriptRef.current, i, { ...cur, photo }))
        },
      }
    },
    [updateScript],
  )

  // ---- Ekspor / impor proyek (.zip) ----
  const exportProject = async () => {
    try {
      await whenStoredReady()
      const data: ProjectData = {
        script,
        characters,
        assets,
        images: Object.fromEntries(allStored()),
        settings: rawSettings,
      }
      const bytes = await buildProjectZip(data)
      saveAs(new Blob([bytes as BlobPart], { type: 'application/zip' }), projectFileName(script))
      notify('Proyek diekspor. Simpan file .zip-nya baik-baik')
    } catch (err) {
      console.error(err)
      notify('Ekspor proyek gagal: ' + (err as Error).message, 'error')
    }
  }
  const [pendingImport, setPendingImport] = useState<ProjectData | null>(null)
  const readImport = async (file: File) => {
    try {
      setPendingImport(await readProjectZip(file))
    } catch (err) {
      notify(err instanceof ProjectError ? err.message : 'File proyek tidak bisa dibaca', 'error')
    }
  }
  const applyImport = async (data: ProjectData) => {
    try {
      const st = await ensureImageStore()
      const refs = new Map<string, string>()
      for (const [id, url] of Object.entries(data.images)) refs.set(id, st.persistent ? await saveImage(url) : url)
      const chars = data.characters.map((c) => (isStoredRef(c.avatar) ? { ...c, avatar: refs.get(storedId(c.avatar!)) } : c))
      setAssets(data.assets)
      setCharacters(chars)
      if (data.settings) setSettings(mergeSettings(data.settings))
      updateScript(data.script)
      setActiveIndex(0)
      const n = parseScript(data.script).screens.length
      notify(`Proyek diimpor: ${n} layar, ${chars.length} karakter, ${refs.size + data.assets.length} gambar`)
    } catch (err) {
      console.error(err)
      notify(storageErrorMessage(err), 'error')
    }
  }

  const visualEnv = useMemo<VisualEnv>(
    () => ({
      characters,
      setCharacters,
      assets,
      setAssets,
      notify,
      names: [...new Set([...characters.map((c) => c.name), ...detectedNames])],
      clock: liveParsed.screens[liveParsed.screens.length - 1]?.clock ?? DEFAULT_CLOCK,
    }),
    [characters, setCharacters, assets, setAssets, notify, detectedNames, liveParsed.screens],
  )

  return (
    <RenderProvider settings={settings} characters={characters} assets={assets}>
      <PhotoProvider characters={characters} setCharacters={setCharacters} setAssets={setAssets} notify={notify}>
      <div className="flex h-full flex-col" style={{ height: 'var(--app-h, 100%)' }}>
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
              ['visual', 'Visual', LayoutList],
              ['text', 'Naskah', FileText],
              ['preview', 'Preview', Eye],
            ] as const
          ).map(([key, label, Icon]) => {
            const selected = key === 'preview' ? tab === 'preview' : tab === 'left' && mode === key
            return (
              <button
                key={key}
                type="button"
                aria-pressed={selected}
                onClick={() => {
                  if (key === 'preview') setTab('preview')
                  else {
                    setMode(key)
                    setTab('left')
                  }
                }}
                className={cx(
                  'flex flex-1 items-center justify-center gap-1.5 border-b-2 py-2.5 text-sm font-medium',
                  selected ? 'border-violet-500 text-white' : 'border-transparent text-zinc-400',
                )}
              >
                <Icon size={15} /> {label}
                {key === 'preview' && <span className="rounded-full bg-zinc-800 px-1.5 text-[10px]">{screens.length}</span>}
                {key === 'text' && warnings.length > 0 && (
                  <span className="rounded-full bg-red-500/20 px-1.5 text-[10px] text-red-300">{warnings.length}</span>
                )}
              </button>
            )
          })}
        </div>

        <main className="relative flex min-h-0 flex-1">
          <section
            className={cx(
              'flex min-w-0 flex-col border-zinc-800 md:w-[46%] md:max-w-[680px] md:border-r lg:w-[42%]',
              tab === 'left' ? 'w-full' : 'hidden md:flex',
            )}
          >
            <div className="flex shrink-0 items-center justify-between gap-2 border-b border-zinc-800 bg-zinc-900/60 px-2 py-1 text-xs text-zinc-500">
              <div role="tablist" aria-label="Mode editor" className="hidden rounded-lg bg-zinc-800 p-0.5 md:flex">
                {(
                  [
                    ['visual', 'Visual', LayoutList],
                    ['text', 'Naskah', FileText],
                  ] as const
                ).map(([key, label, Icon]) => (
                  <button
                    key={key}
                    type="button"
                    role="tab"
                    aria-selected={mode === key}
                    onClick={() => setMode(key)}
                    title={key === 'visual' ? 'Edit lewat form & composer chat' : 'Edit teks naskah langsung'}
                    className={cx(
                      'flex items-center gap-1.5 rounded-md px-3 py-1 text-xs font-semibold transition-colors',
                      mode === key ? 'bg-zinc-600 text-white shadow' : 'text-zinc-400 hover:text-zinc-200',
                    )}
                  >
                    <Icon size={13} /> {label}
                  </button>
                ))}
              </div>
              <div className="flex items-center">
                <button
                  type="button"
                  onClick={() => doHistory('undo')}
                  disabled={!history.canUndo}
                  title="Urungkan (Ctrl+Z)"
                  aria-label="Urungkan"
                  className="flex h-7 w-7 items-center justify-center rounded-md text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100 disabled:opacity-30"
                >
                  <Undo2 size={15} />
                </button>
                <button
                  type="button"
                  onClick={() => doHistory('redo')}
                  disabled={!history.canRedo}
                  title="Ulangi (Ctrl+Shift+Z)"
                  aria-label="Ulangi"
                  className="flex h-7 w-7 items-center justify-center rounded-md text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100 disabled:opacity-30"
                >
                  <Redo2 size={15} />
                </button>
              </div>
              <span className="ml-auto truncate py-0.5">
                {screens.length} layar · {script.split('\n').length} baris · tersimpan otomatis
              </span>
            </div>
            <div className="min-h-0 flex-1">
              {mode === 'visual' ? (
                <VisualContext.Provider value={visualEnv}>
                  <VisualEditor
                    script={script}
                    parsed={liveParsed}
                    onChange={updateScript}
                    activeIndex={activeIndex}
                    onActivate={onVisualActivate}
                    focusNonce={focusNonce}
                    onShowWarnings={showWarnings}
                  />
                </VisualContext.Provider>
              ) : (
                <Editor
                  ref={editorRef}
                  value={script}
                  onChange={(v) => updateScript(v, 'ketik')}
                  warnings={warnings}
                  onCursorLine={onCursorLine}
                />
              )}
            </div>
            {mode === 'text' && warnings.length > 0 && (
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
            <PreviewPhotoBridge groupSubject={groupSubject}>
              <PreviewPane
                screens={screens}
                activeIndex={activeIndex}
                scrollNonce={scrollNonce}
                onSelect={onSelectScreen}
                onDownload={downloadNode}
              />
            </PreviewPhotoBridge>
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
            setMode('text')
            setTab('left')
          }}
          notify={notify}
          onExportProject={exportProject}
          onImportProject={readImport}
          persistent={persistent}
        />

        <ConfirmDialog
          open={pendingImport !== null}
          title="Impor proyek ini?"
          onCancel={() => setPendingImport(null)}
          actions={[
            {
              label: 'Impor',
              variant: 'danger',
              onClick: () => {
                if (pendingImport) applyImport(pendingImport)
                setPendingImport(null)
              },
            },
            {
              label: 'Ekspor proyek sekarang dulu, lalu impor',
              variant: 'primary',
              onClick: async () => {
                const data = pendingImport
                setPendingImport(null)
                await exportProject()
                if (data) applyImport(data)
              },
            },
            { label: 'Batal', onClick: () => setPendingImport(null), autoFocus: true },
          ]}
        >
          Naskah, karakter, foto, dan gambar sekarang akan diganti isi file ini
          {pendingImport && (
            <>
              {' '}
              ({parseScript(pendingImport.script).screens.length} layar, {pendingImport.characters.length} karakter,{' '}
              {Object.keys(pendingImport.images).length + pendingImport.assets.length} gambar)
            </>
          )}
          . Naskah lama masih bisa dikembalikan dengan Urungkan, tapi karakter &amp; gambar tidak.
        </ConfirmDialog>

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

        <div className="pointer-events-none fixed inset-x-0 bottom-4 z-[90] flex flex-col items-center gap-2 px-4">
          {toasts.map((t) => (
            <div
              key={t.id}
              className={cx(
                'pointer-events-auto max-w-md rounded-xl px-4 py-2.5 text-sm shadow-2xl',
                t.type === 'error' ? 'bg-red-600 text-white' : 'bg-zinc-100 text-zinc-900',
              )}
            >
              <span>{t.msg}</span>
              {t.action && (
                <button
                  type="button"
                  onClick={() => {
                    t.action?.onClick()
                    setToasts((all) => all.filter((x) => x.id !== t.id))
                  }}
                  className="ml-3 rounded-lg bg-zinc-900/10 px-2 py-0.5 font-semibold underline-offset-2 hover:underline"
                >
                  {t.action.label}
                </button>
              )}
            </div>
          ))}
        </div>
      </div>
      </PhotoProvider>
    </RenderProvider>
  )
}
