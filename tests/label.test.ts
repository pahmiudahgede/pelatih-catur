import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { buatBuku, BUKU_KOSONG } from '../src/lib/analisa/buku'
import { labelDariHilang, tentukanLabel } from '../src/lib/analisa/label'
import { pilihMomen, susunLaporan } from '../src/lib/analisa/laporan'
import { cariPengorbanan } from '../src/lib/analisa/pengorbanan'
import { bacaPgn } from '../src/lib/catur/pgn'
import { cp, evalDari, langkahDari, mat } from './bantu'

const buku = buatBuku(JSON.parse(readFileSync(new URL('../src/data/buku.json', import.meta.url), 'utf8')))

describe('label dari Win% yang hilang', () => {
  it.each([
    [0, 'terbaik'], [0.01, 'sangatBaik'], [2, 'sangatBaik'], [2.01, 'baik'], [5, 'baik'],
    [5.01, 'tidakAkurat'], [10, 'tidakAkurat'], [10.01, 'kesalahan'], [20, 'kesalahan'], [20.01, 'blunder'],
  ])('%f -> %s', (hilang, label) => expect(labelDariHilang(hilang)).toBe(label))
})

describe('Brilian', () => {
  // Mat Légal: 5. Nxe5 membiarkan menteri dimakan.
  const legal = 'rn1qkbnr/ppp2p1p/3p2p1/4p3/2B1P1b1/2N2N2/PPPP1PPP/R1BQK2R w KQkq - 0 5'
  it('Mat Légal', () => {
    const langkah = langkahDari(legal, 'Nxe5')
    expect(cariPengorbanan(langkah)).toEqual({ petak: 'd1', buah: 'q' })
    const hasil = tentukanLabel({
      langkah,
      evalSebelum: evalDari(legal, [cp(400), 'Nxe5 dxe5 Qxg4'], [cp(40), 'd3 Nc6']),
      menangSesudah: 81,
      hilang: 0,
      diBuku: false,
    })
    expect(hasil.label).toBe('brilian')
  })
  it('bukan brilian kalau posisinya jadi buruk', () => {
    const hasil = tentukanLabel({
      langkah: langkahDari(legal, 'Nxe5'),
      evalSebelum: evalDari(legal, [cp(-100), 'Nxe5'], [cp(-120), 'd3']),
      menangSesudah: 41,
      hilang: 0,
      diBuku: false,
    })
    expect(hasil.label).toBe('terbaik')
  })
  it('promosi yang langsung dimakan bukan pengorbanan menteri', () => {
    expect(cariPengorbanan(langkahDari('8/1PK5/8/2k5/1r6/8/8/8 w - - 0 58', 'b8=Q'))).toBeNull()
  })
  it('buah yang tertinggal saat lari dari skak bukan pengorbanan', () => {
    expect(cariPengorbanan(langkahDari('q2rn1k1/p2p1p1P/1p1b4/2p5/Q1Pn4/3B4/PP5P/R1B2bK1 b - - 0 20', 'Kh8'))).toBeNull()
  })
  it('tukar menteri biasa bukan pengorbanan', () => {
    const fen = 'rnb1kbnr/pppp1ppp/8/4p1q1/4P1Q1/8/PPPP1PPP/RNB1KBNR w KQkq - 0 1'
    expect(cariPengorbanan(langkahDari(fen, 'Qxg5'))).toBeNull()
  })
  it('buah yang memang sudah pasti jatuh bukan pengorbanan sukarela', () => {
    const fen = 'rnb1k1nr/p2pqppp/1pp5/3QN3/1P6/2P5/P4PPP/RNB1KB1R w KQkq - 0 10'
    expect(cariPengorbanan(langkahDari(fen, 'Qxf7+'))).toBeNull()
  })
})

describe('Bagus', () => {
  const fen = 'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4'
  it('jauh lebih unggul dari pilihan kedua', () => {
    const hasil = tentukanLabel({
      langkah: langkahDari(fen, 'Qxf7#'),
      evalSebelum: evalDari(fen, [mat(1), 'Qxf7#'], [cp(20), 'Qf3']),
      menangSesudah: 100,
      hilang: 0,
      diBuku: false,
    })
    expect(hasil.label).toBe('bagus')
  })
  it('makan balik tidak diberi tanda', () => {
    const f = 'rnbqkbnr/ppp1pppp/8/3P4/8/8/PPPP1PPP/RNBQKBNR b KQkq - 0 2'
    const hasil = tentukanLabel({
      langkah: langkahDari(f, 'Qxd5', 4),
      sebelumnya: langkahDari('rnbqkbnr/ppp1pppp/8/3p4/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2', 'exd5', 3),
      evalSebelum: evalDari(f, [cp(20), 'Qxd5'], [cp(180), 'a6']),
      menangSesudah: 48,
      hilang: 0,
      diBuku: false,
    })
    expect(hasil.label).toBe('terbaik')
  })
})

describe('Buku', () => {
  it('mengenali pembukaan bernama dan posisi antara', () => {
    const p = bacaPgn('1. e4 e5 2. Nf3 Nc6 3. Bb5 1-0')
    expect(buku.cari(p.langkah[4]!.fenSesudah)).toEqual({ eco: 'C60', nama: 'Ruy Lopez' })
    expect(buku.cari('8/8/8/4k3/8/8/4K3/8 w - - 0 1')).toBeNull()
  })
  it('blunder bernama tetap ditampilkan sebagai blunder', () => {
    const fen = 'rnbqkbnr/pppp1ppp/8/4p3/8/5P2/PPPPP1PP/RNBQKBNR w KQkq - 0 2'
    const dasar = { langkah: langkahDari(fen, 'g4'), evalSebelum: evalDari(fen, [cp(-60), 'e4'], [cp(-70), 'd3']), menangSesudah: 0 }
    expect(tentukanLabel({ ...dasar, hilang: 44, diBuku: true }).label).toBe('blunder')
    expect(tentukanLabel({ ...dasar, hilang: 6, diBuku: true }).label).toBe('buku')
  })
})

describe('laporan', () => {
  const partai = bacaPgn('1. f3 e5 2. g4 Qh4# 0-1')
  const f = [partai.fenAwal, ...partai.langkah.map((l) => l.fenSesudah)]
  const posisi = [
    evalDari(f[0]!, [cp(30), 'e4'], [cp(25), 'd4']),
    evalDari(f[1]!, [cp(-60), 'e5'], [cp(-40), 'd5']),
    evalDari(f[2]!, [cp(-65), 'e4'], [cp(-70), 'd3']),
    evalDari(f[3]!, [mat(-1), 'Qh4#'], [cp(-50), 'd5']),
    { variasi: [{ skor: { jenis: 'akhir' as const, pemenang: 'b' as const }, pv: [], kedalaman: 0 }] },
  ]
  const l = susunLaporan(partai, posisi, BUKU_KOSONG)
  it('sudut pandang kedua pemain benar', () => {
    expect(l.hasil.map((h) => h.label)).toEqual(['tidakAkurat', 'terbaik', 'blunder', 'bagus'])
    expect(l.hasil[2]!.menangSesudah).toBe(0)
    expect(l.hasil[3]!.menangSebelum).toBe(100)
    expect(l.menangPutih.at(-1)).toBe(0)
    expect(l.jumlah.w.blunder).toBe(1)
    expect(l.akurasi.b!).toBeGreaterThan(99)
  })
  it('momen hanya milik pemain itu, dari yang paling merugikan', () => {
    expect(pilihMomen(l, 'w').map((h) => h.langkah.san)).toEqual(['g4', 'f3'])
    expect(pilihMomen(l, 'b')).toEqual([])
  })
})
