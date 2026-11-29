import { Fragment, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useScreenSlot } from './context'
import { SCREEN_W } from './common'
import { cx } from '../lib/util'

/**
 * Hitung rentang item per halaman.
 * @param heights      tinggi tiap item bila berada di tengah halaman
 * @param available    tinggi area konten per halaman
 * @param startHeights tinggi tiap item bila menjadi item PERTAMA di halaman
 *                     (mis. nama pengirim & ekor gelembung muncul lagi)
 * Halaman baru hanya dimulai kalau item berikutnya benar-benar tidak muat.
 */
export function paginate(heights: number[], available: number, startHeights: number[] = heights): [number, number][] {
  const pages: [number, number][] = []
  let start = 0
  let used = 0
  heights.forEach((h, i) => {
    const height = i === start ? (startHeights[i] ?? h) : h
    if (i > start && used + height > available) {
      pages.push([start, i])
      start = i
      used = startHeights[i] ?? h
      return
    }
    used += height
  })
  pages.push([start, heights.length])
  return pages
}

const sameRanges = (a: [number, number][], b: [number, number][]) =>
  a.length === b.length && a.every((r, i) => r[0] === b[i][0] && r[1] === b[i][1])

const heightsOf = (el: HTMLElement | null) =>
  el ? Array.from(el.children).map((c) => (c as HTMLElement).getBoundingClientRect().height) : []

/** Tinggi isi area (tanpa padding) tempat daftar item diletakkan di halaman */
function innerHeight(el: HTMLElement | null | undefined): number | null {
  if (!el) return null
  const cs = getComputedStyle(el)
  const h = el.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom)
  return h > 0 ? h : null
}

interface PaginatedProps<T> {
  items: T[]
  /** Perkiraan tinggi area konten per halaman (px). Dipakai sampai ukuran asli dari DOM tersedia. */
  available: number
  /** `pageStart` = item ini yang pertama di halamannya */
  renderItem: (item: T, index: number, pageStart: boolean) => ReactNode
  /** Kelas untuk container daftar (harus sama dengan container di halaman) */
  listClassName?: string
  renderPage: (content: ReactNode, page: number, total: number, range: [number, number]) => ReactNode
  /**
   * true = selalu pakai `available` apa adanya, tanpa mengukur parent daftar di halaman
   * (untuk layout yang isinya ditengahkan, mis. narasi, sehingga parent-nya tidak setinggi area).
   */
  fixedArea?: boolean
}

/**
 * Merender daftar item (pesan, balasan, dll.) dan otomatis memecahnya menjadi
 * beberapa halaman. Semua ukuran diambil dari DOM setelah render:
 * - tinggi tiap item (termasuk gambar, VN, balasan, reaksi),
 * - tinggi item saat menjadi pembuka halaman,
 * - tinggi area pesan yang benar-benar tersedia di layar.
 */
export function Paginated<T>({ items, available, renderItem, listClassName, renderPage, fixedArea }: PaginatedProps<T>) {
  const slot = useScreenSlot()
  const measureRef = useRef<HTMLDivElement>(null)
  const measureStartRef = useRef<HTMLDivElement>(null)
  const firstListRef = useRef<HTMLDivElement>(null)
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
    const heights = heightsOf(measureRef.current)
    if (heights.length !== items.length) return
    const startHeights = heightsOf(measureStartRef.current)
    const area = (fixedArea ? null : innerHeight(firstListRef.current?.parentElement)) ?? available
    const next = paginate(heights, area, startHeights.length === heights.length ? startHeights : heights)
    setRanges((prev) => (sameRanges(prev, next) ? prev : next))
  })

  // Rentang bisa basi sesaat setelah jumlah item berubah
  const safe = ranges[ranges.length - 1]?.[1] === items.length ? ranges : ([[0, items.length]] as [number, number][])

  return (
    <>
      {safe.map(([s, e], p) => (
        <Fragment key={p}>
          {renderPage(
            <div ref={p === 0 ? firstListRef : undefined} data-page-list="" className={listClassName}>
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
          {/* urutan normal */}
          <div ref={measureRef} className={listClassName}>
            {items.map((it, i) => (
              <div key={i} className="flow-root">
                {renderItem(it, i, i === 0)}
              </div>
            ))}
          </div>
          {/* setiap item sebagai pembuka halaman */}
          <div ref={measureStartRef} className={listClassName}>
            {items.map((it, i) => (
              <div key={i} className="flow-root">
                {renderItem(it, i, true)}
              </div>
            ))}
          </div>
        </div>,
        document.body,
      )}
    </>
  )
}
