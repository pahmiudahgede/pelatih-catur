import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { buatBuku, BUKU_KOSONG } from '../src/lib/analisa/buku'
import { labelDariHilang, tentukanLabel } from '../src/lib/analisa/label'
import { pilihMomen, susunLaporan } from '../src/lib/analisa/laporan'
import { cariPengorbanan } from '../src/lib/analisa/pengorbanan'
import { bacaPgn } from '../src/lib/catur/pgn'
import type { EvalPosisi, Skor } from '../src/lib/tipe'
import { cp, evalDari, langkahDari, mat } from './bantu'

const KOSONG = { variasi: [] }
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
      evalSesudah: KOSONG,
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
      evalSesudah: KOSONG,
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
      evalSesudah: KOSONG,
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
      evalSesudah: KOSONG,
      menangSesudah: 48,
      hilang: 0,
      diBuku: false,
    })
    expect(hasil.label).toBe('terbaik')
  })
})

describe('Rumit', () => {
  // Hitam bikin dua ancaman. Hanya Bb4+ yang menjaga keunggulan, dan di partai aslinya itu terlewat.
  const fen = 'rnb1kb1r/ppp2ppp/8/3p4/4nN1q/1P6/PBP1PPPP/RN1QKB1R w KQkq - 2 7'
  const uji = (o: { fen?: string; san?: string; hilang?: number; menang?: number; sebelum?: EvalPosisi; balasan: [Skor, string][]; diBuku?: boolean }) => {
    const langkah = langkahDari(o.fen ?? fen, o.san ?? 'g3')
    return tentukanLabel({
      langkah,
      evalSebelum: o.sebelum ?? evalDari(o.fen ?? fen, [cp(70), o.san ?? 'g3'], [cp(60), 'e3']),
      evalSesudah: evalDari(langkah.fenSesudah, ...o.balasan),
      menangSesudah: o.menang ?? 56,
      hilang: o.hilang ?? 0,
      diBuku: o.diBuku ?? false,
    }).label
  }
  // Skor dari sudut pandang Putih, dan sekarang Hitam yang membalas.
  const satuJalan: [Skor, string][] = [[cp(70), 'Bb4+ c3'], [cp(260), 'Bc5 e3']]
  it('lawan hanya punya satu balasan bagus', () => expect(uji({ balasan: satuJalan })).toBe('rumit'))
  it('tetap rumit walau sedikit di bawah yang terbaik, asal masih aman', () => {
    expect(uji({ balasan: satuJalan, hilang: 4.9 })).toBe('rumit')
    expect(uji({ balasan: satuJalan, hilang: 5.1 })).toBe('tidakAkurat')
  })
  it('bukan rumit kalau pilihan kedua lawan hampir sama baiknya', () => {
    expect(uji({ balasan: [[cp(70), 'Bb4+'], [cp(150), 'Bc5']] })).toBe('terbaik')
  })
  it('bukan rumit kalau partainya sudah berat sebelah', () => {
    expect(uji({ balasan: satuJalan, menang: 90 })).toBe('terbaik')
    expect(uji({ balasan: satuJalan, menang: 15 })).toBe('terbaik')
  })
  it('bukan rumit kalau lawan sedang skak, atau tinggal makan balik', () => {
    const skak = 'r2qkbnr/pp1bpppp/2np4/1B6/3PP3/5N2/PP3PPP/RNBQK2R b KQkq - 0 6'
    expect(uji({ fen: skak, san: 'Qa5+', sebelum: evalDari(skak, [cp(90), 'Qa5+'], [cp(95), 'a6']), balasan: [[cp(90), 'Nc3'], [cp(-400), 'Bd2']] })).toBe('terbaik')
    const tukar = 'rnbqkbnr/ppp1pppp/8/3p4/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2'
    const makan = evalDari(tukar, [cp(20), 'exd5'], [cp(15), 'e5'])
    expect(uji({ fen: tukar, san: 'exd5', sebelum: makan, balasan: [[cp(20), 'Qxd5'], [cp(250), 'a6']] })).toBe('terbaik')
  })
  it('langkah buku tetap buku', () => expect(uji({ balasan: satuJalan, diBuku: true })).toBe('buku'))
})

describe('Buku', () => {
  it('mengenali pembukaan bernama dan posisi antara', () => {
    const p = bacaPgn('1. e4 e5 2. Nf3 Nc6 3. Bb5 1-0')
    expect(buku.cari(p.langkah[4]!.fenSesudah)).toEqual({ eco: 'C60', nama: 'Ruy Lopez' })
    expect(buku.cari('8/8/8/4k3/8/8/4K3/8 w - - 0 1')).toBeNull()
  })
  it('blunder bernama tetap ditampilkan sebagai blunder', () => {
    const fen = 'rnbqkbnr/pppp1ppp/8/4p3/8/5P2/PPPPP1PP/RNBQKBNR w KQkq - 0 2'
    const dasar = { langkah: langkahDari(fen, 'g4'), evalSebelum: evalDari(fen, [cp(-60), 'e4'], [cp(-70), 'd3']), evalSesudah: KOSONG, menangSesudah: 0 }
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
