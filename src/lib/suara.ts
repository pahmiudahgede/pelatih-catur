/**
 * Suara langkah yang dibuat langsung dengan Web Audio: tidak ada file audio, tidak ada unduhan.
 */
export type JenisSuara = 'jalan' | 'makan' | 'rokade' | 'promosi' | 'skak' | 'skakmat'

/** Jenis suara dari notasi langkah. Yang paling penting menang: skakmat > skak > promosi > makan. */
export function jenisSuara(san: string): JenisSuara {
  if (san.endsWith('#')) return 'skakmat'
  if (san.endsWith('+')) return 'skak'
  if (san.includes('=')) return 'promosi'
  if (san.includes('x')) return 'makan'
  if (san.startsWith('O-O')) return 'rokade'
  return 'jalan'
}

let konteks: AudioContext | null = null
let derau: AudioBuffer | null = null

function siapkan(): AudioContext {
  if (!konteks) {
    konteks = new AudioContext()
    derau = konteks.createBuffer(1, konteks.sampleRate * 0.2, konteks.sampleRate)
    const isi = derau.getChannelData(0)
    for (let i = 0; i < isi.length; i++) isi[i] = Math.random() * 2 - 1
  }
  // Browser menahan suara sampai ada klik atau tombol pertama.
  if (konteks.state === 'suspended') void konteks.resume()
  return konteks
}

/** Ketukan kayu: hentakan derau singkat ditambah nada rendah yang cepat hilang. */
function ketuk(k: AudioContext, t: number, nada: number, keras: number, lama = 0.09) {
  const redam = k.createGain()
  redam.gain.setValueAtTime(keras, t)
  redam.gain.exponentialRampToValueAtTime(0.0001, t + lama)
  redam.connect(k.destination)

  const sumber = k.createBufferSource()
  sumber.buffer = derau
  const saring = k.createBiquadFilter()
  saring.type = 'bandpass'
  saring.frequency.value = nada * 5
  saring.Q.value = 1.1
  sumber.connect(saring).connect(redam)
  sumber.start(t)
  sumber.stop(t + lama)

  const badan = k.createOscillator()
  badan.type = 'triangle'
  badan.frequency.setValueAtTime(nada * 1.6, t)
  badan.frequency.exponentialRampToValueAtTime(nada, t + 0.03)
  badan.connect(redam)
  badan.start(t)
  badan.stop(t + lama)
}

/** Nada lonceng pendek untuk skak, skakmat, dan promosi. */
function denting(k: AudioContext, t: number, nada: number, keras: number, lama: number) {
  const o = k.createOscillator()
  const g = k.createGain()
  o.type = 'sine'
  o.frequency.value = nada
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(keras, t + 0.012)
  g.gain.exponentialRampToValueAtTime(0.0001, t + lama)
  o.connect(g).connect(k.destination)
  o.start(t)
  o.stop(t + lama)
}

const RESEP: Record<JenisSuara, (k: AudioContext, t: number) => void> = {
  jalan: (k, t) => ketuk(k, t, 190, 0.5),
  makan(k, t) {
    ketuk(k, t, 300, 0.6, 0.06)
    ketuk(k, t + 0.045, 150, 0.7, 0.12)
  },
  rokade(k, t) {
    ketuk(k, t, 190, 0.5)
    ketuk(k, t + 0.12, 220, 0.5)
  },
  promosi(k, t) {
    ketuk(k, t, 190, 0.5)
    ;[523, 659, 784].forEach((n, i) => denting(k, t + 0.06 + i * 0.07, n, 0.16, 0.25))
  },
  skak(k, t) {
    ketuk(k, t, 210, 0.55)
    denting(k, t + 0.02, 880, 0.18, 0.22)
  },
  skakmat(k, t) {
    ketuk(k, t, 150, 0.7, 0.14)
    ;[659, 523, 392].forEach((n, i) => denting(k, t + 0.05 + i * 0.13, n, 0.2, 0.45))
  },
}

let terakhir = 0

export function putarSuara(jenis: JenisSuara) {
  // Saat panah ditahan, jangan sampai suaranya bertumpuk jadi gemuruh.
  const kini = performance.now()
  if (kini - terakhir < 60) return
  terakhir = kini
  try {
    const k = siapkan()
    RESEP[jenis](k, k.currentTime + 0.005)
  } catch (e) {
    console.warn('Suara tidak bisa diputar.', e)
  }
}
