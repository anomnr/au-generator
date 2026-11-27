import { useCallback, useRef, useState } from 'react'

const LIMIT = 300
const MERGE_MS = 1200

/**
 * Riwayat undo/redo untuk teks naskah (berlaku di Mode Visual & Mode Naskah).
 * Perubahan beruntun dengan `mergeKey` yang sama (mis. mengetik) digabung jadi satu langkah.
 */
export function useScriptHistory(script: string, setScript: (s: string) => void) {
  const past = useRef<string[]>([])
  const future = useRef<string[]>([])
  const last = useRef<{ key?: string; t: number }>({ t: 0 })
  const current = useRef(script)
  current.current = script
  const [, rerender] = useState(0)

  const update = useCallback(
    (next: string, mergeKey?: string) => {
      const cur = current.current
      if (next === cur) return
      const now = Date.now()
      const merge = !!mergeKey && last.current.key === mergeKey && now - last.current.t < MERGE_MS
      if (!merge) {
        past.current.push(cur)
        if (past.current.length > LIMIT) past.current.shift()
      }
      future.current = []
      last.current = { key: mergeKey, t: now }
      current.current = next
      setScript(next)
      rerender((n) => n + 1)
    },
    [setScript],
  )

  const step = useCallback(
    (from: { current: string[] }, to: { current: string[] }): string | null => {
      const target = from.current.pop()
      if (target === undefined) return null
      to.current.push(current.current)
      last.current = { t: 0 }
      current.current = target
      setScript(target)
      rerender((n) => n + 1)
      return target
    },
    [setScript],
  )

  const undo = useCallback(() => step(past, future), [step])
  const redo = useCallback(() => step(future, past), [step])

  return { update, undo, redo, canUndo: past.current.length > 0, canRedo: future.current.length > 0 }
}

/** Posisi karakter pertama yang berbeda (untuk menaruh kursor setelah undo) */
export function firstDiff(a: string, b: string): number {
  const n = Math.min(a.length, b.length)
  let i = 0
  while (i < n && a[i] === b[i]) i++
  return i
}
