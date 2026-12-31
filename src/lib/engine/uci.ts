import type { Skor, Variasi, Warna } from '../tipe'

export interface InfoUci {
  kedalaman: number
  multipv: number
  /** Apa adanya dari UCI: sudut pandang pihak yang giliran jalan. */
  skor: { jenis: 'cp' | 'mat'; nilai: number }
  pv: string[]
}

/** Membaca satu baris "info ...". null untuk baris yang tidak berisi skor pasti. */
export function bacaInfo(baris: string): InfoUci | null {
  if (!baris.startsWith('info ') || !baris.includes(' pv ')) return null
  // lowerbound/upperbound hanya batas sementara, bukan skor sebenarnya.
  if (/ (lower|upper)bound/.test(baris)) return null
  const angka = (pola: RegExp) => {
    const m = baris.match(pola)
    return m ? Number(m[1]) : null
  }
  const kedalaman = angka(/ depth (\d+)/)
  const skor = baris.match(/ score (cp|mate) (-?\d+)/)
  if (kedalaman === null || !skor) return null
  return {
    kedalaman,
    multipv: angka(/ multipv (\d+)/) ?? 1,
    skor: { jenis: skor[1] === 'mate' ? 'mat' : 'cp', nilai: Number(skor[2]) },
    pv: baris.split(' pv ')[1]!.trim().split(/\s+/),
  }
}

/** Skor UCI -> sudut pandang Putih. */
export function skorKePutih(skor: InfoUci['skor'], giliran: Warna): Skor {
  const nilai = giliran === 'w' ? skor.nilai : -skor.nilai
  return { jenis: skor.jenis, nilai: nilai === 0 ? 0 : nilai }
}

/**
 * Mengumpulkan baris info selama pencarian, lalu memilih kedalaman terakhir
 * yang semua variasinya lengkap. Pencarian yang dihentikan di tengah jalan
 * sering meninggalkan variasi kedua dari kedalaman sebelumnya.
 */
export class PengumpulInfo {
  private perKedalaman = new Map<number, InfoUci[]>()

  terima(info: InfoUci) {
    const daftar = this.perKedalaman.get(info.kedalaman) ?? []
    daftar[info.multipv - 1] = info
    this.perKedalaman.set(info.kedalaman, daftar)
  }

  hasil(giliran: Warna, jumlahVariasi: number): Variasi[] {
    const urut = [...this.perKedalaman.entries()].sort((a, b) => b[0] - a[0])
    const lengkap = urut.find(([, d]) => d[0] && d.filter(Boolean).length >= jumlahVariasi)
    const dipakai = lengkap ?? urut.find(([, d]) => d[0])
    return (dipakai?.[1] ?? []).filter(Boolean).map((i) => ({
      skor: skorKePutih(i.skor, giliran),
      pv: i.pv,
      kedalaman: i.kedalaman,
    }))
  }
}
