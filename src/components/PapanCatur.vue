<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, useTemplateRef, watch } from 'vue'
import { Chessground } from '@lichess-org/chessground'
import type { Api } from '@lichess-org/chessground/api'
import type { Config } from '@lichess-org/chessground/config'
import type { DrawShape } from '@lichess-org/chessground/draw'
import type { Dests, Key } from '@lichess-org/chessground/types'
import { Chess } from 'chess.js'
import { ikonPapan } from '@/lib/ikon'
import { jenisSuara, putarSuara } from '@/lib/suara'
import type { Label, Warna } from '@/lib/tipe'
import { usePengaturan } from '@/stores/pengaturan'

export interface Panah {
  dari: string
  ke: string
  jenis: 'terbaik' | 'ancaman' | 'dimainkan'
}

const props = defineProps<{
  fen: string
  orientasi: Warna
  langkahTerakhir?: [string, string]
  panah?: Panah[]
  sorot?: string[]
  bisaJalan?: boolean
  /** Notasi langkah yang baru saja tampil di papan, untuk suaranya. */
  san?: string
  /** Ikon penilaian di pojok petak. */
  tanda?: { petak: string; label: Label }
}>()
const emit = defineEmits<{ langkah: [uci: string] }>()

const atur = usePengaturan()
const wadah = useTemplateRef('wadah')
let papan: Api | null = null
const promosi = ref<{ dari: string; ke: string } | null>(null)

const penuh = (w: Warna) => (w === 'w' ? 'white' : 'black')

const konfigurasi = computed<Config>(() => {
  const catur = new Chess(props.fen)
  const giliran = penuh(catur.turn())
  const tujuan: Dests = new Map()
  if (props.bisaJalan) {
    for (const m of catur.moves({ verbose: true })) {
      const daftar = tujuan.get(m.from) ?? []
      daftar.push(m.to)
      tujuan.set(m.from, daftar)
    }
  }
  return {
    fen: props.fen,
    orientation: penuh(props.orientasi),
    turnColor: giliran,
    check: catur.inCheck() ? giliran : false,
    lastMove: props.langkahTerakhir as Key[] | undefined,
    selected: undefined,
    movable: { free: false, color: props.bisaJalan ? giliran : undefined, dests: tujuan, showDests: true },
    draggable: { enabled: !!props.bisaJalan },
    selectable: { enabled: !!props.bisaJalan },
    highlight: { custom: new Map((props.sorot ?? []).map((p) => [p as Key, 'sorot'])) },
  }
})

const bentuk = computed<DrawShape[]>(() => [
  ...(props.panah ?? []).map((p) => ({ orig: p.dari as Key, dest: p.ke as Key, brush: p.jenis })),
  ...(props.tanda
    ? [{ orig: props.tanda.petak as Key, customSvg: { html: ikonPapan(props.tanda.label) } }]
    : []),
])

onMounted(() => {
  papan = Chessground(wadah.value!, {
    ...konfigurasi.value,
    coordinates: true,
    premovable: { enabled: false },
    animation: { enabled: !matchMedia('(prefers-reduced-motion: reduce)').matches, duration: 180 },
    movable: { ...konfigurasi.value.movable, events: { after: setelahJalan } },
    drawable: {
      enabled: true,
      brushes: {
        green: { key: 'g', color: '#17707f', opacity: 0.9, lineWidth: 10 },
        red: { key: 'r', color: '#b3204f', opacity: 0.9, lineWidth: 10 },
        blue: { key: 'b', color: '#2f56c6', opacity: 0.9, lineWidth: 10 },
        yellow: { key: 'y', color: '#c99a00', opacity: 0.9, lineWidth: 10 },
        terbaik: { key: 'terbaik', color: '#2438b0', opacity: 0.95, lineWidth: 11 },
        ancaman: { key: 'ancaman', color: '#b3204f', opacity: 0.95, lineWidth: 11 },
        dimainkan: { key: 'dimainkan', color: '#b84e00', opacity: 0.8, lineWidth: 8 },
      },
    },
  })
  papan.setAutoShapes(bentuk.value)
})
onBeforeUnmount(() => papan?.destroy())

// Dibandingkan isinya, bukan objeknya. Kalau tidak, hasil engine yang datang belakangan
// akan melepas buah yang sedang kamu pegang.
const kunci = computed(() =>
  JSON.stringify([props.fen, props.orientasi, props.langkahTerakhir, props.sorot, props.bisaJalan]),
)
watch(kunci, () => {
  promosi.value = null
  papan?.set(konfigurasi.value)
})
watch(
  () => props.fen,
  () => {
    if (atur.suara && props.san) putarSuara(jenisSuara(props.san))
  },
)
watch(bentuk, (b) => papan?.setAutoShapes(b))

function setelahJalan(dari: Key, ke: Key) {
  const catur = new Chess(props.fen)
  const perluPromosi = catur
    .moves({ verbose: true })
    .some((m) => m.from === dari && m.to === ke && m.promotion)
  if (perluPromosi) promosi.value = { dari, ke }
  else emit('langkah', dari + ke)
}

function pilihPromosi(buah: string | null) {
  const p = promosi.value
  promosi.value = null
  if (p && buah) emit('langkah', p.dari + p.ke + buah)
  else papan?.set(konfigurasi.value) // batal: kembalikan pionnya
}
</script>

<template>
  <div class="bingkai">
    <div ref="wadah" class="papan" />
    <div v-if="promosi" class="promosi" role="dialog" aria-label="Pilih buah promosi">
      <p>Promosi jadi apa?</p>
      <div>
        <button v-for="[k, n] in [['q', 'Menteri'], ['r', 'Benteng'], ['b', 'Gajah'], ['n', 'Kuda']] as const" :key="k" class="tombol" type="button" @click="pilihPromosi(k)">{{ n }}</button>
      </div>
      <button class="tombol polos" type="button" @click="pilihPromosi(null)">Batal</button>
    </div>
  </div>
</template>

<style scoped>
.bingkai {
  position: relative;
  width: 100%;
  aspect-ratio: 1;
}
.papan {
  width: 100%;
  height: 100%;
}
.promosi {
  position: absolute;
  inset: 0;
  z-index: 20;
  display: grid;
  place-content: center;
  justify-items: center;
  gap: 0.75rem;
  background: rgb(19 26 44 / 0.72);
  color: #fff;
  font-weight: 700;
}
.promosi div {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 0.5rem;
}
.promosi .polos {
  color: #fff;
}
</style>

<style>
cg-board {
  background: conic-gradient(var(--petak-gelap) 0 25%, var(--petak-terang) 0 50%, var(--petak-gelap) 0 75%, var(--petak-terang) 0) 0 0 / 25% 25%;
  border-radius: 4px;
}
cg-board square.last-move {
  background: rgb(53 70 184 / 0.32);
}
cg-board square.selected {
  background: rgb(53 70 184 / 0.5);
}
cg-board square.sorot {
  background: rgb(255 214 51 / 0.72);
}
cg-board square.check {
  background: radial-gradient(circle, rgb(179 32 79 / 0.95) 0%, rgb(179 32 79 / 0.6) 45%, transparent 75%);
}
cg-board square.move-dest {
  background: radial-gradient(circle, rgb(26 35 64 / 0.42) 21%, transparent 22%);
}
cg-board square.oc.move-dest {
  background: radial-gradient(circle, transparent 60%, rgb(26 35 64 / 0.42) 61%);
}
cg-board square.move-dest:hover {
  background: rgb(53 70 184 / 0.4);
}
/* Ikon muncul setelah bidaknya sampai, bukan mendahului. */
.ikon-papan {
  transform-origin: 87px 13px;
  animation: ikon-muncul 0.22s 0.12s ease-out backwards;
}
@keyframes ikon-muncul {
  from {
    transform: scale(0);
  }
}
/* Koordinat di dalam papan supaya tidak memakan lebar layar HP. */
.cg-wrap coords {
  font-family: inherit;
  font-size: clamp(9px, 2.2cqw, 12px);
  font-weight: 700;
  color: #1a2340;
  opacity: 0.75;
}
.cg-wrap coords.ranks {
  left: 2px;
  top: 0;
  width: auto;
}
.cg-wrap coords.ranks coord {
  transform: none;
  line-height: 1.2;
}
.cg-wrap coords.files {
  left: 0;
  bottom: 1px;
  height: auto;
  text-transform: none;
}
.cg-wrap coords.files coord {
  text-align: right;
  padding-right: 3px;
  line-height: 1.2;
}
</style>
