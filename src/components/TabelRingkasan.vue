<script setup lang="ts">
import IkonLabel from './IkonLabel.vue'
import { INFO_LABEL } from '@/lib/analisa/label'
import type { Laporan } from '@/lib/analisa/laporan'
import { akurasiRapi, NAMA_WARNA } from '@/lib/format'
import { LABEL, type Label, type Partai, type Warna } from '@/lib/tipe'

defineProps<{ partai: Partai; laporan: Laporan; aku: Warna }>()
const emit = defineEmits<{ lompat: [warna: Warna, label: Label] }>()
const SISI = ['w', 'b'] as const
</script>

<template>
  <table>
    <thead>
      <tr>
        <td />
        <th v-for="w in SISI" :key="w" scope="col">
          {{ w === 'w' ? partai.putih : partai.hitam }}
          <small class="redup">{{ NAMA_WARNA[w] }}{{ w === aku ? ' (kamu)' : '' }}</small>
        </th>
      </tr>
    </thead>
    <tbody>
      <tr class="akurasi">
        <th scope="row">Akurasi</th>
        <td v-for="w in SISI" :key="w" class="angka">{{ akurasiRapi(laporan.akurasi[w]) }}</td>
      </tr>
      <tr v-for="l in LABEL" :key="l">
        <th scope="row" :title="INFO_LABEL[l].arti"><IkonLabel :label="l" /> {{ INFO_LABEL[l].nama }}</th>
        <td v-for="w in SISI" :key="w" class="angka">
          <button
            v-if="laporan.jumlah[w][l]"
            type="button"
            :aria-label="`${laporan.jumlah[w][l]} ${INFO_LABEL[l].nama} ${NAMA_WARNA[w]}, lompat ke posisinya`"
            @click="emit('lompat', w, l)"
          >{{ laporan.jumlah[w][l] }}</button>
          <span v-else class="redup">0</span>
        </td>
      </tr>
    </tbody>
  </table>
  <p class="redup catatan">Klik angkanya untuk lompat ke posisi itu. Klik lagi untuk posisi berikutnya.</p>
</template>

<style scoped>
table {
  width: 100%;
  border-collapse: collapse;
  table-layout: fixed;
}
tr + tr,
tbody tr:first-child {
  border-top: 1px solid var(--garis);
}
th,
td {
  padding: 0.3rem 0.25rem;
  text-align: center;
  font-weight: 600;
}
thead th {
  overflow-wrap: anywhere;
  vertical-align: top;
  line-height: 1.25;
}
small {
  display: block;
  font-weight: 400;
}
tbody th {
  text-align: left;
  font-weight: 500;
}
tbody th .ikon {
  margin-right: 0.35rem;
}
.akurasi td {
  font-size: 1.6rem;
  font-weight: 700;
}
button {
  min-width: 2.75rem;
  min-height: 30px;
  border: 0;
  border-radius: var(--lengkung-kecil);
  background: var(--pena-lembut);
  color: var(--pena);
  font-weight: 700;
  cursor: pointer;
}
button:hover {
  background: var(--pena);
  color: var(--pena-teks);
}
.catatan {
  margin-top: 0.75rem;
  font-size: 0.88rem;
}
</style>
