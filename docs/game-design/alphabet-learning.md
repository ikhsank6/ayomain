# Kenali Huruf

Untuk usia 3–5 tahun. Anak berlatih mengenali huruf kapital dan menghubungkannya dengan kosakata sehari-hari dalam permainan kereta 3D. Versi 1.2.0 memakai Three.js dan `@platform/game-kit/shell` dengan enam ronde. Ronde satu sampai tiga memakai A–J (2 pilihan) dan ronde berikutnya memakai A–T (3 pilihan).

| Layar | Tata letak dan interaksi |
| --- | --- |
| Pembuka | Pemandangan halaman stasiun 3D, judul besar, dan tombol Mulai. |
| Ronde | Papan instruksi, progres 6 ronde, kereta 3D dengan gerbong peti huruf target, serta 2–3 balok huruf 3D yang bisa diketuk. |
| Kejutan | Balok huruf terbang ke peti gerbong, tutup peti terbuka, benda contoh kata muncul di atas gerbong, dan narator membacakan huruf beserta katanya. |
| Finale | Seluruh lokomotif dan 6 gerbong bermuatan tampil bersama; anak dapat mengetuk lokomotif atau setiap muatan sebelum menekan Selesai. |

Anak mengetuk balok 3D dengan huruf yang sama seperti tanda di peti gerbong. Skor maksimum 600 dan akurasi dihitung dari ronde yang dijawab benar pada percobaan pertama. Pengujian mencakup keunikan opsi, ketersediaan 20 kosakata, batasan A–J pada 3 ronde awal, ukuran model 3D, serta alur penuh offline di browser.

Narasi Bahasa Indonesia dikemas sebagai klip MP3, sehingga instruksi dan contoh kata dapat diputar ulang saat koneksi putus setelah permainan dibuka. Pelafalan nama huruf mengacu pada [EYD Edisi V](https://ejaan.kemendikdasmen.go.id/eyd/penggunaan-huruf/huruf-abjad/).
