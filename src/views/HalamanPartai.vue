<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import BilahEval from '@/components/BilahEval.vue'
import DaftarLangkah from '@/components/DaftarLangkah.vue'
import GrafikEval from '@/components/GrafikEval.vue'
import KartuLangkah from '@/components/KartuLangkah.vue'
import MomenPenting from '@/components/MomenPenting.vue'
import PanelCoba from '@/components/PanelCoba.vue'
import PanelJelajah from '@/components/PanelJelajah.vue'
import PapanCatur, { type Panah } from '@/components/PapanCatur.vue'
import RingkasanWaktu from '@/components/RingkasanWaktu.vue'
import TabelRingkasan from '@/components/TabelRingkasan.vue'
import { lawanDari } from '@/lib/catur/papan'
import { NAMA_VARIAN } from '@/lib/engine/varian'
import { akurasiRapi, jamRapi, tanggalRapi } from '@/lib/format'
import type { Skor, Warna } from '@/lib/tipe'
import { useJelajah } from '@/stores/jelajah'
import { useMesin } from '@/stores/mesin'
import { usePartai } from '@/stores/partai'

const props = defineProps<{ id: string; ply?: number }>()
const s = usePartai()
const mesin = useMesin()
const j = useJelajah()
const tab = ref<'momen' | 'langkah' | 'ringkasan'>('momen')
const tampilPanah = ref(true)

watch(
  () => props.id,
  (id) =>
    s
      .buka(id)
      .then(() => props.ply && s.lompat(props.ply))
      .catch((e) => {
        console.error(e)
        s.galat = 'Partai ini gagal dibuka.'
      }),
  { immediate: true },
)
onBeforeUnmount(() => s.keluar())

const sibuk = computed(() => s.status === 'menyiapkan' || s.status === 'menganalisa')

/** Satu sumber untuk isi papan: cabang sendiri > variasi > mode coba > posisi partai. */
const papan = computed(() => {
  const p = s.partai!
  if (j.aktif) {
    const m = j.terakhir
    const nilai = j.nilaiTerakhir(s.aku)
    const alasan = nilai?.penjelasan.find((x) => x.panah)
    return {
      fen: j.fen,
      terakhir: m ? ([m.from, m.to] as [string, string]) : undefined,
      panah: (!tampilPanah.value
        ? []
        : alasan
          ? alasan.panah!.map(([dari, ke]) => ({ dari, ke, jenis: 'ancaman' }))
          : j.saran
            ? [{ dari: j.saran.from, ke: j.saran.to, jenis: 'terbaik' }]
            : []) as Panah[],
      sorot: (tampilPanah.value ? (alasan?.sorot ?? []) : []) as string[],
      skor: j.evalSekarang?.variasi[0]?.skor ?? null,
      san: m?.san,
      tanda: m && nilai ? { petak: m.to as string, label: nilai.label } : undefined,
    }
  }
  const v = s.pratinjau
  if (v) {
    const m = v.langkah[v.indeks - 1]
    const berikut = v.langkah[v.indeks]
    return {
      fen: m?.after ?? v.fenDasar,
      terakhir: m ? ([m.from, m.to] as [string, string]) : undefined,
      panah: berikut ? [{ dari: berikut.from, ke: berikut.to, jenis: 'terbaik' }] as Panah[] : [],
      sorot: [] as string[],
      skor: null as Skor | null,
      san: m?.san,
      tanda: undefined,
    }
  }
  const c = s.coba
  if (c) {
    const asli = p.langkah[c.ply - 1]!
    const l = c.dimainkan
    const terbaik = s.variasiTerbaik(c.ply)[0]
    return {
      fen: l?.fenSesudah ?? asli.fenSebelum,
      terakhir: l ? ([l.dari, l.ke] as [string, string]) : undefined,
      panah: l
        ? (c.hasil?.penjelasan?.[0]?.panah ?? []).map(([dari, ke]): Panah => ({ dari, ke, jenis: 'ancaman' }))
        : [{ dari: asli.dari, ke: asli.ke, jenis: 'dimainkan' } as Panah],
      sorot: !l && c.petunjuk > 1 && terbaik ? [terbaik.from as string] : [],
      skor: s.mentah?.posisi[c.ply - 1]?.variasi[0]?.skor ?? null,
      san: l?.san,
      tanda: l && c.hasil ? { petak: l.ke as string, label: c.hasil.label } : undefined,
    }
  }
  const l = p.langkah[s.ply - 1]
  const h = s.sekarang
  const alasan = h ? s.penjelasanUntuk(h).find((x) => x.panah) : undefined
  // Panah tidak boleh membocorkan jawaban yang sedang disembunyikan: balasan untuk langkah rumit
  // lawan, dan langkah terbaik tepat sebelum kesalahanmu.
  const berikut = s.laporan?.hasil[s.ply]
  const rahasia =
    (h?.label === 'rumit' && h.langkah.warna !== s.aku) ||
    (!!berikut && s.burukUntukku(berikut) && !s.jawabanDibuka.has(berikut.langkah.ply))
  const pv = rahasia ? undefined : s.mentah?.posisi[s.ply]?.variasi[0]?.pv[0]
  const panah: Panah[] = !tampilPanah.value
    ? []
    : alasan
      ? alasan.panah!.map(([dari, ke]) => ({ dari, ke, jenis: 'ancaman' }))
      : pv
        ? [{ dari: pv.slice(0, 2), ke: pv.slice(2, 4), jenis: 'terbaik' }]
        : []
  return {
    fen: l?.fenSesudah ?? p.fenAwal,
    terakhir: l ? ([l.dari, l.ke] as [string, string]) : undefined,
    panah,
    sorot: tampilPanah.value ? ((alasan?.sorot ?? []) as string[]) : [],
    skor: s.mentah?.posisi[s.ply]?.variasi[0]?.skor ?? null,
    san: l?.san,
    tanda: h ? { petak: h.langkah.ke as string, label: h.label } : undefined,
  }
})

const modeCoba = computed(() => !!s.coba && !s.pratinjau)
const bisaJalan = computed(() => (modeCoba.value ? s.coba!.fase === 'menunggu' : !sibuk.value))
const gerak = (uci: string) => (modeCoba.value ? s.mainkanCoba(uci) : s.gerakBebas(uci))

/** Jam pemain setelah langkah terakhirnya di posisi yang tampil. */
function jam(w: Warna): string | null {
  const p = s.partai!
  if (!p.waktuAwal) return null
  const l = p.langkah.slice(0, s.ply).reverse().find((x) => x.warna === w)
  const detik = l ? l.sisa : p.waktuAwal
  return detik === undefined ? null : jamRapi(detik)
}
/** Di HP papan ada di atas daftar, jadi kembalikan layar ke papan saat posisinya berganti. */
watch([() => s.ply, () => s.coba?.ply, () => j.aktif], () => {
  if (window.innerWidth < 900 && window.scrollY > 0) {
    const halus = !matchMedia('(prefers-reduced-motion: reduce)').matches
    window.scrollTo({ top: 0, behavior: halus ? 'smooth' : 'auto' })
  }
})

const pemain = (w: Warna) => ({
  nama: w === 'w' ? s.partai!.putih : s.partai!.hitam,
  elo: w === 'w' ? s.partai!.eloPutih : s.partai!.eloHitam,
  akurasi: s.laporan?.akurasi[w],
})

function tekan(e: KeyboardEvent) {
  if (!s.partai || e.ctrlKey || e.metaKey || e.altKey) return
  if ((e.target as HTMLElement).closest('input, textarea, select, dialog')) return
  const aksi: Record<string, () => void> = {
    ArrowLeft: () => s.geser(-1),
    ArrowRight: () => s.geser(1),
    ArrowUp: () => !s.coba && s.lompat(0),
    ArrowDown: () => !s.coba && s.lompat(s.partai!.langkah.length),
    Home: () => !s.coba && s.lompat(0),
    End: () => !s.coba && s.lompat(s.partai!.langkah.length),
    f: balik,
  }
  if (!aksi[e.key]) return
  e.preventDefault()
  aksi[e.key]!()
}
const balik = () => (s.orientasi = lawanDari(s.orientasi))
onMounted(() => window.addEventListener('keydown', tekan))
onBeforeUnmount(() => window.removeEventListener('keydown', tekan))
</script>

<template>
  <main v-if="s.partai" class="halaman">
    <div class="kiri">
      <template v-for="(w, i) in [lawanDari(s.orientasi), s.orientasi]" :key="i">
        <div v-if="i === 1" class="arena">
          <BilahEval :skor="papan.skor" :orientasi="s.orientasi" />
          <PapanCatur
            :fen="papan.fen"
            :orientasi="s.orientasi"
            :langkah-terakhir="papan.terakhir"
            :panah="papan.panah"
            :sorot="papan.sorot"
            :san="papan.san"
            :tanda="papan.tanda"
            :bisa-jalan="bisaJalan"
            @langkah="gerak"
          />
        </div>
        <div class="pemain">
          <i :class="w === 'w' ? 'putih' : 'hitam'" />
          <strong>{{ pemain(w).nama }}</strong>
          <span v-if="pemain(w).elo" class="redup angka">{{ pemain(w).elo }}</span>
          <span v-if="w === s.aku" class="redup">(kamu)</span>
          <span v-if="jam(w)" class="jam angka" :class="{ sepi: j.aktif }" title="Sisa waktu di posisi ini">{{ jam(w) }}</span>
          <span v-if="s.laporan" class="akurasi angka">Akurasi {{ akurasiRapi(pemain(w).akurasi) }}</span>
        </div>
      </template>

      <nav class="kendali" aria-label="Navigasi langkah">
        <button class="tombol" type="button" aria-label="Ke posisi awal" :disabled="!!s.coba" @click="s.lompat(0)"><svg viewBox="0 0 20 20"><path d="M5 4v12M16 4l-7 6 7 6z" /></svg></button>
        <button class="tombol" type="button" aria-label="Mundur satu langkah" :disabled="modeCoba && !j.aktif" @click="s.geser(-1)"><svg viewBox="0 0 20 20"><path d="m14 4-7 6 7 6z" /></svg></button>
        <button class="tombol" type="button" aria-label="Maju satu langkah" :disabled="modeCoba && !j.aktif" @click="s.geser(1)"><svg viewBox="0 0 20 20"><path d="m6 4 7 6-7 6z" /></svg></button>
        <button class="tombol" type="button" aria-label="Ke posisi akhir" :disabled="!!s.coba" @click="s.lompat(s.partai.langkah.length)"><svg viewBox="0 0 20 20"><path d="M15 4v12M4 4l7 6-7 6z" /></svg></button>
        <button class="tombol" type="button" @click="balik">Balik papan</button>
        <button v-if="s.laporan" class="tombol" type="button" :aria-pressed="tampilPanah" @click="tampilPanah = !tampilPanah">Panah</button>
      </nav>

      <GrafikEval v-if="s.laporan" class="grafik-partai" :laporan="s.laporan" :ply="s.ply" :momen="s.plyMomen" @pilih="s.lompat" />
    </div>

    <div class="kanan">
      <p v-if="mesin.kabar" class="kabar">{{ mesin.kabar }}</p>
      <p v-if="s.galat" class="galat">{{ s.galat }}</p>

      <section v-if="sibuk" class="proses">
        <h2>{{ s.status === 'menyiapkan' ? 'Menyiapkan engine…' : 'Menganalisa partai…' }}</h2>
        <progress :value="s.progres.selesai" :max="s.progres.total" />
        <p class="redup angka">
          {{ s.status === 'menyiapkan' ? 'Pemuatan pertama bisa makan waktu beberapa detik.' : `Posisi ${s.progres.selesai} dari ${s.progres.total}` }}
        </p>
        <button class="tombol" type="button" @click="s.batal()">Batal</button>
      </section>
      <section v-else-if="!s.laporan && s.status === 'siap' && !j.aktif" class="proses">
        <h2>Partai ini belum dianalisa</h2>
        <p class="redup">Kamu tetap bisa menyusuri langkahnya.</p>
        <button class="tombol utama" type="button" @click="s.analisa()">Analisa partai</button>
      </section>

      <div v-if="!s.laporan && !sibuk && j.aktif" class="sorotan"><PanelJelajah /></div>
      <template v-if="s.laporan && !sibuk">
        <div class="sorotan">
          <PanelJelajah v-if="j.aktif" />
          <PanelCoba v-else-if="s.coba" />
          <KartuLangkah v-else />
        </div>
        <div class="tab" role="tablist">
          <button v-for="[k, n] in [['momen', `${s.momen.length || ''} momen terpenting`.trim()], ['langkah', 'Langkah'], ['ringkasan', 'Ringkasan']] as const" :key="k" role="tab" type="button" :aria-selected="tab === k" @click="tab = k">{{ n }}</button>
        </div>
      </template>

      <div class="isi-tab" :class="{ lembar: !s.laporan || tab === 'langkah' }" role="tabpanel">
        <DaftarLangkah v-if="!s.laporan || tab === 'langkah'" :partai="s.partai" :laporan="s.laporan" :ply="s.ply" :momen="s.plyMomen" @pilih="s.lompat" />
        <MomenPenting v-else-if="tab === 'momen'" />
        <template v-else>
          <TabelRingkasan :partai="s.partai" :laporan="s.laporan" :aku="s.aku" @lompat="s.lompatKeLabel" />
          <RingkasanWaktu v-if="s.waktuku" :waktu="s.waktuku" />
          <dl>
            <dt>Hasil</dt><dd>{{ s.partai.hasil }}</dd>
            <template v-if="s.partai.tanggal"><dt>Tanggal</dt><dd>{{ tanggalRapi(s.partai.tanggal) }}</dd></template>
            <template v-if="s.laporan.pembukaan?.nama"><dt>Pembukaan</dt><dd>{{ s.laporan.pembukaan.nama }}</dd></template>
            <dt>Engine</dt><dd>{{ NAMA_VARIAN[s.mentah!.varian] }}, tingkat {{ s.mentah!.tingkat }}</dd>
          </dl>
          <div class="aksi">
            <button class="tombol" type="button" :disabled="sibuk" @click="s.analisa()">Analisa ulang</button>
            <button class="tombol" type="button" @click="s.gantiSisi(lawanDari(s.aku))">Aku main sebagai {{ s.aku === 'w' ? 'Hitam' : 'Putih' }}</button>
          </div>
        </template>
      </div>
    </div>
  </main>
  <main v-else class="kosong">
    <p v-if="s.galat" class="galat">{{ s.galat }}</p>
    <p v-else class="redup">Membuka partai…</p>
    <RouterLink v-if="s.galat" to="/" class="tombol">Kembali ke beranda</RouterLink>
  </main>
</template>

<style scoped>
.halaman {
  display: grid;
  gap: 1rem;
  padding: 0 clamp(0.5rem, 2vw, 1.5rem) 1rem;
}
.kiri,
.kanan {
  min-width: 0;
}
.kiri {
  display: grid;
  gap: 0.4rem;
  align-content: start;
}
.arena {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  gap: 6px;
  container-type: inline-size;
}
.pemain {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  min-width: 0;
  line-height: 1.3;
}
.pemain strong {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.pemain i {
  flex: none;
  width: 14px;
  height: 14px;
  border: 1.5px solid var(--tinta-2);
  border-radius: 3px;
}
.pemain .putih { background: #fff; }
.pemain .hitam { background: #1a2340; }
.jam {
  margin-left: auto;
  padding: 0 0.45rem;
  border-radius: 4px;
  background: var(--kertas);
  border: 1px solid var(--garis);
  font-weight: 700;
}
.jam.sepi {
  opacity: 0.45;
}
.jam + .akurasi {
  margin-left: 0;
}
.akurasi {
  margin-left: auto;
  font-weight: 700;
  white-space: nowrap;
}
.kendali {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem;
}
.kendali .tombol {
  flex: 1 0 auto;
  padding-inline: 0.6rem;
}
.kendali svg {
  width: 20px;
  height: 20px;
  fill: currentColor;
  stroke: currentColor;
  stroke-width: 2;
  stroke-linejoin: round;
}
.kendali [aria-pressed='true'] {
  background: var(--pena-lembut);
  border-color: var(--pena);
}
.kanan {
  display: flex;
  flex-direction: column;
  background: var(--kertas);
  border: 1px solid var(--garis);
  border-radius: var(--lengkung);
  overflow: hidden;
}
.sorotan,
.proses {
  padding: 1rem;
}
.proses {
  display: grid;
  gap: 0.6rem;
  justify-items: start;
}
.proses h2 {
  font-size: 1.25rem;
}
progress {
  width: 100%;
  height: 12px;
  accent-color: var(--pena);
}
.kabar,
.kanan > .galat {
  padding: 0.7rem 1rem;
  background: var(--kertas-2);
  border-bottom: 1px solid var(--garis);
}
.tab {
  display: flex;
  border-block: 1px solid var(--garis);
  background: var(--kertas-2);
}
.tab button {
  flex: 1 1 auto;
  min-height: 44px;
  padding: 0.3rem 0.5rem;
  border: 0;
  border-bottom: 3px solid transparent;
  background: none;
  font-weight: 600;
  color: var(--tinta-2);
  cursor: pointer;
}
.tab button[aria-selected='true'] {
  color: var(--tinta);
  border-bottom-color: var(--pena);
  background: var(--kertas);
}
.tab button:focus-visible {
  outline-offset: -3px;
}
.isi-tab {
  padding: 0.9rem 1rem;
}
.isi-tab.lembar {
  padding: 0;
  height: 60dvh;
  border-top: 1px solid var(--garis);
}
dl {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 0.25rem 1rem;
  margin: 1rem 0;
}
dt { color: var(--tinta-2); }
dd { margin: 0; }
.aksi {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}
.kosong {
  display: grid;
  justify-items: center;
  gap: 1rem;
  padding: 4rem 1rem;
}

@media (max-width: 899px) {
  /* Asisten tepat di bawah papan, grafik paling bawah. */
  .halaman {
    gap: 0.4rem;
  }
  .kiri {
    display: contents;
  }
  .kanan {
    order: 1;
    margin-top: 0.3rem;
  }
  .grafik-partai {
    order: 2;
    margin-top: 0.6rem;
  }
}

@media (min-width: 900px) {
  .halaman {
    /* Papan dibatasi tinggi layar supaya papan, tombol, dan grafik terlihat tanpa menggulir. */
    --papan: round(down, min(calc(100dvh - var(--atas) - 262px), 56vw, 820px), 8px);
    grid-template-columns: calc(var(--papan) + 32px) minmax(360px, 560px);
    justify-content: center;
    gap: 1.25rem;
  }
  .kanan {
    height: calc(100dvh - var(--atas) - 1rem);
    position: sticky;
    top: 0.5rem;
  }
  .sorotan {
    flex: none;
    max-height: 55%;
    overflow-y: auto;
  }
  .isi-tab {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
  }
  .isi-tab.lembar {
    height: auto;
    overflow: hidden;
  }
}
</style>
