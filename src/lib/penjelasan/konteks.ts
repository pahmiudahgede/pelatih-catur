import { Chess, type Move, type PieceSymbol, type Square } from 'chess.js'
import type { EvalPosisi, Langkah, Skor, Warna } from '../tipe'
import { NILAI, lawanDari, pvKeLangkah, selisihMateri, untungTukar } from '../catur/papan'

/**
 * Semua bahan yang boleh dipakai aturan penjelasan. Prinsipnya: aturan hanya
 * menyebut sebuah alasan kalau variasi engine memang membuktikannya di papan.
 */
export interface Konteks {
  langkah: Langkah
  warna: Warna
  lawan: Warna
  skorSebelum: Skor
  skorSesudah: Skor
  /** Variasi terbaik yang seharusnya, dimulai dari posisi sebelum langkah. */
  seharusnya: Move[]
  /** Balasan lawan terbaik, dimulai dari posisi setelah langkah. */
  hukuman: Move[]
  /** Perubahan materi di akhir variasi, sudut pandang yang melangkah. */
  materiSeharusnya: number
  materiSesudah: number
  /** Materi yang hilang dibanding variasi terbaik. */
  rugiMateri: number
  /** Cara menyebut kedua pihak: "kamu"/"lawan", tergantung siapa yang melangkah. */
  pelaku: string
  musuh: string
}

export interface Penjelasan {
  id: string
  /** Kunci kalimat santai di asisten/kalimat.ts, beserta kata-kata pengisinya. */
  kunci: string
  isi: Record<string, string | number>
  /** Kalimat tambahan, misalnya kenapa penjaganya hilang. */
  tambahan?: { kunci: string; isi: Record<string, string | number> }[]
  judul: string
  /** Aman dibaca sebelum mencoba sendiri: tidak menyebut langkah terbaiknya. */
  teks: string
  /** Rincian yang membocorkan jawaban, hanya tampil setelah jawaban dibuka. */
  rincian?: string
  /** Nilai materi yang dijelaskan alasan ini. Infinity untuk mat. */
  bobot: number
  /** Petak yang disorot dan panah pendukung di papan (posisi setelah langkah). */
  sorot?: Square[]
  panah?: [Square, Square][]
}

export interface AturanPenjelasan {
  id: string
  /** akibat: apa yang jadi salah. terlewat: peluang yang tidak diambil. */
  jenis: 'akibat' | 'terlewat'
  periksa(k: Konteks): Penjelasan | null
}

/** Sejauh ini variasi engine masih bisa dipercaya untuk menghitung materi. */
const MAKS_PLY = 8

export function buatKonteks(
  langkah: Langkah,
  sebelum: EvalPosisi,
  sesudah: EvalPosisi,
  kamu: Warna,
): Konteks | null {
  const s = sebelum.variasi[0]
  const t = sesudah.variasi[0]
  if (!s || !t) return null
  const warna = langkah.warna
  const seharusnya = pvKeLangkah(langkah.fenSebelum, s.pv, MAKS_PLY + 1)
  const hukuman = pvKeLangkah(langkah.fenSesudah, t.pv, MAKS_PLY)
  const awal = selisihMateri(langkah.fenSebelum, warna)
  const materiSeharusnya = materiTenang(langkah.fenSebelum, seharusnya, warna) - awal
  const materiSesudah = materiTenang(langkah.fenSesudah, hukuman, warna) - awal
  return {
    langkah,
    warna,
    lawan: lawanDari(warna),
    skorSebelum: s.skor,
    skorSesudah: t.skor,
    seharusnya,
    hukuman,
    materiSeharusnya,
    materiSesudah,
    rugiMateri: materiSeharusnya - materiSesudah,
    pelaku: warna === kamu ? 'kamu' : 'lawanmu',
    musuh: warna === kamu ? 'lawan' : 'kamu',
  }
}

/**
 * Materi di titik tenang terakhir variasi: posisi yang tidak langsung disusul langkah makan.
 * Kalau variasinya habis tepat di langkah makan, makan balik yang masih mungkin ikut dihitung.
 */
function materiTenang(fen: string, langkah: Move[], warna: Warna): number {
  for (let i = Math.min(langkah.length, MAKS_PLY); i > 0; i--) {
    const terakhir = langkah[i - 1]!
    const berikut = langkah[i]
    if (berikut?.captured) continue
    const materi = selisihMateri(terakhir.after, warna)
    if (berikut || !terakhir.captured) return materi
    const balasan = untungTukar(new Chess(terakhir.after), terakhir.to)
    return materi + (terakhir.color === warna ? -balasan : balasan)
  }
  // Semua langkahnya saling makan: pakai posisi awalnya.
  return selisihMateri(fen, warna)
}

/** Buah yang diserang satu buah di `petak` dan layak jadi sasaran garpu. */
export function sasaranGarpu(catur: Chess, petak: Square): { petak: Square; buah: PieceSymbol }[] {
  const penyerang = catur.get(petak)
  if (!penyerang) return []
  const korban = lawanDari(penyerang.color)
  return catur
    .board()
    .flat()
    .filter((k) => k !== null && k.color === korban)
    .filter((k) => catur.attackers(k!.square, penyerang.color).includes(petak))
    .filter(
      (k) =>
        k!.type === 'k' ||
        NILAI[k!.type] > NILAI[penyerang.type] ||
        (NILAI[k!.type] >= 3 && !catur.isAttacked(k!.square, korban)),
    )
    .map((k) => ({ petak: k!.square, buah: k!.type }))
}
