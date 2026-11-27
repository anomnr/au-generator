import type { ReactNode } from 'react'
import { FileArchive, HardDrive, Layers, MousePointerClick, Scissors, Smartphone, SunMoon, UserRound } from 'lucide-react'
import { Reveal, Section, SectionHeading } from './ui'

const FEATURES: { icon: ReactNode; title: string; desc: string }[] = [
  {
    icon: <Layers />,
    title: 'Satu naskah, belasan jenis layar',
    desc: 'Chat, tweet, thread, DM IG, lock screen, telepon, story, catatan, sampai riwayat pencarian. Semua dari satu file teks.',
  },
  {
    icon: <FileArchive />,
    title: 'Download semua sekaligus',
    desc: 'Satu klik jadi file .zip berisi 01_chat.png, 02_tweet.png, dst. Urutannya udah rapi, tinggal upload.',
  },
  {
    icon: <SunMoon />,
    title: 'Light & Dark mode',
    desc: 'Pilih tema untuk semua layar, atau paksa satu layar aja yang gelap pakai opsi dark.',
  },
  {
    icon: <Scissors />,
    title: 'Chat panjang dipecah otomatis',
    desc: 'Nggak perlu mikirin potong-potong. Chat yang kepanjangan langsung jadi beberapa layar dengan header yang sama.',
  },
  {
    icon: <UserRound />,
    title: 'Karakter bebas atur',
    desc: 'Pasang foto profil, username, warna nama, dan centang verified. Belum diatur? Avatar inisial berwarna otomatis.',
  },
  {
    icon: <HardDrive />,
    title: 'Tersimpan otomatis',
    desc: 'Tanpa login, tanpa server. Naskah dan karakter disimpan di browser kamu sendiri.',
  },
  {
    icon: <MousePointerClick />,
    title: 'Salah format? Langsung ketahuan',
    desc: 'Baris yang keliru ditandai, lengkap dengan penjelasannya. Klik peringatannya, langsung lompat ke barisnya.',
  },
  {
    icon: <Smartphone />,
    title: 'Watermark, frame HP, 1x/2x/3x',
    desc: 'Tambah watermark "AU • fiksi", bingkai HP opsional, dan ekspor tajam sampai 3x untuk timeline.',
  },
]

export function Features() {
  return (
    <Section id="fitur">
      <SectionHeading id="fitur" eyebrow="Fitur" title="Fokus ke ceritanya, sisanya biar kami yang urus">
        Semua yang biasanya bikin ribet waktu edit screenshot satu-satu, udah dibereskan.
      </SectionHeading>
      <ul className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {FEATURES.map((f, i) => (
          <li key={f.title}>
            <Reveal delay={(i % 4) * 70} className="h-full">
              <div className="group h-full rounded-3xl border border-zinc-200 bg-white p-6 transition hover:-translate-y-1 hover:border-violet-300 hover:shadow-xl hover:shadow-violet-500/10 motion-reduce:hover:translate-y-0 dark:border-zinc-800 dark:bg-zinc-900/60 dark:hover:border-violet-500/50">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-fuchsia-500 text-white shadow-md shadow-violet-500/30 [&>svg]:h-[22px] [&>svg]:w-[22px]">
                  {f.icon}
                </div>
                <h3 className="mt-5 text-lg font-bold leading-snug">{f.title}</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-zinc-600 dark:text-zinc-400">{f.desc}</p>
              </div>
            </Reveal>
          </li>
        ))}
      </ul>
    </Section>
  )
}
