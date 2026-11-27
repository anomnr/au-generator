import type { ReactNode } from 'react'
import { AtSign, Bell, Camera, Mail, MessageCircle, MessageSquare, Music2, Phone, ShoppingBag, Video } from 'lucide-react'
import { colorForName } from '../lib/util'

interface AppStyle {
  bg: string
  icon: ReactNode
}

/** Ikon aplikasi generik buatan sendiri (bukan logo resmi) */
export function appStyle(app: string, size = 22): AppStyle {
  const a = app.trim().toLowerCase()
  const white = { color: '#fff', size, strokeWidth: 2.2 }
  if (/^(chat|wa|whatsapp|obrolan)$/.test(a))
    return { bg: 'linear-gradient(180deg,#5ef08a,#1fb954)', icon: <MessageCircle {...white} fill="#fff" /> }
  if (/^(x|twitter|tweet)$/.test(a)) return { bg: '#0f0f0f', icon: <AtSign {...white} /> }
  if (/^(instagram|ig|insta)$/.test(a))
    return {
      bg: 'radial-gradient(circle at 30% 110%, #fdd56b 0%, #fd7b4a 30%, #e43a6f 55%, #b02fc4 80%, #6a3ef0 100%)',
      icon: <Camera {...white} />,
    }
  if (/^(telepon|phone|panggilan|call)$/.test(a))
    return { bg: 'linear-gradient(180deg,#5ef08a,#1fb954)', icon: <Phone {...white} fill="#fff" /> }
  if (/^(video ?call|vc|facetime)$/.test(a))
    return { bg: 'linear-gradient(180deg,#5ef08a,#1fb954)', icon: <Video {...white} fill="#fff" /> }
  if (/^(sms|pesan|messages)$/.test(a))
    return { bg: 'linear-gradient(180deg,#6ee86f,#31c13a)', icon: <MessageSquare {...white} fill="#fff" /> }
  if (/^(email|mail|surel)$/.test(a)) return { bg: 'linear-gradient(180deg,#4fb2ff,#1873f0)', icon: <Mail {...white} /> }
  if (/^(musik|music|lagu)$/.test(a)) return { bg: 'linear-gradient(180deg,#ff6b81,#f0284a)', icon: <Music2 {...white} /> }
  if (/^(shop|belanja|toko)$/.test(a)) return { bg: 'linear-gradient(180deg,#ffa53d,#f36d10)', icon: <ShoppingBag {...white} /> }
  if (!a) return { bg: '#8e8e93', icon: <Bell {...white} /> }
  const c = colorForName(a)
  return {
    bg: c,
    icon: (
      <span style={{ color: '#fff', fontWeight: 700, fontSize: Math.round(size * 0.9) }}>{app.trim().charAt(0).toUpperCase()}</span>
    ),
  }
}

export function AppIcon({ app, size = 38, radius = 9 }: { app: string; size?: number; radius?: number }) {
  const s = appStyle(app, Math.round(size * 0.55))
  return (
    <div
      className="flex shrink-0 items-center justify-center"
      style={{ width: size, height: size, borderRadius: radius, background: s.bg }}
    >
      {s.icon}
    </div>
  )
}
