import type { Penjelasan } from '../penjelasan'

/** Jenis kesalahan di rapor. Beberapa pola digabung supaya nasihatnya jelas dan contohnya cukup banyak. */
export const JENIS = {
  digantung: {
    nama: 'Buah kurang dijaga',
    arti: 'Buahmu bisa dimakan karena tidak dijaga, atau penjaganya kurang.',
    saran: 'Sebelum melangkah, lihat semua buahmu satu per satu: siapa yang menjaganya, dan apakah penjaganya ikut pindah?',
  },
  taktik: {
    nama: 'Kena taktik lawan',
    arti: 'Garpu, pin, tusuk sate, serangan terbuka, dan sejenisnya.',
    saran: 'Setelah memilih langkah, cari dulu balasan lawan yang memaksa: skak, makan, lalu ancaman.',
  },
  hitungan: {
    nama: 'Hitungan kurang jauh',
    arti: 'Kerugiannya baru muncul beberapa langkah kemudian.',
    saran: 'Kalau ada tukar-menukar, hitung sampai tidak ada lagi yang bisa dimakan, baru putuskan.',
  },
  raja: {
    nama: 'Raja kurang aman',
    arti: 'Mat dibiarkan, raja dikejar skak, atau raja terlalu lama di tengah.',
    saran: 'Rokade lebih awal, dan sebelum menyerang cek dulu skak apa saja yang dimiliki lawan.',
  },
  gratis: {
    nama: 'Buah lawan tidak diambil',
    arti: 'Ada buah lawan yang bisa dimakan dengan untung, tapi terlewat.',
    saran: 'Setiap lawan selesai jalan, tanya dulu: apa yang baru saja ia tinggalkan tanpa penjaga?',
  },
  peluang: {
    nama: 'Peluang taktik terlewat',
    arti: 'Ada mat, garpu, atau urutan yang menang materi, tapi tidak terlihat.',
    saran: 'Periksa semua skak dan langkah makan dulu, termasuk yang kelihatannya aneh.',
  },
  pion: {
    nama: 'Pion bebas',
    arti: 'Pion bebas lawan dibiarkan lari, atau pion bebasmu tidak dijalankan.',
    saran: 'Pion bebas lawan dihadang secepatnya. Pion bebasmu didorong selagi aman.',
  },
  tempo: {
    nama: 'Buah gampang diusir',
    arti: 'Buahmu bisa diserang pion atau buah kecil, jadi harus pindah lagi.',
    saran: 'Sebelum menaruh buah, cek apakah ada pion lawan yang bisa maju menyerangnya.',
  },
} as const
export type Jenis = keyof typeof JENIS
export const SEMUA_JENIS = Object.keys(JENIS) as Jenis[]
export const adalahJenis = (x: unknown): x is Jenis => typeof x === 'string' && Object.hasOwn(JENIS, x)

const DARI_ATURAN: Record<string, Jenis> = {
  'buah-tak-terjaga': 'digantung',
  'penjaga-terpaku': 'digantung',
  'penjaga-terpaku-relatif': 'digantung',
  'penjaga-disingkirkan': 'digantung',
  'pin-ditinggalkan': 'digantung',
  'garpu-lawan': 'taktik',
  'pin-lawan': 'taktik',
  'serangan-terbuka': 'taktik',
  'tusuk-sate': 'taktik',
  'buah-terjebak': 'taktik',
  'makan-sambil-mengancam': 'taktik',
  'skak-lalu-makan': 'taktik',
  'rugi-bertahap': 'hitungan',
  'mat-dibiarkan': 'raja',
  'raja-dikejar': 'raja',
  'rokade-terlewat': 'raja',
  'makan-terlewat': 'gratis',
  'mat-terlewat': 'peluang',
  'raja-dikejar-terlewat': 'peluang',
  'garpu-terlewat': 'peluang',
  'pin-terlewat': 'peluang',
  'serangan-terbuka-terlewat': 'peluang',
  'tusuk-sate-terlewat': 'peluang',
  'buah-terjebak-terlewat': 'peluang',
  'penjaga-disingkirkan-terlewat': 'peluang',
  'makan-sambil-mengancam-terlewat': 'peluang',
  'skak-lalu-makan-terlewat': 'peluang',
  'untung-bertahap-terlewat': 'peluang',
  promosi: 'pion',
  'promosi-terlewat': 'pion',
  'pion-bebas-lari': 'pion',
  'pion-bebas-lari-terlewat': 'pion',
  'buah-diusir': 'tempo',
}

/** Satu kesalahan dihitung sekali, memakai alasan yang paling berat. null = tidak ada alasan yang terbukti. */
export const jenisDari = (alasan: Penjelasan[]): Jenis | null => DARI_ATURAN[alasan[0]?.id ?? ''] ?? null
export const ATURAN_TERCATAT = Object.keys(DARI_ATURAN)
