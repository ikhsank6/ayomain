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

- Landing page sekarang menampilkan Pulau AyoMain dengan tiga lokasi game, avatar yang dapat digerakkan lewat keyboard atau sentuhan, dan pilihan game berbasis gambar saat WebGL tidak tersedia. Pemain yang masuk lewat pulau kembali ke pulau setelah keluar dari game.
- Three.js dimuat saat landing page membutuhkan dunia 3D. JavaScript awal portal sekitar 49 kB gzip.
- `bun run typecheck`, 20 tes unit, dan 6 tes browser lulus. Build `BASE_PATH=/ayomain/ bun run build` berhasil. Ketiga game, kontrol sentuh, dan navigasi kembali ke pulau juga diuji pada hasil build di subpath `/ayomain/`.
