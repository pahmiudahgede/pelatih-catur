/** Bagian respons API publik chess.com yang dipakai. */
export interface PartaiChesscom {
  url: string
  pgn?: string
  end_time: number
  time_class: string
  time_control: string
  rules: string
  white: PemainChesscom
  black: PemainChesscom
}
interface PemainChesscom {
  username: string
  rating: number
  result: string
}

export class GalatChesscom extends Error {}

/** Mengambil partai satu bulan, terbaru di atas. Hanya catur standar yang ada PGN-nya. */
export async function ambilPartaiBulan(
  username: string,
  tahun: number,
  bulan: number,
  ambil: typeof fetch = fetch,
): Promise<PartaiChesscom[]> {
  const nama = username.trim().toLowerCase()
  if (!/^[a-z0-9_-]{2,50}$/.test(nama)) throw new GalatChesscom('Username chess.com tidak valid.')
  const jalur = `/pub/player/${nama}/games/${tahun}/${String(bulan).padStart(2, '0')}`

  let res: Response
  try {
    res = await ambil(`https://api.chess.com${jalur}`)
  } catch {
    // Header CORS chess.com kadang hilang. fetch lalu gagal tanpa status, jadi coba lewat proxy Vite.
    try {
      res = await ambil(`/api-chesscom${jalur}`)
    } catch {
      throw new GalatChesscom('Tidak bisa menghubungi chess.com. Cek koneksi internetmu.')
    }
  }
  if (res.status === 404) {
    throw new GalatChesscom(`Tidak ada data untuk "${username}" di bulan ini. Cek ejaan username dan bulannya.`)
  }
  if (res.status === 429) {
    throw new GalatChesscom('Terlalu sering meminta data ke chess.com. Tunggu sebentar lalu coba lagi.')
  }
  if (!res.ok) throw new GalatChesscom(`chess.com menjawab dengan galat ${res.status}. Coba lagi nanti.`)

  let isi: { games?: PartaiChesscom[] }
  try {
    isi = await res.json()
  } catch {
    throw new GalatChesscom('Jawaban chess.com tidak bisa dibaca. Coba lagi nanti.')
  }
  return (isi.games ?? [])
    .filter((g) => g.rules === 'chess' && g.pgn)
    .sort((a, b) => b.end_time - a.end_time)
}
