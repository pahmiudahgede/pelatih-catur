<script setup lang="ts">
import { computed } from 'vue'
import AsistenBicara from './AsistenBicara.vue'
import BarisVariasi from './BarisVariasi.vue'
import UraianHasil from './UraianHasil.vue'
import { ucapkan } from '@/lib/asisten/bicara'
import { NAMA_BUAH } from '@/lib/catur/papan'
import { nomorLangkah } from '@/lib/format'
import { usePartai } from '@/stores/partai'

const s = usePartai()
const c = computed(() => s.coba!)
const asli = computed(() => s.partai!.langkah[c.value.ply - 1]!)
const variasi = computed(() => s.variasiTerbaik(c.value.ply))
const terbaik = computed(() => variasi.value[0])
const jawabanTampil = computed(() => s.jawabanDibuka.has(c.value.ply))

function lihatJawaban() {
  s.bukaJawaban(c.value.ply)
  s.lihatVariasi(c.value.ply, 1)
}
</script>

<template>
  <section class="coba" aria-live="polite">
    <template v-if="c.fase !== 'hasil'">
      <AsistenBicara suasana="mikir">
        <p v-if="c.fase === 'menilai' && c.dimainkan">{{ ucapkan('coba-menilai', { langkah: c.dimainkan.san }, asli.fenSebelum) }}</p>
        <p v-else>{{ ucapkan('coba-mulai', {}, asli.fenSebelum) }}</p>
      </AsistenBicara>
      <p>
        Di partai, {{ asli.warna === s.aku ? 'kamu' : 'lawan' }} memainkan
        <strong>{{ nomorLangkah(asli) }} {{ asli.san }}</strong>. Gerakkan buah di papan untuk mencoba langkah lain.
      </p>
      <p v-if="c.petunjuk && terbaik" class="petunjuk">
        Petunjuk: gerakkan {{ NAMA_BUAH[terbaik.piece] }}<template v-if="c.petunjuk > 1"> yang ada di {{ terbaik.from }}</template>.
      </p>
      <p v-if="c.galat" class="galat">{{ c.galat }}</p>
    </template>

    <template v-else-if="c.hasil">
      <UraianHasil :hasil="c.hasil" :terbaik="terbaik" :benih="asli.fenSebelum" />
    </template>

    <div v-if="jawabanTampil && variasi.length" class="jawaban">
      <p>Langkah terbaik: <strong>{{ terbaik!.san }}</strong></p>
      <BarisVariasi :langkah="variasi" :aktif="s.pratinjau?.indeks ?? 0" @pilih="s.lihatVariasi(c.ply, $event)" />
    </div>

    <div class="aksi">
      <button v-if="c.fase === 'hasil' || s.pratinjau" class="tombol utama" type="button" @click="s.pratinjau = null; s.ulangiCoba()">Coba lagi</button>
      <button v-else-if="c.petunjuk < 2" class="tombol" type="button" :disabled="c.fase === 'menilai'" @click="s.mintaPetunjuk()">Beri petunjuk</button>
      <button v-if="!jawabanTampil" class="tombol" type="button" :disabled="c.fase === 'menilai'" @click="lihatJawaban">Lihat jawaban</button>
      <button class="tombol polos" type="button" @click="s.lompat(c.ply)">Selesai</button>
    </div>
  </section>
</template>

<style scoped>
.coba {
  display: grid;
  gap: 0.6rem;
  align-content: start;
}
.petunjuk {
  justify-self: start;
  padding: 0.3rem 0.6rem;
  background: var(--stabilo);
  color: var(--stabilo-tinta);
  font-weight: 600;
}
.jawaban {
  padding: 0.55rem 0.7rem;
  border-left: 3px solid var(--pena);
  background: var(--kertas-2);
}
.aksi {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
}
</style>
