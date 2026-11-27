import { LiveDemo } from './Home/LiveDemo'
import { Logo } from './Home/ui'

/**
 * Komposisi gambar Open Graph 1200×630 (khusus mode dev: #/og).
 * public/og.png dibuat dengan men-screenshot halaman ini — lihat README.
 */
export default function OgCard() {
  return (
    <div
      className="relative flex items-center gap-10 overflow-hidden bg-zinc-950 px-16 text-white"
      style={{ width: 1200, height: 630 }}
    >
      <div aria-hidden className="absolute -left-32 -top-40 h-[520px] w-[520px] rounded-full bg-violet-600/35 blur-3xl" />
      <div aria-hidden className="absolute -bottom-48 right-40 h-[520px] w-[520px] rounded-full bg-fuchsia-600/30 blur-3xl" />
      <div className="relative w-[470px] shrink-0">
        <div className="flex items-center gap-3">
          <Logo size={52} />
          <span className="text-[30px] font-extrabold tracking-tight">AU Generator</span>
        </div>
        <h1 className="mt-8 text-[62px] font-extrabold leading-[1.02] tracking-tight">
          Bikin AU tinggal{' '}
          <span className="bg-gradient-to-r from-violet-400 to-fuchsia-400 bg-clip-text text-transparent">nulis cerita.</span>
        </h1>
        <p className="mt-6 text-[22px] leading-snug text-zinc-300">
          Chat, tweet, DM, notif, sampai telepon. Tulis naskahnya, screenshot-nya jadi otomatis.
        </p>
        <p className="mt-7 inline-flex rounded-full bg-white/10 px-4 py-2 text-[17px] font-semibold text-violet-200">
          Gratis · tanpa login · langsung di browser
        </p>
      </div>
      <div className="relative flex-1">
        <LiveDemo theme="light" frozen />
      </div>
    </div>
  )
}
