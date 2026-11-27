import { useMemo } from 'react'
import { parseScript, type Screen, type ScreenKind, type ThemeName } from '../../parser'
import { SAMPLE_SCRIPT } from '../../sample'
import { ScreenThumbnail } from '../../components/ScreenThumbnail'
import { cx } from '../../lib/util'
import { Reveal, SectionHeading } from './ui'
import { DEMO_CHARACTERS } from './demoCharacters'

export const KIND_LABEL: Record<ScreenKind, string> = {
  chat: 'Chat',
  tweet: 'Tweet',
  thread: 'Thread',
  dm: 'DM IG',
  notif: 'Lock Screen',
  call: 'Telepon',
  calllog: 'Riwayat Panggilan',
  story: 'Story',
  notes: 'Catatan',
  narration: 'Narasi',
  search: 'Pencarian',
}

const ORDER: ScreenKind[] = ['chat', 'tweet', 'thread', 'dm', 'notif', 'call', 'calllog', 'story', 'notes', 'narration', 'search']

/** Satu contoh layar per jenis, diambil dari contoh naskah */
function useKindSamples(): { kind: ScreenKind; screen: Screen }[] {
  return useMemo(() => {
    const screens = parseScript(SAMPLE_SCRIPT).screens
    return ORDER.flatMap((kind) => {
      const screen = screens.find((s) => s.kind === kind)
      return screen ? [{ kind, screen }] : []
    })
  }, [])
}

function Item({ kind, screen, theme, hidden }: { kind: ScreenKind; screen: Screen; theme: ThemeName; hidden?: boolean }) {
  return (
    <li className={cx('flex shrink-0 snap-center flex-col items-center gap-2.5', hidden && 'max-md:hidden')} aria-hidden={hidden || undefined}>
      <div className="overflow-hidden rounded-[18px] shadow-xl shadow-zinc-900/10 ring-1 ring-zinc-900/10 transition-transform duration-300 hover:-translate-y-1 motion-reduce:hover:translate-y-0 dark:shadow-black/40 dark:ring-white/10">
        <ScreenThumbnail
          screen={screen}
          width={150}
          theme={theme}
          label={`Contoh layar ${KIND_LABEL[kind]}`}
          characters={DEMO_CHARACTERS}
        />
      </div>
      <span className="text-sm font-semibold text-zinc-700 dark:text-zinc-300">{KIND_LABEL[kind]}</span>
    </li>
  )
}

export function ScreenStrip({ theme }: { theme: ThemeName }) {
  const items = useKindSamples()
  return (
    <section aria-labelledby="layar-judul" className="py-16 sm:py-20">
      <div className="px-4 sm:px-6">
        <SectionHeading id="layar" eyebrow="Bisa bikin apa aja" title="Semua layar yang biasa muncul di AU">
          Dari grup chat rame sampai telepon tengah malam. Ini render asli dari contoh naskah, bukan gambar.
        </SectionHeading>
      </div>
      <Reveal className="mt-10">
        <div className="au-marquee-wrap thin-scroll overflow-x-auto md:overflow-hidden md:[mask-image:linear-gradient(90deg,transparent,#000_8%,#000_92%,transparent)]">
          <ul className="au-marquee flex w-max snap-x snap-mandatory gap-6 px-6 py-4 max-md:[animation:none] md:px-3">
            {items.map((it) => (
              <Item key={it.kind} {...it} theme={theme} />
            ))}
            {/* salinan kedua agar marquee bisa berulang mulus (desktop saja) */}
            {items.map((it) => (
              <Item key={`dup-${it.kind}`} {...it} theme={theme} hidden />
            ))}
          </ul>
        </div>
      </Reveal>
    </section>
  )
}
