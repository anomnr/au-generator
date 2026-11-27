import { describe, expect, it } from 'vitest'
import { parseStatsLine } from '../../parser'
import { statsLine } from '../../parser/serialize'
import { formatCount, randomStats } from './TweetEditors'

describe('statistik tweet', () => {
  it('format angka gaya Indonesia', () => {
    expect(formatCount(850)).toBe('850')
    expect(formatCount(1234)).toBe('1,2rb')
    expect(formatCount(5000)).toBe('5rb')
    expect(formatCount(56_400)).toBe('56rb')
    expect(formatCount(2_100_000)).toBe('2,1jt')
  })

  it('angka acak masuk akal dan bisa di-parse ulang', () => {
    let seed = 1
    const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
    for (let i = 0; i < 50; i++) {
      const st = randomStats(rand)
      expect(parseStatsLine(statsLine(st)!)).toEqual(st)
    }
  })
})
