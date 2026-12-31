import type { Langkah, Partai, Warna } from '../tipe'
import type { HasilLangkah, Laporan } from './laporan'
import { LABEL_BURUK } from './label'

export type SebabWaktu = 'terburu' | 'kepepet' | 'lama'

/** Ambang yang dipakai untuk menilai waktu. Relatif terhadap kebiasaanmu di partai itu. */
export const AMBANG_WAKTU = {
  /** Terburu-buru: paling lama segini detik... */
  terburuDetik: 5,
  /** ...dan paling banyak segini kali waktu berpikir biasanya... */
  terburuRasio: 0.6,
  /** ...padahal waktunya masih lebih dari segini bagian. */
  masihBanyak: 0.25,
  /** Kepepet: sisa waktu di bawah segini bagian dari waktu awal. */
  kepepet: 0.08,
  lamaRasio: 2.5,
  lamaDetik: 20,
} as const

export interface RingkasanWaktu {
  /** Waktu berpikir biasanya (median), di luar langkah buku. */
  biasa: number
  /** Median saat langkahnya jadi kesalahan atau blunder. null kalau tidak ada. */
  saatSalah: number | null
  jumlahSalah: number
  terburu: number
  kepepet: number
}

const median = (xs: number[]) => {
  const u = [...xs].sort((a, b) => a - b)
  const t = Math.floor(u.length / 2)
  return u.length % 2 ? u[t]! : (u[t - 1]! + u[t]!) / 2
}

const milik = (l: Laporan, warna: Warna) =>
  l.hasil.filter(
    (h) => h.langkah.warna === warna && h.label !== 'buku' && h.langkah.pikir !== undefined,
  )

/** null kalau partainya tidak punya catatan jam yang cukup. */
export function ringkasWaktu(partai: Partai, laporan: Laporan, warna: Warna): RingkasanWaktu | null {
  const punyaku = milik(laporan, warna)
  if (!partai.waktuAwal || punyaku.length < 5) return null
  const biasa = median(punyaku.map((h) => h.langkah.pikir!))
  const salah = punyaku.filter((h) => h.label === 'kesalahan' || h.label === 'blunder')
  const sebab = salah.map((h) => sebabWaktu(h, partai.waktuAwal!, biasa))
  return {
    biasa,
    saatSalah: salah.length ? median(salah.map((h) => h.langkah.pikir!)) : null,
    jumlahSalah: salah.length,
    terburu: sebab.filter((x) => x === 'terburu').length,
    kepepet: sebab.filter((x) => x === 'kepepet').length,
  }
}

/** Tempo satu langkah dibanding kebiasaanmu, tanpa melihat langkahnya bagus atau tidak. null = biasa saja. */
export function tempoLangkah(l: Langkah, waktuAwal: number, biasa: number): SebabWaktu | null {
  const { pikir, sisa } = l
  if (pikir === undefined || sisa === undefined) return null
  const a = AMBANG_WAKTU
  // Yang dilihat adalah waktu yang tersedia saat mulai berpikir, bukan setelahnya.
  const tersedia = sisa + pikir
  if (tersedia < waktuAwal * a.kepepet) return 'kepepet'
  if (pikir <= a.terburuDetik && pikir <= biasa * a.terburuRasio && tersedia > waktuAwal * a.masihBanyak) {
    return 'terburu'
  }
  return pikir >= a.lamaDetik && pikir >= biasa * a.lamaRasio ? 'lama' : null
}

/** Apakah waktu mungkin berperan di langkah buruk ini. null = tidak ada yang menonjol. */
export function sebabWaktu(h: HasilLangkah, waktuAwal: number, biasa: number): SebabWaktu | null {
  return LABEL_BURUK.includes(h.label) ? tempoLangkah(h.langkah, waktuAwal, biasa) : null
}
