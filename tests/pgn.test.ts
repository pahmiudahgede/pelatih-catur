import { describe, expect, it } from 'vitest'
import { bacaPgn, pisahPgn } from '../src/lib/catur/pgn'
import { ambilPartaiBulan } from '../src/lib/sumber/chesscom'

const CHESSCOM = `[Event "Live Chess"]
[Site "Chess.com"]
[Date "2026.12.30"]
[White "lawanku"]
[Black "aku"]
[Result "1-0"]
[CurrentPosition "r1bqkb1r/pppp1Qpp/2n2n2/4p3/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq -"]
[ECOUrl "https://www.chess.com/openings/Bishops-Opening"]
[WhiteElo "612"]
[BlackElo "598"]
[TimeControl "600"]
[Link "https://www.chess.com/game/live/123"]

1. e4 {[%clk 0:09:58.1]} 1... e5 {[%clk 0:09:55]} 2. Bc4 {[%clk 0:09:50]} 2... Nc6 {[%clk 0:09:40]} 3. Qh5 {[%clk 0:09:30]} 3... Nf6 {[%clk 0:09:20]} 4. Qxf7# {[%clk 0:09:10]} 1-0
`

describe('bacaPgn', () => {
  it('format chess.com dengan jam', () => {
    const p = bacaPgn(CHESSCOM)
    expect(p.langkah.map((l) => l.san).join(' ')).toBe('e4 e5 Bc4 Nc6 Qh5 Nf6 Qxf7#')
    expect(p).toMatchObject({ putih: 'lawanku', hitam: 'aku', eloHitam: '598', hasil: '1-0', url: 'https://www.chess.com/game/live/123' })
    expect(p.langkah[6]).toMatchObject({ uci: 'h5f7', dimakan: 'p', warna: 'w', ply: 7 })
    expect(bacaPgn(CHESSCOM.replaceAll('\n', '\r\n')).id).toBe(p.id)
  })
  it('PGN tanpa header, hasil diambil dari papan', () => {
    expect(bacaPgn('1. f3 e5 2. g4 Qh4#').hasil).toBe('0-1')
  })
  it('posisi awal khusus, hitam jalan duluan', () => {
    const p = bacaPgn('[SetUp "1"]\n[FEN "4k3/8/8/8/8/8/4P3/4K3 b - - 0 10"]\n[Result "1-0"]\n\n10... Kd7 11. e4 1-0')
    expect(p.langkah[0]!.warna).toBe('b')
  })
  it.each([
    ['', 'kosong'],
    ['1. e4 e5 2. Ke3', 'tidak bisa dibaca'],
    ['[Result "*"]\n\n1. e4 e5 *', 'belum selesai'],
    ['[Variant "Crazyhouse"]\n\n1. e4 e5 1-0', 'belum didukung'],
  ])('menolak dengan pesan jelas: %s', (pgn, pesan) => expect(() => bacaPgn(pgn)).toThrow(pesan))
  it('memecah banyak partai', () => {
    expect(pisahPgn(`${CHESSCOM}\n${CHESSCOM}`)).toHaveLength(2)
    expect(pisahPgn('1. e4 e5')).toHaveLength(1)
    expect(pisahPgn('  ')).toEqual([])
  })
})

describe('chess.com', () => {
  const g = (end_time: number, rules = 'chess') => ({ end_time, rules, pgn: 'x' })
  const balas = (isi: unknown, status = 200) => new Response(JSON.stringify(isi), { status })
  it('pindah ke proxy saat akses langsung gagal, dan menyaring varian', async () => {
    const alamat: string[] = []
    const hasil = await ambilPartaiBulan(' Aku ', 2026, 3, (async (u: string) => {
      alamat.push(u)
      if (u.startsWith('https')) throw new TypeError('Failed to fetch')
      return balas({ games: [g(1), g(3), g(2, 'chess960')] })
    }) as typeof fetch)
    expect(alamat).toEqual(['https://api.chess.com/pub/player/aku/games/2026/03', '/api-chesscom/pub/player/aku/games/2026/03'])
    expect(hasil.map((x) => x.end_time)).toEqual([3, 1])
  })
  it.each([[404, 'Tidak ada data'], [429, 'Terlalu sering'], [500, '500']])('galat %i', async (status, pesan) => {
    await expect(ambilPartaiBulan('aku', 2026, 1, (async () => balas({}, status)) as typeof fetch)).rejects.toThrow(pesan)
  })
  it('username aneh ditolak sebelum dikirim', async () => {
    await expect(ambilPartaiBulan('../x', 2026, 1)).rejects.toThrow('tidak valid')
  })
})
