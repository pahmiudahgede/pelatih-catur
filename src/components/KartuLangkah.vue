<script setup lang="ts">
import { computed } from 'vue'
import AsistenBicara from './AsistenBicara.vue'
import BarisVariasi from './BarisVariasi.vue'
import IkonLabel from './IkonLabel.vue'
import { INFO_LABEL, LABEL_BURUK } from '@/lib/analisa/label'
import { teksSkor } from '@/lib/analisa/peluang'
import { ucapkan } from '@/lib/asisten/bicara'
import { komentarLangkah } from '@/lib/asisten/komentar'
import { jamRapi, lamaRapi, nomorLangkah, persen } from '@/lib/format'
import { usePartai } from '@/stores/partai'

const s = usePartai()
const h = computed(() => s.sekarang)
const buruk = computed(() => !!h.value && LABEL_BURUK.includes(h.value.label))
const milikku = computed(() => !!h.value && s.burukUntukku(h.value))
/** Jawaban untuk kesalahanmu sendiri disembunyikan dulu, supaya sempat mencari. */
const terbuka = computed(() => !milikku.value || s.jawabanDibuka.has(s.ply))
const penjelasan = computed(() => (h.value ? s.penjelasanUntuk(h.value) : []))
/** Rincian taktik untuk kesalahanmu. Untuk lawan sudah disebut asistennya. */
const rincian = computed(() => (milikku.value ? penjelasan.value.flatMap((p) => p.rincian ?? []) : []))
const variasi = computed(() => (buruk.value && terbuka.value ? s.variasiTerbaik(s.ply) : []))

const benih = computed(() => s.partai!.id)
const pembuka = computed(() => {
  const nama = s.laporan?.pembukaan?.nama
  return [ucapkan('halo', {}, benih.value), ...(nama ? [ucapkan('halo-pembukaan', { nama }, benih.value)] : [])]
})
const komentar = computed(() =>
  h.value
    ? komentarLangkah(h.value, s.partai!.langkah[s.ply - 2], penjelasan.value, s.sebabWaktuUntuk(h.value), {
        benih: benih.value,
        aku: s.aku,
      })
    : null,
)
</script>

<template>
  <section class="kartu" aria-live="polite">
    <template v-if="!h">
      <AsistenBicara suasana="senang"><p v-for="k in pembuka" :key="k">{{ k }}</p></AsistenBicara>
      <p class="redup">Pakai tombol di bawah papan atau panah kiri dan kanan di keyboard. Kamu juga bisa menggerakkan buah untuk mencoba langkah sendiri.</p>
    </template>

    <template v-else>
      <AsistenBicara :suasana="komentar!.suasana">
        <header>
          <IkonLabel :label="h.label" />
          <h2>{{ nomorLangkah(h.langkah) }} {{ h.langkah.san }}</h2>
          <span class="nama">{{ INFO_LABEL[h.label].nama }}</span>
          <span class="skor angka">{{ teksSkor(h.skorSesudah) }}</span>
        </header>
        <p v-for="(k, i) in komentar!.kalimat" :key="i">{{ k }}</p>
      </AsistenBicara>

      <p class="fakta redup angka">
        <span v-if="buruk">{{ h.langkah.warna === s.aku ? 'Peluang menangmu' : 'Peluang menang lawan' }}: {{ persen(h.menangSebelum) }} jadi <strong>{{ persen(h.menangSesudah) }}</strong></span>
        <span v-if="h.langkah.pikir !== undefined && h.langkah.sisa !== undefined">Berpikir {{ lamaRapi(h.langkah.pikir) }}, sisa {{ jamRapi(h.langkah.sisa) }}</span>
      </p>

      <template v-if="buruk">
        <div v-if="terbuka && variasi.length" class="jawaban">
          <p>Langkah terbaik: <strong>{{ variasi[0]!.san }}</strong></p>
          <p v-for="r in rincian" :key="r">{{ r }}</p>
          <BarisVariasi :langkah="variasi" :aktif="s.pratinjau?.indeks ?? 0" @pilih="s.lihatVariasi(s.ply, $event)" />
        </div>
        <div v-if="milikku" class="aksi">
          <button class="tombol utama" type="button" @click="s.mulaiCoba(s.ply)">Coba cari langkah yang lebih baik</button>
          <button v-if="!terbuka" class="tombol polos" type="button" @click="s.bukaJawaban(s.ply)">Lihat jawaban</button>
        </div>
      </template>
    </template>
  </section>
</template>

<style scoped>
.kartu {
  display: grid;
  gap: 0.6rem;
  align-content: start;
}
header {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.2rem 0.5rem;
}
h2 {
  font-size: 1.15rem;
}
.nama {
  font-weight: 600;
  color: var(--tinta-2);
}
.skor {
  margin-left: auto;
  font-weight: 700;
}
.fakta {
  display: flex;
  flex-wrap: wrap;
  gap: 0 1.2rem;
  font-size: 0.92rem;
}
.fakta:empty {
  display: none;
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
