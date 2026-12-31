<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, useTemplateRef } from 'vue'
import { tanggalRapi } from '@/lib/format'
import type { Rapor } from '@/lib/rapor/rapor'

const props = defineProps<{ tren: Rapor['tren'] }>()
const emit = defineEmits<{ pilih: [id: string] }>()

const TINGGI = 180
const TEPI = { kiri: 34, kanan: 10, atas: 10, bawah: 8 }
/** Garis tebal adalah rata-rata partai ini dan beberapa partai sebelumnya. */
const LEBAR_RATA = 5

const kotak = useTemplateRef('kotak')
const lebar = ref(600)
const arah = ref<number | null>(null)
let pengamat: ResizeObserver
onMounted(() => {
  pengamat = new ResizeObserver(([e]) => (lebar.value = Math.max(200, e!.contentRect.width)))
  pengamat.observe(kotak.value!)
})
onBeforeUnmount(() => pengamat.disconnect())

const n = computed(() => props.tren.length)
const bawah = computed(() => Math.max(0, Math.floor((Math.min(...props.tren.map((t) => t.akurasi)) - 5) / 20) * 20))
const x = (i: number) => TEPI.kiri + (n.value < 2 ? 0.5 : i / (n.value - 1)) * (lebar.value - TEPI.kiri - TEPI.kanan)
const y = (a: number) => TEPI.atas + ((100 - a) / (100 - bawah.value)) * (TINGGI - TEPI.atas - TEPI.bawah)
const garisBantu = computed(() => {
  const jarak = bawah.value >= 60 ? 10 : 20
  return Array.from({ length: (100 - bawah.value) / jarak + 1 }, (_, i) => bawah.value + i * jarak)
})
const rata = computed(() =>
  props.tren.map((_, i) => {
    const xs = props.tren.slice(Math.max(0, i - LEBAR_RATA + 1), i + 1)
    return xs.reduce((s, t) => s + t.akurasi, 0) / xs.length
  }),
)
const garis = computed(() =>
  rata.value.map((a, i) => [a, i] as const).slice(LEBAR_RATA - 1).map(([a, i]) => `${x(i).toFixed(1)},${y(a).toFixed(1)}`).join(' '),
)

function dariKursor(e: MouseEvent) {
  const r = kotak.value!.getBoundingClientRect()
  const p = (e.clientX - r.left - TEPI.kiri) / (lebar.value - TEPI.kiri - TEPI.kanan)
  return Math.min(n.value - 1, Math.max(0, Math.round(p * (n.value - 1))))
}
function tekan(e: KeyboardEvent) {
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    e.preventDefault()
    const i = arah.value ?? n.value
    arah.value = Math.min(n.value - 1, Math.max(0, i + (e.key === 'ArrowLeft' ? -1 : 1)))
  } else if (e.key === 'Enter' && arah.value !== null) emit('pilih', props.tren[arah.value]!.id)
}
const info = computed(() => {
  if (arah.value === null || !props.tren[arah.value]) return null
  return { ...props.tren[arah.value]!, kiri: Math.min(Math.max(x(arah.value), 80), lebar.value - 80) }
})
</script>

<template>
  <figure>
    <div
      ref="kotak"
      class="grafik"
      tabindex="0"
      role="group"
      :aria-label="`Akurasi ${n} partai, dari yang terlama. Pakai panah kiri dan kanan untuk membaca tiap partai, Enter untuk membukanya.`"
      @pointermove="arah = dariKursor($event)"
      @pointerleave="arah = null"
      @blur="arah = null"
      @keydown="tekan"
      @click="emit('pilih', tren[dariKursor($event)]!.id)"
    >
      <svg :viewBox="`0 0 ${lebar} ${TINGGI}`" :height="TINGGI" width="100%" aria-hidden="true">
        <g v-for="g in garisBantu" :key="g">
          <line :x1="TEPI.kiri" :x2="lebar - TEPI.kanan" :y1="y(g)" :y2="y(g)" class="bantu" />
          <text :x="TEPI.kiri - 8" :y="y(g) + 4" text-anchor="end">{{ g }}</text>
        </g>
        <circle v-for="(t, i) in tren" :key="t.id" :cx="x(i)" :cy="y(t.akurasi)" r="4" class="titik" />
        <polyline v-if="n >= LEBAR_RATA + 1" :points="garis" class="garis" />
        <template v-if="info && arah !== null">
          <line :x1="x(arah)" :x2="x(arah)" :y1="TEPI.atas" :y2="TINGGI - TEPI.bawah" class="kursor" />
          <circle :cx="x(arah)" :cy="y(info.akurasi)" r="6" class="aktif" />
        </template>
      </svg>
      <div v-if="info" class="info" :style="{ left: `${info.kiri}px` }" aria-live="polite">
        <strong>{{ info.akurasi.toFixed(1) }}</strong> lawan {{ info.lawan }}<template v-if="info.tanggal">, {{ tanggalRapi(info.tanggal) }}</template>
      </div>
    </div>
    <figcaption class="redup">
      Tiap titik satu partai, dari yang terlama ke terbaru.<template v-if="n >= LEBAR_RATA + 1"> Garisnya rata-rata {{ LEBAR_RATA }} partai.</template> Klik untuk membuka partainya.
    </figcaption>
  </figure>
</template>

<style scoped>
figure {
  margin: 0;
}
.grafik {
  position: relative;
  cursor: pointer;
  touch-action: pan-y;
}
svg {
  display: block;
}
text {
  fill: var(--tinta-2);
  font-size: 12px;
  font-variant-numeric: tabular-nums;
}
.bantu { stroke: var(--garis); stroke-width: 1; }
.titik { fill: var(--pena); opacity: 0.35; }
.garis { fill: none; stroke: var(--pena); stroke-width: 2.5; stroke-linejoin: round; stroke-linecap: round; }
.kursor { stroke: var(--tinta-2); stroke-width: 1; }
.aktif { fill: var(--pena); stroke: var(--kertas); stroke-width: 2; }
.info {
  position: absolute;
  bottom: calc(100% - 4px);
  transform: translateX(-50%);
  width: max-content;
  max-width: 160px;
  padding: 0.35rem 0.55rem;
  border-radius: var(--lengkung-kecil);
  background: var(--tinta);
  color: var(--kertas);
  font-size: 0.8rem;
  line-height: 1.35;
  overflow-wrap: anywhere;
  pointer-events: none;
  z-index: 5;
}
.info strong {
  display: block;
  font-size: 1rem;
}
figcaption {
  margin-top: 0.4rem;
  font-size: 0.88rem;
}
</style>
