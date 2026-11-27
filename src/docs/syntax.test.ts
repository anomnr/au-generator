import { describe, expect, it } from 'vitest'
import { parseScript } from '../parser'
import { MESSAGE_SYNTAX, SCREEN_TAG_SYNTAX } from './syntax'

describe('cheat sheet format naskah', () => {
  it.each(SCREEN_TAG_SYNTAX.map((s) => [s.code.split('\n')[0], s] as const))('tag %s valid', (_, item) => {
    const r = parseScript((item.context ?? '') + item.code)
    expect(r.warnings).toEqual([])
    expect(r.screens).toHaveLength(1)
  })

  it.each(MESSAGE_SYNTAX.map((s) => [s.code, s] as const))('sintaks %s valid', (_, item) => {
    const r = parseScript((item.context ?? '') + item.code)
    expect(r.warnings).toEqual([])
  })

  it('mencakup semua jenis layar', () => {
    const kinds = new Set(SCREEN_TAG_SYNTAX.flatMap((s) => parseScript(s.code).screens.map((x) => x.kind)))
    expect(kinds.size).toBe(11)
  })
})
