import { defineStore } from 'pinia'
import { ref } from 'vue'
import { bacaCadangan, GalatCadangan, gabungkan, namaBerkas, susunCadangan } from '@/lib/simpan/cadangan'
import { ambilPengaturan, semuaData, simpanPengaturan, tulisData } from '@/lib/simpan/db'
import { usePengaturan } from './pengaturan'

export const useCadangan = defineStore('cadangan', () => {
  const pengaturan = usePengaturan()
  /** Bertambah setiap kali data dimuat dari file, supaya halaman yang terbuka ikut diperbarui. */
  const versiData = ref(0)
  const terakhir = ref<number | null>(null)
  const sibuk = ref(false)
  const pesan = ref('')
  const galat = ref('')

  async function muatInfo() {
    terakhir.value = (await ambilPengaturan<number>('cadanganTerakhir').catch(() => undefined)) ?? null
  }

  async function jalankan(kerja: () => Promise<string>) {
    if (sibuk.value) return
    sibuk.value = true
    pesan.value = galat.value = ''
    try {
      pesan.value = await kerja()
    } catch (e) {
      if (!(e instanceof GalatCadangan)) console.error(e)
      galat.value =
        e instanceof GalatCadangan ? e.message : 'Gagal mengakses penyimpanan browser. Coba lagi.'
    } finally {
      sibuk.value = false
    }
  }

  const unduh = () =>
    jalankan(async () => {
      const data = await semuaData()
      if (!data.partai.length) throw new GalatCadangan('Belum ada partai yang bisa dicadangkan.')
      const file = new Blob([JSON.stringify(susunCadangan(data, pengaturan.username))], { type: 'application/json' })
      const tautan = document.createElement('a')
      tautan.href = URL.createObjectURL(file)
      tautan.download = namaBerkas()
      tautan.click()
      setTimeout(() => URL.revokeObjectURL(tautan.href), 10_000)
      terakhir.value = Date.now()
      await simpanPengaturan('cadanganTerakhir', terakhir.value)
      return `${data.partai.length} partai masuk ke ${tautan.download}. Cek folder unduhanmu.`
    })

  const muat = (file: File) =>
    jalankan(async () => {
      const masuk = bacaCadangan(await file.text())
      const g = gabungkan(await semuaData(), masuk)
      await tulisData(g)
      if (!pengaturan.username && masuk.username) pengaturan.username = masuk.username
      versiData.value++
      const { partaiBaru, analisaBaru, percobaanBaru } = g.ringkasan
      const isi = [
        partaiBaru && `${partaiBaru} partai`,
        analisaBaru && `${analisaBaru} hasil analisa`,
        percobaanBaru && `${percobaanBaru} riwayat latihan`,
      ].filter(Boolean)
      const lewat = masuk.dilewati ? ` ${masuk.dilewati} data dilewati karena rusak.` : ''
      return (isi.length ? `Berhasil menambahkan ${isi.join(', ')}.` : 'Semua isi file ini sudah ada di sini.') + lewat
    })

  function bersihkanPesan() {
    pesan.value = galat.value = ''
  }

  return { versiData, terakhir, sibuk, pesan, galat, muatInfo, unduh, muat, bersihkanPesan }
})
