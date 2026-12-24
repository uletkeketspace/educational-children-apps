# Keputusan

## Bagian SPEC yang saling bertentangan atau perlu dikoreksi
1. **Tekstur kertas.** Bagian 9 meminta satu tekstur 256×256, bagian 8 meminta beberapa jenis kertas. Dipakai tiga tekstur 256×256 (serat, kraf, lecek) yang digambar dari kode, dibagi bersama semua adegan. Tidak ada unduhan tambahan.
2. **"Meleset satu kelompok" pada 6×7.** Contoh di SPEC adalah 36 dan 48/49. Dengan definisi "6 kelompok berisi 7", 36 dan 48 berarti meleset satu benda di setiap kelompok; satu kelompok penuh adalah 35 dan 49. Keempatnya dikenali sebagai `meleset`.
3. **Pola yang bertabrakan.** 4×2 dijawab 6 cocok dengan "menjumlah" dan "meleset". "Menjumlah" didahulukan karena tanggapannya memperlihatkan kedua gambar.
4. **Prasyarat ×4.** "Gandakan dua kali" menuntut menggandakan 12–20, yang tidak ada di bab ×2 (hanya sampai 2×10). Bab ×4 mengajarkannya sendiri di Level 3 (gandakan puluhan, lalu satuan). Bab ×8 bergantung pada keterampilan ini.
5. **Kata kunci (bagian 7).** Kalimatnya ambigu. Ditafsirkan: kata kunci tidak pernah diajarkan; cerita awal lugas; cerita berikutnya memuat kata menyesatkan dengan petunjuk di balik tombol "Intip petunjuk".
6. **Jalan Pintas Kertas** dijadwalkan di Fase 2, tetapi Gerbang tanpa jalan keluar akan buntu. Versi dasarnya dibuat sekarang: ajar ulang fakta yang salah, lalu tanya dengan bentuk lain, sampai lulus.

## Belajar
- Soal Gerbang yang pertama kali dijawab salah dihitung "belum", walau kemudian dibetulkan. Bantuan 1 tetap dihitung benar; bantuan 2 ke atas belum.
- Setelah bantuan 3, atau lima kali salah, Lipa menghitung bersama dan hasilnya tampil di gambar. Anak tidak pernah buntu.
- Bantuan untuk 7×4 memperagakan 4 baris berisi 7 (dibalik dulu), karena itulah trik bab ini.
- Batang yang salah tiga kali dibetulkan Lipa; anak mencocokkan dan menekan Periksa lagi.
- Lulus Gerbang lebih dulu mendirikan kelima bangunan; Level 1–4 tetap bisa dikunjungi.
- Tiap level menyimpan sesinya sendiri, jadi pindah level tidak menghapus kemajuan.
- Setiap jawaban sudah dicatat per keluarga fakta; jadwal Leitner di Fase 2 memakai data itu.

## Tampilan dan teknis
- Preact tanpa preset Vite; JSX ditangani TypeScript/Vite langsung. Tidak ada pustaka tambahan selain yang disebut SPEC, dua font, dan alat test.
- Font: Andika (dirancang untuk pembaca awal; 1/7 dan 6/9 jelas) untuk isi dan angka, Baloo 2 (bulat) untuk judul dan tombol. Keduanya dihosting sendiri.
- Layar potret memakai tata letak 3D sendiri (kotak 2×2, lembar di atas tokoh) supaya benda cukup besar untuk jari.
- Versi tanpa WebGL adalah SVG. Kendali panel sama persis dengan versi 3D.
- Peta Fase 1 memakai SVG/CSS. Bab tanpa isi tampil sebagai kertas terlipat dan bukan tombol.
- Bila suara `id-ID` tidak ada, aplikasi hanya menampilkan teks; suara bahasa lain tidak dipakai karena salah melafalkan.
- Musik belum ada, jadi penggesernya juga tidak ditampilkan. Ditambahkan bersama musiknya di Fase 5.
- Mode uji (`npm run dev`, `npm run build:uji`) membuka bab ×4. Di build produksi bab itu terkunci sampai bab sebelumnya selesai, sehingga **build produksi belum bisa dimainkan sampai Fase 3**.
- Query `?webgl=0` (paksa 2D) dan `?mutu=tetap` hanya berlaku di mode uji.

## Suara Lipa
- **Sumber.** Rekaman dibuat komputer dengan Supertonic 3 (dijalankan lokal; tanpa akun, biaya, atau kunci). Kode MIT, model OpenRAIL-M. Suaranya buatan AI dan harus disebut demikian di Area Orang Tua (Fase 5) dan saat aplikasi disebarkan. Syarat lengkap OpenRAIL-M perlu dibaca sebelum rilis umum.
- **Karakter.** Penutur 2: paling cerah dari 10 suara. Nada tengah dinaikkan ke 232 Hz dan resonansi 9% agar terdengar muda; ujung kalimat diangkat supaya tidak seperti penyiar.
- **Eskalasi.** `src/suara/intonasi.ts`: setiap kalimat dalam satu ucapan lebih tinggi dan sedikit lebih kuat daripada sebelumnya. Gerbang makin semangat; puncaknya `tutup.gerbang`.
- **Batas keceriaan.** Tanggapan salah dan bantuan tetap paling tenang. Bila semuanya sama riang, pujian kehilangan arti dan kesalahan terdengar dirayakan.
- **Cerita.** Direkam per kalimat. Pasangan nama dibuat tetap (10, bukan 90) supaya semuanya bisa direkam. Bila satu bagian tidak punya rekaman, seluruh ucapan memakai suara browser; dua suara tidak dicampur.
- **Kejelasan** diperiksa dengan Whisper, bukan telinga manusia. Orang tua atau guru tetap perlu mendengarkan.
- Mengubah teks dialog berarti merekam ulang: hapus mp3-nya, lalu ikuti petunjuk di `scripts/suara/rekam.py`.
