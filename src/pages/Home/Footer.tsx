import { Link } from 'react-router-dom'
import { ArrowRight, BookOpen, PenLine } from 'lucide-react'
import { Logo, Reveal } from './ui'

export const README_URL = 'https://github.com/anomnr/au-generator#readme'

export function FinalCta() {
  return (
    <section aria-labelledby="cta-judul" className="px-4 pb-20 sm:px-6">
      <Reveal className="mx-auto max-w-6xl">
        <div className="relative overflow-hidden rounded-[32px] bg-gradient-to-br from-violet-600 via-fuchsia-600 to-pink-500 px-6 py-14 text-center text-white shadow-2xl shadow-violet-600/30 sm:px-12 sm:py-20">
          <div aria-hidden className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-white/15 blur-2xl" />
          <div aria-hidden className="pointer-events-none absolute -bottom-20 -left-10 h-72 w-72 rounded-full bg-amber-300/20 blur-3xl" />
          <h2 id="cta-judul" className="relative text-3xl font-extrabold tracking-tight text-balance sm:text-5xl">
            Siap bikin AU pertamamu?
          </h2>
          <p className="relative mx-auto mt-4 max-w-xl text-lg text-white/85 text-pretty">
            Tulis ceritanya sekarang. Screenshot-nya biar AU Generator yang bikinin.
          </p>
          <Link
            to="/editor"
            className="relative mt-8 inline-flex items-center gap-2 rounded-2xl bg-white px-7 py-4 text-base font-bold text-violet-700 shadow-xl transition hover:-translate-y-0.5 hover:bg-violet-50 motion-reduce:hover:translate-y-0"
          >
            Mulai Bikin <ArrowRight size={18} />
          </Link>
        </div>
      </Reveal>
    </section>
  )
}

export function Footer() {
  return (
    <footer className="border-t border-zinc-200 px-4 py-10 sm:px-6 dark:border-zinc-800">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Logo size={34} />
          <div>
            <p className="font-extrabold">AU Generator</p>
            <p className="text-sm text-zinc-500">© {new Date().getFullYear()} · Dibuat untuk konten fiksi</p>
          </div>
        </div>
        <nav aria-label="Tautan footer" className="flex flex-wrap gap-x-6 gap-y-2 text-sm font-medium text-zinc-600 dark:text-zinc-400">
          <Link to="/editor" className="inline-flex items-center gap-1.5 hover:text-violet-700 dark:hover:text-white">
            <PenLine size={15} /> Editor
          </Link>
          <a
            href={README_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 hover:text-violet-700 dark:hover:text-white"
          >
            <BookOpen size={15} /> Panduan lengkap (README)
          </a>
        </nav>
      </div>
    </footer>
  )
}
