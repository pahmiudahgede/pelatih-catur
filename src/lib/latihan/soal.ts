import { labelDariHilang } from '../analisa/label'
import { hitungHilang } from '../analisa/laporan'
import type { AnalisaMentah, Label, Partai, Tingkat, Warna } from '../tipe'
import type { BahanCoba } from './nilai'

export interface Soal extends BahanCoba {
  /** Posisi tanpa nomor langkah. Posisi yang sama dari partai berbeda jadi satu soal. */
  id: string
  label: Label
  partaiId: string
  putih: string
  hitam: string
  tanggal?: string
  tingkat: Tingkat
  /** Langkah lawan tepat sebelum posisi ini, untuk disorot di papan. */
  langkahLawan?: [string, string]
  /** Di berapa partai kesalahan di posisi ini terjadi. */
  kejadian: number
}

/** Hanya kesalahan yang cukup besar, supaya jawabannya jelas berbeda dari langkah lain. */
const LABEL_SOAL: readonly Label[] = ['kesalahan', 'blunder']

export const idPosisi = (fen: string) => fen.split(' ').slice(0, 4).join(' ')

/** Soal dari satu partai: kesalahan milik `aku` saja, urut sesuai jalannya partai. */
export function soalDariPartai(partai: Partai, analisa: AnalisaMentah, aku: Warna): Soal[] {
  if (analisa.posisi.length !== partai.langkah.length + 1) return []
  return partai.langkah.flatMap((l, i) => {
    if (l.warna !== aku) return []
    const sebelum = analisa.posisi[i]!
    const sesudah = analisa.posisi[i + 1]!
    const { hilang } = hitungHilang(l, sebelum, sesudah)
    const label = labelDariHilang(hilang)
    if (!LABEL_SOAL.includes(label) || !sebelum.variasi[0]?.pv.length) return []
    const lawan = partai.langkah[i - 1]
    return {
      id: idPosisi(l.fenSebelum),
      asli: l,
      sebelum,
      sesudahAsli: sesudah,
      hilangAsli: hilang,
      label,
      partaiId: partai.id,
      putih: partai.putih,
      hitam: partai.hitam,
      tanggal: partai.tanggal,
      tingkat: analisa.tingkat,
      ...(lawan ? { langkahLawan: [lawan.dari, lawan.ke] as [string, string] } : {}),
      kejadian: 1,
    }
  })
}

/** Menggabungkan soal dengan posisi yang sama. Yang disimpan adalah kejadian pertama di daftar. */
export function gabungSoal(semua: Soal[]): Soal[] {
  const unik = new Map<string, Soal>()
  for (const s of semua) {
    const ada = unik.get(s.id)
    if (ada) ada.kejadian++
    else unik.set(s.id, { ...s })
  }
  return [...unik.values()]
}

export type StatusSoal = 'baru' | 'ulang' | 'berhasil'
export interface RiwayatSoal {
  riwayat: { waktu: number; berhasil: boolean }[]
}

/** Status mengikuti percobaan terakhir. */
export function statusSoal(c: RiwayatSoal | undefined): StatusSoal {
  const akhir = c?.riwayat.at(-1)
  return !akhir ? 'baru' : akhir.berhasil ? 'berhasil' : 'ulang'
}

/**
 * Urutan latihan: soal baru dulu (partai terbaru di depan), lalu yang perlu diulang
 * dari yang paling lama tidak disentuh. Yang sudah berhasil tidak ikut, kecuali diminta.
 * Jadwal ulangan berkala nanti cukup mengganti fungsi ini.
 */
export function susunAntrean(
  soal: Soal[],
  catatan: Map<string, RiwayatSoal>,
  sertakanBerhasil = false,
): Soal[] {
  const status = (s: Soal) => statusSoal(catatan.get(s.id))
  const terakhir = (s: Soal) => catatan.get(s.id)?.riwayat.at(-1)?.waktu ?? 0
  const lama = (a: Soal, b: Soal) => terakhir(a) - terakhir(b)
  return [
    ...soal.filter((s) => status(s) === 'baru'),
    ...soal.filter((s) => status(s) === 'ulang').sort(lama),
    ...(sertakanBerhasil ? soal.filter((s) => status(s) === 'berhasil').sort(lama) : []),
  ]
}
