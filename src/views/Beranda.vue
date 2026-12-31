<script setup lang="ts">
import { computed, onMounted, ref, shallowRef } from 'vue'
import { useRouter } from 'vue-router'
import { bacaPgn, pisahPgn } from '@/lib/catur/pgn'
import { akurasiRapi, NAMA_WARNA, tanggalRapi } from '@/lib/format'
import { daftarPartai, hapusPartai, simpanPartai, ambilPartai, type PartaiTersimpan } from '@/lib/simpan/db'
import { ambilPartaiBulan, type PartaiChesscom } from '@/lib/sumber/chesscom'
import type { Partai, Warna } from '@/lib/tipe'
import { usePengaturan } from '@/stores/pengaturan'

const atur = usePengaturan()
const router = useRouter()

const tersimpan = shallowRef<PartaiTersimpan[]>([])
const muatTersimpan = async () => (tersimpan.value = await daftarPartai())
onMounted(() => muatTersimpan().catch((e) => console.error(e)))

const adaAnalisa = computed(() => tersimpan.value.some((p) => p.akurasiku !== undefined))

const samaNama = (a: string) => !!atur.username && a.toLowerCase() === atur.username.toLowerCase()

// ---------- Tempel PGN ----------
const teksPgn = ref('')
const galatPgn = ref('')
const sisiPgn = ref<'otomatis' | Warna>('otomatis')
const pilihan = shallowRef<Partai[]>([])

function kirimPgn() {
  galatPgn.value = ''
  pilihan.value = []
  try {
    const potongan = pisahPgn(teksPgn.value)
    if (potongan.length <= 1) return bukaPartai(bacaPgn(teksPgn.value), sisiPgn.value)
    pilihan.value = potongan.flatMap((p) => {
      try {
        return [bacaPgn(p)]
      } catch {
        return []
      }
    })
    if (!pilihan.value.length) galatPgn.value = 'Tidak ada partai yang bisa dibaca dari teks ini.'
  } catch (e) {
    galatPgn.value = e instanceof Error ? e.message : String(e)
  }
}

async function bukaPartai(p: Partai, sisi: 'otomatis' | Warna = 'otomatis') {
  try {
    const lama = await ambilPartai(p.id)
    const aku = sisi !== 'otomatis' ? sisi : samaNama(p.hitam) ? 'b' : samaNama(p.putih) ? 'w' : (lama?.aku ?? 'w')
    await simpanPartai({
      ...lama,
      id: p.id,
      pgn: p.pgn,
      putih: p.putih,
      hitam: p.hitam,
      hasil: p.hasil,
      tanggal: p.tanggal,
      aku,
      disimpan: Date.now(),
    })
    await router.push({ name: 'partai', params: { id: p.id } })
  } catch (e) {
    console.error(e)
    galatPgn.value = 'Partai gagal disimpan di browser. Cek apakah penyimpanan situs diblokir (misalnya mode privat).'
  }
}

// ---------- chess.com ----------
const kini = new Date()
const bulan = ref(`${kini.getFullYear()}-${String(kini.getMonth() + 1).padStart(2, '0')}`)
const daftarCc = shallowRef<PartaiChesscom[] | null>(null)
const memuatCc = ref(false)
const galatCc = ref('')
const batasTampil = ref(20)

async function ambilCc() {
  const [t, b] = bulan.value.split('-').map(Number)
  if (!t || !b) return void (galatCc.value = 'Pilih bulannya dulu.')
  memuatCc.value = true
  galatCc.value = ''
  daftarCc.value = null
  batasTampil.value = 20
  try {
    daftarCc.value = await ambilPartaiBulan(atur.username, t, b)
  } catch (e) {
    galatCc.value = e instanceof Error ? e.message : String(e)
  } finally {
    memuatCc.value = false
  }
}
const KELAS: Record<string, string> = { bullet: 'Bullet', blitz: 'Blitz', rapid: 'Rapid', daily: 'Harian' }
const REMIS = ['agreed', 'repetition', 'stalemate', 'insufficient', '50move', 'timevsinsufficient']
const barisCc = computed(() =>
  (daftarCc.value ?? []).slice(0, batasTampil.value).map((g) => {
    const aku: Warna = samaNama(g.black.username) ? 'b' : 'w'
    const [saya, lawan] = aku === 'w' ? [g.white, g.black] : [g.black, g.white]
    return {
      g,
      aku,
      lawan,
      hasil: saya.result === 'win' ? 'Menang' : REMIS.includes(saya.result) ? 'Remis' : 'Kalah',
      tanggal: new Date(g.end_time * 1000).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' }),
    }
  }),
)
function bukaCc(g: PartaiChesscom, aku: Warna) {
  galatCc.value = ''
  try {
    void bukaPartai(bacaPgn(g.pgn!), aku)
  } catch (e) {
    galatCc.value = e instanceof Error ? e.message : String(e)
  }
}

async function hapus(p: PartaiTersimpan) {
  if (!confirm(`Hapus partai ${p.putih} vs ${p.hitam} beserta analisanya?`)) return
  await hapusPartai(p.id)
  await muatTersimpan()
}
</script>

<template>
  <main>
    <h1>Partai mana yang mau kita bedah?</h1>

    <div class="masukan">
      <section>
        <h2>Ambil dari chess.com</h2>
        <form class="cc" @submit.prevent="ambilCc">
          <label>Username
            <input v-model.trim="atur.username" class="isian" required autocomplete="off" autocapitalize="off" spellcheck="false" />
          </label>
          <label>Bulan
            <input v-model="bulan" class="isian" type="month" min="2007-01" required placeholder="2026-12" />
          </label>
          <button class="tombol utama" type="submit" :disabled="memuatCc">{{ memuatCc ? 'Mengambil…' : 'Ambil partai' }}</button>
        </form>
        <p v-if="galatCc" class="galat" role="alert">{{ galatCc }}</p>
        <p v-else-if="daftarCc && !daftarCc.length" class="redup">Tidak ada partai catur standar di bulan ini.</p>
        <ul v-if="barisCc.length" class="daftar gulir">
          <li v-for="b in barisCc" :key="b.g.url">
            <button type="button" class="baris" @click="bukaCc(b.g, b.aku)">
              <span class="hasil" :class="b.hasil">{{ b.hasil }}</span>
              <span class="utama-baris">lawan <strong>{{ b.lawan.username }}</strong> <span class="redup angka">{{ b.lawan.rating }}</span></span>
              <span class="redup">{{ NAMA_WARNA[b.aku] }}, {{ KELAS[b.g.time_class] ?? b.g.time_class }}, {{ b.tanggal }}</span>
            </button>
          </li>
          <li v-if="daftarCc!.length > batasTampil"><button class="tombol polos" type="button" @click="batasTampil += 30">Tampilkan lagi</button></li>
        </ul>
      </section>

      <section>
        <h2>Tempel PGN</h2>
        <form class="pgn" @submit.prevent="kirimPgn">
          <label class="khusus-pembaca" for="pgn">Teks PGN</label>
          <textarea id="pgn" v-model="teksPgn" class="isian" rows="7" spellcheck="false" placeholder="Di chess.com: buka partai, Share, lalu tab PGN. Salin dan tempel di sini." />
          <div class="sisi">
            <label>Aku main
              <select v-model="sisiPgn" class="isian">
                <option value="otomatis">Kenali dari username</option>
                <option value="w">Putih</option>
                <option value="b">Hitam</option>
              </select>
            </label>
            <button class="tombol utama" type="submit" :disabled="!teksPgn.trim()">Analisa partai</button>
          </div>
        </form>
        <p v-if="galatPgn" class="galat" role="alert">{{ galatPgn }}</p>
        <template v-if="pilihan.length">
          <p>Ada {{ pilihan.length }} partai. Pilih salah satu:</p>
          <ul class="daftar gulir">
            <li v-for="p in pilihan" :key="p.id">
              <button type="button" class="baris" @click="bukaPartai(p, sisiPgn)">
                <span class="hasil angka">{{ p.hasil }}</span>
                <span class="utama-baris"><strong>{{ p.putih }}</strong> vs <strong>{{ p.hitam }}</strong></span>
                <span class="redup">{{ tanggalRapi(p.tanggal) }}</span>
              </button>
            </li>
          </ul>
        </template>
      </section>
    </div>

    <section v-if="tersimpan.length" class="riwayat">
      <div class="judul-riwayat">
        <h2>Partai tersimpan</h2>
        <RouterLink v-if="adaAnalisa" to="/latihan" class="tombol">Latihan dari kesalahanmu</RouterLink>
      </div>
      <ul class="daftar">
        <li v-for="p in tersimpan" :key="p.id">
          <RouterLink class="baris" :to="{ name: 'partai', params: { id: p.id } }">
            <span class="hasil angka">{{ p.hasil }}</span>
            <span class="utama-baris"><strong>{{ p.putih }}</strong> vs <strong>{{ p.hitam }}</strong></span>
            <span class="redup angka">{{ p.akurasiku !== undefined ? `Akurasimu ${akurasiRapi(p.akurasiku)}` : 'Belum dianalisa' }}</span>
          </RouterLink>
          <button class="tombol polos" type="button" :aria-label="`Hapus ${p.putih} vs ${p.hitam}`" @click="hapus(p)">Hapus</button>
        </li>
      </ul>
    </section>
  </main>
</template>

<style scoped>
main {
  max-width: 1080px;
  margin: 0 auto;
  padding: clamp(1rem, 4vw, 2.5rem) clamp(0.75rem, 3vw, 1.5rem) 3rem;
}
h1 {
  font-size: clamp(1.7rem, 5vw, 2.6rem);
  font-weight: 750;
  letter-spacing: -0.015em;
  margin-bottom: 1.5rem;
}
h2 {
  font-size: 1.2rem;
}
.masukan {
  display: grid;
  background: var(--kertas);
  border: 1px solid var(--garis);
  border-radius: var(--lengkung);
}
.masukan section {
  display: grid;
  gap: 0.8rem;
  align-content: start;
  min-width: 0;
  padding: 1.25rem;
}
.masukan section + section {
  border-top: 1px solid var(--garis);
}
label {
  display: grid;
  gap: 0.25rem;
  font-weight: 600;
}
.isian {
  font-weight: 400;
}
.cc {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.7rem;
}
.cc .tombol {
  grid-column: 1 / -1;
}
.pgn {
  display: grid;
  gap: 0.7rem;
}
textarea {
  resize: vertical;
}
.sisi {
  display: flex;
  flex-wrap: wrap;
  align-items: end;
  gap: 0.7rem;
}
.sisi label {
  flex: 1 1 170px;
}
.sisi .tombol {
  flex: 1 1 150px;
}
.daftar {
  margin: 0;
  padding: 0;
  list-style: none;
}
.gulir {
  max-height: 340px;
  overflow-y: auto;
}
.daftar li {
  display: flex;
  align-items: center;
  border-top: 1px solid var(--garis);
}
.baris {
  flex: 1;
  min-width: 0;
  display: grid;
  grid-template-columns: 4.2rem 1fr auto;
  align-items: center;
  gap: 0.2rem 0.6rem;
  min-height: 46px;
  padding: 0.4rem 0.25rem;
  border: 0;
  background: none;
  color: inherit;
  text-align: left;
  text-decoration: none;
  cursor: pointer;
}
.baris:hover {
  background: var(--pena-lembut);
}
.utama-baris {
  overflow-wrap: anywhere;
}
.hasil {
  font-weight: 700;
}
.hasil.Menang { color: var(--l-terbaik); }
.hasil.Kalah { color: var(--bahaya); }
:root[data-tema='gelap'] .hasil.Menang { color: #6fd0de; }
.riwayat {
  margin-top: 2rem;
}
.judul-riwayat {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  margin-bottom: 0.6rem;
}
@media (max-width: 560px) {
  .baris {
    grid-template-columns: 4.2rem 1fr;
  }
  .baris > :last-child {
    grid-column: 2;
    font-size: 0.9rem;
  }
}
@media (min-width: 820px) {
  .masukan {
    grid-template-columns: 1fr 1fr;
  }
  .masukan section + section {
    border-top: 0;
    border-left: 1px solid var(--garis);
  }
}
</style>
