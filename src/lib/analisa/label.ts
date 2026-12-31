import { Chess } from 'chess.js'
import type { EvalPosisi, Label, Langkah } from '../tipe'
import { untungLangkahMakan } from '../catur/papan'
import { menangUntuk } from './peluang'
import { cariPengorbanan, type Pengorbanan } from './pengorbanan'
import { bikinRumit } from './rumit'

export interface InfoLabel {
  nama: string
  simbol: string
  arti: string
}

export const INFO_LABEL: Record<Label, InfoLabel> = {
  brilian: { nama: 'Brilian', simbol: '!!', arti: 'Mengorbankan buah dan posisinya tetap baik' },
  bagus: { nama: 'Bagus', simbol: '!', arti: 'Satu-satunya langkah yang jauh lebih unggul' },
  rumit: { nama: 'Rumit', simbol: '!?', arti: 'Aman, dan lawan hanya punya satu balasan bagus' },
  terbaik: { nama: 'Terbaik', simbol: '◎', arti: 'Sama dengan pilihan engine' },
  sangatBaik: { nama: 'Sangat Baik', simbol: '●', arti: 'Hampir sama kuat dengan yang terbaik' },
  baik: { nama: 'Baik', simbol: '○', arti: 'Wajar, ada yang sedikit lebih kuat' },
  buku: { nama: 'Buku', simbol: '≡', arti: 'Langkah pembukaan yang sudah dikenal' },
  tidakAkurat: { nama: 'Tidak Akurat', simbol: '?!', arti: 'Peluang menang turun 5–10%' },
  kesalahan: { nama: 'Kesalahan', simbol: '?', arti: 'Peluang menang turun 10–20%' },
  blunder: { nama: 'Blunder', simbol: '??', arti: 'Peluang menang turun lebih dari 20%' },
}

export const LABEL_BURUK: readonly Label[] = ['tidakAkurat', 'kesalahan', 'blunder']

/** Semua angka ambang ada di satu tempat supaya gampang diatur. Satuannya Win%. */
export const AMBANG = {
  sangatBaik: 2,
  baik: 5,
  tidakAkurat: 10,
  kesalahan: 20,
  /** Bagus: jarak minimal ke pilihan kedua. */
  bagusJarak: 10,
  /** Brilian: Win% minimal setelah berkorban. */
  brilianMinimal: 50,
  /** Brilian: kalau pilihan kedua saja sudah menang telak, pengorbanan tidak istimewa. */
  brilianSudahMenang: 95,
} as const

export function labelDariHilang(hilang: number): Label {
  if (hilang <= 0) return 'terbaik'
  if (hilang <= AMBANG.sangatBaik) return 'sangatBaik'
  if (hilang <= AMBANG.baik) return 'baik'
  if (hilang <= AMBANG.tidakAkurat) return 'tidakAkurat'
  if (hilang <= AMBANG.kesalahan) return 'kesalahan'
  return 'blunder'
}

export interface MasukanLabel {
  langkah: Langkah
  sebelumnya?: Langkah
  evalSebelum: EvalPosisi
  evalSesudah: EvalPosisi
  menangSesudah: number
  hilang: number
  diBuku: boolean
}

export function tentukanLabel(m: MasukanLabel): { label: Label; pengorbanan?: Pengorbanan } {
  const dasar = labelDariHilang(m.hilang)
  // Beberapa jebakan pembukaan punya nama tapi langkahnya buruk.
  // Kesalahan nyata tetap ditampilkan, tidak disembunyikan di balik label Buku.
  if (m.diBuku && m.hilang <= AMBANG.tidakAkurat) return { label: 'buku' }

  const [satu, dua] = m.evalSebelum.variasi
  if (!satu || !dua) return { label: dasar } // hanya ada satu langkah legal
  const menangKedua = menangUntuk(dua.skor, m.langkah.warna)

  if (
    m.hilang <= AMBANG.sangatBaik &&
    m.menangSesudah >= AMBANG.brilianMinimal &&
    menangKedua < AMBANG.brilianSudahMenang
  ) {
    const pengorbanan = cariPengorbanan(m.langkah)
    if (pengorbanan) return { label: 'brilian', pengorbanan }
  }

  if (
    m.langkah.uci === satu.pv[0] &&
    menangUntuk(satu.skor, m.langkah.warna) - menangKedua >= AMBANG.bagusJarak &&
    !langkahMudah(m.langkah, m.sebelumnya)
  ) {
    return { label: 'bagus' }
  }
  if (m.hilang <= AMBANG.baik && bikinRumit(m.langkah, m.evalSesudah, m.menangSesudah)) {
    return { label: 'rumit' }
  }
  return { label: dasar }
}

/** Makan balik atau mengambil buah gratis itu wajar, jadi tidak perlu diberi "!". */
function langkahMudah(l: Langkah, sebelumnya?: Langkah): boolean {
  if (!l.dimakan) return false
  if (sebelumnya?.dimakan && sebelumnya.ke === l.ke) return true
  const catur = new Chess(l.fenSebelum)
  const m = catur.moves({ verbose: true }).find((x) => x.lan === l.uci)
  return !!m && untungLangkahMakan(catur, m) >= 3
}
