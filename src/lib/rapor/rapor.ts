import type { Warna } from '../tipe'
import { SEMUA_JENIS, type Jenis } from './jenis'
import { FASE, type DataPartai, type Fase, type HitunganFase, type Kesalahan, type Tempo } from './ringkas'

/**
 * Batas supaya rapor tidak menyimpulkan dari data yang terlalu sedikit.
 * Angkanya selalu boleh ditampilkan, tapi kesimpulannya butuh lolos batas ini, dan bedanya harus
 * lebih besar dari yang wajar terjadi karena kebetulan (lihat `nyata`).
 */
export const BATAS_DATA = {
  /** Di bawah ini rapor belum ditampilkan. */
  partaiMinimal: 5,
  /** Di bawah ini rapor diberi catatan "gambaran awal". */
  partaiCukup: 20,
  /** Jenis kesalahan baru disebut kelemahan kalau muncul di paling sedikit segini partai. */
  jenisMinimal: 3,
  langkahFase: 40,
  langkahTempo: 30,
  salahTempo: 5,
  partaiTren: 10,
  partaiPembukaan: 3,
} as const

export interface BarisJenis {
  jenis: Jenis
  jumlah: number
  /** Di berapa partai jenis ini terjadi. */
  partai: number
  /** Total peluang menang yang hilang, dalam Win%. */
  hilang: number
  /** Yang paling merugikan di depan. */
  contoh: Kesalahan[]
  /** Jumlah posisi berbeda, sama dengan jumlah soal di Latihan. */
  soal: number
}
export interface BarisFase {
  fase: Fase
  langkah: number
  /** Rata-rata Win% yang hilang per langkah. */
  rata: number
  rataLawan: number
  /** Dibanding lawan-lawanmu di fase yang sama. null = tidak beda nyata, atau datanya kurang. */
  putusan: 'lemah' | 'kuat' | null
}
export interface BarisTempo {
  tempo: Tempo
  langkah: number
  salah: number
  /** Kesalahan per 100 langkah. */
  rasio: number
}
export interface BarisPembukaan {
  nama: string
  warna: Warna
  partai: number
  menang: number
  remis: number
  kalah: number
  akurasi: number | null
  setelahPembukaan: number | null
  /**
   * tertinggal: sudah kalah posisi begitu pembukaan selesai. belakangan: keluar pembukaan dengan baik,
   * tapi lebih sering kalah. andalan: posisinya baik dan lebih sering menang.
   */
  kesan: 'tertinggal' | 'belakangan' | 'andalan' | null
}
export interface Rapor {
  partai: number
  skor: { menang: number; remis: number; kalah: number }
  akurasi: number | null
  kesalahan: number
  tanpaJenis: number
  jenis: BarisJenis[]
  /** null kalau belum ada yang cukup menonjol. */
  terlemah: BarisJenis | null
  fase: BarisFase[]
  tempo: BarisTempo[]
  /** Tempo yang kesalahannya jelas lebih sering daripada saat bermain biasa. */
  tempoBuruk: BarisTempo | null
  pembukaan: BarisPembukaan[]
  tren: { id: string; tanggal?: string; lawan: string; akurasi: number }[]
  /** Akurasi paruh akhir dibanding paruh awal. null kalau partainya belum cukup. */
  arahTren: { awal: number; akhir: number; putusan: 'naik' | 'turun' | null } | null
}

const rata = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null)
/** Ragam rata-rata: seberapa jauh rata-rata ini bisa meleset karena kebetulan. */
const ragam = (n: number, jumlah: number, kuadrat: number) =>
  n > 1 ? Math.max(0, kuadrat / n - (jumlah / n) ** 2) / (n - 1) : Infinity
/** Beda dua rata-rata dianggap nyata kalau lebih dari 1,64 kali simpangan bakunya (peluang kebetulan sekitar 1 dari 20). */
const nyata = (beda: number, ragamA: number, ragamB: number) => beda > 1.64 * Math.sqrt(ragamA + ragamB)
const ada = <T>(x: T | null | undefined): x is T => x !== null && x !== undefined

export function susunRapor(data: DataPartai[]): Rapor {
  const B = BATAS_DATA
  const urut = [...data].sort((a, b) => a.waktu - b.waktu)
  const semua = urut.flatMap((d) => d.kesalahan)

  const jenis = SEMUA_JENIS.map((j): BarisJenis => {
    const punya = semua.filter((k) => k.jenis === j)
    return {
      jenis: j,
      jumlah: punya.length,
      partai: new Set(punya.map((k) => k.partaiId)).size,
      hilang: punya.reduce((n, k) => n + k.hilang, 0),
      contoh: [...punya].sort((a, b) => b.hilang - a.hilang).slice(0, 3),
      soal: new Set(punya.map((k) => k.soal)).size,
    }
  })
    .filter((j) => j.jumlah)
    .sort((a, b) => b.hilang - a.hilang)

  const fase = FASE.map((f): BarisFase => {
    const jumlahkan = (ambil: (d: DataPartai) => HitunganFase) => {
      const t = { langkah: 0, hilang: 0, kuadrat: 0 }
      for (const d of data) {
        const h = ambil(d)
        t.langkah += h.langkah
        t.hilang += h.hilang
        t.kuadrat += h.kuadrat
      }
      return { ...t, rata: t.langkah ? t.hilang / t.langkah : 0, ragam: ragam(t.langkah, t.hilang, t.kuadrat) }
    }
    const aku = jumlahkan((d) => d.fase[f])
    const lawan = jumlahkan((d) => d.faseLawan[f])
    const cukup = Math.min(aku.langkah, lawan.langkah) >= B.langkahFase
    const beda = aku.rata - lawan.rata
    return {
      fase: f,
      langkah: aku.langkah,
      rata: aku.rata,
      rataLawan: lawan.rata,
      putusan: cukup && nyata(Math.abs(beda), aku.ragam, lawan.ragam) ? (beda > 0 ? 'lemah' : 'kuat') : null,
    }
  })

  const tempo = (['terburu', 'biasa', 'lama', 'kepepet'] as const)
    .map((t): BarisTempo => {
      const langkah = data.reduce((n, d) => n + (d.tempo[t]?.langkah ?? 0), 0)
      const salah = data.reduce((n, d) => n + (d.tempo[t]?.salah ?? 0), 0)
      return { tempo: t, langkah, salah, rasio: langkah ? (salah / langkah) * 100 : 0 }
    })
    .filter((t) => t.langkah)
  const biasa = tempo.find((t) => t.tempo === 'biasa')
  // Salah atau tidak itu 0 atau 1, jadi jumlah kuadratnya sama dengan jumlahnya.
  const ragamSalah = (t: BarisTempo) => ragam(t.langkah, t.salah, t.salah)
  const tempoBuruk =
    tempo
      .filter(
        (t) =>
          // Posisi sulit memang wajar dipikirkan lama, jadi 'lama' bukan sebab kesalahan.
          (t.tempo === 'terburu' || t.tempo === 'kepepet') &&
          t.langkah >= B.langkahTempo &&
          t.salah >= B.salahTempo &&
          biasa &&
          biasa.langkah >= B.langkahTempo &&
          nyata((t.rasio - biasa.rasio) / 100, ragamSalah(t), ragamSalah(biasa)),
      )
      .sort((a, b) => b.salah - a.salah)[0] ?? null

  const tren = urut
    .filter((d) => d.akurasi !== null)
    .map((d) => ({ id: d.id, tanggal: d.tanggal, lawan: d.lawan, akurasi: d.akurasi! }))
  const paruh = Math.floor(tren.length / 2)
  const arahTren = tren.length >= B.partaiTren ? bandingkan(tren.slice(0, paruh), tren.slice(paruh)) : null

  const hitung = (xs: DataPartai[], h: DataPartai['hasil']) => xs.filter((d) => d.hasil === h).length
  const teratas = jenis[0]
  return {
    partai: data.length,
    skor: { menang: hitung(data, 'menang'), remis: hitung(data, 'remis'), kalah: hitung(data, 'kalah') },
    akurasi: rata(tren.map((t) => t.akurasi)),
    kesalahan: semua.length,
    tanpaJenis: semua.filter((k) => !k.jenis).length,
    jenis,
    terlemah: teratas && teratas.partai >= B.jenisMinimal ? teratas : null,
    fase,
    tempo,
    tempoBuruk,
    pembukaan: susunPembukaan(data, hitung),
    tren,
    arahTren,
  }
}

function bandingkan(a: { akurasi: number }[], b: { akurasi: number }[]): Rapor['arahTren'] {
  const [x, y] = [a, b].map((xs) => {
    const nilai = xs.map((t) => t.akurasi)
    const kuadrat = nilai.reduce((n, v) => n + v * v, 0)
    return { rata: rata(nilai)!, ragam: ragam(nilai.length, nilai.reduce((n, v) => n + v, 0), kuadrat) }
  }) as [{ rata: number; ragam: number }, { rata: number; ragam: number }]
  const beda = y.rata - x.rata
  const putusan = nyata(Math.abs(beda), x.ragam, y.ragam) ? (beda > 0 ? 'naik' : 'turun') : null
  return { awal: x.rata, akhir: y.rata, putusan }
}

function kesanPembukaan(p: Omit<BarisPembukaan, 'kesan'>): BarisPembukaan['kesan'] {
  if (p.partai < BATAS_DATA.partaiPembukaan || p.setelahPembukaan === null) return null
  if (p.setelahPembukaan <= 42) return 'tertinggal'
  if (p.setelahPembukaan < 50) return null
  return p.kalah > p.menang ? 'belakangan' : p.menang > p.kalah ? 'andalan' : null
}

function susunPembukaan(
  data: DataPartai[],
  hitung: (xs: DataPartai[], h: DataPartai['hasil']) => number,
): BarisPembukaan[] {
  const kelompok = new Map<string, DataPartai[]>()
  for (const d of data) {
    if (!d.pembukaan) continue
    const kunci = `${d.aku}|${d.pembukaan}`
    kelompok.set(kunci, [...(kelompok.get(kunci) ?? []), d])
  }
  return [...kelompok.values()]
    .filter((xs) => xs.length >= 2)
    .map((xs) => ({
      nama: xs[0]!.pembukaan!,
      warna: xs[0]!.aku,
      partai: xs.length,
      menang: hitung(xs, 'menang'),
      remis: hitung(xs, 'remis'),
      kalah: hitung(xs, 'kalah'),
      akurasi: rata(xs.map((d) => d.akurasi).filter(ada)),
      setelahPembukaan: rata(xs.map((d) => d.setelahPembukaan).filter(ada)),
    }))
    .map((p) => ({ ...p, kesan: kesanPembukaan(p) }))
    .sort((a, b) => b.partai - a.partai || a.nama.localeCompare(b.nama))
}
