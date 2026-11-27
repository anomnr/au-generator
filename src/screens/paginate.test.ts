import { describe, expect, it } from 'vitest'
import { paginate } from './Paginated'

describe('pemecahan halaman', () => {
  it('mengisi halaman sampai penuh sebelum pindah', () => {
    expect(paginate([100, 100, 100, 100], 300)).toEqual([
      [0, 3],
      [3, 4],
    ])
  })

  it('item yang pas persis masih masuk', () => {
    expect(paginate([150, 150], 300)).toEqual([[0, 2]])
  })

  it('tinggi sebagai pembuka halaman dipakai untuk item pertama tiap halaman', () => {
    // item ke-3 jadi pembuka halaman 2 dan butuh 140 (nama pengirim muncul lagi), bukan 100;
    // jadi item ke-4 (100) tidak lagi muat di halaman 2: 140 + 100 > 230
    expect(paginate([100, 100, 100, 100], 230, [120, 140, 140, 140])).toEqual([
      [0, 2],
      [2, 3],
      [3, 4],
    ])
    // tanpa tinggi pembuka, item ke-4 masih muat di halaman 2
    expect(paginate([100, 100, 100, 100], 230)).toEqual([
      [0, 2],
      [2, 4],
    ])
    expect(paginate([100, 100, 100], 230, [100, 100, 100])).toEqual([
      [0, 2],
      [2, 3],
    ])
  })

  it('item yang lebih tinggi dari satu halaman tetap ditaruh sendiri', () => {
    expect(paginate([50, 500, 50], 300)).toEqual([
      [0, 1],
      [1, 2],
      [2, 3],
    ])
  })

  it('daftar kosong = satu halaman kosong', () => {
    expect(paginate([], 300)).toEqual([[0, 0]])
  })
})
