import { ISI_BAB } from '../../content/bab';
import { BELAJAR } from '../config/learning';
import { benihDari } from './acak';
import { jawabanSoal } from './fakta';
import type { Langkah, Soal } from './tipe';

export interface Sesi {
  level: string;
  benih: number;
  langkah: number;
  /** Hasil soal bernilai: id langkah → benar. */
  hasil: Record<string, boolean>;
  /** Banyak putaran Jalan Pintas Kertas yang sudah dibuka. */
  putaran: number;
}
export const sesiBaru = (level: string, benih: number): Sesi => ({ level, benih, langkah: 0, hasil: {}, putaran: 0 });

export function dasarLevel(level: string): Langkah[] {
  const [bab, no] = level.split('.');
  const langkah = ISI_BAB[bab!]?.[Number(no) - 1];
  if (!langkah) throw new Error(`Level ${level} belum punya isi`);
  return langkah;
}

/** Faktor yang bukan 4, 4, dst: bagian yang dilipat pada peragaan. */
const angkaLipat = (s: Soal) => (s.bentuk === 'hasil' && s.b === 4 && s.a !== 4 ? s.a : s.b);

/** Bentuk lain dari soal yang sama; berganti tiap putaran. */
export function bentukLain(s: Soal, putaran: number): Soal {
  if (s.bentuk !== 'hasil' && s.bentuk !== 'misteri') return s;
  const n = angkaLipat(s);
  const pilihan: Soal[] = [
    { bentuk: 'misteri', a: 4, b: n }, { bentuk: 'hasil', a: n, b: 4 }, { bentuk: 'hasil', a: 4, b: n },
  ];
  const beda = pilihan.filter((p) => p.bentuk !== s.bentuk || p.a !== s.a);
  return beda[(putaran - 1) % beda.length]!;
}

/** Pelajaran singkat hanya untuk yang salah: peragakan ulang, lalu tanya dengan bentuk lain. */
function jalanPintas(asal: Langkah, putaran: number): Langkah[] {
  const id = `p${putaran}-${asal.id}`;
  const lipat = (kolom: number): Langkah => ({
    id: `${id}-ajar`, tipe: 'manipulasi', ucap: 'pintas.lipat', beres: 'pintas.lipat.beres',
    kegiatan: { jenis: 'buka-lipatan', kolom, benda: 'kue', angka: false },
    bantuan: ['k4.1.lipat.b1', 'k4.1.lipat.b2', 'k4.1.lipat.b3'],
  });
  if (asal.tipe === 'isi-jawaban') {
    return [lipat(angkaLipat(asal.soal)), {
      id, nilai: true, tipe: 'isi-jawaban', ucap: 'pintas.soal', adegan: { jenis: 'potret' }, soal: bentukLain(asal.soal, putaran),
    }];
  }
  if (asal.tipe === 'cerita-batang') {
    const { templat: _, ...sisa } = asal;
    return [lipat(asal.b), { ...sisa, id, ucap: 'pintas.cerita' }];
  }
  if (asal.tipe === 'manipulasi' && asal.kegiatan.jenis === 'atur-susunan') {
    return [
      { id: `${id}-ajar`, tipe: 'manipulasi', ucap: 'pintas.potong', beres: 'k4.2.potong.beres',
        kegiatan: { jenis: 'potong', baris: asal.kegiatan.baris, kolom: asal.kegiatan.kolom, tujuan: 2, benda: 'kue' },
        bantuan: ['k4.2.potong.b1', 'k4.2.potong.b2', 'k4.2.potong.b3'] },
      { ...asal, id, ucap: 'gerbang.gambar' },
    ];
  }
  return [{ ...asal, id }];
}

/** Id soal asal dari id Jalan Pintas (p2-g3 → g3). */
const asalId = (id: string) => id.replace(/^p\d+-/, '');

/** Soal yang belum pernah benar di putaran mana pun. */
export function belumBenar(sesi: Sesi): Langkah[] {
  const benar = new Set(Object.entries(sesi.hasil).filter(([, v]) => v).map(([id]) => asalId(id)));
  return dasarLevel(sesi.level).filter((l) => l.nilai && !benar.has(l.id));
}

/**
 * Langkah level sepenuhnya ditentukan oleh sesi, sehingga muat ulang selalu kembali ke tempat yang sama.
 * Putaran Jalan Pintas memakai daftar yang salah pada saat putaran itu dibuka.
 */
export function langkahLevel(sesi: Sesi): Langkah[] {
  const semua = [...dasarLevel(sesi.level)];
  for (let p = 1; p <= sesi.putaran; p++) {
    const sebelum: Sesi = { ...sesi, hasil: Object.fromEntries(Object.entries(sesi.hasil).filter(([id]) => {
      const m = /^p(\d+)-/.exec(id);
      return !m || Number(m[1]) < p;
    })) };
    for (const l of belumBenar(sebelum)) semua.push(...jalanPintas(l, p));
  }
  return semua;
}

export const benihLangkah = (sesi: Sesi, id: string) => (sesi.benih ^ benihDari(id)) >>> 0;

export type HasilGerbang = 'lanjut' | 'pintas' | 'lulus';
/** Dipanggil saat semua langkah yang ada sudah dilewati. */
export function nilaiLevel(sesi: Sesi): HasilGerbang {
  const dinilai = dasarLevel(sesi.level).filter((l) => l.nilai).length;
  if (dinilai === 0) return 'lulus';
  const batas = Math.ceil((dinilai * BELAJAR.gerbang.lulus) / BELAJAR.gerbang.jumlah);
  return dinilai - belumBenar(sesi).length >= batas ? 'lulus' : 'pintas';
}

/** Teks soal untuk dibaca mata; ▢ dibuat sebagai kotak di UI. */
export function teksSoal(s: Soal): string {
  const h = jawabanSoal(s);
  switch (s.bentuk) {
    case 'hasil': return `${s.a} × ${s.b} = ▢`;
    case 'misteri': return `${s.a} × ▢ = ${s.a * h}`;
    case 'tambah': return `${s.a} + ${s.b} = ▢`;
    case 'bagi': return `${s.a} ÷ ${s.b} = ▢`;
  }
}
