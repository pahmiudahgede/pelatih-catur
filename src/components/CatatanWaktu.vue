<script setup lang="ts">
import type { SebabWaktu } from '@/lib/analisa/waktu'
import { jamRapi, lamaRapi } from '@/lib/format'
import type { Langkah } from '@/lib/tipe'

defineProps<{ langkah: Langkah; sebab: SebabWaktu }>()
</script>

<template>
  <p class="waktu angka">
    <svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="11" r="7" /><path d="M10 7v4l2.500 1.500M8 2h4" /></svg>
    <span v-if="sebab === 'terburu'">
      <strong>Terburu-buru.</strong> Kamu cuma berpikir {{ lamaRapi(langkah.pikir!) }}, padahal waktumu masih {{ jamRapi(langkah.sisa!) }}.
    </span>
    <span v-else-if="sebab === 'kepepet'">
      <strong>Kepepet waktu.</strong> Saat itu waktumu tinggal {{ jamRapi(langkah.sisa! + langkah.pikir!) }}, jadi mungkin ini bukan soal pemahaman.
    </span>
    <span v-else>
      <strong>Posisi yang sulit.</strong> Kamu berpikir {{ lamaRapi(langkah.pikir!) }}, jauh lebih lama dari biasanya.
    </span>
  </p>
</template>

<style scoped>
.waktu {
  display: flex;
  gap: 0.5rem;
  align-items: flex-start;
}
svg {
  flex: none;
  width: 20px;
  height: 20px;
  margin-top: 0.15rem;
  fill: none;
  stroke: var(--tinta-2);
  stroke-width: 1.8;
  stroke-linecap: round;
  stroke-linejoin: round;
}
</style>
