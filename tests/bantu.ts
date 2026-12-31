import { Chess } from 'chess.js'
import type { EvalPosisi, Langkah, Skor } from '../src/lib/tipe'

export const cp = (nilai: number): Skor => ({ jenis: 'cp', nilai })
export const mat = (nilai: number): Skor => ({ jenis: 'mat', nilai })

/** Eval dengan variasi yang ditulis dalam SAN supaya test enak dibaca. */
export function evalDari(fen: string, ...variasi: [Skor, string][]): EvalPosisi {
  return {
    variasi: variasi.map(([skor, san]) => {
      const catur = new Chess(fen)
      return { skor, pv: san.split(' ').filter(Boolean).map((s) => catur.move(s).lan), kedalaman: 16 }
    }),
  }
}

export function langkahDari(fen: string, san: string, ply = 1): Langkah {
  const m = new Chess(fen).move(san)
  return {
    ply,
    warna: m.color,
    san: m.san,
    uci: m.lan,
    dari: m.from,
    ke: m.to,
    buah: m.piece,
    dimakan: m.captured,
    fenSebelum: m.before,
    fenSesudah: m.after,
  }
}
