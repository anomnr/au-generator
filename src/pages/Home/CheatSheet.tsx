import { useState } from 'react'
import { Check, Copy, MessageSquareText, PanelsTopLeft } from 'lucide-react'
import { MESSAGE_SYNTAX, SCREEN_TAG_SYNTAX, type SyntaxItem } from '../../docs/syntax'
import { highlightLine } from '../../components/Editor'
import { Reveal, Section, SectionHeading } from './ui'
import { copyText, useToast } from './Toast'

function CopyButton({ text }: { text: string }) {
  const notify = useToast()
  const [done, setDone] = useState(false)
  const firstLine = text.split('\n')[0]
  return (
    <button
      type="button"
      onClick={async () => {
        const ok = await copyText(text)
        notify(ok ? 'Tersalin!' : 'Gagal menyalin, salin manual ya', ok ? 'info' : 'error')
        if (ok) {
          setDone(true)
          setTimeout(() => setDone(false), 1500)
        }
      }}
      aria-label={`Salin ${firstLine}`}
      title="Salin"
      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-zinc-400 transition hover:bg-zinc-800 hover:text-white"
    >
      {done ? <Check size={15} className="text-emerald-400" /> : <Copy size={15} />}
    </button>
  )
}

function Row({ item }: { item: SyntaxItem }) {
  return (
    <li className="rounded-2xl border border-zinc-800 bg-zinc-950 p-3">
      <div className="flex items-start gap-2">
        <pre className="m-0 min-w-0 flex-1 overflow-x-auto whitespace-pre font-mono text-[12.5px] leading-[20px] text-zinc-200">
          {item.code.split('\n').map((l, i) => (
            <div key={i}>{highlightLine(l)}</div>
          ))}
        </pre>
        <CopyButton text={item.code} />
      </div>
      <p className="mt-2 text-[13px] leading-snug text-zinc-400">{item.desc}</p>
    </li>
  )
}

function Column({ title, icon, items }: { title: string; icon: React.ReactNode; items: SyntaxItem[] }) {
  return (
    <Reveal className="rounded-3xl border border-zinc-200 bg-white p-4 sm:p-5 dark:border-zinc-800 dark:bg-zinc-900/60">
      <h3 className="mb-4 flex items-center gap-2 text-lg font-bold">
        <span className="text-violet-600 dark:text-violet-400">{icon}</span> {title}
      </h3>
      <ul className="grid grid-cols-[minmax(0,1fr)] gap-2.5">
        {items.map((it) => (
          <Row key={it.code} item={it} />
        ))}
      </ul>
    </Reveal>
  )
}

export function CheatSheet() {
  return (
    <Section id="format">
      <SectionHeading id="format" eyebrow="Cheat sheet" title="Contekan format naskah">
        Semua tag dalam satu tempat. Klik ikon salin, tempel di editor, ganti isinya.
      </SectionHeading>
      <div className="mt-12 grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[repeat(2,minmax(0,1fr))]">
        <Column title="Tag layar" icon={<PanelsTopLeft size={20} />} items={SCREEN_TAG_SYNTAX} />
        <Column title="Di dalam chat & DM" icon={<MessageSquareText size={20} />} items={MESSAGE_SYNTAX} />
      </div>
    </Section>
  )
}
