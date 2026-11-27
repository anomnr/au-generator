import type { Screen, ThemeName } from '../../parser'
import { Field, Segmented } from '../ui'

type ThemeChoice = 'ikut' | ThemeName

/** Pilihan tema per layar (opsi `dark` / `light` di header) */
export function ThemeField<S extends Screen>({ screen, onChange }: { screen: S; onChange: (s: S) => void }) {
  return (
    <Field label="Tema layar ini">
      <Segmented<ThemeChoice>
        label="Tema layar ini"
        value={screen.theme ?? 'ikut'}
        options={[
          { value: 'ikut', label: 'Ikut toolbar' },
          { value: 'light', label: 'Terang' },
          { value: 'dark', label: 'Gelap' },
        ]}
        onChange={(v) => onChange({ ...screen, theme: v === 'ikut' ? undefined : v })}
      />
    </Field>
  )
}

/** Baris form responsif */
export function Row({ children }: { children: React.ReactNode }) {
  return <div className="grid gap-3 sm:grid-cols-2">{children}</div>
}
