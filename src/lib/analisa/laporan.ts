import type { EvalPosisi, Label, Langkah, Partai, Skor, Warna } from '../tipe'
import { LABEL } from '../tipe'
import { giliran, pvKeLangkah } from '../catur/papan'
import { akurasiPartai } from './akurasi'
import type { Buku } from './buku'
import { LABEL_BURUK, tentukanLabel } from './label'
import { akurasiLangkah, menangPutih, menangUntuk } from './peluang'
import type { Pengorbanan } from './pengorbanan'

export interface HasilLangkah {
  langkah: Langkah
  label: Label
  /** Win% dari sudut pandang pemain yang melangkah. */
  menangSebelum: number
  menangSesudah: number
  hilang: number
  akurasi: number
  skorSesudah: Skor
  terbaik: { uci: string; san: string } | null
  pengorbanan?: Pengorbanan
  /** Nama pembukaan yang baru tercapai di langkah ini. */
  namaBuku?: string
}

export interface Laporan {
  hasil: HasilLangkah[]
  /** Win% Putih tiap posisi (indeks = ply), untuk grafik dan eval bar. */
  menangPutih: number[]
  akurasi: Record<Warna, number | null>
  jumlah: Record<Warna, Record<Label, number>>
  pembukaan?: { eco?: string; nama?: string }
}

/** Win% sebelum dan sesudah satu langkah, dari sudut pandang yang melangkah. */
export function hitungHilang(l: Langkah, sebelum: EvalPosisi, sesudah: EvalPosisi) {
  const terbaik = sebelum.variasi[0]!
  const menangSebelum = menangUntuk(terbaik.skor, l.warna)
  const menangSesudah = menangUntuk(sesudah.variasi[0]!.skor, l.warna)
  // Kalau langkahnya sama dengan pilihan engine, selisih kecil hanyalah derau pencarian.
  const hilang = l.uci === terbaik.pv[0] ? 0 : Math.max(0, menangSebelum - menangSesudah)
  return { menangSebelum, menangSesudah, hilang }
}

export function susunLaporan(partai: Partai, posisi: EvalPosisi[], buku: Buku): Laporan {
  if (posisi.length !== partai.langkah.length + 1) {
    throw new Error('Jumlah posisi yang dianalisa tidak cocok dengan jumlah langkah.')
  }
  const skor = posisi.map((p) => p.variasi[0]!.skor)
  const grafik = skor.map(menangPutih)
  const jumlah = { w: hitungKosong(), b: hitungKosong() }
  let masihBuku = true
  let pembukaan: Laporan['pembukaan']

  const hasil = partai.langkah.map((l, i): HasilLangkah => {
    const evalSebelum = posisi[i]!
    const uciTerbaik = evalSebelum.variasi[0]!.pv[0]
    const { menangSebelum, menangSesudah, hilang } = hitungHilang(l, evalSebelum, posisi[i + 1]!)

    const entri = masihBuku ? buku.cari(l.fenSesudah) : null
    masihBuku = entri !== null
    if (entri?.nama) pembukaan = entri

    const { label, pengorbanan } = tentukanLabel({
      langkah: l,
      sebelumnya: partai.langkah[i - 1],
      evalSebelum,
      evalSesudah: posisi[i + 1]!,
      menangSesudah,
      hilang,
      diBuku: entri !== null,
    })
    jumlah[l.warna][label]++
    const terbaik = uciTerbaik ? pvKeLangkah(l.fenSebelum, [uciTerbaik])[0] : undefined
    return {
      langkah: l,
      label,
      menangSebelum,
      menangSesudah,
      hilang,
      akurasi: akurasiLangkah(hilang),
      skorSesudah: skor[i + 1]!,
      terbaik: terbaik ? { uci: terbaik.lan, san: terbaik.san } : null,
      ...(pengorbanan ? { pengorbanan } : {}),
      ...(entri?.nama ? { namaBuku: entri.nama } : {}),
    }
  })

  return {
    hasil,
    menangPutih: grafik,
    akurasi: akurasiPartai(grafik, hasil.map((h) => h.akurasi), giliran(partai.fenAwal)),
    jumlah,
    pembukaan,
  }
}

const hitungKosong = () => Object.fromEntries(LABEL.map((l) => [l, 0])) as Record<Label, number>

/** Momen terpenting: langkah buruk dengan peluang menang yang paling banyak hilang. */
export function pilihMomen(laporan: Laporan, warna: Warna, maks = 3): HasilLangkah[] {
  return laporan.hasil
    .filter((h) => h.langkah.warna === warna && LABEL_BURUK.includes(h.label))
    .sort((a, b) => b.hilang - a.hilang || a.langkah.ply - b.langkah.ply)
    .slice(0, maks)
}
