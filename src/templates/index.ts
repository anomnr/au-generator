import contoh from './contoh'
import dramaGrup from './drama-grup'
import salahKirim from './salah-kirim'
import threadCurhat from './thread-curhat'
import dmGebetan from './dm-gebetan'
import teleponMalam from './telepon-malam'
import type { Template } from './types'

export type { Template }

/** Urutan di sini = urutan kartu di homepage */
export const TEMPLATES: Template[] = [contoh, dramaGrup, salahKirim, threadCurhat, dmGebetan, teleponMalam]

export function getTemplate(id: string | null | undefined): Template | undefined {
  return id ? TEMPLATES.find((t) => t.id === id) : undefined
}

/** True kalau naskah bukan naskah buatan user (kosong / sama persis dengan salah satu template) */
export function isPristineScript(script: string): boolean {
  return !script.trim() || TEMPLATES.some((t) => t.script === script)
}
