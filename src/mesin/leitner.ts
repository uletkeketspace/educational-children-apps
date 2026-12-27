import { BELAJAR } from '../config/learning';
import { bulat, kocok, type Acak } from './acak';
import { kunciFakta } from './fakta';
import { selisihHari, tambahHari } from './tanggal';
import type { Soal } from './tipe';

/** Satu keluarga fakta dalam jadwal. Bentuk kali dan bagi dicatat terpisah. */
export interface Jadwal {
  bentuk: 'kali' | 'bagi';
  /** Angka bab yang mengajarkan strateginya; soal dibuat dari sudut angka ini. */
  n: number;
  m: number;
  /** 1–5. */
  kotak: number;
  tempo: string;
  /** Hari terakhir naik dan turun, supaya kotak berubah paling banyak sekali sehari. */
  naik: string | null;
  turun: string | null;
}
export type DaftarJadwal = Record<string, Jadwal>;
export type HasilIngat = 'benar' | 'dibantu' | 'salah';

const HARI = BELAJAR.leitnerHari;
const jeda = (kotak: number) => HARI[kotak - 1]!;
export const kunciJadwal = (bentuk: 'kali' | 'bagi', a: number, b: number) => `${kunciFakta(a, b)}:${bentuk}`;

/** Bab angka → fakta yang strateginya diajarkan di sana. Bab lain (dasar, evaluasi) tidak punya. */
export function faktaBab(bab: string): { bentuk: 'kali' | 'bagi'; n: number } | null {
  const x = /^(kali|bagi)-(\d+)$/.exec(bab);
  return x ? { bentuk: x[1] as 'kali' | 'bagi', n: Number(x[2]) } : null;
}

/**
 * Memasukkan fakta satu bab setelah strateginya diajarkan. Yang sudah terjadwal tidak disentuh.
 * Masuk bertahap (6 per hari) dan yang pernah salah lebih dulu, supaya besok tidak langsung menumpuk.
 */
export function masukkanBab(j: DaftarJadwal, bab: string, hari: string, pernahSalah: (kunci: string) => boolean = () => false): DaftarJadwal {
  const f = faktaBab(bab);
  if (!f) return j;
  const mudah = (m: number) => m === 1 || m === 10;
  const baru = Array.from({ length: 10 }, (_, i) => i + 1)
    .filter((m) => !(kunciJadwal(f.bentuk, f.n, m) in j))
    .sort((a, b) => Number(pernahSalah(kunciJadwal(f.bentuk, f.n, b))) - Number(pernahSalah(kunciJadwal(f.bentuk, f.n, a))) || Number(mudah(a)) - Number(mudah(b)) || a - b);
  const hasil = { ...j };
  baru.forEach((m, i) => {
    hasil[kunciJadwal(f.bentuk, f.n, m)] = { ...f, m, kotak: 1, tempo: tambahHari(hari, jeda(1) + Math.floor(i / BELAJAR.pemanasan.maks)), naik: null, turun: null };
  });
  return hasil;
}

/**
 * Benar naik satu kotak, tetapi hanya bila memang sudah jatuh tempo: menjawab lagi di hari berikutnya
 * belum membuktikan ingatan bertahan 14 hari. Dengan bantuan tetap. Salah turun satu kotak.
 */
export function nilaiIngatan(x: Jadwal, hasil: HasilIngat, hari: string): Jadwal {
  const tempo = x.tempo <= hari;
  if (hasil === 'salah') {
    const kotak = x.turun === hari ? x.kotak : Math.max(1, x.kotak - 1);
    return { ...x, kotak, turun: hari, tempo: tambahHari(hari, jeda(kotak)) };
  }
  // Sudah salah hari ini: jawaban ulang tidak menaikkan kotaknya lagi.
  if (!tempo || x.turun === hari || x.naik === hari) return x;
  if (hasil === 'dibantu') return { ...x, tempo: tambahHari(hari, jeda(x.kotak)) };
  const kotak = Math.min(HARI.length, x.kotak + 1);
  return { ...x, kotak, naik: hari, tempo: tambahHari(hari, jeda(kotak)) };
}

export const jatuhTempo = (j: DaftarJadwal, hari: string) => Object.keys(j).filter((k) => j[k]!.tempo <= hari);

/**
 * Kunci untuk pemanasan hari ini: paling banyak 6, tidak peduli berapa lama absen.
 * Yang ingatannya paling lemah dulu (kotak rendah), lalu yang paling lama lewat.
 * Bila yang jatuh tempo kurang dari 4, ditambah fakta yang paling dekat temponya.
 */
export function pilihPemanasan(j: DaftarJadwal, hari: string): string[] {
  const { min, maks } = BELAJAR.pemanasan;
  const urut = (a: string, b: string) => j[a]!.kotak - j[b]!.kotak || selisihHari(j[b]!.tempo, j[a]!.tempo) || a.localeCompare(b);
  const tempo = jatuhTempo(j, hari).sort(urut).slice(0, maks);
  if (!tempo.length) return [];
  const tambahan = Object.keys(j).filter((k) => !tempo.includes(k)).sort((a, b) => selisihHari(j[b]!.tempo, j[a]!.tempo) || urut(a, b));
  return [...tempo, ...tambahan.slice(0, Math.max(0, min - tempo.length))];
}

/** Soal untuk satu fakta. `ulang` memberi bentuk yang berbeda dari soal pertamanya. */
export function soalIngatan(x: Jadwal, r: Acak, ulang = false): Soal {
  const { n, m } = x;
  if (x.bentuk === 'bagi') return { bentuk: 'bagi', a: n * m, b: n };
  const bentuk: Soal[] = [{ bentuk: 'hasil', a: n, b: m }, { bentuk: 'hasil', a: m, b: n }, { bentuk: 'misteri', a: n, b: m }];
  const i = bulat(r, 0, 2);
  return bentuk[ulang ? (i + (n === m && i === 0 ? 2 : 1)) % 3 : i]!;
}

export interface SoalPemanasan { kunci: string; ulang: boolean }
/** Disimpan di profil setiap soal, supaya muat ulang tidak mengulang dari awal. */
export interface Pemanasan {
  hari: string;
  benih: number;
  /** Seluruh urutan soal, termasuk yang disisipkan karena salah. */
  daftar: SoalPemanasan[];
  ke: number;
  salah: string[];
}
export const susunPemanasan = (j: DaftarJadwal, hari: string, benih: number, r: Acak): Pemanasan =>
  ({ hari, benih, daftar: kocok(r, pilihPemanasan(j, hari)).map((kunci) => ({ kunci, ulang: false })), ke: 0, salah: [] });
export const pemanasanUsai = (p: Pemanasan) => p.ke >= p.daftar.length;

/**
 * Maju satu soal. Yang salah muncul sekali lagi setelah 2 soal lain; bila sisanya kurang,
 * fakta yang tadi sudah benar disisipkan supaya jawabannya tidak sekadar digemakan.
 */
export function majuPemanasan(p: Pemanasan, hasil: HasilIngat): Pemanasan {
  const kini = p.daftar[p.ke]!, daftar = [...p.daftar], salah = hasil === 'salah' ? [...new Set([...p.salah, kini.kunci])] : p.salah;
  if (hasil === 'salah' && !kini.ulang) {
    const sela = BELAJAR.pemanasan.selaUlang, sisa = daftar.length - p.ke - 1;
    const benar = [...new Set(daftar.slice(0, p.ke).map((d) => d.kunci))].filter((k) => !salah.includes(k));
    if (sisa < sela) daftar.push(...benar.slice(0, sela - sisa).map((kunci) => ({ kunci, ulang: true })));
    daftar.splice(p.ke + 1 + sela, 0, { kunci: kini.kunci, ulang: true });
  }
  return { ...p, daftar, ke: p.ke + 1, salah };
}

/**
 * Jam perangkat bisa mundur. Mundur satu hari (pindah zona waktu): hari tertinggi tetap dipakai.
 * Mundur lebih jauh berarti jam sebelumnya keliru: semua tanggal digeser, bukan dibiarkan jatuh tempo di tahun depan.
 */
export function samakanJadwal(j: DaftarJadwal, terakhir: string | null, kini: string): { jadwal: DaftarJadwal; hari: string } {
  const n = terakhir === null ? 0 : selisihHari(terakhir, kini);
  if (n >= 0) return { jadwal: j, hari: kini };
  if (n === -1) return { jadwal: j, hari: terakhir! };
  const g = (t: string | null) => (t === null ? null : tambahHari(t, n));
  return { hari: kini, jadwal: Object.fromEntries(Object.entries(j).map(([k, x]) => [k, { ...x, tempo: g(x.tempo)!, naik: g(x.naik), turun: g(x.turun) }])) };
}
