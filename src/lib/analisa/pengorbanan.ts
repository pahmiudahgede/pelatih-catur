import { Chess, type PieceSymbol, type Square } from 'chess.js'
import type { Langkah, Warna } from '../tipe'
import { NILAI, daftarBuah, lawanDari, untungMakanTerbaik } from '../catur/papan'

export interface Pengorbanan {
  petak: Square
  buah: PieceSymbol
}

/** Rugi bersih minimal supaya disebut pengorbanan buah (gajah untuk satu pion = 2). */
const RUGI_MINIMAL = 2

/**
 * Buah yang benar-benar ditawarkan lewat langkah ini: lawan bisa memakannya secara legal,
 * dan setelah itu kita tidak bisa langsung mengambil kembali nilai yang setara.
 */
export function cariPengorbanan(l: Langkah): Pengorbanan | null {
  // Bidak hasil promosi yang langsung dimakan hanya mengorbankan satu pion.
  if (l.uci.length === 5) return null
  const tawaran = tawaranTerbesar(l.fenSesudah, l.warna, l.dimakan ? NILAI[l.dimakan] : 0)
  if (!tawaran) return null
  // Saat lari dari skak, buah yang tertinggal itu terpaksa, bukan ditawarkan.
  const terpaksa = new Chess(l.fenSebelum).inCheck()
  if (terpaksa && tawaran.petak !== l.ke) return null
  // Kalau sebelum melangkah pun buah senilai itu sudah pasti jatuh, ini bukan
  // pengorbanan sukarela, hanya memilih cara rugi yang paling baik.
  const sebelumnya = tawaranTerbesar(ubahGiliran(l.fenSebelum), l.warna, 0)
  if (sebelumnya && sebelumnya.rugi >= tawaran.rugi) return null
  return { petak: tawaran.petak, buah: tawaran.buah }
}

function tawaranTerbesar(
  fen: string | null,
  warna: Warna,
  dapat: number,
): (Pengorbanan & { rugi: number }) | null {
  if (!fen) return null
  const catur = new Chess(fen, { skipValidation: true })
  const calon = daftarBuah(catur, warna).filter(
    (b) =>
      b.type !== 'k' &&
      NILAI[b.type] - dapat >= RUGI_MINIMAL &&
      catur.isAttacked(b.square, lawanDari(warna)),
  )
  if (!calon.length) return null
  let hasil: (Pengorbanan & { rugi: number }) | null = null
  for (const m of catur.moves({ verbose: true })) {
    const b = m.captured && calon.find((c) => c.square === m.to)
    if (!b) continue
    catur.move({ from: m.from, to: m.to, promotion: m.promotion })
    const rugi = NILAI[b.type] - dapat - untungMakanTerbaik(catur)
    catur.undo()
    if (rugi >= RUGI_MINIMAL && rugi > (hasil?.rugi ?? 0)) {
      hasil = { petak: b.square, buah: b.type, rugi }
    }
  }
  return hasil
}

/** Posisi yang sama tapi giliran lawan. null kalau sedang skak (tidak mungkin dilewati). */
function ubahGiliran(fen: string): string | null {
  if (new Chess(fen).inCheck()) return null
  const b = fen.split(' ')
  b[1] = b[1] === 'w' ? 'b' : 'w'
  b[3] = '-'
  return b.join(' ')
}
