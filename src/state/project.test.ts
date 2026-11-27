import { describe, expect, it } from 'vitest'
import JSZip from 'jszip'
import { buildProjectZip, bytesToDataUrl, dataUrlToBytes, ProjectError, projectFileName, readProjectZip, type ProjectData } from './project'
import { SAMPLE_SCRIPT } from '../sample'
import { DEFAULT_SETTINGS, type Character } from './types'

const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=='
const WEBP = 'data:image/webp;base64,UklGRhoAAABXRUJQVlA4TA0AAAAvAAAAEAcQERGIiP4HAA=='
const JPG = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA='

const char = (name: string, avatar?: string, extra: Partial<Character> = {}): Character => ({
  id: 'id-' + name.toLowerCase(),
  name,
  username: name.toLowerCase(),
  color: '#7c3aed',
  verified: name === 'Sena',
  avatar,
  ...extra,
})

const project = (): ProjectData => ({
  script: SAMPLE_SCRIPT,
  characters: [
    char('Raka', 'idb:raka1'),
    char('Sena', 'idb:sena1'),
    char('Bima', 'https://contoh.com/bima.jpg'),
    char('Dimas'),
    char('Aku', 'idb:aku1', { self: true }),
  ],
  assets: [
    { name: 'dapur.jpg', dataUrl: JPG },
    { name: 'foto-grup-kosan-lt-2.webp', dataUrl: WEBP },
    { name: 'story sena.png', dataUrl: PNG },
  ],
  images: { raka1: WEBP, sena1: JPG, aku1: PNG, yatim: PNG },
  settings: { ...DEFAULT_SETTINGS, theme: 'dark', scale: 3 },
})

describe('ekspor-impor proyek', () => {
  it('bolak-balik tanpa ada data yang hilang', async () => {
    const p = project()
    const back = await readProjectZip(await buildProjectZip(p))
    expect(back.script).toBe(p.script)
    expect(back.characters).toEqual(p.characters)
    expect(back.assets).toEqual(p.assets)
    expect(back.settings).toEqual(p.settings)
    // hanya foto yang dipakai karakter yang ikut
    expect(back.images).toEqual({ raka1: WEBP, sena1: JPG, aku1: PNG })
  })

  it('isi zip mudah dibaca: naskah.txt, proyek.json, foto/, gambar/', async () => {
    const zip = await JSZip.loadAsync(await buildProjectZip(project()))
    const files = Object.keys(zip.files).filter((f) => !zip.files[f].dir).sort()
    expect(files).toEqual([
      'BACA-AKU.txt',
      'foto/aku1.png',
      'foto/raka1.webp',
      'foto/sena1.jpg',
      'gambar/001-dapur.jpg',
      'gambar/002-foto-grup-kosan-lt-2.webp',
      'gambar/003-story sena.png',
      'naskah.txt',
      'proyek.json',
    ])
    expect(await zip.file('naskah.txt')!.async('string')).toBe(SAMPLE_SCRIPT)
  })

  it('foto format lama (data URL langsung di karakter) ikut diekspor', async () => {
    const p: ProjectData = { script: '[chat: A]\nA: hai', characters: [char('A', PNG)], assets: [], images: {} }
    const back = await readProjectZip(await buildProjectZip(p))
    const ref = back.characters[0].avatar!
    expect(ref.startsWith('idb:')).toBe(true)
    expect(back.images[ref.slice(4)]).toBe(PNG)
  })

  it('dua kali bolak-balik hasilnya tetap sama', async () => {
    const once = await readProjectZip(await buildProjectZip(project()))
    const twice = await readProjectZip(await buildProjectZip(once))
    expect(twice).toEqual(once)
  })

  it('menolak file yang bukan proyek', async () => {
    await expect(readProjectZip(new Uint8Array([1, 2, 3]))).rejects.toBeInstanceOf(ProjectError)
    const zip = new JSZip()
    zip.file('halo.txt', 'bukan proyek')
    await expect(readProjectZip(await zip.generateAsync({ type: 'uint8array' }))).rejects.toThrow(/bukan ekspor proyek/)
  })
})

describe('data URL', () => {
  it('base64 bolak-balik identik', () => {
    for (const url of [PNG, WEBP, JPG]) {
      const { mime, bytes } = dataUrlToBytes(url)
      expect(bytesToDataUrl(bytes, mime)).toBe(url)
    }
  })

  it('SVG non-base64 tetap terbaca', () => {
    const svg = '<svg xmlns="http://www.w3.org/2000/svg"><rect width="1" height="1"/></svg>'
    const { mime, bytes } = dataUrlToBytes('data:image/svg+xml;utf8,' + encodeURIComponent(svg))
    expect(mime).toBe('image/svg+xml')
    expect(new TextDecoder().decode(bytes)).toBe(svg)
  })
})

it('nama file ekspor dari layar pertama', () => {
  expect(projectFileName('[chat: Kosan Lt. 2 | grup]\nA: b', new Date('2026-11-27T10:00:00Z'))).toBe(
    'au-proyek-kosan-lt-2-2026-11-27.zip',
  )
})
