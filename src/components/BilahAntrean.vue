<script setup lang="ts">
import { computed } from 'vue'
import { kiraWaktu } from '@/lib/format'
import { useAntrean } from '@/stores/antrean'

const a = useAntrean()
const urutan = computed(() => a.jumlah.selesai + a.jumlah.gagal + 1)
</script>

<template>
  <aside v-if="a.butir.length || a.galat" class="bilah-antrean" aria-label="Antrean analisa">
    <template v-if="a.berjalan && a.sekarang">
      <p>
        <strong class="angka">Menganalisa {{ urutan }} dari {{ a.jumlah.total }}</strong>
        <span class="judul">{{ a.sekarang.judul }}</span>
        <span v-if="a.sisaWaktu !== null" class="sisa">{{ kiraWaktu(a.sisaWaktu) }} lagi</span>
      </p>
      <progress :value="a.progres.selesai" :max="a.progres.total" aria-label="Kemajuan partai ini" />
      <button class="tombol" type="button" @click="a.hentikan()">Hentikan</button>
    </template>
    <template v-else-if="!a.berjalan">
      <p role="status">
        <span v-if="a.galat">{{ a.galat }}</span>
        <template v-else>
          <strong>{{ a.jumlah.selesai }} partai selesai dianalisa.</strong>
          <span v-if="a.jumlah.gagal">{{ a.jumlah.gagal }} gagal dan bisa dicoba lagi dari daftar partai.</span>
        </template>
      </p>
      <RouterLink v-if="a.jumlah.selesai" to="/latihan" class="tombol" @click="a.bersihkan()">Mulai latihan</RouterLink>
      <button class="tombol polos" type="button" @click="a.bersihkan()">Tutup</button>
    </template>
  </aside>
</template>

<style scoped>
.bilah-antrean {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.4rem 1rem;
  margin: 0 clamp(0.5rem, 2vw, 1.5rem) 0.5rem;
  padding: 0.4rem 0.5rem 0.4rem 0.9rem;
  background: var(--pena-lembut);
  border-radius: var(--lengkung-kecil);
}
p {
  display: flex;
  flex-wrap: wrap;
  gap: 0 0.8rem;
  flex: 1 1 220px;
  min-width: 0;
}
.judul,
.sisa {
  color: var(--tinta-2);
}
progress {
  flex: 1 1 120px;
  height: 10px;
  accent-color: var(--pena);
}
.tombol {
  min-height: 36px;
  padding-block: 0.2rem;
}
@media (min-width: 900px) {
  /* Satu baris dengan tinggi tetap, karena tinggi papan dihitung dari sini (--atas). */
  .bilah-antrean {
    flex-wrap: nowrap;
    height: 44px;
  }
  p {
    flex-wrap: nowrap;
    white-space: nowrap;
  }
  progress {
    flex: 0 1 180px;
  }
  .judul {
    overflow: hidden;
    text-overflow: ellipsis;
  }
}
</style>
