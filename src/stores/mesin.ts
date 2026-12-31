import { defineStore } from 'pinia'
import { ref } from 'vue'
import { nilaiPosisi } from '@/lib/engine/analisaPartai'
import { PengelolaMesin } from '@/lib/engine/pengelola'
import { NAMA_VARIAN } from '@/lib/engine/varian'
import type { EvalPosisi, Tingkat } from '@/lib/tipe'
import { usePengaturan } from './pengaturan'

/** Satu engine untuk seluruh aplikasi. Ditutup saat halaman yang memakainya ditinggalkan. */
export const useMesin = defineStore('mesin', () => {
  const pengaturan = usePengaturan()
  const kabar = ref('')
  let pengelola: PengelolaMesin | null = null
  let untuk = ''

  function ambil(): PengelolaMesin {
    if (!pengelola || untuk !== pengaturan.engine) {
      pengelola?.tutup()
      untuk = pengaturan.engine
      pengelola = new PengelolaMesin(pengaturan.engine, undefined, (ke) => {
        kabar.value = `Engine pilihanmu tidak bisa jalan di perangkat ini, jadi pindah ke ${NAMA_VARIAN[ke]}.`
      })
    }
    return pengelola
  }

  /** Menilai satu posisi. Kalau engine mati, dicoba sekali lagi dengan varian cadangan. */
  async function nilai(fen: string, tingkat: Tingkat): Promise<EvalPosisi> {
    const p = ambil()
    try {
      return await nilaiPosisi(await p.ambil(), fen, tingkat)
    } catch (e) {
      if (p !== pengelola || !p.turunkan()) throw e
      return nilaiPosisi(await p.ambil(), fen, tingkat)
    }
  }

  function tutup() {
    pengelola?.tutup()
    pengelola = null
    kabar.value = ''
  }

  return { kabar, ambil, nilai, tutup }
})
