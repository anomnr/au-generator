/**
 * Operasi Mode Visual terhadap TEKS naskah (satu-satunya sumber data).
 * Hanya baris milik layar yang diedit yang ditulis ulang; komentar `//`,
 * baris kosong, dan baris yang tidak dikenali parser dipertahankan.
 */
import { DEFAULT_CLOCK, parseScript, type ParseResult, type Screen } from '../parser'
import { serializeScreen } from '../parser/serialize'

const splitLines = (t: string) => t.replace(/\r\n?/g, '\n').split('\n')
const isBlank = (l: string | undefined) => l !== undefined && !l.trim()
const isComment = (l: string | undefined) => l !== undefined && l.trim().startsWith('//')

/** Baris terakhir (1-based) blok layar, termasuk baris buangan yang menempel tepat di bawahnya */
function blockEnd(lines: string[], s: Screen, dropped: Set<number>): number {
  let e = s.endLine
  while (e < lines.length && dropped.has(e + 1) && !isBlank(lines[e])) e++
  return e
}

/**
 * Rentang baris (0-based, end eksklusif) milik layar: komentar yang menempel tepat di atas tag,
 * tag + isinya, dan baris buangan yang menempel tepat di bawahnya.
 */
function chunkRange(lines: string[], s: Screen, dropped: Set<number>): [number, number] {
  let start = s.line - 1
  while (start > 0 && isComment(lines[start - 1])) start--
  return [start, blockEnd(lines, s, dropped)]
}

/** Hapus baris kosong ganda di sekitar posisi `at` */
function collapseBlanks(lines: string[], at: number): string[] {
  const out = [...lines]
  while (at > 0 && at < out.length && isBlank(out[at - 1]) && isBlank(out[at])) out.splice(at, 1)
  while (out.length && at === 0 && isBlank(out[0])) out.shift()
  return out
}

function prevClockOf(parsed: ParseResult, index: number) {
  return index > 0 ? parsed.screens[index - 1].clock : DEFAULT_CLOCK
}

/**
 * Ganti layar ke-`index` dengan data baru.
 * Baris "asing" di dalam layar (kosong, komentar, baris yang dibuang parser) disisipkan
 * kembali setelah jumlah baris isi yang sama seperti sebelumnya.
 */
export function replaceScreen(text: string, index: number, screen: Screen): string {
  const parsed = parseScript(text)
  const old = parsed.screens[index]
  if (!old) return text
  const lines = splitLines(text)
  const dropped = new Set(parsed.droppedLines)

  const foreign: { after: number; text: string }[] = []
  let content = 0
  for (let n = old.line + 1; n <= old.endLine; n++) {
    const l = lines[n - 1]
    if (isBlank(l) || isComment(l) || dropped.has(n)) foreign.push({ after: content, text: l })
    else content++
  }

  const [head, ...body] = serializeScreen(screen, prevClockOf(parsed, index)).split('\n')
  const merged: string[] = []
  let fi = 0
  for (let c = 0; c <= body.length; c++) {
    while (fi < foreign.length && Math.min(foreign[fi].after, body.length) === c) merged.push(foreign[fi++].text)
    if (c < body.length) merged.push(body[c])
  }
  return [...lines.slice(0, old.line - 1), head, ...merged, ...lines.slice(old.endLine)].join('\n')
}

/**
 * Sisipkan teks layar baru setelah layar ke-`index` (index < 0 → di awal, sebelum layar pertama).
 * Mengembalikan teks baru dan indeks layar yang disisipkan.
 */
export function insertScreenAfter(text: string, index: number, snippet: string): { text: string; index: number } {
  const parsed = parseScript(text)
  const lines = splitLines(text)
  const snip = splitLines(snippet.replace(/\n+$/, ''))
  let pos: number
  if (!parsed.screens.length) {
    pos = lines.length
    while (pos > 0 && isBlank(lines[pos - 1])) pos--
  } else if (index < 0) {
    pos = chunkRange(lines, parsed.screens[0], new Set(parsed.droppedLines))[0]
  } else {
    pos = blockEnd(lines, parsed.screens[Math.min(index, parsed.screens.length - 1)], new Set(parsed.droppedLines))
  }
  const before = lines.slice(0, pos)
  const after = lines.slice(pos)
  const ins = [...(before.length && !isBlank(before[before.length - 1]) ? [''] : []), ...snip]
  if (after.length && !isBlank(after[0])) ins.push('')
  if (!after.length) ins.push('')
  const next = [...before, ...ins, ...after].join('\n')
  return { text: next, index: !parsed.screens.length ? 0 : index < 0 ? 0 : Math.min(index, parsed.screens.length - 1) + 1 }
}

/** Hapus layar beserta komentar yang menempel tepat di atasnya */
export function deleteScreen(text: string, index: number): string {
  const parsed = parseScript(text)
  const s = parsed.screens[index]
  if (!s) return text
  const lines = splitLines(text)
  const [a, b] = chunkRange(lines, s, new Set(parsed.droppedLines))
  const rest = [...lines.slice(0, a), ...lines.slice(b)]
  return collapseBlanks(rest, a).join('\n')
}

/** Salin layar (persis seperti teksnya) tepat setelah aslinya */
export function duplicateScreen(text: string, index: number): { text: string; index: number } {
  const parsed = parseScript(text)
  const s = parsed.screens[index]
  if (!s) return { text, index }
  const lines = splitLines(text)
  return insertScreenAfter(text, index, lines.slice(s.line - 1, s.endLine).join('\n'))
}

/** Pindahkan layar `from` sehingga menjadi layar ke-`to` */
export function moveScreen(text: string, from: number, to: number): string {
  const parsed = parseScript(text)
  const s = parsed.screens[from]
  if (!s || from === to) return text
  const lines = splitLines(text)
  const [a, b] = chunkRange(lines, s, new Set(parsed.droppedLines))
  const chunk = lines.slice(a, b)

  const without = collapseBlanks([...lines.slice(0, a), ...lines.slice(b)], a)
  const rest = without.join('\n')
  const parsed2 = parseScript(rest)
  if (to >= parsed2.screens.length) {
    let end = without.length
    while (end > 0 && isBlank(without[end - 1])) end--
    return [...without.slice(0, end), '', ...chunk, ''].join('\n')
  }
  const [ta] = chunkRange(without, parsed2.screens[to], new Set(parsed2.droppedLines))
  const before = without.slice(0, ta)
  const ins = [...(before.length && !isBlank(before[before.length - 1]) ? [''] : []), ...chunk, '']
  return [...before, ...ins, ...without.slice(ta)].join('\n')
}
