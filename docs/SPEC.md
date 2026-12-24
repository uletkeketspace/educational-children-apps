# PROMPT: Bangun aplikasi "negri lipat"

Kamu adalah insinyur web senior sekaligus perancang pembelajaran anak. Bangun aplikasi web (PWA) berbahasa Indonesia yang **mengajarkan logika** perkalian dan pembagian kepada anak dalam grup usia 7–11 tahun lewat petualangan di dunia papercraft 3D.

"Negeri Lipat" adalah nama sementara. Simpan di satu konstanta agar mudah diganti.

## 0. Cara kamu bekerja

1. Simpan seluruh prompt ini ke `docs/SPEC.md`. Buat `CLAUDE.md` singkat (maks. 60 baris) berisi perintah build/test, struktur folder, dan aturan yang tidak boleh dilanggar (bagian 2). Baca ulang `docs/SPEC.md` di awal setiap fase.
2. Tulis rencana singkat di `docs/PLAN.md`, lalu kerjakan **Fase 1 saja** (bagian 13). Berhenti di akhir setiap fase, tunjukkan cara mencobanya, dan tunggu persetujuan saya.
3. Untuk detail kecil yang tidak disebut, pilih sendiri opsi paling sederhana dan catat di `docs/DECISIONS.md`. Tanyakan hanya jika pilihannya mahal diubah, memerlukan akun atau biaya, atau menyangkut data anak.
4. Jangan menyatakan sebuah fase selesai sebelum build, test, dan pemeriksaan di browser benar-benar dijalankan dan lulus. Jika ada yang gagal atau belum diuji, katakan apa adanya.
5. Jangan membuat tombol palsu, data contoh yang tampak asli, atau fitur "segera hadir".

## 1. Tujuan produk

Aplikasi latihan soal sudah banyak. Pembeda aplikasi ini adalah **pengajaran**: anak melihat, memegang, dan membongkar arti perkalian sebelum diminta mengingatnya.

- Pengguna: anak 7–11 tahun, bermain sendiri 7–10 menit per hari di ponsel, tablet, atau laptop biasa.
- Pendamping: orang tua, hanya untuk pengaturan, pengingat, dan ringkasan kemajuan.
- Komposisi setiap sesi: sekitar **70% belajar dan mengeksplorasi, 30% mengingat kembali**. Bagian mengingat tidak boleh dihapus, karena tanpa itu pelajaran cepat hilang.

Anak dianggap berhasil jika bisa (a) menjelaskan 6×7 dengan gambar, (b) menemukan jawabannya lewat strategi saat lupa, (c) menghubungkannya dengan 42÷7, dan (d) memilih operasi yang tepat dalam soal cerita.

## 2. Aturan yang tidak boleh dilanggar

| Aturan | Alasan |
|---|---|
| Pemahaman mendahului hafalan | Strategi memberi anak jalan kembali saat lupa |
| Soal mengingat memakai input jawaban, bukan pilihan ganda | Mengingat lebih menguatkan ingatan daripada mengenali |
| Setiap bab memuat soal cerita | Hafalan tidak otomatis menjadi kemampuan soal cerita |
| Tidak ada hitung mundur, peringkat, nyawa, atau skor antaranak | Menjaga tekanan tetap rendah |
| Salah berarti mendapat bantuan, bukan hukuman | Kesalahan adalah bahan ajar |
| Kemajuan tidak pernah hilang karena absen | Tidak ada rasa bersalah |
| Umpan balik memuji strategi, bukan kepintaran | "Kamu memakai gandakan dua kali!" |
| Tidak ada iklan, pembelian, pelacak, atau tautan keluar di area anak | Keamanan anak |

## 3. Cerita, tokoh, dan host

**Cerita.** Negeri Lipat adalah buku pop-up raksasa. Angin besar membuat bangunannya terlipat kembali menjadi kertas datar. Anak adalah seorang penjelajah yang akan menjelajahi setiap bagian secara berurtan agar kertas pop up dapat terbuka, setiap logika yang dipahami anak membuat satu bangunan berdiri lagi. Di akhir, seluruh buku terbuka utuh. 

**Tokoh yang dapat dipilih** (keduanya orisinal, setara kemampuan, dialog, dan perannya):
- **Anak perempuan muslimah**: hijab sampai siku, tunik lengan panjang, celana atau rok panjang longgar, sepatu, tas penjelajah.
- **Anak laki-laki muslim**: peci, baju koko atau kemeja longgar, celana panjang, sepatu, tas penjelajah.

Masing-masing punya 4 pilihan warna pakaian dan 3 pilihan warna kulit. Ekspresi: netral, berpikir, senang, terkejut, menyemangati.

**Host: "Lipa"**, burung origami yang hangat, jenaka, dan penasaran. Lipa sering bertanya "Menurutmu kenapa?" dan sesekali sengaja keliru agar anak mengoreksinya.

**Nuansa.** Salam pembuka "Assalamu'alaikum"; "Alhamdulillah" atau "MasyaAllah" sesekali secara wajar. Jangan jadikan ayat, doa, atau ibadah sebagai poin atau hadiah. 
Contoh soal hendaknya mencakup kehidupan sehari-hari anak seperti: kue, kotak, buku, pensil, kursi, layang-layang.

**Awal bermain:** ketuk "Mulai" (sekaligus membuka izin audio) → tulis nama panggilan (1–12 karakter, huruf dan spasi) → pilih tokoh → Lipa menyapa → langsung ke level pertama. Selesai dalam waktu kurang dari 90 detik. Dukung hingga 4 profil anak per perangkat.

## 4. Peta dan urutan bab

Peta adalah halaman buku pop-up yang digulir. Ada **25 simpul: 22 bab dan 3 evaluasi, dengan total 111 level**.

**Dunia 1 — Lembah Perkalian (pagi, hangat)**
1. Bab Dasar: logika perkalian (6 level)
2. Bab ×1 sampai ×10, berurutan
3. Evaluasi Perkalian

**Dunia 2 — Pulau Pembagian (senja, sejuk)**
1. Bab Dasar: logika pembagian (6 level)
2. Bab ÷1 sampai ÷10, berurutan
3. Evaluasi Pembagian

**Puncak — Evaluasi Akhir**, lalu adegan penutup.

Bab ×1 dan ÷1 berisi 3 level (Lihat, Cerita, Gerbang). Bab angka lainnya berisi 5 level. Simpan urutan bab di satu file data agar bisa diubah tanpa menyentuh kode.

**Pembukaan level:** berurutan. Anak yang sudah mahir boleh mencoba "Gerbang" sebuah bab lebih dulu; jika lulus, bab itu terbuka dan level pengajarannya tetap bisa dikunjungi.

### Level Bab Dasar

| Level | Perkalian | Pembagian |
|---|---|---|
| 1 | Kelompok sama banyak dan yang tidak sama banyak | Bagi rata: 12 kurma untuk 3 anak, berapa per anak? |
| 2 | Penjumlahan berulang menjadi perkalian | Kelompokkan: 12 kurma, 3 per kantong, berapa kantong? |
| 3 | Tanda × dan artinya: 3×4 = 3 kelompok berisi 4 | Tanda ÷ dan dua artinya |
| 4 | Susunan baris × kolom; putar lembarannya: 3×4 = 4×3 | Keluarga fakta: 3, 4, 12 dalam segitiga |
| 5 | Cerita: ini kali atau tambah? | Cerita: ini bagi atau kali? |
| 6 | Gerbang | Gerbang; sertakan alasan singkat mengapa tidak bisa membagi dengan 0 |

Tekankan bahwa 3×4 dan 4×3 **hasilnya sama, tetapi ceritanya berbeda**. Terima keduanya bila soal hanya menanyakan hasil.

### Lima level setiap bab angka

| Level | Isi | Interaksi |
|---|---|---|
| 1. **Lihat** | Benda papercraft membentuk kelompok | Anak menyeret, menyusun, melipat |
| 2. **Gambar** | Benda menjadi susunan baris × kolom, lalu gambarnya memudar bertahap | Menggeser batas susunan, memecah menjadi dua bagian |
| 3. **Trik Lipat** | Satu strategi inti bab itu | Menemukan jawaban fakta baru dari fakta lama |
| 4. **Cerita** | 2–3 soal cerita dengan model batang | Memilih struktur → menyusun batang → menghitung |
| 5. **Gerbang** | 8 pertanyaan campuran | Mengetik jawaban, menjelaskan satu dengan gambar |

### Strategi per angka

| Angka | Perkalian | Pembagian |
|---|---|---|
| 1 | Satu kelompok; bilangan tetap. Kenalkan juga ×0 = 0 | Satu kelompok menerima semuanya |
| 2 | Kembar / gandakan | Belah dua |
| 3 | Gandakan + satu kelompok | 3 × berapa? |
| 4 | Gandakan dua kali | Belah dua, lalu belah dua lagi |
| 5 | Loncat lima, pola 0 dan 5, jarum jam | 5 × berapa? |
| 6 | ×5 + satu kelompok | 6 × berapa? pecah menjadi kelipatan yang dikenal |
| 7 | ×5 + ×2 | 7 × berapa? pecah menjadi kelipatan yang dikenal |
| 8 | Gandakan tiga kali | Belah dua tiga kali |
| 9 | ×10 − satu kelompok | 9 × berapa? |
| 10 | Nilai tempat: satuan menjadi puluhan | Puluhan menjadi satuan |

**Catatan urutan.** Bab tetap 1→10, tetapi ×9 memerlukan ×10. Karena itu Level 1 bab ×9 wajib dibuka dengan "jembatan 10" selama kira-kira satu menit. Jangan memakai strategi yang prasyaratnya belum diajarkan.

Ajarkan ×10 sebagai pergeseran nilai tempat, bukan "tambahkan nol". Pada setiap bab, tandai fakta yang sudah dikenal lewat pertukaran, misalnya di bab ×7: "Kamu sudah punya 7×1 sampai 7×6. Yang baru hanya 4!"

### Jembatan antara dua dunia

- Di Dunia 1, mulai bab ×2, sisipkan **kotak misteri** (6 × ▢ = 18) tanpa menyebut kata pembagian. Ini menyiapkan logika kebalikan.
- Di Dunia 2, sekitar **25%** pertanyaan pemanasan dan Gerbang adalah perkalian. Prioritaskan fakta yang jatuh tempo atau pernah salah.

## 5. Alur satu sesi harian (7–10 menit)

1. **Sapaan** (±20 detik).
2. **Pemanasan ingatan** (1–2 menit): 4–6 fakta jatuh tempo. Lewati bila belum ada.
3. **Satu level baru** (4–6 menit).
4. **Pertanyaan refleksi** (±30 detik): "Trik mana yang kamu pakai?" dengan kartu gambar. Tidak dinilai.
5. **Penutup**: satu bangunan berdiri. Lipa berkata sesi hari ini cukup. Anak boleh lanjut, tetapi jangan dibujuk.

**Penyusun pelajaran** adalah data, bukan kode khusus per level. Tipe langkah: `narasi`, `manipulasi`, `prediksi`, `temukan-kesalahan`, `isi-jawaban`, `cerita-batang`, `refleksi`. Setiap langkah punya teks, suara, adegan 3D, jawaban benar, dan tangga bantuan. Anak harus berinteraksi setidaknya setiap 20 detik; narasi tanpa interaksi maksimal 12 detik.

## 6. Mesin belajar

**Satuan ingatan** adalah keluarga fakta, misalnya `6-7-42`, dengan catatan terpisah untuk bentuk perkalian dan pembagian.

**Jadwal Leitner 5 kotak:** 1, 3, 7, 14, 30 hari.
- Benar tanpa bantuan: naik satu kotak. Hanya boleh naik sekali per hari.
- Benar dengan bantuan: tetap.
- Salah: turun satu kotak dan muncul lagi setelah 2–3 pertanyaan.
- Fakta masuk jadwal hanya setelah strateginya diajarkan.
- Hitung berdasarkan tanggal lokal perangkat dan tangani perubahan zona waktu serta jam mundur.
- Setelah absen lama, batasi pemanasan tetap 6 fakta. Jangan menumpuk tunggakan.

Catat waktu jawab secara diam-diam untuk ringkasan orang tua. **Jangan pernah** memakainya untuk menggagalkan anak.

**Tangga bantuan** (berurutan, anak juga bisa memintanya kapan saja):
1. Pertanyaan pemancing: "Fakta mana yang sudah kamu tahu di dekat sini?"
2. Susunan benda muncul dan bisa dipecah.
3. Strategi diperagakan langkah demi langkah, lalu anak mengerjakan ulang.

**Kenali jenis salah** dan tanggapi secara khusus:

| Pola | Contoh | Tanggapan |
|---|---|---|
| Menjumlah | 6×7 → 13 | Bandingkan "6 dan 7" dengan "6 kelompok berisi 7" |
| Meleset satu kelompok | 6×7 → 36 atau 48/49 | Hitung kelompoknya bersama |
| Salah operasi | 42÷6 → 36 atau 252 | Kembali ke cerita: dibagi rata atau dikelompokkan? |
| Lainnya | – | Mulai dari bantuan 1 |

**Lulus level:** semua langkah selesai. **Lulus Gerbang:** minimal 7 dari 8 benar; jawaban dengan bantuan 1 tetap dihitung. Jika belum, buka "Jalan Pintas Kertas", yaitu pelajaran 2 menit khusus untuk fakta yang salah, lalu ulangi hanya bagian itu dengan bentuk soal lain.

**Evaluasi:**

| Evaluasi | Isi (total 20) | Lulus |
|---|---|---|
| Perkalian | 10 fakta, 4 kotak misteri, 4 soal cerita, 2 jelaskan dengan gambar | 16 |
| Pembagian | 8 pembagian, 4 perkalian, 2 keluarga fakta, 4 soal cerita, 2 jelaskan dengan gambar | 16 |
| Akhir | 6 perkalian, 6 pembagian, 6 soal cerita campuran, 2 soal cerita dua langkah | 16 |

Tampilkan sebagai misi membuka gerbang, bukan "ujian". Simpan otomatis per soal dan boleh dijeda. Bila belum lulus, tunjukkan 2–3 bab yang perlu dikunjungi.

Durasi, interval, ambang kelulusan, dan persentase di atas adalah **titik awal rancangan, bukan temuan riset**. Kumpulkan semuanya di `src/config/learning.ts`.

## 7. Soal cerita dan model batang

Urutan wajib: baca/dengar → **pilih struktur** → susun batang dan letakkan "?" → **periksa batang** → baru menghitung → jawab dengan satuan.

Diagram yang keliru cenderung menghasilkan jawaban keliru. Karena itu, jika batang salah, bantu perbaiki **sebelum** kolom jawaban terbuka.

Struktur: kelompok sama banyak, bagi rata, kelompokkan, perbandingan kali, susunan baris, dan pengecoh penjumlahan/pengurangan.

- Gunakan minimal 6 templat per struktur, dengan angka dan benda dari data. Pastikan kalimatnya alami dan hasilnya masuk akal.
- Janganmajarkan kata kunci seperti "total berarti kali" Pada level awal agar anak terbiasa. Lalu semakin naik level sertakan soal yang kata kuncinya menyesatkan yang disertai hint tersembunyi
- Kalimat maksimal 12 kata, maksimal 3 kalimat per soal. Semua bisa dibacakan ulang.

## 8. Arah visual

**Gaya:** diorama kertas 3D buatan tangan. Bidang datar berpermukaan kertas, garis lipatan, tepi potongan putih tipis, sambungan lem, dan bangunan yang membuka seperti buku pop-up. Sertakan beberapa tekstur kertas seperti kertas craft, kertas yang lecek dan lainnya sebagai tambahan agar visual menarik bagi anak.  jangan memakai karakter, logo, atau gaya khas merek lain.

**Palet tenang** (simpan sebagai token):

| Peran | Warna |
|---|---|
| Latar kertas | `#F7F1E3` |
| Teks / tinta | `#2F3E46` |
| Sage | `#8DB8A0` |
| Biru langit lembut | `#8FB5D3` |
| Aprikot | `#F2B279` |
| Lavender senja (Dunia 2) | `#B9A7CF` |
| Latar Dunia 2 | `#E9E4F0` |
| Aksi utama (teks putih) | `#A94F36` |

Teks di atas sage, biru, aprikot, dan lavender memakai warna tinta, bukan putih. Satu layar hanya punya satu tombol berwarna aksi utama. Warna tidak boleh menjadi satu-satunya penanda benar/salah.

**Tata letak**
- Kanvas 3D menempati bagian atas (potret) atau kiri (lanskap); panel belajar di sisi lainnya. Teks dan tombol adalah **HTML**, bukan digambar di kanvas.
- Satu tugas per layar. Target sentuh minimal 48×48 px. Teks isi minimal 18 px, angka soal minimal 40 px.
- Pakai font bulat yang mudah dibaca dan dihosting sendiri, dengan bentuk 1/7 dan 6/9 yang jelas.
- Berfungsi dari lebar 360 px sampai 1440 px, potret dan lanskap, tanpa gulir horizontal.

**Gerak:** membuka lipatan 400–700 ms, reaksi sentuh di bawah 100 ms. Saat anak berpikir, latar diam. Rayakan dengan bangunan berdiri dan sedikit potongan kertas, tanpa kilatan. Hormati `prefers-reduced-motion`.

## 9. Teknologi dan anggaran kinerja

**Tumpukan:** Vite, TypeScript `strict`, Preact untuk UI, Three.js untuk 3D, IndexedDB untuk data lokal, service worker untuk PWA. Vitest untuk logika, Playwright untuk alur. Jangan menambah pustaka tanpa alasan tertulis.

**Resep papercraft ringan**
- Buat geometri dari kode (bidang, kotak, prisma). Tanpa model besar yang diunduh.
- `flatShading`, warna verteks, satu tekstur serat kertas 256×256 yang dipakai bersama.
- Bayangan berupa bidang gradasi palsu. Tanpa bayangan waktu nyata dan tanpa pascaproses.
- `InstancedMesh` untuk benda berulang. Lipatan dianimasikan dengan pivot engsel, bukan simulasi kain.
- Render **hanya saat ada perubahan**. Hentikan saat tab tersembunyi. Bebaskan geometri, material, dan tekstur saat pindah adegan.

| Ukuran | Batas |
|---|---|
| JS awal (gzip) | 300 KB, Three.js dimuat terpisah bila perlu |
| Unduhan sampai bisa bermain | 1,5 MB |
| Segitiga per adegan | 30.000 |
| Draw call per adegan | 60 |
| Rasio piksel | maks. 1,5 di ponsel, 2 di lainnya |
| Kelancaran | 60 fps di laptop, minimal 30 fps di ponsel kelas menengah |

Jika fps rata-rata di bawah 28 selama 3 detik, turunkan kualitas otomatis: rasio piksel, lalu hiasan. Bila WebGL tidak tersedia, seluruh pelajaran tetap bisa diselesaikan dengan versi 2D SVG/CSS.

## 10. Suara host

Suara harus ekspresif: hangat, ritme bervariasi, jeda sebelum kejutan. Text-to-speech bawaan browser umumnya datar dan suaranya berbeda di tiap perangkat, jadi hanya menjadi **cadangan**.

- Simpan semua dialog di `content/dialog.id.json`: `id`, `teks`, `emosi` (penasaran, semangat, lembut, terkejut, bangga), `arahan`, dan `file`.
- Pemutar mencari rekaman di `public/audio/`. Bila tidak ada, pakai `speechSynthesis` suara `id-ID` dengan variasi laju dan nada menurut emosi. Bila itu juga tidak ada, tampilkan teks tanpa galat.
- Buat `scripts/export-dialog` yang menghasilkan CSV naskah untuk pengisi suara atau layanan suara AI, dan `scripts/check-audio` yang mendaftar rekaman yang belum ada.
- Jangan memilih layanan berbayar atau meminta kunci API tanpa persetujuan saya. Kunci tidak boleh masuk ke kode klien atau repositori.
- Rekaman tidak bisa menyebut nama setiap anak. Tampilkan nama di teks, sedangkan suara memakai "kamu" atau "penjelajah".
- Tiap situasi umum punya minimal 5 variasi ucapan, tanpa pengulangan berturut-turut.
- Suara tidak boleh membocorkan jawaban. Ucapan baru menghentikan ucapan lama. Selalu ada tombol **ulangi** dan teks.
- Volume suara, efek, dan musik terpisah. **Musik mati secara bawaan**, karena sebagian keluarga memilih tanpa musik.

## 11. Pengingat harian

Browser tidak punya standar notifikasi terjadwal lokal yang andal saat aplikasi tertutup. Jangan mengklaim `setTimeout` atau service worker saja bisa melakukannya. Bangun dua jalur:

1. **Kalender (selalu tersedia, tanpa server):** unduh file `.ics` berisi acara harian berulang dengan alarm pada jam pilihan orang tua.
2. **Web Push (memerlukan server kecil):** Push API + VAPID, dan tugas terjadwal di server. Buat antarmuka `ReminderService` agar penyedia server bisa diganti. Usulkan satu penyedia berbiaya rendah dan minta persetujuan sebelum membuat akun atau men-deploy.

**Aturan:**
- Diatur di Area Orang Tua, dan mati sampai orang tua menyalakannya.
- Izin browser diminta hanya setelah orang tua mengetuk tombol. Jangan saat aplikasi pertama dibuka.
-merupakan aplikasi yang di compress dan dimainkan di browser
- Maksimal satu per hari, pilihan jam 06.00–20.00 waktu lokal, bisa memilih hari. Push tidak dikirim bila anak sudah belajar hari itu.
- Sesudah 3 pengingat tanpa kunjungan, jeda otomatis. Kabari orang tua di aplikasi saat dibuka kembali.
- Bahasa ramah: "Lipa menemukan lipatan baru hari ini." Dilarang memakai rasa bersalah atau ancaman kehilangan.
- Server hanya menyimpan data langganan push, jam, hari, zona waktu, tanggal belajar terakhir, dan jumlah pengingat tanpa kunjungan. **Nama anak tidak pernah dikirim.** Mematikan pengingat menghapus data itu.
- Sediakan tombol "Kirim pengingat uji coba" dan tampilkan status sebenarnya: aktif, ditolak, tidak didukung, atau gagal.

## 12. Area Orang Tua, privasi, dan akses

- Pintu masuk: tahan tombol 3 detik lalu jawab pertanyaan singkat untuk orang dewasa. Ini penghalang ringan, bukan keamanan; tulis begitu di dokumentasi.
- Ringkasan: bab selesai, strategi yang dikuasai, fakta yang perlu dibantu, dan satu saran kegiatan tanpa layar. Jangan menampilkan perbandingan dengan anak lain.
- Data belajar hanya di perangkat. Sediakan ekspor/impor cadangan JSON dan hapus profil dengan konfirmasi. Jelaskan bahwa menghapus data browser akan menghapus kemajuan.
- Validasi file impor dan tampilkan nama sebagai teks biasa, bukan HTML.
- Pelajaran yang sudah diunduh berjalan luring.
- Target WCAG 2.2 AA: bisa dimainkan dengan keyboard, fokus terlihat, teks untuk semua suara, dan alternatif ketuk untuk setiap aksi seret.

## 13. Fase pengerjaan

**Fase 1 — Irisan vertikal (paling penting).** Awal bermain, dua tokoh, Lipa, peta sederhana, dan **bab ×4 lengkap 5 level** dengan kualitas akhir. Sediakan pintasan khusus mode pengembangan untuk membuka bab ini. Sertakan tangga bantuan, pengenalan jenis salah, satu alur soal cerita batang, suara cadangan, dan penyimpanan. *Berhenti dan minta saya mengujinya bersama anak.*

**Fase 2 — Mesin belajar.** Leitner, pemanasan, Gerbang, Jalan Pintas Kertas, dan test.

**Fase 3 — Dunia 1 lengkap** sampai Evaluasi Perkalian.

**Fase 4 — Dunia 2 lengkap**, Evaluasi Pembagian, Evaluasi Akhir, dan adegan tamat: buku pop-up terbuka penuh, sertifikat yang bisa dicetak dengan nama dan tokoh anak, lalu mode jelajah bebas.

**Fase 5 — Area Orang Tua, pengingat, PWA luring, audio, aksesibilitas, dan optimasi.**

## 14. Kriteria penerimaan

**Test otomatis**
- [ ] Semua fakta 1–10, perkalian dan pembagian, benar dan pembagiannya tanpa sisa.
- [ ] Tepat 22 bab, 3 evaluasi, 111 level; urutannya sesuai bagian 4.
- [ ] Tidak ada strategi yang memakai prasyarat yang belum diajarkan.
- [ ] Leitner: naik, turun, batas harian, absen 60 hari, pergantian tanggal, dan perubahan zona waktu.
- [ ] Setiap pola salah di bagian 6 menghasilkan tanggapan yang sesuai.
- [ ] Setiap templat cerita menghasilkan jawaban, satuan, dan batang yang konsisten pada 200 angka acak yang diizinkan.
- [ ] Setiap dialog punya teks, emosi, dan jalur cadangan.

**Playwright**
- [ ] Pengguna baru sampai level pertama selesai, untuk kedua tokoh.
- [ ] Muat ulang di tengah level melanjutkan dari langkah terakhir.
- [ ] Gerbang gagal → Jalan Pintas Kertas → lulus.
- [ ] Profil yang dipercepat bisa menamatkan Evaluasi Akhir dan melihat adegan penutup.
- [ ] Luring, WebGL mati, gerak dikurangi, dan izin notifikasi ditolak tetap bisa digunakan.

**Pemeriksaan mata.** Ambil tangkapan layar pada 360×800, 768×1024, dan 1366×768. Periksa sendiri: teks tidak terpotong, tokoh terbaca sebagai kertas lipat, dan anak tahu apa yang harus diketuk dalam 3 detik. Perbaiki sebelum melapor.

**Laporan akhir fase:** apa yang bisa dicoba, hasil test sebenarnya, ukuran bundel, fps dan perangkat uji, keputusan yang diambil, serta kekurangan yang diketahui.

## 15. Di luar cakupan

Akun daring, obrolan, papan peringkat, toko, mata uang, peti acak, generator soal AI saat bermain, dan aplikasi toko (App Store/Play Store)
