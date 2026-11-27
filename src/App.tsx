import { lazy, Suspense } from 'react'
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import Home from './pages/Home'

// Editor dimuat terpisah supaya homepage cepat dibuka
const EditorPage = lazy(() => import('./pages/Editor'))
// Khusus mode dev: komposisi gambar og.png (tidak ikut build produksi)
const OgCard = import.meta.env.DEV ? lazy(() => import('./pages/OgCard')) : null

function EditorLoading() {
  return (
    <div className="flex h-full items-center justify-center bg-zinc-950 text-sm text-zinc-400" role="status">
      <span className="mr-3 h-5 w-5 animate-spin rounded-full border-2 border-violet-500 border-t-transparent" aria-hidden />
      Membuka editor…
    </div>
  )
}

/**
 * HashRouter dipakai agar aman di-deploy ke Vercel/Netlify tanpa aturan rewrite:
 *   #/                      → homepage
 *   #/editor                → editor
 *   #/editor?template=<id>  → editor dengan naskah template
 */
export default function App() {
  return (
    <HashRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route
          path="/editor"
          element={
            <Suspense fallback={<EditorLoading />}>
              <EditorPage />
            </Suspense>
          }
        />
        {OgCard && (
          <Route
            path="/og"
            element={
              <Suspense fallback={null}>
                <OgCard />
              </Suspense>
            }
          />
        )}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </HashRouter>
  )
}
