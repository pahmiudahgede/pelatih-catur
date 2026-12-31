<script setup lang="ts">
import { INFO_LABEL } from '@/lib/analisa/label'
import type { Label } from '@/lib/tipe'

defineProps<{ label: Label; besar?: boolean }>()
</script>

<!-- Bentuk ikut membedakan, bukan warna saja: bulat = baik, kotak miring = buruk, kotak = buku. -->
<template>
  <span
    class="ikon"
    :class="[label, { besar }]"
    role="img"
    :aria-label="INFO_LABEL[label].nama"
    :title="`${INFO_LABEL[label].nama}: ${INFO_LABEL[label].arti}`"
  >
    <svg v-if="label === 'terbaik'" viewBox="0 0 20 20"><circle cx="10" cy="10" r="5.500" fill="none" stroke="#fff" stroke-width="2" /><circle cx="10" cy="10" r="2" fill="#fff" /></svg>
    <svg v-else-if="label === 'sangatBaik'" viewBox="0 0 20 20"><circle cx="10" cy="10" r="4" fill="#fff" /></svg>
    <svg v-else-if="label === 'baik'" viewBox="0 0 20 20"><circle cx="10" cy="10" r="3.500" fill="none" stroke="#fff" stroke-width="2" /></svg>
    <svg v-else-if="label === 'buku'" viewBox="0 0 20 20"><path d="M10 6v9M10 6C8.500 4.800 6.500 4.500 4.500 4.700v8.800c2-.2 4 .1 5.500 1.500 1.500-1.400 3.500-1.700 5.500-1.500V4.700C13.500 4.500 11.500 4.800 10 6z" fill="none" stroke="#fff" stroke-width="1.600" stroke-linejoin="round" /></svg>
    <b v-else>{{ INFO_LABEL[label].simbol }}</b>
  </span>
</template>

<style scoped>
.ikon {
  --u: 20px;
  display: inline-grid;
  place-items: center;
  flex: none;
  width: var(--u);
  height: var(--u);
  border-radius: 50%;
  color: #fff;
  vertical-align: middle;
}
.ikon.besar {
  --u: 30px;
}
b {
  font-size: calc(var(--u) * 0.62);
  line-height: 1;
  font-weight: 800;
  letter-spacing: -0.04em;
}
svg {
  width: 100%;
  height: 100%;
}
.brilian { background: var(--l-brilian); }
.bagus { background: var(--l-bagus); }
.terbaik { background: var(--l-terbaik); }
.sangatBaik { background: var(--l-sangatBaik); }
.baik { background: var(--l-baik); }
.buku { background: var(--l-buku); border-radius: 4px; }
.tidakAkurat { background: var(--l-tidakAkurat); border-radius: 30% 4px; }
.kesalahan { background: var(--l-kesalahan); border-radius: 30% 4px; }
.blunder { background: var(--l-blunder); border-radius: 30% 4px; }
</style>
