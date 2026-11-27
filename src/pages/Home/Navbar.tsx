import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Menu, Moon, PenLine, Sun, X } from 'lucide-react'
import type { ThemeName } from '../../parser'
import { cx } from '../../lib/util'
import { Logo, scrollToId } from './ui'

export const NAV_LINKS = [
  { id: 'fitur', label: 'Fitur' },
  { id: 'cara-pakai', label: 'Cara Pakai' },
  { id: 'template', label: 'Template' },
  { id: 'faq', label: 'FAQ' },
]

export function ThemeToggle({ theme, onToggle }: { theme: ThemeName; onToggle: () => void }) {
  const dark = theme === 'dark'
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={dark ? 'Ganti ke tema terang' : 'Ganti ke tema gelap'}
      title={dark ? 'Tema terang' : 'Tema gelap'}
      className="flex h-10 w-10 items-center justify-center rounded-xl text-zinc-600 transition hover:bg-zinc-200/70 hover:text-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-white"
    >
      {dark ? <Sun size={19} /> : <Moon size={19} />}
    </button>
  )
}

export function Navbar({ theme, onToggleTheme }: { theme: ThemeName; onToggleTheme: () => void }) {
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8)
    on()
    window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  const go = (id: string) => {
    setOpen(false)
    scrollToId(id)
  }

  return (
    <header
      className={cx(
        'sticky top-0 z-40 border-b backdrop-blur-xl transition-colors',
        scrolled || open
          ? 'border-zinc-200/80 bg-white/85 dark:border-zinc-800/80 dark:bg-zinc-950/85'
          : 'border-transparent bg-white/40 dark:bg-zinc-950/30',
      )}
    >
      <nav aria-label="Navigasi utama" className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4 sm:px-6">
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          className="flex items-center gap-2.5 rounded-lg"
          aria-label="AU Generator — ke atas"
        >
          <Logo size={34} />
          <span className="text-[17px] font-extrabold tracking-tight">AU Generator</span>
        </button>

        <ul className="ml-6 hidden items-center gap-1 md:flex">
          {NAV_LINKS.map((l) => (
            <li key={l.id}>
              <button
                type="button"
                onClick={() => go(l.id)}
                className="rounded-lg px-3 py-2 text-sm font-medium text-zinc-600 transition hover:bg-zinc-200/60 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800/70 dark:hover:text-white"
              >
                {l.label}
              </button>
            </li>
          ))}
        </ul>

        <div className="ml-auto flex items-center gap-1.5">
          <ThemeToggle theme={theme} onToggle={onToggleTheme} />
          <Link
            to="/editor"
            className="hidden items-center gap-1.5 rounded-xl bg-zinc-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-700 sm:inline-flex dark:bg-white dark:text-zinc-900 dark:hover:bg-violet-200"
          >
            <PenLine size={15} /> Buka Editor
          </Link>
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            aria-controls="menu-hp"
            aria-label={open ? 'Tutup menu' : 'Buka menu'}
            className="flex h-10 w-10 items-center justify-center rounded-xl text-zinc-700 hover:bg-zinc-200/70 md:hidden dark:text-zinc-200 dark:hover:bg-zinc-800"
          >
            {open ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </nav>

      {open && (
        <div id="menu-hp" className="border-t border-zinc-200 px-4 pb-4 pt-2 md:hidden dark:border-zinc-800">
          <ul className="flex flex-col">
            {NAV_LINKS.map((l) => (
              <li key={l.id}>
                <button
                  type="button"
                  onClick={() => go(l.id)}
                  className="w-full rounded-xl px-3 py-3 text-left text-base font-medium text-zinc-700 hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-zinc-900"
                >
                  {l.label}
                </button>
              </li>
            ))}
          </ul>
          <Link
            to="/editor"
            className="mt-2 flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-500 py-3 font-bold text-white"
          >
            <PenLine size={16} /> Buka Editor
          </Link>
        </div>
      )}
    </header>
  )
}
