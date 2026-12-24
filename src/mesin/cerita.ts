import { NAMA_CERITA, TEMPLAT, type Struktur, type TemplatCerita } from '../../content/templat-cerita';
import { buatAcak, bulat, pilih } from './acak';
import type { Soal } from './tipe';

export interface Cerita {
  templat: TemplatCerita;
  a: number;
  b: number;
  kalimat: string[];
  wadah: string;
  jawaban: number;
  satuan: string;
  soal: Soal;
}

/** Pasangan nama tetap (bukan acak bebas) supaya semua kalimat cerita bisa direkam. */
export const pasanganNama = (i: number): [string, string] => [NAMA_CERITA[i]!, NAMA_CERITA[(i + 1) % NAMA_CERITA.length]!];
export const isiKalimat = (s: string, a: number, b: number, [nama, nama2]: [string, string]) => s
  .replaceAll('{nama2}', nama2).replaceAll('{nama}', nama).replaceAll('{a}', String(a)).replaceAll('{b}', String(b));

export function buatCerita(struktur: Struktur, a: number, b: number, benih: number, idTemplat?: string): Cerita {
  const r = buatAcak(benih);
  const cocok = TEMPLAT.filter((t) => t.struktur === struktur && a >= t.a[0] && a <= t.a[1] && b >= t.b[0] && b <= t.b[1]);
  const templat = TEMPLAT.find((t) => t.id === idTemplat) ?? (cocok.length ? pilih(r, cocok) : undefined);
  if (!templat) throw new Error(`Tidak ada templat ${struktur} untuk ${a}, ${b}`);
  const nama = pasanganNama(bulat(r, 0, NAMA_CERITA.length - 1));
  const isi = (s: string) => isiKalimat(s, a, b, nama);
  const tambah = struktur === 'jumlah';
  return {
    templat, a, b, kalimat: templat.teks.map(isi), wadah: isi(templat.wadah),
    jawaban: tambah ? a + b : a * b, satuan: templat.satuan,
    soal: { bentuk: tambah ? 'tambah' : 'hasil', a, b },
  };
}

/** Susunan batang yang dibuat anak. Bagian dan total berisi angka atau '?'. */
export type Kepingan = number | '?';
export interface Batang {
  segmen: number;
  bagian: (Kepingan | null)[];
  total: Kepingan | null;
}
export const batangKosong = (s: Struktur): Batang =>
  s === 'jumlah' ? { segmen: 2, bagian: [null, null], total: null } : { segmen: 1, bagian: [null], total: null };

export function batangBenar(c: Cerita): Batang {
  return c.templat.struktur === 'jumlah'
    ? { segmen: 2, bagian: [c.a, c.b], total: '?' }
    : { segmen: c.a, bagian: [c.b], total: '?' };
}
export const nilaiBatang = (b: Batang, s: Struktur): number =>
  s === 'jumlah' ? b.bagian.reduce<number>((n, x) => n + (typeof x === 'number' ? x : 0), 0)
    : b.segmen * (typeof b.bagian[0] === 'number' ? b.bagian[0] : 0);

export type SalahBatang = 'belum-lengkap' | 'segmen' | 'isi' | 'tanya';
export function periksaBatang(b: Batang, c: Cerita): SalahBatang | null {
  if (b.bagian.includes(null) || b.total === null) return 'belum-lengkap';
  if (b.total !== '?') return 'tanya';
  if (c.templat.struktur === 'jumlah') {
    // Urutan dua bagian tidak mengubah cerita.
    const isi = [...b.bagian].map(String).sort().join();
    return isi === [c.a, c.b].map(String).sort().join() ? null : 'isi';
  }
  if (b.segmen !== c.a) return 'segmen';
  return b.bagian[0] === c.b ? null : 'isi';
}
