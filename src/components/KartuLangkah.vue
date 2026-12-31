<script setup lang="ts">
import { computed } from 'vue'
import BarisVariasi from './BarisVariasi.vue'
import CatatanWaktu from './CatatanWaktu.vue'
import IkonLabel from './IkonLabel.vue'
import { INFO_LABEL, LABEL_BURUK } from '@/lib/analisa/label'
import { NAMA_BUAH } from '@/lib/catur/papan'
import { jamRapi, lamaRapi, nomorLangkah, persen } from '@/lib/format'
import { usePartai } from '@/stores/partai'

const s = usePartai()
const h = computed(() => s.sekarang)
const buruk = computed(() => !!h.value && LABEL_BURUK.includes(h.value.label))
const milikku = computed(() => !!h.value && s.burukUntukku(h.value))
/** Jawaban untuk kesalahanmu sendiri disembunyikan dulu, supaya sempat mencari. */
const terbuka = computed(() => !milikku.value || s.jawabanDibuka.has(s.ply))
const sebab = computed(() => (h.value ? s.sebabWaktuUntuk(h.value) : null))
const penjelasan = computed(() => (h.value ? s.penjelasanUntuk(h.value) : []))
const variasi = computed(() => (buruk.value && terbuka.value ? s.variasiTerbaik(s.ply) : []))
</script>

<template>
  <section class="kartu" aria-live="polite">
    <template v-if="!h">
      <h2>Posisi awal</h2>
      <p v-if="s.laporan?.pembukaan?.nama">Pembukaan: <strong>{{ s.laporan.pembukaan.nama }}</strong> ({{ s.laporan.pembukaan.eco }})</p>
      <p class="redup">Pakai tombol di bawah papan atau panah kiri dan kanan di keyboard untuk menyusuri partai. Kamu juga bisa menggerakkan buah untuk mencoba langkah sendiri.</p>
    </template>

    <template v-else>
      <header>
        <IkonLabel :label="h.label" besar />
        <h2>{{ nomorLangkah(h.langkah) }} {{ h.langkah.san }}</h2>
        <span class="nama">{{ INFO_LABEL[h.label].nama }}</span>
      </header>
      <p v-if="buruk" class="angka">
        {{ h.langkah.warna === s.aku ? 'Peluang menangmu' : 'Peluang menang lawan' }} turun dari
        <strong>{{ persen(h.menangSebelum) }}</strong> ke <strong>{{ persen(h.menangSesudah) }}</strong>.
      </p>
      <p v-else-if="h.pengorbanan">
        {{ h.langkah.warna === s.aku ? 'Kamu' : 'Lawan' }} mengorbankan {{ NAMA_BUAH[h.pengorbanan.buah] }} di
        {{ h.pengorbanan.petak }}, dan posisinya tetap baik.
      </p>
      <p v-else>{{ INFO_LABEL[h.label].arti }}.</p>

      <p v-if="h.langkah.pikir !== undefined && h.langkah.sisa !== undefined && !sebab" class="redup angka">
        Berpikir {{ lamaRapi(h.langkah.pikir) }}, sisa waktu {{ jamRapi(h.langkah.sisa) }}.
      </p>
      <CatatanWaktu v-if="sebab" :langkah="h.langkah" :sebab="sebab" />

      <template v-if="buruk">
        <p v-for="p in penjelasan" :key="p.id">
          <strong>{{ p.judul }}.</strong> {{ p.teks }}
          <template v-if="terbuka && p.rincian"> {{ p.rincian }}</template>
        </p>
        <p v-if="!penjelasan.length" class="redup">
          Tidak ada pola sederhana yang cocok di sini.
          {{ terbuka ? 'Pelajari variasi terbaiknya:' : 'Coba cari sendiri, atau lihat langkah terbaiknya.' }}
        </p>
        <div v-if="terbuka && variasi.length" class="jawaban">
          <p>Langkah terbaik: <strong>{{ variasi[0]!.san }}</strong></p>
          <BarisVariasi :langkah="variasi" :aktif="s.pratinjau?.indeks ?? 0" @pilih="s.lihatVariasi(s.ply, $event)" />
        </div>
        <div v-if="milikku" class="aksi">
          <button class="tombol utama" type="button" @click="s.mulaiCoba(s.ply)">Coba cari langkah yang lebih baik</button>
          <button v-if="!terbuka" class="tombol polos" type="button" @click="s.bukaJawaban(s.ply)">Lihat jawaban</button>
        </div>
      </template>
    </template>
  </section>
</template>

<style scoped>
.kartu {
  display: grid;
  gap: 0.55rem;
  align-content: start;
}
header {
  display: flex;
  align-items: center;
  gap: 0.6rem;
}
h2 {
  font-size: 1.35rem;
}
.nama {
  font-weight: 600;
  color: var(--tinta-2);
}
.jawaban {
  padding: 0.55rem 0.7rem;
  border-left: 3px solid var(--pena);
  background: var(--kertas-2);
}
.aksi {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
}
</style>
