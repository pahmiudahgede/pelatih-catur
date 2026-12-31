<script setup lang="ts">
import IkonLabel from './IkonLabel.vue'
import { INFO_LABEL } from '@/lib/analisa/label'
import type { HasilCoba } from '@/lib/latihan/nilai'

defineProps<{ hasil: HasilCoba; terbaik?: { san: string; lan: string } }>()
const JUDUL = { tepat: 'Tepat!', lumayan: 'Boleh juga', kurang: 'Belum ketemu' } as const
</script>

<template>
  <header>
    <IkonLabel :label="hasil.label" besar />
    <h2>{{ JUDUL[hasil.putusan] }}</h2>
  </header>
  <p>
    <strong>{{ hasil.langkah.san }}</strong> dinilai {{ INFO_LABEL[hasil.label].nama }}.
    <template v-if="hasil.putusan === 'tepat' && hasil.langkah.uci !== terbaik?.lan">
      Kekuatannya setara dengan pilihan engine, {{ terbaik?.san }}.
    </template>
    <template v-else-if="hasil.putusan === 'lumayan'">Ini sudah aman, tapi masih ada yang lebih kuat.</template>
    <template v-else-if="hasil.putusan === 'kurang'">
      {{ hasil.lebihBaik ? 'Sudah lebih baik dari langkah di partai, tapi masih ada yang lebih kuat.' : 'Ada langkah yang jauh lebih kuat.' }}
    </template>
  </p>
  <!-- Alasan yang punya rincian membocorkan jawaban, jadi tidak ditampilkan di sini. -->
  <p v-for="p in hasil.penjelasan.filter((x) => !x.rincian)" :key="p.id"><strong>{{ p.judul }}.</strong> {{ p.teks }}</p>
</template>

<style scoped>
header {
  display: flex;
  align-items: center;
  gap: 0.6rem;
}
h2 {
  font-size: 1.35rem;
}
</style>
