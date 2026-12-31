import { describe, expect, it } from 'vitest'
import type { HasilLangkah } from '../src/lib/analisa/laporan'
import { isiKalimat, ucapkan } from '../src/lib/asisten/bicara'
import { KALIMAT } from '../src/lib/asisten/kalimat'
import { komentarCoba, komentarLangkah } from '../src/lib/asisten/komentar'
import type { HasilCoba } from '../src/lib/latihan/nilai'
import type { Penjelasan } from '../src/lib/penjelasan'
import type { Label, Langkah } from '../src/lib/tipe'
import { cp, langkahDari } from './bantu'

const AWAL = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'
const k = { benih: 'partai', aku: 'w' as const }
const hasil = (label: Label, langkah: Langkah, lain: Partial<HasilLangkah> = {}): HasilLangkah => ({
  langkah, label, menangSebelum: 50, menangSesudah: 50, hilang: 0, akurasi: 100, skorSesudah: cp(0), terbaik: null, ...lain,
})
const bilang = (h: HasilLangkah, sebelumnya?: Langkah, p: Penjelasan[] = [], w: 'terburu' | null = null) =>
  komentarLangkah(h, sebelumnya, p, w, k).kalimat.join(' ')
/** Cocok dengan salah satu variasi kalimat untuk kejadian itu. */
const salahSatu = (teks: string, kejadian: keyof typeof KALIMAT, isi = {}) =>
  KALIMAT[kejadian].some((x) => teks.includes(isiKalimat(x, isi)))

describe('memilih kalimat', () => {
  it('huruf besar mengikuti penulisan di kalimat', () => {
    expect(isiKalimat('{Buah} di {petak}, jaga {buah}', { buah: 'kudamu', petak: 'e5' })).toBe('Kudamu di e5, jaga kudamu')
  })
  it('notasi langkah tidak ikut dibesarkan', () => {
    expect(isiKalimat('{Langkah} oke', { langkah: 'exd5' })).toBe('exd5 oke')
  })
  it('langkah yang sama selalu dapat kalimat yang sama, langkah berikutnya berbeda', () => {
    expect(ucapkan('terbaik-aku', {}, 'x', 11)).toBe(ucapkan('terbaik-aku', {}, 'x', 11))
    expect(ucapkan('terbaik-aku', {}, 'x', 11)).not.toBe(ucapkan('terbaik-aku', {}, 'x', 13))
  })
  it('tidak ada kejadian yang kosong atau kalimat kembar', () => {
    for (const [nama, daftar] of Object.entries(KALIMAT)) {
      expect(daftar.length, nama).toBeGreaterThan(0)
      expect(new Set(daftar).size, nama).toBe(daftar.length)
    }
  })
})

describe('komentar langkah', () => {
  it('pembukaan, lengkap dengan namanya', () => {
    const t = bilang(hasil('buku', langkahDari(AWAL, 'e4'), { namaBuku: 'Italian Game' }))
    expect(salahSatu(t, 'buku-aku')).toBe(true)
    expect(t).toContain('Italian Game')
  })
  it('rokade, pengembangan, dan makan balik dikenali dari papan', () => {
    const rokade = langkahDari('r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4', 'O-O')
    expect(salahSatu(bilang(hasil('terbaik', rokade)), 'rokade-aku')).toBe(true)
    expect(salahSatu(bilang(hasil('baik', langkahDari(AWAL, 'Nf3'))), 'kembangkan-aku', { buah: 'kudamu' })).toBe(true)
    const makan = langkahDari('rnbqkbnr/ppp1pppp/8/3p4/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2', 'exd5')
    const balik = langkahDari(makan.fenSesudah, 'Qxd5')
    expect(salahSatu(bilang(hasil('terbaik', balik), makan), 'makan-balik')).toBe(true)
  })
  it('langkah lawan memakai sudut pandang lawan', () => {
    const l = langkahDari(langkahDari(AWAL, 'e4').fenSesudah, 'Nf6')
    const t = bilang(hasil('terbaik', l))
    expect(salahSatu(t, 'terbaik-lawan')).toBe(true)
    expect(t).not.toContain('kudamu')
  })
  it('langkah rumit lawan jadi peringatan, tanpa menyebut jawabannya', () => {
    const l = langkahDari(langkahDari(AWAL, 'e4').fenSesudah, 'Nf6')
    const { kalimat, suasana } = komentarLangkah(hasil('rumit', l), undefined, [], null, k)
    expect(salahSatu(kalimat.join(' '), 'rumit-lawan')).toBe(true)
    expect(suasana).toBe('mikir')
    expect(salahSatu(bilang(hasil('rumit', langkahDari(AWAL, 'e4'))), 'rumit-aku')).toBe(true)
  })
  it('skakmat mengalahkan komentar lain', () => {
    const l = langkahDari('r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4', 'Qxf7#')
    expect(salahSatu(bilang(hasil('bagus', l)), 'skakmat-aku')).toBe(true)
  })
  it('blunder tanpa pola: jujur untukmu, diam untuk lawan', () => {
    const aku = langkahDari(AWAL, 'f3')
    expect(salahSatu(bilang(hasil('blunder', aku)), 'tanpa-pola')).toBe(true)
    const lawan = langkahDari(aku.fenSesudah, 'a6')
    expect(salahSatu(bilang(hasil('blunder', lawan)), 'tanpa-pola')).toBe(false)
  })
  it('catatan waktu ikut disebut', () => {
    const l = { ...langkahDari(AWAL, 'f3'), pikir: 2, sisa: 300 }
    expect(bilang(hasil('blunder', l), undefined, [], 'terburu')).toContain('5:00')
  })
})

it('hasil coba tidak membocorkan peluang yang terlewat', () => {
  const langkah = langkahDari(AWAL, 'f3')
  const p = (kunci: string, rincian?: string): Penjelasan => ({
    id: kunci, kunci, judul: '', teks: '', bobot: 3, rincian,
    isi: { si: 'lawan', langkah: 'Qh4+', buah: 'kudamu', petak: 'e5', penyerang: 'kudamu' },
  })
  const h = { langkah, label: 'blunder', hilang: 30, putusan: 'kurang', lebihBaik: false,
    penjelasan: [p('buah-bebas'), p('garpu-terlewat', 'Nc7+ menyerang raja.')] } satisfies HasilCoba
  const { kalimat, suasana } = komentarCoba(h, 'e2e4', 'x')
  expect(kalimat).toHaveLength(2)
  expect(kalimat.join(' ')).not.toMatch(/garpu|Nc7/i)
  expect(suasana).toBe('mikir')
})
