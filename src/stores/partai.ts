import { defineStore } from 'pinia'
import { computed, ref, shallowRef } from 'vue'
import { Chess, type Move } from 'chess.js'
import { muatBuku } from '@/lib/analisa/buku'
import { labelDariHilang, AMBANG, LABEL_BURUK } from '@/lib/analisa/label'
import { pilihMomen, susunLaporan, type HasilLangkah, type Laporan } from '@/lib/analisa/laporan'
import { menangUntuk } from '@/lib/analisa/peluang'
import { jalan, pvKeLangkah } from '@/lib/catur/papan'
import { bacaPgn } from '@/lib/catur/pgn'
import { analisaPartai, nilaiPosisi, VERSI_ANALISA } from '@/lib/engine/analisaPartai'
import { Dibatalkan } from '@/lib/engine/mesin'
import { PengelolaMesin } from '@/lib/engine/pengelola'
import { NAMA_VARIAN } from '@/lib/engine/varian'
import { jelaskan, type Penjelasan } from '@/lib/penjelasan'
import {
  ambilAnalisa,
  ambilPartai,
  simpanAnalisa,
  simpanPartai,
  type PartaiTersimpan,
} from '@/lib/simpan/db'
import type { AnalisaMentah, Label, Langkah, Partai, VarianEngine, Warna } from '@/lib/tipe'
import { usePengaturan } from './pengaturan'

export interface HasilCoba {
  langkah: Langkah
  label: Label
  hilang: number
  putusan: 'tepat' | 'lumayan' | 'kurang'
  /** Dibandingkan langkah yang dulu dimainkan. */
  lebihBaik: boolean
  penjelasan: Penjelasan[]
}

interface Coba {
  /** Langkah partai yang sedang dicari penggantinya. */
  ply: number
  fase: 'menunggu' | 'menilai' | 'hasil'
  petunjuk: 0 | 1 | 2
  hasil: HasilCoba | null
  galat: string
}

interface Pratinjau {
  fenDasar: string
  langkah: Move[]
  /** Jumlah langkah variasi yang sudah dijalankan. */
  indeks: number
}

export const usePartai = defineStore('partai', () => {
  const pengaturan = usePengaturan()

  const partai = shallowRef<Partai | null>(null)
  const tersimpan = shallowRef<PartaiTersimpan | null>(null)
  const mentah = shallowRef<AnalisaMentah | null>(null)
  const laporan = shallowRef<Laporan | null>(null)

  const aku = ref<Warna>('w')
  const orientasi = ref<Warna>('w')
  const ply = ref(0)
  const status = ref<'memuat' | 'siap' | 'menyiapkan' | 'menganalisa' | 'selesai'>('memuat')
  const progres = ref({ selesai: 0, total: 1 })
  const galat = ref('')
  const kabar = ref('')
  const coba = ref<Coba | null>(null)
  const pratinjau = shallowRef<Pratinjau | null>(null)
  const jawabanDibuka = ref(new Set<number>())

  let pengelola: PengelolaMesin | null = null
  let pengelolaUntuk = ''
  let pembatal: AbortController | null = null

  function mesin(): PengelolaMesin {
    if (!pengelola || pengelolaUntuk !== pengaturan.engine) {
      pengelola?.tutup()
      pengelolaUntuk = pengaturan.engine
      pengelola = new PengelolaMesin(pengaturan.engine, undefined, (ke: VarianEngine) => {
        kabar.value = `Engine pilihanmu tidak bisa jalan di perangkat ini, jadi pindah ke ${NAMA_VARIAN[ke]}.`
      })
    }
    return pengelola
  }

  async function buka(id: string) {
    keluar()
    status.value = 'memuat'
    const p = await ambilPartai(id)
    if (!p) {
      galat.value = 'Partai ini tidak ditemukan di perangkat ini.'
      return
    }
    tersimpan.value = p
    partai.value = bacaPgn(p.pgn)
    aku.value = p.aku
    orientasi.value = p.aku
    const lama = await ambilAnalisa(id)
    if (lama?.versi === VERSI_ANALISA) await pakaiAnalisa(lama)
    else await analisa()
  }

  async function pakaiAnalisa(a: AnalisaMentah) {
    const p = partai.value!
    const hasil = susunLaporan(p, a.posisi, await muatBuku())
    if (partai.value !== p) return // sudah pindah ke partai lain
    mentah.value = a
    laporan.value = hasil
    status.value = 'selesai'
    await perbaruiRingkasan()
  }

  async function analisa() {
    const p = partai.value
    if (!p || pembatal) return
    const kendali = new AbortController()
    pembatal = kendali
    tutupCoba()
    pratinjau.value = null
    galat.value = ''
    kabar.value = ''
    progres.value = { selesai: 0, total: p.langkah.length + 1 }
    status.value = 'menyiapkan'
    try {
      const hasil = await analisaPartai(p, pengaturan.tingkat, mesin(), {
        signal: kendali.signal,
        onProgres(x) {
          if (partai.value !== p) return
          status.value = 'menganalisa'
          progres.value = x
        },
      })
      await simpanAnalisa(hasil)
      if (partai.value !== p) return
      jawabanDibuka.value = new Set()
      await pakaiAnalisa(hasil)
    } catch (e) {
      if (partai.value !== p) return
      status.value = laporan.value ? 'selesai' : 'siap'
      if (!(e instanceof Dibatalkan)) {
        console.error(e)
        galat.value = `Analisa gagal: ${e instanceof Error ? e.message : e}. Coba lagi, atau pilih engine Lite di Pengaturan.`
      }
    } finally {
      if (pembatal === kendali) pembatal = null
    }
  }

  const batal = () => pembatal?.abort()

  function keluar() {
    pembatal?.abort()
    pembatal = null
    pengelola?.tutup()
    pengelola = null
    partai.value = tersimpan.value = mentah.value = laporan.value = pratinjau.value = null
    coba.value = null
    ply.value = 0
    galat.value = kabar.value = ''
    jawabanDibuka.value = new Set()
  }

  async function gantiSisi(warna: Warna) {
    aku.value = orientasi.value = warna
    tutupCoba()
    if (tersimpan.value) await perbaruiRingkasan()
  }

  async function perbaruiRingkasan() {
    const t = tersimpan.value
    if (!t) return
    tersimpan.value = {
      ...t,
      aku: aku.value,
      akurasiku: laporan.value?.akurasi[aku.value] ?? undefined,
    }
    await simpanPartai(tersimpan.value)
  }

  // ---------- Navigasi ----------

  function lompat(ke: number) {
    tutupCoba()
    pratinjau.value = null
    ply.value = Math.min(Math.max(0, ke), partai.value?.langkah.length ?? 0)
  }

  /** Panah kiri/kanan. Saat melihat variasi, yang digeser adalah variasinya. */
  function geser(arah: 1 | -1) {
    const v = pratinjau.value
    if (v) {
      const i = v.indeks + arah
      if (i >= 0 && i <= v.langkah.length) pratinjau.value = { ...v, indeks: i }
      return
    }
    if (coba.value) return
    lompat(ply.value + arah)
  }

  /** Pindah ke langkah berikutnya dengan label tertentu, berputar kembali ke awal. */
  function lompatKeLabel(warna: Warna, label: Label) {
    const cocok = (laporan.value?.hasil ?? [])
      .filter((h) => h.langkah.warna === warna && h.label === label)
      .map((h) => h.langkah.ply)
    const tujuan = cocok.find((p) => p > ply.value) ?? cocok[0]
    if (tujuan !== undefined) lompat(tujuan)
  }

  // ---------- Turunan ----------

  const sekarang = computed<HasilLangkah | null>(() => laporan.value?.hasil[ply.value - 1] ?? null)
  const momen = computed(() => (laporan.value ? pilihMomen(laporan.value, aku.value) : []))
  const plyMomen = computed(() => new Set(momen.value.map((m) => m.langkah.ply)))
  const burukUntukku = (h: HasilLangkah) =>
    h.langkah.warna === aku.value && LABEL_BURUK.includes(h.label)

  function penjelasanUntuk(h: HasilLangkah): Penjelasan[] {
    const m = mentah.value
    if (!m || !LABEL_BURUK.includes(h.label)) return []
    const i = h.langkah.ply
    return jelaskan(h.langkah, m.posisi[i - 1]!, m.posisi[i]!, aku.value)
  }

  /** Variasi terbaik yang seharusnya dimainkan menggantikan langkah `n`. */
  function variasiTerbaik(n: number): Move[] {
    const l = partai.value?.langkah[n - 1]
    const pv = mentah.value?.posisi[n - 1]?.variasi[0]?.pv
    return l && pv ? pvKeLangkah(l.fenSebelum, pv, 9) : []
  }

  function lihatVariasi(n: number, indeks: number) {
    const l = partai.value?.langkah[n - 1]
    if (l) pratinjau.value = { fenDasar: l.fenSebelum, langkah: variasiTerbaik(n), indeks }
  }

  function bukaJawaban(n: number) {
    jawabanDibuka.value = new Set(jawabanDibuka.value).add(n)
  }

  // ---------- Coba cari langkah yang lebih baik ----------

  function mulaiCoba(n: number) {
    pratinjau.value = null
    ply.value = n
    orientasi.value = partai.value!.langkah[n - 1]!.warna
    coba.value = { ply: n, fase: 'menunggu', petunjuk: 0, hasil: null, galat: '' }
  }

  function tutupCoba() {
    coba.value = null
  }

  async function mainkanCoba(uci: string) {
    const c = coba.value
    const m = mentah.value
    const asli = partai.value?.langkah[(c?.ply ?? 0) - 1]
    if (!c || c.fase !== 'menunggu' || !m || !asli) return
    const gerak = jalan(new Chess(asli.fenSebelum), uci)
    if (!gerak) return

    const langkah: Langkah = {
      ply: c.ply,
      warna: gerak.color,
      san: gerak.san,
      uci: gerak.lan,
      dari: gerak.from,
      ke: gerak.to,
      buah: gerak.piece,
      dimakan: gerak.captured,
      fenSebelum: gerak.before,
      fenSesudah: gerak.after,
    }
    const sebelum = m.posisi[c.ply - 1]!
    const terbaik = sebelum.variasi[0]!
    const menangSebelum = menangUntuk(terbaik.skor, langkah.warna)
    const sesi: Coba = { ...c, fase: 'menilai', galat: '', hasil: { langkah } as HasilCoba }
    coba.value = sesi
    try {
      let hilang = 0
      let penjelasan: Penjelasan[] = []
      if (langkah.uci !== terbaik.pv[0]) {
        const sesudah =
          langkah.uci === asli.uci
            ? m.posisi[c.ply]!
            : await nilaiPosisi(await mesin().ambil(), langkah.fenSesudah, m.tingkat)
        hilang = Math.max(0, menangSebelum - menangUntuk(sesudah.variasi[0]!.skor, langkah.warna))
        if (hilang > AMBANG.baik) penjelasan = jelaskan(langkah, sebelum, sesudah, aku.value)
      }
      const kini = coba.value
      if (kini?.fase !== 'menilai' || kini.ply !== c.ply || kini.hasil?.langkah.uci !== langkah.uci) return
      const hilangAsli = laporan.value!.hasil[c.ply - 1]!.hilang
      const hasil: HasilCoba = {
        langkah,
        label: labelDariHilang(hilang),
        hilang,
        putusan: hilang <= AMBANG.sangatBaik ? 'tepat' : hilang <= AMBANG.baik ? 'lumayan' : 'kurang',
        lebihBaik: hilang < hilangAsli - 1,
        penjelasan,
      }
      if (hasil.putusan === 'tepat') bukaJawaban(c.ply)
      coba.value = { ...sesi, fase: 'hasil', hasil }
    } catch (e) {
      console.error(e)
      if (!coba.value) return
      mesin().turunkan()
      coba.value = {
        ...sesi,
        fase: 'menunggu',
        hasil: null,
        galat: 'Engine gagal menilai langkah ini. Coba mainkan sekali lagi.',
      }
    }
  }

  function ulangiCoba() {
    if (coba.value) coba.value = { ...coba.value, fase: 'menunggu', hasil: null, galat: '' }
  }

  function mintaPetunjuk() {
    if (coba.value && coba.value.petunjuk < 2) coba.value.petunjuk++
  }

  return {
    partai, mentah, laporan, aku, orientasi, ply, status, progres, galat, kabar,
    coba, pratinjau, jawabanDibuka, sekarang, momen, plyMomen,
    buka, analisa, batal, keluar, gantiSisi,
    lompat, geser, lompatKeLabel,
    burukUntukku, penjelasanUntuk, variasiTerbaik, lihatVariasi, bukaJawaban,
    mulaiCoba, tutupCoba, mainkanCoba, ulangiCoba, mintaPetunjuk,
  }
})
