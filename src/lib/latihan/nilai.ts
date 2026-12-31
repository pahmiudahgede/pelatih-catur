import { Chess } from 'chess.js'
import { AMBANG, labelDariHilang } from '../analisa/label'
import { hitungHilang } from '../analisa/laporan'
import { jalan } from '../catur/papan'
import { jelaskan, type Penjelasan } from '../penjelasan'
import type { EvalPosisi, Label, Langkah } from '../tipe'

export interface HasilCoba {
  langkah: Langkah
  label: Label
  hilang: number
  putusan: 'tepat' | 'lumayan' | 'kurang'
  /** Dibandingkan langkah yang dulu dimainkan. */
  lebihBaik: boolean
  penjelasan: Penjelasan[]
}

/** Satu langkah partai yang sedang dicari penggantinya. */
export interface BahanCoba {
  asli: Langkah
  sebelum: EvalPosisi
  sesudahAsli: EvalPosisi
  hilangAsli: number
}

/** Mengubah gerakan di papan menjadi langkah pengganti. null kalau tidak legal. */
export function langkahPengganti(asli: Langkah, uci: string): Langkah | null {
  const m = jalan(new Chess(asli.fenSebelum), uci)
  if (!m) return null
  return {
    ply: asli.ply,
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

/** Menilai percobaan. Engine (`nilaiFen`) hanya dipanggil kalau langkahnya belum pernah dinilai. */
export async function nilaiPercobaan(
  b: BahanCoba,
  langkah: Langkah,
  nilaiFen: (fen: string) => Promise<EvalPosisi>,
): Promise<HasilCoba> {
  let hilang = 0
  let penjelasan: Penjelasan[] = []
  if (langkah.uci !== b.sebelum.variasi[0]!.pv[0]) {
    const sesudah =
      langkah.uci === b.asli.uci ? b.sesudahAsli : await nilaiFen(langkah.fenSesudah)
    hilang = hitungHilang(langkah, b.sebelum, sesudah).hilang
    if (hilang > AMBANG.baik) penjelasan = jelaskan(langkah, b.sebelum, sesudah, langkah.warna)
  }
  return {
    langkah,
    label: labelDariHilang(hilang),
    hilang,
    putusan: hilang <= AMBANG.sangatBaik ? 'tepat' : hilang <= AMBANG.baik ? 'lumayan' : 'kurang',
    lebihBaik: hilang < b.hilangAsli - 1,
    penjelasan,
  }
}
