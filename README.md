# AyoMain!

Portal permainan edukasi gratis berbahasa Indonesia untuk anak usia 3–5 tahun. Anak dapat langsung bermain sebagai tamu atau memilih profil pemain untuk menyimpan progres di browser.

**Mainkan:** [ikhsank6.github.io/ayomain](https://ikhsank6.github.io/ayomain/)

## Jalankan di komputer

Gunakan Bun 1.3.14 atau versi yang lebih baru.

```sh
bun install
bun run dev
```

Buka [AyoMain lokal](http://localhost:5173). Perintah `bun run dev` membangun ketiga game dan menjalankan portal. Untuk menguji Kenali Huruf secara langsung, jalankan `bun run --bun --filter @games/alphabet-learning dev` dari root proyek.

Pilih **Profil Pemain** untuk menambah profil. Pilih profil itu sebelum mulai bermain. Progres dan profil disimpan di `localStorage` pada browser dan alamat situs yang digunakan. Menghapus profil atau data situs akan menghapus progres terkait.

## Game

- **Masukkan Tiga Pisang**. Isi keranjang sesuai jumlah pesanan di lapak buah 3D.
- **Cocokkan Hewan**. Cari hewan dari petunjuk visual dan suara, lalu sapa hewan yang ditemukan.
- **Kenali Huruf**. Ketuk atau seret peti berhuruf ke kereta. Setiap huruf yang cocok menambahkan barang berawalan huruf itu ke gerbong.

## Pengujian

```sh
bun run typecheck
bun run test
bun run --bun --cwd e2e playwright install chromium
bun run e2e
```

Untuk menjalankan build produksi, gunakan `bun run build` lalu `bun run start`. Lihat [panduan deployment](docs/deployment.md).
