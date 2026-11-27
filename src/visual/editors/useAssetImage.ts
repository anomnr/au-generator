import { useVisual } from '../context'

/** data URL gambar dari panel Gambar (atau URL langsung) untuk thumbnail di form */
export function useAssetsImage(name: string): string | undefined {
  const { assets } = useVisual()
  const a = assets.find((x) => x.name.toLowerCase() === name.toLowerCase())
  if (a) return a.dataUrl
  return /^(https?:|data:)/i.test(name) ? name : undefined
}
