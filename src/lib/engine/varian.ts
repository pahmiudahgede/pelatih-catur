import type { PilihanEngine, Tingkat, VarianEngine } from '../tipe'

export interface Lingkungan {
  isolasi: boolean
  sharedArrayBuffer: boolean
  core: number
  /** GB, hanya ada di browser Chromium. */
  memori?: number
}

export function bacaLingkungan(): Lingkungan {
  return {
    isolasi: globalThis.crossOriginIsolated === true,
    sharedArrayBuffer: typeof SharedArrayBuffer !== 'undefined',
    core: navigator.hardwareConcurrency || 1,
    memori: (navigator as Navigator & { deviceMemory?: number }).deviceMemory,
  }
}

/** Urutan varian yang dicoba. Yang terakhir selalu lite-single karena jalan di mana saja. */
export function urutanVarian(pilihan: PilihanEngine, l: Lingkungan): VarianEngine[] {
  if (!l.isolasi || !l.sharedArrayBuffer) return ['lite-single']
  // Varian Full memuat jaringan ~94 MB, terlalu berat untuk perangkat bermemori kecil.
  if (pilihan === 'full' && (l.memori ?? 8) >= 4) return ['full', 'lite-single']
  return ['lite', 'lite-single']
}

/** Sisakan 1-2 core supaya laptop tetap enak dipakai. */
export function jumlahThread(core: number): number {
  return Math.min(16, Math.max(1, core - (core > 4 ? 2 : 1)))
}

export const NAMA_VARIAN: Record<VarianEngine, string> = {
  full: 'Stockfish Full',
  lite: 'Stockfish Lite',
  'lite-single': 'Stockfish Lite (1 thread)',
}

export interface Batas {
  kedalaman: number
  /** Waktu maksimal per posisi, dalam milidetik. */
  waktu: number
}

export const BATAS: Record<Tingkat, Batas> = {
  cepat: { kedalaman: 12, waktu: 500 },
  normal: { kedalaman: 16, waktu: 1500 },
  dalam: { kedalaman: 22, waktu: 6000 },
}
