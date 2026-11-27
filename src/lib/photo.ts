/** Utilitas foto profil: baca file, crop persegi, kecilkan & kompres. */

export const AVATAR_SIZE = 256
export const AVATAR_QUALITY = 0.85

export interface CropArea {
  x: number
  y: number
  width: number
  height: number
}

/** Ambil file gambar pertama dari clipboard / drag & drop */
export function imageFileFrom(data: DataTransfer | null | undefined): File | null {
  if (!data) return null
  for (const f of Array.from(data.files ?? [])) if (f.type.startsWith('image/')) return f
  for (const item of Array.from(data.items ?? [])) {
    if (item.kind === 'file' && item.type.startsWith('image/')) {
      const f = item.getAsFile()
      if (f) return f
    }
  }
  return null
}

/** Pesan yang ramah kalau file bukan gambar yang bisa dibaca browser */
export function photoFileProblem(file: File): string | null {
  const t = file.type.toLowerCase()
  if (/hei[cf]/.test(t) || /\.hei[cf]$/i.test(file.name))
    return 'Foto HEIC (format iPhone) belum didukung browser. Ubah dulu ke JPG, atau screenshot fotonya lalu upload screenshot itu.'
  if (t && !t.startsWith('image/')) return 'File ini bukan gambar.'
  if (file.size > 25 * 1024 * 1024) return 'Fotonya terlalu besar (maks. 25 MB).'
  return null
}

export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('Gambar tidak bisa dibaca'))
    img.src = src
  })
}

let webpSupport: boolean | null = null
function supportsWebp(): boolean {
  if (webpSupport == null) {
    const c = document.createElement('canvas')
    c.width = c.height = 1
    webpSupport = c.toDataURL('image/webp').startsWith('data:image/webp')
  }
  return webpSupport
}

/**
 * Potong area persegi dari gambar lalu kecilkan ke maks. `size`×`size`.
 * Hasilnya WebP (atau JPEG kalau browser tidak bisa membuat WebP), kualitas ±0,85.
 */
export async function cropToDataUrl(src: string, area: CropArea, size = AVATAR_SIZE, quality = AVATAR_QUALITY): Promise<string> {
  const img = await loadImage(src)
  const side = Math.max(1, Math.round(Math.min(size, area.width, area.height)))
  const canvas = document.createElement('canvas')
  canvas.width = side
  canvas.height = side
  const g = canvas.getContext('2d')
  if (!g) throw new Error('Canvas tidak tersedia')
  const webp = supportsWebp()
  if (!webp) {
    // JPEG tidak punya transparansi
    g.fillStyle = '#ffffff'
    g.fillRect(0, 0, side, side)
  }
  g.imageSmoothingQuality = 'high'
  g.drawImage(img, area.x, area.y, area.width, area.height, 0, 0, side, side)
  return canvas.toDataURL(webp ? 'image/webp' : 'image/jpeg', quality)
}

/** Ekstensi file dari data URL ("webp", "jpg", ...) */
export function extensionOf(dataUrl: string): string {
  const mime = /^data:([^;,]+)/.exec(dataUrl)?.[1] ?? ''
  return MIME_EXT[mime] ?? 'png'
}

export const MIME_EXT: Record<string, string> = {
  'image/webp': 'webp',
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/gif': 'gif',
  'image/svg+xml': 'svg',
  'image/avif': 'avif',
}
