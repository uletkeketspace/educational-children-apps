/**
 * a = banyak kelompok / kali lipat; b = isi satu kelompok / ukuran awal.
 * Untuk 'jumlah', a dan b adalah dua bagian yang digabung.
 * `menyesatkan`: ada kata yang sering disangka tanda kali (atau tambah); petunjuknya tersembunyi.
 */
export type Struktur = 'kelompok-sama' | 'susunan-baris' | 'perbandingan' | 'jumlah';
export interface TemplatCerita {
  id: string;
  struktur: Struktur;
  teks: string[];
  satuan: string;
  /** Satuan pengecoh yang juga disebut di cerita. */
  satuanLain: string;
  /** Sebutan satu bagian batang. */
  wadah: string;
  a: [number, number];
  b: [number, number];
  menyesatkan?: boolean;
}
const k = (id: string, struktur: Struktur, teks: string[], satuan: string, satuanLain: string, wadah: string,
  a: [number, number] = [2, 10], b: [number, number] = [2, 10], menyesatkan = false): TemplatCerita =>
  ({ id, struktur, teks, satuan, satuanLain, wadah, a, b, menyesatkan });

export const TEMPLAT: TemplatCerita[] = [
  k('ks-kotak-kue', 'kelompok-sama', ['{nama} punya {a} kotak.', 'Setiap kotak berisi {b} kue.', 'Berapa kue semuanya?'], 'kue', 'kotak', 'kotak'),
  k('ks-rak-buku', 'kelompok-sama', ['Ada {a} rak di kelas.', 'Tiap rak berisi {b} buku.', 'Berapa buku di kelas itu?'], 'buku', 'rak', 'rak'),
  k('ks-bungkus-pensil', 'kelompok-sama', ['Ibu membeli {a} bungkus pensil.', 'Satu bungkus berisi {b} pensil.', 'Berapa pensil yang Ibu beli?'], 'pensil', 'bungkus', 'bungkus'),
  k('ks-piring-kurma', 'kelompok-sama', ['{nama} menyiapkan {a} piring.', 'Di tiap piring ada {b} kurma.', 'Berapa kurma yang disiapkan?'], 'kurma', 'piring', 'piring'),
  k('ks-meja-kursi', 'kelompok-sama', ['Ada {a} meja di kantin.', 'Setiap meja punya {b} kursi.', 'Berapa kursi di kantin itu?'], 'kursi', 'meja', 'meja', [2, 10], [2, 8]),
  k('ks-layang-pita', 'kelompok-sama', ['{nama} membuat {a} layang-layang.', 'Tiap layang-layang diberi {b} pita.', 'Berapa pita yang dipakai?'], 'pita', 'layang-layang', 'layang-layang', [2, 10], [2, 6]),

  k('sb-kursi', 'susunan-baris', ['Kursi disusun {a} baris.', 'Setiap baris ada {b} kursi.', 'Berapa kursi yang disusun?'], 'kursi', 'baris', 'baris'),
  k('sb-kue', 'susunan-baris', ['Kue ditata {a} baris di loyang.', 'Tiap baris berisi {b} kue.', 'Berapa kue di loyang?'], 'kue', 'baris', 'baris'),
  k('sb-pot', 'susunan-baris', ['Ada {a} baris pot di halaman.', 'Satu baris berisi {b} pot.', 'Berapa pot di halaman?'], 'pot', 'baris', 'baris'),
  k('sb-stiker', 'susunan-baris', ['{nama} menempel stiker dalam {a} baris.', 'Tiap baris berisi {b} stiker.', 'Berapa stiker yang ditempel?'], 'stiker', 'baris', 'baris'),
  k('sb-anak', 'susunan-baris', ['Anak-anak berdiri dalam {a} baris.', 'Satu baris berisi {b} anak.', 'Berapa anak yang berdiri?'], 'anak', 'baris', 'baris'),
  k('sb-buku', 'susunan-baris', ['Buku dijemur dalam {a} baris.', 'Setiap baris ada {b} buku.', 'Berapa buku yang dijemur?'], 'buku', 'baris', 'baris'),

  k('pb-pita', 'perbandingan', ['Pita {nama} panjangnya {b} cm.', 'Pita {nama2} {a} kali panjang pita {nama}.', 'Berapa cm pita {nama2}?'], 'cm', 'pita', 'pita {nama}', [2, 6]),
  k('pb-buku', 'perbandingan', ['{nama} membaca {b} buku.', 'Buku yang dibaca {nama2} {a} kalinya.', 'Berapa buku yang dibaca {nama2}?'], 'buku', 'kali', 'buku {nama}', [2, 6]),
  k('pb-kelereng', 'perbandingan', ['{nama} punya {b} kelereng.', 'Kelereng {nama2} {a} kali kelereng {nama}.', 'Berapa kelereng {nama2}?'], 'kelereng', 'kali', 'kelereng {nama}', [2, 8]),
  k('pb-pohon', 'perbandingan', ['Pohon mangga tingginya {b} meter.', 'Pohon kelapa tingginya {a} kali pohon mangga.', 'Berapa meter tinggi pohon kelapa?'], 'meter', 'pohon', 'pohon mangga', [2, 4], [2, 6]),
  k('pb-balok', 'perbandingan', ['Menara {nama} memakai {b} balok.', 'Menara {nama2} memakai {a} kali balok itu.', 'Berapa balok di menara {nama2}?'], 'balok', 'menara', 'menara {nama}', [2, 8]),
  k('pb-tepung', 'perbandingan', ['Kue kecil perlu {b} sendok tepung.', 'Kue besar perlu {a} kali tepung itu.', 'Berapa sendok untuk kue besar?'], 'sendok', 'kue', 'kue kecil', [2, 5], [2, 6]),

  k('jm-pensil', 'jumlah', ['Ada {a} pensil merah.', 'Ada {b} pensil biru.', 'Berapa pensil semuanya?'], 'pensil', 'kotak', 'pensil'),
  k('jm-baca', 'jumlah', ['{nama} membaca {a} buku.', 'Lalu {nama} membaca {b} buku lagi.', 'Berapa buku yang sudah dibaca?'], 'buku', 'rak', 'buku'),
  k('jm-kue', 'jumlah', ['Di meja ada {a} kue cokelat.', 'Ada juga {b} kue keju.', 'Berapa kue di meja itu?'], 'kue', 'meja', 'kue'),
  k('jm-layang', 'jumlah', ['Ada {a} anak bermain layang-layang.', 'Lalu {b} anak ikut bermain.', 'Berapa anak yang bermain sekarang?'], 'anak', 'layang-layang', 'anak'),
  k('jm-kotak', 'jumlah', ['Kotak merah berisi {a} kelereng.', 'Kotak biru berisi {b} kelereng.', 'Berapa kelereng di semua kotak?'], 'kelereng', 'kotak', 'kotak', [2, 10], [2, 10], true),
  k('jm-kursi', 'jumlah', ['Baris depan ada {a} kursi.', 'Baris belakang ada {b} kursi.', 'Berapa kursi semuanya?'], 'kursi', 'baris', 'baris', [2, 10], [2, 10], true),
];

export const NAMA_CERITA = ['Aisyah', 'Umar', 'Fatimah', 'Hasan', 'Zahra', 'Yusuf', 'Maryam', 'Bilal', 'Rani', 'Dimas'];
