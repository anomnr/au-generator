import { createContext, useCallback, useContext, useState, type ReactNode } from 'react'
import { CheckCircle2, CircleAlert } from 'lucide-react'

type Notify = (msg: string, type?: 'info' | 'error') => void
const ToastContext = createContext<Notify>(() => {})

export const useToast = () => useContext(ToastContext)

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<{ id: number; msg: string; type: 'info' | 'error' }[]>([])
  const notify = useCallback<Notify>((msg, type = 'info') => {
    const id = Date.now() + Math.random()
    setToasts((t) => [...t.slice(-2), { id, msg, type }])
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 2200)
  }, [])
  return (
    <ToastContext.Provider value={notify}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-5 z-50 flex flex-col items-center gap-2 px-4">
        {toasts.map((t) => (
          <div
            key={t.id}
            className="flex items-center gap-2 rounded-full bg-zinc-900 px-4 py-2.5 text-sm font-semibold text-white shadow-2xl dark:bg-white dark:text-zinc-900"
          >
            {t.type === 'error' ? (
              <CircleAlert size={16} className="text-red-400 dark:text-red-600" />
            ) : (
              <CheckCircle2 size={16} className="text-emerald-400 dark:text-emerald-600" />
            )}{' '}
            {t.msg}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}

/** Salin teks; ada cadangan untuk koneksi non-HTTPS (mis. buka dari HP lewat IP lokal) */
export async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch {
    /* lanjut ke cadangan */
  }
  try {
    const ta = document.createElement('textarea')
    ta.value = text
    ta.setAttribute('readonly', '')
    ta.style.position = 'fixed'
    ta.style.opacity = '0'
    document.body.appendChild(ta)
    ta.select()
    const ok = document.execCommand('copy')
    ta.remove()
    return ok
  } catch {
    return false
  }
}
