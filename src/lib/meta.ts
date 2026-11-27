import { useEffect } from 'react'

export interface PageMeta {
  title: string
  description: string
}

export const HOME_META: PageMeta = {
  title: 'AU Generator — bikin screenshot AU tinggal nulis cerita',
  description:
    'Tulis naskah AU sekali, semua screenshot chat, tweet, DM, notifikasi, sampai telepon jadi otomatis. Gratis, tanpa login, langsung di browser.',
}

export const EDITOR_META: PageMeta = {
  title: 'Editor · AU Generator',
  description: 'Tulis naskah AU dan download semua screenshot-nya sekaligus dalam satu file .zip.',
}

function setMeta(attr: 'name' | 'property', key: string, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`)
  if (!el) {
    el = document.createElement('meta')
    el.setAttribute(attr, key)
    document.head.appendChild(el)
  }
  el.content = content
}

/** Atur <title> dan meta description per halaman */
export function useDocumentMeta(meta: PageMeta) {
  useEffect(() => {
    document.title = meta.title
    setMeta('name', 'description', meta.description)
    setMeta('property', 'og:title', meta.title)
    setMeta('property', 'og:description', meta.description)
  }, [meta])
}
