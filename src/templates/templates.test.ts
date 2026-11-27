import { describe, expect, it } from 'vitest'
import { parseScript } from '../parser'
import { getTemplate, isPristineScript, TEMPLATES } from './index'

describe('template', () => {
  it.each(TEMPLATES.map((t) => [t.id, t] as const))('template "%s" bisa di-parse tanpa peringatan', (_, t) => {
    const r = parseScript(t.script)
    expect(r.warnings).toEqual([])
    expect(r.screens.length).toBeGreaterThan(0)
    expect(t.title).not.toBe('')
    expect(t.description).not.toBe('')
  })

  it('id unik dan aman untuk URL', () => {
    const ids = TEMPLATES.map((t) => t.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const id of ids) expect(id).toMatch(/^[a-z0-9-]+$/)
  })

  it('minimal 6 template', () => {
    expect(TEMPLATES.length).toBeGreaterThanOrEqual(6)
  })

  it('getTemplate & isPristineScript', () => {
    expect(getTemplate('contoh')?.title).toBe('Contoh Lengkap')
    expect(getTemplate('tidak-ada')).toBeUndefined()
    expect(isPristineScript('')).toBe(true)
    expect(isPristineScript(TEMPLATES[2].script)).toBe(true)
    expect(isPristineScript(TEMPLATES[2].script + '\nRaka: tambahan')).toBe(false)
  })
})
