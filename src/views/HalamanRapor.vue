<script setup lang="ts">
import { computed, onMounted, watch } from 'vue'
import { useRouter } from 'vue-router'
import AsistenBicara from '@/components/AsistenBicara.vue'
import GrafikTren from '@/components/GrafikTren.vue'
import { ucapkan } from '@/lib/asisten/bicara'
import { akurasiRapi, NAMA_WARNA, persen, tanggalRapi } from '@/lib/format'
import { JENIS } from '@/lib/rapor/jenis'
import { BATAS_DATA, type BarisPembukaan } from '@/lib/rapor/rapor'
import { BATAS_PEMBUKAAN, type Fase, type Kesalahan, type Tempo } from '@/lib/rapor/ringkas'
import { useAntrean } from '@/stores/antrean'
import { useCadangan } from '@/stores/cadangan'
import { useRapor } from '@/stores/rapor'

const s = useRapor()
const antrean = useAntrean()
const cadangan = useCadangan()
const router = useRouter()
onMounted(() => s.muat())
watch([() => antrean.jumlah.selesai, () => cadangan.versiData], () => s.muat())

const r = computed(() => s.rapor)
const cukup = computed(() => s.data.length >= BATAS_DATA.partaiMinimal)
const PILIHAN = [20, 50]
const pilihan = computed(() => PILIHAN.filter((n) => s.data.length > n))

const NAMA_FASE: Record<Fase, string> = { pembukaan: 'Pembukaan', tengah: 'Permainan tengah', akhir: 'Permainan akhir' }
const ARTI_FASE: Record<Fase, string> = {
  pembukaan: `${BATAS_PEMBUKAAN} langkah pertama`,
  tengah: 'setelah pembukaan',
  akhir: 'buahnya tinggal sedikit',
}
const NAMA_TEMPO: Record<Tempo, string> = {
  terburu: 'Terburu-buru',
  biasa: 'Tempo biasa',
  lama: 'Mikir lama',
  kepepet: 'Kepepet waktu',
}
const KESAN: Record<NonNullable<BarisPembukaan['kesan']>, string> = {
  tertinggal: 'Sering sudah tertinggal setelah pembukaan. Pelajari lagi langkah awalnya.',
  belakangan: 'Posisimu baik setelah pembukaan. Kalahnya datang belakangan.',
  andalan: 'Ini andalanmu: posisinya baik dan sering menang.',
}

const bicara = computed(() => {
  const x = r.value
  const kuat = x.fase.find((f) => f.putusan === 'kuat')
  const kalimat = x.terlemah
    ? [
        ucapkan('rapor-lemah', {
          nama: JENIS[x.terlemah.jenis].nama.toLowerCase(),
          jumlah: x.terlemah.jumlah,
          partai: x.terlemah.partai,
        }),
      ]
    : [ucapkan('rapor-rata')]
  if (kuat) kalimat.push(ucapkan('rapor-fase-kuat', { fase: NAMA_FASE[kuat.fase].toLowerCase() }))
  if (x.arahTren?.putusan === 'naik') kalimat.push(ucapkan('rapor-naik'))
  if (x.partai < BATAS_DATA.partaiCukup) kalimat.push(ucapkan('rapor-awal', { partai: x.partai }))
  return kalimat
})

const faseMaks = computed(() => Math.max(...r.value.fase.flatMap((f) => [f.rata, f.rataLawan]), 0.1))
const faseLemah = computed(() => r.value.fase.filter((f) => f.putusan === 'lemah').map((f) => NAMA_FASE[f.fase].toLowerCase()))
const tempoMaks = computed(() => Math.max(...r.value.tempo.map((t) => t.rasio), 0.1))
const tempoBiasa = computed(() => r.value.tempo.find((t) => t.tempo === 'biasa'))
const satu = (x: number) => x.toFixed(1).replace('.', ',')

const nomor = (k: Kesalahan) => `${Math.ceil(k.ply / 2)}${k.ply % 2 ? '.' : '…'} ${k.san}`
const asal = (k: Kesalahan) => s.partaiUntuk.get(k.partaiId)
const buka = (id: string) => router.push({ name: 'partai', params: { id } })
</script>

<template>
  <main v-if="s.status === 'memuat'" class="pesan">
    <p class="redup" role="status">Membaca partaimu…<template v-if="s.progres.total"> {{ s.progres.selesai }} dari {{ s.progres.total }}</template></p>
  </main>
  <main v-else-if="s.status === 'gagal'" class="pesan">
    <p class="galat">Rapor gagal dimuat. Muat ulang halaman ini, atau cek apakah penyimpanan situs diblokir.</p>
    <button class="tombol" type="button" @click="s.muat()">Coba lagi</button>
  </main>

  <main v-else-if="!cukup" class="pesan">
    <h1>Rapor belum bisa dibuat</h1>
    <AsistenBicara suasana="mikir">
      <p>{{ ucapkan('rapor-kurang', { perlu: BATAS_DATA.partaiMinimal, ada: s.data.length }) }}</p>
    </AsistenBicara>
    <p>Ambil partaimu dari chess.com, centang beberapa, lalu analisa sekaligus. Hasil yang bisa dipegang butuh sekitar {{ BATAS_DATA.partaiCukup }} partai.</p>
    <RouterLink to="/" class="tombol utama">Pilih partai</RouterLink>
  </main>

  <main v-else class="rapor">
    <header>
      <div>
        <h1>Rapormu</h1>
        <p class="redup angka">
          {{ r.partai }} partai: {{ r.skor.menang }} menang, {{ r.skor.remis }} remis, {{ r.skor.kalah }} kalah. Rata-rata akurasi {{ akurasiRapi(r.akurasi) }}.
        </p>
      </div>
      <label v-if="pilihan.length">
        <span class="khusus-pembaca">Partai yang dihitung</span>
        <select v-model.number="s.terakhir" class="isian">
          <option :value="0">Semua partai</option>
          <option v-for="n in pilihan" :key="n" :value="n">{{ n }} partai terakhir</option>
        </select>
      </label>
    </header>

    <AsistenBicara :suasana="r.arahTren?.putusan === 'naik' ? 'senang' : 'biasa'">
      <p v-for="(k, i) in bicara" :key="i">{{ k }}</p>
    </AsistenBicara>

    <section class="kartu">
      <h2>Kesalahan yang paling merugikan</h2>
      <p class="redup">Diurutkan dari total peluang menang yang hilang. Klik untuk melihat contoh dan melatihnya.</p>
      <div v-if="r.jenis.length" class="jenis">
        <details v-for="(j, i) in r.jenis" :key="j.jenis" :open="i === 0">
          <summary>
            <span class="nama"><mark v-if="j === r.terlemah">{{ JENIS[j.jenis].nama }}</mark><template v-else>{{ JENIS[j.jenis].nama }}</template></span>
            <span class="redup angka">{{ j.jumlah }} kali di {{ j.partai }} partai</span>
            <span class="lajur"><i :style="{ width: `${(j.hilang / r.jenis[0]!.hilang) * 100}%` }" /></span>
          </summary>
          <div class="isi">
            <p>{{ JENIS[j.jenis].arti }}</p>
            <p><strong>Coba ini:</strong> {{ JENIS[j.jenis].saran }}</p>
            <ul>
              <li v-for="k in j.contoh" :key="`${k.partaiId}-${k.ply}`">
                <RouterLink :to="{ name: 'partai', params: { id: k.partaiId }, query: { ply: k.ply } }">{{ nomor(k) }}</RouterLink>
                <span class="redup angka"> peluang turun {{ persen(k.hilang) }}, lawan {{ asal(k)?.lawan }}<template v-if="asal(k)?.tanggal">, {{ tanggalRapi(asal(k)!.tanggal) }}</template></span>
              </li>
            </ul>
            <RouterLink class="tombol" :class="{ utama: i === 0 }" :to="{ name: 'latihan', query: { jenis: j.jenis } }">{{ s.terakhir ? 'Latih jenis ini' : `Latih ${j.soal} soal jenis ini` }}</RouterLink>
          </div>
        </details>
      </div>
      <p v-if="r.tanpaJenis" class="redup kaki">
        {{ r.tanpaJenis }} dari {{ r.kesalahan }} kesalahanmu tidak masuk daftar ini, karena alasannya tidak bisa dibuktikan dengan satu pola. Biasanya soal posisi.
      </p>
    </section>

    <div class="dua">
      <section class="kartu">
        <h2>Fase permainan</h2>
        <p>
          <template v-if="faseLemah.length">Dibanding lawan, kamu lebih banyak rugi di <strong>{{ faseLemah.join(' dan ') }}</strong>.</template>
          <template v-else>Tidak ada fase yang jelas lebih lemah dari lawan-lawanmu.</template>
        </p>
        <dl class="batang">
          <template v-for="f in r.fase" :key="f.fase">
            <dt>{{ NAMA_FASE[f.fase] }} <span class="redup">{{ ARTI_FASE[f.fase] }}</span></dt>
            <dd v-if="f.langkah" class="angka">
              <span class="siapa">Kamu</span><span class="lajur"><i :style="{ width: `${(f.rata / faseMaks) * 100}%` }" /></span><b>{{ satu(f.rata) }}</b>
              <span class="siapa redup">Lawan</span><span class="lajur"><i class="lawan" :style="{ width: `${(f.rataLawan / faseMaks) * 100}%` }" /></span><span class="redup">{{ satu(f.rataLawan) }}</span>
            </dd>
            <dd v-else class="redup kosong">Belum ada langkah di fase ini</dd>
          </template>
        </dl>
        <p class="redup kaki">Rata-rata peluang menang (%) yang hilang tiap langkah. Makin kecil makin baik.</p>
      </section>

      <section class="kartu">
        <h2>Waktu berpikir</h2>
        <template v-if="r.tempo.length">
          <p v-if="r.tempoBuruk && tempoBiasa">
            Kamu lebih sering salah saat <strong>{{ NAMA_TEMPO[r.tempoBuruk.tempo].toLowerCase() }}</strong>: {{ satu(r.tempoBuruk.rasio) }} kesalahan per 100 langkah, dibanding {{ satu(tempoBiasa.rasio) }} di tempo biasa.
          </p>
          <p v-else>Belum terbukti kamu lebih sering salah saat buru-buru atau kepepet waktu.</p>
          <dl class="batang">
            <template v-for="t in r.tempo" :key="t.tempo">
              <dt>{{ NAMA_TEMPO[t.tempo] }} <span class="redup angka">{{ t.langkah }} langkah</span></dt>
              <dd class="satu angka"><span class="lajur"><i :class="{ lawan: t.tempo === 'biasa' }" :style="{ width: `${(t.rasio / tempoMaks) * 100}%` }" /></span><b>{{ satu(t.rasio) }}</b></dd>
            </template>
          </dl>
          <p class="redup kaki">Kesalahan per 100 langkah, tanpa langkah buku. Posisi sulit memang butuh mikir lama, jadi "mikir lama" bukan penyebab salah.</p>
        </template>
        <p v-else class="redup">Partai-partai ini tidak punya catatan jam. Partai dari chess.com biasanya punya, kecuali partai harian.</p>
      </section>
    </div>

    <section class="kartu">
      <h2>Akurasi dari waktu ke waktu</h2>
      <p v-if="r.arahTren?.putusan">
        Akurasimu <strong>{{ r.arahTren.putusan }}</strong>: rata-rata {{ satu(r.arahTren.awal) }} di paruh pertama, {{ satu(r.arahTren.akhir) }} di paruh kedua.
      </p>
      <p v-else-if="r.arahTren">Belum ada perubahan yang jelas. Naik turunnya masih wajar.</p>
      <p v-else class="redup">Arahnya baru bisa dinilai setelah {{ BATAS_DATA.partaiTren }} partai.</p>
      <GrafikTren :tren="r.tren" @pilih="buka" />
    </section>

    <section class="kartu">
      <h2>Pembukaan</h2>
      <p v-if="!r.pembukaan.length" class="redup">Belum ada pembukaan yang kamu mainkan lebih dari sekali.</p>
      <div v-else class="geser">
        <table class="angka">
          <thead>
            <tr>
              <th scope="col">Pembukaan</th>
              <th scope="col">Partai</th>
              <th scope="col" title="Menang, remis, kalah">M / R / K</th>
              <th scope="col" class="lebar">Akurasi</th>
              <th scope="col" class="akhir">Peluang setelah {{ BATAS_PEMBUKAAN }} langkah</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="p in r.pembukaan" :key="p.warna + p.nama">
              <th scope="row">
                {{ p.nama }} <span class="redup">sebagai {{ NAMA_WARNA[p.warna] }}</span>
                <small v-if="p.kesan">{{ KESAN[p.kesan] }}</small>
              </th>
              <td>{{ p.partai }}</td>
              <td>{{ p.menang }} / {{ p.remis }} / {{ p.kalah }}</td>
              <td class="lebar">{{ akurasiRapi(p.akurasi) }}</td>
              <td>{{ p.setelahPembukaan === null ? '–' : persen(p.setelahPembukaan) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p class="redup kaki">Hanya pembukaan yang dimainkan minimal 2 kali. Catatan muncul mulai {{ BATAS_DATA.partaiPembukaan }} partai, dan 3 partai pun masih bisa kebetulan.</p>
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
h1 {
  font-size: clamp(1.7rem, 5vw, 2.4rem);
}
.rapor {
  display: grid;
  gap: 1.25rem;
  max-width: 960px;
  margin: 0 auto;
  padding: clamp(0.75rem, 3vw, 1.75rem) clamp(0.75rem, 3vw, 1.5rem) 3rem;
}
header {
  display: flex;
  flex-wrap: wrap;
  align-items: end;
  justify-content: space-between;
  gap: 0.75rem;
}
.kartu {
  display: grid;
  gap: 0.75rem;
  align-content: start;
  min-width: 0;
  padding: 1.1rem 1.25rem;
  background: var(--kertas);
  border: 1px solid var(--garis);
  border-radius: var(--lengkung);
}
h2 {
  font-size: 1.2rem;
}
.dua {
  display: grid;
  gap: 1.25rem;
}
.kaki {
  font-size: 0.88rem;
}
.lajur {
  display: block;
  height: 10px;
  border-radius: 0 4px 4px 0;
  background: var(--kertas-2);
}
.lajur i {
  display: block;
  height: 100%;
  min-width: 2px;
  border-radius: 0 4px 4px 0;
  background: var(--pena);
}
.lajur i.lawan {
  background: var(--l-baik);
}

.jenis details {
  border-top: 1px solid var(--garis);
}
summary {
  display: grid;
  grid-template-columns: 1.1rem 1fr auto;
  align-items: center;
  gap: 0.3rem 0.4rem;
  padding: 0.7rem 0;
  cursor: pointer;
  list-style: none;
}
summary::-webkit-details-marker {
  display: none;
}
summary::before {
  content: '';
  width: 7px;
  height: 7px;
  border: solid var(--tinta-2);
  border-width: 0 2px 2px 0;
  transform: rotate(-45deg);
  transition: transform 0.15s;
}
details[open] > summary::before {
  transform: rotate(45deg);
}
summary .lajur {
  grid-column: 2 / -1;
}
.nama {
  font-weight: 700;
}
mark {
  padding: 0 0.25rem;
  background: var(--stabilo);
  color: var(--stabilo-tinta);
}
.isi {
  display: grid;
  justify-items: start;
  gap: 0.6rem;
  padding: 0.1rem 0 1rem 1.5rem;
}
ul {
  display: grid;
  gap: 0.3rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

.batang {
  display: grid;
  gap: 0.25rem;
  margin: 0;
}
.batang dt {
  font-weight: 600;
}
.batang dt .redup {
  font-weight: 400;
  font-size: 0.88rem;
}
.batang dd {
  display: grid;
  grid-template-columns: 3.2rem 1fr 2.4rem;
  align-items: center;
  gap: 0.1rem 0.5rem;
  margin: 0 0 0.6rem;
}
.batang dd.satu {
  grid-template-columns: 1fr 2.4rem;
}
.batang dd.kosong {
  display: block;
}
.batang dd > :nth-child(3n),
.batang dd.satu > :nth-child(2) {
  text-align: right;
}
.siapa {
  font-size: 0.88rem;
}

.geser {
  overflow-x: auto;
}
table {
  width: 100%;
  border-collapse: collapse;
}
th,
td {
  padding: 0.5rem 0.4rem;
  text-align: right;
  vertical-align: top;
  white-space: nowrap;
}
thead th {
  font-size: 0.88rem;
  color: var(--tinta-2);
  white-space: normal;
  vertical-align: bottom;
}
th:first-child {
  padding-left: 0;
  text-align: left;
  white-space: normal;
  min-width: 11rem;
}
.akhir {
  max-width: 7.5rem;
}
tbody th {
  font-weight: 600;
}
tbody th .redup,
tbody th small {
  font-weight: 400;
}
tbody th small {
  display: block;
  font-size: 0.88rem;
}
tbody tr {
  border-top: 1px solid var(--garis);
}
@media (min-width: 760px) {
  .dua {
    grid-template-columns: 1fr 1fr;
  }
}
@media (max-width: 560px) {
  .lebar {
    display: none;
  }
  th:first-child {
    min-width: 8rem;
  }
}
@media (max-width: 480px) {
  .kartu {
    padding: 1rem 0.9rem;
  }
  .isi {
    padding-left: 0;
  }
}
</style>
