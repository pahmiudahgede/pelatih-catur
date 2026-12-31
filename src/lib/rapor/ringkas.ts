import type { Buku } from '../analisa/buku'
import { susunLaporan } from '../analisa/laporan'
import { ringkasWaktu, tempoLangkah, type SebabWaktu } from '../analisa/waktu'
import { NILAI } from '../catur/papan'
import { idPosisi } from '../latihan/soal'
import { jelaskan } from '../penjelasan'
import type { AnalisaMentah, Label, Partai, Warna } from '../tipe'
import { jenisDari, type Jenis } from './jenis'

export const FASE = ['pembukaan', 'tengah', 'akhir'] as const
export type Fase = (typeof FASE)[number]
export type Tempo = SebabWaktu | 'biasa'

/** Langkah pembukaan dihitung sampai nomor ini. */
export const BATAS_PEMBUKAAN = 10
/** Permainan akhir: menteri, benteng, gajah, dan kuda yang tersisa di papan paling banyak segini. */
export const BATAS_AKHIR = 6

export function faseDari(fen: string): Fase {
  const [papan, , , , , nomor] = fen.split(' ')
  const buah = [...papan!].filter((c) => NILAI[c.toLowerCase() as keyof typeof NILAI] >= 3).length
  if (buah <= BATAS_AKHIR) return 'akhir'
  return Number(nomor) <= BATAS_PEMBUKAAN ? 'pembukaan' : 'tengah'
}

export interface Kesalahan {
  partaiId: string
  ply: number
  san: string
  label: Label
  hilang: number
  fase: Fase
  jenis: Jenis | null
  /** Kunci soal yang sama di Latihan. */
  soal: string
}

export interface HitunganFase {
  langkah: number
  hilang: number
  /** Jumlah kuadrat Win% yang hilang, untuk menghitung sebarannya. */
  kuadrat: number
}

/** Isi rapor dari satu partai. Kecuali `faseLawan`, hanya langkahmu yang dihitung. */
export interface DataPartai {
  id: string
  aku: Warna
  lawan: string
  tanggal?: string
  /** Untuk mengurutkan, dalam milidetik. */
  waktu: number
  hasil: 'menang' | 'remis' | 'kalah' | null
  akurasi: number | null
  pembukaan?: string
  /** Peluang menangmu saat pembukaan selesai. null kalau partainya lebih pendek. */
  setelahPembukaan: number | null
  fase: Record<Fase, HitunganFase>
  /** Lawan di partai yang sama, sebagai pembanding yang adil: posisinya sama, levelnya mirip. */
  faseLawan: Record<Fase, HitunganFase>
  /** Kosong kalau partainya tidak punya catatan jam. */
  tempo: Partial<Record<Tempo, { langkah: number; salah: number }>>
  kesalahan: Kesalahan[]
}

const SALAH: readonly Label[] = ['kesalahan', 'blunder']

function hasilUntuk(hasil: string, aku: Warna): DataPartai['hasil'] {
  if (hasil === '1/2-1/2') return 'remis'
  if (hasil !== '1-0' && hasil !== '0-1') return null
  return (hasil === '1-0') === (aku === 'w') ? 'menang' : 'kalah'
}

/** Jam main dari header PGN. Beberapa partai di hari yang sama tetap urut. */
export function waktuMain(partai: Partai, cadangan: number): number {
  const jam = /\[(?:UTCTime|StartTime) "(\d{2}):(\d{2}):(\d{2})"\]/.exec(partai.pgn)
  const [y, m, d] = (partai.tanggal ?? '').split('.').map(Number)
  if (!y || !m || !d) return cadangan
  return Date.UTC(y, m - 1, d, Number(jam?.[1] ?? 12), Number(jam?.[2] ?? 0), Number(jam?.[3] ?? 0))
}

export function ringkasPartai(
  partai: Partai,
  analisa: AnalisaMentah,
  aku: Warna,
  buku: Buku,
  disimpan = 0,
): DataPartai {
  const laporan = susunLaporan(partai, analisa.posisi, buku)
  const biasa = ringkasWaktu(partai, laporan, aku)?.biasa
  const kosong = (): Record<Fase, HitunganFase> => ({
    pembukaan: { langkah: 0, hilang: 0, kuadrat: 0 },
    tengah: { langkah: 0, hilang: 0, kuadrat: 0 },
    akhir: { langkah: 0, hilang: 0, kuadrat: 0 },
  })
  const data: DataPartai = {
    id: partai.id,
    aku,
    lawan: aku === 'w' ? partai.hitam : partai.putih,
    tanggal: partai.tanggal,
    waktu: waktuMain(partai, disimpan),
    hasil: hasilUntuk(partai.hasil, aku),
    akurasi: laporan.akurasi[aku],
    // "Sicilian Defense: Najdorf Variation" cukup jadi "Sicilian Defense", supaya partainya terkumpul.
    pembukaan: laporan.pembukaan?.nama?.split(':')[0],
    setelahPembukaan: null,
    fase: kosong(),
    faseLawan: kosong(),
    tempo: {},
    kesalahan: [],
  }
  const plyKeluar = BATAS_PEMBUKAAN * 2
  const keluar = laporan.menangPutih[plyKeluar]
  if (keluar !== undefined) data.setelahPembukaan = aku === 'w' ? keluar : 100 - keluar

  for (const h of laporan.hasil) {
    const l = h.langkah
    const fase = faseDari(l.fenSebelum)
    const f = (l.warna === aku ? data.fase : data.faseLawan)[fase]
    f.langkah++
    f.hilang += h.hilang
    f.kuadrat += h.hilang ** 2
    if (l.warna !== aku) continue
    const salah = SALAH.includes(h.label)
    if (biasa !== undefined && h.label !== 'buku' && l.pikir !== undefined) {
      const t = (data.tempo[tempoLangkah(l, partai.waktuAwal!, biasa) ?? 'biasa'] ??= { langkah: 0, salah: 0 })
      t.langkah++
      if (salah) t.salah++
    }
    if (salah) {
      data.kesalahan.push({
        partaiId: partai.id,
        ply: l.ply,
        san: l.san,
        label: h.label,
        hilang: h.hilang,
        fase,
        jenis: jenisDari(jelaskan(l, analisa.posisi[l.ply - 1]!, analisa.posisi[l.ply]!, aku)),
        soal: idPosisi(l.fenSebelum),
      })
    }
  }
  return data
}
