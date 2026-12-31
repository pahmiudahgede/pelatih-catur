<script setup lang="ts">
import type { Suasana } from '@/lib/asisten/bicara'

withDefaults(defineProps<{ suasana?: Suasana }>(), { suasana: 'biasa' })
</script>

<template>
  <div class="asisten">
    <!-- Maskot orisinal: kuda catur putih berkacamata, dengan surai kuning stabilo. -->
    <svg class="maskot" viewBox="0 0 72 76" aria-hidden="true">
      <path class="syal" d="M12 64c14-7 34-7 48 0l5 12H7z" />
      <path class="kulit" d="M17 25 11 5l17 9zM55 25 61 5l-17 9z" />
      <path class="telinga" d="m17 17-2-7 7 4zM55 17l2-7-7 4z" />
      <path class="kulit" d="M14 32c0-13 10-20 22-20s22 7 22 20c0 9-4 13-5 21-1 10-8 16-17 16s-16-6-17-16c-1-8-5-12-5-21z" />
      <path class="moncong" d="M21 55c0-7 6-11 15-11s15 4 15 11c0 8-6 13-15 13s-15-5-15-13z" />
      <path class="surai" d="M26 17C20 6 30 0 36 6c5-7 17-3 12 8 4 1 5 5 3 9-4-1-6-3-8-6-1 5-4 8-9 9 1-4 0-6-1-8-2 3-5 4-9 4 0-2 1-4 2-5z" />
      <g class="kaca"><circle cx="25.5" cy="36" r="9.5" /><circle cx="46.5" cy="36" r="9.5" /><path d="M34.5 35c1-1.2 2-1.2 3 0" /></g>
      <g v-if="suasana === 'senang'" class="gores"><path d="M21 37.5c2-4 7-4 9 0M42 37.5c2-4 7-4 9 0" /></g>
      <g v-else class="mata">
        <circle v-for="x in [25.5, 46.5]" :key="x" :cx="suasana === 'mikir' ? x + 2.5 : x" :cy="suasana === 'mikir' ? 32.5 : 36.5" :r="suasana === 'kaget' ? 3 : 3.8" />
      </g>
      <g class="mata"><circle cx="30.5" cy="52" r="1.7" /><circle cx="41.5" cy="52" r="1.7" /></g>
      <path v-if="suasana === 'senang'" class="mulut" d="M28 57.5c4 6.5 12 6.5 16 0z" />
      <ellipse v-else-if="suasana === 'kaget'" class="mulut" cx="36" cy="60" rx="3.6" ry="4" />
      <path v-else class="gores" :d="suasana === 'mikir' ? 'M32 60.5h8' : 'M30 59c4 3 8 3 12 0'" />
    </svg>
    <div class="balon"><slot /></div>
  </div>
</template>

<style scoped>
.asisten {
  display: grid;
  grid-template-columns: 76px minmax(0, 1fr);
  gap: 14px;
  align-items: start;
}
.maskot {
  width: 76px;
}
.balon {
  position: relative;
  display: grid;
  gap: 0.45rem;
  min-height: 72px;
  align-content: center;
  padding: 0.7rem 0.9rem;
  background: var(--pena-lembut);
  border-radius: 4px 16px 16px 16px;
}
.balon::before {
  content: '';
  position: absolute;
  left: -10px;
  top: 26px;
  border: 6px solid transparent;
  border-right: 11px solid var(--pena-lembut);
  border-left: 0;
}
.kulit { fill: #f4f6fc; stroke: #1a2340; stroke-width: 2.5; stroke-linejoin: round; }
.moncong { fill: #d5dcee; }
.telinga { fill: #ffb9c6; }
.mulut { fill: #b3204f; stroke: #1a2340; stroke-width: 2.2; stroke-linejoin: round; }
.surai { fill: #ffd84a; stroke: #1a2340; stroke-width: 2.5; stroke-linejoin: round; }
.kaca { fill: #fff; stroke: #1a2340; stroke-width: 2.5; }
.mata { fill: #1a2340; }
.gores { fill: none; stroke: #1a2340; stroke-width: 2.5; stroke-linecap: round; }
.syal { fill: #3546b8; stroke: #1a2340; stroke-width: 2.5; stroke-linejoin: round; }
:root[data-tema='gelap'] .kulit,
:root[data-tema='gelap'] .surai,
:root[data-tema='gelap'] .syal { stroke: #0b101d; }
@media (max-width: 480px) {
  .asisten {
    grid-template-columns: 58px minmax(0, 1fr);
    gap: 12px;
  }
  .maskot {
    width: 58px;
  }
}
</style>
