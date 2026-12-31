import { createReadStream, readFileSync, statSync } from 'node:fs'
import { copyFile, mkdir } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { dirname, join, resolve } from 'node:path'
import type { Plugin } from 'vite'

/**
 * Menyajikan file Stockfish dari node_modules di alamat /engine/.
 * - dev: dibaca langsung dari node_modules, jadi tidak ada salinan 100 MB di repo
 * - build: disalin ke dist/engine supaya hasil build tetap mandiri (tanpa CDN)
 */
const paketJson = createRequire(import.meta.url).resolve('stockfish/package.json')
const folderBin = join(dirname(paketJson), 'bin')

export const VERSI_STOCKFISH: string = JSON.parse(readFileSync(paketJson, 'utf8')).buildVersion

const FILE_ENGINE = ['', '-lite', '-lite-single'].flatMap((akhiran) => [
  `stockfish-${VERSI_STOCKFISH}${akhiran}.js`,
  `stockfish-${VERSI_STOCKFISH}${akhiran}.wasm`,
])

export function engineLokal(): Plugin {
  let folderHasil = 'dist'
  return {
    name: 'pelatih-catur:engine-lokal',
    configResolved(config) {
      folderHasil = resolve(config.root, config.build.outDir)
    },
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const nama = req.url?.match(/\/engine\/([^/?#]+)/)?.[1]
        if (!nama || !FILE_ENGINE.includes(nama)) return next()
        const file = join(folderBin, nama)
        res.setHeader('Content-Type', nama.endsWith('.wasm') ? 'application/wasm' : 'text/javascript')
        res.setHeader('Content-Length', statSync(file).size)
        res.setHeader('Cache-Control', 'max-age=86400')
        // Worker butuh header ini juga, bukan cuma halamannya.
        res.setHeader('Cross-Origin-Embedder-Policy', 'require-corp')
        res.setHeader('Cross-Origin-Resource-Policy', 'same-origin')
        createReadStream(file).pipe(res)
      })
    },
    async writeBundle() {
      const tujuan = join(folderHasil, 'engine')
      await mkdir(tujuan, { recursive: true })
      await Promise.all(FILE_ENGINE.map((f) => copyFile(join(folderBin, f), join(tujuan, f))))
    },
  }
}
