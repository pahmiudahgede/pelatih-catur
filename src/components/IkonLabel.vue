<script setup lang="ts">
import { INFO_LABEL } from '@/lib/analisa/label'
import { ikonSvg } from '@/lib/ikon'
import type { Label } from '@/lib/tipe'

defineProps<{ label: Label; besar?: boolean }>()
</script>

<template>
  <!-- eslint-disable-next-line vue/no-v-html -- isinya konstanta dari lib/ikon.ts -->
  <svg
    class="ikon"
    :class="{ besar }"
    viewBox="0 0 20 20"
    role="img"
    :aria-label="INFO_LABEL[label].nama"
    v-html="`<title>${INFO_LABEL[label].nama}: ${INFO_LABEL[label].arti}</title>${ikonSvg(label)}`"
  />
</template>

<style scoped>
.ikon {
  flex: none;
  width: 20px;
  height: 20px;
  vertical-align: middle;
}
.ikon.besar {
  width: 30px;
  height: 30px;
}
</style>
