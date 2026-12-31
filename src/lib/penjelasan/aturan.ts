import { Chess, type Move, type Square } from 'chess.js'
import type { Skor, Warna } from '../tipe'
import {
  NAMA_BUAH,
  NILAI,
  cariPin,
  diAntara,
  untungLangkahMakan,
} from '../catur/papan'
import { sasaranGarpu, type AturanPenjelasan } from './konteks'

/** Jumlah langkah menuju mat untuk `warna`, atau null. */
function matUntuk(skor: Skor, warna: Warna): number | null {
  if (skor.jenis === 'akhir') return skor.pemenang === warna ? 0 : null
  if (skor.jenis !== 'mat') return null
  return skor.nilai > 0 === (warna === 'w') ? Math.abs(skor.nilai) : null
}

const daftar = (xs: string[]) =>
  xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} dan ${xs.at(-1)}`
const besar = (s: string) => s[0]!.toUpperCase() + s.slice(1)
const punya = (siapa: string) =>
  siapa === 'kamu' ? 'milikmu' : 'milik lawan'
/** Keuntungan langkah makan pertama dalam variasi, dihitung dari posisi sebelumnya. */
const untung = (m: Move) => untungLangkahMakan(new Chess(m.before), m)

const matDibiarkan: AturanPenjelasan = {
  id: 'mat-dibiarkan',
  jenis: 'akibat',
  periksa(k) {
    const n = matUntuk(k.skorSesudah, k.lawan)
    if (n === null || n === 0 || matUntuk(k.skorSebelum, k.lawan) !== null) return null
    const m = k.hukuman[0]
    if (!m) return null
    return {
      id: this.id,
      bobot: Infinity,
      judul: 'Ancaman mat terbuka',
      teks:
        n === 1
          ? `Setelah langkah ini, ${k.musuh} bisa langsung mat dengan ${m.san}.`
          : `Setelah langkah ini, ${k.musuh} bisa memaksa mat dalam ${n} langkah, dimulai dengan ${m.san}.`,
      panah: [[m.from, m.to]],
    }
  },
}

const matTerlewat: AturanPenjelasan = {
  id: 'mat-terlewat',
  jenis: 'terlewat',
  periksa(k) {
    const n = matUntuk(k.skorSebelum, k.warna)
    if (!n || matUntuk(k.skorSesudah, k.warna) !== null) return null
    const m = k.seharusnya[0]
    return {
      id: this.id,
      bobot: Infinity,
      judul: 'Mat terlewat',
      teks: `Di posisi ini ada mat dalam ${n} langkah, tapi ${k.pelaku} memilih langkah lain.`,
      rincian: m ? `Dimulai dengan ${m.san}.` : undefined,
    }
  },
}

/** Buah yang melangkah tadinya menutupi buah yang lebih berharga di belakangnya. */
const pinDitinggalkan: AturanPenjelasan = {
  id: 'pin-ditinggalkan',
  jenis: 'akibat',
  periksa(k) {
    const m = k.hukuman[0]
    if (!m?.captured || !'brq'.includes(m.piece) || k.rugiMateri < 1) return null
    if (m.to === k.langkah.ke || !diAntara(m.from, k.langkah.dari, m.to)) return null
    if (NILAI[m.captured] <= NILAI[k.langkah.buah] || untung(m) < 1) return null
    const terpaku = cariPin(new Chess(k.langkah.fenSebelum), k.warna).some(
      (p) => p.terpaku === k.langkah.dari && p.penyerang === m.from,
    )
    if (!terpaku) return null
    return {
      id: this.id,
      bobot: untung(m),
      judul: 'Meninggalkan pin',
      teks: `${besar(NAMA_BUAH[k.langkah.buah])} di ${k.langkah.dari} tadinya terpaku (pin): ia menutupi ${NAMA_BUAH[m.captured]} di belakangnya. Begitu pergi, ${k.musuh} bisa memakan ${NAMA_BUAH[m.captured]} itu dengan ${m.san}.`,
      sorot: [m.to],
      panah: [[m.from, m.to]],
    }
  },
}

/** Penjaganya ada, tapi terpaku ke raja sehingga tidak bisa makan balik. */
const penjagaTerpaku: AturanPenjelasan = {
  id: 'penjaga-terpaku',
  jenis: 'akibat',
  periksa(k) {
    const m = k.hukuman[0]
    if (!m?.captured || k.rugiMateri < 1 || untung(m) < 1) return null
    const sesudah = new Chess(k.langkah.fenSesudah)
    const penjaga = sesudah.attackers(m.to, k.warna)
    if (!penjaga.length) return null
    const bisaBalas = new Chess(m.after).moves({ verbose: true }).some((x) => x.to === m.to)
    if (bisaBalas) return null
    const pin = cariPin(sesudah, k.warna).find((p) => p.mutlak && penjaga.includes(p.terpaku))
    if (!pin) return null
    const buah = sesudah.get(pin.terpaku)!
    return {
      id: this.id,
      bobot: untung(m),
      judul: 'Penjaga terpaku (pin)',
      teks: `${besar(NAMA_BUAH[m.captured])} di ${m.to} kelihatannya dijaga ${NAMA_BUAH[buah.type]} di ${pin.terpaku}, tapi penjaga itu terpaku ke raja dan tidak boleh bergerak dari garisnya. ${besar(k.musuh)} bisa makan gratis dengan ${m.san}.`,
      sorot: [m.to, pin.terpaku],
      panah: [
        [m.from, m.to],
        [pin.penyerang, pin.belakang],
      ],
    }
  },
}

/** Penjaganya boleh makan balik, tapi begitu ia pergi buah yang lebih mahal di belakangnya jatuh. */
const penjagaTerpakuRelatif: AturanPenjelasan = {
  id: 'penjaga-terpaku-relatif',
  jenis: 'akibat',
  periksa(k) {
    const [m, balas, lanjut] = k.hukuman
    if (!m?.captured || !balas?.captured || !lanjut?.captured || k.rugiMateri < 1) return null
    if (balas.to !== m.to || !diAntara(lanjut.from, balas.from, lanjut.to)) return null
    const pin = cariPin(new Chess(k.langkah.fenSesudah), k.warna).find(
      (p) => p.terpaku === balas.from && p.penyerang === lanjut.from && p.belakang === lanjut.to,
    )
    const bobot = NILAI[m.captured] - NILAI[m.piece] + untung(lanjut)
    if (!pin || bobot < 1) return null
    return {
      id: this.id,
      bobot,
      judul: 'Penjaga terpaku (pin)',
      teks: `${besar(NAMA_BUAH[m.captured])} di ${m.to} kelihatannya dijaga ${NAMA_BUAH[balas.piece]} di ${balas.from}. Tapi kalau penjaga itu makan balik, ${NAMA_BUAH[lanjut.captured]} di belakangnya (${lanjut.to}) jatuh: ${m.san} ${balas.san} ${lanjut.san}.`,
      sorot: [m.to, lanjut.to],
      panah: [
        [m.from, m.to],
        [lanjut.from, lanjut.to],
      ],
    }
  },
}

const buahTakTerjaga: AturanPenjelasan = {
  id: 'buah-tak-terjaga',
  jenis: 'akibat',
  periksa(k) {
    const m = k.hukuman[0]
    if (!m?.captured || k.rugiMateri < 1) return null
    // Kurangi nilai yang baru saja dimakan, supaya tukar biasa tidak dianggap buah gratis.
    const dapat = k.langkah.dimakan && k.langkah.ke === m.to ? NILAI[k.langkah.dimakan] : 0
    const rugi = untung(m) - dapat
    if (rugi < 1) return null
    const buah = NAMA_BUAH[m.captured]
    const dijaga = new Chess(k.langkah.fenSesudah).attackers(m.to, k.warna).length > 0
    const baruPindah = m.to === k.langkah.ke
    const subjek = baruPindah
      ? `${besar(buah)} yang baru pindah ke ${m.to}`
      : `${besar(buah)} ${punya(k.pelaku)} di ${m.to}`
    const alasan = !dijaga
      ? 'tidak dijaga'
      : NILAI[m.piece] < NILAI[m.captured]
        ? `memang dijaga, tapi penyerangnya cuma ${NAMA_BUAH[m.piece]} yang nilainya lebih kecil`
        : 'penjaganya kalah jumlah'
    return {
      id: this.id,
      bobot: rugi,
      judul: dijaga ? 'Buah kurang terjaga' : 'Buah tidak terjaga',
      teks: `${subjek} ${alasan}, jadi ${k.musuh} bisa memakannya dengan ${m.san}.`,
      sorot: [m.to],
      panah: [[m.from, m.to]],
    }
  },
}

/** Garpu yang dibuktikan variasi: buah yang sama lalu memakan salah satu sasarannya. */
function garpuDalam(
  variasi: Move[],
): { m: Move; sasaran: ReturnType<typeof sasaranGarpu>; untung: number } | null {
  const [m, , lanjut] = variasi
  if (!m || !lanjut?.captured || lanjut.from !== m.to) return null
  const catur = new Chess(m.after)
  const sasaran = sasaranGarpu(catur, m.to)
  if (sasaran.length < 2 || !sasaran.some((s) => s.petak === lanjut.to)) return null
  // Kalau buah penggarpunya bisa dimakan dengan untung, itu bukan garpu yang aman.
  const dimakan = catur.moves({ verbose: true }).some(
    (x) => x.to === m.to && x.captured && untungLangkahMakan(catur, x) > (m.captured ? NILAI[m.captured] : 0),
  )
  const hasil = untung(lanjut)
  if (dimakan || hasil < 1) return null
  return { m, sasaran, untung: hasil + (m.captured ? NILAI[m.captured] : 0) }
}

const garpuLawan: AturanPenjelasan = {
  id: 'garpu-lawan',
  jenis: 'akibat',
  periksa(k) {
    if (k.rugiMateri < 1) return null
    const g = garpuDalam(k.hukuman)
    if (!g) return null
    return {
      id: this.id,
      bobot: g.untung,
      judul: 'Kena garpu',
      teks: `${besar(k.musuh)} punya ${g.m.san}: satu ${NAMA_BUAH[g.m.promotion ?? g.m.piece]} menyerang ${sebutSasaran(g.sasaran)} sekaligus. Tidak semuanya bisa diselamatkan.`,
      sorot: g.sasaran.map((s) => s.petak),
      panah: [[g.m.from, g.m.to], ...g.sasaran.map((s): [Square, Square] => [g.m.to, s.petak])],
    }
  },
}

const garpuTerlewat: AturanPenjelasan = {
  id: 'garpu-terlewat',
  jenis: 'terlewat',
  periksa(k) {
    if (k.rugiMateri < 1 || k.materiSeharusnya < 1) return null
    const g = garpuDalam(k.seharusnya)
    if (!g) return null
    return {
      id: this.id,
      bobot: g.untung,
      judul: 'Garpu terlewat',
      teks: `Ada garpu yang terlewat: satu ${NAMA_BUAH[g.m.piece]} bisa menyerang beberapa buah sekaligus.`,
      rincian: `${g.m.san} menyerang ${sebutSasaran(g.sasaran)}.`,
    }
  },
}

const sebutSasaran = (xs: { buah: keyof typeof NAMA_BUAH; petak: Square }[]) =>
  daftar(xs.map((s) => `${NAMA_BUAH[s.buah]} di ${s.petak}`))

/** Pin baru yang dibuat langkah pertama variasi, lalu dimanfaatkan untuk menang materi. */
function pinDalam(variasi: Move[], korban: Warna) {
  const m = variasi[0]
  // Pemakunya langsung dimakan berarti tidak ada pin yang tersisa.
  if (!m || !'brq'.includes(m.promotion ?? m.piece) || variasi[1]?.to === m.to) return null
  const pin = cariPin(new Chess(m.after), korban).find((p) => p.penyerang === m.to)
  // Pion yang diserang di depan buah lain hampir selalu cuma pion yang diserang, bukan pin.
  if (!pin || new Chess(m.after).get(pin.terpaku)?.type === 'p') return null
  const dipakai = [variasi[2], variasi[4]].find(
    (x) => x?.captured && (x.to === pin.terpaku || x.to === pin.belakang) && untung(x) >= 1,
  )
  if (!dipakai) return null
  const papan = new Chess(m.after)
  return {
    m,
    pin,
    untung: untung(dipakai) + (m.captured ? NILAI[m.captured] : 0),
    depan: NAMA_BUAH[papan.get(pin.terpaku)!.type],
    belakang: NAMA_BUAH[papan.get(pin.belakang)!.type],
  }
}

const pinLawan: AturanPenjelasan = {
  id: 'pin-lawan',
  jenis: 'akibat',
  periksa(k) {
    if (k.rugiMateri < 1) return null
    const p = pinDalam(k.hukuman, k.warna)
    if (!p) return null
    return {
      id: this.id,
      bobot: p.untung,
      judul: 'Kena pin',
      teks: `${besar(k.musuh)} punya ${p.m.san} yang memaku ${p.depan} di ${p.pin.terpaku}: kalau ${p.depan} itu pergi, ${p.belakang} di belakangnya terbuka. Buah yang terpaku lalu jadi sasaran.`,
      sorot: [p.pin.terpaku, p.pin.belakang],
      panah: [
        [p.m.from, p.m.to],
        [p.m.to, p.pin.belakang],
      ],
    }
  },
}

const pinTerlewat: AturanPenjelasan = {
  id: 'pin-terlewat',
  jenis: 'terlewat',
  periksa(k) {
    if (k.rugiMateri < 1 || k.materiSeharusnya < 1) return null
    const p = pinDalam(k.seharusnya, k.lawan)
    if (!p) return null
    return {
      id: this.id,
      bobot: p.untung,
      judul: 'Pin terlewat',
      teks: `Ada pin yang terlewat: ${p.depan} ${punya(k.musuh)} bisa dipaku di depan ${p.belakang}, lalu diserang.`,
      rincian: `${p.m.san} memaku ${p.depan} di ${p.pin.terpaku}.`,
    }
  },
}

const makanTerlewat: AturanPenjelasan = {
  id: 'makan-terlewat',
  jenis: 'terlewat',
  periksa(k) {
    const m = k.seharusnya[0]
    if (!m?.captured || k.rugiMateri < 1 || k.materiSeharusnya < 1) return null
    if (untung(m) < 1 || (k.langkah.ke === m.to && k.langkah.dimakan)) return null
    const dijaga = new Chess(m.before).isAttacked(m.to, k.lawan)
    return {
      id: this.id,
      bobot: untung(m),
      judul: dijaga ? 'Taktik terlewat' : 'Buah gratis terlewat',
      teks: dijaga
        ? `Ada ${NAMA_BUAH[m.captured]} ${punya(k.musuh)} yang bisa dimakan dengan untung, walaupun dijaga.`
        : `Ada ${NAMA_BUAH[m.captured]} ${punya(k.musuh)} yang tidak dijaga dan bisa dimakan gratis.`,
      rincian: `${m.san} memakan ${NAMA_BUAH[m.captured]} di ${m.to}.`,
    }
  },
}

/** Urutan menentukan prioritas: yang paling menentukan dan paling spesifik lebih dulu. */
export const ATURAN: AturanPenjelasan[] = [
  matDibiarkan,
  matTerlewat,
  pinDitinggalkan,
  penjagaTerpaku,
  penjagaTerpakuRelatif,
  garpuLawan,
  buahTakTerjaga,
  pinLawan,
  garpuTerlewat,
  makanTerlewat,
  pinTerlewat,
]
