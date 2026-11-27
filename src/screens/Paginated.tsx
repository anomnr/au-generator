import { Fragment, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useScreenSlot } from './context'
import { SCREEN_W } from './common'
import { cx } from '../lib/util'

/** Hitung rentang item per halaman dari daftar tinggi item. */
export function paginate(heights: number[], available: number): [number, number][] {
  const pages: [number, number][] = []
  let start = 0
  let used = 0
  heights.forEach((h, i) => {
    if (i > start && used + h > available) {
      pages.push([start, i])
      start = i
      used = 0
    }
    used += h
  })
  pages.push([start, heights.length])
  return pages
}

const sameRanges = (a: [number, number][], b: [number, number][]) =>
  a.length === b.length && a.every((r, i) => r[0] === b[i][0] && r[1] === b[i][1])

interface PaginatedProps<T> {
  items: T[]
  /** Tinggi area konten yang tersedia per halaman (px) */
  available: number
  /** `pageStart` = item ini yang pertama di halamannya */
  renderItem: (item: T, index: number, pageStart: boolean) => ReactNode
  /** Kelas untuk container daftar (harus sama dengan container di halaman) */
  listClassName?: string
  renderPage: (content: ReactNode, page: number, total: number, range: [number, number]) => ReactNode
}

/**
 * Merender daftar item (pesan, balasan, dll.) dan otomatis memecahnya menjadi
 * beberapa halaman berdasarkan tinggi aslinya di DOM.
 */
export function Paginated<T>({ items, available, renderItem, listClassName, renderPage }: PaginatedProps<T>) {
  const slot = useScreenSlot()
  const measureRef = useRef<HTMLDivElement>(null)
  const [ranges, setRanges] = useState<[number, number][]>([[0, items.length]])
  const [fontTick, setFontTick] = useState(0)

  useEffect(() => {
    let alive = true
    const bump = () => alive && setFontTick((t) => t + 1)
    document.fonts?.ready.then(bump)
    document.fonts?.addEventListener?.('loadingdone', bump)
    return () => {
      alive = false
      document.fonts?.removeEventListener?.('loadingdone', bump)
    }
  }, [])

  // Ukur setiap render; setState hanya jika hasilnya berubah (aman dari loop).
  useLayoutEffect(() => {
    const el = measureRef.current
    if (!el) return
    const heights = Array.from(el.children).map((c) => (c as HTMLElement).getBoundingClientRect().height)
    const next = paginate(heights, available)
    setRanges((prev) => (sameRanges(prev, next) ? prev : next))
  })

  // Rentang bisa basi sesaat setelah jumlah item berubah
  const safe = ranges[ranges.length - 1]?.[1] === items.length ? ranges : ([[0, items.length]] as [number, number][])

  return (
    <>
      {safe.map(([s, e], p) => (
        <Fragment key={p}>
          {renderPage(
            <div className={listClassName}>
              {items.slice(s, e).map((it, j) => (
                <div key={s + j} className="flow-root">
                  {renderItem(it, s + j, j === 0)}
                </div>
              ))}
            </div>,
            p,
            safe.length,
            [s, e],
          )}
        </Fragment>
      ))}
      {createPortal(
        <div
          aria-hidden
          data-measure={fontTick}
          className={cx('au-screen', slot.theme === 'dark' && 'dark')}
          style={{ position: 'fixed', left: -20000, top: 0, width: SCREEN_W, visibility: 'hidden', pointerEvents: 'none' }}
        >
          <div ref={measureRef} className={listClassName}>
            {items.map((it, i) => (
              <div key={i} className="flow-root">
                {renderItem(it, i, i === 0)}
              </div>
            ))}
          </div>
        </div>,
        document.body,
      )}
    </>
  )
}
