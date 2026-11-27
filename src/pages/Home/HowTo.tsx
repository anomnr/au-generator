import { useMemo, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, FileArchive, ImageIcon, Send } from 'lucide-react'
import { parseScript, type ThemeName } from '../../parser'
import { highlightLine } from '../../components/Editor'
import { ScreenThumbnail } from '../../components/ScreenThumbnail'
import { Reveal, Section, SectionHeading, btnPrimary } from './ui'

const SNIPPET = `[chat: Raka | personal | online]
Raka: udah sampe mana?
> Aku: otw, 5 menit lagi
> Aku: [img: macet.jpg] macet parah
Raka: [react: 😭]`

/** Kotak kode dengan highlight yang sama persis seperti di editor */
export function CodeBlock({ code, label, className }: { code: string; label?: string; className?: string }) {
  return (
    <pre
      aria-label={label}
      className={`m-0 overflow-x-auto whitespace-pre rounded-2xl border border-zinc-800 bg-zinc-950 p-4 font-mono text-[12.5px] leading-[21px] text-zinc-200 ${className ?? ''}`}
    >
      {code.split('\n').map((l, i) => (
        <div key={i}>{highlightLine(l) || ' '}</div>
      ))}
    </pre>
  )
}

function Step({ n, title, desc, children, delay }: { n: number; title: string; desc: string; children: ReactNode; delay: number }) {
  return (
    <li>
      <Reveal delay={delay} className="flex h-full flex-col rounded-3xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900/60">
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-violet-600 to-fuchsia-500 text-sm font-black text-white">
            {n}
          </span>
          <h3 className="text-lg font-bold">{title}</h3>
        </div>
        <p className="mt-2 text-[15px] text-zinc-600 dark:text-zinc-400">{desc}</p>
        <div className="mt-5 flex flex-1 items-center justify-center rounded-2xl bg-zinc-100 p-4 dark:bg-zinc-950/60">{children}</div>
      </Reveal>
    </li>
  )
}

export function HowTo({ theme }: { theme: ThemeName }) {
  const screen = useMemo(() => parseScript(SNIPPET).screens[0], [])
  return (
    <Section id="cara-pakai" className="bg-white/60 dark:bg-zinc-900/30">
      <SectionHeading id="cara-pakai" eyebrow="Cara pakai" title="Tiga langkah, beres">
        Nggak perlu edit gambar sama sekali.
      </SectionHeading>
      <ol className="mt-12 grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-3">
        <Step
          n={1}
          title="Tulis ceritanya"
          desc="Nggak hafal format? Pakai Mode Visual: tambah layar, pilih karakter, ketik pesan kayak di aplikasi chat. Suka ngetik? Tulis naskahnya langsung di Mode Naskah."
          delay={0}
        >
          <div className="w-full">
            <div className="mb-2 flex gap-1 text-[11px] font-semibold">
              <span className="rounded-md bg-violet-600 px-2 py-0.5 text-white">Visual</span>
              <span className="rounded-md bg-zinc-200 px-2 py-0.5 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400">Naskah</span>
              <span className="ml-auto self-center font-normal text-zinc-500">dua-duanya selalu sinkron</span>
            </div>
            <CodeBlock code={SNIPPET} label="Contoh format naskah" className="w-full" />
          </div>
        </Step>
        <Step n={2} title="Cek preview" desc="Layarnya langsung muncul di samping, berubah tiap kamu ngetik." delay={90}>
          {screen && (
            <div className="overflow-hidden rounded-[18px] shadow-lg ring-1 ring-zinc-900/10 dark:ring-white/10">
              <ScreenThumbnail screen={screen} width={170} theme={theme} label="Preview layar chat dari naskah di langkah 1" />
            </div>
          )}
        </Step>
        <Step n={3} title="Download & upload" desc="Klik Download Semua, ekstrak zip-nya, upload berurutan ke thread kamu." delay={180}>
          <div className="w-full max-w-[260px] rounded-2xl bg-white p-4 shadow-lg ring-1 ring-zinc-900/5 dark:bg-zinc-900 dark:ring-white/10">
            <div className="flex items-center gap-2 text-sm font-bold">
              <FileArchive size={18} className="text-violet-500" /> au-generator.zip
            </div>
            <ul className="mt-3 space-y-1.5 font-mono text-[12.5px] text-zinc-600 dark:text-zinc-400">
              {['01_narasi.png', '02_chat.png', '03_chat.png', '04_tweet.png', '05_notif.png'].map((f) => (
                <li key={f} className="flex items-center gap-2">
                  <ImageIcon size={14} className="shrink-0 text-zinc-400" /> {f}
                </li>
              ))}
            </ul>
            <div className="mt-4 flex items-center justify-center gap-2 rounded-xl bg-zinc-900 py-2 text-sm font-semibold text-white dark:bg-white dark:text-zinc-900">
              <Send size={14} /> Upload ke thread
            </div>
          </div>
        </Step>
      </ol>
      <Reveal className="mt-10 text-center">
        <Link to="/editor" className={btnPrimary}>
          Coba sekarang <ArrowRight size={18} />
        </Link>
      </Reveal>
    </Section>
  )
}
