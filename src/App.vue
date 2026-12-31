<script setup lang="ts">
import { ref } from 'vue'
import BilahAntrean from '@/components/BilahAntrean.vue'
import DialogPengaturan from '@/components/DialogPengaturan.vue'
import { databaseTerhalang } from '@/lib/simpan/db'

const pengaturanTerbuka = ref(false)
const terhalang = ref(databaseTerhalang())
window.addEventListener('database-terhalang', () => (terhalang.value = true))
</script>

<template>
  <header class="kepala">
    <RouterLink to="/" class="merek">
      <img src="/ikon.svg" alt="" width="28" height="28" />
      Pelatih Catur
    </RouterLink>
    <nav>
      <RouterLink to="/latihan" class="tombol polos">Latihan</RouterLink>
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
.terhalang {
  margin: 0 clamp(0.75rem, 3vw, 1.5rem) 1rem;
  padding: 0.7rem 1rem;
  background: var(--stabilo);
  color: var(--stabilo-tinta);
  font-weight: 600;
}
</style>
