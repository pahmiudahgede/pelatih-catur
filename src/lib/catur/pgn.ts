import { Chess } from 'chess.js'
import type { Langkah, Partai } from '../tipe'
import { bacaKontrol, pasangWaktu } from './jam'

export class GalatPgn extends Error {}

/** Memecah teks berisi banyak partai menjadi satu PGN per partai. */
export function pisahPgn(teks: string): string[] {
  const rapi = teks.replace(/\r\n?/g, '\n').replace(/^\uFEFF/, '').trim()
  if (!rapi) return []
  // Partai baru dimulai pada baris header pertama setelah baris yang bukan header.
  const hasil: string[] = []
  let baris: string[] = []
  let sudahAdaLangkah = false
  for (const b of rapi.split('\n')) {
    const header = /^\s*\[[A-Za-z]+\s+"/.test(b)
    if (header && sudahAdaLangkah) {
      hasil.push(baris.join('\n').trim())
      baris = []
      sudahAdaLangkah = false
    }
    if (!header && b.trim()) sudahAdaLangkah = true
    baris.push(b)
  }
  hasil.push(baris.join('\n').trim())
  return hasil.filter(Boolean)
}

export function bacaPgn(pgn: string): Partai {
  const teks = pgn.trim()
  if (!teks) throw new GalatPgn('PGN masih kosong.')

  const catur = new Chess()
  try {
    catur.loadPgn(teks)
  } catch (e) {
    throw new GalatPgn(
      `PGN tidak bisa dibaca. Pastikan semua teksnya tersalin. (${e instanceof Error ? e.message.split('\n')[0] : e})`,
    )
  }

  const h = catur.getHeaders()
  const varian = h.Variant?.toLowerCase()
  if (varian && !['standard', 'chess', 'from position'].includes(varian)) {
    throw new GalatPgn(`Varian "${h.Variant}" belum didukung, hanya catur standar.`)
  }

  const riwayat = catur.history({ verbose: true })
  if (!riwayat.length) throw new GalatPgn('Tidak ada langkah di PGN ini.')
  // Hanya partai yang sudah selesai: jangan bantu partai yang masih berjalan.
  if (/\[Result\s+"\*"\]/.test(teks) && !catur.isGameOver()) {
    throw new GalatPgn('Partai ini belum selesai. Analisa hanya untuk partai yang sudah selesai.')
  }

  const langkah: Langkah[] = riwayat.map((m, i) => ({
    ply: i + 1,
    warna: m.color,
    san: m.san,
    uci: m.lan,
    dari: m.from,
    ke: m.to,
    buah: m.piece,
    ...(m.captured ? { dimakan: m.captured } : {}),
    fenSebelum: m.before,
    fenSesudah: m.after,
  }))

  const ambil = (kunci: string) => {
    const v = h[kunci]?.trim()
    return v && !/^[?.*-]+$/.test(v) ? v : undefined
  }
  const site = ambil('Link') ?? ambil('Site')
  const partai: Partai = {
    id: '',
    pgn: teks,
    putih: ambil('White') ?? 'Putih',
    hitam: ambil('Black') ?? 'Hitam',
    eloPutih: ambil('WhiteElo'),
    eloHitam: ambil('BlackElo'),
    hasil: h.Result && h.Result !== '*' ? h.Result : hasilDariPapan(catur),
    tanggal: ambil('UTCDate') ?? ambil('Date'),
    kontrolWaktu: ambil('TimeControl'),
    url: site?.startsWith('http') ? site : undefined,
    fenAwal: langkah[0]!.fenSebelum,
    langkah,
  }
  partai.id = idPartai(partai)
  const komentar = new Map(catur.getComments().map((c) => [c.fen, c.comment]))
  const kontrol = bacaKontrol(partai.kontrolWaktu)
  pasangWaktu(langkah, (l) => komentar.get(l.fenSesudah), kontrol)
  if (kontrol) partai.waktuAwal = kontrol.awal
  return partai
}

function hasilDariPapan(catur: Chess): string {
  if (catur.isCheckmate()) return catur.turn() === 'w' ? '0-1' : '1-0'
  return catur.isDraw() ? '1/2-1/2' : '*'
}

/** Id tetap untuk partai yang sama, supaya tidak tersimpan dua kali. */
function idPartai(p: Partai): string {
  const isi = [p.putih, p.hitam, p.tanggal, p.fenAwal, ...p.langkah.map((l) => l.uci)].join('|')
  let a = 0xdeadbeef
  let b = 0x41c6ce57
  for (let i = 0; i < isi.length; i++) {
    const c = isi.charCodeAt(i)
    a = Math.imul(a ^ c, 2654435761)
    b = Math.imul(b ^ c, 1597334677)
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909)
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909)
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36)
}
