import { defineStore } from 'pinia'
import { reactive, toRefs, watch } from 'vue'
import type { PilihanEngine, Tingkat } from '@/lib/tipe'
import { ambilPengaturan, simpanPengaturan } from '@/lib/simpan/db'

export type Tema = 'sistem' | 'terang' | 'gelap'

const BAWAAN = {
  username: '',
  engine: 'full' as PilihanEngine,
  tingkat: 'normal' as Tingkat,
  tema: 'sistem' as Tema,
  suara: true,
}

export const usePengaturan = defineStore('pengaturan', () => {
  const isi = reactive({ ...BAWAAN })
  const gelapSistem = matchMedia('(prefers-color-scheme: dark)')

  function terapkanTema() {
    const gelap = isi.tema === 'gelap' || (isi.tema === 'sistem' && gelapSistem.matches)
    document.documentElement.dataset.tema = gelap ? 'gelap' : 'terang'
  }
  gelapSistem.addEventListener('change', terapkanTema)

  /** Dipanggil sebelum aplikasi tampil supaya tema tidak berkedip. */
  async function muat() {
    try {
      Object.assign(isi, await ambilPengaturan<typeof BAWAAN>('umum'))
    } catch (e) {
      console.warn('Pengaturan tidak bisa dibaca, memakai bawaan.', e)
    }
    terapkanTema()
    watch(isi, () => {
      terapkanTema()
      simpanPengaturan('umum', isi).catch((e) => console.warn('Pengaturan gagal disimpan.', e))
    })
  }

  return { ...toRefs(isi), muat }
})
