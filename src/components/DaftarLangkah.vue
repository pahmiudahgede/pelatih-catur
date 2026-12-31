<script setup lang="ts">
import { computed, nextTick, useTemplateRef, watch } from 'vue'
import IkonLabel from './IkonLabel.vue'
import type { Laporan } from '@/lib/analisa/laporan'
import { teksSkor } from '@/lib/analisa/peluang'
import type { Langkah, Partai } from '@/lib/tipe'

const props = defineProps<{ partai: Partai; laporan: Laporan | null; ply: number; momen: Set<number> }>()
const emit = defineEmits<{ pilih: [ply: number] }>()

const baris = computed(() => {
  const hasil: { no: string; w?: Langkah; b?: Langkah }[] = []
  for (const l of props.partai.langkah) {
    const no = l.fenSebelum.split(' ')[5]!
    if (l.warna === 'w' || !hasil.length) hasil.push({ no })
    hasil.at(-1)![l.warna] = l
  }
  return hasil
})

const daftar = useTemplateRef('daftar')
watch(
  () => props.ply,
  async () => {
    await nextTick()
    // Gulir hanya di dalam daftar, jangan sampai halamannya ikut meloncat.
    const wadah = daftar.value
    const aktif = wadah?.querySelector<HTMLElement>('[aria-current]')
    if (!wadah || !aktif) return
    const w = wadah.getBoundingClientRect()
    const a = aktif.getBoundingClientRect()
    if (a.top < w.top || a.bottom > w.bottom) wadah.scrollTop += a.top - w.top - w.height / 2
  },
  { immediate: true },
)
</script>

<template>
  <ol ref="daftar" class="lembar">
    <li v-for="b in baris" :key="b.no">
      <span class="no angka">{{ b.no }}</span>
      <template v-for="l in [b.w, b.b]" :key="l?.ply ?? 'kosong'">
        <button
          v-if="l"
          type="button"
          :class="{ stabilo: momen.has(l.ply) }"
          :aria-current="l.ply === ply ? 'true' : undefined"
          @click="emit('pilih', l.ply)"
        >
          <IkonLabel v-if="laporan" :label="laporan.hasil[l.ply - 1]!.label" />
          <span class="san">{{ l.san }}</span>
          <span v-if="laporan" class="skor angka">{{ teksSkor(laporan.hasil[l.ply - 1]!.skorSesudah) }}</span>
        </button>
        <span v-else />
      </template>
    </li>
  </ol>
</template>

<style scoped>
.lembar {
  position: relative;
  margin: 0;
  padding: 0;
  list-style: none;
  overflow-y: auto;
  height: 100%;
}
li {
  display: grid;
  grid-template-columns: 2.4rem 1fr 1fr;
  align-items: stretch;
  border-bottom: 1px solid var(--garis);
}
.no {
  display: grid;
  place-items: center;
  color: var(--tinta-2);
  font-size: 0.85rem;
}
button {
  display: flex;
  align-items: center;
  gap: 0.45rem;
  min-height: 36px;
  padding: 0.2rem 0.5rem;
  border: 0;
  border-left: 1px solid var(--garis);
  background: none;
  text-align: left;
  cursor: pointer;
}
button:hover {
  background: var(--kertas-2);
}
button:focus-visible {
  outline-offset: -3px;
}
button[aria-current] {
  background: var(--pena-lembut);
  box-shadow: inset 3px 0 var(--pena);
}
.san {
  font-weight: 600;
}
.stabilo .san {
  padding: 0 0.3em;
  margin: 0 -0.3em;
  color: var(--stabilo-tinta);
  /* Goresan stabilo: ujungnya sedikit miring, tidak menutup penuh tinggi huruf. */
  background: linear-gradient(100deg, transparent 2%, var(--stabilo) 5% 95%, transparent 98%) 0 60% / 100% 82% no-repeat;
}
:root[data-tema='gelap'] .stabilo .san {
  background-size: 100% 96%;
}
.skor {
  margin-left: auto;
  font-size: 0.8rem;
  color: var(--tinta-2);
}
</style>
