import { describe, expect, it } from 'vitest'
import { adaKalimat, isiKalimat } from '../src/lib/asisten/bicara'
import { KALIMAT, type Kejadian } from '../src/lib/asisten/kalimat'
import { jelaskan, type Penjelasan } from '../src/lib/penjelasan'
import type { Skor, Warna } from '../src/lib/tipe'
import { cp, evalDari, langkahDari, mat } from './bantu'

function uji(o: {
  fen: string
  main: string
  sebelum: [Skor, string]
  sesudah: [Skor, string]
  kamu?: Warna
}) {
  const l = langkahDari(o.fen, o.main)
  const hasil = jelaskan(l, evalDari(o.fen, o.sebelum), evalDari(l.fenSesudah, o.sesudah), o.kamu ?? l.warna)
  for (const p of hasil) periksaKalimat(p)
  return hasil
}

/** Setiap penjelasan harus punya versi santai yang lengkap, di semua variasinya. */
function periksaKalimat(p: Penjelasan) {
  for (const { kunci, isi } of [p, ...(p.tambahan ?? [])]) {
    expect(adaKalimat(kunci), `kalimat "${kunci}" belum ada`).toBe(true)
    for (const pola of KALIMAT[kunci as Kejadian]) {
      const teks = isiKalimat(pola, isi)
      expect(teks, `${kunci}: ada bagian yang tidak terisi`).not.toMatch(/[{}]|undefined/)
      // Peluang terlewat tidak boleh membocorkan notasi langkahnya.
      if (kunci.endsWith('-terlewat')) expect(teks).not.toMatch(/\b[KQRBN]?[a-h]?[1-8]?x?[a-h][1-8]\b/)
    }
  }
}
const id = (xs: { id: string }[]) => xs.map((x) => x.id)

// Sebagian besar posisi diambil dari partai Lichess sungguhan (benchmark chess.js).
describe('penjelasan', () => {
  it('ancaman mat dibiarkan', () => {
    const p = uji({
      fen: 'rnb1k2r/ppp2ppp/8/2bp4/4nN1q/1P4P1/PBP1PP1P/RN1QKB1R w KQkq - 1 8',
      main: 'f3',
      sebelum: [cp(230), 'e3 Bb4+ Ke2 Qh6 Qxd5'],
      sesudah: [mat(-1), 'Bf2#'],
    })
    expect(id(p)).toEqual(['mat-dibiarkan'])
    expect(p[0]!.teks).toContain('lawan bisa langsung mat dengan Bf2#')
  })

  it('mat terlewat tidak membocorkan langkahnya di teks utama', () => {
    const p = uji({
      fen: '6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1',
      main: 'h3',
      sebelum: [mat(1), 'Rd8#'],
      sesudah: [cp(500), 'h6'],
    })
    expect(id(p)).toEqual(['mat-terlewat'])
    expect(p[0]!.teks).not.toContain('Rd8')
    expect(p[0]!.rincian).toContain('Rd8#')
  })

  it('kena garpu', () => {
    const p = uji({
      fen: 'r3kb1r/pp1bnppp/1q2p3/2ppPnN1/5PB1/2PP3P/PP4K1/RNBQ1R2 w kq - 5 14',
      main: 'Nd2',
      sebelum: [cp(-300), 'Kh2 h6 Nf3 h5 Bxf5 Nxf5 a4'],
      sesudah: [cp(-780), 'Ne3+ Kh2 Nxd1 Bxd1 Nf5 a4'],
    })
    expect(p[0]!.id).toBe('garpu-lawan')
    expect(p[0]!.teks).toContain('raja di g2')
    expect(p[0]!.teks).toContain('menteri di d1')
  })

  it('garpu terlewat', () => {
    const p = uji({
      fen: '2r2rk1/pp2bppp/1qb1p3/3pPn2/1P1P1P2/P1N2N2/1B4PP/R2Q1RK1 b - - 2 14',
      main: 'Bb5',
      sebelum: [cp(-420), 'Ne3 Qe2 Nxf1 Rxf1 a6 Qe3'],
      sesudah: [cp(-160), 'Rf2 h5 a4 Bd7 b5 a6'],
    })
    expect(id(p)).toContain('garpu-terlewat')
  })

  it('buah tidak terjaga, dengan sebutan yang benar untuk langkah lawan', () => {
    const o = {
      fen: 'r1bqk2r/pppp1ppp/2n2n2/2b1p3/2B1P3/P1N2N2/1PPP1PPP/R1BQK2R b KQkq - 0 5',
      main: 'Bxf2+',
      sebelum: [cp(0), 'd6 d3 a6 Ba2 h6 Be3'] as [Skor, string],
      sesudah: [cp(380), 'Kxf2 Nxe4+ Nxe4 d5 Bxd5 Qxd5'] as [Skor, string],
    }
    expect(uji(o)[0]!.teks).toContain('jadi lawan bisa memakannya dengan Kxf2')
    expect(uji({ ...o, kamu: 'w' })[0]!.teks).toContain('jadi kamu bisa memakannya dengan Kxf2')
  })

  it('buah gratis terlewat', () => {
    const p = uji({
      fen: 'rn2kb1r/pbpp1p1p/1p2p3/6qp/3PP1B1/P1N2N2/1PP2PPP/R2QK2R b KQkq - 1 8',
      main: 'Qg6',
      sebelum: [cp(-540), 'Qxg4 Qe2 Ba6 Qe3 Qg6 Ne5'],
      sesudah: [cp(150), 'Ne5 Qg7 Bxh5 Qxg2 Bxf7+ Kd8'],
    })
    expect(id(p)).toContain('makan-terlewat')
  })

  it('meninggalkan pin', () => {
    const p = uji({
      fen: 'r2qkbnr/ppp2ppp/2np4/4p3/2B1P1b1/2N2N2/PPPP1PPP/R1BQK2R w KQkq - 2 5',
      main: 'Nh4',
      sebelum: [cp(20), 'd3 Nf6 h3 Bh5'],
      sesudah: [cp(-700), 'Bxd1 Nxd1 Nf6'],
    })
    expect(p[0]!.id).toBe('pin-ditinggalkan')
    expect(p[0]!.teks).toContain('menteri')
  })

  it('penjaga terpaku ke raja', () => {
    const p = uji({
      fen: '3qk3/8/8/3B4/1b6/2N5/PP6/4K3 w - - 0 1',
      main: 'a4',
      sebelum: [cp(-300), 'Bf3 Qd6'],
      sesudah: [cp(-700), 'Qxd5'],
    })
    expect(p[0]!.id).toBe('penjaga-terpaku')
  })

  it('penjaga terpaku relatif: makan balik membuka benteng', () => {
    const p = uji({
      fen: 'rn5r/1ppbkppp/p2p1n1q/3Pp3/4P3/2N2N1P/PPP1QPP1/1K1R1B1R w - - 1 15',
      main: 'g4',
      sebelum: [cp(170), 'Rg1 Nh5 g3 a5 Qe1 Na6 Nd2'],
      sesudah: [cp(-80), 'Bxg4 hxg4 Qxh1 Nxe5 dxe5 Qc4'],
    })
    expect(p[0]!.id).toBe('penjaga-terpaku-relatif')
    expect(p[0]!.teks).toContain('Bxg4 hxg4 Qxh1')
  })

  it('kena pin', () => {
    const p = uji({
      fen: 'r5k1/5p2/8/8/4N3/8/P7/4K3 w - - 0 1',
      main: 'a3',
      sebelum: [cp(-150), 'Kd2 Rd8+ Kc3'],
      sesudah: [cp(-500), 'Re8 a4 f5 a5 fxe4'],
    })
    expect(p[0]!.id).toBe('pin-lawan')
  })

  it('bukan pin kalau pemakunya langsung dimakan', () => {
    const p = uji({
      fen: 'r1b2r1k/pppp1Bpp/8/4N3/4P3/8/PPn3PP/RN3RK1 w - - 1 14',
      main: 'Bc4',
      sebelum: [cp(140), 'Rf4 g6 Bb3 Rxf4 Bxc2 d5'],
      sesudah: [cp(-300), 'Rxf1+ Kxf1 Nxa1 Nc3 Nc2 Kf2'],
    })
    expect(id(p)).not.toContain('pin-lawan')
  })

  it('serangan terbuka', () => {
    const p = uji({
      fen: '6r1/B6p/P1b5/8/3RkP2/8/6PP/6K1 b - - 0 41',
      main: 'Ke3',
      sebelum: [cp(300), 'Kf5 g3 Kg4 Bb6 Rb8 Rb4'],
      sesudah: [cp(700), 'Rd8+ Ke4 Rxg8 Bb5 Kf2 Bxa6'],
    })
    expect(p[0]!.id).toBe('serangan-terbuka')
    expect(p[0]!.teks).toContain('gajah di belakangnya langsung menyerang raja milikmu di e3')
  })

  it('tusuk sate, dan versi terlewatnya tidak membocorkan langkah', () => {
    const p = uji({
      fen: '8/7p/P7/2B3R1/5P1r/5b1k/8/2K5 w - - 14 52',
      main: 'Bd6',
      sebelum: [cp(500), 'Be3 Rh6 a7 Ra6 f5 Be4'],
      sesudah: [cp(120), 'Rh6 Be7 Rxa6 f5 Ra5 Bb4'],
    })
    expect(p[0]!.id).toBe('tusuk-sate')
    const t = uji({
      fen: '8/7p/P2B4/6R1/5P1r/5b1k/8/2K5 b - - 15 52',
      main: 'Rg4',
      sebelum: [cp(120), 'Rh6 Be7 Rxa6 f5 Ra5 Bb4'],
      sesudah: [cp(600), 'Rh5+ Rh4 Ra5 Ba8 f5 Rd4'],
    })
    const terlewat = t.find((x) => x.id === 'tusuk-sate-terlewat')!
    expect(terlewat.teks).not.toContain('Rh6')
    expect(terlewat.rincian).toContain('Rh6')
  })

  it('buah terjebak', () => {
    const p = uji({
      fen: 'r1b2rk1/pp1p2b1/2n1p2p/5p1q/3P2n1/2P2NB1/PP2BPPP/RN1Q1RK1 b - - 10 15',
      main: 'Rf6',
      sebelum: [cp(50), 'f4 Bh4 d5 Re1 Rb8 Nbd2'],
      sesudah: [cp(300), 'h3 f4 hxg4 Qxg4 Ne1 Qg5'],
    })
    expect(p[0]!.id).toBe('buah-terjebak')
    expect(p[0]!.teks).toContain('Kuda milikmu di g4 terjebak')
  })

  it('penjaga disingkirkan', () => {
    // Kuda f6 satu-satunya penjaga gajah d5. Putih menukar gajahnya dengan kuda itu dulu.
    const p = uji({
      fen: '6k1/pp3ppp/5n2/3b2B1/8/8/PP1R1PPP/6K1 b - - 0 1',
      main: 'a6',
      sebelum: [cp(200), 'Ne4 Rd1 Nxg5'],
      sesudah: [cp(700), 'Bxf6 gxf6 Rxd5 Kf8'],
    })
    expect(p[0]!.id).toBe('penjaga-disingkirkan')
    expect(p[0]!.teks).toContain('Gajah milikmu di d5 cuma dijaga kuda di f6')
  })

  it('skak dulu, lalu makan', () => {
    const p = uji({
      fen: '6k1/7p/8/8/1R4p1/1P6/P1P4r/3K4 b - - 1 30',
      main: 'g3',
      sebelum: [cp(100), 'h5 Ke1 g3 Kf1 Kf7 Rc4'],
      sesudah: [cp(500), 'Rg4+ Kf7 Rxg3 h5 a4 Kf6'],
    })
    expect(p[0]!.id).toBe('skak-lalu-makan')
  })

  it('pion lolos promosi, dilacak sampai petak asalnya', () => {
    const p = uji({
      fen: '8/5p2/8/8/5k1p/3R2r1/P1K5/8 w - - 0 43',
      main: 'Rxg3',
      sebelum: [cp(-100), 'Rd4+ Kg5 Rd7 Rf3 a4 h3'],
      sesudah: [cp(-900), 'hxg3 Kd3 g2 a3 g1=Q Ke2'],
    })
    expect(p[0]!.id).toBe('promosi')
    expect(p[0]!.teks).toContain('Pion lawan di h4')
  })

  it('mat baris belakang memberi nasihat, mat jarak dekat tidak', () => {
    const p = uji({
      fen: '3r2k1/5ppp/8/8/8/8/1R3PPP/6K1 w - - 0 1',
      main: 'Rb7',
      sebelum: [cp(0), 'h3 h6'],
      sesudah: [mat(-1), 'Rd1#'],
    })
    expect(p[0]!.judul).toBe('Mat baris belakang')
    const dekat = uji({
      fen: 'rn1k1b1r/pbpp1Q1p/1p2p3/7B/3PP2q/P1N5/1PP2PPP/R3K2R b KQ - 0 12',
      main: 'Nc6',
      sebelum: [cp(290), 'Be7 O-O-O Qg5+ f4 Qh6 Be2'],
      sesudah: [mat(1), 'Qe8#'],
    })
    expect(dekat[0]!.judul).toBe('Ancaman mat terbuka')
  })

  it('menyebut penjaga yang baru pergi', () => {
    const p = uji({
      fen: '6k1/5ppp/8/8/1b6/2N5/P3BPPP/4r1K1 w - - 0 1'.replace('4r1K1', '6K1').replace('1b6', '4r3'),
      main: 'Nb5',
      sebelum: [cp(100), 'Kf1 Kf8'],
      sesudah: [cp(-300), 'Rxe2 a4 Kf8'],
    })
    expect(p[0]!.teks).toContain('Tadinya dijaga kuda yang baru saja pindah dari c3')
  })

  it('tidak mengarang: pion kecil bukan alasan untuk kerugian besar', () => {
    const p = uji({
      fen: 'r2q4/ppp1kppQ/3bpnp1/6B1/3nN3/3B4/PPPK1PP1/R7 b - - 1 14',
      main: 'Qe8',
      sebelum: [cp(-470), 'Bf4+ Bxf4 Nxh7 Rh1 g5 Be3 Nf5'],
      sesudah: [cp(480), 'Qxg7 Bf4+ Bxf4 Nxe4+ Bxe4 Qb5'],
    })
    expect(id(p)).not.toContain('buah-tak-terjaga')
    expect(p.find((x) => x.id === 'rugi-bertahap')!.teks).toContain('kamu kehilangan gajah dan pion tanpa ganti')
  })

  it('tidak mengarang: kesalahan posisional tanpa taktik', () => {
    const p = uji({
      fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
      main: 'f3',
      sebelum: [cp(35), 'e4 e5 Nf3 Nc6'],
      sesudah: [cp(-60), 'e5 e4 Nf6 Nc3'],
    })
    expect(p).toEqual([])
  })
})

describe('alasan yang butuh beberapa langkah', () => {
  // Raja h8 pindah ke g8, padahal Qg5+ menukar menteri.
  const kejar = {
    fen: 'r2q1r1k/pppb2p1/3p2Qp/4P3/8/3B4/PPP2bPP/2KRR3 b - - 1 17',
    main: 'Kg8',
    sebelum: [cp(-490), 'Qg5+ Qxg5 hxg5 Re2 Bg4 Re4 Bxd1 Kxd1'] as [Skor, string],
    sesudah: [cp(400), 'Qh7+ Kf7 Bc4+ Be6 Bxe6+ Kxe6 Qg6+ Kd7 e6+ Kc6'] as [Skor, string],
  }
  it('raja dikejar, dari kedua sudut pandang', () => {
    const p = uji(kejar)[0]!
    expect(p.id).toBe('raja-dikejar')
    expect(p.teks).toContain('Rajamu di g8')
    // Bxe6+ langsung dimakan balik, jadi tidak ikut dihitung.
    expect(p.teks).toContain('(Qh7+ dan Bc4+)')
    expect(uji({ ...kejar, kamu: 'w' })[0]!.teks).toContain('Kamu punya skak beruntun')
  })
  it('skak di permainan akhir bukan serangan ke raja', () => {
    const p = uji({
      fen: '8/8/6r1/1PP5/1K6/8/5k2/8 b - - 0 52',
      main: 'Ke3',
      sebelum: [cp(10), 'Rg4+ Kc3 Rg5 Kd4 Rg4+ Kd5 Rb4'],
      sesudah: [cp(270), 'b6 Rg1 c6 Rb1+ Kc5 Rc1+'],
    })
    expect(id(p)).not.toContain('raja-dikejar-terlewat')
  })
  it('serangan ke raja terlewat, tanpa membocorkan langkahnya', () => {
    const p = uji({
      fen: 'r2q1rk1/pppb2p1/3p2Qp/4P3/8/3B4/PPP2bPP/2KRR3 w - - 2 18',
      main: 'e6',
      sebelum: [cp(400), 'Qh7+ Kf7 Bc4+ Be6 Bxe6+ Kxe6 Qg6+ Kd7'],
      sesudah: [cp(-80), 'Qg5+ Qxg5 hxg5 exd7 Bxe1 Rxe1'],
    }).find((x) => x.id === 'raja-dikejar-terlewat')!
    expect(p.teks).not.toContain('Qh7')
    expect(p.rincian).toContain('Qh7+')
  })
  it('pion bebas dibiarkan lari', () => {
    const p = uji({
      fen: '8/5pkp/6p1/3b4/1P6/2r3P1/4BP1P/4RK2 b - - 4 37',
      main: 'Bc4',
      sebelum: [cp(30), 'Rb3 b5 Be6 Rd1 Rb2 Ke1 Kf6 Bf1'],
      sesudah: [cp(410), 'Bxc4 Rxc4 Rb1 Kf6 b5 Rc7 b6 Rb7'],
    })
    expect(p[0]!.id).toBe('pion-bebas-lari')
    expect(p[0]!.teks).toContain('Pion lawan di b4')
  })
  it('rugi beberapa langkah kemudian, dihitung bersih', () => {
    const p = uji({
      fen: 'r4rk1/1p1b1pp1/p1p1qn1p/8/4P3/P1BR1B2/1PP1QPP1/3R3K b - - 4 19',
      main: 'Rad8',
      sebelum: [cp(310), 'Bc8 Qe3 Ng4 Qc5'],
      sesudah: [cp(570), 'Rd6 Nd5 Rxe6 Nxc3 bxc3 Bxe6 Kh2 b5'],
    })
    expect(p[0]!.id).toBe('rugi-bertahap')
    // Kuda ditukar gajah dianggap setara, jadi tidak disebut.
    expect(p[0]!.teks).toContain('kamu kehilangan menteri, sedangkan gantinya cuma benteng')
  })
  it('tidak bilang rugi kalau buah terakhir masih bisa dimakan balik', () => {
    const p = uji({
      fen: '6r1/8/1k1n4/2R5/p1PP1PP1/1p3K2/1P1B4/8 b - - 0 41',
      main: 'Rc8',
      sebelum: [cp(-90), 'a3 Bc3 a2 Ra5 Nxc4 Ra4 Re8 Rb4+'],
      sesudah: [cp(680), 'Rxc8 a3 Rb8+ Nb7 Bc3 a2 Ra8 Nd6'],
    })
    expect(id(p)).not.toContain('rugi-bertahap')
  })
  it('urutan yang untung terlewat: petunjuknya cuma jenis langkah pertama', () => {
    const p = uji({
      fen: '8/7p/P1b5/2B5/3R1P2/4k3/7r/4K3 w - - 0 45',
      main: 'Kd1',
      sebelum: [cp(640), 'Rd2+ Kxf4 Bd6+ Ke3 Bxh2 h5 Rd6 Ba8 Re6+'],
      sesudah: [cp(10), 'Rh5 f5 Rxf5 Bb6 Rf1+ Kc2 Be4+ Kc3'],
    }).find((x) => x.id === 'untung-bertahap-terlewat')!
    expect(p.teks).toContain('memenangkan benteng dengan ganti pion. Awalnya sebuah skak')
    expect(p.rincian).toContain('Rd2+ Kxf4 Bd6+ Ke3 Bxh2')
  })
  it('buah diusir pion, hanya untuk penurunan yang kecil', () => {
    const o = {
      fen: 'rnbq1rk1/p2pppbp/1p3np1/2pP4/2P1P3/2NB1N2/PP3PPP/R1BQK2R b KQ - 4 7',
      main: 'e6',
      sebelum: [cp(100), 'd6 h3 a6 a4 e6 O-O'] as [Skor, string],
      sesudah: [cp(240), 'e5 Ng4 Bg5 f6 Bh4 exd5'] as [Skor, string],
    }
    expect(uji(o)[0]!.id).toBe('buah-diusir')
    expect(uji({ ...o, sesudah: [cp(500), o.sesudah[1]] })).toEqual([])
  })
  it('raja belum diamankan', () => {
    const p = uji({
      fen: '2r1kb1r/pp1npppp/3p1n2/q2P4/4P3/2N2N2/PP1B1PPP/R2QK2R w KQk - 2 11',
      main: 'Qc2',
      sebelum: [cp(110), 'O-O g6 Rc1 Bg7 Nb5 Qd8'],
      sesudah: [cp(-10), 'Qa6 Bg5 h6 Bxf6 Nxf6 Rc1'],
    })
    expect(id(p)).toEqual(['rokade-terlewat'])
  })
})
