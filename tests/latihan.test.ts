import { describe, expect, it, vi } from 'vitest'
import { bacaPgn } from '../src/lib/catur/pgn'
import { langkahPengganti, nilaiPercobaan } from '../src/lib/latihan/nilai'
import { gabungSoal, soalDariPartai, statusSoal, susunAntrean, type Soal } from '../src/lib/latihan/soal'
import type { AnalisaMentah } from '../src/lib/tipe'
import { cp, evalDari, mat } from './bantu'

const partai = bacaPgn('[White "aku"]\n[Black "lawan"]\n[Result "0-1"]\n\n1. f3 e5 2. g4 Qh4# 0-1')
const f = [partai.fenAwal, ...partai.langkah.map((l) => l.fenSesudah)]
const analisa: AnalisaMentah = {
  versi: 1,
  partaiId: partai.id,
  varian: 'full',
  tingkat: 'normal',
  dibuat: 0,
  posisi: [
    evalDari(f[0]!, [cp(30), 'e4']),
    evalDari(f[1]!, [cp(-60), 'e5']),
    evalDari(f[2]!, [cp(-65), 'e4 d5'], [cp(-70), 'd3']),
    evalDari(f[3]!, [mat(-1), 'Qh4#']),
    { variasi: [{ skor: { jenis: 'akhir', pemenang: 'b' }, pv: [], kedalaman: 0 }] },
  ],
}
const [blunder] = soalDariPartai(partai, analisa, 'w')

describe('mengumpulkan soal', () => {
  it('hanya kesalahan dan blunder milikku', () => {
    const soal = soalDariPartai(partai, analisa, 'w')
    expect(soal.map((s) => [s.asli.san, s.label])).toEqual([['g4', 'blunder']]) // f3 cuma Tidak Akurat
    expect(soalDariPartai(partai, analisa, 'b')).toEqual([])
  })
  it('analisa yang tidak cocok dilewati', () => {
    expect(soalDariPartai(partai, { ...analisa, posisi: [] }, 'w')).toEqual([])
  })
  it('posisi yang sama dari dua partai jadi satu soal', () => {
    const lain = { ...blunder!, partaiId: 'lain' }
    const hasil = gabungSoal([blunder!, lain])
    expect(hasil).toHaveLength(1)
    expect(hasil[0]).toMatchObject({ kejadian: 2, partaiId: partai.id })
    expect(blunder!.kejadian).toBe(1) // data asalnya tidak ikut berubah
  })
})

describe('antrean', () => {
  const soal = (id: string) => ({ ...blunder!, id }) as Soal
  const c = (...r: [number, boolean][]) => ({ riwayat: r.map(([waktu, berhasil]) => ({ waktu, berhasil })) })
  const catatan = new Map([
    ['b', c([5, false])],
    ['c', c([1, true], [2, false])],
    ['d', c([1, false], [9, true])],
  ])
  const semua = ['d', 'b', 'a', 'c'].map(soal)
  it('status mengikuti percobaan terakhir', () => {
    expect(['a', 'b', 'c', 'd'].map((x) => statusSoal(catatan.get(x)))).toEqual(['baru', 'ulang', 'ulang', 'berhasil'])
  })
  it('baru dulu, lalu ulangan paling lama, yang berhasil hanya kalau diminta', () => {
    expect(susunAntrean(semua, catatan).map((s) => s.id)).toEqual(['a', 'c', 'b'])
    expect(susunAntrean(semua, catatan, true).map((s) => s.id)).toEqual(['a', 'c', 'b', 'd'])
  })
})

describe('menilai percobaan', () => {
  const coba = (san: string, skor?: ReturnType<typeof cp>) => {
    const uci = { e4: 'e2e4', d3: 'd2d3', g4: 'g2g4', a3: 'a2a3' }[san]!
    const l = langkahPengganti(blunder!.asli, uci)!
    const engine = vi.fn(async (fen: string) => evalDari(fen, [skor!, 'Qh4+']))
    return { hasil: nilaiPercobaan(blunder!, l, engine), engine }
  }
  it('langkah terbaik langsung tepat tanpa bertanya ke engine', async () => {
    const { hasil, engine } = coba('e4')
    expect(await hasil).toMatchObject({ putusan: 'tepat', hilang: 0, label: 'terbaik' })
    expect(engine).not.toHaveBeenCalled()
  })
  it('mengulang langkah di partai memakai nilai yang sudah ada', async () => {
    const { hasil, engine } = coba('g4')
    expect(await hasil).toMatchObject({ putusan: 'kurang', lebihBaik: false, label: 'blunder' })
    expect(engine).not.toHaveBeenCalled()
  })
  it('langkah lain dinilai engine', async () => {
    const { hasil, engine } = coba('d3', cp(-75))
    expect(await hasil).toMatchObject({ putusan: 'tepat', lebihBaik: true })
    expect(engine).toHaveBeenCalledOnce()
    expect(await coba('a3', cp(-105)).hasil).toMatchObject({ putusan: 'lumayan' })
    expect(await coba('a3', cp(-250)).hasil).toMatchObject({ putusan: 'kurang', lebihBaik: true })
  })
  it('langkah ilegal ditolak', () => expect(langkahPengganti(blunder!.asli, 'e2e5')).toBeNull())
})
