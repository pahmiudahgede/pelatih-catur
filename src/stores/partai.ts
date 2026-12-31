import { defineStore } from 'pinia'
import { computed, ref, shallowRef, watch } from 'vue'
import type { Move } from 'chess.js'
import { muatBuku } from '@/lib/analisa/buku'
import { LABEL_BURUK } from '@/lib/analisa/label'
import { pilihMomen, susunLaporan, type HasilLangkah, type Laporan } from '@/lib/analisa/laporan'
import { pvKeLangkah } from '@/lib/catur/papan'
import { ringkasWaktu, sebabWaktu, type SebabWaktu } from '@/lib/analisa/waktu'
import { bacaPgn } from '@/lib/catur/pgn'
import { VERSI_ANALISA } from '@/lib/engine/analisaPartai'
import { Dibatalkan } from '@/lib/engine/mesin'
import { langkahPengganti, nilaiPercobaan, type HasilCoba } from '@/lib/latihan/nilai'
import { jelaskan, type Penjelasan } from '@/lib/penjelasan'
import {
  ambilAnalisa,
  ambilPartai,
  simpanAnalisa,
  simpanPartai,
  type PartaiTersimpan,
} from '@/lib/simpan/db'
import type { AnalisaMentah, Label, Langkah, Partai, Warna } from '@/lib/tipe'
import { useAntrean } from './antrean'
import { useJelajah } from './jelajah'
import { useMesin } from './mesin'

interface Coba {
  /** Langkah partai yang sedang dicari penggantinya. */
  ply: number
  fase: 'menunggu' | 'menilai' | 'hasil'
  petunjuk: 0 | 1 | 2
  dimainkan: Langkah | null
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
  const mesin = useMesin()
  const antrean = useAntrean()
  const jelajah = useJelajah()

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
  const coba = ref<Coba | null>(null)
  const pratinjau = shallowRef<Pratinjau | null>(null)
  const jawabanDibuka = ref(new Set<number>())

  let pembatal: AbortController | null = null
  let lepasMesin: (() => void) | null = null

  async function buka(id: string) {
    keluar()
    lepasMesin = mesin.pakai()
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
    else if (antrean.statusButir(id) === 'berjalan') ikutiAntrean(id)
    else {
      antrean.keluarkan(id) // dikerjakan sekarang juga, tidak perlu menunggu giliran
      await analisa()
    }
  }

  /** Partai ini sedang dikerjakan antrean: tampilkan kemajuannya, lalu pakai hasilnya. */
  function ikutiAntrean(id: string) {
    status.value = 'menganalisa'
    progres.value = antrean.progres
    const henti = watch([() => antrean.statusButir(id), () => antrean.progres], async ([keadaan, p]) => {
      if (partai.value?.id !== id) return henti()
      if (keadaan === 'berjalan') return void (progres.value = p)
      henti()
      const hasil = await ambilAnalisa(id)
      if (partai.value?.id !== id) return
      if (hasil) await pakaiAnalisa(hasil)
      else status.value = 'siap'
    })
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
    jelajah.tutup()
    tutupCoba()
    pratinjau.value = null
    galat.value = ''
    mesin.kabar = ''
    progres.value = { selesai: 0, total: p.langkah.length + 1 }
    status.value = 'menyiapkan'
    try {
      const hasil = await mesin.analisa(p, {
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

  function batal() {
    if (pembatal) pembatal.abort()
    else if (partai.value) antrean.keluarkan(partai.value.id)
  }

  function keluar() {
    pembatal?.abort()
    pembatal = null
    jelajah.tutup()
    lepasMesin?.()
    lepasMesin = null
    partai.value = tersimpan.value = mentah.value = laporan.value = pratinjau.value = null
    coba.value = null
    ply.value = 0
    galat.value = ''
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
    jelajah.tutup()
    tutupCoba()
    pratinjau.value = null
    ply.value = Math.min(Math.max(0, ke), partai.value?.langkah.length ?? 0)
  }

  /** Panah kiri/kanan. Saat melihat variasi, yang digeser adalah variasinya. */
  function geser(arah: 1 | -1) {
    if (jelajah.aktif) {
      // Mundur dari awal cabang berarti kembali ke partai.
      if (arah < 0 && jelajah.indeks === 0) jelajah.tutup()
      else jelajah.ke(jelajah.indeks + arah)
      return
    }
    const v = pratinjau.value
    if (v) {
      const i = v.indeks + arah
      if (i >= 0 && i <= v.langkah.length) pratinjau.value = { ...v, indeks: i }
      return
    }
    if (coba.value) return
    lompat(ply.value + arah)
  }

  /** Menggerakkan buah di luar mode coba: ikut partai, atau membuat cabang sendiri. */
  function gerakBebas(uci: string) {
    const p = partai.value
    if (!p) return
    if (jelajah.aktif) return jelajah.mainkan(uci)
    const v = pratinjau.value
    if (v) {
      if (v.langkah[v.indeks]?.lan === uci) return geser(1)
      pratinjau.value = null
      const dasar = p.langkah[ply.value - 1]?.fenSebelum === v.fenDasar ? ply.value - 1 : -1
      return jelajah.mulai(v.fenDasar, v.langkah.slice(0, v.indeks), uci, mentah.value?.posisi[dasar])
    }
    if (p.langkah[ply.value]?.uci === uci) return lompat(ply.value + 1)
    const fen = p.langkah[ply.value - 1]?.fenSesudah ?? p.fenAwal
    jelajah.mulai(fen, [], uci, mentah.value?.posisi[ply.value])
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

  const waktuku = computed(() =>
    partai.value && laporan.value ? ringkasWaktu(partai.value, laporan.value, aku.value) : null,
  )
  /** Peran waktu di langkah burukmu. null kalau tidak menonjol atau bukan langkahmu. */
  function sebabWaktuUntuk(h: HasilLangkah): SebabWaktu | null {
    const awal = partai.value?.waktuAwal
    return waktuku.value && awal && h.langkah.warna === aku.value
      ? sebabWaktu(h, awal, waktuku.value.biasa)
      : null
  }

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
    jelajah.tutup()
    const l = partai.value?.langkah[n - 1]
    if (l) pratinjau.value = { fenDasar: l.fenSebelum, langkah: variasiTerbaik(n), indeks }
  }

  function bukaJawaban(n: number) {
    jawabanDibuka.value = new Set(jawabanDibuka.value).add(n)
  }

  // ---------- Coba cari langkah yang lebih baik ----------

  function mulaiCoba(n: number) {
    jelajah.tutup()
    pratinjau.value = null
    ply.value = n
    orientasi.value = partai.value!.langkah[n - 1]!.warna
    coba.value = { ply: n, fase: 'menunggu', petunjuk: 0, dimainkan: null, hasil: null, galat: '' }
  }

  function tutupCoba() {
    coba.value = null
  }

  async function mainkanCoba(uci: string) {
    const c = coba.value
    const m = mentah.value
    const asli = partai.value?.langkah[(c?.ply ?? 0) - 1]
    if (!c || c.fase !== 'menunggu' || !m || !asli) return
    const langkah = langkahPengganti(asli, uci)
    if (!langkah) return
    const sesi: Coba = { ...c, fase: 'menilai', dimainkan: langkah, hasil: null, galat: '' }
    coba.value = sesi
    const masihSama = () =>
      coba.value?.fase === 'menilai' &&
      coba.value.ply === c.ply &&
      coba.value.dimainkan?.uci === langkah.uci
    try {
      const hasil = await nilaiPercobaan(
        {
          asli,
          sebelum: m.posisi[c.ply - 1]!,
          sesudahAsli: m.posisi[c.ply]!,
          hilangAsli: laporan.value!.hasil[c.ply - 1]!.hilang,
        },
        langkah,
        (fen) => mesin.nilai(fen, m.tingkat),
      )
      if (!masihSama()) return
      if (hasil.putusan === 'tepat') bukaJawaban(c.ply)
      coba.value = { ...sesi, fase: 'hasil', hasil }
    } catch (e) {
      console.error(e)
      if (!masihSama()) return
      coba.value = {
        ...sesi,
        fase: 'menunggu',
        dimainkan: null,
        galat: 'Engine gagal menilai langkah ini. Coba mainkan sekali lagi.',
      }
    }
  }

  function ulangiCoba() {
    if (coba.value) coba.value = { ...coba.value, fase: 'menunggu', dimainkan: null, hasil: null, galat: '' }
  }

  function mintaPetunjuk() {
    if (coba.value && coba.value.petunjuk < 2) coba.value.petunjuk++
  }

  return {
    partai, mentah, laporan, aku, orientasi, ply, status, progres, galat,
    coba, pratinjau, jawabanDibuka, sekarang, momen, plyMomen,
    buka, analisa, batal, keluar, gantiSisi,
    lompat, geser, gerakBebas, lompatKeLabel, waktuku, sebabWaktuUntuk,
    burukUntukku, penjelasanUntuk, variasiTerbaik, lihatVariasi, bukaJawaban,
    mulaiCoba, tutupCoba, mainkanCoba, ulangiCoba, mintaPetunjuk,
  }
})
