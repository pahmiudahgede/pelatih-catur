# Pelatih Catur

Aplikasi web pribadi untuk belajar dari partai catur yang sudah selesai. Aplikasi ini mencari
momen terpentingmu, menjelaskan alasannya dengan bahasa pemula, lalu mengajakmu mencari langkah
yang lebih baik. Semua analisa jalan di browser, tanpa backend.

## Menjalankan

Butuh Node.js 22.18+ atau 24.12+.

```sh
npm install      # sekali saja, mengunduh Stockfish sekitar 160 MB
npm run dev      # buka http://localhost:5173
```

| Perintah | Gunanya |
| --- | --- |
| `npm run dev` | Mode pengembangan |
| `npm run build` lalu `npm run preview` | Versi jadi, di http://localhost:4173 |
| `npm test` | Unit test, termasuk satu partai sungguhan dengan Stockfish asli |
| `npm run type-check` | Cek tipe TypeScript |
| `npm run buku` | Memperbarui data pembukaan dari lichess-org/chess-openings |

Pertama kali: buka **Pengaturan**, isi username chess.com, lalu ambil partai per bulan atau tempel PGN.

Tombol: `←` `→` satu langkah, `↑` `↓` ke awal/akhir, `F` balik papan.

### Menganalisa banyak partai

Di daftar chess.com, centang partainya lalu klik **Analisa**. Antreannya berjalan di belakang layar, jadi
halaman lain tetap bisa dipakai asal tabnya tidak ditutup. Tiap partai disimpan begitu selesai. Partai yang
belum sempat dikerjakan bisa dilanjutkan dengan tombol **Analisa … yang belum** di beranda.

### Mencadangkan data

Partai, analisa, dan riwayat latihan hanya tersimpan di browser. Lewat **Pengaturan**, semuanya bisa diunduh jadi
satu file `.json` dan dimuat lagi, termasuk di browser atau perangkat lain. Memuat cadangan menggabungkan data:
partai baru ditambahkan, analisa yang lebih baru dipakai, dan riwayat latihan disatukan. Tidak ada yang dihapus.
File cadangan berisi username dan partaimu, jadi jangan diunggah ke repo publik (sudah diabaikan `.gitignore`).

### Mengubah omongan asisten

Semua kalimat asisten ada di `src/lib/asisten/kalimat.ts`. Tambah, hapus, atau ganti sesukamu, petunjuknya
ada di awal file. `npm test` akan memberi tahu kalau ada {kurung kurawal} yang salah ketik.

### Mencoba langkah sendiri

Gerakkan buah di posisi mana pun di halaman partai, untuk kedua warna. Engine menilai tiap langkahmu dan
menyarankan langkah terkuat berikutnya. Partai aslinya tidak berubah, klik **Kembali ke partai** untuk pulang.

### Latihan

Menu **Latihan** mengubah Kesalahan dan Blunder dari partai yang sudah dianalisa menjadi soal di papan.
Soal dicatat *berhasil* kalau ketemu di percobaan pertama tanpa petunjuk. Selain itu dicatat *perlu diulang*.

### Rapor

Menu **Rapor** merangkum semua partai yang sudah dianalisa (minimal 5, sebaiknya 20 ke atas): jenis kesalahan yang
paling merugikan, fase permainan, waktu berpikir, tren akurasi, dan pembukaan. Tiap jenis kesalahan punya contoh
dari partaimu dan tombol untuk langsung melatihnya.

### Membuka dari HP

`npm run dev -- --host`, lalu buka alamat IP laptopmu dari HP. Lewat `http://192.168.x.x` browser tidak
mengizinkan multi-thread (syaratnya localhost atau HTTPS), jadi engine otomatis memakai Lite satu thread.

## Struktur

```
src/lib/            logika murni, tanpa Vue, semuanya bisa diuji
  catur/            baca PGN, helper papan (tukar-menukar, pin)
  analisa/          Win%, akurasi, label, buku, pengorbanan, laporan
  penjelasan/       aturan alasan kesalahan (aturan.ts), pola taktik (pola.ts), alasan yang butuh beberapa
                    langkah (lanjutan.ts), bahannya (konteks.ts)
  engine/           pembungkus Stockfish, pemilihan varian, analisa satu partai
  latihan/          kumpulan soal, urutannya, dan penilaian percobaan
  rapor/            jenis kesalahan (jenis.ts), ringkasan per partai (ringkas.ts), kesimpulan (rapor.ts)
  asisten/          kalimat santai (kalimat.ts) dan kapan diucapkan (komentar.ts)
  sumber/           API chess.com
  simpan/           IndexedDB
src/stores/         state (Pinia)
src/components/     tampilan
tests/              unit test
vite-plugin-engine.ts   menyajikan file Stockfish dari node_modules
```

## Keputusan penting

**Papan: chessground langsung.** `vue3-chessboard` 1.3 menyimpan state catur sendiri dan memakai
chessground 9. Aplikasi ini sering melompat antara posisi partai, variasi, dan mode coba, jadi lebih
aman kalau posisinya diatur dari satu tempat. Dipakai `@lichess-org/chessground` 10, versi yang dirawat Lichess.

**Engine.**
- Bawaan: Stockfish 19 Full multi-thread. Thread = jumlah core dikurangi 1 (sampai 4 core) atau 2.
- Otomatis pindah ke `lite-single` kalau isolasi tidak aktif, file gagal dimuat, atau engine mati di
  tengah analisa. Analisanya dilanjutkan, bukan diulang.
- Perangkat dengan memori di bawah 4 GB langsung memakai Lite.
- File engine dibaca dari `node_modules` saat dev dan disalin ke `dist/engine` saat build. Tidak ada CDN.
- Batas per posisi: Cepat depth 12/0,5 dtk, Normal depth 16/1,5 dtk, Dalam depth 22/6 dtk.
- Analisa berjalan dari posisi akhir ke awal supaya penilaiannya lebih konsisten.

**Satu engine bersama.** Antrean, halaman partai, dan latihan memakai engine yang sama (`stores/mesin.ts`) dan
bergantian per posisi, supaya laptop tidak memuat dua engine besar sekaligus. Engine ditutup saat pemakai
terakhir selesai. Kalau engine rusak, analisa pertama yang tahu menggantinya dan yang lain ikut memakai gantinya.

**Skor.** UCI memberi skor dari sudut pandang yang giliran jalan. Skor dibalik satu kali di
`engine/uci.ts`, dan setelah itu semua skor dari sudut pandang Putih. Mat dan posisi akhir punya tipe
sendiri dan tidak lewat rumus centipawn (mat = 100% atau 0%).

**Akurasi partai.** Mengikuti kode Lichess: rata-rata dari (1) rata-rata berbobot volatilitas dan
(2) rata-rata harmonik. Test-nya memakai kasus uji Lichess. Bedanya, Lichess menambah bonus +1 per
langkah, sedangkan di sini dipakai rumus per langkah apa adanya.

**Label.** Semua ambang ada di `AMBANG` (`analisa/label.ts`).
- *Buku*: posisi setelah langkah ada di dataset dan langkah sebelumnya juga masih buku. Kalau langkahnya
  kehilangan lebih dari 10% Win%, label aslinya yang tampil, supaya jebakan bernama tidak tersembunyi.
- *Bagus*: langkah terbaik, minimal 10% lebih unggul dari pilihan kedua, dan bukan sekadar makan balik
  atau mengambil buah gratis.
- *Rumit*: kehilangan paling banyak 5%, dan lawan hanya punya satu balasan bagus (pilihan keduanya minimal 15%
  lebih buruk). Balasan yang gampang ditebak tidak dihitung: makan balik, mengambil buah gratis, atau keluar dari skak.
  Di 62 partai uji muncul sekitar sekali tiap dua partai, dan lawan salah menjawab 43%, dibanding 13% di langkah
  biasa. Ambangnya ada di `AMBANG_RUMIT` (`analisa/rumit.ts`). Kalau memenuhi beberapa syarat sekaligus, urutannya
  Buku, Brilian, Bagus, baru Rumit.
- *Brilian*: rugi minimal 2 poin materi secara sukarela, posisi setelahnya minimal 50%, dan pilihan
  kedua belum menang telak.

**Penjelasan.** Aturan kode, bukan AI. Sebuah alasan hanya muncul kalau terbukti di variasi engine dan
sepadan dengan kerugiannya. Pola yang dikenali: buah tak terjaga, garpu, pin, serangan terbuka, tusuk sate,
buah terjebak, penjaga disingkirkan, makan sambil mengancam, skak lalu makan, pion lolos promosi, mat (termasuk
baris belakang), raja dikejar skak, pion bebas dibiarkan lari, rugi setelah beberapa langkah, buah diusir, dan raja
belum diamankan. Lima yang terakhir ada di `lanjutan.ts`, dan yang berupa akibat juga dibandingkan dengan variasi terbaik:
kalau akibatnya tetap terjadi di sana, berarti bukan gara-gara langkah itu. Di 62 partai amatir yang dipakai menguji
(24 di antaranya baru dibuka setelah aturannya jadi), 69% blunder dan 39% kesalahan mendapat alasan. Sisanya
kebanyakan soal posisi, jadi yang tampil hanya langkah terbaik dan variasinya.

**Asisten.** Bukan AI: kejadian di papan dikenali dengan aturan kode, lalu dipilihkan satu kalimat. Pilihannya
tidak acak, jadi langkah yang sama selalu dikomentari sama. Peluang yang kamu lewatkan hanya disebut petunjuknya,
tanpa langkahnya. Maskotnya digambar sendiri (SVG di `AsistenBicara.vue`).

**Suara.** Dibuat langsung dengan Web Audio (`lib/suara.ts`), jadi tidak ada file audio atau masalah lisensi.

**Waktu berpikir.** Dihitung dari catatan jam `[%clk]` di PGN, jadi partai lama ikut terisi tanpa analisa
ulang. Partai harian dan PGN tanpa jam dilewati. *Terburu-buru* dan *kepepet* dibandingkan dengan tempo
biasamu di partai itu, bukan angka tetap. Ambangnya ada di `AMBANG_WAKTU` (`analisa/waktu.ts`).

**Data.** Yang disimpan adalah hasil mentah engine. Label dan alasan dihitung ulang saat partai dibuka,
jadi aturan bisa diubah tanpa analisa ulang.

**Latihan.** Soal tidak disimpan, tapi dihitung ulang dari hasil analisa. Yang disimpan hanya riwayat
percobaannya, dengan posisi sebagai kunci, jadi kesalahan yang sama di beberapa partai tetap satu soal.
Langkah yang kehilangan paling banyak 5% Win% dianggap berhasil, karena sering ada lebih dari satu langkah bagus.

**Rapor.** Tidak ada yang disimpan, semuanya dihitung ulang dari hasil analisa dan diingat selama aplikasi terbuka.
- Kelemahan diurutkan dari total Win% yang hilang, bukan jumlah kejadiannya. Satu kesalahan masuk satu jenis saja,
  sesuai alasan yang paling berat. Yang tanpa alasan terbukti disebutkan jumlahnya, tidak dipaksa masuk.
- Fase dibandingkan dengan lawan di partai yang sama. Permainan tengah memang paling rumit untuk semua orang, jadi
  angka mentahnya saja tidak menunjukkan kelemahan.
- Waktu dinilai dari kesalahan per 100 langkah. "Mikir lama" tidak pernah disalahkan, karena posisi sulit memang
  dipikirkan lebih lama.
- Kata "lemah", "naik", atau "lebih sering" hanya muncul kalau bedanya lebih dari 1,64 kali simpangan baku.
  Ambang jumlah datanya ada di `BATAS_DATA` (`rapor/rapor.ts`).

**Versi database.** Struktur IndexedDB ada di `simpan/db.ts`. Kalau menambah store, naikkan versinya dan
tambahkan blok `if (versiLama < N)`. Jangan mengubah blok lama.

## Menambah fitur nanti

- **Label baru**: tambah di `LABEL` (`tipe.ts`), `INFO_LABEL` dan `tentukanLabel` (`analisa/label.ts`), gambarnya di
  `lib/ikon.ts`, warnanya di `dasar.css`, dan kalimatnya di `asisten/kalimat.ts`.
- **Pola penjelasan baru**: tambah satu detektor di `POLA` (`penjelasan/pola.ts`), daftarkan di `ATURAN`, lalu pilih
  jenisnya di `DARI_ATURAN` (`rapor/jenis.ts`). Test akan gagal kalau ada yang belum terdaftar.
- **Ulangan berkala**: ganti `susunAntrean` (`latihan/soal.ts`). Waktu tiap percobaan sudah dicatat.
- **Pelatih AI**: `buatKonteks` (`penjelasan/konteks.ts`) sudah merangkum fakta tiap kesalahan.

## Lisensi komponen

Stockfish.js dan chessground berlisensi GPL-3.0. Tidak masalah untuk dipakai sendiri, tapi kalau
aplikasinya dibagikan, kodenya juga harus dibuka dengan lisensi yang cocok. Gambar buah: Cburnett
(bawaan chessground). Data pembukaan: lichess-org/chess-openings, CC0.
