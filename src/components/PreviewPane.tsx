import { memo, useEffect, useMemo, useRef } from 'react'
import { FileText } from 'lucide-react'
import type { Screen } from '../parser'
import { ScreenRenderer } from '../screens/ScreenRenderer'
import { PreviewContext, type PreviewActions } from '../screens/ScreenPage'

interface Props {
  screens: Screen[]
  activeIndex: number
  /** naik setiap kali preview perlu menggulir ke layar aktif */
  scrollNonce: number
  onSelect: (i: number) => void
  onDownload: (node: HTMLElement) => void
}

const ScreenList = memo(function ScreenList({ screens }: { screens: Screen[] }) {
  return (
    <>
      {screens.map((s, i) => (
        <ScreenRenderer key={i} screen={s} index={i} />
      ))}
    </>
  )
})

export function PreviewPane({ screens, activeIndex, scrollNonce, onSelect, onDownload }: Props) {
  const ref = useRef<HTMLDivElement>(null)
  const actions = useMemo<PreviewActions>(
    () => ({ activeIndex, select: onSelect, download: onDownload }),
    [activeIndex, onSelect, onDownload],
  )

  useEffect(() => {
    if (!scrollNonce) return
    const card = ref.current?.querySelector(`[data-screen-card="${activeIndex}"]`)
    card?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scrollNonce])

  if (!screens.length) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-3 p-8 text-center text-zinc-500">
        <FileText size={36} className="text-zinc-700" />
        <p className="max-w-xs text-sm">
          Belum ada layar. Tulis naskah dimulai dengan tag seperti <code className="text-violet-300">[chat: Nama]</code> atau
          klik <b className="text-zinc-300">Contoh Naskah</b>.
        </p>
      </div>
    )
  }

  return (
    <PreviewContext.Provider value={actions}>
      <div ref={ref} className="flex flex-wrap items-start justify-center gap-x-8 gap-y-10 px-4 py-6 sm:px-6">
        <ScreenList screens={screens} />
      </div>
    </PreviewContext.Provider>
  )
}
