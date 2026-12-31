<script setup lang="ts">
import { computed } from 'vue'
import BarisVariasi from './BarisVariasi.vue'
import IkonLabel from './IkonLabel.vue'
import { INFO_LABEL } from '@/lib/analisa/label'
import { teksSkor } from '@/lib/analisa/peluang'
import { useJelajah } from '@/stores/jelajah'
import { usePartai } from '@/stores/partai'

const j = useJelajah()
const s = usePartai()
const n = computed(() => j.nilaiTerakhir(s.aku))
const skor = computed(() => j.evalSekarang?.variasi[0]?.skor)
</script>

<template>
  <section class="jelajah" aria-live="polite">
    <h2>Mencoba langkahmu sendiri</h2>
    <BarisVariasi :langkah="j.langkah" :aktif="j.indeks" @pilih="j.ke" />

    <p v-if="n && j.terakhir" class="nilai">
      <IkonLabel :label="n.label" />
      <strong>{{ j.terakhir.san }}</strong> {{ INFO_LABEL[n.label].nama }}
      <span v-if="skor" class="redup angka">{{ teksSkor(skor) }}</span>
    </p>
    <p v-else-if="j.galat" class="galat">{{ j.galat }}</p>
    <p v-else-if="j.menilai" class="redup">Menilai {{ j.terakhir?.san }}…</p>
    <p v-else class="redup">Posisi awal percobaan. Gerakkan buah untuk mencoba langkah lain.</p>

    <p v-for="p in n?.penjelasan ?? []" :key="p.id">
      <strong>{{ p.judul }}.</strong> {{ p.teks }}<template v-if="p.rincian"> {{ p.rincian }}</template>
    </p>

    <p v-if="j.selesai"><strong>Partai berakhir di posisi ini.</strong></p>
    <p v-else-if="j.saran" class="redup">Langkah terkuat berikutnya: <strong>{{ j.saran.san }}</strong></p>

    <div class="aksi">
      <button class="tombol utama" type="button" @click="j.tutup()">Kembali ke partai</button>
      <button v-if="j.saran" class="tombol" type="button" @click="j.mainkan(j.saran.lan)">Jalankan {{ j.saran.san }}</button>
      <button v-if="j.galat" class="tombol" type="button" @click="j.perbarui()">Nilai ulang</button>
    </div>
  </section>
</template>

<style scoped>
.jelajah {
  display: grid;
  gap: 0.55rem;
  align-content: start;
}
h2 {
  font-size: 1.25rem;
}
.nilai {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.45rem;
}
.aksi {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
}
</style>
