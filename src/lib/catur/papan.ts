import { Chess, type Move, type PieceSymbol, type Square } from 'chess.js'
import type { Warna } from '../tipe'

/** Nilai buah yang biasa diajarkan ke pemula. Raja 0 karena tidak pernah benar-benar dimakan. */
export const NILAI: Record<PieceSymbol, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 }

export const NAMA_BUAH: Record<PieceSymbol, string> = {
  p: 'pion',
  n: 'kuda',
  b: 'gajah',
  r: 'benteng',
  q: 'menteri',
  k: 'raja',
}

export const lawanDari = (w: Warna): Warna => (w === 'w' ? 'b' : 'w')
export const giliran = (fen: string): Warna => (fen.split(' ')[1] === 'b' ? 'b' : 'w')

export function uciKeObjek(uci: string) {
  return { from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] }
}

/** Menjalankan langkah UCI. Mengembalikan null kalau tidak legal, tidak melempar error. */
export function jalan(catur: Chess, uci: string): Move | null {
  try {
    return catur.move(uciKeObjek(uci))
  } catch {
    return null
  }
}

/** Mengubah rangkaian UCI menjadi langkah lengkap. Berhenti di langkah pertama yang tidak legal. */
export function pvKeLangkah(fen: string, pv: string[], maks = Infinity): Move[] {
  const catur = new Chess(fen)
  const hasil: Move[] = []
  for (const uci of pv.slice(0, maks)) {
    const m = jalan(catur, uci)
    if (!m) break
    hasil.push(m)
  }
  return hasil
}

/** Selisih materi dari sudut pandang `warna`. */
export function selisihMateri(fen: string, warna: Warna): number {
  let total = 0
  for (const c of fen.split(' ')[0]!) {
    const nilai = NILAI[c.toLowerCase() as PieceSymbol]
    if (nilai) total += c === c.toUpperCase() ? nilai : -nilai
  }
  return warna === 'w' ? total : -total
}

/** Langkah makan di satu petak, diurutkan dari penyerang termurah. */
function makanDi(catur: Chess, petak: Square): Move[] {
  if (!catur.isAttacked(petak, catur.turn())) return []
  return catur
    .moves({ verbose: true })
    .filter((m) => m.to === petak && m.captured && (!m.promotion || m.promotion === 'q'))
    .sort((a, b) => (NILAI[a.piece] || 99) - (NILAI[b.piece] || 99))
}

/**
 * Keuntungan materi terbaik dari saling makan di satu petak (static exchange),
 * dengan pihak yang giliran jalan boleh berhenti kapan saja.
 * Memakai langkah legal, jadi pin dan skak otomatis ikut diperhitungkan.
 */
export function untungTukar(catur: Chess, petak: Square): number {
  const m = makanDi(catur, petak)[0]
  if (!m) return 0
  return Math.max(0, untungLangkahMakan(catur, m))
}

/** Keuntungan bersih dari satu langkah makan tertentu setelah saling makan di petak itu selesai. */
export function untungLangkahMakan(catur: Chess, m: Move): number {
  catur.move({ from: m.from, to: m.to, promotion: m.promotion })
  const balasan = untungTukar(catur, m.to)
  catur.undo()
  return NILAI[m.captured!] + (m.promotion ? NILAI[m.promotion] - 1 : 0) - balasan
}

/** Keuntungan terbesar dari langkah makan apa pun untuk pihak yang giliran jalan. */
export function untungMakanTerbaik(catur: Chess): number {
  let terbaik = 0
  for (const m of catur.moves({ verbose: true })) {
    if (m.captured) terbaik = Math.max(terbaik, untungLangkahMakan(catur, m))
  }
  return terbaik
}

/** Semua buah milik `warna` beserta petaknya. */
export function daftarBuah(catur: Chess, warna: Warna) {
  return catur
    .board()
    .flat()
    .filter((k) => k !== null && k.color === warna) as {
    square: Square
    type: PieceSymbol
    color: Warna
  }[]
}

const kolom = (p: Square) => p.charCodeAt(0) - 97
const baris = (p: Square) => Number(p[1]) - 1
const petakDari = (x: number, y: number) => `${String.fromCharCode(97 + x)}${y + 1}` as Square

const ARAH_LURUS = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const
const ARAH_MIRING = [[1, 1], [1, -1], [-1, 1], [-1, -1]] as const

export interface Pin {
  penyerang: Square
  terpaku: Square
  belakang: Square
  /** Mutlak: yang di belakang adalah raja, jadi buah terpaku tidak boleh pergi dari garis itu. */
  mutlak: boolean
}

interface Isi {
  petak: Square
  buah: PieceSymbol
}

/** Dua buah lawan pertama yang segaris di depan gajah, benteng, atau menteri di `dari`. */
export function pasanganSegaris(catur: Chess, dari: Square): { depan: Isi; belakang: Isi }[] {
  const penyerang = catur.get(dari)
  const arah =
    penyerang?.type === 'b' ? ARAH_MIRING
    : penyerang?.type === 'r' ? ARAH_LURUS
    : penyerang?.type === 'q' ? [...ARAH_LURUS, ...ARAH_MIRING]
    : []
  const hasil: { depan: Isi; belakang: Isi }[] = []
  for (const [dx, dy] of arah) {
    let depan: Isi | null = null
    for (
      let x = kolom(dari) + dx, y = baris(dari) + dy;
      x >= 0 && x < 8 && y >= 0 && y < 8;
      x += dx, y += dy
    ) {
      const petak = petakDari(x, y)
      const isi = catur.get(petak)
      if (!isi) continue
      if (isi.color === penyerang!.color) break
      if (depan) {
        hasil.push({ depan, belakang: { petak, buah: isi.type } })
        break
      }
      depan = { petak, buah: isi.type }
    }
  }
  return hasil
}

/** Mencari buah milik `korban` yang terpaku oleh gajah, benteng, atau menteri lawan. */
export function cariPin(catur: Chess, korban: Warna): Pin[] {
  return daftarBuah(catur, lawanDari(korban)).flatMap((s) =>
    pasanganSegaris(catur, s.square)
      .filter(({ depan, belakang }) => {
        if (depan.buah === 'k') return false
        if (belakang.buah === 'k') return true
        // Pin relatif: yang di belakang lebih mahal dari penutupnya, dan memang rugi kalau diambil.
        return (
          NILAI[belakang.buah] > NILAI[depan.buah] &&
          (NILAI[belakang.buah] > NILAI[s.type] || !catur.isAttacked(belakang.petak, korban))
        )
      })
      .map(({ depan, belakang }) => ({
        penyerang: s.square,
        terpaku: depan.petak,
        belakang: belakang.petak,
        mutlak: belakang.buah === 'k',
      })),
  )
}

/** Posisi yang sama tapi giliran lawan. null kalau sedang skak (tidak mungkin dilewati). */
export function ubahGiliran(fen: string): string | null {
  if (new Chess(fen).inCheck()) return null
  const b = fen.split(' ')
  b[1] = b[1] === 'w' ? 'b' : 'w'
  b[3] = '-'
  return b.join(' ')
}

/** Keuntungan terbesar dari memakan buah di satu petak, untuk pihak yang giliran jalan. */
export function untungMakanDi(catur: Chess, petak: Square): number {
  if (!catur.isAttacked(petak, catur.turn())) return 0
  return Math.max(
    0,
    ...catur
      .moves({ verbose: true })
      .filter((m) => m.to === petak && m.captured)
      .map((m) => untungLangkahMakan(catur, m)),
  )
}

/** Apakah `tengah` berada tepat di garis antara `a` dan `b`. */
export function diAntara(a: Square, tengah: Square, b: Square): boolean {
  const dx = kolom(b) - kolom(a)
  const dy = baris(b) - baris(a)
  if (dx !== 0 && dy !== 0 && Math.abs(dx) !== Math.abs(dy)) return false
  const n = Math.max(Math.abs(dx), Math.abs(dy))
  for (let i = 1; i < n; i++) {
    if (petakDari(kolom(a) + (dx / n) * i, baris(a) + (dy / n) * i) === tengah) return true
  }
  return false
}
