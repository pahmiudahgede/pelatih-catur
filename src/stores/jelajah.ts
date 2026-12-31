import { defineStore } from 'pinia'
import { computed, ref, shallowRef } from 'vue'
import { Chess, type Move } from 'chess.js'
import { labelDariHilang } from '@/lib/analisa/label'
import { hitungHilang, type HasilLangkah } from '@/lib/analisa/laporan'
import { akurasiLangkah } from '@/lib/analisa/peluang'
import { jalan } from '@/lib/catur/papan'
import { Dibatalkan } from '@/lib/engine/mesin'
import { jelaskan, type Penjelasan } from '@/lib/penjelasan'
import type { EvalPosisi, Label, Langkah, Warna } from '@/lib/tipe'
import { useMesin } from './mesin'
import { usePengaturan } from './pengaturan'

export interface NilaiJelajah {
  label: Label
  hasil: HasilLangkah
  penjelasan: Penjelasan[]
}

/** Cabang langkah buatanmu sendiri, dimulai dari posisi mana pun di partai. */
export const useJelajah = defineStore('jelajah', () => {
  const mesin = useMesin()
  const pengaturan = usePengaturan()

  const aktif = ref(false)
  const fenAwal = ref('')
  const langkah = shallowRef<Move[]>([])
  /** Jumlah langkah cabang yang sedang ditampilkan. */
  const indeks = ref(0)
  const nilai = shallowRef(new Map<string, EvalPosisi>())
  const menilai = ref(false)
  const galat = ref('')
  let pembatal: AbortController | null = null

  const fenDi = (i: number) => (i === 0 ? fenAwal.value : langkah.value[i - 1]!.after)
  const fen = computed(() => fenDi(indeks.value))
  const terakhir = computed<Move | null>(() => langkah.value[indeks.value - 1] ?? null)
  const evalSekarang = computed(() => nilai.value.get(fen.value) ?? null)
  const selesai = computed(() => aktif.value && new Chess(fen.value).isGameOver())
  /** Langkah terbaik menurut engine untuk posisi yang tampil. */
  const saran = computed<Move | null>(() => {
    const uci = evalSekarang.value?.variasi[0]?.pv[0]
    return uci ? jalan(new Chess(fen.value), uci) : null
  })

  /** Penilaian langkah terakhir di cabang, kalau posisi sebelum dan sesudahnya sudah dinilai. */
  function nilaiTerakhir(kamu: Warna): NilaiJelajah | null {
    const m = terakhir.value
    const sebelum = m && nilai.value.get(m.before)
    const sesudah = evalSekarang.value
    if (!m || !sebelum || !sesudah) return null
    const l: Langkah = {
      ply: indeks.value,
      warna: m.color,
      san: m.san,
      uci: m.lan,
      dari: m.from,
      ke: m.to,
      buah: m.piece,
      dimakan: m.captured,
      fenSebelum: m.before,
      fenSesudah: m.after,
    }
    const { hilang, menangSebelum, menangSesudah } = hitungHilang(l, sebelum, sesudah)
    const label = labelDariHilang(hilang)
    const hasil: HasilLangkah = {
      langkah: l,
      label,
      menangSebelum,
      menangSesudah,
      hilang,
      akurasi: akurasiLangkah(hilang),
      skorSesudah: sesudah.variasi[0]!.skor,
      terbaik: null,
    }
    return { label, hasil, penjelasan: hilang > 5 ? jelaskan(l, sebelum, sesudah, kamu) : [] }
  }

  /**
   * Memulai cabang. `awalan` = langkah variasi yang sudah dijalani sebelum menyimpang,
   * `diketahui` = penilaian posisi awal dari analisa partai, supaya tidak dihitung ulang.
   */
  function mulai(fenMulai: string, awalan: Move[], uci: string, diketahui?: EvalPosisi) {
    tutup()
    const fenAkhir = awalan.at(-1)?.after ?? fenMulai
    const m = jalan(new Chess(fenAkhir), uci)
    if (!m) return
    aktif.value = true
    fenAwal.value = fenMulai
    langkah.value = [...awalan, m]
    indeks.value = langkah.value.length
    if (diketahui) nilai.value = new Map([[fenMulai, diketahui]])
    void perbarui()
  }

  /** Menambah langkah. Kalau sedang mundur, sisa cabang lama diganti. */
  function mainkan(uci: string) {
    const lanjutan = langkah.value[indeks.value]
    const m = jalan(new Chess(fen.value), uci)
    if (!m) return
    if (lanjutan?.lan !== m.lan) langkah.value = [...langkah.value.slice(0, indeks.value), m]
    ke(indeks.value + 1)
  }

  function ke(i: number) {
    indeks.value = Math.min(langkah.value.length, Math.max(0, i))
    void perbarui()
  }

  /** Menilai posisi sebelum dan sesudah langkah yang tampil. Permintaan lama dibatalkan. */
  async function perbarui() {
    pembatal?.abort()
    const kendali = new AbortController()
    pembatal = kendali
    galat.value = ''
    menilai.value = true
    // Cukup cepat untuk coba-coba, walaupun analisa partainya memakai tingkat Dalam.
    const tingkat = pengaturan.tingkat === 'cepat' ? 'cepat' : 'normal'
    try {
      // Posisi yang tampil dulu, supaya eval bar dan sarannya cepat muncul.
      for (const i of [indeks.value, indeks.value - 1]) {
        if (i < 0 || nilai.value.has(fenDi(i))) continue
        const f = fenDi(i)
        const hasil = await mesin.nilai(f, tingkat, kendali.signal)
        if (kendali.signal.aborted) return
        nilai.value = new Map(nilai.value).set(f, hasil)
      }
    } catch (e) {
      if (e instanceof Dibatalkan || kendali.signal.aborted) return
      console.error(e)
      galat.value = 'Engine gagal menilai posisi ini.'
    } finally {
      if (pembatal === kendali) menilai.value = false
    }
  }

  function tutup() {
    pembatal?.abort()
    pembatal = null
    aktif.value = menilai.value = false
    langkah.value = []
    indeks.value = 0
    nilai.value = new Map()
    galat.value = ''
  }

  return {
    aktif, langkah, indeks, fen, terakhir, evalSekarang, selesai, saran, menilai, galat,
    nilaiTerakhir, mulai, mainkan, ke, perbarui, tutup,
  }
})
