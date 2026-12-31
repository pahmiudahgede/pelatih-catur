import { Chess, type Move, type PieceSymbol } from 'chess.js'
import { NAMA_BUAH, untungLangkahMakan } from '../catur/papan'
import type { Skor, Warna } from '../tipe'

/** Jumlah langkah menuju mat untuk `warna`, atau null. */
export function matUntuk(skor: Skor, warna: Warna): number | null {
  if (skor.jenis === 'akhir') return skor.pemenang === warna ? 0 : null
  if (skor.jenis !== 'mat') return null
  return skor.nilai > 0 === (warna === 'w') ? Math.abs(skor.nilai) : null
}

export const daftar = (xs: string[]) =>
  xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} dan ${xs.at(-1)}`
export const besar = (s: string) => s[0]!.toUpperCase() + s.slice(1)
export const punya = (siapa: string) => (siapa === 'kamu' ? 'milikmu' : 'milik lawan')
/** Keuntungan satu langkah makan, dihitung dari posisi sebelumnya. */
export const untung = (m: Move) => untungLangkahMakan(new Chess(m.before), m)
/** "kudamu" atau "kuda lawan". */
export const milik = (b: PieceSymbol, punyamu: boolean) => `${NAMA_BUAH[b]}${punyamu ? 'mu' : ' lawan'}`
