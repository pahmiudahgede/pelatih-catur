<script setup lang="ts">
import { computed } from 'vue'
import { menangPutih, teksSkor } from '@/lib/analisa/peluang'
import type { Skor, Warna } from '@/lib/tipe'

const props = defineProps<{ skor: Skor | null; orientasi: Warna }>()
const putih = computed(() => (props.skor ? menangPutih(props.skor) : 50))
/** Angkanya ditaruh di sisi yang sedang unggul. */
const diBawah = computed(() => putih.value >= 50 === (props.orientasi === 'w'))
</script>

<template>
  <div
    class="bilah"
    :class="{ balik: orientasi === 'b' }"
    role="img"
    :aria-label="skor ? `Evaluasi ${teksSkor(skor)}, peluang Putih ${Math.round(putih)} persen` : 'Belum ada evaluasi'"
  >
    <div class="putih" :style="{ height: `${putih}%` }" />
    <span v-if="skor" class="angka" :class="[diBawah ? 'bawah' : 'atas', putih >= 50 ? 'gelap' : 'terang']">{{ teksSkor(skor).replace(/^[+−]/, '') }}</span>
  </div>
</template>

<style scoped>
.bilah {
  position: relative;
  width: 26px;
  height: 100%;
  border-radius: 4px;
  overflow: hidden;
  background: var(--sisi-hitam);
  border: 1px solid var(--garis);
}
.putih {
  position: absolute;
  inset: auto 0 0 0;
  background: var(--sisi-putih);
  transition: height 0.25s ease-out;
}
.balik .putih {
  inset: 0 0 auto 0;
}
span {
  position: absolute;
  inset-inline: 0;
  text-align: center;
  font-size: 0.68rem;
  font-weight: 700;
}
.bawah { bottom: 3px; }
.atas { top: 3px; }
.gelap { color: #1a2340; }
.terang { color: #fff; }
</style>
