import type { Variasi, VarianEngine, Warna } from '../tipe'
import { bacaInfo, PengumpulInfo } from './uci'
import type { Batas } from './varian'

/** Bagian Web Worker yang dipakai, supaya bisa diganti tiruan saat unit test. */
export interface Pekerja {
  postMessage(pesan: string): void
  terminate(): void
  onmessage: ((e: MessageEvent) => void) | null
  onerror: ((e: ErrorEvent) => void) | null
}

export class GalatMesin extends Error {}

export class Dibatalkan extends Error {
  constructor() {
    super('Analisa dibatalkan')
  }
}

const AKHIRAN: Record<VarianEngine, string> = {
  full: '',
  lite: '-lite',
  'lite-single': '-lite-single',
}

async function buatPekerja(varian: VarianEngine): Promise<Pekerja> {
  const alamat = `${import.meta.env.BASE_URL}engine/stockfish-${__VERSI_STOCKFISH__}${AKHIRAN[varian]}`
  // Kegagalan memuat WASM terjadi di dalam worker dan tidak sampai ke onerror.
  // Dicek dulu di sini supaya tidak perlu menunggu batas waktu habis.
  const res = await fetch(`${alamat}.wasm`, { method: 'HEAD' }).catch(() => null)
  if (!res?.ok) throw new GalatMesin(`File engine ${varian} tidak bisa dimuat`)
  return new Worker(`${alamat}.js`)
}

/** Pembungkus tipis untuk satu Stockfish di Web Worker. Satu pencarian pada satu waktu. */
export class Mesin {
  private pendengar: ((baris: string) => void) | null = null
  private gagal: ((e: Error) => void) | null = null
  private rusak: Error | null = null
  private antrean: Promise<unknown> = Promise.resolve()

  private constructor(
    readonly varian: VarianEngine,
    private pekerja: Pekerja,
  ) {
    pekerja.onmessage = (e) => {
      for (const b of String(e.data).split('\n')) this.pendengar?.(b.trim())
    }
    pekerja.onerror = (e) => {
      this.rusak = new GalatMesin(e.message || 'Engine berhenti tiba-tiba')
      this.gagal?.(this.rusak)
    }
  }

  static async buat(
    varian: VarianEngine,
    thread: number,
    signal?: AbortSignal,
    pabrik: (v: VarianEngine) => Pekerja | Promise<Pekerja> = buatPekerja,
  ): Promise<Mesin> {
    const m = new Mesin(varian, await pabrik(varian))
    try {
      // File Full besar, jadi beri waktu lebih lama sebelum menyerah.
      const batasWaktu = varian === 'full' ? 45_000 : 20_000
      await m.kirimSampai('uci', 'uciok', batasWaktu, signal)
      if (varian !== 'lite-single') m.kirim(`setoption name Threads value ${thread}`)
      m.kirim(`setoption name Hash value ${varian === 'full' ? 128 : 32}`)
      m.kirim('ucinewgame')
      await m.kirimSampai('isready', 'readyok', batasWaktu, signal)
      return m
    } catch (e) {
      m.tutup()
      throw e
    }
  }

  /** Menganalisa satu posisi. `perintah` misalnya "startpos moves e2e4" atau "fen ... moves ...". */
  cari(
    perintah: string,
    giliran: Warna,
    batas: Batas,
    jumlahVariasi: number,
    signal?: AbortSignal,
  ): Promise<Variasi[]> {
    const kerja = this.antrean.then(() =>
      this.cariLangsung(perintah, giliran, batas, jumlahVariasi, signal),
    )
    this.antrean = kerja.catch(() => {})
    return kerja
  }

  private async cariLangsung(
    perintah: string,
    giliran: Warna,
    batas: Batas,
    jumlahVariasi: number,
    signal?: AbortSignal,
  ): Promise<Variasi[]> {
    if (signal?.aborted) throw new Dibatalkan()
    const kumpul = new PengumpulInfo()
    const berhenti = () => this.kirim('stop')
    signal?.addEventListener('abort', berhenti, { once: true })
    try {
      this.kirim(`setoption name MultiPV value ${jumlahVariasi}`)
      this.kirim(`position ${perintah}`)
      await this.kirimSampai(
        `go depth ${batas.kedalaman} movetime ${batas.waktu}`,
        'bestmove',
        // Kalau engine diam jauh melewati batasnya, anggap macet.
        batas.waktu + 30_000,
        undefined, // saat batal tetap tunggu bestmove, supaya engine siap dipakai lagi
        (b) => {
          const info = bacaInfo(b)
          if (info) kumpul.terima(info)
        },
      )
    } finally {
      signal?.removeEventListener('abort', berhenti)
    }
    if (signal?.aborted) throw new Dibatalkan()
    const hasil = kumpul.hasil(giliran, jumlahVariasi)
    if (!hasil.length) throw new GalatMesin('Engine tidak memberi hasil untuk posisi ini')
    return hasil
  }

  tutup() {
    this.rusak ??= new GalatMesin('Engine sudah ditutup')
    this.gagal?.(this.rusak)
    this.pekerja.onmessage = null
    this.pekerja.onerror = null
    this.pekerja.terminate()
  }

  private kirim(perintah: string) {
    this.pekerja.postMessage(perintah)
  }

  private kirimSampai(
    perintah: string,
    penanda: string,
    batasWaktu: number,
    signal?: AbortSignal,
    tiapBaris?: (b: string) => void,
  ): Promise<void> {
    if (this.rusak) return Promise.reject(this.rusak)
    return new Promise((resolve, reject) => {
      const selesai = (aksi: () => void) => {
        clearTimeout(alarm)
        signal?.removeEventListener('abort', batal)
        this.pendengar = null
        this.gagal = null
        aksi()
      }
      const batal = () => selesai(() => reject(new Dibatalkan()))
      const alarm = setTimeout(
        () => selesai(() => reject(new GalatMesin('Engine tidak merespons'))),
        batasWaktu,
      )
      this.gagal = (e) => selesai(() => reject(e))
      this.pendengar = (b) => {
        if (b.startsWith(penanda)) selesai(resolve)
        else tiapBaris?.(b)
      }
      if (signal?.aborted) return batal()
      signal?.addEventListener('abort', batal, { once: true })
      this.kirim(perintah)
    })
  }
}
