import { Chess, type Move, type PieceSymbol, type Square } from 'chess.js'
import {
  NAMA_BUAH,
  NILAI,
  daftarBuah,
  diAntara,
  lawanDari,
  pasanganSegaris,
  untungLangkahMakan,
  untungMakanDi,
} from '../catur/papan'
import { besar, milik as sebut, punya, untung } from './bantu'
import type { AturanPenjelasan } from './konteks'

/**
 * Pola taktik yang dicari di sebuah variasi engine. Satu detektor dipakai dua arah:
 * di balasan lawan (akibat) dan di variasi terbaik (peluang terlewat).
 */
type Sebutan = (b: PieceSymbol) => string
interface Temuan {
  /** Keuntungan bersih pihak yang menjalankan taktik. */
  untung: number
  /** Kalimat untuk akibat. `si` = yang menjalankan taktik, `milik` = "milikmu"/"milik lawan". */
  cerita(si: string, milik: string): string
  /** Petunjuk tanpa menyebut langkahnya, untuk peluang terlewat. */
  petunjuk(milik: string): string
  rincian: string
  /** Pengisi kalimat asisten. `korban` dan `sendiri` menyebut pemilik buahnya. */
  isi(korban: Sebutan, sendiri: Sebutan): Record<string, string | number>
  sorot: Square[]
  panah: [Square, Square][]
}
export interface Pola {
  id: string
  kena: string
  terlewat: string
  cari(variasi: Move[]): Temuan | null
}

const nama = (b: PieceSymbol) => NAMA_BUAH[b]
const nilaiMakan = (m?: Move) => (m?.captured ? NILAI[m.captured] : 0)
/** Hasil bersih tiga langkah pertama, termasuk makan balik yang masih mungkin di akhirnya. */
const bersih = ([m, b, l]: Move[]) => nilaiMakan(m) - nilaiMakan(b) + (l?.captured ? untung(l) : 0)
/** Buah korban memang sudah berdiri di petak itu sebelum taktiknya mulai. */
const sudahAda = (m: Move, petak: Square) => new Chess(m.before).get(petak)?.color === lawanDari(m.color)

const terbuka: Pola = {
  id: 'serangan-terbuka',
  kena: 'Kena serangan terbuka',
  terlewat: 'Serangan terbuka terlewat',
  cari(v) {
    const [m, , l] = v
    if (!m || !l?.captured || bersih(v) < 1) return null
    const sesudah = new Chess(m.after)
    const raja = daftarBuah(sesudah, lawanDari(m.color)).find((b) => b.type === 'k')!.square
    // Buah penyerang di belakang yang jalurnya baru saja dibuka oleh langkah m.
    const penyerang = (sasaran: Square) =>
      sesudah.attackers(sasaran, m.color).find((p) => p !== m.to && diAntara(p, m.from, sasaran))

    const skak = penyerang(raja)
    let sasaran: Square
    let dari: Square
    if (skak && l.from === m.to) {
      sasaran = raja
      dari = skak
    } else if (l.from !== m.to && sudahAda(m, l.to) && penyerang(l.to) === l.from) {
      sasaran = l.to
      dari = l.from
    } else return null
    const buahDari = nama(sesudah.get(dari)!.type)
    const buahSasaran = nama(sesudah.get(sasaran)!.type)
    return {
      untung: bersih(v),
      cerita: (si, milik) =>
        `${besar(si)} punya ${m.san}. Begitu ${nama(m.piece)} itu pergi dari ${m.from}, ${buahDari} di belakangnya langsung menyerang ${buahSasaran} ${milik} di ${sasaran}. Akibatnya ${nama(l.captured!)} di ${l.to} jatuh.`,
      petunjuk: (milik) =>
        `Ada serangan terbuka: satu buah pergi, dan ${buahDari} di belakangnya langsung menyerang ${buahSasaran} ${milik}.`,
      rincian: `${m.san} membuka serangan ${buahDari} ke ${sasaran}.`,
      isi: (korban, sendiri) => ({
        langkah: m.san,
        pembuka: nama(m.piece),
        dari: m.from,
        penyerang: sendiri(sesudah.get(dari)!.type),
        sasaran: korban(sesudah.get(sasaran)!.type),
        petak: sasaran,
        jatuh: `${korban(l.captured!)} di ${l.to}`,
      }),
      sorot: [sasaran, l.to],
      panah: [
        [m.from, m.to],
        [dari, sasaran],
      ],
    }
  },
}

const tusukSate: Pola = {
  id: 'tusuk-sate',
  kena: 'Kena tusuk sate (skewer)',
  terlewat: 'Tusuk sate (skewer) terlewat',
  cari(v) {
    const [m, b, l] = v
    if (!m || !b || !l?.captured || l.from !== m.to || bersih(v) < 1) return null
    const p = pasanganSegaris(new Chess(m.after), m.to).find(
      ({ depan, belakang }) =>
        belakang.petak === l.to &&
        depan.petak === b.from &&
        (depan.buah === 'k' || NILAI[depan.buah] > NILAI[belakang.buah]),
    )
    if (!p) return null
    return {
      untung: bersih(v),
      cerita: (si, milik) =>
        `${besar(si)} punya ${m.san} yang menyerang ${nama(p.depan.buah)} ${milik} di ${p.depan.petak}. Begitu ia menyingkir, ${nama(p.belakang.buah)} di belakangnya (${p.belakang.petak}) dimakan.`,
      petunjuk: (milik) =>
        `Ada dua buah ${milik} yang segaris: ${nama(p.depan.buah)} di depan dan ${nama(p.belakang.buah)} di belakangnya. Serang yang depan.`,
      rincian: `${m.san} menusuk ${nama(p.depan.buah)}, lalu ${l.san}.`,
      isi: (korban) => ({
        langkah: m.san,
        depan: korban(p.depan.buah),
        petak: p.depan.petak,
        belakang: korban(p.belakang.buah),
        petakBelakang: p.belakang.petak,
      }),
      sorot: [p.depan.petak, p.belakang.petak],
      panah: [
        [m.from, m.to],
        [m.to, p.belakang.petak],
      ],
    }
  },
}

const terjebak: Pola = {
  id: 'buah-terjebak',
  kena: 'Buah terjebak',
  terlewat: 'Kesempatan menjebak buah',
  cari(v) {
    const [m, b, l] = v
    // Kalau langkahnya skak, buah itu bukan terjebak, hanya tidak sempat lari (lihat skakLaluMakan).
    if (!m || m.captured || m.san.endsWith('+') || !b || !l?.captured || bersih(v) < 2 || NILAI[l.captured] < 3) return null
    // Buah yang akhirnya dimakan: diam di tempat, atau sempat lari tapi tetap kena.
    const petak = b.to === l.to ? b.from : l.to
    const catur = new Chess(m.after)
    const x = catur.get(petak)
    if (!x || x.color === m.color || x.type !== l.captured || !sudahAda(m, petak)) return null
    if (!catur.isAttacked(petak, m.color)) return null
    const selamat = catur.moves({ verbose: true, square: petak }).some((lari) => {
      catur.move({ from: lari.from, to: lari.to, promotion: lari.promotion })
      const rugi = untungMakanDi(catur, lari.to) - nilaiMakan(lari)
      catur.undo()
      return rugi < 2
    })
    if (selamat) return null
    return {
      untung: bersih(v),
      cerita: (si, milik) =>
        `${besar(nama(x.type))} ${milik} di ${petak} terjebak. Setelah ${m.san}, semua petak tujuannya dikuasai ${si}, jadi tidak ada tempat lari.`,
      petunjuk: (milik) => `Ada ${nama(x.type)} ${milik} yang hampir tidak punya petak lari. Coba kurung.`,
      rincian: `${m.san} menyerang ${nama(x.type)} di ${petak} yang tidak bisa lari.`,
      isi: (korban) => ({ langkah: m.san, buah: korban(x.type), petak }),
      sorot: [petak],
      panah: [
        [m.from, m.to],
        [m.to, petak],
      ],
    }
  },
}

const penjagaDisingkirkan: Pola = {
  id: 'penjaga-disingkirkan',
  kena: 'Penjaga disingkirkan',
  terlewat: 'Kesempatan menyingkirkan penjaga',
  cari(v) {
    const [m, , l] = v
    if (!m?.captured || !l?.captured || l.to === m.to || bersih(v) < 1 || untung(m) >= 1) return null
    const sebelum = new Chess(m.before)
    if (!sudahAda(m, l.to)) return null
    const penjaga = sebelum.attackers(l.to, lawanDari(m.color))
    // Hanya kalau yang dimakan memang satu-satunya penjaga, dan tanpa itu sasarannya aman.
    if (penjaga.length !== 1 || penjaga[0] !== m.to || untungMakanDi(sebelum, l.to) >= 1) return null
    return {
      untung: bersih(v),
      cerita: (si, milik) =>
        `${besar(nama(l.captured!))} ${milik} di ${l.to} cuma dijaga ${nama(m.captured!)} di ${m.to}. ${besar(si)} memakan penjaganya dulu dengan ${m.san}, lalu ${l.san}.`,
      petunjuk: (milik) =>
        `Ada ${nama(l.captured!)} ${milik} yang penjaganya cuma satu. Singkirkan penjaganya dulu.`,
      rincian: `${m.san} memakan penjaga, lalu ${l.san}.`,
      isi: (korban) => ({
        langkah: m.san,
        lanjut: l.san,
        buah: korban(l.captured!),
        petak: l.to,
        penjaga: nama(m.captured!),
        petakPenjaga: m.to,
      }),
      sorot: [m.to, l.to],
      panah: [
        [m.from, m.to],
        [l.from, l.to],
      ],
    }
  },
}

const makanSambilMengancam: Pola = {
  id: 'makan-sambil-mengancam',
  kena: 'Makan sambil mengancam',
  terlewat: 'Makan sambil mengancam',
  cari(v) {
    const [m, b, l] = v
    if (!m?.captured || b?.to === m.to || !l?.captured || l.from !== m.to) return null
    if (!sudahAda(m, l.to) || bersih(v) < 2 || untung(l) < 1) return null
    // Ancamannya harus baru, bukan sudah ada sebelum makan yang pertama.
    if (new Chess(m.before).attackers(l.to, m.color).includes(m.from)) return null
    return {
      untung: bersih(v),
      cerita: (si, milik) =>
        `${besar(si)} memakan ${nama(m.captured!)} ${milik} di ${m.to} dengan ${m.san}, dan dari sana langsung mengancam ${nama(l.captured!)} di ${l.to}.`,
      petunjuk: (milik) =>
        `Ada ${nama(m.captured!)} ${milik} yang bisa dimakan sambil mengancam buah lain.`,
      rincian: `${m.san}, lalu ${l.san}.`,
      isi: (korban) => ({
        langkah: m.san,
        buah: korban(m.captured!),
        petak: m.to,
        berikut: korban(l.captured!),
        petakBerikut: l.to,
      }),
      sorot: [m.to, l.to],
      panah: [
        [m.from, m.to],
        [m.to, l.to],
      ],
    }
  },
}

const promosi: Pola = {
  id: 'promosi',
  kena: 'Pion lolos promosi',
  terlewat: 'Promosi terlewat',
  cari(v) {
    const i = v.findIndex((x, n) => n % 2 === 0 && n <= 6 && x.promotion)
    const p = v[i]
    // Hasil promosi yang langsung dimakan bukan pion yang lolos.
    if (!p || v[i + 1]?.to === p.to) return null
    // Telusuri mundur: di mana pion itu berdiri saat variasinya dimulai.
    let petak = p.from
    for (let n = i - 2; n >= 0; n -= 2) if (v[n]!.to === petak) petak = v[n]!.from
    return {
      untung: NILAI[p.promotion!] - 1,
      cerita: (si) =>
        `Pion ${si === 'kamu' ? 'kamu' : 'lawan'} di ${petak} tidak bisa lagi dihentikan dan akan promosi (${p.san}).`,
      petunjuk: () => 'Ada pion yang bisa dijalankan sampai promosi.',
      rincian: `Dimulai dengan ${v[0]!.san}, berakhir dengan ${p.san}.`,
      isi: (_korban, sendiri) => ({ langkah: p.san, buah: sendiri('p'), petak }),
      sorot: [petak],
      panah: [[petak, p.to]],
    }
  },
}

const skakLaluMakan: Pola = {
  id: 'skak-lalu-makan',
  kena: 'Skak dulu, lalu makan',
  terlewat: 'Skak dulu, lalu makan',
  cari(v) {
    const [m, , l] = v
    if (!m?.san.endsWith('+') || !l?.captured || untung(l) < 1 || bersih(v) < 1) return null
    if (l.to === m.to || !sudahAda(m, l.to)) return null
    return {
      untung: bersih(v),
      cerita: (si, milik) =>
        `${besar(si)} skak dulu dengan ${m.san}. Skak wajib ditangani, jadi ${nama(l.captured!)} ${milik} di ${l.to} tidak sempat diselamatkan (${l.san}).`,
      petunjuk: (milik) => `Ada skak yang membuka jalan untuk memakan ${nama(l.captured!)} ${milik}.`,
      rincian: `${m.san}, lalu ${l.san}.`,
      isi: (korban) => ({ langkah: m.san, lanjut: l.san, buah: korban(l.captured!), petak: l.to }),
      sorot: [l.to],
      panah: [
        [m.from, m.to],
        [l.from, l.to],
      ],
    }
  },
}

export const POLA = { terbuka, tusukSate, terjebak, penjagaDisingkirkan, makanSambilMengancam, promosi, skakLaluMakan }

const sebutan = (siapa: string): Sebutan => (b) => sebut(b, siapa === 'kamu')

/** Pola di balasan lawan: akibat dari langkah yang dimainkan. */
export function akibatDari(p: Pola): AturanPenjelasan {
  return {
    id: p.id,
    jenis: 'akibat',
    periksa(k) {
      if (k.rugiMateri < 1) return null
      const t = p.cari(k.hukuman)
      if (!t) return null
      return {
        id: p.id,
        kunci: p.id,
        isi: { si: k.musuh, ...t.isi(sebutan(k.pelaku), sebutan(k.musuh)) },
        judul: p.kena,
        teks: t.cerita(k.musuh, punya(k.pelaku)),
        bobot: t.untung,
        sorot: t.sorot,
        panah: t.panah,
      }
    },
  }
}

/** Pola di variasi terbaik: peluang yang tidak diambil. */
export function terlewatDari(p: Pola): AturanPenjelasan {
  return {
    id: `${p.id}-terlewat`,
    jenis: 'terlewat',
    periksa(k) {
      if (k.rugiMateri < 1 || k.materiSeharusnya < 1) return null
      const t = p.cari(k.seharusnya)
      if (!t) return null
      return {
        id: `${p.id}-terlewat`,
        kunci: `${p.id}-terlewat`,
        isi: t.isi(sebutan(k.musuh), sebutan(k.pelaku)),
        judul: p.terlewat,
        teks: t.petunjuk(punya(k.musuh)),
        rincian: t.rincian,
        bobot: t.untung,
      }
    },
  }
}

/** Mat oleh benteng atau menteri di baris belakang, dengan raja terkurung bidaknya sendiri. */
export function matBarisBelakang(v: Move[]): boolean {
  const m = v.at(-1)
  if (!m?.san.endsWith('#') || !'rq'.includes(m.promotion ?? m.piece)) return false
  const catur = new Chess(m.after)
  const korban = lawanDari(m.color)
  const buah = daftarBuah(catur, korban)
  const raja = buah.find((b) => b.type === 'k')!.square
  const baris = korban === 'w' ? '1' : '8'
  if (raja[1] !== baris || m.to[1] !== baris) return false
  // Mat dari jarak dekat dibantu buah lain, bukan murni karena raja terkurung.
  if (Math.abs(raja.charCodeAt(0) - m.to.charCodeAt(0)) < 2) return false
  const depan = korban === 'w' ? '2' : '7'
  const x = raja.charCodeAt(0)
  const petakDepan = [x - 1, x, x + 1].filter((c) => c >= 97 && c <= 104)
  const tertutup = petakDepan.filter((c) =>
    buah.some((b) => b.square === `${String.fromCharCode(c)}${depan}` && b.type === 'p'),
  )
  return tertutup.length >= 2
}
