import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Layers } from 'lucide-react'
import { parseScript, type ThemeName } from '../../parser'
import { TEMPLATES } from '../../templates'
import { ScreenThumbnail } from '../../components/ScreenThumbnail'
import { Reveal, Section, SectionHeading } from './ui'
import { KIND_LABEL } from './ScreenStrip'

export function Templates({ theme }: { theme: ThemeName }) {
  const items = useMemo(
    () =>
      TEMPLATES.map((t) => {
        const screens = parseScript(t.script).screens
        return { t, screens: screens.slice(0, 3), count: screens.length, kinds: [...new Set(screens.map((s) => s.kind))] }
      }),
    [],
  )
  return (
    <Section id="template" className="bg-white/60 dark:bg-zinc-900/30">
      <SectionHeading id="template" eyebrow="Template" title="Nggak tau mulai dari mana? Pakai template">
        Semua karakter dan ceritanya fiksi. Buka, ganti nama & dialognya, jadi AU kamu sendiri.
      </SectionHeading>
      <ul className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {items.map(({ t, screens, count, kinds }, i) => (
          <li key={t.id}>
            <Reveal delay={(i % 3) * 80} className="h-full">
              <Link
                to={`/editor?template=${t.id}`}
                className="group flex h-full flex-col overflow-hidden rounded-3xl border border-zinc-200 bg-white transition hover:-translate-y-1 hover:border-violet-300 hover:shadow-xl hover:shadow-violet-500/10 motion-reduce:hover:translate-y-0 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-violet-500/50"
              >
                <div className="relative flex h-[268px] items-center justify-center overflow-hidden bg-gradient-to-br from-violet-100 via-fuchsia-50 to-amber-50 dark:from-violet-950/70 dark:via-zinc-900 dark:to-fuchsia-950/40">
                  {/* layar ke-2 & ke-3 di belakang, layar pertama di depan (utuh) */}
                  {screens.slice(1).map((s, k) => (
                    <div
                      key={k}
                      aria-hidden
                      className="absolute overflow-hidden rounded-[12px] opacity-90 shadow-lg ring-1 ring-zinc-900/10 transition-transform duration-300 dark:ring-white/10"
                      style={{ transform: `translateX(${k === 0 ? -62 : 62}px) rotate(${k === 0 ? -8 : 8}deg) scale(0.88)` }}
                    >
                      <ScreenThumbnail screen={s} width={104} theme={theme} label="" />
                    </div>
                  ))}
                  {screens[0] && (
                    <div className="relative overflow-hidden rounded-[12px] shadow-xl ring-1 ring-zinc-900/10 transition-transform duration-300 group-hover:-translate-y-1.5 group-hover:rotate-[-1.5deg] motion-reduce:group-hover:transform-none dark:ring-white/10">
                      <ScreenThumbnail screen={screens[0]} width={108} theme={theme} label={`Layar pertama template ${t.title}`} />
                    </div>
                  )}
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="text-lg font-bold leading-snug">{t.title}</h3>
                    <span className="mt-0.5 inline-flex shrink-0 items-center gap-1 rounded-full bg-violet-100 px-2.5 py-1 text-xs font-bold text-violet-700 dark:bg-violet-500/15 dark:text-violet-300">
                      <Layers size={12} /> {count} layar
                    </span>
                  </div>
                  <p className="mt-2 flex-1 text-[15px] leading-relaxed text-zinc-600 dark:text-zinc-400">{t.description}</p>
                  <p className="mt-3 text-xs text-zinc-500">{kinds.map((k) => KIND_LABEL[k]).join(' · ')}</p>
                  <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-violet-700 group-hover:gap-2.5 dark:text-violet-300">
                    Pakai template <ArrowRight size={16} className="transition-all" />
                  </span>
                </div>
              </Link>
            </Reveal>
          </li>
        ))}
      </ul>
    </Section>
  )
}
