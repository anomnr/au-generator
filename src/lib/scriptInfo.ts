/** Judul dari komentar pertama (atau baris pertama) naskah */
export function scriptTitle(script: string): string {
  const lines = script
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
  const comment = lines.find((l) => l.startsWith('//'))
  const raw = comment ? comment.replace(/^\/\/+/, '') : (lines[0] ?? '')
  const clean = raw.replace(/^[\s=\-*#]+|[\s=\-*#]+$/g, '').trim()
  return clean || 'Naskah tanpa judul'
}

/** "5 menit yang lalu", "kemarin", dst. */
export function timeAgo(ts: number, now = Date.now()): string {
  const rtf = new Intl.RelativeTimeFormat('id', { numeric: 'auto' })
  const sec = Math.round((ts - now) / 1000)
  const abs = Math.abs(sec)
  if (abs < 60) return 'barusan'
  if (abs < 3600) return rtf.format(Math.round(sec / 60), 'minute')
  if (abs < 86400) return rtf.format(Math.round(sec / 3600), 'hour')
  if (abs < 86400 * 30) return rtf.format(Math.round(sec / 86400), 'day')
  return new Date(ts).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })
}
