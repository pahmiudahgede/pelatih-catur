/**
 * SEMUA kalimat asisten ada di sini. Silakan tambah, hapus, atau ganti sesukamu.
 *
 * Aturannya:
 * - Tiap kejadian punya daftar kalimat. Aplikasi memilih satu, dan langkah yang sama
 *   selalu dapat kalimat yang sama. Makin banyak pilihan, makin jarang terasa berulang.
 * - {kurung kurawal} diisi otomatis. Pakai huruf besar di awal ({Buah}) kalau ada di awal kalimat.
 *   Nama yang boleh dipakai bisa dilihat dari kalimat lain di kejadian yang sama.
 * - Istilah catur (garpu, pin, nama petak) sengaja tidak diganti slang supaya tetap jelas.
 * - Kejadian yang namanya diakhiri "-terlewat" TIDAK boleh menyebut langkahnya, supaya jawaban tidak bocor.
 */
export const KALIMAT = {
  // ---------- Pembuka partai ----------
  'halo': [
    'Halo! Yuk kita bedah partai ini pelan-pelan.',
    'Hai, siap ngulik partai ini? Geser aja langkahnya, nanti aku temenin.',
    'Halo! Santai aja, kita cari bareng momen yang bikin partai ini belok.',
  ],
  'halo-pembukaan': [
    'Pembukaannya {nama}.',
    'Partai ini masuk ke {nama}, lho.',
  ],

  // ---------- Langkahmu yang bagus ----------
  'buku-aku': [
    'Masih jalur teori nih. Aman!',
    'Langkah buku, udah sering banget dimainin.',
    'Sip, ini masih hafalan pembukaan.',
    'Teori banget. Lanjut!',
    'Oke, pembukaannya masih rapi.',
  ],
  'terbaik-aku': [
    'Cakep, engine juga pilih ini.',
    'Nah, ini dia langkah terkuatnya.',
    'Mantap, pas banget.',
    'Sepemikiran sama engine nih.',
    'Bener banget. Nggak ada yang lebih kuat.',
    'Top, ketemu langkah terbaiknya.',
  ],
  'sangatBaik-aku': [
    'Bagus, tipis banget bedanya sama yang terbaik.',
    'Oke banget, hampir sekuat pilihan engine.',
    'Mantap, ini langkah yang sehat.',
    'Sip, posisimu tetap enak.',
    'Nice, nggak ada yang perlu dikhawatirin.',
  ],
  'baik-aku': [
    'Oke lah, masih aman.',
    'Lumayan, meski ada yang sedikit lebih kuat.',
    'Boleh juga, posisinya masih terjaga.',
    'Nggak masalah, cuma kurang greget dikit.',
  ],
  'bagus-aku': [
    'Wih, jeli! Cuma langkah ini yang bener-bener kuat di sini.',
    'Keren, langkah lain jauh di bawah ini.',
    'Tajam! Kalau bukan ini, ceritanya bisa beda.',
  ],
  'rumit-aku': [
    'Licik nih! Balasan yang bagus buat lawan cuma satu.',
    'Langkahmu aman, tapi lawan jadi pusing. Salah dikit, dia yang rugi.',
    'Nah, ini bikin lawan gampang kepeleset. Jawabannya cuma satu.',
  ],
  'brilian-aku': [
    'Gokil, {buah} di {petak} kamu korbanin dan posisinya tetap bagus!',
    'Berani banget ngorbanin {buah} di {petak}. Dan itu bener!',
    'Brilian! {Buah} di {petak} jadi umpan, dan hitungannya masuk.',
  ],
  'skakmat-aku': [
    'Skakmat! GG, mainmu keren.',
    'Skakmat! Beres, rapi banget penutupnya.',
    'Dan... skakmat. Mantap!',
  ],

  // ---------- Langkah lawan yang bagus ----------
  'buku-lawan': [
    'Lawan juga masih main teori.',
    'Jawaban standar dari buku.',
    'Lawan masih ngikutin pembukaan yang umum.',
    'Masih teori juga dari lawan.',
  ],
  'terbaik-lawan': [
    'Lawan nemu langkah terkuatnya.',
    'Harus diakui, lawan mainnya bener.',
    'Lawan pilih yang terbaik juga.',
    'Langkah lawan pas banget. Tetap waspada.',
  ],
  'sangatBaik-lawan': [
    'Lawan main solid.',
    'Langkah lawan sehat, nggak banyak celah.',
    'Lawan masih rapi mainnya.',
  ],
  'baik-lawan': [
    'Lawan main aman, tapi ada yang lebih kuat.',
    'Langkah lawan biasa aja. Masih seimbang.',
    'Lumayan dari lawan, meski kurang maksimal.',
  ],
  'bagus-lawan': [
    'Lawan jeli. Cuma ini langkah yang kuat buat dia.',
    'Lawan nemu satu-satunya jalan yang bagus.',
  ],
  'rumit-lawan': [
    'Hati-hati di sini. Balasan yang bagus cuma satu, coba cari dulu sebelum lanjut.',
    'Lawan bikin posisinya rumit. Cuma ada satu jawaban yang pas, kira-kira apa?',
    'Pelan-pelan di sini. Langkah lawan ini gampang bikin salah, yang bener cuma satu.',
  ],
  'brilian-lawan': [
    'Waduh, lawan berani ngorbanin {buah} di {petak}, dan itu bener.',
    'Lawan main cantik. {Buah} di {petak} dijadiin umpan.',
  ],
  'skakmat-lawan': [
    'Yah, skakmat. Nggak apa-apa, yuk cari di mana partainya mulai belok.',
    'Skakmat dari lawan. Santai, justru partai kayak gini banyak pelajarannya.',
  ],

  // ---------- Tambahan: apa yang dilakukan langkah ini ----------
  'nama-pembukaan': [
    'Ini namanya {nama}.',
    'Sekarang masuk {nama}.',
  ],
  'rokade-aku': [
    'Rajamu udah ngumpet, benteng juga ikut keluar.',
    'Raja aman, sekarang bisa fokus nyerang.',
  ],
  'rokade-lawan': ['Raja lawan udah ngumpet.', 'Lawan ngamanin rajanya.'],
  'promosi-aku': ['Pionmu naik pangkat jadi {jadi}!'],
  'promosi-lawan': ['Pion lawan naik pangkat jadi {jadi}.'],
  'makan-balik': ['Makan balik, impas.', 'Diambil balik, wajar banget.'],
  'makan-gratis-aku': ['Lumayan, dapet {buah} gratis.', '{Buah} nganggur gitu, ya disikat.'],
  'makan-gratis-lawan': ['Lawan dapet {buah} gratis.', '{Buah} keambil gratis.'],
  'kabur-aku': [
    '{Buah} tadi lagi keancam, untung langsung kabur.',
    'Bagus, {buah} yang lagi diserang langsung diselametin.',
  ],
  'kabur-lawan': ['{Buah} tadi lagi keancam, jadi kabur dulu.'],
  'skak-aku': ['Skak! Lawan jadi harus ngurusin rajanya dulu.', 'Skak, bikin lawan nggak bebas.'],
  'skak-lawan': ['Skak dari lawan, rajamu harus diurus dulu.'],
  'kembangkan-aku': [
    '{Buah} keluar dari kandang, siap ikut main.',
    'Satu buah lagi ikut main. Makin cepat keluar semua, makin enak.',
  ],
  'kembangkan-lawan': ['Lawan ngeluarin {buah}.', 'Buah lawan mulai pada keluar.'],
  'pusat-aku': [
    'Pion di tengah bikin buahmu punya banyak ruang.',
    'Rebutan pusat papan, bagus buat ngatur permainan.',
  ],
  'pusat-lawan': ['Lawan ikut rebutan pusat.', 'Lawan juga mau nguasain tengah papan.'],

  // ---------- Langkah buruk: kalimat pembuka ----------
  'tidakAkurat-aku': [
    'Hmm, ini agak melenceng dikit.',
    'Kurang pas nih, posisimu jadi turun sedikit.',
    'Nggak fatal, tapi ada yang lebih enak.',
    'Dikit lagi. Ada pilihan yang lebih kuat di sini.',
  ],
  'kesalahan-aku': [
    'Waduh, ini lumayan ngerugiin.',
    'Nah, di sini posisimu mulai goyang.',
    'Aduh, sayang banget yang ini.',
    'Hmm, ini kesalahan yang layak dipelajari.',
  ],
  'blunder-aku': [
    'Waduh, ini momen yang bikin partainya belok.',
    'Aduh! Tenang, semua orang pernah kayak gini.',
    'Nah, ini dia biang keroknya.',
    'Yah, kelewatan. Yuk lihat kenapa.',
    'Oops. Ini yang paling worth it buat dipelajari.',
  ],
  'tidakAkurat-lawan': [
    'Lawan agak melenceng nih.',
    'Lawan kurang pas, posisimu jadi sedikit lebih enak.',
    'Ada celah kecil dari lawan.',
  ],
  'kesalahan-lawan': [
    'Lawan salah langkah, ini kesempatanmu.',
    'Nah, lawan mulai goyang.',
    'Lawan kepeleset. Waktunya manfaatin.',
  ],
  'blunder-lawan': [
    'Lawan blunder! Ini kesempatan emas.',
    'Wah, lawan kasih hadiah nih.',
    'Lawan kelewatan. Jangan disia-siain.',
  ],
  'tanpa-pola': [
    'Aku nggak nemu pola yang gampang disebut, jadi aku nggak mau ngarang. Coba cari sendiri dulu, yuk.',
    'Yang ini nggak ada nama taktiknya. Coba bandingin sendiri: kalau kamu ulang, mau main apa?',
    'Alasannya nggak bisa aku ringkas jadi satu pola. Pelan-pelan aja, cek skak, makan, dan ancaman.',
  ],
  // Peluang yang tidak dilihat LAWAN. Di sini langkahnya boleh disebut, karena bukan soal buatmu.
  'lawan-kelewatan': [
    'Untung lawan nggak lihat ini: {rincian}',
    'Lawan kelewatan peluang bagus: {rincian}',
  ],

  // ---------- Kenapa langkahnya buruk ----------
  'mat-1': [
    'Habis ini {si} bisa langsung skakmat pakai {langkah}.',
    '{Si} tinggal main {langkah}, dan itu skakmat.',
  ],
  'mat-n': [
    'Habis ini {si} bisa maksa mat dalam {n} langkah, mulai dari {langkah}.',
    '{Si} punya mat dalam {n} langkah. Awalnya {langkah}.',
  ],
  'baris-belakang': [
    '{Raja} kekurung pionnya sendiri di baris belakang. Lain kali majuin satu pion biar ada jalan keluar.',
    'Ini gara-gara {raja} nggak punya jalan keluar dari baris belakang. Satu pion maju aja udah cukup buat jaga-jaga.',
  ],
  'mat-terlewat': [
    'Padahal di sini ada mat dalam {n} langkah, lho.',
    'Ada mat dalam {n} langkah yang kelewat.',
  ],
  'pin-ditinggalkan': [
    '{Buah} di {dari} tadi lagi nutupin {belakang}. Begitu pergi, {belakang} langsung kena {langkah}.',
    'Sebenernya {buah} di {dari} kena pin. Pas dia pindah, {belakang} di belakangnya jadi kebuka dan bisa disikat pakai {langkah}.',
  ],
  'penjaga-terpaku': [
    '{Buah} di {petak} kelihatannya dijaga {penjaga} di {petakPenjaga}, padahal penjaganya kena pin ke raja. Jadi {si} bisa makan gratis pakai {langkah}.',
    'Hati-hati, {penjaga} di {petakPenjaga} lagi kena pin, jadi nggak bisa jagain {buah} di {petak}. {Si} tinggal {langkah}.',
  ],
  'penjaga-terpaku-relatif': [
    '{Buah} di {petak} kayak dijaga {penjaga}, tapi kalau dia makan balik, {belakang} di {petakBelakang} yang jatuh. Urutannya {urutan}.',
    'Penjaganya semu nih. Begitu {penjaga} makan balik di {petak}, {belakang} di {petakBelakang} kebuka: {urutan}.',
  ],
  'buah-bebas': [
    '{Buah} di {petak} nggak ada yang jaga. {Si} bisa makan gratis pakai {langkah}.',
    'Coba lihat {buah} di {petak}, sendirian banget. Tinggal disikat {si} pakai {langkah}.',
    '{Buah} di {petak} nganggur tanpa penjaga, jadi {langkah} langsung untung.',
  ],
  'buah-murah': [
    '{Buah} di {petak} emang dijaga, tapi yang nyerang cuma {penyerang}. Tukarannya nggak sepadan, {si} untung pakai {langkah}.',
    '{Si} bisa nuker {penyerang} sama {buah} di {petak} lewat {langkah}. Tukaran yang enak banget buat {si}.',
  ],
  'buah-kurang': [
    '{Buah} di {petak} dijaga sih, tapi kalah jumlah sama penyerangnya. {Si} bisa mulai dari {langkah}.',
    'Penjaga {buah} di {petak} kurang banyak, jadi {langkah} tetap untung buat {si}.',
  ],
  'garpu-lawan': [
    'Kena garpu! Lewat {langkah}, satu {penyerang} nyerang {sasaran} sekaligus. Nggak mungkin nyelametin semuanya.',
    '{Langkah} itu garpu: {sasaran} keserang bareng sama satu {penyerang}.',
  ],
  'pin-lawan': [
    '{Langkah} bikin {depan} di {petak} kena pin. Kalau dia pergi, {belakang} di belakangnya kebuka, jadi dia tinggal ditembakin.',
    '{Si} punya {langkah} yang ngunci {depan} di {petak}, soalnya di belakangnya ada {belakang}.',
  ],
  'serangan-terbuka': [
    'Ini serangan terbuka. {Langkah} bikin {pembuka} minggir dari {dari}, dan {penyerang} di belakangnya langsung ngincer {sasaran} di {petak}. Ujungnya {jatuh} kena.',
    'Awas yang di belakang! Begitu {si} main {langkah}, {penyerang} yang tadi ketutup langsung nyerang {sasaran} di {petak}, dan {jatuh} jatuh.',
  ],
  'tusuk-sate': [
    'Kena tusuk sate. {Langkah} nyerang {depan} di {petak}, dan pas dia minggir, {belakang} di {petakBelakang} yang kena.',
    '{Depan} dan {belakang} lagi segaris, jadi {langkah} nusuk dua-duanya. Yang depan kabur, yang belakang kemakan.',
  ],
  'buah-terjebak': [
    '{Buah} di {petak} kejebak. Habis {langkah}, nggak ada petak aman buat kabur.',
    'Kasihan, {buah} di {petak} nggak bisa ke mana-mana setelah {langkah}.',
  ],
  'penjaga-disingkirkan': [
    '{Buah} di {petak} cuma dijaga {penjaga} di {petakPenjaga}. {Si} ngabisin penjaganya dulu pakai {langkah}, baru {lanjut}.',
    'Penjaga {buah} di {petak} cuma satu. Begitu disingkirin lewat {langkah}, tinggal {lanjut}.',
  ],
  'makan-sambil-mengancam': [
    '{Langkah} itu dobel untung: makan {buah} di {petak}, sekalian ngancem {berikut} di {petakBerikut}.',
    '{Si} makan {buah} di {petak} pakai {langkah}, dan dari situ langsung ngincer {berikut} di {petakBerikut}.',
  ],
  'promosi': [
    '{Buah} di {petak} udah nggak kekejar, bakal promosi lewat {langkah}.',
    'Gawat buat yang bertahan: {buah} di {petak} lolos sampai promosi ({langkah}).',
  ],
  'skak-lalu-makan': [
    '{Si} skak dulu pakai {langkah}. Karena skak wajib diurus, {buah} di {petak} nggak sempat diselametin ({lanjut}).',
    'Triknya skak dulu: {langkah}, baru {lanjut} makan {buah} di {petak}.',
  ],

  'raja-dikejar': [
    '{Raja} di {petak} bakal dikejar-kejar: {urutan}. Selama itu kamu cuma bisa ngurusin raja.',
    '{Si} punya skak beruntun ({urutan}), jadi {raja} di {petak} nggak sempat napas.',
  ],
  'raja-dikejar-lawan': [
    '{Raja} di {petak} sekarang bisa kamu kejar: {urutan}.',
    'Skak beruntun siap nih ({urutan}), {raja} di {petak} nggak bakal tenang.',
  ],
  'pion-bebas-lari': [
    '{Buah} di {petak} nggak ada pion yang ngehadang, jadi bisa lari terus: {urutan}. Makin deket promosi, makin repot.',
    'Awas {buah} di {petak}. Jalannya kosong dari pion, dan habis ini dia tinggal maju ({urutan}).',
  ],
  'rugi-bertahap': [
    'Ruginya nggak langsung kelihatan. Coba ikutin: {urutan}. Ujungnya {pelaku} kehilangan {hilang}.',
    'Ini butuh ngitung beberapa langkah ke depan: {urutan}, dan {hilang} melayang.',
  ],
  'rugi-bertahap-tukar': [
    'Ruginya nggak langsung kelihatan. Coba ikutin: {urutan}. Ujungnya {pelaku} kehilangan {hilang}, gantinya cuma {ganti}.',
    'Ini butuh ngitung beberapa langkah ke depan: {urutan}. Hasilnya {hilang} ditukar {ganti}, dan itu nggak sepadan.',
  ],
  'buah-diusir': [
    '{Langkah} langsung ngusir {buah} di {petak}. {Buah} harus pindah lagi, sementara {si} makin enak posisinya.',
    'Habis ini {si} main {langkah} sambil nyerang {buah} di {petak}. {Pelaku} jadi buang satu langkah buat nyelametin.',
  ],

  // ---------- Kenapa buahnya jadi bisa dimakan ----------
  'sebab-penjaga-pergi': [
    'Padahal tadi masih dijaga {penjaga} yang barusan pindah dari {dari}.',
    'Tadinya ada {penjaga} di {dari} yang jagain, tapi keburu pergi.',
  ],
  'sebab-terhalang': [
    'Tadinya dijaga {penjaga} di {petakPenjaga}, tapi sekarang kehalang {penghalang}.',
    '{Penghalang} malah nutupin {penjaga} di {petakPenjaga} yang tadinya jaga.',
  ],
  'sebab-garis-terbuka': ['Garis serangannya kebuka gara-gara {penghalang} pergi dari {dari}.'],
  'sebab-sudah-terancam': [
    'Ancamannya udah ada dari sebelum langkah ini, tapi kelewat.',
    'Sebelum langkah ini pun udah keancam, cuma belum diurus.',
  ],

  // ---------- Peluang yang terlewat (JANGAN sebut langkahnya) ----------
  'garpu-terlewat': [
    'Padahal ada garpu di sini. Petunjuk: pakai {penyerang}.',
    'Ada garpu yang kelewat di sini, pelakunya {penyerang}.',
  ],
  'pin-terlewat': [
    'Coba perhatiin {depan}, di belakangnya ada {belakang}. Bisa dikunci, tuh.',
    'Ada pin yang kelewat: {depan} segaris sama {belakang}.',
  ],
  'makan-gratis-terlewat': [
    'Padahal ada {buah} yang nggak dijaga sama sekali.',
    'Ada {buah} gratisan yang kelewat, lho.',
  ],
  'makan-untung-terlewat': [
    'Padahal ada {buah} yang bisa dimakan dan tetap untung, meski dijaga.',
    'Coba cek lagi {buah}. Dijaga sih, tapi tukarannya tetap untung.',
  ],
  'serangan-terbuka-terlewat': [
    'Ada serangan terbuka yang kelewat. Coba cari buah yang kalau minggir, {penyerang} di belakangnya jadi galak.',
    'Petunjuk: {penyerang} lagi ketutup buah sendiri. Kalau dibuka, {sasaran} langsung keserang.',
  ],
  'tusuk-sate-terlewat': [
    '{Depan} dan {belakang} lagi segaris, tuh. Bisa ditusuk dua-duanya.',
    'Ada tusuk sate yang kelewat: {depan} di depan, {belakang} di belakangnya.',
  ],
  'buah-terjebak-terlewat': [
    '{Buah} sebenernya hampir nggak punya jalan keluar. Bisa dikurung.',
    'Ada kesempatan ngurung {buah}, lho.',
  ],
  'penjaga-disingkirkan-terlewat': [
    '{Buah} penjaganya cuma satu. Kalau penjaganya hilang, gimana?',
    'Petunjuk: singkirin dulu penjaganya {buah}.',
  ],
  'makan-sambil-mengancam-terlewat': [
    'Ada {buah} yang bisa dimakan sambil ngancem buah lain.',
    'Bisa dobel untung di sini: makan {buah}, sekalian ngancem yang lain.',
  ],
  'promosi-terlewat': ['Ada pion yang bisa jalan terus sampai promosi, lho.', 'Pionnya udah deket finis, tinggal dijalanin.'],
  'skak-lalu-makan-terlewat': [
    'Ada skak yang buka jalan buat makan {buah}.',
    'Petunjuk: skak dulu, baru {buah} bisa diambil.',
  ],

  'raja-dikejar-terlewat': [
    '{Raja} sebenernya bisa dikejar pakai skak beruntun, lho.',
    'Coba lirik {raja}. Ada skak yang bisa disambung skak lagi.',
  ],
  'untung-bertahap-terlewat': [
    'Ada urutan langkah yang ujungnya dapet {hasil}. Petunjuk: awalnya {awal}.',
    'Kalau dihitung beberapa langkah, di sini bisa dapet {hasil}. Mulainya dari {awal}.',
  ],
  'pion-bebas-lari-terlewat': [
    'Ada {buah} yang jalannya kosong dari pion. Waktunya digas.',
    'Petunjuk: {buah} yang bebas itu aset. Jangan dibiarin diem.',
  ],
  'rokade-terlewat': [
    '{Raja} masih di tengah, tuh. Amanin dulu sebelum mikirin yang lain.',
    'Sebelum nyerang atau makan, {raja} mending diumpetin dulu.',
  ],

  // ---------- Waktu ----------
  'waktu-terburu': [
    'Kamu cuma mikir {lama}, padahal waktumu masih {jam}. Santai dulu, yuk.',
    '{Lama} doang mikirnya, padahal masih ada {jam}. Pelan-pelan aja.',
  ],
  'waktu-kepepet': [
    'Waktumu tinggal {jam} sih, jadi wajar kalau panik.',
    'Kepepet waktu juga, tinggal {jam}. Ini lebih ke manajemen waktu.',
  ],
  'waktu-lama': [
    'Kamu udah mikir {lama} di sini. Berarti posisinya emang bikin pusing.',
    'Sampai mikir {lama}, ya. Posisi kayak gini emang nggak gampang.',
  ],

  // ---------- Rapor ----------
  'rapor-lemah': [
    'Yang paling sering bikin kamu rugi: {nama}. Udah kejadian {jumlah} kali di {partai} partai.',
    'Kalau mau cepat naik, beresin ini dulu: {nama}. Muncul {jumlah} kali di {partai} partai.',
  ],
  'rapor-rata': [
    'Belum ada satu kesalahan yang paling nonjol. Kesalahanmu masih nyebar.',
  ],
  'rapor-awal': [
    'Baru {partai} partai nih, jadi anggap ini gambaran awal dulu ya.',
    'Datanya baru {partai} partai. Makin banyak yang dianalisa, makin bisa dipercaya.',
  ],
  'rapor-fase-kuat': [
    'Kabar baiknya, {fase} kamu lebih rapi dari lawan-lawanmu.',
    'Yang patut dibanggain: di {fase} kamu mainnya lebih bersih dari lawan.',
  ],
  'rapor-naik': ['Akurasimu juga lagi naik. Mantap, terusin!', 'Dan akurasimu makin ke sini makin naik, keren.'],
  'rapor-kurang': [
    'Aku butuh lihat minimal {perlu} partai dulu biar nggak asal nyimpulin. Sekarang baru ada {ada}.',
  ],

  // ---------- Latihan dan mode coba ----------
  'coba-mulai': [
    'Giliranmu. Kira-kira apa yang lebih kuat di sini?',
    'Yuk cari yang lebih bagus. Cek dulu skak, makan, dan ancaman.',
    'Coba lagi dari sini. Nggak usah buru-buru.',
  ],
  'coba-menilai': ['Bentar, aku cek dulu {langkah}...', '{Langkah} ya? Aku hitung dulu...'],
  'coba-tepat': ['Nah, itu dia! {Langkah} emang paling pas.', 'Cakep! {Langkah} kuat banget di sini.', 'Bener! {Langkah} jawabannya.'],
  'coba-setara': ['Mantap! {Langkah} sama kuatnya sama pilihan engine.', 'Bener juga! {Langkah} nggak kalah kuat.'],
  'coba-lumayan': ['Boleh juga, {langkah} udah aman. Tapi masih ada yang lebih kuat.', '{Langkah} lumayan. Dikit lagi ketemu yang terbaik.'],
  'coba-kurang': ['Belum, {langkah} masih kurang pas.', 'Hmm, {langkah} belum ngena. Coba lagi, yuk.', 'Belum ketemu. {Langkah} masih ada masalahnya.'],
  'coba-mendingan': ['{Langkah} udah mendingan dari yang di partai, tapi masih ada yang lebih kuat.', 'Udah lebih baik daripada di partai. Lanjut cari lagi!'],
  'jelajah-awal': ['Bebas, gerakin aja buahnya. Aku yang nilai.', 'Mau coba apa? Gerakin aja, dua-duanya boleh.'],
} as const satisfies Record<string, readonly string[]>

export type Kejadian = keyof typeof KALIMAT
