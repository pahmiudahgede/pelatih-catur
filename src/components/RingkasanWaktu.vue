<script setup lang="ts">
import type { RingkasanWaktu } from '@/lib/analisa/waktu'
import { lamaRapi } from '@/lib/format'

defineProps<{ waktu: RingkasanWaktu }>()
</script>

<template>
  <section>
    <h3>Waktu berpikirmu</h3>
    <dl class="angka">
      <dt>Biasanya</dt><dd>{{ lamaRapi(waktu.biasa) }} per langkah</dd>
      <template v-if="waktu.saatSalah !== null">
        <dt>Saat salah langkah</dt><dd>{{ lamaRapi(waktu.saatSalah) }}</dd>
        <dt>Terburu-buru</dt><dd>{{ waktu.terburu }} dari {{ waktu.jumlahSalah }} kesalahan</dd>
        <dt>Kepepet waktu</dt><dd>{{ waktu.kepepet }} dari {{ waktu.jumlahSalah }} kesalahan</dd>
      </template>
    </dl>
    <p class="redup">Nilai tengah, tanpa langkah buku. Kesalahan di sini berarti Kesalahan dan Blunder.</p>
  </section>
</template>

<style scoped>
section {
  margin-top: 1.25rem;
  padding-top: 0.9rem;
  border-top: 1px solid var(--garis);
}
h3 {
  font-size: 1.05rem;
}
dl {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 0.2rem 1rem;
  margin: 0.5rem 0;
}
dt {
  color: var(--tinta-2);
}
dd {
  margin: 0;
  font-weight: 600;
}
p {
  font-size: 0.85rem;
}
</style>
