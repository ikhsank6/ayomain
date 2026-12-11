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
