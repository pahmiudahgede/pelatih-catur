import { Chess } from 'chess.js'
import { LABEL_BURUK } from '../analisa/label'
import type { HasilLangkah } from '../analisa/laporan'
import type { SebabWaktu } from '../analisa/waktu'
import { NAMA_BUAH, NILAI, ubahGiliran, untungLangkahMakan, untungMakanDi } from '../catur/papan'
import { jamRapi, lamaRapi } from '../format'
import type { HasilCoba } from '../latihan/nilai'
import type { Penjelasan } from '../penjelasan'
import { milik } from '../penjelasan/bantu'
import type { Langkah, Warna } from '../tipe'
import { adaKalimat, ucapkan, type Isi, type Suasana } from './bicara'
import type { Kejadian } from './kalimat'

export interface Komentar {
  kalimat: string[]
  suasana: Suasana
}

interface Konteks {
  /** Biasanya id partai, supaya tiap partai punya campuran kalimat yang berbeda. */
  benih: string
  aku: Warna
}

/** Penjelasan taktik dalam gaya santai. Kalau kalimatnya belum ada, teks biasanya yang dipakai. */
export function santaikan(p: Penjelasan, benih: string, ply: number): string {
  const utama = adaKalimat(p.kunci) ? ucapkan(p.kunci, p.isi, benih, ply) : p.teks
  const tambahan = (p.tambahan ?? []).map((t) =>
    adaKalimat(t.kunci) ? ucapkan(t.kunci, t.isi, benih, ply) : '',
  )
  return [utama, ...tambahan].filter(Boolean).join(' ')
}

/** Komentar untuk satu langkah partai. */
export function komentarLangkah(
  h: HasilLangkah,
  sebelumnya: Langkah | undefined,
  penjelasan: Penjelasan[],
  waktu: SebabWaktu | null,
  k: Konteks,
): Komentar {
  const l = h.langkah
  const sisi = l.warna === k.aku ? 'aku' : 'lawan'
  const kata = (kejadian: Kejadian, isi?: Isi) => ucapkan(kejadian, isi, k.benih, l.ply)

  if (l.san.endsWith('#')) {
    return { kalimat: [kata(`skakmat-${sisi}`)], suasana: sisi === 'aku' ? 'senang' : 'biasa' }
  }

  if (LABEL_BURUK.includes(h.label)) {
    const label = h.label as 'tidakAkurat' | 'kesalahan' | 'blunder'
    const kalimat = [kata(`${label}-${sisi}`)]
    for (const p of penjelasan) {
      // Peluang yang dilewatkan lawan tidak perlu dirahasiakan, jadi sebut saja langkahnya.
      const lolos = sisi === 'lawan' && p.rincian && p.kunci !== 'mat-terlewat'
      kalimat.push(
        lolos
          ? kata('lawan-kelewatan', { rincian: p.rincian! })
          : santaikan(p, k.benih, l.ply),
      )
    }
    if (!penjelasan.length && sisi === 'aku' && label !== 'tidakAkurat') kalimat.push(kata('tanpa-pola'))
    if (waktu) {
      const isi = {
        lama: lamaRapi(l.pikir!),
        jam: jamRapi(waktu === 'kepepet' ? l.sisa! + l.pikir! : l.sisa!),
      }
      kalimat.push(kata(`waktu-${waktu}`, isi))
    }
    const suasana = sisi === 'lawan' ? 'senang' : label === 'tidakAkurat' ? 'mikir' : 'kaget'
    return { kalimat, suasana }
  }

  if (h.label === 'brilian' && h.pengorbanan) {
    const isi = { buah: milik(h.pengorbanan.buah, sisi === 'aku'), petak: h.pengorbanan.petak }
    return { kalimat: [kata(`brilian-${sisi}`, isi)], suasana: 'senang' }
  }
  const pembuka = kata(`${h.label as 'buku' | 'terbaik' | 'sangatBaik' | 'baik' | 'bagus' | 'rumit'}-${sisi}`)
  // Untuk langkah rumit, yang penting cuma satu hal: jawabannya cuma satu.
  const tambahan = h.label === 'rumit' ? null : h.namaBuku ? kata('nama-pembukaan', { nama: h.namaBuku }) : rincianLangkah(l, sebelumnya, sisi, kata)
  return {
    kalimat: tambahan ? [pembuka, tambahan] : [pembuka],
    suasana:
      sisi === 'aku' && ['terbaik', 'bagus', 'rumit'].includes(h.label)
        ? 'senang'
        : h.label === 'rumit'
          ? 'mikir'
          : 'biasa',
  }
}

/** Satu hal nyata yang dilakukan langkah ini di papan. null kalau tidak ada yang menonjol. */
function rincianLangkah(
  l: Langkah,
  sebelumnya: Langkah | undefined,
  sisi: 'aku' | 'lawan',
  kata: (kejadian: Kejadian, isi?: Isi) => string,
): string | null {
  const punyaku = sisi === 'aku'
  if (l.san.startsWith('O-O')) return kata(`rokade-${sisi}`)
  if (l.uci.length === 5) {
    return kata(`promosi-${sisi}`, { jadi: NAMA_BUAH[l.uci[4] as keyof typeof NAMA_BUAH] })
  }
  if (l.dimakan) {
    if (sebelumnya?.dimakan && sebelumnya.ke === l.ke) return kata('makan-balik')
    const catur = new Chess(l.fenSebelum)
    const m = catur.moves({ verbose: true }).find((x) => x.lan === l.uci)
    if (m && untungLangkahMakan(catur, m) >= NILAI[l.dimakan]) {
      return kata(`makan-gratis-${sisi}`, { buah: milik(l.dimakan, !punyaku) })
    }
    return null
  }
  if (l.buah !== 'k' && l.buah !== 'p') {
    const giliranLawan = ubahGiliran(l.fenSebelum)
    const terancam =
      giliranLawan &&
      untungMakanDi(new Chess(giliranLawan, { skipValidation: true }), l.dari) >= 2 &&
      untungMakanDi(new Chess(l.fenSesudah), l.ke) < 1
    if (terancam) return kata(`kabur-${sisi}`, { buah: milik(l.buah, punyaku) })
  }
  if (l.san.endsWith('+')) return kata(`skak-${sisi}`)
  const nomor = Number(l.fenSebelum.split(' ')[5])
  const barisAsal = l.warna === 'w' ? '1' : '8'
  if (nomor <= 15 && 'nb'.includes(l.buah) && l.dari[1] === barisAsal && l.ke[1] !== barisAsal) {
    return kata(`kembangkan-${sisi}`, { buah: milik(l.buah, punyaku) })
  }
  if (nomor <= 10 && l.buah === 'p' && ['d4', 'e4', 'd5', 'e5'].includes(l.ke)) return kata(`pusat-${sisi}`)
  return null
}

/** Komentar untuk hasil percobaan di mode coba dan Latihan. Tidak menyebut langkah terbaiknya. */
export function komentarCoba(h: HasilCoba, uciTerbaik: string | undefined, benih: string): Komentar {
  const isi = { langkah: h.langkah.san }
  const kejadian: Kejadian =
    h.putusan === 'tepat'
      ? h.langkah.uci === uciTerbaik
        ? 'coba-tepat'
        : 'coba-setara'
      : h.putusan === 'lumayan'
        ? 'coba-lumayan'
        : h.lebihBaik
          ? 'coba-mendingan'
          : 'coba-kurang'
  const kunci = benih + h.langkah.uci
  // Peluang terlewat membocorkan jawaban, jadi yang disebut hanya akibatnya.
  const akibat = h.penjelasan.filter((p) => !p.rincian).map((p) => santaikan(p, kunci, h.langkah.ply))
  return {
    kalimat: [ucapkan(kejadian, isi, kunci), ...akibat],
    suasana: h.putusan === 'kurang' ? 'mikir' : 'senang',
  }
}
