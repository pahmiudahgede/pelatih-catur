import type { PilihanEngine, VarianEngine } from '../tipe'
import type { PenyediaMesin } from './analisaPartai'
import { Dibatalkan, Mesin } from './mesin'
import { bacaLingkungan, jumlahThread, urutanVarian, type Lingkungan } from './varian'

/** Menyimpan satu engine yang hidup dan otomatis pindah ke varian cadangan kalau gagal. */
export class PengelolaMesin implements PenyediaMesin {
  private mesin: Mesin | null = null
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

  async ambil(signal?: AbortSignal): Promise<Mesin> {
    while (!this.mesin) {
      try {
        this.mesin = await this.buat(
          this.urutan[this.indeks]!,
          jumlahThread(this.lingkungan.core),
          signal,
        )
      } catch (e) {
        if (e instanceof Dibatalkan || !this.turunkan()) throw e
      }
    }
    return this.mesin
  }

  turunkan(): boolean {
    this.tutup()
    if (this.indeks >= this.urutan.length - 1) return false
    this.indeks++
    this.saatPindah(this.urutan[this.indeks]!)
    return true
  }

  tutup() {
    this.mesin?.tutup()
    this.mesin = null
  }
}
