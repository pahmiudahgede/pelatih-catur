<script setup lang="ts">
import { computed, useTemplateRef, watch } from 'vue'
import { bacaLingkungan, jumlahThread, NAMA_VARIAN, urutanVarian } from '@/lib/engine/varian'
import { useCadangan } from '@/stores/cadangan'
import { usePengaturan } from '@/stores/pengaturan'

const terbuka = defineModel<boolean>({ required: true })
const atur = usePengaturan()
const dialog = useTemplateRef('dialog')
const lingkungan = bacaLingkungan()

const c = useCadangan()
const pilihBerkas = useTemplateRef('pilihBerkas')

watch(terbuka, (b) => {
  if (!b) return dialog.value?.close()
  c.bersihkanPesan()
  void c.muatInfo()
  dialog.value?.showModal()
})

function muatBerkas(e: Event) {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  if (file) void c.muat(file)
  input.value = '' // supaya file yang sama bisa dipilih lagi
}

const dipakai = computed(() => urutanVarian(atur.engine, lingkungan)[0]!)
const info = computed(() => {
  const thread = dipakai.value === 'lite-single' ? 1 : jumlahThread(lingkungan.core)
  return `${NAMA_VARIAN[dipakai.value]}, ${thread} dari ${lingkungan.core} core`
})
const TINGKAT = [
  ['cepat', 'Cepat', 'Sekilas, sekitar setengah menit'],
  ['normal', 'Normal', 'Pas untuk belajar, sekitar 1–2 menit'],
  ['dalam', 'Dalam', 'Paling teliti, bisa lebih dari 5 menit'],
] as const
</script>

<template>
  <dialog ref="dialog" @close="terbuka = false" @click.self="terbuka = false">
    <form method="dialog">
      <h2>Pengaturan</h2>

      <label class="kolom">
        <strong>Username chess.com</strong>
        <input v-model.trim="atur.username" class="isian" autocomplete="off" autocapitalize="off" spellcheck="false" />
        <small class="redup">Dipakai untuk mengenali sisi yang kamu mainkan.</small>
      </label>

      <fieldset>
        <legend>Engine</legend>
        <label><input v-model="atur.engine" type="radio" value="full" /> <span>Full<small class="redup">Paling kuat, memuat file sekitar 95 MB dari komputermu</small></span></label>
        <label><input v-model="atur.engine" type="radio" value="lite" /> <span>Lite<small class="redup">Ringan, tetap jauh lebih kuat dari manusia</small></span></label>
        <p class="info">Yang akan dipakai: {{ info }}.</p>
        <p v-if="!lingkungan.isolasi" class="info">
          Mode multi-thread tidak aktif di alamat ini. Buka lewat localhost atau HTTPS untuk mengaktifkannya.
        </p>
      </fieldset>

      <fieldset>
        <legend>Tingkat analisa</legend>
        <label v-for="[nilai, nama, ket] in TINGKAT" :key="nilai">
          <input v-model="atur.tingkat" type="radio" :value="nilai" />
          <span>{{ nama }}<small class="redup">{{ ket }}</small></span>
        </label>
      </fieldset>

      <label class="centang">
        <input v-model="atur.suara" type="checkbox" />
        <span><strong>Suara langkah</strong><small class="redup">Bunyi saat bidak jalan, makan, skak, dan skakmat</small></span>
      </label>

      <label class="kolom">
        <strong>Tampilan</strong>
        <select v-model="atur.tema" class="isian">
          <option value="sistem">Ikuti perangkat</option>
          <option value="terang">Terang</option>
          <option value="gelap">Gelap</option>
        </select>
      </label>

      <section class="kolom">
        <strong>Cadangan data</strong>
        <small class="redup">
          Partai, analisa, dan riwayat latihanmu hanya ada di browser ini.
          {{ c.terakhir ? `Terakhir diunduh ${new Date(c.terakhir).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}.` : 'Belum pernah dicadangkan.' }}
        </small>
        <div class="aksi">
          <button class="tombol" type="button" :disabled="c.sibuk" @click="c.unduh()">Unduh cadangan</button>
          <button class="tombol" type="button" :disabled="c.sibuk" @click="pilihBerkas?.click()">Muat cadangan</button>
          <input ref="pilihBerkas" type="file" accept=".json,application/json" hidden @change="muatBerkas" />
        </div>
        <small class="redup">Memuat cadangan hanya menambah data, tidak menghapus yang sudah ada.</small>
        <p v-if="c.sibuk" class="info" role="status">Sebentar…</p>
        <p v-else-if="c.pesan" class="info" role="status">{{ c.pesan }}</p>
        <p v-else-if="c.galat" class="galat" role="alert">{{ c.galat }}</p>
      </section>

      <button class="tombol utama" type="submit">Tutup</button>
    </form>
  </dialog>
</template>

<style scoped>
dialog {
  width: min(460px, calc(100vw - 2rem));
  max-height: calc(100dvh - 2rem);
  padding: 0;
  border: 1px solid var(--garis);
  border-radius: var(--lengkung);
  background: var(--kertas);
  color: var(--tinta);
}
dialog::backdrop {
  background: rgb(10 16 32 / 0.55);
}
form {
  display: grid;
  gap: 1.25rem;
  padding: 1.25rem;
}
.kolom {
  display: grid;
  gap: 0.35rem;
}
fieldset {
  display: grid;
  gap: 0.5rem;
  margin: 0;
  padding: 0;
  border: 0;
}
legend {
  font-weight: 700;
  margin-bottom: 0.4rem;
}
fieldset label,
.centang {
  display: flex;
  gap: 0.6rem;
  align-items: baseline;
  cursor: pointer;
}
small {
  display: block;
  font-size: 0.85rem;
}
.aksi {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}
.info {
  padding: 0.5rem 0.7rem;
  background: var(--kertas-2);
  border-radius: var(--lengkung-kecil);
  font-size: 0.9rem;
}
</style>
