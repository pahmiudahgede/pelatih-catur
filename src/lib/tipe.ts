import type { PieceSymbol, Square } from 'chess.js'

export type Warna = 'w' | 'b'

/**
 * Skor engine. SELALU dari sudut pandang Putih setelah keluar dari modul engine.
 * Skor mat dan hasil akhir dipisah dari centipawn supaya tidak pernah tercampur.
 */
export type Skor =
  | { jenis: 'cp'; nilai: number }
  /** Positif: Putih yang mematikan dalam n langkah. Negatif: Hitam. */
  | { jenis: 'mat'; nilai: number }
  /** Posisi sudah berakhir di papan. pemenang null = remis. */
  | { jenis: 'akhir'; pemenang: Warna | null }

export interface Variasi {
  skor: Skor
  /** Rangkaian langkah dalam notasi UCI, misalnya "e2e4". */
  pv: string[]
  kedalaman: number
}

/** Hasil analisa satu posisi. variasi[0] = langkah terbaik (MultiPV 1). */
export interface EvalPosisi {
  variasi: Variasi[]
}

export interface Langkah {
  /** 1 = langkah pertama partai. Posisi awal dianggap ply 0. */
  ply: number
  warna: Warna
  san: string
  uci: string
  dari: Square
  ke: Square
  buah: PieceSymbol
  dimakan?: PieceSymbol
  fenSebelum: string
  fenSesudah: string
  /** Sisa waktu setelah melangkah, dalam detik. Hanya ada kalau PGN mencatat jam. */
  sisa?: number
  /** Lama berpikir untuk langkah ini, dalam detik. */
  pikir?: number
}

export interface Partai {
  id: string
  pgn: string
  putih: string
  hitam: string
  eloPutih?: string
  eloHitam?: string
  hasil: string
  tanggal?: string
  kontrolWaktu?: string
  url?: string
  fenAwal: string
  langkah: Langkah[]
  /** Waktu awal tiap pemain dalam detik, kalau kontrol waktunya diketahui. */
  waktuAwal?: number
}

export type VarianEngine = 'full' | 'lite' | 'lite-single'
export type PilihanEngine = 'full' | 'lite'
export type Tingkat = 'cepat' | 'normal' | 'dalam'

/** Data mentah engine. Label dihitung ulang dari sini, jadi aturan bisa berubah tanpa analisa ulang. */
export interface AnalisaMentah {
  versi: number
  partaiId: string
  varian: VarianEngine
  tingkat: Tingkat
  dibuat: number
  /** Panjangnya jumlah langkah + 1. Indeks = ply. */
  posisi: EvalPosisi[]
}

export const LABEL = [
  'brilian',
  'bagus',
  'rumit',
  'terbaik',
  'sangatBaik',
  'baik',
  'buku',
  'tidakAkurat',
  'kesalahan',
  'blunder',
] as const
// Label baru cukup ditambahkan di sini. TypeScript akan menunjukkan tempat lain yang perlu diisi.
export type Label = (typeof LABEL)[number]
