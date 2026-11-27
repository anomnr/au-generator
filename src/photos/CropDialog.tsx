import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import Cropper, { type Area } from 'react-easy-crop'
import { Loader2, ZoomIn, ZoomOut } from 'lucide-react'

/**
 * Modal crop foto: area persegi dengan tampilan lingkaran, bisa digeser & di-zoom
 * (mouse, scroll, pinch di HP, atau slider).
 */
export function CropDialog({
  src,
  title,
  onCancel,
  onApply,
}: {
  src: string
  title: string
  onCancel: () => void
  onApply: (area: Area) => Promise<void> | void
}) {
  const [crop, setCrop] = useState({ x: 0, y: 0 })
  const [zoom, setZoom] = useState(1)
  const [area, setArea] = useState<Area | null>(null)
  const [busy, setBusy] = useState(false)
  const applyRef = useRef<HTMLButtonElement>(null)
  const dialogRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null
    applyRef.current?.focus()
    return () => prev?.focus?.()
  }, [])

  const apply = async () => {
    if (!area || busy) return
    setBusy(true)
    try {
      await onApply(area)
    } finally {
      setBusy(false)
    }
  }

  return createPortal(
    <div
      className="fixed inset-0 z-[80] flex items-end justify-center bg-black/70 p-0 sm:items-center sm:p-4"
      onKeyDown={(e) => {
        e.stopPropagation()
        if (e.key === 'Escape') onCancel()
        if (e.key === 'Enter' && !(e.target instanceof HTMLButtonElement)) apply()
        // Fokus tetap di dalam modal
        if (e.key === 'Tab') {
          const els = dialogRef.current?.querySelectorAll<HTMLElement>('button, input')
          if (!els?.length) return
          const first = els[0]
          const last = els[els.length - 1]
          if (e.shiftKey && document.activeElement === first) {
            e.preventDefault()
            last.focus()
          } else if (!e.shiftKey && document.activeElement === last) {
            e.preventDefault()
            first.focus()
          }
        }
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="crop-title"
        data-crop-dialog
        className="w-full max-w-md overflow-hidden rounded-t-2xl border border-zinc-800 bg-zinc-950 text-zinc-100 shadow-2xl sm:rounded-2xl"
      >
        <div className="px-4 pb-2 pt-4">
          <h2 id="crop-title" className="text-base font-semibold">
            Atur foto
          </h2>
          <p className="text-xs text-zinc-400">{title} · geser untuk memindah, cubit/scroll untuk zoom</p>
        </div>
        <div className="relative h-[min(78vw,360px)] bg-zinc-900">
          <Cropper
            image={src}
            crop={crop}
            zoom={zoom}
            minZoom={1}
            maxZoom={5}
            aspect={1}
            cropShape="round"
            showGrid={false}
            objectFit="cover"
            onCropChange={setCrop}
            onZoomChange={setZoom}
            onCropComplete={(_, px) => setArea(px)}
          />
        </div>
        <div className="flex items-center gap-3 px-4 pt-3">
          <button
            type="button"
            aria-label="Perkecil"
            onClick={() => setZoom((z) => Math.max(1, +(z - 0.25).toFixed(2)))}
            className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100"
          >
            <ZoomOut size={18} />
          </button>
          <input
            type="range"
            min={1}
            max={5}
            step={0.01}
            value={zoom}
            onChange={(e) => setZoom(Number(e.target.value))}
            aria-label="Zoom"
            className="h-1.5 flex-1 cursor-pointer accent-violet-500"
          />
          <button
            type="button"
            aria-label="Perbesar"
            onClick={() => setZoom((z) => Math.min(5, +(z + 0.25).toFixed(2)))}
            className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100"
          >
            <ZoomIn size={18} />
          </button>
        </div>
        <div className="flex justify-end gap-2 p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg px-4 py-2 text-sm font-medium text-zinc-300 hover:bg-zinc-800"
          >
            Batal
          </button>
          <button
            ref={applyRef}
            type="button"
            onClick={apply}
            disabled={!area || busy}
            data-crop-apply
            className="flex min-w-24 items-center justify-center gap-2 rounded-lg bg-violet-600 px-5 py-2 text-sm font-semibold text-white hover:bg-violet-500 disabled:opacity-50"
          >
            {busy && <Loader2 size={15} className="animate-spin" />}
            Pakai
          </button>
        </div>
      </div>
    </div>,
    document.body,
  )
}
