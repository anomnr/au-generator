import { describe, expect, it, vi } from 'vitest'
import { convertHeic, HEIC_MESSAGE, isHeic, photoFileProblem } from './photo'

describe('HEIC/HEIF', () => {
  it('dikenali dari MIME atau ekstensi (MIME sering kosong di Windows)', () => {
    expect(isHeic({ type: 'image/heic', name: 'IMG_0001.HEIC' })).toBe(true)
    expect(isHeic({ type: 'image/heif', name: 'a' })).toBe(true)
    expect(isHeic({ type: '', name: 'IMG_0002.heic' })).toBe(true)
    expect(isHeic({ type: '', name: 'foto.HEIF' })).toBe(true)
    expect(isHeic({ type: 'image/jpeg', name: 'foto.jpg' })).toBe(false)
  })

  it('dikonversi ke JPEG lalu lanjut seperti foto biasa', async () => {
    const jpeg = new Blob([new Uint8Array([0xff, 0xd8, 0xff, 1, 2, 3])], { type: 'image/jpeg' })
    const fake = vi.fn(async () => jpeg)
    const out = await convertHeic(new File([new Uint8Array([1])], 'IMG_0001.HEIC', { type: 'image/heic' }), async () => fake)
    expect(fake).toHaveBeenCalledWith(expect.objectContaining({ toType: 'image/jpeg' }))
    expect(out.name).toBe('IMG_0001.jpg')
    expect(out.type).toBe('image/jpeg')
    expect(out.size).toBe(jpeg.size)
    expect(photoFileProblem(out)).toBeNull()
  })

  it('hasil berupa array (HEIC multi-gambar) → pakai gambar pertama', async () => {
    const a = new Blob([new Uint8Array([1, 2])], { type: 'image/jpeg' })
    const b = new Blob([new Uint8Array([3])], { type: 'image/jpeg' })
    const out = await convertHeic(new File([new Uint8Array([1])], 'x.heif'), async () => async () => [a, b])
    expect(out.size).toBe(2)
  })

  it('kalau konversi gagal, error diteruskan (pemanggil menampilkan pesan HEIC)', async () => {
    const file = new File([new Uint8Array([1])], 'rusak.heic', { type: 'image/heic' })
    await expect(convertHeic(file, async () => async () => Promise.reject(new Error('ERR_LIBHEIF')))).rejects.toThrow()
    await expect(convertHeic(file, async () => async () => new Blob([]))).rejects.toThrow()
    expect(photoFileProblem(file)).toBe(HEIC_MESSAGE)
  })
})
