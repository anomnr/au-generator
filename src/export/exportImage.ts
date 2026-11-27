import { getFontEmbedCSS, toBlob } from 'html-to-image'
import JSZip from 'jszip'
import { saveAs } from 'file-saver'
import { KIND_SLUG, type ScreenKind } from '../parser'
import { hasFailedUrls, waitForPendingImages } from '../lib/images'
import { pad2 } from '../lib/util'
import { whenStoredReady } from '../lib/imageCache'

const TRANSPARENT_PX = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7'

/** Elemen bantu di preview (mis. ikon kamera saat hover) yang tidak boleh ikut ke PNG */
const exportFilter = (node: Node) => !(node instanceof HTMLElement && node.dataset.exportIgnore !== undefined)

const isSafari = () => /^((?!chrome|android|crios|fxios).)*safari/i.test(navigator.userAgent)

/** Semua node layar yang bisa diekspor, sesuai urutan di preview */
export function collectExportNodes(): HTMLElement[] {
  return Array.from(document.querySelectorAll<HTMLElement>('[data-export-node]'))
}

export function fileNameFor(node: HTMLElement, all = collectExportNodes()): string {
  const i = all.indexOf(node)
  const kind = (node.dataset.kind ?? 'layar') as ScreenKind
  const n = all.length >= 100 ? String(i + 1).padStart(3, '0') : pad2(i + 1)
  return `${n}_${KIND_SLUG[kind] ?? kind}.png`
}

/** Tunggu gambar (URL & <img>) dan font selesai dimuat agar hasil tidak kosong */
async function waitForAssets(nodes: HTMLElement[]) {
  await whenStoredReady()
  await waitForPendingImages()
  await document.fonts?.ready
  const imgs = nodes.flatMap((n) => Array.from(n.querySelectorAll('img')))
  await Promise.all(
    imgs.map(
      (img) =>
        new Promise<void>((resolve) => {
          const done = () => {
            const p = img.decode?.()
            if (p) p.catch(() => {}).finally(() => resolve())
            else resolve()
          }
          if (img.complete) return done()
          img.addEventListener('load', done, { once: true })
          img.addEventListener('error', () => resolve(), { once: true })
          setTimeout(resolve, 10000)
        }),
    ),
  )
  // beri satu frame agar layout terakhir ter-paint
  await new Promise((r) => requestAnimationFrame(() => r(null)))
}

async function renderNode(node: HTMLElement, scale: number, fontEmbedCSS: string): Promise<Blob> {
  const opts = {
    pixelRatio: scale,
    width: node.offsetWidth,
    height: node.offsetHeight,
    fontEmbedCSS,
    imagePlaceholder: TRANSPARENT_PX,
    filter: exportFilter,
    cacheBust: false,
    skipAutoScale: true,
  }
  // Safari kadang melewatkan gambar pada render pertama
  if (isSafari()) await toBlob(node, opts).catch(() => null)
  const blob = await toBlob(node, opts)
  if (!blob) throw new Error('Render gambar gagal')
  return blob
}

/**
 * Siapkan CSS font yang di-embed. font-display dipaksa 'block' dan dilakukan satu
 * render pemanasan, karena pada render pertama browser sering belum selesai
 * men-decode font data-URL sehingga teks jatuh ke font cadangan (lebar berbeda).
 */
async function prepareExport(nodes: HTMLElement[]): Promise<string> {
  await waitForAssets(nodes)
  const css = (await getFontEmbedCSS(nodes[0]))
    .replace(/font-display:\s*\w+/g, 'font-display: block')
    // Gambar SVG di Chrome menolak petunjuk "woff2-variations" + MIME font-woff
    .replace(/data:application\/font-woff;/g, 'data:font/woff2;')
    .replace(/format\(["']woff2-variations["']\)/g, 'format("woff2")')
  await toBlob(nodes[0], {
    pixelRatio: 1,
    width: nodes[0].offsetWidth,
    height: nodes[0].offsetHeight,
    fontEmbedCSS: css,
    imagePlaceholder: TRANSPARENT_PX,
    filter: exportFilter,
    skipAutoScale: true,
  }).catch(() => null)
  return css
}

export interface ExportResult {
  count: number
  warning?: string
}

const corsWarning = () =>
  hasFailedUrls()
    ? 'Sebagian gambar dari URL diblokir oleh situs asalnya (CORS) sehingga kosong. Upload gambarnya di panel Gambar.'
    : undefined

/** Render semua layar lalu bungkus jadi satu file zip */
export async function buildZip(
  scale: number,
  onProgress?: (done: number, total: number) => void,
): Promise<{ blob: Blob; names: string[] }> {
  const nodes = collectExportNodes()
  if (!nodes.length) throw new Error('Belum ada layar untuk diekspor')
  onProgress?.(0, nodes.length)
  const fontCSS = await prepareExport(nodes)
  const zip = new JSZip()
  const names: string[] = []
  for (let i = 0; i < nodes.length; i++) {
    const blob = await renderNode(nodes[i], scale, fontCSS)
    const name = fileNameFor(nodes[i], nodes)
    zip.file(name, blob)
    names.push(name)
    onProgress?.(i + 1, nodes.length)
  }
  const blob = await zip.generateAsync({ type: 'blob' })
  return { blob, names }
}

export async function exportAllAsZip(
  scale: number,
  onProgress?: (done: number, total: number) => void,
): Promise<ExportResult> {
  const { blob, names } = await buildZip(scale, onProgress)
  saveAs(blob, `au-generator-${new Date().toISOString().slice(0, 10)}.zip`)
  return { count: names.length, warning: corsWarning() }
}

export async function exportNodes(nodes: HTMLElement[], scale: number): Promise<ExportResult> {
  if (!nodes.length) throw new Error('Layar tidak ditemukan')
  const all = collectExportNodes()
  const fontCSS = await prepareExport(nodes)
  for (const node of nodes) {
    const blob = await renderNode(node, scale, fontCSS)
    saveAs(blob, fileNameFor(node, all))
  }
  return { count: nodes.length, warning: corsWarning() }
}

