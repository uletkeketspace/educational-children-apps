import type { Soal } from './tipe';

export const jawabanSoal = (s: Soal): number =>
  s.bentuk === 'hasil' ? s.a * s.b : s.bentuk === 'misteri' ? s.b : s.bentuk === 'tambah' ? s.a + s.b : s.a / s.b;

/** Kunci keluarga fakta, mis. 6-7-42. Faktor kecil dulu agar 6×7 dan 7×6 satu keluarga. */
export const kunciFakta = (a: number, b: number) => `${Math.min(a, b)}-${Math.max(a, b)}-${a * b}`;

/** Fakta yang dilatih sebuah soal, atau null untuk langkah antara. */
export function faktaSoal(s: Soal): { kunci: string; bentuk: 'kali' | 'bagi' } | null {
  if (s.bentuk === 'tambah') return null;
  if (s.bentuk === 'bagi') return { kunci: kunciFakta(s.b, s.a / s.b), bentuk: 'bagi' };
  return { kunci: kunciFakta(s.a, s.b), bentuk: 'kali' };
}

/** Semua fakta 1–10. */
export const SEMUA_FAKTA = Array.from({ length: 100 }, (_, i) => {
  const a = Math.floor(i / 10) + 1, b = (i % 10) + 1;
  return { a, b, hasil: a * b };
});
