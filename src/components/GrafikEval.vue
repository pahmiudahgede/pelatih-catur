<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, useTemplateRef } from 'vue'
import { INFO_LABEL } from '@/lib/analisa/label'
import type { Laporan } from '@/lib/analisa/laporan'
import { teksSkor } from '@/lib/analisa/peluang'
import { nomorLangkah } from '@/lib/format'

const props = defineProps<{ laporan: Laporan; ply: number; momen: Set<number> }>()
const emit = defineEmits<{ pilih: [ply: number] }>()

const TINGGI = 84
const kotak = useTemplateRef('kotak')
const lebar = ref(600)
const arah = ref<number | null>(null)
let pengamat: ResizeObserver
onMounted(() => {
  pengamat = new ResizeObserver(([e]) => (lebar.value = Math.max(100, e!.contentRect.width)))
  pengamat.observe(kotak.value!)
})
onBeforeUnmount(() => pengamat.disconnect())

const n = computed(() => props.laporan.menangPutih.length - 1)
const x = (i: number) => (i / Math.max(1, n.value)) * lebar.value
const y = (w: number) => TINGGI - (w / 100) * TINGGI
const titik = computed(() => props.laporan.menangPutih.map((w, i) => `${x(i).toFixed(1)},${y(w).toFixed(1)}`))

function dariKursor(e: PointerEvent) {
  const r = kotak.value!.getBoundingClientRect()
  return Math.min(n.value, Math.max(0, Math.round(((e.clientX - r.left) / r.width) * n.value)))
}
const keterangan = computed(() => {
  const i = arah.value
  if (i === null) return null
  const h = props.laporan.hasil[i - 1]
  return {
    judul: h ? `${nomorLangkah(h.langkah)} ${h.langkah.san}` : 'Posisi awal',
    isi: `${h ? `${INFO_LABEL[h.label].nama}, ${teksSkor(h.skorSesudah)}. ` : ''}Peluang Putih ${Math.round(props.laporan.menangPutih[i]!)}%`,
    kiri: Math.min(Math.max(x(i), 90), lebar.value - 90),
  }
})
</script>

<template>
  <figure>
    <figcaption>
      <span>Peluang menang Putih</span>
      <span class="legenda"><i class="tanda" /> momen terpentingmu</span>
    </figcaption>
    <div
      ref="kotak"
      class="grafik"
      @pointermove="arah = dariKursor($event)"
      @pointerleave="arah = null"
      @click="emit('pilih', dariKursor($event as PointerEvent))"
    >
      <svg :viewBox="`0 0 ${lebar} ${TINGGI}`" :height="TINGGI" width="100%" role="img" aria-label="Grafik peluang menang Putih sepanjang partai. Rincian angkanya ada di tab Langkah.">
        <rect :width="lebar" :height="TINGGI" class="hitam" />
        <polygon :points="`0,${TINGGI} ${titik.join(' ')} ${lebar},${TINGGI}`" class="putih" />
        <line x1="0" :x2="lebar" :y1="TINGGI / 2" :y2="TINGGI / 2" class="tengah" />
        <rect v-for="p in momen" :key="p" :x="x(p) - 4" y="0" width="8" :height="TINGGI" class="stabilo" />
        <polyline :points="titik.join(' ')" class="garis" />
        <line v-if="arah !== null" :x1="x(arah)" :x2="x(arah)" y1="0" :y2="TINGGI" class="kursor" />
        <circle :cx="x(ply)" :cy="y(laporan.menangPutih[ply] ?? 50)" r="5" class="posisi" />
      </svg>
      <div v-if="keterangan" class="info" :style="{ left: `${keterangan.kiri}px` }">
        <strong>{{ keterangan.judul }}</strong> {{ keterangan.isi }}
      </div>
    </div>
  </figure>
</template>

<style scoped>
figure {
  margin: 0;
}
figcaption {
  display: flex;
  justify-content: space-between;
  font-size: 0.82rem;
  color: var(--tinta-2);
  margin-bottom: 0.2rem;
}
.legenda {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
}
.tanda {
  width: 8px;
  height: 14px;
  background: var(--stabilo);
  border-radius: 1px;
}
.grafik {
  position: relative;
  cursor: pointer;
  touch-action: pan-y;
}
svg {
  display: block;
  border-radius: 4px;
}
.hitam { fill: var(--sisi-hitam); }
.putih { fill: var(--sisi-putih); }
.tengah { stroke: #8391b0; stroke-width: 1; }
.garis { fill: none; stroke: #5b6fd8; stroke-width: 2; stroke-linejoin: round; }
.stabilo { fill: var(--stabilo); opacity: 0.85; }
.kursor { stroke: #5b6fd8; stroke-width: 1; }
.posisi { fill: #5b6fd8; stroke: #fff; stroke-width: 2; }
.info {
  position: absolute;
  bottom: calc(100% + 4px);
  transform: translateX(-50%);
  width: max-content;
  max-width: 180px;
  padding: 0.35rem 0.55rem;
  border-radius: var(--lengkung-kecil);
  background: var(--tinta);
  color: var(--kertas);
  font-size: 0.8rem;
  line-height: 1.35;
  pointer-events: none;
  z-index: 5;
}
.info strong {
  display: block;
}
</style>
