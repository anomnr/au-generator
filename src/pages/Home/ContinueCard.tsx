import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Clock, FileText, Layers } from 'lucide-react'
import { parseScript } from '../../parser'
import { loadJSON } from '../../state/storage'
import { SCRIPT_UPDATED_KEY } from '../../state/settings'
import { scriptTitle, timeAgo } from '../../lib/scriptInfo'
import { Reveal } from './ui'

/** Muncul hanya kalau sudah ada naskah tersimpan di browser */
export function ContinueCard() {
  const data = useMemo(() => {
    const script = loadJSON<string | null>('script', null)
    if (typeof script !== 'string' || !script.trim()) return null
    const updated = loadJSON<number | null>(SCRIPT_UPDATED_KEY, null)
    return {
      title: scriptTitle(script),
      screens: parseScript(script).screens.length,
      updated: typeof updated === 'number' ? updated : null,
    }
  }, [])
  if (!data) return null

  return (
    <section aria-labelledby="lanjutkan-judul" className="px-4 sm:px-6">
      <Reveal className="mx-auto max-w-3xl">
        <div className="flex flex-col gap-4 rounded-3xl border border-violet-200 bg-gradient-to-r from-violet-50 to-fuchsia-50 p-5 shadow-sm sm:flex-row sm:items-center sm:p-6 dark:border-violet-500/30 dark:from-violet-950/50 dark:to-fuchsia-950/30">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white text-violet-600 shadow-sm dark:bg-zinc-900 dark:text-violet-300">
            <FileText size={22} />
          </div>
          <div className="min-w-0 flex-1">
            <h2 id="lanjutkan-judul" className="text-xs font-bold uppercase tracking-wider text-violet-700 dark:text-violet-300">
              Lanjutkan AU terakhir kamu
            </h2>
            <p className="mt-1 truncate text-lg font-bold" title={data.title}>
              {data.title}
            </p>
            <p className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-zinc-600 dark:text-zinc-400">
              <span className="inline-flex items-center gap-1.5">
                <Layers size={14} /> {data.screens} layar
              </span>
              {data.updated && (
                <span className="inline-flex items-center gap-1.5">
                  <Clock size={14} /> diedit {timeAgo(data.updated)}
                </span>
              )}
            </p>
          </div>
          <Link
            to="/editor"
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-2xl bg-zinc-900 px-5 py-3 font-bold text-white transition hover:bg-violet-700 dark:bg-white dark:text-zinc-900 dark:hover:bg-violet-200"
          >
            Lanjutkan <ArrowRight size={17} />
          </Link>
        </div>
      </Reveal>
    </section>
  )
}
