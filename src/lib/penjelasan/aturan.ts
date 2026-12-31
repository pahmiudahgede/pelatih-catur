import { Chess, type Move, type PieceSymbol, type Square } from 'chess.js'
import type { Warna } from '../tipe'
import {
  NAMA_BUAH,
  NILAI,
  cariPin,
  diAntara,
  ubahGiliran,
  untungLangkahMakan,
  untungMakanDi,
} from '../catur/papan'
import { besar, daftar, matUntuk, milik, punya, untung } from './bantu'
import { sasaranGarpu, type AturanPenjelasan, type Konteks } from './konteks'
import { AKIBAT_LANJUTAN, TERLEWAT_LANJUTAN } from './lanjutan'
import { akibatDari, matBarisBelakang, POLA, terlewatDari } from './pola'

/** Buah pihak yang melangkah ("kudamu"/"kuda lawan"), dan buah lawannya untuk peluang terlewat. */
const korban = (k: Konteks, b: PieceSymbol) => milik(b, k.pelaku === 'kamu')
const sasaran = (k: Konteks, b: PieceSymbol, sendiri = false) =>
  milik(b, (sendiri ? k.pelaku : k.musuh) === 'kamu')

const matDibiarkan: AturanPenjelasan = {
  id: 'mat-dibiarkan',
  jenis: 'akibat',
  periksa(k) {
    const n = matUntuk(k.skorSesudah, k.lawan)
    if (n === null || n === 0 || matUntuk(k.skorSebelum, k.lawan) !== null) return null
    const m = k.hukuman[0]
    if (!m) return null
    const belakang = matBarisBelakang(k.hukuman)
    return {
      id: this.id,
      bobot: Infinity,
      kunci: n === 1 ? 'mat-1' : 'mat-n',
      isi: { si: k.musuh, langkah: m.san, n },
      tambahan: belakang ? [{ kunci: 'baris-belakang', isi: { raja: korban(k, 'k') } }] : [],
      judul: belakang ? 'Mat baris belakang' : 'Ancaman mat terbuka',
      teks:
        (n === 1
          ? `Setelah langkah ini, ${k.musuh} bisa langsung mat dengan ${m.san}.`
          : `Setelah langkah ini, ${k.musuh} bisa memaksa mat dalam ${n} langkah, dimulai dengan ${m.san}.`) +
        (belakang
          ? ` Raja ${punya(k.pelaku)} terkurung bidaknya sendiri di baris belakang, jadi beri raja jalan keluar lebih awal (misalnya majukan satu pion).`
          : ''),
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
      kunci: 'mat-terlewat',
      isi: { n },
      judul: 'Mat terlewat',
      teks:
        `Di posisi ini ada mat dalam ${n} langkah, tapi ${k.pelaku} memilih langkah lain.` +
        (matBarisBelakang(k.seharusnya) ? ` Perhatikan raja ${punya(k.musuh)} yang terkurung di baris belakang.` : ''),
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
      kunci: 'pin-ditinggalkan',
      isi: {
        si: k.musuh,
        langkah: m.san,
        buah: korban(k, k.langkah.buah),
        dari: k.langkah.dari,
        belakang: korban(k, m.captured),
      },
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
      kunci: 'penjaga-terpaku',
      isi: {
        si: k.musuh,
        langkah: m.san,
        buah: korban(k, m.captured),
        petak: m.to,
        penjaga: NAMA_BUAH[buah.type],
        petakPenjaga: pin.terpaku,
      },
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
      kunci: 'penjaga-terpaku-relatif',
      isi: {
        buah: korban(k, m.captured),
        petak: m.to,
        penjaga: NAMA_BUAH[balas.piece],
        belakang: korban(k, lanjut.captured),
        petakBelakang: lanjut.to,
        urutan: `${m.san} ${balas.san} ${lanjut.san}`,
      },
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

/** Kenapa buah yang tidak ikut bergerak jadi bisa dimakan. null kalau tidak ada sebab yang jelas. */
function sebabTerbuka(
  k: Konteks,
  m: Move,
): { kunci: string; isi: Record<string, string>; teks: string } | null {
  const sebelum = new Chess(k.langkah.fenSebelum)
  const { dari, ke, buah } = k.langkah
  const nama = NAMA_BUAH[buah]
  if (sebelum.attackers(m.to, k.warna).includes(dari)) {
    return {
      kunci: 'sebab-penjaga-pergi',
      isi: { penjaga: korban(k, buah), dari },
      teks: `Tadinya dijaga ${nama} yang baru saja pindah dari ${dari}.`,
    }
  }
  const terhalang = sebelum.attackers(m.to, k.warna).find((p) => diAntara(p, ke, m.to))
  if (terhalang) {
    const penjaga = sebelum.get(terhalang)!.type
    return {
      kunci: 'sebab-terhalang',
      isi: { penjaga: korban(k, penjaga), petakPenjaga: terhalang, penghalang: `${korban(k, buah)} di ${ke}` },
      teks: `Tadinya dijaga ${NAMA_BUAH[penjaga]} di ${terhalang}, tapi ${nama} sekarang menghalanginya.`,
    }
  }
  if (diAntara(m.from, dari, m.to)) {
    return {
      kunci: 'sebab-garis-terbuka',
      isi: { penghalang: korban(k, buah), dari },
      teks: `Garis serangannya terbuka karena ${nama} pergi dari ${dari}.`,
    }
  }
  const giliranLawan = ubahGiliran(k.langkah.fenSebelum)
  if (giliranLawan && untungMakanDi(new Chess(giliranLawan, { skipValidation: true }), m.to) >= 1) {
    return {
      kunci: 'sebab-sudah-terancam',
      isi: {},
      teks: 'Ancaman ini sudah ada sebelum langkah tadi, tapi belum ditangani.',
    }
  }
  return null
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
    const sebab = baruPindah ? null : sebabTerbuka(k, m)
    return {
      id: this.id,
      bobot: rugi,
      kunci: !dijaga ? 'buah-bebas' : NILAI[m.piece] < NILAI[m.captured] ? 'buah-murah' : 'buah-kurang',
      isi: {
        si: k.musuh,
        langkah: m.san,
        buah: korban(k, m.captured),
        petak: m.to,
        penyerang: NAMA_BUAH[m.piece],
      },
      tambahan: sebab ? [sebab] : [],
      judul: dijaga ? 'Buah kurang terjaga' : 'Buah tidak terjaga',
      teks: `${subjek} ${alasan}, jadi ${k.musuh} bisa memakannya dengan ${m.san}.${sebab ? ` ${sebab.teks}` : ''}`,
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
      kunci: 'garpu-lawan',
      isi: {
        langkah: g.m.san,
        penyerang: NAMA_BUAH[g.m.promotion ?? g.m.piece],
        sasaran: daftar(g.sasaran.map((x) => `${korban(k, x.buah)} di ${x.petak}`)),
      },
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
      kunci: 'garpu-terlewat',
      isi: { penyerang: sasaran(k, g.m.piece, true) },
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
    depanBuah: papan.get(pin.terpaku)!.type,
    belakangBuah: papan.get(pin.belakang)!.type,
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
      kunci: 'pin-lawan',
      isi: {
        si: k.musuh,
        langkah: p.m.san,
        depan: korban(k, p.depanBuah),
        petak: p.pin.terpaku,
        belakang: korban(k, p.belakangBuah),
      },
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
      kunci: 'pin-terlewat',
      isi: { depan: sasaran(k, p.depanBuah), belakang: sasaran(k, p.belakangBuah) },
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
      kunci: dijaga ? 'makan-untung-terlewat' : 'makan-gratis-terlewat',
      isi: { buah: sasaran(k, m.captured) },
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
  ...[POLA.terbuka, POLA.tusukSate, POLA.terjebak, POLA.makanSambilMengancam].map(akibatDari),
  buahTakTerjaga,
  akibatDari(POLA.penjagaDisingkirkan),
  pinLawan,
  ...[POLA.promosi, POLA.skakLaluMakan].map(akibatDari),
  ...AKIBAT_LANJUTAN,
  garpuTerlewat,
  ...[POLA.terbuka, POLA.tusukSate, POLA.terjebak, POLA.makanSambilMengancam].map(terlewatDari),
  makanTerlewat,
  terlewatDari(POLA.penjagaDisingkirkan),
  pinTerlewat,
  ...[POLA.promosi, POLA.skakLaluMakan].map(terlewatDari),
  ...TERLEWAT_LANJUTAN,
]
