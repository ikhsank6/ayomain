# Desain: Cocokkan Hewan dan Kenali Huruf versi 3D

Tanggal: 10 Desember 2026. Status: disetujui 10 Desember 2026.

## Tujuan

Membuat "Cocokkan Hewan" dan "Kenali Huruf" menjadi game yang seru, bukan sekadar kuis pilih-jawaban, dengan tampilan 3D yang satu keluarga dengan "Masukkan Tiga Pisang". Pemainnya anak usia 3–5 tahun.

## Target

- Setiap game punya cerita singkat, kejutan, dan hasil yang terlihat bertambah dari ronde ke ronde.
- Kedua game memakai Three.js dengan gaya lapak pisang.
- Hewan bisa dikenali dari bentuknya, termasuk saat tampil sebagai bayangan.
- Tampilan pas di ponsel tegak maupun mendatar.

## Bukan target

- Mengubah jumlah ronde, skor, akurasi, kenaikan kesulitan, ambang petunjuk, dan daftar kosakata.
- Mengubah game pisang.
- Mendesain ulang portal, selain teks dialog dan gambar sampul.
- Batas waktu, nyawa, atau hukuman saat salah.

## Dianggap gagal bila

- Anak bosan setelah dua atau tiga ronde.
- Hewan terlihat aneh atau tertukar satu sama lain.

Keduanya tidak bisa dibuktikan oleh tes otomatis.

## Dasar riset

Disusun dari ringkasan hasil pencarian. Naskah lengkapnya belum dibaca.

| Temuan | Dipakai sebagai |
| --- | --- |
| Belajar lebih baik bila anak berpikir aktif, tidak terdistraksi, dan konteksnya bermakna ([Hirsh-Pasek dkk.](https://www.psychologicalscience.org/publications/educational-apps.html)) | Ada cerita. Animasi hanya muncul sebagai akibat dari tindakan anak, tanpa hiasan yang mengganggu. |
| Anak prasekolah paling penasaran saat tahu sebagian, belum semuanya ([Rutgers](https://www.rutgers.edu/news/just-enough-information-will-motivate-young-children-learn-drive-curiosity)) | Hewan mengintip sebagian. Gambar kata disembunyikan di peti tertutup. |
| Respons harus langsung, sentuhan paling mudah, tepi bawah rawan tersentuh tak sengaja ([panduan Sesame Workshop](https://joanganzcooneycenter.org/?p=19607)) | Bereaksi saat jari menyentuh, cukup ketuk, tombol main tidak di tepi bawah. |
| Anak kecil butuh sasaran sentuh besar ([Nielsen Norman Group](https://www.nngroup.com/articles/children-ux-physical-development/)) | Benda yang bisa diketuk dibuat besar, sekitar 2 cm. |
| Pengajaran nama dan bunyi huruf sama-sama berdampak ([meta-analisis](https://pmc.ncbi.nlm.nih.gov/articles/PMC2910925)) | Huruf selalu disebut bersama kata contohnya: "B, Bola". |

## Pendekatan yang dipertimbangkan

| Pendekatan | Untung | Rugi |
| --- | --- | --- |
| A. 2D bergambar | Cepat, memakai kode yang ada | Beda rasa dengan pisang |
| **B. 3D (dipilih)** | Satu keluarga dengan pisang | Jauh lebih banyak pekerjaan |

Pilihan di dalam B, tentang asal model hewan:

- **Dibuat lewat kode (usulan).** Sama seperti buah di pisang: gaya mainan kayu gemuk, tanpa file tambahan dan tanpa urusan lisensi. Risikonya hewan kurang mirip.
- **Model jadi berlisensi bebas (CC0).** Lebih mirip, tetapi perlu mengunduh aset dari luar, gayanya bisa tidak serasi, dan format filenya harus dicek terhadap aturan unggah bundle.

## Cocokkan Hewan: petak umpet di peternakan

Hewan-hewan bersembunyi, anak mencarinya sampai kandang ramai.

```
┌─────────────────────────────────────┐
│      [ Siapa yang sembunyi?  🔊 ]   │
│                                     │
│          ┌tumpukan jerami┐  /\ /\   │  telinga mengintip
│                                     │
│     hewan 3D    hewan 3D            │  2–4 tebakan
│   kandang: 🐄 🦆 ○ ○ ○ ○            │  hasil terkumpul
└─────────────────────────────────────┘
```

- Tiga jenis petunjuk bergantian: **mengintip** (telinga atau ekor), **bayangan** di balik kain, dan **teka-teki** yang dibacakan ("Telingaku panjang dan aku suka melompat"). Teka-teki tetap disertai petunjuk gambar, untuk perangkat tanpa suara Indonesia.
- Benar: hewan meloncat keluar, bergerak dengan gayanya sendiri (kelinci melompat, bebek bergoyang), narator menirukan suaranya, lalu ia berjalan ke kandang.
- Keliru: hewan yang dipilih menggeleng, persembunyiannya bergeser sehingga terlihat sedikit lebih banyak.
- Akhir: enam hewan di kandang berpawai. Mengetuk hewan membuatnya beraksi lagi.
- Ciri pembeda: kucing (telinga lancip, ekor tegak), anjing (telinga jatuh), sapi (belang, tanduk), ayam (jengger), bebek (paruh pipih), kuda (leher panjang, surai), kambing (tanduk, janggut), kelinci (telinga panjang).

## Kenali Huruf: kereta huruf

Anak memuat kereta. Tiap huruf yang benar membuka satu peti kejutan.

```
┌─────────────────────────────────────┐
│        [ Pilih huruf B       🔊 ]   │
│                                     │
│   🚂─[⚽]─[🍎]─[ ? B ]              │  kereta memanjang
│                                     │
│     [balok D]  [balok B]  [balok F] │
└─────────────────────────────────────┘
```

- Gerbong baru datang membawa peti tertutup bertanda satu huruf.
- Benar: balok terbang ke gerbong, peti terbuka, bendanya muncul, narator berkata "B, Bola!", lalu gerbong tersambung ke kereta.
- Keliru: balok memantul kembali. Petunjuk visual mengikuti ambang sekarang.
- Akhir: kereta enam gerbong berangkat melintasi layar. Anak bisa mengetuk peluit dan tiap muatan.
- Benda muatan tetap emoji di kartu kayu. Membuat 20 benda 3D tidak sebanding dengan manfaatnya.

## Berlaku untuk keduanya

- Layar pembuka: pemandangan penuh, judul besar, tombol **Mulai**.
- Ronde berikutnya datang sendiri setelah perayaan singkat. Tidak ada tombol **Lanjut** atau **Lihat hasil** lagi.
- Layar jeda, memuat, gagal, dan selesai mengikuti lapak pisang.
- Tombol HTML transparan mengikuti posisi benda 3D, untuk sentuh dan keyboard. Sasaran sentuh minimal 56 px.
- Preferensi gerak minimum mematikan lompatan dan goyangan.
- Tanpa WebGL 2, tampil pesan dan tombol coba lagi.

## Susunan kode

- `packages/game-kit` mendapat kerangka bersama untuk game 3D: panggung (kamera, cahaya, bayangan, tombol yang mengikuti benda), layar pembuka, papan, jeda, selesai, dan siklus SDK. Aset bersama (font, gaya kayu) ada di sana.
- Tiap game hanya memuat model, susunan adegan, aturan, dan ilustrasinya.
- Runtime Phaser lama dihapus setelah kedua game pindah, termasuk dependensi `phaser`.
- Game pisang tidak dipindahkan ke kerangka baru. Sedikit pengulangan diterima agar game yang sudah jadi tidak tersentuh.

## Batasan

- Tes e2e tetap memakai **Mulai**, **Pilih huruf X**, dan tombol huruf. Bagian yang menekan **Lanjut** diubah.
- Suara hewan dan teka-teki memakai suara narator browser. Hasilnya bisa terdengar datar. Rekaman suara asli berarti mengunduh aset dari luar, di luar rencana ini.
- Manifest: `engine` menjadi `three`, `capabilities` ditambah `fullscreen`, versi naik ke 1.1.0.
- Dialog layar penuh di portal sekarang berbunyi "Tutup lapak?" dan "Pesanan yang sedang dikerjakan…". Teks itu dibuat per game: pisang tetap, dua game lain memakai "Keluar dari permainan?" dan "Ronde yang sedang dimainkan akan berakhir.", dengan gaya kayu yang sama.
- Bundle tetap mandiri, tanpa memuat apa pun dari luar.
- Gambar latar dan sampul portal dibuat dengan pembuat gambar Figma. Bila tidak tersedia, pekerjaan berhenti untuk membahas penggantinya.
- Dokumen di `docs/game-design/` diperbarui untuk kedua game.

## Urutan kerja

1. Delapan model hewan, ditampilkan berdampingan (warna dan bayangan). **Berhenti untuk Anda nilai.** Bila kurang mirip, kita bahas model CC0.
2. Kerangka bersama dan Cocokkan Hewan sampai bisa dimainkan. **Berhenti lagi:** coba mainkan bersama seorang anak bila bisa.
3. Kenali Huruf.
4. Dialog portal, sampul, dokumen, versi, dan penerbitan lokal.

## Pembuktian

`pnpm typecheck`, `pnpm test`, `pnpm build`, tes e2e, serta pemeriksaan tangkapan layar tegak dan mendatar untuk kedua game.

## Diserahkan ke pelaksana

Warna, ukuran, sudut kamera, lama animasi, kalimat teka-teki, dan pembagian file.
