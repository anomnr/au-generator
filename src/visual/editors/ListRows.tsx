import type { ReactNode } from 'react'
import { ArrowDown, ArrowUp, Trash2 } from 'lucide-react'
import { IconBtn } from '../ui'
import { AddChipButton } from '../pickers'

/** Daftar baris form dengan tombol naik/turun/hapus dan tambah */
export function ListRows<T>({
  items,
  onChange,
  render,
  create,
  addLabel,
  itemLabel,
  min = 0,
}: {
  items: T[]
  onChange: (items: T[], mergeKey?: string) => void
  render: (item: T, update: (next: T, mergeKey?: string) => void, index: number) => ReactNode
  create: () => T
  addLabel: string
  itemLabel: string
  min?: number
}) {
  const move = (from: number, to: number) => {
    if (to < 0 || to >= items.length) return
    const next = [...items]
    const [x] = next.splice(from, 1)
    next.splice(to, 0, x)
    onChange(next)
  }
  return (
    <div>
      <ol className="space-y-2">
        {items.map((it, i) => (
          <li key={i} className="rounded-xl border border-zinc-800 bg-zinc-950 p-2.5">
            <div className="mb-1.5 flex items-center gap-0.5">
              <span className="text-[11px] font-semibold text-zinc-500">
                {itemLabel} {i + 1}
              </span>
              <span className="flex-1" />
              <IconBtn label="Naikkan" onClick={() => move(i, i - 1)} disabled={i === 0}>
                <ArrowUp size={14} />
              </IconBtn>
              <IconBtn label="Turunkan" onClick={() => move(i, i + 1)} disabled={i === items.length - 1}>
                <ArrowDown size={14} />
              </IconBtn>
              <IconBtn label={`Hapus ${itemLabel.toLowerCase()}`} danger disabled={items.length <= min} onClick={() => onChange(items.filter((_, j) => j !== i))}>
                <Trash2 size={14} />
              </IconBtn>
            </div>
            {render(it, (next, key) => onChange(items.map((x, j) => (j === i ? next : x)), key ? `${key}-${i}` : undefined), i)}
          </li>
        ))}
      </ol>
      <AddChipButton onClick={() => onChange([...items, create()])}>{addLabel}</AddChipButton>
    </div>
  )
}
