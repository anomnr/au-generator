import { forwardRef, useImperativeHandle, useMemo, useRef, type ReactNode } from 'react'
import { isScreenTag, type ParseWarning } from '../parser'
import { cx } from '../lib/util'

const GUTTER = 46
const LINE_H = 20

export interface EditorHandle {
  jumpToLine: (line: number) => void
  insertAtCursor: (text: string) => void
  /** Taruh kursor di posisi karakter tertentu (dipakai setelah undo/redo) */
  setCaret: (pos: number) => void
}

interface EditorProps {
  value: string
  onChange: (v: string) => void
  warnings: ParseWarning[]
  onCursorLine?: (line: number) => void
}

const TAG_LINE_RE = /^(\s*)(\[)([a-zA-Z][\w-]*)(.*?)(\])(\s*)$/
const INLINE_TOKEN_RE = /\[[a-zA-Z][\w-]*(?::[^\]]*)?\]/g

function highlightInline(text: string, keyBase: string): ReactNode[] {
  const out: ReactNode[] = []
  let last = 0
  let m: RegExpExecArray | null
  INLINE_TOKEN_RE.lastIndex = 0
  let k = 0
  while ((m = INLINE_TOKEN_RE.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index))
    out.push(
      <span key={`${keyBase}-${k++}`} className="text-sky-300">
        {m[0]}
      </span>,
    )
    last = m.index + m[0].length
  }
  if (last < text.length) out.push(text.slice(last))
  return out
}

/** Highlight satu baris. Hanya mengubah warna (bukan ketebalan) supaya lebar huruf tetap sama dengan textarea. */
export function highlightLine(line: string): ReactNode {
  const t = line.trim()
  if (!t) return line
  if (t.startsWith('//')) return <span className="text-zinc-500">{line}</span>

  const tag = TAG_LINE_RE.exec(line)
  if (tag && isScreenTag(tag[3])) {
    const args = tag[4]
    const colon = args.indexOf(':')
    return (
      <>
        {tag[1]}
        <span className="text-violet-400">{tag[2]}</span>
        <span className="text-violet-300">{tag[3]}</span>
        {colon >= 0 ? (
          <>
            <span className="text-violet-400">{args.slice(0, colon + 1)}</span>
            <span className="text-amber-200">{args.slice(colon + 1)}</span>
          </>
        ) : (
          <span className="text-amber-200">{args}</span>
        )}
        <span className="text-violet-400">{tag[5]}</span>
        {tag[6]}
      </>
    )
  }

  if (/^\s*(-{3,}|--\s*\w+)\s*$/.test(line)) return <span className="text-zinc-500">{line}</span>
  if (/^\s*!/.test(line)) return <span className="text-amber-300">{line}</span>
  if (/^\s*~/.test(line)) return <span className="text-zinc-400">{line}</span>

  const msg = /^(\s*>?\s*)([^:[\]|]{1,40}?)(:)(.*)$/.exec(line)
  if (msg) {
    const outgoing = msg[1].includes('>')
    return (
      <>
        <span className="text-emerald-400">{msg[1]}</span>
        <span className={outgoing ? 'text-emerald-300' : 'text-pink-300'}>{msg[2]}</span>
        <span className="text-zinc-500">{msg[3]}</span>
        {highlightInline(msg[4], 'm')}
      </>
    )
  }
  if (line.includes('|')) {
    return line.split('|').flatMap((part, i) =>
      i === 0
        ? highlightInline(part, `p${i}`)
        : [
            <span key={`bar${i}`} className="text-zinc-500">
              |
            </span>,
            ...highlightInline(part, `p${i}`),
          ],
    )
  }
  return highlightInline(line, 'l')
}

export const Editor = forwardRef<EditorHandle, EditorProps>(function Editor(
  { value, onChange, warnings, onCursorLine },
  ref,
) {
  const scrollerRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const preRef = useRef<HTMLPreElement>(null)

  const lines = useMemo(() => value.split('\n'), [value])
  const warnLines = useMemo(() => {
    const m = new Map<number, string>()
    for (const w of warnings) m.set(w.line, m.has(w.line) ? `${m.get(w.line)}\n${w.message}` : w.message)
    return m
  }, [warnings])
  const highlighted = useMemo(() => lines.map((l) => highlightLine(l)), [lines])

  const lineAt = (pos: number) => value.slice(0, pos).split('\n').length

  const ensureVisible = (line: number, center = false) => {
    const scroller = scrollerRef.current
    const row = preRef.current?.children[line - 1] as HTMLElement | undefined
    if (!scroller || !row) return
    const top = row.offsetTop
    const bottom = top + row.offsetHeight
    if (center) {
      scroller.scrollTop = Math.max(0, top - scroller.clientHeight / 3)
    } else if (top < scroller.scrollTop + 8) {
      scroller.scrollTop = top - 8
    } else if (bottom > scroller.scrollTop + scroller.clientHeight - 8) {
      scroller.scrollTop = bottom - scroller.clientHeight + 8
    }
  }

  const reportCursor = () => {
    const ta = textareaRef.current
    if (!ta) return
    const line = lineAt(ta.selectionStart)
    onCursorLine?.(line)
    requestAnimationFrame(() => ensureVisible(lineAt(ta.selectionEnd)))
  }

  useImperativeHandle(ref, () => ({
    jumpToLine(line: number) {
      const ta = textareaRef.current
      if (!ta) return
      const ls = value.split('\n')
      const idx = Math.max(0, Math.min(line, ls.length) - 1)
      const pos = ls.slice(0, idx).reduce((n, l) => n + l.length + 1, 0)
      ta.focus({ preventScroll: true })
      ta.setSelectionRange(pos, pos + (ls[idx]?.length ?? 0))
      requestAnimationFrame(() => ensureVisible(idx + 1, true))
    },
    setCaret(pos: number) {
      const ta = textareaRef.current
      if (!ta) return
      requestAnimationFrame(() => {
        const p = Math.min(pos, ta.value.length)
        ta.focus({ preventScroll: true })
        ta.setSelectionRange(p, p)
        ensureVisible(ta.value.slice(0, p).split('\n').length)
      })
    },
    insertAtCursor(text: string) {
      const ta = textareaRef.current
      if (!ta) return
      const { selectionStart: s, selectionEnd: e } = ta
      const next = value.slice(0, s) + text + value.slice(e)
      onChange(next)
      requestAnimationFrame(() => {
        ta.focus()
        ta.setSelectionRange(s + text.length, s + text.length)
      })
    },
  }))

  const shared = 'm-0 font-mono text-[13px] whitespace-pre-wrap break-words py-3 pr-4 tracking-normal'

  return (
    <div ref={scrollerRef} className="script-editor thin-scroll relative h-full overflow-auto bg-zinc-950">
      <div className="relative min-h-full">
        <pre
          ref={preRef}
          aria-hidden
          className={cx(shared, 'pointer-events-none text-zinc-200')}
          style={{ paddingLeft: GUTTER, lineHeight: `${LINE_H}px` }}
        >
          {highlighted.map((h, i) => {
            const warn = warnLines.get(i + 1)
            return (
              <div key={i} className={cx('relative', warn && 'bg-red-500/10')} style={{ minHeight: LINE_H }}>
                <span
                  className={cx(
                    'absolute select-none text-right text-[11px]',
                    warn ? 'font-semibold text-red-400' : 'text-zinc-600',
                  )}
                  style={{ left: -GUTTER, width: GUTTER - 12 }}
                >
                  {warn ? '⚠' : ''}
                  {i + 1}
                </span>
                {h}
                {'​'}
              </div>
            )
          })}
        </pre>
        <textarea
          ref={textareaRef}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onSelect={reportCursor}
          onKeyDown={(e) => {
            if (e.key === 'Tab' && !e.shiftKey) {
              e.preventDefault()
              document.execCommand?.('insertText', false, '  ')
            }
          }}
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          autoComplete="off"
          aria-label="Editor naskah"
          className={cx(
            shared,
            'absolute inset-0 h-full w-full resize-none overflow-hidden border-0 bg-transparent text-transparent caret-zinc-100 outline-none',
          )}
          style={{ paddingLeft: GUTTER, lineHeight: `${LINE_H}px` }}
        />
      </div>
    </div>
  )
})
