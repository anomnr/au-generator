/** Utilitas jam HH:MM */

const TIME_RE = /^(\d{1,2})[:.](\d{2})$/

export function parseTime(value: string): number | null {
  const m = TIME_RE.exec(value.trim())
  if (!m) return null
  const h = Number(m[1])
  const min = Number(m[2])
  if (h > 23 || min > 59) return null
  return h * 60 + min
}

export function isTime(value: string): boolean {
  return parseTime(value) !== null
}

export function formatTime(minutes: number): string {
  const total = ((minutes % 1440) + 1440) % 1440
  const h = Math.floor(total / 60)
  const m = total % 60
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
}

/** Normalisasi "9.05" → "09:05". Mengembalikan null jika bukan jam valid. */
export function normalizeTime(value: string): string | null {
  const t = parseTime(value)
  return t === null ? null : formatTime(t)
}

export function addMinutes(time: string, delta: number): string {
  const t = parseTime(time)
  return t === null ? time : formatTime(t + delta)
}
