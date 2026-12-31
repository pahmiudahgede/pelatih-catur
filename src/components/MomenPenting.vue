<script setup lang="ts">
import { computed } from 'vue'
import CatatanWaktu from './CatatanWaktu.vue'
import IkonLabel from './IkonLabel.vue'
import { INFO_LABEL } from '@/lib/analisa/label'
import { nomorLangkah, persen } from '@/lib/format'
import { usePartai } from '@/stores/partai'

const s = usePartai()
const daftar = computed(() => s.momen.map((h) => ({ h, alasan: s.penjelasanUntuk(h)[0], sebab: s.sebabWaktuUntuk(h) })))
</script>

<template>
  <p v-if="!daftar.length">
    Tidak ada langkahmu yang menurunkan peluang menang lebih dari 5%. Mainmu rapi! Cek tab Ringkasan untuk melihat langkah terbaikmu.
  </p>
  <template v-else>
    <p class="redup pengantar">Diurutkan dari yang paling merugikan.</p>
    <ol>
      <li v-for="{ h, alasan, sebab } in daftar" :key="h.langkah.ply" :class="{ aktif: s.ply === h.langkah.ply }">
        <button class="isi" type="button" @click="s.lompat(h.langkah.ply)">
          <span class="judul">
            <IkonLabel :label="h.label" />
            <mark>{{ nomorLangkah(h.langkah) }} {{ h.langkah.san }}</mark>
            <span class="redup">{{ INFO_LABEL[h.label].nama }}</span>
            <span class="turun angka">{{ persen(h.menangSebelum) }} ke {{ persen(h.menangSesudah) }}</span>
          </span>
          <span v-if="alasan">{{ alasan.teks }}</span>
          <span v-else class="redup">Tidak ada pola sederhana yang cocok. Coba cari sendiri langkah yang lebih kuat.</span>
        </button>
        <CatatanWaktu v-if="sebab" :langkah="h.langkah" :sebab="sebab" />
        <button class="tombol" type="button" @click="s.mulaiCoba(h.langkah.ply)">Coba cari langkah yang lebih baik</button>
      </li>
    </ol>
  </template>
</template>

<style scoped>
.pengantar {
  margin-bottom: 0.5rem;
  font-size: 0.9rem;
}
ol {
  margin: 0;
  padding: 0;
  list-style: none;
}
li {
  display: grid;
  justify-items: start;
  gap: 0.5rem;
  padding: 0.8rem 0.6rem;
  border-top: 1px solid var(--garis);
}
li.aktif {
  background: var(--kertas-2);
  box-shadow: inset 3px 0 var(--stabilo);
}
.isi {
  display: grid;
  gap: 0.35rem;
  width: 100%;
  padding: 0;
  border: 0;
  background: none;
  text-align: left;
  cursor: pointer;
}
.judul {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.5rem;
}
mark {
  padding: 0 0.35em;
  font-weight: 700;
  font-size: 1.1rem;
  color: var(--stabilo-tinta);
  background: linear-gradient(100deg, transparent 1%, var(--stabilo) 4% 96%, transparent 99%) 0 60% / 100% 88% no-repeat;
}
.turun {
  margin-left: auto;
  font-weight: 700;
}
</style>
