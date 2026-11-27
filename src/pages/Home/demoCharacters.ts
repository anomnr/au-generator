/**
 * Karakter & gambar contoh untuk demo homepage. Fotonya ilustrasi SVG buatan
 * sendiri (bukan foto orang sungguhan), supaya pengunjung langsung melihat
 * bahwa avatar bisa diganti foto.
 */
import type { Asset, Character } from '../../state/types'
import { colorForName, defaultUsername } from '../../lib/util'

type Hair = 'short' | 'long' | 'bun' | 'curly' | 'hijab' | 'side'

interface Look {
  bg: [string, string]
  skin: string
  hair: string
  style: Hair
  shirt: string
}

const svgUrl = (svg: string) => `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`

function hairBack(l: Look): string {
  switch (l.style) {
    case 'long':
      return `<path d="M34 58c0-24 13-36 30-36s30 12 30 36v44H34z" fill="${l.hair}"/>`
    case 'bun':
      return `<circle cx="64" cy="22" r="13" fill="${l.hair}"/>`
    case 'curly':
      return [22, 34, 46].map((y, i) => `<circle cx="${38 - i * 2}" cy="${y + 14}" r="11" fill="${l.hair}"/><circle cx="${90 + i * 2}" cy="${y + 14}" r="11" fill="${l.hair}"/>`).join('')
    case 'hijab':
      return `<path d="M30 70c0-30 15-46 34-46s34 16 34 46v34H30z" fill="${l.hair}"/>`
    default:
      return ''
  }
}

function hairFront(l: Look): string {
  switch (l.style) {
    case 'short':
      return `<path d="M39 54c-1-19 10-31 25-31 16 0 27 11 26 30-6-9-14-13-26-13-11 0-19 5-25 14z" fill="${l.hair}"/>`
    case 'side':
      return `<path d="M39 56c-2-21 10-33 26-33 15 0 26 10 25 27-12-1-24-6-31-14-4 9-11 15-20 20z" fill="${l.hair}"/>`
    case 'long':
    case 'bun':
      return `<path d="M40 52c0-17 10-28 24-28s24 11 24 28c-8-8-15-11-24-11s-17 3-24 11z" fill="${l.hair}"/>`
    case 'curly':
      return [40, 52, 64, 76, 88].map((x) => `<circle cx="${x}" cy="${x % 24 === 4 ? 30 : 34}" r="10" fill="${l.hair}"/>`).join('')
    case 'hijab':
      return `<path d="M38 60c0-22 11-34 26-34s26 12 26 34c-6-10-15-15-26-15s-20 5-26 15z" fill="${l.hair}" opacity="0.92"/>`
  }
}

function avatarSvg(l: Look): string {
  const shade = 'rgba(0,0,0,0.12)'
  return svgUrl(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">` +
      `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${l.bg[0]}"/><stop offset="1" stop-color="${l.bg[1]}"/></linearGradient></defs>` +
      `<rect width="128" height="128" fill="url(#g)"/>` +
      hairBack(l) +
      `<path d="M18 128c3-25 23-40 46-40s43 15 46 40z" fill="${l.shirt}"/>` +
      `<rect x="55" y="70" width="18" height="20" rx="8" fill="${l.skin}"/><rect x="55" y="72" width="18" height="8" fill="${shade}"/>` +
      `<ellipse cx="64" cy="56" rx="23" ry="26" fill="${l.skin}"/>` +
      hairFront(l) +
      `<circle cx="55" cy="59" r="2.8" fill="#2b2118"/><circle cx="73" cy="59" r="2.8" fill="#2b2118"/>` +
      `<circle cx="50" cy="67" r="4" fill="#ff8a8a" opacity="0.35"/><circle cx="78" cy="67" r="4" fill="#ff8a8a" opacity="0.35"/>` +
      `<path d="M57 69q7 6 14 0" stroke="#2b2118" stroke-width="2.4" fill="none" stroke-linecap="round"/>` +
      `</svg>`,
  )
}

const LOOKS: Record<string, Look> = {
  Nadia: { bg: ['#fbcfe8', '#c4b5fd'], skin: '#f2c9a5', hair: '#3b2a24', style: 'long', shirt: '#7c3aed' },
  Bagas: { bg: ['#bae6fd', '#99f6e4'], skin: '#c98e62', hair: '#1f1a17', style: 'short', shirt: '#0f766e' },
  Rendra: { bg: ['#fde68a', '#fca5a5'], skin: '#e0ac85', hair: '#2a1f1a', style: 'side', shirt: '#1d4ed8' },
  Raka: { bg: ['#c7d2fe', '#a5f3fc'], skin: '#d9a27a', hair: '#231a15', style: 'side', shirt: '#334155' },
  Sena: { bg: ['#fecdd3', '#fde68a'], skin: '#f1c7a3', hair: '#5b3a29', style: 'bun', shirt: '#db2777' },
  Bima: { bg: ['#d9f99d', '#86efac'], skin: '#b97f55', hair: '#1c1917', style: 'curly', shirt: '#ea580c' },
  Tara: { bg: ['#e9d5ff', '#fbcfe8'], skin: '#f5d0b0', hair: '#7c4a2d', style: 'long', shirt: '#0891b2' },
  Dimas: { bg: ['#fed7aa', '#fef08a'], skin: '#cf9a70', hair: '#292524', style: 'short', shirt: '#4d7c0f' },
  Mama: { bg: ['#fbcfe8', '#fecaca'], skin: '#e8b48f', hair: '#9d174d', style: 'hijab', shirt: '#be185d' },
}

export const DEMO_CHARACTERS: Character[] = Object.entries(LOOKS).map(([name, look]) => ({
  id: `demo-${name.toLowerCase()}`,
  name,
  username: defaultUsername(name),
  color: colorForName(name),
  verified: false,
  avatar: avatarSvg(look),
}))

const groupSvg = svgUrl(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">` +
    `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#a78bfa"/><stop offset="1" stop-color="#f472b6"/></linearGradient></defs>` +
    `<rect width="128" height="128" fill="url(#g)"/>` +
    `<rect x="30" y="80" width="68" height="14" rx="3" fill="#fde68a"/><rect x="30" y="80" width="8" height="14" fill="#f59e0b"/>` +
    `<rect x="36" y="64" width="58" height="14" rx="3" fill="#a5f3fc"/><rect x="36" y="64" width="8" height="14" fill="#0891b2"/>` +
    `<rect x="33" y="48" width="62" height="14" rx="3" fill="#fecaca"/><rect x="33" y="48" width="8" height="14" fill="#dc2626"/>` +
    `<path d="M78 30l14 4-6 12-12-4z" fill="#fff" opacity="0.9"/>` +
    `</svg>`,
)

export const DEMO_ASSETS: Asset[] = [{ name: 'grup-nugas.svg', dataUrl: groupSvg }]
