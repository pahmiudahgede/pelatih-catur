import { Chess, type Move, type PieceSymbol, type Square } from 'chess.js'
import { NAMA_BUAH, NILAI, daftarBuah, lawanDari, ubahGiliran, untungMakanDi, untungTukar } from '../catur/papan'
import type { Skor, Warna } from '../tipe'
import { besar, daftar, milik, punya } from './bantu'
import type { AturanPenjelasan, Konteks } from './konteks'

/**
 * Alasan yang butuh melihat beberapa langkah sekaligus. Karena buktinya tidak sejelas
 * "buah ini tidak dijaga", tiap aturan juga membandingkan dengan variasi terbaik:
 * kalau akibat yang sama tetap terjadi di sana, berarti itu bukan gara-gara langkah ini.
 */

/** Skor dalam pion dari sudut pandang `warna`. Mat dianggap 10, supaya tidak menenggelamkan yang lain. */
function pion(skor: Skor, warna: Warna): number {
  const putih =
    skor.jenis === 'cp'
      ? Math.max(-10, Math.min(10, skor.nilai / 100))
      : skor.jenis === 'mat'
        ? Math.sign(skor.nilai) * 10
        : skor.pemenang === null
          ? 0
          : skor.pemenang === 'w'
            ? 10
            : -10
  return warna === 'w' ? putih : -putih
}
const turun = (k: Konteks) => pion(k.skorSebelum, k.warna) - pion(k.skorSesudah, k.warna)
const milikSisi = (v: Move[], warna: Warna) => v.filter((m) => m.color === warna)
const skak = (m: Move) => /[+#]$/.test(m.san)

// ---------- Raja dikejar ----------

/** Skak di antara tiga langkah pertama satu pihak. Skak yang langsung dimakan balik bukan kejaran. */
const skakAwal = (v: Move[], warna: Warna) =>
  v.slice(0, 6).filter((m, i) => m.color === warna && skak(m) && v[i + 1]?.to !== m.to)
/** Di permainan akhir raja memang wajar kena skak. Serangan butuh menteri atau beberapa buah. */
const punyaPenyerang = (fen: string, warna: Warna) =>
  daftarBuah(new Chess(fen), warna).reduce((n, b) => n + (b.type === 'p' ? 0 : NILAI[b.type]), 0) >= 9

const rajaDikejar: AturanPenjelasan = {
  id: 'raja-dikejar',
  jenis: 'akibat',
  periksa(k) {
    const kejar = skakAwal(k.hukuman, k.lawan)
    if (kejar.length < 2 || kejar[0] !== k.hukuman[0] || turun(k) < 1) return null
    if (!punyaPenyerang(k.langkah.fenSesudah, k.lawan)) return null
    if (skakAwal(k.seharusnya, k.lawan).length >= kejar.length) return null
    const raja = daftarBuah(new Chess(k.langkah.fenSesudah), k.warna).find((b) => b.type === 'k')!.square
    const urutan = daftar(kejar.map((m) => m.san))
    const rajaku = milik('k', k.pelaku === 'kamu')
    return {
      id: this.id,
      bobot: Math.max(2, k.rugiMateri),
      kunci: k.pelaku === 'kamu' ? this.id : 'raja-dikejar-lawan',
      isi: { si: k.musuh, raja: rajaku, petak: raja, urutan },
      judul: 'Raja dikejar',
      teks: `${besar(rajaku)} di ${raja} bisa dikejar. ${besar(k.musuh)} punya skak beruntun (${urutan}), dan selama itu ${k.pelaku} tidak sempat melakukan hal lain.`,
      sorot: [raja],
      panah: [[kejar[0]!.from, kejar[0]!.to]],
    }
  },
}

const kejarRajaTerlewat: AturanPenjelasan = {
  id: 'raja-dikejar-terlewat',
  jenis: 'terlewat',
  periksa(k) {
    const kejar = skakAwal(k.seharusnya, k.warna)
    if (kejar.length < 2 || kejar[0] !== k.seharusnya[0] || turun(k) < 1) return null
    if (!punyaPenyerang(k.langkah.fenSebelum, k.warna)) return null
    return {
      id: this.id,
      bobot: Math.max(2, k.rugiMateri),
      kunci: this.id,
      isi: { raja: milik('k', k.musuh === 'kamu') },
      judul: 'Serangan ke raja terlewat',
      teks: `Raja ${punya(k.musuh)} bisa dikejar dengan skak beruntun.`,
      rincian: `Urutannya ${daftar(kejar.map((m) => m.san))}.`,
    }
  },
}

// ---------- Pion bebas ----------

const barisRelatif = (p: Square, warna: Warna) => (warna === 'w' ? Number(p[1]) : 9 - Number(p[1]))

/** Tidak ada pion lawan di depannya, di lajur yang sama maupun di sebelahnya. */
function pionBebas(fen: string, petak: Square, warna: Warna): boolean {
  const catur = new Chess(fen, { skipValidation: true })
  const x = petak.charCodeAt(0)
  return !daftarBuah(catur, lawanDari(warna)).some(
    (b) =>
      b.type === 'p' &&
      Math.abs(b.square.charCodeAt(0) - x) <= 1 &&
      barisRelatif(b.square, warna) > barisRelatif(petak, warna),
  )
}

/** Pion yang paling jauh berlari di sebuah variasi: dari mana, sampai baris berapa, berapa langkah. */
function lariPion(v: Move[], warna: Warna) {
  const jejak = new Map<Square, { asal: Square; langkah: Move[] }>()
  for (const m of milikSisi(v, warna)) {
    if (m.piece !== 'p') continue
    const j = jejak.get(m.from) ?? { asal: m.from, langkah: [] }
    jejak.delete(m.from)
    j.langkah.push(m)
    jejak.set(m.to, j)
  }
  return [...jejak.entries()]
    .map(([akhir, j]) => ({ ...j, akhir, baris: barisRelatif(akhir, warna) }))
    .sort((a, b) => b.baris - a.baris || b.langkah.length - a.langkah.length)[0]
}

const pionLawanLari: AturanPenjelasan = {
  id: 'pion-bebas-lari',
  jenis: 'akibat',
  periksa(k) {
    const lari = lariPion(k.hukuman, k.lawan)
    if (!lari || lari.langkah.length < 2 || lari.baris < 6 || turun(k) < 1) return null
    if (!pionBebas(k.langkah.fenSesudah, lari.asal, k.lawan)) return null
    // Pionnya tidak boleh sejauh itu juga di variasi terbaik.
    if ((lariPion(k.seharusnya, k.lawan)?.baris ?? 0) >= lari.baris) return null
    const pionnya = milik('p', k.musuh === 'kamu')
    const urutan = daftar(lari.langkah.map((m) => m.san))
    return {
      id: this.id,
      bobot: 2,
      kunci: this.id,
      isi: { buah: pionnya, petak: lari.asal, urutan },
      judul: 'Pion bebas dibiarkan maju',
      teks: `${besar(pionnya)} di ${lari.asal} adalah pion bebas: tidak ada pion yang bisa menghadangnya. Setelah langkah ini ia bisa maju terus (${urutan}) dan makin dekat promosi.`,
      sorot: [lari.asal],
      panah: [[lari.asal, lari.akhir]],
    }
  },
}

const pionLariTerlewat: AturanPenjelasan = {
  id: 'pion-bebas-lari-terlewat',
  jenis: 'terlewat',
  periksa(k) {
    const m = k.seharusnya[0]
    if (m?.piece !== 'p' || m.captured || turun(k) < 1 || k.langkah.dari === m.from) return null
    if (barisRelatif(m.to, k.warna) < 5 || !pionBebas(k.langkah.fenSebelum, m.from, k.warna)) return null
    return {
      id: this.id,
      bobot: 2,
      kunci: this.id,
      isi: { buah: milik('p', k.pelaku === 'kamu') },
      judul: 'Pion bebas tidak dijalankan',
      teks: `Ada pion bebas ${punya(k.pelaku)} yang siap maju. Makin dekat promosi, makin banyak buah lawan yang terpaksa menjaganya.`,
      rincian: `${m.san} mendorong pion itu.`,
    }
  },
}

// ---------- Rokade ----------

const rokadeTerlewat: AturanPenjelasan = {
  id: 'rokade-terlewat',
  jenis: 'terlewat',
  periksa(k) {
    const m = k.seharusnya[0]
    if (!m?.san.startsWith('O-O') || k.langkah.san.startsWith('O-O') || k.rugiMateri >= 2) return null
    return {
      id: this.id,
      bobot: 1,
      kunci: this.id,
      isi: { raja: milik('k', k.pelaku === 'kamu') },
      judul: 'Raja belum diamankan',
      teks: `Raja ${punya(k.pelaku)} masih di tengah, dan di posisi ini mengamankannya lebih penting daripada hal lain.`,
      rincian: `${m.san} mengamankan raja.`,
    }
  },
}

// ---------- Buah diusir ----------

/** Buah `korban` yang akan rugi kalau pihak lawannya boleh jalan sekali lagi. */
function terancam(fen: string, korban: Warna): Map<Square, PieceSymbol> {
  const hasil = new Map<Square, PieceSymbol>()
  const giliranPenyerang = fen.split(' ')[1] === korban ? ubahGiliran(fen) : fen
  if (!giliranPenyerang) return hasil
  const catur = new Chess(giliranPenyerang, { skipValidation: true })
  for (const b of daftarBuah(catur, korban)) {
    if (b.type !== 'k' && b.type !== 'p' && untungMakanDi(catur, b.square) >= 2) hasil.set(b.square, b.type)
  }
  return hasil
}

const buahDiusir: AturanPenjelasan = {
  id: 'buah-diusir',
  jenis: 'akibat',
  periksa(k) {
    const [m, b] = k.hukuman
    // Efeknya cuma kehilangan waktu, jadi tidak jujur dipakai untuk penurunan yang besar.
    if (!m || !b || m.captured || b.captured || skak(m) || k.rugiMateri >= 1 || turun(k) > 2) return null
    if (NILAI[b.piece] < 3 || NILAI[m.piece] >= NILAI[b.piece]) return null
    const sesudah = new Chess(m.after)
    if (!sesudah.attackers(b.from, k.lawan).includes(m.to)) return null
    if (terancam(m.before, k.warna).has(b.from) || !terancam(m.after, k.warna).has(b.from)) return null
    if (k.seharusnya[1]?.san === m.san) return null
    const buah = milik(b.piece, k.pelaku === 'kamu')
    return {
      id: this.id,
      bobot: 1,
      kunci: this.id,
      isi: { si: k.musuh, pelaku: k.pelaku, langkah: m.san, buah, petak: b.from },
      judul: 'Buah diusir',
      teks: `${besar(k.musuh)} bisa main ${m.san} dan menyerang ${buah} di ${b.from} dengan ${NAMA_BUAH[m.piece]}. Buah itu harus pergi, jadi ${k.musuh} memperbaiki posisinya sementara ${k.pelaku} kehilangan satu langkah.`,
      sorot: [b.from],
      panah: [
        [m.from, m.to],
        [m.to, b.from],
      ],
    }
  },
}

// ---------- Rugi atau untung materi setelah beberapa langkah ----------

/** Urutan yang lebih panjang dari ini sulit diikuti, dan makin lemah sebagai alasan. */
const MAKS_URUTAN = 7
const MAKS_URUTAN_PION = 5

/** Buah yang berpindah tangan sampai titik tenang variasi. null kalau tidak bisa diringkas dengan jujur. */
function pertukaran(v: Move[], sampai: number, warna: Warna) {
  const potong = v.slice(0, sampai)
  while (potong.length && !potong.at(-1)!.captured) potong.pop()
  const akhir = potong.at(-1)
  if (!akhir || potong.length > MAKS_URUTAN || potong.some((m) => m.promotion)) return null
  // Kalau buah terakhir masih bisa dimakan balik, hitungannya belum selesai.
  if (untungTukar(new Chess(akhir.after), akhir.to) > 0) return null
  const aku: PieceSymbol[] = []
  const dia: PieceSymbol[] = []
  for (const m of potong) if (m.captured) (m.color === warna ? dia : aku).push(m.captured)
  // Buah yang senilai saling meniadakan (gajah dan kuda dianggap setara), supaya kalimatnya pendek.
  const coret = (cocok: (a: PieceSymbol, b: PieceSymbol) => boolean) => {
    for (const b of [...aku]) {
      const i = dia.findIndex((d) => cocok(b, d))
      if (i < 0) continue
      dia.splice(i, 1)
      aku.splice(aku.indexOf(b), 1)
    }
  }
  coret((a, b) => a === b)
  coret((a, b) => NILAI[a] === NILAI[b])
  const nilai = (xs: PieceSymbol[]) => xs.reduce((n, b) => n + NILAI[b], 0)
  return { aku, dia, rugi: nilai(aku) - nilai(dia), urutan: potong }
}

const ANGKA = ['', '', 'dua ', 'tiga ', 'empat ', 'lima ']
/** ["n", "p", "p"] menjadi "kuda dan dua pion". */
function sebutBuah(xs: PieceSymbol[]): string {
  const urut = [...new Set(xs)].sort((a, b) => NILAI[b] - NILAI[a])
  return daftar(urut.map((b) => `${ANGKA[xs.filter((x) => x === b).length] ?? 'beberapa '}${NAMA_BUAH[b]}`))
}

/** Pion yang hilang tidak menjelaskan posisi yang ambruk. */
const sepadan = (rugi: number, k: Konteks, urutan: Move[]) =>
  rugi >= 2 || (rugi === 1 && turun(k) <= 3 && urutan.length <= MAKS_URUTAN_PION)

const rugiBertahap: AturanPenjelasan = {
  id: 'rugi-bertahap',
  jenis: 'akibat',
  periksa(k) {
    if (k.rugiMateri < 1 || k.materiSesudah > -1) return null
    const dapat = k.langkah.dimakan ? NILAI[k.langkah.dimakan] : 0
    const t = pertukaran(k.hukuman, k.tenangSesudah, k.warna)
    if (!t || t.rugi - dapat < 1 || t.urutan.length < 2 || !t.aku.length || !sepadan(t.rugi - dapat, k, t.urutan)) return null
    const urutan = t.urutan.map((m) => m.san).join(' ')
    const ganti = [...t.dia, ...(k.langkah.dimakan ? [k.langkah.dimakan] : [])]
    const hilang = sebutBuah(t.aku)
    return {
      id: this.id,
      bobot: t.rugi - dapat,
      kunci: ganti.length ? 'rugi-bertahap-tukar' : this.id,
      isi: { si: k.musuh, pelaku: k.pelaku, hilang, ganti: sebutBuah(ganti), urutan },
      judul: 'Rugi beberapa langkah kemudian',
      teks:
        `Kerugiannya baru terasa beberapa langkah lagi: ${urutan}. Di ujungnya ${k.pelaku} kehilangan ${hilang}` +
        (ganti.length ? `, sedangkan gantinya cuma ${sebutBuah(ganti)}.` : ' tanpa ganti.'),
      panah: [[k.hukuman[0]!.from, k.hukuman[0]!.to]],
    }
  },
}

const untungBertahapTerlewat: AturanPenjelasan = {
  id: 'untung-bertahap-terlewat',
  jenis: 'terlewat',
  periksa(k) {
    if (k.rugiMateri < 1 || k.materiSeharusnya < 1) return null
    const t = pertukaran(k.seharusnya, k.tenangSeharusnya, k.warna)
    if (!t || t.rugi > -1 || !t.dia.length || !sepadan(-t.rugi, k, t.urutan)) return null
    const m = k.seharusnya[0]!
    const awal = skak(m) ? 'sebuah skak' : m.captured ? 'langkah makan' : 'langkah tenang, bukan skak atau makan'
    return {
      id: this.id,
      bobot: -t.rugi,
      kunci: this.id,
      isi: { hasil: sebutBuah(t.dia), awal },
      judul: 'Urutan yang untung terlewat',
      teks: `Ada urutan langkah yang ujungnya memenangkan ${sebutBuah(t.dia)}${t.aku.length ? ` dengan ganti ${sebutBuah(t.aku)}` : ''}. Awalnya ${awal}.`,
      rincian: `Urutannya ${t.urutan.map((x) => x.san).join(' ')}.`,
    }
  },
}

/** Urutan penting: yang paling umum di belakang, supaya pola yang lebih jelas menang dulu. */
export const AKIBAT_LANJUTAN = [pionLawanLari, rajaDikejar, rugiBertahap, buahDiusir]
export const TERLEWAT_LANJUTAN = [kejarRajaTerlewat, untungBertahapTerlewat, pionLariTerlewat, rokadeTerlewat]
