/** Urutan peta. Ubah urutan di sini tanpa menyentuh kode lain. */
export type JenisLevel = 'dasar' | 'lihat' | 'gambar' | 'trik' | 'cerita' | 'gerbang' | 'evaluasi';
export interface Simpul {
  id: string;
  jenis: 'bab' | 'evaluasi';
  dunia: 1 | 2 | 3;
  judul: string;
  tanda: string;
  level: JenisLevel[];
  /** Keterampilan yang diajarkan dan yang harus sudah ada. Diperiksa oleh test. */
  mengajarkan: string[];
  prasyarat: string[];
}

const LIMA: JenisLevel[] = ['lihat', 'gambar', 'trik', 'cerita', 'gerbang'];
const TIGA: JenisLevel[] = ['lihat', 'cerita', 'gerbang'];
const DASAR: JenisLevel[] = ['dasar', 'dasar', 'dasar', 'dasar', 'dasar', 'gerbang'];

const kali = (n: number, prasyarat: string[], mengajarkan: string[] = []): Simpul => ({
  id: `kali-${n}`, jenis: 'bab', dunia: 1, judul: `Bab ×${n}`, tanda: `×${n}`,
  level: n === 1 ? TIGA : LIMA,
  mengajarkan: [`kali-${n}`, ...mengajarkan], prasyarat: ['arti-kali', ...prasyarat],
});
const bagi = (n: number, prasyarat: string[]): Simpul => ({
  id: `bagi-${n}`, jenis: 'bab', dunia: 2, judul: `Bab ÷${n}`, tanda: `÷${n}`,
  level: n === 1 ? TIGA : LIMA,
  mengajarkan: [`bagi-${n}`], prasyarat: ['arti-bagi', `kali-${n}`, ...prasyarat],
});

export const SIMPUL: Simpul[] = [
  { id: 'dasar-kali', jenis: 'bab', dunia: 1, judul: 'Dasar Perkalian', tanda: '×', level: DASAR,
    mengajarkan: ['arti-kali', 'tukar'], prasyarat: [] },
  kali(1, [], ['kali-0']),
  kali(2, []),
  kali(3, ['kali-2']),
  // Menggandakan 12, 14, 16, 18, 20 tidak tercakup di bab ×2; bab ini mengajarkannya sendiri.
  kali(4, ['kali-2', 'tukar'], ['gandakan-belasan']),
  kali(5, []),
  kali(6, ['kali-5']),
  kali(7, ['kali-5', 'kali-2']),
  kali(8, ['kali-4', 'gandakan-belasan']),
  // ×9 memakai ×10: Level 1 wajib dibuka dengan "jembatan 10".
  kali(9, ['jembatan-10'], ['jembatan-10']),
  kali(10, []),
  { id: 'evaluasi-kali', jenis: 'evaluasi', dunia: 1, judul: 'Gerbang Lembah', tanda: '★', level: ['evaluasi'],
    mengajarkan: [], prasyarat: ['kali-10'] },

  { id: 'dasar-bagi', jenis: 'bab', dunia: 2, judul: 'Dasar Pembagian', tanda: '÷', level: DASAR,
    mengajarkan: ['arti-bagi', 'keluarga-fakta'], prasyarat: ['arti-kali'] },
  bagi(1, []), bagi(2, []), bagi(3, []), bagi(4, ['bagi-2']), bagi(5, []),
  bagi(6, []), bagi(7, []), bagi(8, ['bagi-4']), bagi(9, []), bagi(10, []),
  { id: 'evaluasi-bagi', jenis: 'evaluasi', dunia: 2, judul: 'Gerbang Pulau', tanda: '★', level: ['evaluasi'],
    mengajarkan: [], prasyarat: ['bagi-10'] },
  { id: 'evaluasi-akhir', jenis: 'evaluasi', dunia: 3, judul: 'Puncak', tanda: '★', level: ['evaluasi'],
    mengajarkan: [], prasyarat: ['kali-10', 'bagi-10'] },
];

export const NAMA_DUNIA: Record<1 | 2 | 3, string> = {
  1: 'Lembah Perkalian', 2: 'Pulau Pembagian', 3: 'Puncak',
};
export const NAMA_LEVEL: Record<JenisLevel, string> = {
  dasar: 'Dasar', lihat: 'Lihat', gambar: 'Gambar', trik: 'Trik Lipat',
  cerita: 'Cerita', gerbang: 'Gerbang', evaluasi: 'Gerbang besar',
};
export const idLevel = (simpul: string, nomor: number) => `${simpul}.${nomor}`;
export const SEMUA_LEVEL = SIMPUL.flatMap((s) =>
  s.level.map((jenis, i) => ({ id: idLevel(s.id, i + 1), simpul: s, nomor: i + 1, jenis })));
