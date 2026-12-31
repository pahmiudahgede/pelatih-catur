import { defineStore } from 'pinia'
import { computed, ref, shallowRef } from 'vue'
import type { Move } from 'chess.js'
import { pvKeLangkah } from '@/lib/catur/papan'
import { bacaPgn } from '@/lib/catur/pgn'
import { VERSI_ANALISA } from '@/lib/engine/analisaPartai'
import { Dibatalkan } from '@/lib/engine/mesin'
import { langkahPengganti, nilaiPercobaan, type HasilCoba } from '@/lib/latihan/nilai'
import { gabungSoal, soalDariPartai, statusSoal, susunAntrean, type Soal } from '@/lib/latihan/soal'
import { jelaskan } from '@/lib/penjelasan'
import { jenisDari, type Jenis } from '@/lib/rapor/jenis'
import { catatLatihan, daftarPartai, semuaAnalisa, semuaCatatanLatihan, type CatatanLatihan } from '@/lib/simpan/db'
import type { Langkah } from '@/lib/tipe'
import { useMesin } from './mesin'

const jenisSoal = (s: Soal) => jenisDari(jelaskan(s.asli, s.sebelum, s.sesudahAsli, s.asli.warna))

export const useLatihan = defineStore('latihan', () => {
  const mesin = useMesin()

  const status = ref<'memuat' | 'siap' | 'gagal'>('memuat')
  const semua = shallowRef<Soal[]>([])
  const catatan = shallowRef(new Map<string, CatatanLatihan>())
  const antrean = shallowRef<Soal[]>([])
  const indeks = ref(0)

  const fase = ref<'menunggu' | 'menilai' | 'hasil'>('menunggu')
  const dimainkan = shallowRef<Langkah | null>(null)
  const hasil = shallowRef<HasilCoba | null>(null)
  const petunjuk = ref<0 | 1 | 2>(0)
  const jawabanDibuka = ref(false)
  const galat = ref('')
  /** Hasil soal ini, ditentukan percobaan pertama. null = belum dicatat. */
  const tercatat = ref<'berhasil' | 'ulang' | null>(null)
  /** Jumlah langkah variasi terbaik yang sedang ditampilkan di papan. null = tidak menampilkan. */
  const langkahVariasi = ref<number | null>(null)

  const soal = computed<Soal | null>(() => antrean.value[indeks.value] ?? null)
  const variasi = computed<Move[]>(() =>
    soal.value ? pvKeLangkah(soal.value.asli.fenSebelum, soal.value.sebelum.variasi[0]!.pv, 9) : [],
  )
  const jumlah = computed(() => {
    const n = { baru: 0, ulang: 0, berhasil: 0 }
    for (const s of semua.value) n[statusSoal(catatan.value.get(s.id))]++
    return n
  })

  let muatan = 0
  let lepasMesin: (() => void) | null = null
  /** Kalau diisi, hanya soal dengan jenis kesalahan ini yang dilatih (dibuka dari Rapor). */
  const jenis = ref<Jenis | null>(null)
  async function muat(pilihan: Jenis | null = null) {
    const ini = ++muatan
    jenis.value = pilihan
    lepasMesin ??= mesin.pakai()
    status.value = 'memuat'
    try {
      const [partai, analisa, riwayat] = await Promise.all([
        daftarPartai(),
        semuaAnalisa(),
        semuaCatatanLatihan(),
      ])
      const perPartai = new Map(analisa.filter((a) => a.versi === VERSI_ANALISA).map((a) => [a.partaiId, a]))
      const terkumpul: Soal[] = []
      for (const [i, p] of partai.entries()) {
        const a = perPartai.get(p.id)
        if (a) {
          const soalnya = soalDariPartai(bacaPgn(p.pgn), a, p.aku)
          terkumpul.push(...(pilihan ? soalnya.filter((s) => jenisSoal(s) === pilihan) : soalnya))
        }
        // Beri jeda supaya halaman tidak macet kalau partainya banyak.
        if (i % 5 === 4) await new Promise((r) => setTimeout(r))
        if (ini !== muatan) return
      }
      semua.value = gabungSoal(terkumpul)
      catatan.value = new Map(riwayat.map((c) => [c.id, c]))
      mulai()
      status.value = 'siap'
    } catch (e) {
      console.error(e)
      if (ini === muatan) status.value = 'gagal'
    }
  }

  function mulai(sertakanBerhasil = false) {
    antrean.value = susunAntrean(semua.value, catatan.value, sertakanBerhasil)
    indeks.value = 0
    siapkan()
  }

  function siapkan() {
    fase.value = 'menunggu'
    dimainkan.value = hasil.value = tercatat.value = langkahVariasi.value = null
    petunjuk.value = 0
    jawabanDibuka.value = false
    galat.value = ''
    // Panaskan engine selagi soalnya dipikirkan, supaya penilaian pertama tidak lama.
    if (soal.value) {
      mesin
        .ambil()
        .ambil()
        .catch((e) => !(e instanceof Dibatalkan) && console.warn('Engine belum siap.', e))
    }
  }

  async function catat(berhasil: boolean) {
    if (tercatat.value || !soal.value) return
    tercatat.value = berhasil ? 'berhasil' : 'ulang'
    try {
      const c = await catatLatihan(soal.value.id, berhasil)
      catatan.value = new Map(catatan.value).set(c.id, c)
    } catch (e) {
      console.error(e)
      galat.value = 'Hasil soal ini gagal disimpan di browser.'
    }
  }

  async function mainkan(uci: string) {
    const s = soal.value
    if (!s || fase.value !== 'menunggu') return
    const langkah = langkahPengganti(s.asli, uci)
    if (!langkah) return
    fase.value = 'menilai'
    dimainkan.value = langkah
    galat.value = ''
    const masihSama = () => soal.value === s && dimainkan.value === langkah
    try {
      const h = await nilaiPercobaan(s, langkah, (fen) => mesin.nilai(fen, s.tingkat))
      if (!masihSama()) return
      hasil.value = h
      fase.value = 'hasil'
      if (h.putusan === 'tepat') jawabanDibuka.value = true
      // Berhasil = ketemu di percobaan pertama tanpa petunjuk. Selain itu perlu diulang.
      await catat(h.putusan !== 'kurang' && petunjuk.value === 0)
    } catch (e) {
      console.error(e)
      if (!masihSama()) return
      fase.value = 'menunggu'
      dimainkan.value = null
      galat.value = 'Engine gagal menilai langkah ini. Coba mainkan sekali lagi.'
    }
  }

  function cobaLagi() {
    fase.value = 'menunggu'
    dimainkan.value = hasil.value = langkahVariasi.value = null
  }
  function mintaPetunjuk() {
    if (petunjuk.value < 2) petunjuk.value++
  }
  function lihatJawaban() {
    jawabanDibuka.value = true
    langkahVariasi.value = 1
    void catat(false)
  }
  function lanjut() {
    indeks.value++
    siapkan()
  }
  function geserVariasi(arah: 1 | -1) {
    const i = langkahVariasi.value
    if (i === null) return
    langkahVariasi.value = Math.min(variasi.value.length, Math.max(0, i + arah))
  }
  function keluar() {
    muatan++
    lepasMesin?.()
    lepasMesin = null
    antrean.value = semua.value = []
  }

  return {
    status, jenis, semua, antrean, indeks, soal, variasi, jumlah,
    fase, dimainkan, hasil, petunjuk, jawabanDibuka, galat, tercatat, langkahVariasi,
    muat, mulai, mainkan, cobaLagi, mintaPetunjuk, lihatJawaban, lanjut, geserVariasi, keluar,
  }
})
