import { KALIMAT, type Kejadian } from './kalimat'

export type Isi = Record<string, string | number>
export type Suasana = 'senang' | 'biasa' | 'mikir' | 'kaget'

/** Notasi langkah tidak pernah diubah: "a3" langkah pion, sedangkan "A3" bukan apa-apa. */
const NOTASI = new Set(['langkah', 'lanjut', 'urutan'])

/** Mengisi {kurung kurawal}. {Buah} dengan huruf besar berarti nilainya diawali huruf besar. */
export function isiKalimat(kalimat: string, isi: Isi): string {
  return kalimat.replace(/\{(\w+)\}/g, (asli, nama: string) => {
    const kunci = nama[0]!.toLowerCase() + nama.slice(1)
    const nilai = isi[kunci]
    if (nilai === undefined) return asli
    const teks = String(nilai)
    return nama === kunci || NOTASI.has(kunci) ? teks : teks[0]!.toUpperCase() + teks.slice(1)
  })
}

function hash(s: string): number {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
  return h >>> 0
}

/**
 * Memilih satu kalimat. Tidak acak: partai dan langkah yang sama selalu dapat kalimat yang sama.
 * Langkah berikutnya memakai pilihan berikutnya, jadi dua komentar berdekatan jarang kembar.
 */
export function ucapkan(kejadian: Kejadian, isi: Isi = {}, benih = '', ply = 0): string {
  const pilihan: readonly string[] = KALIMAT[kejadian]
  return isiKalimat(pilihan[(hash(benih + kejadian) + Math.ceil(ply / 2)) % pilihan.length]!, isi)
}

export const adaKalimat = (id: string): id is Kejadian => id in KALIMAT
