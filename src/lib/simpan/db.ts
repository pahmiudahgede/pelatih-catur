import { openDB, type DBSchema, type IDBPDatabase } from 'idb'
import type { AnalisaMentah, Warna } from '../tipe'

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

interface Skema extends DBSchema {
  partai: { key: string; value: PartaiTersimpan; indexes: { disimpan: number } }
  analisa: { key: string; value: AnalisaMentah }
  pengaturan: { key: string; value: unknown }
}

let db: Promise<IDBPDatabase<Skema>> | null = null
const buka = () =>
  (db ??= openDB<Skema>('pelatih-catur', 1, {
    // Fitur baru (puzzle, rapor) tinggal menambah store di versi berikutnya.
    upgrade(d) {
      d.createObjectStore('partai', { keyPath: 'id' }).createIndex('disimpan', 'disimpan')
      d.createObjectStore('analisa', { keyPath: 'partaiId' })
      d.createObjectStore('pengaturan')
    },
  }))

/** Data dari store Vue berupa Proxy, dan IndexedDB tidak bisa menyalin Proxy. */
const polos = <T>(x: T): T => JSON.parse(JSON.stringify(x))

export async function simpanPartai(p: PartaiTersimpan) {
  await (await buka()).put('partai', polos(p))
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
export async function simpanPengaturan(kunci: string, nilai: unknown) {
  await (await buka()).put('pengaturan', polos(nilai), kunci)
}
export async function ambilPengaturan<T>(kunci: string) {
  return (await (await buka()).get('pengaturan', kunci)) as T | undefined
}
