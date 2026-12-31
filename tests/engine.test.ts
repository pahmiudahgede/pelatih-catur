import { afterAll, describe, expect, it } from 'vitest'
import { BUKU_KOSONG } from '../src/lib/analisa/buku'
import { pilihMomen, susunLaporan } from '../src/lib/analisa/laporan'
import { bacaPgn } from '../src/lib/catur/pgn'
import { analisaPartai } from '../src/lib/engine/analisaPartai'
import { Dibatalkan, Mesin, type Pekerja } from '../src/lib/engine/mesin'
import { PengelolaMesin } from '../src/lib/engine/pengelola'
import { bacaInfo, PengumpulInfo, skorKePutih } from '../src/lib/engine/uci'
import { jumlahThread, urutanVarian } from '../src/lib/engine/varian'
import { jelaskan } from '../src/lib/penjelasan'
import { penyediaNode } from './stockfishNode'

describe('UCI', () => {
  it('membaca skor, dan membuang skor sementara', () => {
    expect(bacaInfo('info depth 12 seldepth 18 multipv 2 score cp -35 nodes 9 nps 9 pv e7e5 g1f3')).toEqual({
      kedalaman: 12, multipv: 2, skor: { jenis: 'cp', nilai: -35 }, pv: ['e7e5', 'g1f3'],
    })
    expect(bacaInfo('info depth 12 multipv 1 score cp 35 lowerbound nodes 9 pv e2e4')).toBeNull()
    expect(bacaInfo('info depth 12 currmove e2e4 currmovenumber 1')).toBeNull()
  })
  it('skor dibalik saat Hitam jalan, termasuk mat', () => {
    expect(skorKePutih({ jenis: 'cp', nilai: 80 }, 'w')).toEqual({ jenis: 'cp', nilai: 80 })
    expect(skorKePutih({ jenis: 'cp', nilai: 80 }, 'b')).toEqual({ jenis: 'cp', nilai: -80 })
    expect(skorKePutih({ jenis: 'mat', nilai: -3 }, 'b')).toEqual({ jenis: 'mat', nilai: 3 })
  })
  it('memakai kedalaman terakhir yang lengkap', () => {
    const k = new PengumpulInfo()
    const info = (kedalaman: number, multipv: number, nilai: number) =>
      k.terima({ kedalaman, multipv, skor: { jenis: 'cp', nilai }, pv: ['e2e4'] })
    info(10, 1, 30); info(10, 2, 20); info(11, 1, 90)
    expect(k.hasil('w', 2).map((v) => [v.kedalaman, v.skor])).toEqual([
      [10, { jenis: 'cp', nilai: 30 }],
      [10, { jenis: 'cp', nilai: 20 }],
    ])
  })
})

describe('pemilihan varian', () => {
  const baik = { isolasi: true, sharedArrayBuffer: true, core: 8, memori: 8 }
  it('full kalau didukung, selalu punya cadangan lite-single', () => {
    expect(urutanVarian('full', baik)).toEqual(['full', 'lite-single'])
    expect(urutanVarian('lite', baik)).toEqual(['lite', 'lite-single'])
    expect(urutanVarian('full', { ...baik, isolasi: false })).toEqual(['lite-single'])
    expect(urutanVarian('full', { ...baik, memori: 2 })).toEqual(['lite', 'lite-single'])
  })
  it('menyisakan 1-2 core', () => {
    expect([1, 2, 4, 8, 64].map(jumlahThread)).toEqual([1, 1, 3, 6, 16])
  })
})

/** Worker tiruan: menjawab protokol, dan bisa dibuat rusak. */
function pekerjaTiruan(opsi: { rusakSaat?: string; diam?: boolean } = {}) {
  const pesan: string[] = []
  const p: Pekerja = {
    onmessage: null,
    onerror: null,
    terminate() {},
    postMessage(s) {
      pesan.push(s)
      const jawab = (d: string) => queueMicrotask(() => p.onmessage?.({ data: d } as MessageEvent))
      if (opsi.rusakSaat && s.startsWith(opsi.rusakSaat)) {
        queueMicrotask(() => p.onerror?.({ message: 'kehabisan memori' } as ErrorEvent))
      } else if (s === 'uci') jawab('uciok')
      else if (s === 'isready') jawab('readyok')
      else if (s.startsWith('go') && !opsi.diam) jawab('info depth 1 multipv 1 score cp 10 pv e2e4\nbestmove e2e4')
      else if (s === 'stop') jawab('bestmove e2e4')
    },
  }
  return { p, pesan }
}
const lingkungan = { isolasi: true, sharedArrayBuffer: true, core: 8 }
const batas = { kedalaman: 1, waktu: 10 }

describe('mesin dan cadangan', () => {
  it('pindah ke lite-single kalau full gagal dimuat', async () => {
    const pindah: string[] = []
    const kelola = new PengelolaMesin('full', lingkungan, (v) => pindah.push(v), (v, t, s) =>
      Mesin.buat(v, t, s, () => pekerjaTiruan(v === 'full' ? { rusakSaat: 'uci' } : {}).p),
    )
    expect((await kelola.ambil()).varian).toBe('lite-single')
    expect(pindah).toEqual(['lite-single'])
  })
  it('permintaan bersamaan hanya memuat engine sekali', async () => {
    let dimuat = 0
    const kelola = new PengelolaMesin('full', lingkungan, undefined, (v, t, s) =>
      Mesin.buat(v, t, s, () => (dimuat++, pekerjaTiruan().p)),
    )
    const [a, b] = await Promise.all([kelola.ambil(), kelola.ambil()])
    expect(a).toBe(b)
    expect(dimuat).toBe(1)
  })
  it('ditutup saat masih memuat: tidak ada engine tertinggal, dan bisa dimuat lagi', async () => {
    let ditutup = 0
    const kelola = new PengelolaMesin('full', lingkungan, undefined, (v, t, s) =>
      Mesin.buat(v, t, s, () => ({ ...pekerjaTiruan().p, postMessage() {}, terminate: () => void ditutup++ })),
    )
    const janji = kelola.ambil()
    setTimeout(() => kelola.tutup(), 5)
    await expect(janji).rejects.toBeInstanceOf(Dibatalkan)
    expect(ditutup).toBe(1)
    expect((kelola as unknown as { indeks: number }).indeks).toBe(0) // bukan kegagalan, jadi tidak turun varian
  })
  it('engine mati di tengah analisa: lanjut dengan cadangan', async () => {
    const kelola = new PengelolaMesin('full', lingkungan, undefined, (v, t, s) =>
      Mesin.buat(v, t, s, () => pekerjaTiruan(v === 'full' ? { rusakSaat: 'go' } : {}).p),
    )
    const hasil = await analisaPartai(bacaPgn('1. e4 e5 1-0'), 'cepat', kelola)
    expect(hasil.varian).toBe('lite-single')
    expect(hasil.posisi).toHaveLength(3)
  })
  it('dua analisa berbagi satu engine: saat rusak hanya diganti sekali', async () => {
    const dibuat: string[] = []
    const kelola = new PengelolaMesin('full', lingkungan, undefined, (v, t, s) => {
      dibuat.push(v)
      return Mesin.buat(v, t, s, () => pekerjaTiruan(v === 'full' ? { rusakSaat: 'go' } : {}).p)
    })
    const [a, b] = await Promise.all([
      analisaPartai(bacaPgn('1. e4 e5 1-0'), 'cepat', kelola),
      analisaPartai(bacaPgn('1. d4 d5 2. c4 1-0'), 'cepat', kelola),
    ])
    expect([a.posisi.length, b.posisi.length]).toEqual([3, 4])
    expect(dibuat).toEqual(['full', 'lite-single'])
  })
  it('engine ditutup karena batal tidak dianggap rusak', async () => {
    const pindah: string[] = []
    const kelola = new PengelolaMesin('full', lingkungan, (v) => pindah.push(v), (v, t, s) =>
      Mesin.buat(v, t, s, () => ({ ...pekerjaTiruan({ diam: true }).p })),
    )
    const kendali = new AbortController()
    const janji = analisaPartai(bacaPgn('1. e4 e5 1-0'), 'cepat', kelola, { signal: kendali.signal })
    setTimeout(() => {
      kendali.abort()
      kelola.tutup()
    }, 20)
    await expect(janji).rejects.toBeInstanceOf(Dibatalkan)
    expect(pindah).toEqual([])
  })
  it('batal mengirim stop, dan engine tetap bisa dipakai', async () => {
    const { p, pesan } = pekerjaTiruan({ diam: true })
    const m = await Mesin.buat('full', 6, undefined, () => p)
    expect(pesan).toContain('setoption name Threads value 6')
    const kendali = new AbortController()
    const cari = m.cari('startpos', 'w', batas, 1, kendali.signal)
    setTimeout(() => kendali.abort(), 5)
    await expect(cari).rejects.toBeInstanceOf(Dibatalkan)
    expect(pesan).toContain('stop')
  })
})

// Partai Lichess sungguhan (lichess.org/q7s1nprp) dengan Stockfish sungguhan.
describe('partai sungguhan', () => {
  const penyedia = penyediaNode()
  afterAll(() => penyedia.tutup())
  it('menemukan blunder penentu dan alasannya', async () => {
    const partai = bacaPgn('[Result "0-1"]\n\n1. b3 e5 2. Bb2 e4 3. d3 Nf6 4. Nh3 d5 5. dxe4 Nxe4 6. Nf4 Qh4 7. g3 Bc5 8. f3 Bf2# 0-1')
    const mentah = await analisaPartai(partai, 'cepat', penyedia)
    const laporan = susunLaporan(partai, mentah.posisi, BUKU_KOSONG)
    const [momen] = pilihMomen(laporan, 'w')
    expect(momen!.langkah.san).toBe('f3')
    expect(momen!.label).toBe('blunder')
    expect(jelaskan(momen!.langkah, mentah.posisi[14]!, mentah.posisi[15]!, 'w')[0]!.id).toBe('mat-dibiarkan')
    expect(laporan.akurasi.b!).toBeGreaterThan(laporan.akurasi.w!)
  })
})
