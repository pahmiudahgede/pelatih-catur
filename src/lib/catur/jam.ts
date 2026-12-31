import type { Langkah } from '../tipe'

export interface KontrolWaktu {
  awal: number
  tambahan: number
}

/** "600" atau "180+2". null untuk partai harian ("1/259200") dan yang tidak dikenal. */
export function bacaKontrol(teks?: string): KontrolWaktu | null {
  const m = teks?.match(/^(\d+)(?:\+(\d+(?:\.\d+)?))?$/)
  return m && Number(m[1]) > 0 ? { awal: Number(m[1]), tambahan: Number(m[2] ?? 0) } : null
}

/** Membaca [%clk 0:09:58.1] dari komentar PGN, dalam detik. */
export function bacaJam(komentar?: string): number | null {
  const m = komentar?.match(/\[%clk\s+(\d+):(\d{1,2}):(\d{1,2}(?:\.\d+)?)\]/)
  return m ? Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]) : null
}

/** Mengisi `sisa` dan `pikir` tiap langkah. Lama berpikir = selisih jam sendiri + tambahan waktu. */
export function pasangWaktu(
  langkah: Langkah[],
  komentarUntuk: (l: Langkah) => string | undefined,
  kontrol: KontrolWaktu | null,
) {
  if (!kontrol) return
  const sebelum: Partial<Record<'w' | 'b', number>> = { w: kontrol.awal, b: kontrol.awal }
  for (const l of langkah) {
    const sisa = bacaJam(komentarUntuk(l))
    const lama = sebelum[l.warna]
    sebelum[l.warna] = sisa ?? undefined
    if (sisa === null) continue
    l.sisa = sisa
    if (lama === undefined) continue
    const pikir = lama + kontrol.tambahan - sisa
    // Sedikit negatif bisa terjadi karena pembulatan. Selebihnya datanya tidak masuk akal.
    if (pikir > -1) l.pikir = Math.max(0, Math.round(pikir * 10) / 10)
  }
}
