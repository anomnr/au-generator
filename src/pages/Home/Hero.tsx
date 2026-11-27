import { Link } from 'react-router-dom'
import { ArrowRight, Check, Sparkles } from 'lucide-react'
import type { ThemeName } from '../../parser'
import { LiveDemo } from './LiveDemo'
import { btnPrimary, btnSecondary } from './ui'

export function Hero({ theme }: { theme: ThemeName }) {
  return (
    <section aria-labelledby="hero-judul" className="relative overflow-hidden px-4 pb-16 pt-10 sm:px-6 sm:pt-16 lg:pb-24">
      {/* gradasi latar */}
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -left-32 -top-24 h-[420px] w-[420px] rounded-full bg-violet-500/25 blur-3xl dark:bg-violet-600/25" />
        <div className="absolute -right-24 top-40 h-[380px] w-[380px] rounded-full bg-fuchsia-400/25 blur-3xl dark:bg-fuchsia-600/20" />
      </div>

      <div className="mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-[1.05fr_1fr]">
        <div className="text-center lg:text-left">
          <p className="inline-flex items-center gap-1.5 rounded-full border border-violet-300/60 bg-violet-50 px-3 py-1 text-xs font-semibold text-violet-700 dark:border-violet-500/30 dark:bg-violet-500/10 dark:text-violet-300">
            <Sparkles size={13} /> Gratis · tanpa login · langsung di browser
          </p>
          <h1
            id="hero-judul"
            className="mt-5 text-[40px] font-extrabold leading-[1.05] tracking-tight text-balance sm:text-6xl"
          >
            Bikin AU tinggal{' '}
            <span className="bg-gradient-to-r from-violet-600 to-fuchsia-500 bg-clip-text text-transparent dark:from-violet-400 dark:to-fuchsia-400">
              nulis cerita.
            </span>
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-lg leading-relaxed text-zinc-600 text-pretty lg:mx-0 dark:text-zinc-400">
            Tulis naskahnya sekali, semua screenshot chat, tweet, DM, notif, sampai telepon jadi otomatis. Download
            sekaligus, langsung upload ke thread.
          </p>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row lg:justify-start">
            <Link to="/editor" className={btnPrimary}>
              Mulai Bikin <ArrowRight size={18} />
            </Link>
            <Link to="/editor?template=contoh" className={btnSecondary}>
              Lihat Contoh
            </Link>
          </div>
          <ul className="mt-8 flex flex-wrap justify-center gap-x-5 gap-y-2 text-sm text-zinc-600 lg:justify-start dark:text-zinc-400">
            {['11 jenis layar', 'Download .zip sekali klik', 'Tersimpan otomatis'].map((t) => (
              <li key={t} className="flex items-center gap-1.5">
                <Check size={15} className="text-emerald-500" /> {t}
              </li>
            ))}
          </ul>
        </div>

        <LiveDemo theme={theme} />
      </div>
    </section>
  )
}
