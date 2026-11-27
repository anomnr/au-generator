import type { ReactNode } from 'react'
import { ChevronDown } from 'lucide-react'
import { Reveal, Section, SectionHeading } from './ui'

const FAQ: { q: string; a: ReactNode }[] = [
  {
    q: 'Gratis?',
    a: 'Ya, gratis. Nggak perlu daftar atau login juga.',
  },
  {
    q: 'Cara ganti foto profil karakter?',
    a: (
      <>
        Klik avatarnya, di mana saja: di layar preview, di chip pengirim waktu ngetik chat, atau di panel{' '}
        <b>Karakter</b>. Pilih <b>Ganti foto</b>, atur posisi & zoom-nya, lalu <b>Pakai</b>. Di panel Karakter kamu
        juga bisa seret foto ke kotaknya atau tempel dari clipboard (Ctrl+V). Foto grup diganti dengan klik ikon grup di
        header chat.
      </>
    ),
  },
  {
    q: 'Datanya disimpan di mana?',
    a: (
      <>
        Cuma di browser kamu sendiri: naskah & pengaturan di localStorage, foto & gambar di IndexedDB. Nggak ada yang
        dikirim ke server mana pun. Foto otomatis dikecilkan, jadi muat banyak. Konsekuensinya: kalau data browser
        dihapus, semuanya ikut hilang.
      </>
    ),
  },
  {
    q: 'Gimana cara backup atau pindah ke HP/laptop lain?',
    a: (
      <>
        Buka panel <b>Karakter</b>, scroll ke bawah, klik <b>Ekspor proyek</b>. Kamu dapat satu file .zip berisi naskah,
        karakter, dan semua foto/gambar. Di perangkat lain, buka editor lalu <b>Impor proyek</b> dan pilih file itu.
        Biasakan ekspor berkala, apalagi sebelum bersih-bersih browser.
      </>
    ),
  },
  {
    q: 'Bisa dipakai di HP?',
    a: 'Bisa. Di HP ada tab Visual, Naskah, dan Preview, jadi tinggal pindah-pindah. Kotak ketik pesan tetap menempel di bawah walau keyboard terbuka, dan download zip-nya juga jalan.',
  },
  {
    q: 'Harus hafal format naskah?',
    a: 'Nggak. Mode Visual bisa dipakai tanpa nulis satu tag pun: tambah layar, pilih karakter, lalu ketik pesan seperti di aplikasi chat. Semua yang kamu buat di sana otomatis jadi naskah, dan sebaliknya. Undo/redo (Ctrl+Z / Ctrl+Shift+Z) berlaku di kedua mode.',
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
