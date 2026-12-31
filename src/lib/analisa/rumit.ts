import { Chess } from 'chess.js'
import { lawanDari, pvKeLangkah, untungLangkahMakan } from '../catur/papan'
import type { EvalPosisi, Langkah } from '../tipe'
import { menangUntuk } from './peluang'

export const AMBANG_RUMIT = {
  /** Win% yang hilang kalau lawan tidak menemukan balasan terbaik, minimal. */
  jarak: 15,
  /** Partainya masih seru: Win% yang melangkah ada di rentang ini. */
  menangMin: 25,
  menangMaks: 80,
} as const

/**
 * Apakah lawan jadi gampang salah setelah langkah ini: hanya satu balasan yang bagus,
 * dan balasan itu tidak langsung kelihatan. Aman tidaknya langkah ini diperiksa pemanggilnya.
 */
export function bikinRumit(l: Langkah, evalSesudah: EvalPosisi, menangSesudah: number): boolean {
  const a = AMBANG_RUMIT
  if (menangSesudah < a.menangMin || menangSesudah > a.menangMaks) return false
  const [satu, dua] = evalSesudah.variasi
  if (!satu || !dua) return false
  const lawan = lawanDari(l.warna)
  if (menangUntuk(satu.skor, lawan) - menangUntuk(dua.skor, lawan) < a.jarak) return false

  const catur = new Chess(l.fenSesudah)
  // Skak menyisakan sedikit pilihan, jadi jawabannya justru gampang ditemukan.
  if (catur.inCheck()) return false
  const balasan = pvKeLangkah(l.fenSesudah, satu.pv, 1)[0]
  if (!balasan) return false
  // Makan balik dan mengambil buah gratis itu balasan yang wajar.
  return !balasan.captured || (balasan.to !== l.ke && untungLangkahMakan(catur, balasan) < 1)
}
