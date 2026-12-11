# Menerbitkan AyoMain

Siapkan Bun 1.3.14 atau versi yang lebih baru. Dari root proyek, jalankan perintah berikut.

```sh
bun install --frozen-lockfile
bun run build
bun run start
```

Server Bun melayani `apps/portal/dist` di `127.0.0.1:5173`. Atur `HOST` dan `PORT` jika perlu. Portal dan game menggunakan alamat situs yang sama. Untuk hosting statis, terbitkan isi direktori tersebut dan arahkan navigasi portal seperti `/main/alphabet-learning` ke `index.html`. Sajikan aset dan isi direktori `bundles/` secara langsung.

Edit katalog di `apps/portal/src/lib/games.ts` dan metadata game di `games/<id>/public/manifest.json`. Jalankan kembali `bun run build` untuk menerbitkan perubahan. Simpan artefak build versi sebelumnya jika perlu memulihkan rilis.

Profil dan progres berada di `localStorage` untuk setiap alamat situs. Gunakan domain yang konsisten agar pemain tetap bisa membuka data mereka di browser yang sama.

## GitHub Pages

Setiap push ke `main` menjalankan `.github/workflows/pages.yml`, yang menguji, membangun, dan menerbitkan portal beserta ketiga game ke [ikhsank6.github.io/ayomain](https://ikhsank6.github.io/ayomain/). Aktifkan sekali di **Settings → Pages → Build and deployment → Source: GitHub Actions**.

Alur tersebut menyetel `BASE_PATH=/<nama-repo>/` dan menyalin `index.html` menjadi `404.html` agar alamat seperti `/main/alphabet-learning` tetap terbuka saat dimuat langsung.
