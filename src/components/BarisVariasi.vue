<script setup lang="ts">
import type { Move } from 'chess.js'

defineProps<{ langkah: Move[]; aktif: number }>()
const emit = defineEmits<{ pilih: [indeks: number] }>()

const awalan = (m: Move, i: number) => {
  const no = m.before.split(' ')[5]
  return m.color === 'w' ? `${no}.` : i === 0 ? `${no}…` : ''
}
</script>

<template>
  <p class="variasi">
    <button
      v-for="(m, i) in langkah"
      :key="i"
      type="button"
      :aria-pressed="aktif === i + 1"
      @click="emit('pilih', i + 1)"
    ><span class="redup">{{ awalan(m, i) }}</span> {{ m.san }}</button>
  </p>
</template>

<style scoped>
.variasi {
  display: flex;
  flex-wrap: wrap;
  gap: 0.15rem;
}
button {
  min-height: 30px;
  padding: 0.1rem 0.4rem;
  border: 0;
  border-radius: var(--lengkung-kecil);
  background: none;
  font-weight: 600;
  cursor: pointer;
}
button:hover {
  background: var(--pena-lembut);
}
button[aria-pressed='true'] {
  background: var(--pena);
  color: var(--pena-teks);
}
button[aria-pressed='true'] .redup {
  color: inherit;
}
</style>
