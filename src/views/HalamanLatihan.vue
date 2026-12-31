<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, watch } from 'vue'
import AsistenBicara from '@/components/AsistenBicara.vue'
import BarisVariasi from '@/components/BarisVariasi.vue'
import BilahEval from '@/components/BilahEval.vue'
import PapanCatur, { type Panah } from '@/components/PapanCatur.vue'
import UraianHasil from '@/components/UraianHasil.vue'
import { INFO_LABEL } from '@/lib/analisa/label'
import { ucapkan } from '@/lib/asisten/bicara'
import { NAMA_BUAH } from '@/lib/catur/papan'
import { NAMA_WARNA, nomorLangkah, persen, tanggalRapi } from '@/lib/format'
import { JENIS, type Jenis } from '@/lib/rapor/jenis'
import { useCadangan } from '@/stores/cadangan'
import { useLatihan } from '@/stores/latihan'
import { useMesin } from '@/stores/mesin'

const props = defineProps<{ jenis: Jenis | null }>()
const s = useLatihan()
const mesin = useMesin()
const cadangan = useCadangan()
onMounted(() => s.muat(props.jenis))
watch([() => cadangan.versiData, () => props.jenis], () => s.muat(props.jenis))
onBeforeUnmount(() => s.keluar())

const terbaik = computed(() => s.variasi[0])
const selesaiDijawab = computed(() => s.tercatat !== null)

const papan = computed(() => {
  const q = s.soal!
  const v = s.langkahVariasi
  if (v !== null) {
    const m = s.variasi[v - 1]
    const berikut = s.variasi[v]
    return {
      fen: m?.after ?? q.asli.fenSebelum,
      terakhir: m ? ([m.from, m.to] as [string, string]) : undefined,
      panah: berikut ? [{ dari: berikut.from, ke: berikut.to, jenis: 'terbaik' }] as Panah[] : [],
      sorot: [] as string[],
      san: m?.san,
      tanda: undefined,
    }
  }
  const l = s.dimainkan
  return {
    fen: l?.fenSesudah ?? q.asli.fenSebelum,
    terakhir: l ? ([l.dari, l.ke] as [string, string]) : q.langkahLawan,
    panah: (s.hasil?.penjelasan[0]?.panah ?? []).map(([dari, ke]): Panah => ({ dari, ke, jenis: 'ancaman' })),
    sorot: !l && s.petunjuk > 1 && terbaik.value ? [terbaik.value.from as string] : [],
    san: l?.san,
    tanda: l && s.hasil ? { petak: l.ke as string, label: s.hasil.label } : undefined,
  }
})

function tekan(e: KeyboardEvent) {
  if (e.ctrlKey || e.metaKey || e.altKey || s.langkahVariasi === null) return
  if ((e.target as HTMLElement).closest('input, textarea, select, dialog')) return
  if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
  e.preventDefault()
  s.geserVariasi(e.key === 'ArrowRight' ? 1 : -1)
}
onMounted(() => window.addEventListener('keydown', tekan))
onBeforeUnmount(() => window.removeEventListener('keydown', tekan))
</script>

<template>
  <main v-if="s.status !== 'siap'" class="pesan">
    <p v-if="s.status === 'memuat'" class="redup">Mengumpulkan soal dari partaimu…</p>
    <template v-else>
      <p class="galat">Soal gagal dimuat. Muat ulang halaman ini, atau cek apakah penyimpanan situs diblokir.</p>
      <button class="tombol" type="button" @click="s.muat(jenis)">Coba lagi</button>
    </template>
  </main>

  <main v-else-if="!s.semua.length && s.jenis" class="pesan">
    <h1>Tidak ada soal jenis ini</h1>
    <p>Belum ada kesalahan "{{ JENIS[s.jenis].nama }}" di partai yang sudah dianalisa.</p>
    <RouterLink to="/latihan" class="tombol utama">Latih semua soal</RouterLink>
  </main>

  <main v-else-if="!s.semua.length" class="pesan">
    <h1>Belum ada soal</h1>
    <p>Soal latihan diambil dari kesalahan dan blunder di partai yang sudah kamu analisa. Analisa satu partai dulu, lalu kembali ke sini.</p>
    <RouterLink to="/" class="tombol utama">Pilih partai</RouterLink>
  </main>

  <main v-else-if="!s.soal" class="pesan">
    <h1>{{ s.jumlah.ulang ? 'Semua soal sudah dicoba' : 'Semua soal berhasil!' }}</h1>
    <p>
      {{ s.jumlah.berhasil }} dari {{ s.semua.length }} soal berhasil.
      <template v-if="s.jumlah.ulang">Masih ada {{ s.jumlah.ulang }} yang perlu diulang.</template>
      <template v-else>Analisa partai lain untuk menambah soal.</template>
    </p>
    <div class="aksi">
      <button v-if="s.jumlah.ulang" class="tombol utama" type="button" @click="s.mulai()">Ulangi yang belum berhasil</button>
      <button class="tombol" type="button" @click="s.mulai(true)">Ulangi semua soal</button>
      <RouterLink v-if="s.jenis" to="/latihan" class="tombol">Latih jenis lain juga</RouterLink>
      <RouterLink to="/" class="tombol">Pilih partai lain</RouterLink>
    </div>
  </main>

  <main v-else class="latihan">
    <div class="arena">
      <BilahEval :skor="s.soal.sebelum.variasi[0]!.skor" :orientasi="s.soal.asli.warna" />
      <PapanCatur
        :key="s.soal.id"
        :fen="papan.fen"
        :orientasi="s.soal.asli.warna"
        :langkah-terakhir="papan.terakhir"
        :panah="papan.panah"
        :sorot="papan.sorot"
        :san="papan.san"
        :tanda="papan.tanda"
        :bisa-jalan="s.fase === 'menunggu' && s.langkahVariasi === null"
        @langkah="s.mainkan"
      />
    </div>

    <section class="panel" aria-live="polite">
      <p v-if="mesin.kabar" class="redup">{{ mesin.kabar }}</p>
      <p class="posisi angka">
        <strong>Soal {{ s.indeks + 1 }} dari {{ s.antrean.length }}</strong>
        <span class="redup">{{ s.jumlah.baru }} baru, {{ s.jumlah.ulang }} perlu diulang, {{ s.jumlah.berhasil }} berhasil</span>
      </p>

      <p v-if="s.jenis" class="saring">
        <span>Khusus: <strong>{{ JENIS[s.jenis].nama }}</strong></span>
        <RouterLink to="/latihan">Latih semua soal</RouterLink>
      </p>

      <template v-if="s.fase === 'hasil' && s.hasil">
        <UraianHasil :hasil="s.hasil" :terbaik="terbaik" :benih="s.soal.id" />
      </template>
      <template v-else>
        <h1>{{ NAMA_WARNA[s.soal.asli.warna] }} jalan. Cari langkah terkuat.</h1>
        <AsistenBicara suasana="mikir">
          <p v-if="s.fase === 'menilai' && s.dimainkan">{{ ucapkan('coba-menilai', { langkah: s.dimainkan.san }, s.soal.id) }}</p>
          <p v-else>{{ ucapkan('coba-mulai', {}, s.soal.id) }}</p>
        </AsistenBicara>
        <p v-if="s.petunjuk && terbaik && !s.jawabanDibuka" class="petunjuk">
          Petunjuk: gerakkan {{ NAMA_BUAH[terbaik.piece] }}<template v-if="s.petunjuk > 1"> yang ada di {{ terbaik.from }}</template>.
        </p>
      </template>
      <p v-if="s.galat" class="galat">{{ s.galat }}</p>

      <div v-if="s.jawabanDibuka" class="jawaban">
        <p>Langkah terbaik: <strong>{{ terbaik?.san }}</strong></p>
        <BarisVariasi :langkah="s.variasi" :aktif="s.langkahVariasi ?? 0" @pilih="s.langkahVariasi = $event" />
      </div>

      <div class="aksi">
        <template v-if="selesaiDijawab">
          <button class="tombol utama" type="button" :disabled="s.fase === 'menilai'" @click="s.lanjut()">{{ s.indeks + 1 < s.antrean.length ? 'Soal berikutnya' : 'Lihat hasil' }}</button>
          <button v-if="s.fase === 'hasil' || s.langkahVariasi !== null" class="tombol" type="button" @click="s.cobaLagi()">Coba lagi</button>
        </template>
        <button v-if="s.fase !== 'hasil' && !s.jawabanDibuka && s.petunjuk < 2" class="tombol" type="button" :disabled="s.fase === 'menilai'" @click="s.mintaPetunjuk()">Beri petunjuk</button>
        <button v-if="!s.jawabanDibuka" class="tombol" type="button" :disabled="s.fase === 'menilai'" @click="s.lihatJawaban()">Lihat jawaban</button>
      </div>

      <div v-if="selesaiDijawab" class="asal">
        <p>
          <strong>{{ s.tercatat === 'berhasil' ? 'Dicatat berhasil.' : 'Dicatat untuk diulang.' }}</strong>
          Di partai, kamu memainkan {{ nomorLangkah(s.soal.asli) }} {{ s.soal.asli.san }}
          ({{ INFO_LABEL[s.soal.label].nama }}, peluang menang turun {{ persen(s.soal.hilangAsli) }}).
          <template v-if="s.soal.kejadian > 1">Ini terjadi di {{ s.soal.kejadian }} partai.</template>
        </p>
        <p>
          <RouterLink :to="{ name: 'partai', params: { id: s.soal.partaiId }, query: { ply: s.soal.asli.ply } }">Buka partainya</RouterLink>{{ ' ' }}
          <span class="redup">{{ s.soal.putih }} vs {{ s.soal.hitam }}<template v-if="s.soal.tanggal">, {{ tanggalRapi(s.soal.tanggal) }}</template></span>
        </p>
      </div>
    </section>
  </main>
</template>

<style scoped>
.pesan {
  display: grid;
  justify-items: start;
  gap: 1rem;
  max-width: 620px;
  margin: 0 auto;
  padding: clamp(1.5rem, 6vw, 4rem) 1rem;
}
.pesan h1 {
  font-size: clamp(1.6rem, 5vw, 2.2rem);
}
.latihan {
  display: grid;
  gap: 0.75rem;
  padding: 0 clamp(0.5rem, 2vw, 1.5rem) 1rem;
}
.arena {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  gap: 6px;
  min-width: 0;
  container-type: inline-size;
}
.panel {
  display: grid;
  gap: 0.75rem;
  align-content: start;
  min-width: 0;
  padding: 1rem;
  background: var(--kertas);
  border: 1px solid var(--garis);
  border-radius: var(--lengkung);
}
.panel h1 {
  font-size: 1.35rem;
}
.posisi {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 0 1rem;
  padding-bottom: 0.6rem;
  border-bottom: 1px solid var(--garis);
}
.saring {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 0 1rem;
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
  gap: 0.5rem;
}
.asal {
  display: grid;
  gap: 0.35rem;
  padding-top: 0.75rem;
  border-top: 1px solid var(--garis);
}
@media (min-width: 900px) {
  .latihan {
    --papan: round(down, min(calc(100dvh - var(--atas) - 2rem), 56vw, 820px), 8px);
    grid-template-columns: calc(var(--papan) + 32px) minmax(340px, 480px);
    justify-content: center;
    align-items: start;
    gap: 1.25rem;
  }
}
</style>
