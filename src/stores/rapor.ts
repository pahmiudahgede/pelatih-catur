import { defineStore } from 'pinia'
import { computed, ref, shallowRef } from 'vue'
import { muatBuku } from '@/lib/analisa/buku'
import { bacaPgn } from '@/lib/catur/pgn'
import { VERSI_ANALISA } from '@/lib/engine/analisaPartai'
import { susunRapor } from '@/lib/rapor/rapor'
import { ringkasPartai, type DataPartai } from '@/lib/rapor/ringkas'
import { daftarPartai, semuaAnalisa } from '@/lib/simpan/db'

export const useRapor = defineStore('rapor', () => {
  const status = ref<'memuat' | 'siap' | 'gagal'>('memuat')
  const progres = ref({ selesai: 0, total: 0 })
  const data = shallowRef<DataPartai[]>([])
  /** Berapa partai terakhir yang dihitung. 0 = semua. */
  const terakhir = ref(0)

  // Satu partai butuh puluhan milidetik, jadi hasilnya diingat selama aplikasi terbuka.
  const ingatan = new Map<string, DataPartai>()
  let muatan = 0

  async function muat() {
    const ini = ++muatan
    if (!data.value.length) status.value = 'memuat'
    try {
      const [partai, analisa, buku] = await Promise.all([daftarPartai(), semuaAnalisa(), muatBuku()])
      const perPartai = new Map(analisa.filter((a) => a.versi === VERSI_ANALISA).map((a) => [a.partaiId, a]))
      const siap = partai.filter((p) => perPartai.has(p.id))
      const hasil: DataPartai[] = []
      if (ini !== muatan) return
      progres.value = { selesai: 0, total: siap.length }
      for (const p of siap) {
        const a = perPartai.get(p.id)!
        const kunci = `${p.id}|${p.aku}|${a.dibuat}`
        let d = ingatan.get(kunci)
        if (!d) {
          d = ringkasPartai(bacaPgn(p.pgn), a, p.aku, buku, p.disimpan)
          ingatan.set(kunci, d)
          // Beri jeda supaya halaman tidak macet dan progresnya terlihat.
          await new Promise((r) => setTimeout(r))
          if (ini !== muatan) return
        }
        hasil.push(d)
        progres.value = { selesai: hasil.length, total: siap.length }
      }
      data.value = hasil
      status.value = 'siap'
    } catch (e) {
      console.error(e)
      if (ini === muatan) status.value = 'gagal'
    }
  }

  const rapor = computed(() => {
    const urut = [...data.value].sort((a, b) => b.waktu - a.waktu)
    return susunRapor(terakhir.value ? urut.slice(0, terakhir.value) : urut)
  })
  const partaiUntuk = computed(() => new Map(data.value.map((d) => [d.id, d])))

  return { status, progres, data, terakhir, rapor, partaiUntuk, muat }
})
