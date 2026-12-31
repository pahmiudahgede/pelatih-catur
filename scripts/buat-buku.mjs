// Membuat src/data/buku.json dari dataset lichess-org/chess-openings (CC0).
// Jalankan `npm run buku` kalau ingin memperbarui datanya.
import { writeFile } from 'node:fs/promises'
import { Chess } from 'chess.js'

const SUMBER = 'https://raw.githubusercontent.com/lichess-org/chess-openings/master/'
const epd = (fen) => fen.split(' ').slice(0, 4).join(' ')

const nama = [] // daftar "ECO|Nama"
const posisi = {} // epd -> indeks nama, atau -1 untuk posisi antara yang tidak bernama
const semua = []

for (const volume of 'abcde') {
  const res = await fetch(`${SUMBER}${volume}.tsv`)
  if (!res.ok) throw new Error(`Gagal mengambil ${volume}.tsv: HTTP ${res.status}`)
  for (const baris of (await res.text()).trim().split('\n').slice(1)) {
    const [eco, judul, pgn] = baris.split('\t')
    semua.push({ eco, judul, pgn })
  }
}

for (const { eco, judul, pgn } of semua) {
  const catur = new Chess()
  for (const san of pgn.replace(/\d+\.+\s*/g, '').trim().split(/\s+/)) {
    catur.move(san)
    posisi[epd(catur.fen())] ??= -1
  }
  posisi[epd(catur.fen())] = nama.push(`${eco}|${judul}`) - 1
}

await writeFile(new URL('../src/data/buku.json', import.meta.url), JSON.stringify({ nama, posisi }))
console.log(`${semua.length} pembukaan, ${Object.keys(posisi).length} posisi`)
