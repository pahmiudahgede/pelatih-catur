import { describe, expect, it } from 'vitest'
import { akurasiPartai } from '../src/lib/analisa/akurasi'
import { akurasiLangkah, menangDariCp, menangPutih, menangUntuk, teksSkor } from '../src/lib/analisa/peluang'
import type { Warna } from '../src/lib/tipe'

describe('Win%', () => {
  it('0 centipawn = 50% dan simetris', () => {
    expect(menangDariCp(0)).toBe(50)
    expect(menangDariCp(100)).toBeCloseTo(59.1, 1)
    expect(menangDariCp(300) + menangDariCp(-300)).toBeCloseTo(100)
  })
  it('mat tidak lewat rumus centipawn', () => {
    expect(menangPutih({ jenis: 'mat', nilai: 12 })).toBe(100)
    expect(menangPutih({ jenis: 'mat', nilai: -1 })).toBe(0)
    expect(menangUntuk({ jenis: 'mat', nilai: -1 }, 'b')).toBe(100)
    expect(menangPutih({ jenis: 'akhir', pemenang: null })).toBe(50)
  })
  it('teks skor', () => {
    expect(teksSkor({ jenis: 'cp', nilai: 134 })).toBe('+1.3')
    expect(teksSkor({ jenis: 'cp', nilai: -3 })).toBe('0.0')
    expect(teksSkor({ jenis: 'mat', nilai: -2 })).toBe('−M2')
  })
})

describe('Akurasi langkah', () => {
  it('100 kalau tidak ada yang hilang, turun sesuai rumus, tidak pernah negatif', () => {
    expect(akurasiLangkah(0)).toBe(100)
    expect(akurasiLangkah(-5)).toBe(100)
    expect(akurasiLangkah(10)).toBeCloseTo(103.1668 * Math.exp(-0.4354) - 3.1669, 6)
    expect(akurasiLangkah(100)).toBe(0)
  })
})

// Kasus dan toleransinya diambil dari test resmi Lichess:
// lila, modules/analyse/src/test/AccuracyPercentTest.scala
describe('Akurasi partai (kasus uji Lichess)', () => {
  const hitung = (cps: number[], mulai: Warna = 'w') => {
    const wp = [15, ...cps].map(menangDariCp)
    const akurasi = cps.map((_, i) => {
      const putih = (i % 2 === 0) === (mulai === 'w')
      return akurasiLangkah(putih ? wp[i]! - wp[i + 1]! : wp[i + 1]! - wp[i]!)
    })
    return akurasiPartai(wp, akurasi, mulai)
  }
  const ulang = (n: number, xs: number[]) => Array.from({ length: n }, () => xs).flat()
  const kasus: [string, number[], number, number, number][] = [
    ['dua langkah bagus', [15, 15], 100, 100, 1],
    ['putih blunder di langkah pertama', [-900, -900], 10, 100, 5],
    ['hitam blunder di langkah pertama', [15, 900], 100, 10, 5],
    ['keduanya blunder', [-900, 0], 10, 10, 5],
    ['20 sempurna', ulang(20, [15]), 100, 100, 1],
    ['20 sempurna lalu putih blunder', [...ulang(20, [15]), -900], 50, 100, 5],
    ['21 sempurna lalu hitam blunder', [...ulang(21, [15]), 900], 100, 50, 5],
    ['5 langkah rata-rata', ulang(5, [-50, 15]), 76, 76, 8],
    ['50 langkah rata-rata', ulang(50, [-50, 15]), 76, 76, 8],
    ['50 langkah sedang', ulang(50, [-135, 15]), 54, 54, 8],
    ['50 langkah buruk', ulang(50, [-435, 15]), 20, 20, 8],
  ]
  it.each(kasus)('%s', (_nama, cps, putih, hitam, toleransi) => {
    const a = hitung(cps)
    expect(Math.abs(a.w! - putih)).toBeLessThanOrEqual(toleransi)
    expect(Math.abs(a.b! - hitam)).toBeLessThanOrEqual(toleransi)
  })
  it('hitam jalan duluan', () => {
    const a = hitung([900, 900], 'b')
    expect(a.b!).toBeLessThan(15)
    expect(a.w!).toBeGreaterThan(99)
  })
  it('partai kosong', () => {
    expect(akurasiPartai([50], [], 'w')).toEqual({ w: null, b: null })
  })
})
