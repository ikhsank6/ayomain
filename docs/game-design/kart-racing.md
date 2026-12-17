# Balap Kart!

Untuk usia 3–5 tahun. Permainan balap gokart 3D penuh ala *CTR* di sirkuit tropis dengan 3 putaran, 3 lawan AI, panah turbo, drift boost, kotak kejutan `?`, dan bintang koleksi. Versi 1.0.0 memakai Three.js, `@platform/game-sdk`, dan `@platform/game-kit/narrator`.

| Layar | Tata letak dan interaksi |
| --- | --- |
| Pembuka | Kamera 3D mengorbit garis start dengan tombol **Mulai Balapan**. |
| Balapan | Kamera orang ketiga di belakang kart, HUD peringkat (`1/4`), putaran (`1/3`), jumlah bintang, slot item, dan mini-sirkuit 2D. |
| Kontrol | Panah/WASD atau tombol sentuh `◀ ▶` untuk belok, `Spasi` / `⚡ Drift` untuk melompat & mengisi turbo drift, `Enter` / `🎁` untuk memakai item (**Roket Turbo**, **Perisai Bintang**, **Kulit Pisang**). |
| Selesai | Setelah 3 putaran selesai, skor (`300–600`) dan akurasi berdasarkan posisi finis dilaporkan ke portal. |

Pengujian mencakup geometri sirkuit tertutup, proyeksi lintasan, deteksi garis finis, konstruksi model 3D kart/item, serta tes browser di Playwright.
