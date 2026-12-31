import type { PilihanEngine, VarianEngine } from '../tipe'
import type { PenyediaMesin } from './analisaPartai'
import { Dibatalkan, Mesin } from './mesin'
import { bacaLingkungan, jumlahThread, urutanVarian, type Lingkungan } from './varian'

/** Menyimpan satu engine yang hidup dan otomatis pindah ke varian cadangan kalau gagal. */
export class PengelolaMesin implements PenyediaMesin {
  private mesin: Mesin | null = null
  private pemuatan: { kendali: AbortController; janji: Promise<Mesin> } | null = null
  private urutan: VarianEngine[]
  private indeks = 0

  constructor(
    pilihan: PilihanEngine,
    private lingkungan: Lingkungan = bacaLingkungan(),
    private saatPindah: (ke: VarianEngine) => void = () => {},
    private buat: typeof Mesin.buat = Mesin.buat,
  ) {
    this.urutan = urutanVarian(pilihan, lingkungan)
  }

  /**
   * Pemanggil yang datang bersamaan menunggu pemuatan yang sama, supaya file engine
   * yang besar tidak dimuat dua kali. Pembatalan (signal) menghentikan pemuatan itu.
   */
  ambil(signal?: AbortSignal): Promise<Mesin> {
    if (this.mesin) return Promise.resolve(this.mesin)
    if (signal?.aborted) return Promise.reject(new Dibatalkan())
    if (!this.pemuatan) {
      const kendali = new AbortController()
      const janji = this.muat(kendali.signal).finally(() => {
        if (this.pemuatan?.kendali === kendali) this.pemuatan = null
      })
      this.pemuatan = { kendali, janji }
    }
    const { kendali, janji } = this.pemuatan
    const batal = () => kendali.abort()
    signal?.addEventListener('abort', batal, { once: true })
    return janji.finally(() => signal?.removeEventListener('abort', batal))
  }

  private async muat(signal: AbortSignal): Promise<Mesin> {
    for (;;) {
      try {
        const mesin = await this.buat(
          this.urutan[this.indeks]!,
          jumlahThread(this.lingkungan.core),
          signal,
        )
        if (signal.aborted) {
          mesin.tutup()
          throw new Dibatalkan()
        }
        return (this.mesin = mesin)
      } catch (e) {
        if (e instanceof Dibatalkan || !this.majuKeCadangan()) throw e
      }
    }
  }

  /** Engine yang sedang dipakai bermasalah: tutup dan pindah ke varian berikutnya. */
  turunkan(rusak?: Mesin): boolean {
    // Dua analisa bisa memakai engine yang sama. Kalau yang satu sudah menggantinya,
    // jangan sampai engine penggantinya ikut ditutup.
    if (rusak && this.mesin !== rusak) return true
    this.tutup()
    return this.majuKeCadangan()
  }

  private majuKeCadangan(): boolean {
    if (this.indeks >= this.urutan.length - 1) return false
    this.indeks++
    this.saatPindah(this.urutan[this.indeks]!)
    return true
  }

  tutup() {
    this.pemuatan?.kendali.abort()
    this.pemuatan = null
    this.mesin?.tutup()
    this.mesin = null
  }
}
