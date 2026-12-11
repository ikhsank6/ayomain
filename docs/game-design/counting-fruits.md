# Masukkan Tiga Pisang

Anak usia 3–5 tahun melayani lima pesanan di lapak buah 3D. Pesanan meminta satu sampai lima buah. Pesanan ketiga selalu meminta tiga pisang.

- Angka di tanda pesanan menunjukkan target dengan nama buah. Lingkaran di dasar keranjang memberi satu tempat untuk tiap buah yang diminta.
- Ketuk buah di peti untuk memasukkannya. Ketuk buah di keranjang untuk mengembalikannya. Ketika jumlah pas dan dibiarkan sebentar, keranjang terangkat, pesanan selesai, lalu pesanan berikutnya datang.
- Saat keranjang berlebih, buah ekstra diberi batas putus-putus. Jika anak berhenti di tengah pesanan, lingkaran berikutnya dan satu buah di peti memberi petunjuk. Ikon suara mengulangi pesanan dari klip narasi Bahasa Indonesia yang dikemas bersama game.
- Pesanan selesai memberi 100 poin. Satu petunjuk ketika sesi aktif mengurangi 10 poin, dengan batas bawah 50 poin per pesanan selesai. Akurasi mencatat pesanan yang diselesaikan tanpa pernah mengisi keranjang melebihi target.

Versi 1.3.0 membuka permainan dengan pemandangan kebun dan satu tombol **Mulai Bermain**. Pemandangan berlanjut ke area bermain. Papan pesanan berada di atas meja dan progres di tepi bawah, sehingga perhatian tetap pada buah dan keranjang. Kontrol portal mengambang di tepi layar.

Permainan memakai Three.js dan WebGL 2. Bentuk buah, peti, dan keranjang dimodelkan dalam kode. Kamera menampilkan kedua wadah dari atas dan menyusun ulang lapak bila ruang bermain memanjang. Tombol transparan mengikuti posisi buah 3D untuk input sentuh dan keyboard. Preferensi gerak minimum mematikan perpindahan melengkung serta angkat keranjang.

SDK mencatat mulai sesi, mulai dan selesai pesanan, petunjuk, ulangi narasi, jeda dan lanjut, serta hasil. Portal tetap memiliki kontrol bisu, mulai ulang, dan keluar.

Dialog keluar dan mulai ulang memakai papan kayu dan tipografi lapak. Pesanan berhenti selama dialog terbuka. Menutup dialog mengembalikan kondisi jeda sebelumnya.

## Ilustrasi kebun

Pemandangan disimpan di `games/counting-fruits/src/assets/orchard-market.webp` dan dibuat dengan alat bawaan ImageGen. Prompt aslinya tercatat di bawah.

> Create an original full-bleed illustrated background for a children's fruit-market video game. Use case: stylized-concept, environment art. A small Indonesian orchard market in a sunny foothill clearing, a handbuilt timber fruit stand with a natural ochre and fern-green awning at the right third, neat wood crates of bananas and oranges at its base, broad banana leaves and layered green orchard trees to the right, low terraced hills and soft blue morning sky far away. A broad mostly empty warm earth or worn terracotta clearing spans the lower half to serve as readable ground for a real 3D game table placed later. Clear, quiet, simple negative space in the left and upper-middle for locally added title typography and buttons. Objects are arranged in deliberate readable silhouettes. Storybook matte gouache mixed with carefully sculpted soft-edged game scenery, tactile paper and wooden grain in accents, vivid leafy greens and warm golden highlights balanced with blue atmospheric depth. Landscape 16:9 composition, inviting camera at the edge of a clearing angled gently down, beautiful full frame with crops for a tall phone. The stand is the world landmark, not an interface element. No people, visible text, letters, logo, signage, UI, vignette, floating decoration, watermark, game board, or discrete wooden buttons. Invent the scene from scratch.
