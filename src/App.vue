<script setup lang="ts">
import { ref } from 'vue'
import BilahAntrean from '@/components/BilahAntrean.vue'
import DialogPengaturan from '@/components/DialogPengaturan.vue'
import { databaseTerhalang } from '@/lib/simpan/db'
import { usePengaturan } from '@/stores/pengaturan'

const atur = usePengaturan()
const pengaturanTerbuka = ref(false)
const terhalang = ref(databaseTerhalang())
window.addEventListener('database-terhalang', () => (terhalang.value = true))
</script>

<template>
  <header class="kepala">
    <RouterLink to="/" class="merek" aria-label="Pelatih Catur">
      <img src="/ikon.svg" alt="" width="28" height="28" />
      <span>Pelatih Catur</span>
    </RouterLink>
    <nav>
      <RouterLink to="/latihan" class="tombol polos">Latihan</RouterLink>
      <RouterLink to="/rapor" class="tombol polos">Rapor</RouterLink>
      <button
        class="tombol polos suara"
        type="button"
        :aria-pressed="atur.suara"
        :aria-label="atur.suara ? 'Matikan suara langkah' : 'Nyalakan suara langkah'"
        :title="atur.suara ? 'Matikan suara langkah' : 'Nyalakan suara langkah'"
        @click="atur.suara = !atur.suara"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor" />
          <path v-if="atur.suara" d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11" />
          <path v-else d="m16 9.5 5 5m0-5-5 5" />
        </svg>
      </button>
      <button class="tombol polos" type="button" @click="pengaturanTerbuka = true">Pengaturan</button>
    </nav>
  </header>
  <p v-if="terhalang" class="terhalang" role="alert">
    Aplikasi ini terbuka di tab lain dengan versi lama. Tutup tab itu, lalu muat ulang halaman ini.
  </p>
  <BilahAntrean />
  <RouterView />
  <DialogPengaturan v-model="pengaturanTerbuka" />
</template>

<style scoped>
.kepala {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 52px;
  padding: 0 clamp(0.75rem, 3vw, 1.5rem);
}
.merek {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  font-weight: 700;
  font-size: 1.1rem;
  color: var(--tinta);
  text-decoration: none;
}
.router-link-active.polos {
  text-decoration: underline;
  text-decoration-thickness: 2px;
  text-underline-offset: 6px;
}
nav {
  display: flex;
  align-items: center;
}
@media (max-width: 460px) {
  .merek span {
    display: none;
  }
}
.suara svg {
  width: 24px;
  height: 24px;
  fill: none;
  stroke: currentColor;
  stroke-width: 2;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.terhalang {
  margin: 0 clamp(0.75rem, 3vw, 1.5rem) 1rem;
  padding: 0.7rem 1rem;
  background: var(--stabilo);
  color: var(--stabilo-tinta);
  font-weight: 600;
}
</style>
