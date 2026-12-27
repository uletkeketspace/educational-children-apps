import { ISI_BAB } from '../../content/bab';
import { SEMUA_LEVEL, SIMPUL, idLevel } from '../../content/urutan-bab';
import { faktaSoal } from './fakta';
import { buatAcak } from './acak';
import { jatuhTempo, majuPemanasan, masukkanBab, nilaiIngatan, pemanasanUsai, samakanJadwal, susunPemanasan, type DaftarJadwal, type HasilIngat, type Pemanasan } from './leitner';
import { tanggalLokal } from './tanggal';
import type { JenisSalah } from './salah';
import type { Sesi } from './langkah-level';
import type { Soal, Trik } from './tipe';

export interface Tokoh { jenis: 'putri' | 'putra'; baju: number; kulit: number }
export interface CatatanFakta {
  benar: number; bantuan: number; salah: number;
  /** Untuk ringkasan orang tua saja. Tidak pernah dipakai menilai. */
  msTerakhir: number;
  jenisSalah: Partial<Record<JenisSalah, number>>;
  terakhir: string;
}
export interface Profil {
  id: string;
  versi: 2;
  nama: string;
  tokoh: Tokoh;
  dibuat: string;
  /** id level → tanggal lokal pertama kali selesai. */
  selesai: Record<string, string>;
  /** Sesi yang belum tuntas per level, supaya pindah level tidak menghapus kemajuan. */
  sesi: Record<string, Sesi>;
  /** Level yang sedang dimainkan saat aplikasi ditutup. */
  aktif: string | null;
  /** `6-7-42:kali` → catatan. */
  fakta: Record<string, CatatanFakta>;
  refleksi: { level: string; trik: Trik; tanggal: string }[];
  /** Jadwal Leitner; berisi hanya fakta yang strateginya sudah diajarkan. */
  jadwal: DaftarJadwal;
  /** Hari belajar terakhir, untuk mengenali jam yang mundur. */
  hariTerakhir: string | null;
  pemanasan: Pemanasan | null;
}

export const rapikanNama = (s: string) => s.replace(/[^\p{L}\p{M} ]/gu, '').replace(/\s+/g, ' ').trimStart().slice(0, 12);
export const namaSah = (s: string) => /^[\p{L}\p{M}]+( [\p{L}\p{M}]+)*$/u.test(s.trim()) && s.trim().length <= 12;

const gerbangId = (bab: string) => {
  const s = SIMPUL.find((x) => x.id === bab)!;
  return idLevel(bab, s.level.length);
};
/** Lulus Gerbang membuka bab berikutnya walau level pengajaran belum dikunjungi. */
export const babSelesai = (p: Profil, bab: string) => gerbangId(bab) in p.selesai;

export type StatusLevel = 'selesai' | 'terbuka' | 'terkunci' | 'belum-ada';
export function statusBab(p: Profil, bab: string, babUji: string | null): StatusLevel {
  if (!(bab in ISI_BAB)) return 'belum-ada';
  if (babSelesai(p, bab)) return 'selesai';
  if (bab === babUji) return 'terbuka';
  const i = SIMPUL.findIndex((s) => s.id === bab);
  return SIMPUL.slice(0, i).every((s) => babSelesai(p, s.id)) ? 'terbuka' : 'terkunci';
}
export function statusLevel(p: Profil, level: string, babUji: string | null): StatusLevel {
  const l = SEMUA_LEVEL.find((x) => x.id === level);
  if (!l) return 'belum-ada';
  const bab = statusBab(p, l.simpul.id, babUji);
  if (level in p.selesai) return 'selesai';
  if (bab === 'belum-ada' || bab === 'terkunci') return bab;
  if (bab === 'selesai' || l.nomor === 1 || l.jenis === 'gerbang') return 'terbuka';
  return idLevel(l.simpul.id, l.nomor - 1) in p.selesai ? 'terbuka' : 'terkunci';
}
/** Bangunan yang berdiri di kampung sebuah bab. Lulus Gerbang membuka semuanya. */
export const bangunanBerdiri = (p: Profil, bab: string) => {
  const s = SIMPUL.find((x) => x.id === bab)!;
  return babSelesai(p, bab) ? s.level.length : s.level.filter((_, i) => idLevel(bab, i + 1) in p.selesai).length;
};
/** Level terbuka pertama yang belum selesai. */
export const levelBerikut = (p: Profil, babUji: string | null): string | null =>
  SEMUA_LEVEL.find((l) => statusLevel(p, l.id, babUji) === 'terbuka')?.id ?? null;

export function catatJawaban(p: Profil, soal: Soal, hasil: { salah: JenisSalah[]; dibantu: boolean; ms: number }): Profil {
  const f = faktaSoal(soal);
  if (!f) return p;
  const kunci = `${f.kunci}:${f.bentuk}`;
  const lama = p.fakta[kunci] ?? { benar: 0, bantuan: 0, salah: 0, msTerakhir: 0, jenisSalah: {}, terakhir: '' };
  const jenisSalah = { ...lama.jenisSalah };
  for (const j of hasil.salah) jenisSalah[j] = (jenisSalah[j] ?? 0) + 1;
  const mandiri = hasil.salah.length === 0 && !hasil.dibantu;
  return { ...p, fakta: { ...p.fakta, [kunci]: {
    benar: lama.benar + (mandiri ? 1 : 0),
    bantuan: lama.bantuan + (hasil.dibantu ? 1 : 0),
    salah: lama.salah + hasil.salah.length,
    msTerakhir: Math.round(hasil.ms), jenisSalah, terakhir: tanggalLokal(),
  } } };
}

export const profilBaru = (id: string, nama: string, tokoh: Tokoh, dibuat: string): Profil =>
  ({ id, versi: 2, nama, tokoh, dibuat, selesai: {}, sesi: {}, aktif: null, fakta: {}, refleksi: [], jadwal: {}, hariTerakhir: null, pemanasan: null });

/** Level yang menandai strategi sebuah bab sudah diajarkan. Bab ×1/÷1 tidak punya Trik Lipat. */
const mengajarkanStrategi = (level: string): string | null => {
  const l = SEMUA_LEVEL.find((x) => x.id === level);
  if (!l) return null;
  const penanda = l.simpul.level.includes('trik') ? 'trik' : 'lihat';
  return l.jenis === penanda || l.jenis === 'gerbang' ? l.simpul.id : null;
};
const masukkan = (p: Profil, level: string, hari: string): Profil => {
  const bab = mengajarkanStrategi(level);
  return bab ? { ...p, jadwal: masukkanBab(p.jadwal, bab, hari, (k) => (p.fakta[k]?.salah ?? 0) > 0) } : p;
};

/** Profil Fase 1 mendapat jadwal dari level yang sudah selesai, dihitung sejak tanggal selesainya. */
export function mutakhirkan(x: Omit<Profil, 'versi' | 'jadwal' | 'hariTerakhir' | 'pemanasan'> & { versi: number }): Profil {
  if (x.versi >= 2) return x as Profil;
  const p: Profil = { ...x, versi: 2, jadwal: {}, hariTerakhir: null, pemanasan: null };
  return Object.entries(p.selesai).sort((a, b) => a[1].localeCompare(b[1])).reduce((q, [level, hari]) => masukkan(q, level, hari), p);
}

/** Hari belajar menurut profil ini; aman terhadap jam yang mundur. */
export function samakanHari(p: Profil, kini = tanggalLokal()): Profil {
  const { jadwal, hari } = samakanJadwal(p.jadwal, p.hariTerakhir, kini);
  return hari === p.hariTerakhir && jadwal === p.jadwal ? p : { ...p, jadwal, hariTerakhir: hari };
}

export function selesaikanLevel(p0: Profil, level: string, kini = tanggalLokal()): Profil {
  const p = samakanHari(p0, kini), hari = p.hariTerakhir!, { [level]: _, ...sesi } = p.sesi;
  return masukkan({ ...p, aktif: null, sesi, selesai: { ...p.selesai, [level]: p.selesai[level] ?? hari } }, level, hari);
}

/** Memperbarui jadwal dari satu jawaban ingatan. Fakta yang belum diajarkan diabaikan. */
export function ingat(p0: Profil, soal: Soal, hasil: HasilIngat, kini = tanggalLokal()): Profil {
  const p = samakanHari(p0, kini), f = faktaSoal(soal), kunci = f && `${f.kunci}:${f.bentuk}`, x = kunci ? p.jadwal[kunci] : undefined;
  return x ? { ...p, jadwal: { ...p.jadwal, [kunci!]: nilaiIngatan(x, hasil, p.hariTerakhir!) } } : p;
}

/** Menyiapkan pemanasan hari ini. `pemanasan` tetap null bila belum ada yang jatuh tempo. */
export function siapkanPemanasan(p0: Profil, kini = tanggalLokal(), benih = Date.now() >>> 0): Profil {
  const p = samakanHari(p0, kini), hari = p.hariTerakhir!;
  if (p.pemanasan?.hari === hari) return p;
  if (!jatuhTempo(p.jadwal, hari).length) return { ...p, pemanasan: null };
  return { ...p, pemanasan: susunPemanasan(p.jadwal, hari, benih, buatAcak(benih)) };
}
export const perluPemanasan = (p: Profil, kini = tanggalLokal()): boolean => {
  const q = siapkanPemanasan(p, kini);
  return !!q.pemanasan && !pemanasanUsai(q.pemanasan);
};
export function jawabPemanasan(p: Profil, soal: Soal, hasil: HasilIngat, kini = tanggalLokal()): Profil {
  const q = ingat(p, soal, hasil, kini);
  return q.pemanasan ? { ...q, pemanasan: majuPemanasan(q.pemanasan, hasil) } : q;
}
