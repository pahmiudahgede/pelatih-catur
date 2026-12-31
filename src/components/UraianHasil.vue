<script setup lang="ts">
import { computed } from 'vue'
import AsistenBicara from './AsistenBicara.vue'
import IkonLabel from './IkonLabel.vue'
import { INFO_LABEL } from '@/lib/analisa/label'
import { komentarCoba } from '@/lib/asisten/komentar'
import type { HasilCoba } from '@/lib/latihan/nilai'

const props = defineProps<{ hasil: HasilCoba; terbaik?: { san: string; lan: string }; benih: string }>()
const JUDUL = { tepat: 'Tepat!', lumayan: 'Boleh juga', kurang: 'Belum ketemu' } as const
const komentar = computed(() => komentarCoba(props.hasil, props.terbaik?.lan, props.benih))
</script>

<template>
  <AsistenBicara :suasana="komentar.suasana">
    <header>
      <IkonLabel :label="hasil.label" />
      <h2>{{ JUDUL[hasil.putusan] }}</h2>
      <span class="nama">{{ hasil.langkah.san }}, {{ INFO_LABEL[hasil.label].nama }}</span>
    </header>
    <p v-for="(k, i) in komentar.kalimat" :key="i">{{ k }}</p>
  </AsistenBicara>
</template>

<style scoped>
header {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.2rem 0.5rem;
}
h2 {
  font-size: 1.15rem;
}
.nama {
  font-weight: 600;
  color: var(--tinta-2);
}
</style>
