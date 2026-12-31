<script setup lang="ts">
import { computed } from 'vue'
import AsistenBicara from './AsistenBicara.vue'
import BarisVariasi from './BarisVariasi.vue'
import IkonLabel from './IkonLabel.vue'
import { INFO_LABEL } from '@/lib/analisa/label'
import { teksSkor } from '@/lib/analisa/peluang'
import { ucapkan } from '@/lib/asisten/bicara'
import { komentarLangkah } from '@/lib/asisten/komentar'
import { useJelajah } from '@/stores/jelajah'
import { usePartai } from '@/stores/partai'

const j = useJelajah()
const s = usePartai()
const n = computed(() => j.nilaiTerakhir(s.aku))
/** Komentar yang sama dengan partai asli, tanpa catatan waktu. */
const komentar = computed(() =>
  n.value
    ? komentarLangkah(n.value.hasil, undefined, n.value.penjelasan, null, { benih: j.fen, aku: s.aku })
    : null,
)
const rincian = computed(() =>
  n.value && j.terakhir?.color === s.aku ? n.value.penjelasan.flatMap((p) => p.rincian ?? []) : [],
)
const skor = computed(() => j.evalSekarang?.variasi[0]?.skor)
</script>

<template>
  <section class="jelajah" aria-live="polite">
    <h2>Mencoba langkahmu sendiri</h2>
    <BarisVariasi :langkah="j.langkah" :aktif="j.indeks" @pilih="j.ke" />

    <AsistenBicara v-if="komentar" :suasana="komentar.suasana">
      <p class="nilai">
        <IkonLabel :label="n!.label" />
        <strong>{{ j.terakhir!.san }}</strong> {{ INFO_LABEL[n!.label].nama }}
        <span v-if="skor" class="skor angka">{{ teksSkor(skor) }}</span>
      </p>
      <p v-for="(k, i) in komentar.kalimat" :key="i">{{ k }}</p>
    </AsistenBicara>
    <p v-else-if="j.galat" class="galat">{{ j.galat }}</p>
    <AsistenBicara v-else suasana="mikir">
      <p v-if="j.menilai && j.terakhir">{{ ucapkan('coba-menilai', { langkah: j.terakhir.san }, j.fen) }}</p>
      <p v-else>{{ ucapkan('jelajah-awal', {}, j.fen) }}</p>
    </AsistenBicara>
    <p v-for="r in rincian" :key="r" class="redup">{{ r }}</p>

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
.skor {
  margin-left: auto;
  font-weight: 700;
}
.aksi {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
}
</style>
