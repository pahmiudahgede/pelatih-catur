import type { Skor, Warna } from '../tipe'

/** Win% dari centipawn, sudut pandang pihak pemilik skor. */
export function menangDariCp(cp: number): number {
  return 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * cp)) - 1)
}

/** Win% untuk Putih. Mat dan posisi akhir tidak lewat rumus centipawn. */
export function menangPutih(skor: Skor): number {
  switch (skor.jenis) {
    case 'cp':
      return menangDariCp(skor.nilai)
    case 'mat':
      return skor.nilai > 0 ? 100 : 0
    case 'akhir':
      return skor.pemenang === null ? 50 : skor.pemenang === 'w' ? 100 : 0
  }
}

export function menangUntuk(skor: Skor, warna: Warna): number {
  const putih = menangPutih(skor)
  return warna === 'w' ? putih : 100 - putih
}

/** Akurasi satu langkah (0-100) dari Win% yang hilang. */
export function akurasiLangkah(hilang: number): number {
  if (hilang <= 0) return 100
  return Math.min(100, Math.max(0, 103.1668 * Math.exp(-0.04354 * hilang) - 3.1669))
}

/** Teks skor yang ringkas dari sudut pandang Putih: +1.3, -0.4, M3, -M2. */
export function teksSkor(skor: Skor): string {
  if (skor.jenis === 'akhir') {
    return skor.pemenang === null ? '½–½' : skor.pemenang === 'w' ? '1–0' : '0–1'
  }
  if (skor.jenis === 'mat') return `${skor.nilai < 0 ? '−' : ''}M${Math.abs(skor.nilai)}`
  const v = skor.nilai / 100
  const t = Math.abs(v).toFixed(1)
  return t === '0.0' ? '0.0' : `${v > 0 ? '+' : '−'}${t}`
}
