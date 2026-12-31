import type { Warna } from '../tipe'

/**
 * Akurasi satu partai, mengikuti metode Lichess
 * (lila, modules/analyse/src/main/AccuracyPercent.scala):
 * rata-rata dari (1) rata-rata berbobot volatilitas dan (2) rata-rata harmonik.
 *
 * Beda kecil yang disengaja: Lichess menambah bonus +1 pada tiap langkah. Di sini
 * dipakai rumus per langkah apa adanya, sama dengan yang tampil di aplikasi.
 *
 * @param menangPutih Win% Putih tiap posisi, termasuk posisi awal
 * @param akurasi akurasi tiap langkah, panjangnya menangPutih.length - 1
 */
export function akurasiPartai(
  menangPutih: number[],
  akurasi: number[],
  warnaPertama: Warna,
): Record<Warna, number | null> {
  const n = akurasi.length
  if (n < 1 || menangPutih.length !== n + 1) return { w: null, b: null }

  // Jendela geser: makin panjang partai, makin lebar jendelanya (2 sampai 8 posisi).
  const lebar = Math.min(8, Math.max(2, Math.floor(n / 10)))
  const jendela: number[][] = []
  // Langkah-langkah awal memakai jendela pertama, supaya setiap langkah punya bobot.
  for (let i = 0; i < Math.min(lebar, menangPutih.length) - 2; i++) {
    jendela.push(menangPutih.slice(0, lebar))
  }
  for (let i = 0; i + lebar <= menangPutih.length; i++) {
    jendela.push(menangPutih.slice(i, i + lebar))
  }
  const bobot = jendela.map((j) => Math.min(12, Math.max(0.5, simpanganBaku(j))))

  const untuk = (warna: Warna) => {
    const milik = akurasi
      .map((a, i) => ({ a, b: bobot[i] ?? 0.5, w: i % 2 === 0 ? warnaPertama : balik(warnaPertama) }))
      .filter((x) => x.w === warna)
    if (!milik.length) return null
    const berbobot =
      milik.reduce((s, x) => s + x.a * x.b, 0) / milik.reduce((s, x) => s + x.b, 0)
    // Dibatasi minimal 1 supaya satu blunder tidak membagi dengan nol.
    const harmonik = milik.length / milik.reduce((s, x) => s + 1 / Math.max(1, x.a), 0)
    return (berbobot + harmonik) / 2
  }
  return { w: untuk('w'), b: untuk('b') }
}

const balik = (w: Warna): Warna => (w === 'w' ? 'b' : 'w')

function simpanganBaku(xs: number[]): number {
  const rata = xs.reduce((a, b) => a + b, 0) / xs.length
  return Math.sqrt(xs.reduce((s, x) => s + (x - rata) ** 2, 0) / xs.length)
}
