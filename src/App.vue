<script setup lang="ts">
import { ref } from 'vue'
import DialogPengaturan from '@/components/DialogPengaturan.vue'

const pengaturanTerbuka = ref(false)
</script>

<template>
  <header class="kepala">
    <RouterLink to="/" class="merek">
      <img src="/ikon.svg" alt="" width="28" height="28" />
      Pelatih Catur
    </RouterLink>
    <button class="tombol polos" type="button" @click="pengaturanTerbuka = true">Pengaturan</button>
  </header>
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
</style>
