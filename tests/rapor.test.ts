import { describe, expect, it } from 'vitest'
import { BUKU_KOSONG } from '../src/lib/analisa/buku'
import { bacaPgn } from '../src/lib/catur/pgn'
import { ATURAN } from '../src/lib/penjelasan/aturan'
import { ATURAN_TERCATAT, type Jenis } from '../src/lib/rapor/jenis'
import { BATAS_DATA, susunRapor } from '../src/lib/rapor/rapor'
import { faseDari, ringkasPartai, waktuMain, type DataPartai, type HitunganFase } from '../src/lib/rapor/ringkas'
import type { AnalisaMentah } from '../src/lib/tipe'
import { cp, evalDari, mat } from './bantu'

const fase = (langkah = 0, rata = 0, sebar = 3): HitunganFase => ({
  langkah, hilang: langkah * rata, kuadrat: langkah * (rata ** 2 + sebar ** 2),
})
const tigaFase = (rata = 0) => ({ pembukaan: fase(10, rata), tengah: fase(10, rata), akhir: fase() })
let nomor = 0
const data = (lain: Partial<DataPartai> = {}): DataPartai => ({
  id: `p${++nomor}`, aku: 'w', lawan: 'lawan', waktu: nomor, hasil: 'menang', akurasi: 80, setelahPembukaan: 50,
  fase: tigaFase(4), faseLawan: tigaFase(4), tempo: {}, kesalahan: [], ...lain,
})
const salah = (partaiId: string, jenis: Jenis | null, hilang = 20, soal = `s${++nomor}`) => ({
  partaiId, ply: 21, san: 'Nf3', label: 'blunder' as const, hilang, fase: 'tengah' as const, jenis, soal,
})
const banyak = (n: number, buat: (i: number) => Partial<DataPartai>) => Array.from({ length: n }, (_, i) => data(buat(i)))

it('semua aturan penjelasan punya tempat di rapor, dan tidak ada sisa', () => {
  expect([...ATURAN_TERCATAT].sort()).toEqual(ATURAN.map((a) => a.id).sort())
})

describe('membaca satu partai', () => {
  it('fase dari nomor langkah dan jumlah buah', () => {
    expect(faseDari('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 10')).toBe('pembukaan')
    expect(faseDari('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 11')).toBe('tengah')
    expect(faseDari('4k3/pppppppp/8/8/8/8/PPPPPPPP/RNB1K1NR w - - 0 9')).toBe('akhir')
  })
  it('hanya kesalahanmu yang dicatat, lawan masuk pembanding', () => {
    // Mat 4 langkah: Hitam membiarkan mat di langkah terakhirnya.
    const partai = bacaPgn('[White "a"]\n[Black "b"]\n[UTCDate "2026.12.30"]\n[UTCTime "10:20:30"]\n[Result "1-0"]\n\n1. e4 e5 2. Bc4 Nc6 3. Qh5 Nf6 4. Qxf7# 1-0')
    const fen = (i: number) => (i ? partai.langkah[i - 1]!.fenSesudah : partai.fenAwal)
    const posisi = partai.langkah.map((l, i) =>
      i === 6 ? evalDari(fen(6), [mat(1), 'Qxf7#']) : i === 5 ? evalDari(fen(5), [cp(20), 'Qe7 Nf3']) : evalDari(fen(i), [cp(20), l.san]),
    )
    posisi.push({ variasi: [{ skor: { jenis: 'akhir', pemenang: 'w' }, pv: [], kedalaman: 0 }] })
    const m: AnalisaMentah = { versi: 1, partaiId: partai.id, varian: 'full', tingkat: 'normal', dibuat: 1, posisi }
    const hitam = ringkasPartai(partai, m, 'b', BUKU_KOSONG)
    expect(hitam).toMatchObject({ hasil: 'kalah', lawan: 'a', setelahPembukaan: null, waktu: Date.UTC(2026, 11, 30, 10, 20, 30) })
    expect(hitam.kesalahan).toMatchObject([{ ply: 6, san: 'Nf6', jenis: 'raja', fase: 'pembukaan' }])
    expect(hitam.fase.pembukaan.hilang).toBeGreaterThan(40)
    expect(hitam.faseLawan.pembukaan).toMatchObject({ langkah: 4, hilang: 0 })
    expect(ringkasPartai(partai, m, 'w', BUKU_KOSONG)).toMatchObject({ hasil: 'menang', kesalahan: [] })
  })
  it('tanpa tanggal, urutannya memakai waktu simpan', () => {
    expect(waktuMain(bacaPgn('1. e4 e5'), 77)).toBe(77)
  })
})

describe('menyusun rapor', () => {
  it('kelemahan diurutkan dari kerugiannya, bukan jumlahnya', () => {
    const d = banyak(6, () => ({}))
    for (const x of d) x.kesalahan = [salah(x.id, 'tempo', 11), salah(x.id, 'tempo', 11), salah(x.id, 'digantung', 40), salah(x.id, null)]
    const r = susunRapor(d)
    expect(r.jenis.map((j) => [j.jenis, j.jumlah, j.partai])).toEqual([['digantung', 6, 6], ['tempo', 12, 6]])
    expect(r.terlemah!.jenis).toBe('digantung')
    expect([r.kesalahan, r.tanpaJenis]).toEqual([24, 6])
  })
  it('kejadian di satu dua partai belum jadi kelemahan', () => {
    const d = banyak(6, () => ({}))
    d[0]!.kesalahan = [salah('x', 'pion', 90), salah('y', 'pion', 90)]
    expect(susunRapor(d).terlemah).toBeNull()
  })
  it('contoh diambil yang paling merugikan, dan posisi yang sama jadi satu soal', () => {
    const d = data({ kesalahan: [11, 50, 30, 20].map((h, i) => salah('x', 'gratis', h, i < 2 ? 'sama' : `beda${i}`)) })
    const j = susunRapor([d]).jenis[0]!
    expect(j.contoh.map((c) => c.hilang)).toEqual([50, 30, 20])
    expect(j.soal).toBe(3)
  })
  it('fase dibandingkan dengan lawan: sama buruknya bukan kelemahan', () => {
    const sama = banyak(20, () => ({ fase: { ...tigaFase(4), tengah: fase(10, 9) }, faseLawan: { ...tigaFase(4), tengah: fase(10, 9) } }))
    expect(susunRapor(sama).fase.map((f) => f.putusan)).toEqual([null, null, null])
    const beda = banyak(20, () => ({ fase: { ...tigaFase(4), tengah: fase(10, 9) }, faseLawan: { ...tigaFase(6), tengah: fase(10, 5) } }))
    expect(susunRapor(beda).fase.map((f) => f.putusan)).toEqual(['kuat', 'lemah', null])
  })
  it('beda fase dari data sedikit atau sangat acak tidak disimpulkan', () => {
    const o = { fase: { ...tigaFase(), tengah: fase(10, 9, 3) }, faseLawan: { ...tigaFase(), tengah: fase(10, 5, 3) } }
    expect(susunRapor(banyak(3, () => o)).fase[1]!.putusan).toBeNull()
    const acak = { fase: { ...tigaFase(), tengah: fase(10, 6, 15) }, faseLawan: { ...tigaFase(), tengah: fase(10, 5, 15) } }
    expect(susunRapor(banyak(10, () => acak)).fase[1]!.putusan).toBeNull()
  })
  it('waktu dinilai dari seringnya salah, bukan jumlah salahnya', () => {
    const cepatTapiRapi = banyak(10, () => ({ tempo: { terburu: { langkah: 20, salah: 2 }, biasa: { langkah: 10, salah: 1 } } }))
    expect(susunRapor(cepatTapiRapi).tempoBuruk).toBeNull()
    const cepatCeroboh = banyak(10, () => ({ tempo: { terburu: { langkah: 10, salah: 3 }, biasa: { langkah: 20, salah: 2 } } }))
    expect(susunRapor(cepatCeroboh).tempoBuruk).toMatchObject({ tempo: 'terburu', rasio: 30 })
    // Mikir lama terjadi karena posisinya sulit, jadi tidak pernah disalahkan.
    const lama = banyak(10, () => ({ tempo: { lama: { langkah: 10, salah: 5 }, biasa: { langkah: 20, salah: 2 } } }))
    expect(susunRapor(lama).tempoBuruk).toBeNull()
  })
  it('tren butuh cukup partai dan perubahan yang nyata', () => {
    const naik = (n: number) => banyak(n, (i) => ({ akurasi: (i < n / 2 ? 65 : 80) + (i % 3) }))
    expect(susunRapor(naik(BATAS_DATA.partaiTren - 1)).arahTren).toBeNull()
    expect(susunRapor(naik(20)).arahTren!.putusan).toBe('naik')
    expect(susunRapor(banyak(20, (i) => ({ akurasi: i % 2 ? 60 : 85 }))).arahTren!.putusan).toBeNull()
  })
  it('tren diurutkan dari tanggal main, bukan tanggal simpan', () => {
    expect(susunRapor([data({ id: 'baru', waktu: 9 }), data({ id: 'lama', waktu: 1 })]).tren.map((t) => t.id)).toEqual(['lama', 'baru'])
  })
  it('pembukaan dipisah per warna, dengan kesan dari posisi setelah pembukaan', () => {
    const p = (n: number, lain: Partial<DataPartai>) => banyak(n, () => lain)
    const r = susunRapor([
      ...p(4, { pembukaan: 'A', setelahPembukaan: 35 }),
      ...p(3, { pembukaan: 'A', aku: 'b', setelahPembukaan: 60, hasil: 'kalah' }),
      ...p(2, { pembukaan: 'B', setelahPembukaan: 20 }),
      ...p(1, { pembukaan: 'C' }),
    ])
    expect(r.pembukaan.map((x) => [x.nama, x.warna, x.partai, x.kesan])).toEqual([
      ['A', 'w', 4, 'tertinggal'],
      ['A', 'b', 3, 'belakangan'],
      ['B', 'w', 2, null],
    ])
  })
  it('data kosong tidak membuatnya rusak', () => {
    expect(susunRapor([])).toMatchObject({ partai: 0, akurasi: null, terlemah: null, tempoBuruk: null, arahTren: null })
  })
})
