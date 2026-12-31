import type { Label } from './tipe'

const garis = 'fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"'
const huruf = (teks: string) =>
  `<text x="10" y="10.4" fill="#fff" text-anchor="middle" dominant-baseline="central" font-size="12.5" font-weight="800" letter-spacing="-0.5" font-family="inherit">${teks}</text>`
const BULAT = 'M10 0a10 10 0 1 1 0 20a10 10 0 1 1 0-20z'
const MIRING = 'M6 0H16a4 4 0 0 1 4 4V14a6 6 0 0 1-6 6H4a4 4 0 0 1-4-4V6a6 6 0 0 1 6-6z'
const KOTAK = 'M4 0H16a4 4 0 0 1 4 4V16a4 4 0 0 1-4 4H4a4 4 0 0 1-4-4V4a4 4 0 0 1 4-4z'

// Bentuk ikut membedakan, bukan warna saja: bulat = baik, kotak miring = buruk, kotak = buku.
const GAMBAR: Record<Label, [bentuk: string, isi: string]> = {
  brilian: [BULAT, huruf('!!')],
  bagus: [BULAT, huruf('!')],
  rumit: [BULAT, huruf('!?')],
  terbaik: [BULAT, `<circle cx="10" cy="10" r="5.5" ${garis}/><circle cx="10" cy="10" r="2" fill="#fff"/>`],
  sangatBaik: [BULAT, '<circle cx="10" cy="10" r="4" fill="#fff"/>'],
  baik: [BULAT, `<circle cx="10" cy="10" r="3.5" ${garis}/>`],
  buku: [
    KOTAK,
    `<path d="M10 6v9M10 6C8.5 4.8 6.5 4.5 4.5 4.700v8.800c2-.2 4 .1 5.5 1.5 1.5-1.4 3.5-1.7 5.5-1.500V4.700C13.5 4.5 11.5 4.8 10 6z" ${garis}/>`,
  ],
  tidakAkurat: [MIRING, huruf('?!')],
  kesalahan: [MIRING, huruf('?')],
  blunder: [MIRING, huruf('??')],
}

/** Isi SVG (viewBox 0 0 20 20) untuk satu label. Dipakai di daftar, kartu, dan di atas papan. */
export function ikonSvg(label: Label): string {
  const [bentuk, isi] = GAMBAR[label]
  return `<path d="${bentuk}" style="fill:var(--l-${label})"/>${isi}`
}

/** Ikon di pojok kanan atas petak, dalam ukuran petak 100 x 100 yang dipakai chessground. */
export function ikonPapan(label: Label): string {
  return `<g class="ikon-papan"><svg x="66" y="-8" width="42" height="42" viewBox="-1.5 -1.5 23 23"><path d="${GAMBAR[label][0]}" fill="none" stroke="#fff" stroke-width="2.5"/>${ikonSvg(label)}</svg></g>`
}
