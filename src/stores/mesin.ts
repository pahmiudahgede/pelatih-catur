import { defineStore } from 'pinia'
import { ref } from 'vue'
import { analisaPartai, nilaiPosisi, type Progres } from '@/lib/engine/analisaPartai'
import { Dibatalkan, type Mesin } from '@/lib/engine/mesin'
import { PengelolaMesin } from '@/lib/engine/pengelola'
import { NAMA_VARIAN } from '@/lib/engine/varian'
import type { AnalisaMentah, EvalPosisi, Partai, Tingkat } from '@/lib/tipe'
import { usePengaturan } from './pengaturan'

/**
 * Satu engine untuk seluruh aplikasi, dipakai bersama oleh antrean analisa, halaman
 * partai, dan latihan. Permintaannya bergantian per posisi (lihat antrean di Mesin).
 */
export const useMesin = defineStore('mesin', () => {
  const pengaturan = usePengaturan()
  const kabar = ref('')
  let pengelola: PengelolaMesin | null = null
  let untuk = ''
  let pemakai = 0
  let analisaBerjalan = 0

  function ambil(): PengelolaMesin {
    // Pilihan engine yang baru diganti dipakai setelah analisa yang berjalan selesai.
    if (pengelola && (untuk === pengaturan.engine || analisaBerjalan)) return pengelola
    pengelola?.tutup()
    untuk = pengaturan.engine
    return (pengelola = new PengelolaMesin(pengaturan.engine, undefined, (ke) => {
      kabar.value = `Engine pilihanmu tidak bisa jalan di perangkat ini, jadi pindah ke ${NAMA_VARIAN[ke]}.`
    }))
  }

  /** Menahan engine tetap hidup. Panggil fungsi yang dikembalikan kalau sudah tidak dipakai. */
  function pakai(): () => void {
    pemakai++
    let dilepas = false
    return () => {
      if (dilepas) return
      dilepas = true
      if (--pemakai > 0) return
      pengelola?.tutup()
      pengelola = null
      kabar.value = ''
    }
  }

  async function analisa(
    partai: Partai,
    opsi: { signal?: AbortSignal; onProgres?: (p: Progres) => void },
  ): Promise<AnalisaMentah> {
    const p = ambil()
    analisaBerjalan++
    try {
      return await analisaPartai(partai, pengaturan.tingkat, p, opsi)
    } finally {
      analisaBerjalan--
    }
  }

  /** Menilai satu posisi. Kalau engine mati, dicoba sekali lagi dengan varian cadangan. */
  async function nilai(fen: string, tingkat: Tingkat, signal?: AbortSignal): Promise<EvalPosisi> {
    const p = ambil()
    let m: Mesin | undefined
    try {
      m = await p.ambil() // tanpa signal: engine yang sedang dimuat tetap berguna sesudahnya
      return await nilaiPosisi(m, fen, tingkat, signal)
    } catch (e) {
      if (signal?.aborted) throw new Dibatalkan()
      if (p !== pengelola || !p.turunkan(m)) throw e
      return nilaiPosisi(await p.ambil(), fen, tingkat, signal)
    }
  }

  return { kabar, ambil, pakai, analisa, nilai }
})
