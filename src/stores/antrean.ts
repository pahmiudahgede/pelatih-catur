import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { muatBuku } from '@/lib/analisa/buku'
import { susunLaporan } from '@/lib/analisa/laporan'
import { bacaPgn } from '@/lib/catur/pgn'
import { VERSI_ANALISA } from '@/lib/engine/analisaPartai'
import { Dibatalkan } from '@/lib/engine/mesin'
import { ambilAnalisa, ambilPartai, simpanAnalisa, simpanPartai, simpanPartaiBaru } from '@/lib/simpan/db'
import type { Partai, Warna } from '@/lib/tipe'
import { useMesin } from './mesin'

export interface Butir {
  id: string
  judul: string
  /** Jumlah posisi, untuk memperkirakan sisa waktu. */
  posisi: number
  status: 'menunggu' | 'berjalan' | 'selesai' | 'gagal'
}

/**
 * Analisa banyak partai, satu per satu di belakang layar. Tiap partai disimpan begitu
 * selesai, jadi kalau tab ditutup yang hilang hanya partai yang sedang dikerjakan.
 */
export const useAntrean = defineStore('antrean', () => {
  const mesin = useMesin()
  const butir = ref<Butir[]>([])
  const progres = ref({ selesai: 0, total: 1 })
  const berjalan = ref(false)
  const galat = ref('')
  let pembatal: AbortController | null = null

  // Kecepatan nyata di perangkat ini, dasar perkiraan sisa waktu.
  const waktuTerpakai = ref(0)
  const posisiSelesai = ref(0)

  const hitung = (s: Butir['status']) => butir.value.filter((b) => b.status === s).length
  const sekarang = computed(() => butir.value.find((b) => b.status === 'berjalan') ?? null)
  const jumlah = computed(() => ({
    total: butir.value.length,
    selesai: hitung('selesai'),
    gagal: hitung('gagal'),
  }))
  /** Perkiraan sisa dalam milidetik. null selama belum cukup data. */
  const sisaWaktu = computed(() => {
    if (!berjalan.value || posisiSelesai.value < 10) return null
    const sisa =
      progres.value.total -
      progres.value.selesai +
      butir.value.reduce((n, b) => n + (b.status === 'menunggu' ? b.posisi : 0), 0)
    return (waktuTerpakai.value / posisiSelesai.value) * sisa
  })

  const statusButir = (id: string) => butir.value.find((b) => b.id === id)?.status
  const masihAntre = (id: string) => ['menunggu', 'berjalan'].includes(statusButir(id) ?? '')

  /** Menyimpan partai lalu mengantrekannya. Yang sudah dianalisa dilewati. Urutan masukan = urutan kerja. */
  async function tambah(masukan: { partai: Partai; aku: Warna }[]): Promise<number> {
    if (!berjalan.value) bersihkan()
    const kini = Date.now()
    let masuk = 0
    for (const [i, { partai, aku }] of masukan.entries()) {
      if (masihAntre(partai.id)) continue
      if ((await ambilAnalisa(partai.id))?.versi === VERSI_ANALISA) continue
      await simpanPartaiBaru(partai, aku, kini - i)
      butir.value = [
        ...butir.value.filter((b) => b.id !== partai.id),
        {
          id: partai.id,
          judul: `${partai.putih} vs ${partai.hitam}`,
          posisi: partai.langkah.length + 1,
          status: 'menunggu',
        },
      ]
      masuk++
    }
    void proses()
    return masuk
  }

  async function proses() {
    if (berjalan.value) return
    berjalan.value = true
    galat.value = ''
    mesin.kabar = ''
    const lepas = mesin.pakai()
    let gagalBeruntun = 0
    try {
      for (;;) {
        const b = butir.value.find((x) => x.status === 'menunggu')
        if (!b) break
        b.status = 'berjalan'
        progres.value = { selesai: 0, total: b.posisi }
        pembatal = new AbortController()
        try {
          await kerjakan(b.id, pembatal.signal)
          b.status = 'selesai'
          gagalBeruntun = 0
        } catch (e) {
          if (e instanceof Dibatalkan) {
            butir.value = butir.value.filter((x) => x.id !== b.id)
            continue
          }
          console.error(e)
          b.status = 'gagal'
          // Dua kali gagal berturut-turut berarti masalahnya di engine, bukan di partainya.
          if (++gagalBeruntun >= 2) {
            galat.value = 'Analisa dihentikan karena engine terus gagal. Coba pilih engine Lite di Pengaturan, lalu mulai lagi.'
            butir.value = butir.value.filter((x) => x.status !== 'menunggu')
          }
        }
      }
    } finally {
      pembatal = null
      berjalan.value = false
      lepas()
    }
  }

  async function kerjakan(id: string, signal: AbortSignal) {
    const tersimpan = await ambilPartai(id)
    if (!tersimpan) throw new Dibatalkan()
    const partai = bacaPgn(tersimpan.pgn)
    let terakhir = performance.now()
    const hasil = await mesin.analisa(partai, {
      signal,
      onProgres(p) {
        const kini = performance.now()
        waktuTerpakai.value += kini - terakhir
        terakhir = kini
        posisiSelesai.value++
        progres.value = p
      },
    })
    const laporan = susunLaporan(partai, hasil.posisi, await muatBuku())
    // Dibaca ulang: selama analisa, partainya bisa dihapus atau sisinya diganti.
    const terbaru = await ambilPartai(id)
    if (!terbaru || signal.aborted) throw new Dibatalkan()
    await simpanAnalisa(hasil)
    await simpanPartai({ ...terbaru, akurasiku: laporan.akurasi[terbaru.aku] ?? undefined })
  }

  /** Berhenti total. Partai yang belum selesai tetap tersimpan dan bisa dilanjutkan nanti. */
  function hentikan() {
    butir.value = butir.value.filter((b) => b.status !== 'menunggu')
    pembatal?.abort()
  }

  function keluarkan(id: string) {
    const s = statusButir(id)
    if (s === 'berjalan') pembatal?.abort()
    else if (s === 'menunggu') butir.value = butir.value.filter((b) => b.id !== id)
  }

  function bersihkan() {
    butir.value = []
    galat.value = ''
    waktuTerpakai.value = posisiSelesai.value = 0
  }

  return {
    butir, progres, berjalan, galat, sekarang, jumlah, sisaWaktu,
    statusButir, masihAntre, tambah, hentikan, keluarkan, bersihkan,
  }
})
