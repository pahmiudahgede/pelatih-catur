import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vitest/config'
import vue from '@vitejs/plugin-vue'
import vueDevTools from 'vite-plugin-vue-devtools'
import { engineLokal, VERSI_STOCKFISH } from './vite-plugin-engine.ts'

// Dua header ini mengaktifkan cross-origin isolation, syarat SharedArrayBuffer
// yang dipakai Stockfish multi-threaded.
const headerIsolasi = {
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Embedder-Policy': 'require-corp',
}

// Cadangan kalau akses langsung ke API chess.com ditolak browser (CORS).
const proxy = {
  '/api-chesscom': {
    target: 'https://api.chess.com',
    changeOrigin: true,
    rewrite: (path: string) => path.replace(/^\/api-chesscom/, ''),
    headers: { 'User-Agent': 'pelatih-catur/1.0 (aplikasi pribadi)' },
  },
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [vue(), vueDevTools(), engineLokal()],
  define: {
    __VERSI_STOCKFISH__: JSON.stringify(VERSI_STOCKFISH),
  },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: { headers: headerIsolasi, proxy },
  preview: { headers: headerIsolasi, proxy },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
    testTimeout: 30_000,
  },
})
