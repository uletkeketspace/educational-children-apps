# Negeri Lipat

PWA berbahasa Indonesia yang mengajarkan logika kali dan bagi (7–11 tahun) dengan dunia papercraft 3D.
Spesifikasi lengkap: `docs/SPEC.md`. **Baca ulang di awal setiap fase.**
Status fase: `docs/PLAN.md`. Keputusan kecil: `docs/DECISIONS.md`.

## Perintah
- `npm run dev` – server pengembangan (mode uji aktif)
- `npm run build` – build produksi; `npm run build:uji` – build dengan pintasan bab ×4
- `npm test` – Vitest (logika); `npm run test:e2e` – Playwright (membangun mode uji sendiri)
- `npm run ukuran` – ukuran gzip terhadap anggaran
- `npm run export-dialog` / `npm run check-audio` – naskah dan rekaman suara; merekam ulang: `scripts/suara/rekam.py`

## Struktur
- `content/` data pelajaran: urutan bab, langkah per bab, templat cerita, dialog. Bukan kode.
- `src/config/` nama aplikasi (`app.ts`) dan semua angka rancangan belajar (`learning.ts`)
- `src/mesin/` logika murni tanpa DOM (diuji Vitest)
- `src/data/` IndexedDB; `src/suara/` pemutar dialog dan efek
- `src/tiga/` Three.js (dimuat terpisah); `src/dua/` pengganti SVG bila WebGL tidak ada
- `src/ui/` Preact; satu komponen per tipe langkah

Alur data: langkah (data) → komponen langkah → `Adegan` (objek biasa) → perender 3D atau 2D.
Perender hanya mengirim `Aksi` kembali; ia tidak menyimpan status belajar.

## Aturan yang tidak boleh dilanggar
1. Pemahaman mendahului hafalan.
2. Soal mengingat memakai input jawaban, bukan pilihan ganda.
3. Setiap bab memuat soal cerita.
4. Tidak ada hitung mundur, peringkat, nyawa, atau skor antaranak.
5. Salah berarti mendapat bantuan, bukan hukuman.
6. Kemajuan tidak pernah hilang karena absen.
7. Umpan balik memuji strategi, bukan kepintaran.
8. Tidak ada iklan, pembelian, pelacak, atau tautan keluar di area anak.

Juga: tidak ada tombol palsu atau "segera hadir"; suara tidak membocorkan jawaban; waktu jawab
dicatat tetapi tidak pernah menilai; teks dan tombol adalah HTML, bukan digambar di kanvas;
setiap aksi seret punya padanan ketuk/keyboard; jangan menambah pustaka tanpa alasan di DECISIONS.
