import { describe, expect, it } from 'vitest'
import type { HasilLangkah, Laporan } from '../src/lib/analisa/laporan'
import { ringkasWaktu, sebabWaktu } from '../src/lib/analisa/waktu'
import { bacaJam, bacaKontrol } from '../src/lib/catur/jam'
import { bacaPgn } from '../src/lib/catur/pgn'
import { jamRapi, lamaRapi } from '../src/lib/format'
import type { Label } from '../src/lib/tipe'

const pgn = (tc: string, isi: string) => `[TimeControl "${tc}"]\n[Result "1-0"]\n\n${isi} 1-0`

describe('membaca jam', () => {
  it('kontrol waktu', () => {
    expect(bacaKontrol('600')).toEqual({ awal: 600, tambahan: 0 })
    expect(bacaKontrol('180+2')).toEqual({ awal: 180, tambahan: 2 })
    expect(bacaKontrol('1/259200')).toBeNull()
    expect(bacaKontrol(undefined)).toBeNull()
  })
  it('%clk', () => {
    expect(bacaJam('[%clk 0:09:58.1]')).toBeCloseTo(598.1)
    expect(bacaJam('bagus [%eval 0.3] [%clk 1:00:05]')).toBe(3605)
    expect(bacaJam('tanpa jam')).toBeNull()
  })
  it('lama berpikir dihitung dari jam sendiri, termasuk tambahan waktu', () => {
    const p = bacaPgn(pgn('180+2', '1. e4 {[%clk 0:03:01]} e5 {[%clk 0:02:52]} 2. Nf3 {[%clk 0:02:33]} Nc6 {[%clk 0:02:53.5]}'))
    expect(p.waktuAwal).toBe(180)
    expect(p.langkah.map((l) => l.pikir)).toEqual([1, 10, 30, 0.5])
    expect(p.langkah[2]!.sisa).toBe(153)
  })
  it('partai harian dan PGN tanpa jam tidak diisi', () => {
    expect(bacaPgn(pgn('1/259200', '1. e4 {[%clk 71:00:00]} e5')).langkah[0]!.sisa).toBeUndefined()
    expect(bacaPgn(pgn('600', '1. e4 e5')).langkah[0]!.pikir).toBeUndefined()
  })
  it('jam yang bolong tidak menghasilkan lama berpikir palsu', () => {
    const p = bacaPgn(pgn('600', '1. e4 {[%clk 0:09:50]} e5 2. Nf3 Nc6 3. Bb5 {[%clk 0:09:00]} a6 4. Ba4 {[%clk 0:08:40]}'))
    expect(p.langkah.filter((l) => l.warna === 'w').map((l) => l.pikir)).toEqual([10, undefined, undefined, 20])
  })
})

const h = (label: Label, pikir: number, sisa: number, warna = 'w') =>
  ({ label, langkah: { warna, pikir, sisa } }) as unknown as HasilLangkah

describe('peran waktu', () => {
  it.each([
    ['blunder', 2, 480, 'terburu'],
    ['blunder', 4, 480, 'terburu'],
    ['blunder', 10, 480, null], // tempo biasa
    ['blunder', 2, 90, null], // cepat, tapi waktunya memang sudah tipis
    ['blunder', 2, 30, 'kepepet'],
    ['blunder', 60, 300, 'lama'],
    ['terbaik', 1, 500, null], // langkah bagus tidak perlu dikomentari
  ] as const)('%s %is, sisa %is -> %s', (label, pikir, sisa, sebab) => {
    expect(sebabWaktu(h(label, pikir, sisa), 600, 10)).toBe(sebab)
  })
  it('ringkasan memakai langkah sendiri di luar buku', () => {
    const partai = { ...bacaPgn(pgn('600', '1. e4 {[%clk 0:09:50]} e5')) }
    const hasil = [
      h('buku', 1, 599), h('terbaik', 10, 580), h('baik', 12, 560), h('blunder', 2, 555),
      h('terbaik', 14, 540), h('kesalahan', 4, 530), h('blunder', 90, 400, 'b'),
    ]
    expect(ringkasWaktu(partai, { hasil } as unknown as Laporan, 'w')).toEqual({
      biasa: 10, saatSalah: 3, jumlahSalah: 2, terburu: 2, kepepet: 0,
    })
    expect(ringkasWaktu(partai, { hasil: hasil.slice(0, 3) } as unknown as Laporan, 'w')).toBeNull()
  })
})

it('format', () => {
  expect([598.1, 7.45, 3725, 12].map(jamRapi)).toEqual(['9:58', '0:07.4', '1:02:05', '0:12'])
  expect([0.4, 12.4, 80, 120].map(lamaRapi)).toEqual(['0,4 detik', '12 detik', '1 menit 20 detik', '2 menit'])
})
