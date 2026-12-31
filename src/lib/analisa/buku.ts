interface DataBuku {
  nama: string[]
  posisi: Record<string, number>
}

export interface Buku {
  /** null = bukan posisi buku. Nama kosong = posisi antara yang tidak punya nama. */
  cari(fen: string): { eco?: string; nama?: string } | null
}

export function buatBuku(data: DataBuku): Buku {
  return {
    cari(fen) {
      const i = data.posisi[fen.split(' ').slice(0, 4).join(' ')]
      if (i === undefined) return null
      if (i < 0) return {}
      const [eco, nama] = data.nama[i]!.split('|')
      return { eco, nama }
    },
  }
}

export const BUKU_KOSONG: Buku = { cari: () => null }

let tersimpan: Promise<Buku> | null = null
/** Dimuat hanya saat dibutuhkan karena ukurannya sekitar 700 KB. */
export function muatBuku(): Promise<Buku> {
  tersimpan ??= import('@/data/buku.json').then((m) => buatBuku(m.default as DataBuku))
  return tersimpan
}
