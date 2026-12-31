import { Chess } from 'chess.js'
import type { AnalisaMentah, EvalPosisi, Partai, Tingkat, VarianEngine } from '../tipe'
import { giliran } from '../catur/papan'
import { Dibatalkan, type Mesin } from './mesin'
import { BATAS } from './varian'

/** Naikkan kalau bentuk data berubah, supaya simpanan lama dianalisa ulang. */
export const VERSI_ANALISA = 1

export interface Progres {
  selesai: number
  total: number
}

/** Yang dibutuhkan dari pengelola engine: memberi mesin, dan menggantinya kalau rusak. */
export interface PenyediaMesin {
  ambil(signal?: AbortSignal): Promise<Mesin>
  /**
   * Pindah ke varian cadangan. false kalau sudah tidak ada cadangan.
   * `rusak` = engine yang gagal. Kalau pemakai lain sudah menggantinya, cukup coba lagi.
   */
  turunkan(rusak?: Mesin): boolean
}

/** Skor untuk posisi yang sudah berakhir di papan. Engine tidak perlu ditanya. */
export function evalAkhir(fen: string): EvalPosisi | null {
  const catur = new Chess(fen)
  if (catur.isCheckmate()) {
    return akhir(catur.turn() === 'w' ? 'b' : 'w')
  }
  return catur.isStalemate() || catur.isInsufficientMaterial() ? akhir(null) : null
}

const akhir = (pemenang: 'w' | 'b' | null): EvalPosisi => ({
  variasi: [{ skor: { jenis: 'akhir', pemenang }, pv: [], kedalaman: 0 }],
})

/** Menilai satu posisi lepas (dipakai juga oleh mode coba langkah). */
export async function nilaiPosisi(
  mesin: Mesin,
  fen: string,
  tingkat: Tingkat,
  signal?: AbortSignal,
  perintah = `fen ${fen}`,
): Promise<EvalPosisi> {
  const selesai = evalAkhir(fen)
  if (selesai) return selesai
  const jumlahLegal = new Chess(fen).moves().length
  return {
    variasi: await mesin.cari(perintah, giliran(fen), BATAS[tingkat], Math.min(2, jumlahLegal), signal),
  }
}

export async function analisaPartai(
  partai: Partai,
  tingkat: Tingkat,
  penyedia: PenyediaMesin,
  opsi: { signal?: AbortSignal; onProgres?: (p: Progres) => void } = {},
): Promise<AnalisaMentah> {
  const { signal, onProgres } = opsi
  const total = partai.langkah.length + 1
  const posisi: EvalPosisi[] = new Array(total)
  let varian: VarianEngine | null = null
  const uci = partai.langkah.map((l) => l.uci)

  // Dari belakang ke depan: hasil posisi akhir tersimpan di hash engine dan
  // membuat penilaian posisi sebelumnya lebih konsisten.
  for (let i = total - 1; i >= 0; i--) {
    const fen = i === 0 ? partai.fenAwal : partai.langkah[i - 1]!.fenSesudah
    // Riwayat langkah ikut dikirim supaya engine tahu soal posisi berulang.
    const perintah = `fen ${partai.fenAwal}${i ? ` moves ${uci.slice(0, i).join(' ')}` : ''}`
    for (;;) {
      if (signal?.aborted) throw new Dibatalkan()
      let mesin: Mesin | undefined
      try {
        mesin = await penyedia.ambil(signal)
        varian = mesin.varian
        posisi[i] = await nilaiPosisi(mesin, fen, tingkat, signal, perintah)
        break
      } catch (e) {
        // Engine yang ditutup karena dibatalkan bukan engine rusak.
        if (signal?.aborted) throw new Dibatalkan()
        if (e instanceof Dibatalkan || !penyedia.turunkan(mesin)) throw e
      }
    }
    onProgres?.({ selesai: total - i, total })
  }

  // Partai yang berakhir remis karena pengulangan atau aturan 50 langkah.
  const catur = new Chess(partai.fenAwal)
  for (const l of partai.langkah) catur.move(l.san)
  if (partai.hasil === '1/2-1/2' && catur.isDraw()) posisi[total - 1] = akhir(null)

  return {
    versi: VERSI_ANALISA,
    partaiId: partai.id,
    varian: varian ?? 'lite-single',
    tingkat,
    dibuat: Date.now(),
    posisi,
  }
}
