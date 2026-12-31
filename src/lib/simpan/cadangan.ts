import { bacaPgn } from '../catur/pgn'
import { VERSI_ANALISA } from '../engine/analisaPartai'
import type { AnalisaMentah, EvalPosisi, Skor, Tingkat, VarianEngine } from '../tipe'
import type { CatatanLatihan, PartaiTersimpan } from './db'

export interface IsiData {
  partai: PartaiTersimpan[]
  analisa: AnalisaMentah[]
  latihan: CatatanLatihan[]
}
export interface Cadangan extends IsiData {
  aplikasi: 'pelatih-catur'
  /** Naikkan kalau bentuk filenya berubah, dan tetap dukung bentuk lama saat memuat. */
  format: 1
  dibuat: number
  username: string
}
export interface HasilBaca extends IsiData {
  username: string
  /** Data yang dilewati karena rusak atau tidak dikenal. */
  dilewati: number
}

export class GalatCadangan extends Error {}

export function susunCadangan(isi: IsiData, username: string, dibuat = Date.now()): Cadangan {
  return { aplikasi: 'pelatih-catur', format: 1, dibuat, username, ...isi }
}

export function namaBerkas(dibuat = new Date()): string {
  const dua = (n: number) => String(n).padStart(2, '0')
  return `pelatih-catur-${dibuat.getFullYear()}-${dua(dibuat.getMonth() + 1)}-${dua(dibuat.getDate())}.json`
}

// ---------- Membaca file: semua isinya diperiksa, karena file bisa rusak atau diubah ----------

type Objek = Record<string, unknown>
const objek = (x: unknown): x is Objek => typeof x === 'object' && x !== null && !Array.isArray(x)
const teks = (x: unknown): x is string => typeof x === 'string'
const angka = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x)
const daftar = (x: unknown): unknown[] => (Array.isArray(x) ? x : [])

function bacaSkor(x: unknown): Skor | null {
  if (!objek(x)) return null
  if ((x.jenis === 'cp' || x.jenis === 'mat') && angka(x.nilai)) return { jenis: x.jenis, nilai: x.nilai }
  if (x.jenis === 'akhir' && (x.pemenang === null || x.pemenang === 'w' || x.pemenang === 'b')) {
    return { jenis: 'akhir', pemenang: x.pemenang }
  }
  return null
}

function bacaPosisi(x: unknown): EvalPosisi | null {
  if (!objek(x)) return null
  const variasi = daftar(x.variasi).map((v) => {
    const skor = objek(v) ? bacaSkor(v.skor) : null
    if (!objek(v) || !skor || !angka(v.kedalaman)) return null
    return { skor, pv: daftar(v.pv).filter(teks), kedalaman: v.kedalaman }
  })
  return variasi.length && variasi.every((v) => v !== null) ? { variasi } : null
}

/** Partai dibaca ulang dari PGN-nya. Kalau idnya tidak cocok, datanya tidak bisa dipercaya. */
function bacaPartaiTersimpan(x: unknown): { partai: PartaiTersimpan; jumlahPosisi: number } | null {
  if (!objek(x) || !teks(x.pgn) || !angka(x.disimpan) || (x.aku !== 'w' && x.aku !== 'b')) return null
  try {
    const p = bacaPgn(x.pgn)
    if (p.id !== x.id) return null
    return {
      jumlahPosisi: p.langkah.length + 1,
      partai: {
        id: p.id,
        pgn: p.pgn,
        putih: p.putih,
        hitam: p.hitam,
        hasil: p.hasil,
        ...(p.tanggal ? { tanggal: p.tanggal } : {}),
        aku: x.aku,
        disimpan: x.disimpan,
        ...(angka(x.akurasiku) ? { akurasiku: x.akurasiku } : {}),
      },
    }
  } catch {
    return null
  }
}

const VARIAN: readonly VarianEngine[] = ['full', 'lite', 'lite-single']
const TINGKAT: readonly Tingkat[] = ['cepat', 'normal', 'dalam']

function bacaAnalisa(x: unknown, jumlahPosisi: Map<string, number>): AnalisaMentah | null {
  if (!objek(x) || x.versi !== VERSI_ANALISA || !teks(x.partaiId) || !angka(x.dibuat)) return null
  const varian = VARIAN.find((v) => v === x.varian)
  const tingkat = TINGKAT.find((t) => t === x.tingkat)
  const posisi = daftar(x.posisi).map(bacaPosisi)
  if (!varian || !tingkat || posisi.length !== jumlahPosisi.get(x.partaiId)) return null
  if (!posisi.every((p) => p !== null)) return null
  return { versi: VERSI_ANALISA, partaiId: x.partaiId, varian, tingkat, dibuat: x.dibuat, posisi }
}

function bacaCatatan(x: unknown): CatatanLatihan | null {
  if (!objek(x) || !teks(x.id) || x.id.split(' ').length !== 4) return null
  const riwayat = daftar(x.riwayat).flatMap((r) =>
    objek(r) && angka(r.waktu) && typeof r.berhasil === 'boolean'
      ? [{ waktu: r.waktu, berhasil: r.berhasil }]
      : [],
  )
  return riwayat.length ? { id: x.id, riwayat } : null
}

export function bacaCadangan(isiFile: string): HasilBaca {
  let x: unknown
  try {
    x = JSON.parse(isiFile)
  } catch {
    throw new GalatCadangan('File ini tidak bisa dibaca. Pastikan kamu memilih file cadangan .json yang utuh.')
  }
  if (!objek(x) || x.aplikasi !== 'pelatih-catur') {
    throw new GalatCadangan('Ini bukan file cadangan Pelatih Catur.')
  }
  if (x.format !== 1) {
    throw new GalatCadangan('File ini dibuat oleh versi aplikasi yang lebih baru. Perbarui aplikasimu dulu.')
  }
  let dilewati = 0
  const saring = <T>(xs: unknown[], baca: (x: unknown) => T | null): T[] =>
    xs.flatMap((y) => {
      const hasil = baca(y)
      if (hasil === null) dilewati++
      return hasil === null ? [] : [hasil]
    })
  const partai = saring(daftar(x.partai), bacaPartaiTersimpan)
  const jumlahPosisi = new Map(partai.map((p) => [p.partai.id, p.jumlahPosisi]))
  return {
    partai: partai.map((p) => p.partai),
    analisa: saring(daftar(x.analisa), (a) => bacaAnalisa(a, jumlahPosisi)),
    latihan: saring(daftar(x.latihan), bacaCatatan),
    username: teks(x.username) ? x.username.slice(0, 50) : '',
    dilewati,
  }
}

// ---------- Menggabungkan: data yang sudah ada tidak pernah dihapus ----------

export interface HasilGabung extends IsiData {
  ringkasan: { partaiBaru: number; analisaBaru: number; percobaanBaru: number }
}

/** Menghitung apa saja yang perlu ditulis. Yang tidak berubah tidak ikut dikembalikan. */
export function gabungkan(lokal: IsiData, masuk: IsiData): HasilGabung {
  const punyaAnalisa = new Map(lokal.analisa.map((a) => [a.partaiId, a]))
  const analisa = masuk.analisa.filter((a) => {
    const ada = punyaAnalisa.get(a.partaiId)
    return !ada || a.dibuat > ada.dibuat
  })

  const punyaPartai = new Map(lokal.partai.map((p) => [p.id, p]))
  let partaiBaru = 0
  const partai = masuk.partai.flatMap((p) => {
    const ada = punyaPartai.get(p.id)
    if (!ada) {
      partaiBaru++
      return [p]
    }
    // Sudah ada tapi belum pernah dianalisa di sini: ikut hasil dan sisi dari cadangan.
    return ada.akurasiku === undefined && p.akurasiku !== undefined
      ? [{ ...ada, aku: p.aku, akurasiku: p.akurasiku }]
      : []
  })

  const punyaCatatan = new Map(lokal.latihan.map((c) => [c.id, c]))
  let percobaanBaru = 0
  const latihan = masuk.latihan.flatMap((c) => {
    const lama = punyaCatatan.get(c.id)?.riwayat ?? []
    const waktu = new Set(lama.map((r) => r.waktu))
    const tambahan = c.riwayat.filter((r) => !waktu.has(r.waktu) && waktu.add(r.waktu))
    if (!tambahan.length) return []
    percobaanBaru += tambahan.length
    return [{ id: c.id, riwayat: [...lama, ...tambahan].sort((a, b) => a.waktu - b.waktu) }]
  })

  return { partai, analisa, latihan, ringkasan: { partaiBaru, analisaBaru: analisa.length, percobaanBaru } }
}
