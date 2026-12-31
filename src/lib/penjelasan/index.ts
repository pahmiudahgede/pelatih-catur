import type { EvalPosisi, Langkah, Warna } from '../tipe'
import { ATURAN } from './aturan'
import { buatKonteks, type Penjelasan } from './konteks'

export type { Penjelasan }

/**
 * Menjelaskan satu langkah yang kurang baik. Paling banyak dua alasan: satu akibat
 * dan satu peluang terlewat. Daftar kosong berarti tidak ada pola yang terbukti,
 * dan UI cukup menampilkan langkah terbaik beserta variasinya.
 */
export function jelaskan(
  langkah: Langkah,
  sebelum: EvalPosisi,
  sesudah: EvalPosisi,
  kamu: Warna,
): Penjelasan[] {
  const k = buatKonteks(langkah, sebelum, sesudah, kamu)
  if (!k) return []
  const hasil: Penjelasan[] = []
  const jenis = new Set<string>()
  for (const a of ATURAN) {
    if (jenis.has(a.jenis)) continue
    const p = a.periksa(k)
    // Alasan harus sepadan dengan kerugiannya. Pion yang jatuh bukan penjelasan
    // yang jujur kalau yang hilang sebenarnya senilai benteng.
    if (p && (p.bobot >= 3 || p.bobot * 2 >= k.rugiMateri)) {
      hasil.push(p)
      jenis.add(a.jenis)
    }
  }
  return hasil.sort((a, b) => (a.bobot === b.bobot ? 0 : b.bobot - a.bobot))
}
