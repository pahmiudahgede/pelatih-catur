import { describe, expect, it } from 'vitest'
import { bacaPgn } from '../src/lib/catur/pgn'
import { bacaCadangan, gabungkan, namaBerkas, susunCadangan, type IsiData } from '../src/lib/simpan/cadangan'
import type { PartaiTersimpan } from '../src/lib/simpan/db'
import type { AnalisaMentah } from '../src/lib/tipe'

const pgn = (n: string) => `[White "${n}"]\n[Black "lawan"]\n[Result "1-0"]\n\n1. e4 e5 1-0`
const partai = (n: string, lain: Partial<PartaiTersimpan> = {}): PartaiTersimpan => {
  const p = bacaPgn(pgn(n))
  return { id: p.id, pgn: p.pgn, putih: p.putih, hitam: p.hitam, hasil: p.hasil, aku: 'w', disimpan: 1, akurasiku: 90, ...lain }
}
const analisa = (id: string, dibuat = 1): AnalisaMentah => ({
  versi: 1, partaiId: id, varian: 'full', tingkat: 'normal', dibuat,
  posisi: [1, 2, 3].map(() => ({ variasi: [{ skor: { jenis: 'cp', nilai: 20 }, pv: ['e2e4'], kedalaman: 16 }] })),
})
const FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -'
const catatan = (...r: [number, boolean][]) => ({ id: FEN, riwayat: r.map(([waktu, berhasil]) => ({ waktu, berhasil })) })
const KOSONG: IsiData = { partai: [], analisa: [], latihan: [] }
const a = partai('aku')
const isi: IsiData = { partai: [a], analisa: [analisa(a.id)], latihan: [catatan([1, false], [2, true])] }
const bolakBalik = (x: unknown) => bacaCadangan(JSON.stringify(x))

describe('membaca file cadangan', () => {
  it('bolak-balik tanpa kehilangan apa pun', () => {
    expect(bolakBalik(susunCadangan(isi, 'aku'))).toEqual({ ...isi, username: 'aku', dilewati: 0 })
  })
  it.each([
    ['bukan json', '{rusak', 'tidak bisa dibaca'],
    ['json lain', '{"a":1}', 'bukan file cadangan'],
    ['array', '[]', 'bukan file cadangan'],
    ['versi depan', JSON.stringify({ ...susunCadangan(KOSONG, ''), format: 2 }), 'versi aplikasi yang lebih baru'],
  ])('menolak %s', (_n, file, pesan) => expect(() => bacaCadangan(file)).toThrow(pesan))
  it('data yang rusak dilewati, sisanya tetap masuk', () => {
    const skorAneh = analisa(a.id)
    ;(skorAneh.posisi[0]!.variasi[0]! as { skor: unknown }).skor = { jenis: 'cp', nilai: 'banyak' }
    const h = bolakBalik({
      ...susunCadangan(isi, ''),
      partai: [a, { ...a, id: 'palsu' }, { ...a, pgn: '1. e4 Ke2' }, null],
      analisa: [skorAneh, { ...analisa(a.id), posisi: [] }, analisa('tanpa-partai'), { ...analisa(a.id), versi: 99 }],
      latihan: [catatan([1, true]), { id: 'x', riwayat: [] }],
    })
    expect(h.partai.map((p) => p.id)).toEqual([a.id])
    expect(h.analisa).toEqual([])
    expect(h.latihan).toHaveLength(1)
    expect(h.dilewati).toBe(8)
  })
  it('isi tambahan yang tidak dikenal tidak ikut tersimpan', () => {
    const h = bolakBalik({ ...susunCadangan(isi, ''), partai: [{ ...a, aneh: '<script>' }] })
    expect(h.partai[0]).not.toHaveProperty('aneh')
  })
})

describe('menggabungkan', () => {
  it('ke browser kosong: semua masuk', () => {
    expect(gabungkan(KOSONG, isi)).toEqual({ ...isi, ringkasan: { partaiBaru: 1, analisaBaru: 1, percobaanBaru: 2 } })
  })
  it('memuat file yang sama dua kali tidak mengubah apa pun', () => {
    expect(gabungkan(isi, isi)).toEqual({ ...KOSONG, ringkasan: { partaiBaru: 0, analisaBaru: 0, percobaanBaru: 0 } })
  })
  it('analisa yang lebih baru menang, yang lebih lama diabaikan', () => {
    const lokal = { ...isi, analisa: [analisa(a.id, 5)] }
    expect(gabungkan(lokal, { ...KOSONG, analisa: [analisa(a.id, 9)] }).analisa).toHaveLength(1)
    expect(gabungkan(lokal, { ...KOSONG, analisa: [analisa(a.id, 2)] }).analisa).toHaveLength(0)
  })
  it('riwayat latihan dari dua perangkat disatukan dan diurutkan', () => {
    const g = gabungkan(isi, { ...KOSONG, latihan: [catatan([2, true], [1.5, false], [9, false])] })
    expect(g.latihan[0]!.riwayat.map((r) => r.waktu)).toEqual([1, 1.5, 2, 9])
    expect(g.ringkasan.percobaanBaru).toBe(2)
  })
  it('pilihan sisimu di sini tidak ditimpa, kecuali partainya belum dianalisa', () => {
    const masuk = { ...KOSONG, partai: [{ ...a, aku: 'b' as const, akurasiku: 70 }] }
    expect(gabungkan(isi, masuk).partai).toEqual([])
    const belum = { ...isi, partai: [partai('aku', { akurasiku: undefined })] }
    expect(gabungkan(belum, masuk).partai[0]).toMatchObject({ aku: 'b', akurasiku: 70 })
  })
})

it('nama berkas memakai tanggal lokal', () => {
  expect(namaBerkas(new Date(2027, 0, 5))).toBe('pelatih-catur-2027-01-05.json')
})
