import { describe, expect, it } from 'vitest';
import { spawnSync } from 'node:child_process';
import { buatAcak } from '../../src/mesin/acak';
import { jawabanSoal, kunciFakta } from '../../src/mesin/fakta';
import { ingat, jawabPemanasan, mutakhirkan, perluPemanasan, profilBaru, samakanHari, selesaikanLevel, siapkanPemanasan, type Profil } from '../../src/mesin/kemajuan';
import { dasarLevel } from '../../src/mesin/langkah-level';
import { majuPemanasan, masukkanBab, nilaiIngatan, pemanasanUsai, pilihPemanasan, soalIngatan, susunPemanasan, type Jadwal } from '../../src/mesin/leitner';
import { selisihHari, tambahHari, tanggalLokal } from '../../src/mesin/tanggal';

const HARI = '2026-03-10';
const x = (o: Partial<Jadwal> = {}): Jadwal => ({ bentuk: 'kali', n: 4, m: 7, kotak: 2, tempo: HARI, naik: null, turun: null, ...o });
const profil = (): Profil => profilBaru('x', 'Naila', { jenis: 'putri', baju: 0, kulit: 0 }, '2026-01-01');

describe('Leitner', () => {
  it('benar pada temponya naik 1 → 5 dengan jeda 3, 7, 14, 30, lalu tetap di kotak 5', () => {
    let j = x({ kotak: 1 }), hari = HARI;
    for (const [kotak, jeda] of [[2, 3], [3, 7], [4, 14], [5, 30], [5, 30]] as const) {
      j = nilaiIngatan(j, 'benar', hari);
      expect([j.kotak, selisihHari(hari, j.tempo)]).toEqual([kotak, jeda]);
      hari = j.tempo;
    }
  });
  it('naik paling banyak sekali sehari', () => {
    const a = nilaiIngatan(x(), 'benar', HARI);
    expect(nilaiIngatan(a, 'benar', HARI)).toEqual(a);
  });
  it('benar sebelum tempo tidak menaikkan kotak dan tidak menunda jadwal', () => {
    const j = x({ kotak: 4, tempo: tambahHari(HARI, 9) });
    expect(nilaiIngatan(j, 'benar', HARI)).toEqual(j);
  });
  it('dengan bantuan kotaknya tetap', () => expect(nilaiIngatan(x({ kotak: 3 }), 'dibantu', HARI)).toMatchObject({ kotak: 3, tempo: tambahHari(HARI, 7) }));
  it('salah turun satu kotak, sekali sehari, tidak di bawah 1, dan tidak naik lagi hari itu', () => {
    const a = nilaiIngatan(x({ kotak: 4 }), 'salah', HARI);
    expect(a).toMatchObject({ kotak: 3, tempo: tambahHari(HARI, 7) });
    expect(nilaiIngatan(a, 'salah', HARI).kotak).toBe(3);
    expect(nilaiIngatan(a, 'benar', HARI).kotak).toBe(3);
    expect(nilaiIngatan(x({ kotak: 1 }), 'salah', HARI)).toMatchObject({ kotak: 1, tempo: tambahHari(HARI, 1) });
  });
});

describe('fakta masuk jadwal', () => {
  it('hanya setelah strateginya diajarkan, dan bentuk bagi tidak ikut masuk', () => {
    let p = profil();
    for (const n of [1, 2]) p = selesaikanLevel(p, `kali-4.${n}`, HARI);
    expect(p.jadwal).toEqual({});
    p = selesaikanLevel(p, 'kali-4.3', HARI);
    expect(Object.keys(p.jadwal)).toHaveLength(10);
    expect(Object.keys(p.jadwal).every((k) => k.endsWith(':kali'))).toBe(true);
  });
  it('lulus Gerbang lebih dulu juga menjadwalkan; mengulang level tidak mengatur ulang kotak', () => {
    let p = selesaikanLevel(profil(), 'kali-4.5', HARI);
    expect(Object.keys(p.jadwal)).toHaveLength(10);
    const besok = tambahHari(HARI, 1);
    p = ingat(p, { bentuk: 'hasil', a: 7, b: 4 }, 'benar', besok);
    expect(p.jadwal['4-7-28:kali']!.kotak).toBe(2);
    expect(selesaikanLevel(p, 'kali-4.3', besok).jadwal).toEqual(p.jadwal);
  });
  it('masuk bertahap: 6 besok, 4 lusa, yang pernah salah lebih dulu', () => {
    const j = masukkanBab({}, 'kali-4', HARI, (k) => k === '4-10-40:kali');
    const besok = Object.values(j).filter((f) => f.tempo === tambahHari(HARI, 1)).map((f) => f.m);
    expect(besok).toHaveLength(6);
    expect(besok).toContain(10);
    expect(Object.values(j).filter((f) => f.tempo === tambahHari(HARI, 2))).toHaveLength(4);
  });
  it('kali dan bagi dari keluarga yang sama punya catatan terpisah', () => {
    let p: Profil = { ...profil(), hariTerakhir: HARI, jadwal: { '4-7-28:kali': x(), '4-7-28:bagi': x({ bentuk: 'bagi' }) } };
    p = ingat(p, { bentuk: 'bagi', a: 28, b: 4 }, 'salah', HARI);
    expect([p.jadwal['4-7-28:kali']!.kotak, p.jadwal['4-7-28:bagi']!.kotak]).toEqual([2, 1]);
  });
  it('fakta yang belum diajarkan diabaikan', () => expect(ingat(profil(), { bentuk: 'hasil', a: 6, b: 7 }, 'salah', HARI).jadwal).toEqual({}));
  it('profil Fase 1 dimutakhirkan tanpa kehilangan kemajuan', () => {
    const { jadwal: _j, hariTerakhir: _h, pemanasan: _p, ...lama } = { ...profil(), selesai: { 'kali-4.1': '2026-01-01', 'kali-4.3': '2026-01-05' }, fakta: { '4-7-28:kali': { benar: 1, bantuan: 0, salah: 2, msTerakhir: 9, jenisSalah: {}, terakhir: '2026-01-05' } } };
    const p = mutakhirkan({ ...lama, versi: 1 });
    expect(p).toMatchObject({ ...lama, versi: 2 });
    expect(p.jadwal['4-7-28:kali']!.tempo).toBe('2026-01-06');
    expect(mutakhirkan(p)).toBe(p);
  });
});

describe('pemanasan', () => {
  const banyak = Object.assign({}, ...[4, 6, 7, 8].map((n) => masukkanBab({}, `kali-${n}`, HARI)));
  it('absen 60 hari: tetap 6 fakta, tidak ada yang turun atau hilang, dan hari yang sama tidak meminta lagi', () => {
    const kembali = tambahHari(HARI, 60);
    let p = siapkanPemanasan({ ...profil(), jadwal: banyak, hariTerakhir: HARI }, kembali, 1);
    expect(p.pemanasan!.daftar).toHaveLength(6);
    expect(p.jadwal).toEqual(banyak);
    while (!pemanasanUsai(p.pemanasan!)) p = jawabPemanasan(p, soalIngatan(p.jadwal[p.pemanasan!.daftar[p.pemanasan!.ke]!.kunci]!, buatAcak(1)), 'benar', kembali);
    expect(perluPemanasan(p, kembali)).toBe(false);
    expect(perluPemanasan(p, tambahHari(kembali, 1))).toBe(true);
  });
  it('dilewati bila tidak ada yang jatuh tempo; ditambah sampai 4 bila hanya sedikit', () => {
    const j = masukkanBab({}, 'kali-4', HARI);
    expect(pilihPemanasan(j, HARI)).toEqual([]);
    expect(perluPemanasan({ ...profil(), jadwal: j }, HARI)).toBe(false);
    const satu = { ...Object.fromEntries(Object.entries(j).map(([k, f]) => [k, { ...f, tempo: tambahHari(HARI, 5) }])), '4-7-28:kali': x() };
    expect(pilihPemanasan(satu, HARI)).toHaveLength(4);
    expect(pilihPemanasan(satu, HARI)[0]).toBe('4-7-28:kali');
  });
  it('yang paling lemah didahulukan', () => {
    const j = Object.fromEntries(Array.from({ length: 10 }, (_, i) => [`k${i}`, x({ kotak: i < 6 ? 4 : 1, tempo: i < 6 ? '2026-01-01' : HARI })]));
    expect(pilihPemanasan(j, HARI).slice(0, 4).sort()).toEqual(['k6', 'k7', 'k8', 'k9']);
  });
  it.each([0, 1, 2, 3, 4, 5])('salah di soal ke-%i muncul lagi setelah 2 soal lain, satu kali saja', (di) => {
    const j = masukkanBab({}, 'kali-4', HARI);
    let p = susunPemanasan(j, tambahHari(HARI, 1), 1, buatAcak(1));
    const kunci = p.daftar[di]!.kunci;
    for (let i = 0; i < di; i++) p = majuPemanasan(p, 'benar');
    p = majuPemanasan(p, 'salah');
    expect(p.daftar.slice(di + 1).findIndex((d) => d.kunci === kunci)).toBe(2);
    while (!pemanasanUsai(p)) p = majuPemanasan(p, 'salah');
    expect(p.daftar.filter((d) => d.kunci === kunci)).toHaveLength(2);
  });
  it('semua salah tetap berakhir dan tidak lebih dari 12 soal', () => {
    let p = susunPemanasan(banyak, tambahHari(HARI, 60), 3, buatAcak(3)), n = 0;
    while (!pemanasanUsai(p)) { p = majuPemanasan(p, 'salah'); n++; }
    expect(n).toBeLessThanOrEqual(12);
  });
  it('soal ulangan selalu berbeda bentuk dan tetap satu keluarga', () => {
    for (let n = 1; n <= 10; n++) for (let m = 1; m <= 10; m++) for (let b = 0; b < 12; b++) {
      const f = x({ n, m }), s = soalIngatan(f, buatAcak(b)), u = soalIngatan(f, buatAcak(b), true);
      expect(u).not.toEqual(s);
      for (const q of [s, u]) expect(kunciFakta(q.a, q.b)).toBe(kunciFakta(n, m));
    }
    expect(jawabanSoal(soalIngatan(x({ bentuk: 'bagi' }), buatAcak(1)))).toBe(7);
  });
});

describe('tanggal', () => {
  it('memakai tanggal lokal, dan pergantian tanggal membuka pemanasan', () => {
    expect(tanggalLokal(new Date(2026, 2, 10, 23, 59))).toBe('2026-03-10');
    expect(tanggalLokal(new Date(2026, 2, 11, 0, 1))).toBe('2026-03-11');
    const p = selesaikanLevel(profil(), 'kali-4.3', '2026-03-10');
    expect([perluPemanasan(p, '2026-03-10'), perluPemanasan(p, '2026-03-11')]).toEqual([false, true]);
  });
  it('pergantian bulan, tahun, dan kabisat', () => {
    expect([tambahHari('2026-12-31', 1), tambahHari('2028-02-28', 1), selisihHari('2026-03-07', '2026-03-09')]).toEqual(['2027-01-01', '2028-02-29', 2]);
  });
  it('saat yang sama memberi tanggal lokal masing-masing zona', () => {
    const di = (TZ: string) => spawnSync(process.execPath, ['-e', "const d=new Date('2026-03-10T17:30:00Z');console.log([d.getFullYear(),d.getMonth()+1,d.getDate()].join('-'))"], { env: { ...process.env, TZ } }).stdout.toString().trim();
    expect([di('Asia/Jakarta'), di('Europe/London')]).toEqual(['2026-3-11', '2026-3-10']);
  });
  it('pindah zona ke barat (mundur sehari) tidak memberi kenaikan kedua dan tidak menggeser jadwal', () => {
    const p = ingat({ ...profil(), hariTerakhir: HARI, jadwal: { '4-7-28:kali': x() } }, { bentuk: 'hasil', a: 4, b: 7 }, 'benar', HARI);
    const q = ingat(p, { bentuk: 'hasil', a: 4, b: 7 }, 'benar', tambahHari(HARI, -1));
    expect(q.jadwal).toEqual(p.jadwal);
    expect(q.hariTerakhir).toBe(HARI);
  });
  it('jam yang keliru setahun ke depan lalu dibetulkan tidak membekukan jadwal', () => {
    const keliru = tambahHari(HARI, 365);
    const p = ingat({ ...profil(), hariTerakhir: keliru, jadwal: { '4-7-28:kali': x({ tempo: keliru }) } }, { bentuk: 'hasil', a: 4, b: 7 }, 'benar', keliru);
    const q = samakanHari(p, HARI);
    expect(q.hariTerakhir).toBe(HARI);
    expect(q.jadwal['4-7-28:kali']).toMatchObject({ kotak: 3, naik: HARI, tempo: tambahHari(HARI, 7) });
  });
});

describe('Gerbang berganti tiap sesi', () => {
  it('200 benih: 8 soal dengan fakta berbeda, tanpa galat', () => {
    const urutan = new Set<string>();
    for (let b = 0; b < 200; b++) {
      const f = dasarLevel('kali-4.5', b).map((l) => { const s = l.tipe === 'isi-jawaban' ? l.soal : l.tipe === 'manipulasi' ? l.lalu! : l.tipe === 'cerita-batang' ? { a: l.a, b: l.b } : { a: 0, b: 0 }; return kunciFakta(s.a, s.b); });
      expect(new Set(f).size).toBe(8);
      urutan.add(f.join());
    }
    expect(urutan.size).toBeGreaterThan(20);
  });
});
