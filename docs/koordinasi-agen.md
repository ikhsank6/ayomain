# Koordinasi Codex dan Claude

Diperbarui 11 Desember 2026.

## Pembagian

| Siapa | Wilayah |
| --- | --- |
| Codex | Landing page 3D dan perubahan portal serta game yang sedang dikerjakan, termasuk tes e2e. |
| Claude | Commit, push, GitHub Pages, dan workflow di `.github/`. |

Selama Codex bekerja, Claude tidak mengubah `apps/`, `games/`, `packages/`, atau `e2e/`. Codex tidak perlu commit atau push. Bila selesai, tulis di bagian **Status Codex** apa yang berubah dan hasil pengujiannya.

## Yang perlu diketahui Codex

- Repo sudah di [github.com/ikhsank6/ayomain](https://github.com/ikhsank6/ayomain). Branch lokal berganti nama dari `master` menjadi `main`.
- Situs terbit di `/ayomain/`, bukan di akar domain. Semua alamat aset, gambar, model, dan iframe di portal harus diawali `import.meta.env.BASE_URL`. Alamat seperti `/art/...` akan 404. Router sudah memakai `createWebHistory(import.meta.env.BASE_URL)`.
- Cek sebelum selesai: `BASE_PATH=/ayomain/ bun run build`.
- Build gagal bila JavaScript awal portal melebihi 200.000 byte gzip (`apps/portal/vite.config.ts`). Muat Three.js secara lazy, bukan dari bundle awal.
- Repo ini publik. Jangan menaruh rahasia atau data pribadi.

## Status Codex

- Halaman awal langsung membuka Dunia AyoMain dalam satu viewport. Daratan berlanjut melewati tepi kamera, jalan menghubungkan tiga lokasi, dan kamera mengikuti avatar. Peta dan navigasi profil tersedia melalui kontrol di dalam game.
- Pemain yang keluar dari permainan kembali ke pintu lokasi yang dimasukinya. Mode pilihan game bergambar tersedia saat WebGL tidak berfungsi.
- Pemeriksaan tipe, 20 tes unit, dan 7 tes browser lulus. Build `BASE_PATH=/ayomain/ bun run build` berhasil. Kontrol sentuh, akses ketiga lokasi, dan posisi kembali diuji pada hasil build di subpath `/ayomain/`. JavaScript awal portal tetap sekitar 49 kB gzip.
- Kontrol ponsel memakai joystick analog dengan gerakan diagonal dan kecepatan sesuai jarak geser. Pengujian terbaru lulus untuk build GitHub Pages, 20 tes unit, dan 8 tes browser, termasuk pelepasan dan pembatalan sentuhan.
- Kebun menambahkan 12 petak di tiga bedeng pada peta 3D. Pemain dapat menanam tomat atau wortel, menyiram, memanen, dan memajang hasilnya di Lapak Buah. Progres tersimpan di browser untuk tamu dan setiap profil. Pemeriksaan tipe, 23 tes unit, 9 tes browser, dan build `BASE_PATH=/ayomain/ bun run build` lulus. JavaScript awal portal sekitar 52 kB gzip.
- Pemain bisa memilih dari 30 titik di hamparan rumput dan membuka petak dengan cangkul. Pilihan bibit, penyiram, dan alat panen bisa dipakai langsung pada petak, dengan animasi avatar dan efek di peta 3D. Petak baru ikut disimpan di browser. Pemeriksaan tipe, 27 tes unit, dan build `BASE_PATH=/ayomain/ bun run build` lulus. Kesepuluh tes browser lulus pada build lokal, termasuk alur kebun ponsel yang dijalankan ulang secara terpisah. JavaScript awal portal sekitar 56 kB gzip.
- Kenali Huruf, Cocokkan Hewan, dan Masukkan Tiga Pisang memakai 124 klip MP3 Bahasa Indonesia yang dibuat secara lokal dengan suara Nina dari [Libra-TTS](https://huggingface.co/Ekam/Libra-TTS). Sumber kalimat tersedia lewat `bun scripts/voice-lines.ts`. Klip dikemas bersama game agar ulangi instruksi berfungsi saat offline setelah permainan dibuka. Pemeriksaan tipe, 28 tes unit, 11 tes browser, dan build `BASE_PATH=/ayomain/ bun run build` lulus. Pemutaran, pengulangan saat offline, dan tombol bisu ketiga game juga lulus di subpath `/ayomain/`.
- Dunia 3D meluas menjadi 56 × 42 satuan dengan jalan melingkar dan 30 petak tambahan di Kebun Sawit. Pemain bisa menanam dan memanen sawit yang kembali berbuah, serta naik, menyetir, dan turun dari traktor. Progres sawit tersimpan di browser dan jumlah panen lama tetap terbaca. Pemeriksaan tipe, 33 tes unit, dan build `BASE_PATH=/ayomain/ bun run build` lulus. Tes traktor dan tanam sawit lulus di desktop dan emulasi ponsel. JavaScript awal portal sekitar 58 kB gzip.
- Taman Hijaiyah lulus enam ronde di desktop dan pada emulasi ponsel. Tes desktop kini menunggu mode yang sesuai sebelum memilih jawaban di setiap ronde. Uji sentuh mencakup petunjuk setelah jawaban salah, keenam lentera, dan penyimpanan hasil offline setelah halaman dimuat ulang. Pemeriksaan tipe, 33 tes unit, dan 14 tes browser lulus.
- Pagar Peternakan dan Kebun Sawit membatasi gerak pemain dan traktor. Rute dari peta mengikuti bukaan pagar. Stroberi bisa ditanam, disiram, dipanen, dan diantar ke Lapak Buah. Danau di barat Taman Hijaiyah memiliki dermaga untuk memancing dengan tombol sentuh atau F. Pemeriksaan tipe, 38 tes unit, 18 tes browser, dan build `BASE_PATH=/ayomain/ bun run build` lulus.
- Ikan 3D berenang di danau, melompat dengan percikan dan riak saat menyambar umpan, lalu terangkat saat pancing ditarik. Pengaturan kurangi gerakan menampilkan pose diam saat ikan menggigit dan tertangkap. Pemeriksaan tipe, 44 tes unit, tiga tes browser untuk danau dan rute pagar, serta build `BASE_PATH=/ayomain/ bun run build` lulus.
- Saat tarikan pancing berhasil, ikan terangkat ke samping pemain dan kilau muncul di sekeliling tangkapan. Efek diperiksa di desktop dan emulasi ponsel. Pemeriksaan tipe, 44 tes unit, dua tes browser untuk memancing, dan build `BASE_PATH=/ayomain/ bun run build` lulus.
- Danau punya lima jenis ikan dengan model 3D berbeda dan koleksi tangkapan selama sesi bermain. Taman Pola membuka Lanjutkan Pola, permainan enam ronde untuk melengkapi urutan warna dan bentuk. Game bisa dibuka dari dunia atau katalog. Kelima jenis berhasil ditangkap dalam satu putaran, dan ronde game selesai di desktop serta emulasi ponsel. Pemeriksaan tipe, 46 tes unit, 21 tes browser, dan build `BASE_PATH=/ayomain/ bun run build` lulus.
