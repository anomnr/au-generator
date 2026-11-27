import { useEffect } from 'react'
import { HOME_META, useDocumentMeta } from '../../lib/meta'
import { useSharedSettings } from '../../state/settings'
import { cx } from '../../lib/util'
import { Navbar } from './Navbar'
import { Hero } from './Hero'
import { ScreenStrip } from './ScreenStrip'
import { Features } from './Features'
import { HowTo } from './HowTo'
import { CheatSheet } from './CheatSheet'
import { Templates } from './Templates'
import { ContinueCard } from './ContinueCard'
import { Faq } from './Faq'
import { FinalCta, Footer } from './Footer'
import { ToastProvider } from './Toast'

export default function Home() {
  useDocumentMeta(HOME_META)
  const [settings, setSettings] = useSharedSettings()
  const theme = settings.theme
  const dark = theme === 'dark'
  const toggleTheme = () => setSettings({ ...settings, theme: dark ? 'light' : 'dark' })

  // Mulai dari atas saat homepage dibuka
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [])

  // Warna latar body ikut tema (area overscroll)
  useEffect(() => {
    const prev = document.body.style.background
    document.body.style.background = dark ? '#09090b' : '#fafafa'
    return () => {
      document.body.style.background = prev
    }
  }, [dark])

  return (
    <div className={cx('home min-h-full bg-zinc-50 text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100', dark && 'dark')}>
      <ToastProvider>
        <a
          href="#konten"
          onClick={(e) => {
            e.preventDefault()
            document.getElementById('konten')?.focus()
          }}
          className="sr-only z-50 rounded-lg bg-violet-600 px-4 py-2 text-white focus:not-sr-only focus:fixed focus:left-3 focus:top-3"
        >
          Lewati ke konten
        </a>
        <Navbar theme={theme} onToggleTheme={toggleTheme} />
        <main id="konten" tabIndex={-1} className="outline-none">
          <Hero theme={theme} />
          <ContinueCard />
          <ScreenStrip theme={theme} />
          <Features />
          <HowTo theme={theme} />
          <CheatSheet />
          <Templates theme={theme} />
          <Faq />
          <FinalCta />
        </main>
        <Footer />
      </ToastProvider>
    </div>
  )
}
