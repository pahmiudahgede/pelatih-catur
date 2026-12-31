import { spawn } from 'node:child_process'
import { createRequire } from 'node:module'
import type { PenyediaMesin } from '../src/lib/engine/analisaPartai'
import { Mesin, type Pekerja } from '../src/lib/engine/mesin'

/** Stockfish asli sebagai proses Node, dengan antarmuka yang sama seperti Web Worker. */
export function pekerjaNode(varian: 'lite-single' | 'single' = 'lite-single'): Pekerja {
  const file = (createRequire(import.meta.url)('stockfish') as { findEngine(v: string): string }).findEngine(varian)
  const proses = spawn(process.execPath, [file], { stdio: ['pipe', 'pipe', 'ignore'] })
  const p: Pekerja = {
    postMessage: (s) => void proses.stdin.write(`${s}\n`),
    terminate: () => void proses.kill(),
    onmessage: null,
    onerror: null,
  }
  let sisa = ''
  proses.stdout.setEncoding('utf8').on('data', (d: string) => {
    const baris = (sisa + d).split('\n')
    sisa = baris.pop()!
    for (const b of baris) p.onmessage?.({ data: b } as MessageEvent)
  })
  return p
}

export function penyediaNode(varian?: 'lite-single' | 'single'): PenyediaMesin & { tutup(): void } {
  let mesin: Promise<Mesin> | null = null
  return {
    ambil: () => (mesin ??= Mesin.buat('lite-single', 1, undefined, () => pekerjaNode(varian))),
    turunkan: () => false,
    tutup: () => void mesin?.then((m) => m.tutup()),
  }
}
