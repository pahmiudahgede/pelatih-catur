import type { Langkah, Warna } from './tipe'

/** "2026.12.30" -> "30 Des 2026". Tanggal yang tidak lengkap dikembalikan apa adanya. */
export function tanggalRapi(t?: string): string {
  if (!t) return ''
  const [y, m, d] = t.split('.').map(Number)
  if (!y || !m || !d) return t.replace(/\.\?\?/g, '')
  return new Date(y, m - 1, d).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })
}

/** "17. Nf3" atau "17… Nf6". Nomornya diambil dari FEN, jadi benar juga untuk posisi awal khusus. */
export function nomorLangkah(l: Langkah): string {
  return `${l.fenSebelum.split(' ')[5]}${l.warna === 'w' ? '.' : '…'}`
}

export const persen = (x: number) => `${Math.round(x)}%`
export const akurasiRapi = (x: number | null | undefined) =>
  x === null || x === undefined ? '–' : x.toFixed(1)
export const NAMA_WARNA: Record<Warna, string> = { w: 'Putih', b: 'Hitam' }

/** Perkiraan waktu yang sengaja kasar: "kurang dari 1 menit", "sekitar 12 menit", "sekitar 1 jam 20 menit". */
export function kiraWaktu(ms: number): string {
  const menit = Math.ceil(ms / 60_000)
  if (menit <= 1) return 'kurang dari 1 menit'
  if (menit < 60) return `sekitar ${menit} menit`
  const bulat = Math.round(menit / 10) * 10
  return `sekitar ${Math.floor(bulat / 60)} jam${bulat % 60 ? ` ${bulat % 60} menit` : ''}`
}

/** Jam catur: "9:58", "1:02:03", dan "0:07.4" kalau di bawah 20 detik. */
export function jamRapi(detik: number): string {
  const d = Math.floor(detik)
  const dua = (n: number) => String(n).padStart(2, '0')
  const jam = Math.floor(d / 3600)
  const menit = Math.floor((d % 3600) / 60)
  const pecahan = detik < 20 && detik % 1 ? `.${Math.floor((detik % 1) * 10)}` : ''
  return jam ? `${jam}:${dua(menit)}:${dua(d % 60)}` : `${menit}:${dua(d % 60)}${pecahan}`
}

/** Lama berpikir: "0,4 detik", "12 detik", "1 menit 20 detik". */
export function lamaRapi(detik: number): string {
  if (detik < 3) return `${detik.toFixed(1).replace('.', ',')} detik`
  const d = Math.round(detik)
  if (d < 60) return `${d} detik`
  return `${Math.floor(d / 60)} menit${d % 60 ? ` ${d % 60} detik` : ''}`
}
