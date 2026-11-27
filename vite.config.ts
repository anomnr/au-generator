/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// Nilai bawaan agar %VITE_SITE_URL% di index.html tetap terganti walau .env tidak ada
// (hasilnya alamat relatif /og.png). Isi lewat .env atau environment variable saat deploy.
const nodeEnv = (globalThis as unknown as { process: { env: Record<string, string | undefined> } }).process.env
nodeEnv.VITE_SITE_URL ??= ''

export default defineConfig({
  plugins: [react(), tailwindcss()],
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
})
