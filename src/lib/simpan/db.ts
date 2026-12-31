import { openDB, type DBSchema, type IDBPDatabase } from 'idb'
import type { AnalisaMentah, Partai, Warna } from '../tipe'
import type { IsiData } from './cadangan'

export interface PartaiTersimpan {
  id: string
  pgn: string
  putih: string
  hitam: string
  hasil: string
  tanggal?: string
  /** Sisi yang kamu mainkan. */
  aku: Warna
  disimpan: number
  /** Diisi setelah dianalisa, supaya daftar di beranda tidak perlu membuka datanya. */
  akurasiku?: number
}

/** Riwayat satu soal latihan. Kuncinya posisi, jadi kesalahan yang sama di partai lain tetap satu soal. */
export interface CatatanLatihan {
  id: string
  /** Urut dari yang paling lama. Cukup untuk menghitung jadwal ulangan nanti. */
  riwayat: { waktu: number; berhasil: boolean }[]
}

interface Skema extends DBSchema {
  partai: { key: string; value: PartaiTersimpan; indexes: { disimpan: number } }
  analisa: { key: string; value: AnalisaMentah }
  pengaturan: { key: string; value: unknown }
  latihan: { key: string; value: CatatanLatihan }
}

let db: Promise<IDBPDatabase<Skema>> | null = null
let terhalang = false
/** Bisa sudah terjadi sebelum halamannya tampil, jadi perlu bisa ditanyakan juga. */
export const databaseTerhalang = () => terhalang

const buka = () =>
  (db ??= openDB<Skema>('pelatih-catur', 2, {
    // Tiap versi hanya menambah store, jadi data lama tidak pernah disentuh.
    upgrade(d, versiLama) {
      if (versiLama < 1) {
        d.createObjectStore('partai', { keyPath: 'id' }).createIndex('disimpan', 'disimpan')
        d.createObjectStore('analisa', { keyPath: 'partaiId' })
        d.createObjectStore('pengaturan')
      }
      if (versiLama < 2) d.createObjectStore('latihan', { keyPath: 'id' })
    },
    // Tab lain masih memakai versi lama, jadi pembaruan database menunggu tab itu ditutup.
    blocked() {
      terhalang = true
      window.dispatchEvent(new Event('database-terhalang'))
    },
    blocking: (_lama, _baru, e) => {
      ;(e.target as IDBDatabase).close()
      db = null
    },
  }))

/** Data dari store Vue berupa Proxy, dan IndexedDB tidak bisa menyalin Proxy. */
const polos = <T>(x: T): T => JSON.parse(JSON.stringify(x))

export async function simpanPartai(p: PartaiTersimpan) {
  await (await buka()).put('partai', polos(p))
}
/** Menyimpan partai baru, atau memperbarui yang sudah ada tanpa menghapus catatannya. */
export async function simpanPartaiBaru(p: Partai, aku: Warna, waktu = Date.now()) {
  const lama = await ambilPartai(p.id)
  await simpanPartai({
    ...lama,
    id: p.id,
    pgn: p.pgn,
    putih: p.putih,
    hitam: p.hitam,
    hasil: p.hasil,
    tanggal: p.tanggal,
    aku,
    disimpan: waktu,
  })
}
export async function ambilPartai(id: string) {
  return (await buka()).get('partai', id)
}
export async function daftarPartai() {
  return (await (await buka()).getAllFromIndex('partai', 'disimpan')).reverse()
}
export async function hapusPartai(id: string) {
  const tx = (await buka()).transaction(['partai', 'analisa'], 'readwrite')
  await Promise.all([tx.objectStore('partai').delete(id), tx.objectStore('analisa').delete(id), tx.done])
}
export async function simpanAnalisa(a: AnalisaMentah) {
  await (await buka()).put('analisa', polos(a))
}
export async function ambilAnalisa(id: string) {
  return (await buka()).get('analisa', id)
}
export async function semuaAnalisa() {
  return (await buka()).getAll('analisa')
}
export async function semuaCatatanLatihan() {
  return (await buka()).getAll('latihan')
}
export async function catatLatihan(id: string, berhasil: boolean): Promise<CatatanLatihan> {
  const tx = (await buka()).transaction('latihan', 'readwrite')
  const lama = await tx.store.get(id)
  const baru = { id, riwayat: [...(lama?.riwayat ?? []), { waktu: Date.now(), berhasil }] }
  await Promise.all([tx.store.put(baru), tx.done])
  return baru
}
/** Seluruh data milikmu, untuk cadangan. Dibaca dalam satu transaksi supaya isinya konsisten. */
export async function semuaData(): Promise<IsiData> {
  const tx = (await buka()).transaction(['partai', 'analisa', 'latihan'])
  const [partai, analisa, latihan] = await Promise.all([
    tx.objectStore('partai').getAll(),
    tx.objectStore('analisa').getAll(),
    tx.objectStore('latihan').getAll(),
  ])
  return { partai, analisa, latihan }
}
/** Menulis semuanya sekaligus: berhasil semua, atau tidak ada yang berubah. */
export async function tulisData({ partai, analisa, latihan }: IsiData) {
  const tx = (await buka()).transaction(['partai', 'analisa', 'latihan'], 'readwrite')
  await Promise.all([
    ...partai.map((x) => tx.objectStore('partai').put(x)),
    ...analisa.map((x) => tx.objectStore('analisa').put(x)),
    ...latihan.map((x) => tx.objectStore('latihan').put(x)),
    tx.done,
  ])
}
export async function simpanPengaturan(kunci: string, nilai: unknown) {
  await (await buka()).put('pengaturan', polos(nilai), kunci)
}
export async function ambilPengaturan<T>(kunci: string) {
  return (await (await buka()).get('pengaturan', kunci)) as T | undefined
}
