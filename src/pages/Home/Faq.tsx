import type { ReactNode } from 'react'
import { ChevronDown } from 'lucide-react'
import { Reveal, Section, SectionHeading } from './ui'

const FAQ: { q: string; a: ReactNode }[] = [
  {
    q: 'Gratis?',
    a: 'Ya, gratis. Nggak perlu daftar atau login juga.',
  },
  {
    q: 'Datanya disimpan di mana?',
    a: (
      <>
        Cuma di browser kamu sendiri (localStorage). Naskah, karakter, dan gambar nggak dikirim ke server mana pun.
        Konsekuensinya: kalau data browser dihapus, naskahnya ikut hilang. Jadi simpan cadangan, misalnya salin naskahnya
        ke catatan atau file .txt.
      </>
    ),
  },
  {
    q: 'Bisa dipakai di HP?',
    a: 'Bisa. Di HP ada tab Naskah dan Preview, jadi tinggal pindah-pindah. Download zip-nya juga jalan.',
  },
  {
    q: 'Kenapa logonya bukan logo aplikasi asli?',
    a: 'Tampilannya memang terinspirasi aplikasi aslinya, tapi semua ikon dan logonya generik buatan sendiri. Biar aman dan nggak melanggar merek siapa pun.',
  },
  {
    q: 'Boleh dipakai buat apa?',
    a: (
      <>
        Buat konten fiksi dan AU. Tolong jangan dipakai bikin chat atau tweet palsu yang seolah-olah asli untuk menipu,
        memfitnah, atau menjatuhkan orang. Selain merugikan orang lain, itu juga bisa kena UU ITE. Biar jelas, nyalakan
        watermark <b>&ldquo;AU • fiksi&rdquo;</b> (aktif secara default) dan pakai nama karakter fiksi.
      </>
    ),
  },
  {
    q: 'Emoji-nya tampil kotak?',
    a: 'Itu tergantung font emoji di perangkat kamu. Emoji yang baru banget kadang belum didukung. Pakai emoji yang umum (😭 😂 ❤️ 🙏) biar aman di semua perangkat.',
  },
]

export function Faq() {
  return (
    <Section id="faq">
      <SectionHeading id="faq" eyebrow="FAQ" title="Yang sering ditanyain" />
      <Reveal className="mx-auto mt-10 max-w-3xl">
        <ul className="divide-y divide-zinc-200 overflow-hidden rounded-3xl border border-zinc-200 bg-white dark:divide-zinc-800 dark:border-zinc-800 dark:bg-zinc-900/60">
          {FAQ.map((f) => (
            <li key={f.q}>
              <details className="group">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 text-left text-base font-semibold hover:bg-zinc-50 sm:px-6 dark:hover:bg-zinc-800/40 [&::-webkit-details-marker]:hidden">
                  <h3>{f.q}</h3>
                  <ChevronDown
                    size={20}
                    aria-hidden
                    className="shrink-0 text-zinc-400 transition-transform group-open:rotate-180 motion-reduce:transition-none"
                  />
                </summary>
                <div className="px-5 pb-5 text-[15px] leading-relaxed text-zinc-600 sm:px-6 dark:text-zinc-400">{f.a}</div>
              </details>
            </li>
          ))}
        </ul>
      </Reveal>
    </Section>
  )
}
