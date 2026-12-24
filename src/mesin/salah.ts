import { jawabanSoal } from './fakta';
import type { Soal } from './tipe';

export type JenisSalah = 'menjumlah' | 'meleset' | 'salah-operasi' | 'lainnya';

/**
 * Mengenali pola salah. Bila satu angka cocok dengan dua pola (4×2 → 6),
 * "menjumlah" didahulukan karena tanggapannya memperlihatkan kedua gambar.
 */
export function kenaliSalah(s: Soal, jawab: number): JenisSalah | null {
  const benar = jawabanSoal(s);
  if (jawab === benar) return null;
  const { a, b } = s;
  switch (s.bentuk) {
    case 'hasil':
      if (jawab === a + b) return 'menjumlah';
      // 6×7: 35/49 = satu kelompok, 36/48 = satu benda di setiap kelompok.
      if ([benar - a, benar + a, benar - b, benar + b].includes(jawab)) return 'meleset';
      if (jawab === Math.abs(a - b)) return 'salah-operasi';
      return 'lainnya';
    case 'misteri': {
      const hasil = a * b;
      // 4 × ▢ = 20 dijawab 16 (20−4) atau 24 (20+4): dibaca sebagai tambah.
      if (jawab === hasil - a || jawab === hasil + a) return 'menjumlah';
      if (jawab === hasil * a) return 'salah-operasi';
      if (Math.abs(jawab - benar) === 1) return 'meleset';
      return 'lainnya';
    }
    case 'bagi':
      if (jawab === a - b || jawab === a * b || jawab === a + b) return 'salah-operasi';
      if (Math.abs(jawab - benar) === 1) return 'meleset';
      return 'lainnya';
    case 'tambah':
      return 'lainnya';
  }
}
