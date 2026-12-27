import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { bacaPengaturan, bacaSemuaProfil, simpanPengaturan, simpanProfil } from '../../src/data/simpan';
import { kenaliSalah } from '../../src/mesin/salah';
import { bangunanBerdiri, catatJawaban, levelBerikut, namaSah, rapikanNama, statusBab, statusLevel, type Profil } from '../../src/mesin/kemajuan';
import { belumBenar, bentukLain, dasarLevel, langkahLevel, nilaiLevel, sesiBaru, type Sesi } from '../../src/mesin/langkah-level';
import { jawabanSoal } from '../../src/mesin/fakta';
import type { Soal } from '../../src/mesin/tipe';

const profil = (selesai: string[] = []): Profil => ({
  id: 'x', versi: 2, jadwal: {}, hariTerakhir: null, pemanasan: null, nama: 'Naila', tokoh: { jenis: 'putri', baju: 0, kulit: 0 }, dibuat: '2026-01-01', sesi: {}, aktif: null, fakta: {}, refleksi: [],
  selesai: Object.fromEntries(selesai.map((s) => [s, '2026-01-01'])),
});

describe('jenis salah', () => {
  const kali: Soal = { bentuk: 'hasil', a: 6, b: 7 }, bagi: Soal = { bentuk: 'bagi', a: 42, b: 6 };
  it.each([[13, 'menjumlah'], [36, 'meleset'], [35, 'meleset'], [48, 'meleset'], [49, 'meleset'], [1, 'salah-operasi'], [40, 'lainnya'], [42, null]] as const)('6×7 → %s: %s', (n, j) => expect(kenaliSalah(kali, n)).toBe(j));
  it.each([[36, 'salah-operasi'], [252, 'salah-operasi'], [6, 'meleset'], [8, 'meleset'], [20, 'lainnya'], [7, null]] as const)('42÷6 → %s: %s', (n, j) => expect(kenaliSalah(bagi, n)).toBe(j));
  it.each([[16, 'menjumlah'], [80, 'salah-operasi'], [4, 'meleset'], [9, 'lainnya'], [5, null]] as const)('4×▢=20 → %s: %s', (n, j) => expect(kenaliSalah({ bentuk: 'misteri', a: 4, b: 5 }, n)).toBe(j));
  it('jawaban benar tidak pernah dianggap salah', () => {
    for (let a = 1; a <= 10; a++) for (let b = 1; b <= 10; b++) for (const s of [{ bentuk: 'hasil', a, b }, { bentuk: 'misteri', a, b }, { bentuk: 'bagi', a: a * b, b }, { bentuk: 'tambah', a, b }] as Soal[]) expect(kenaliSalah(s, jawabanSoal(s))).toBeNull();
  });
});

describe('Gerbang dan Jalan Pintas Kertas', () => {
  const jawab = (s: Sesi, salah: string[]): Sesi => ({ ...s, langkah: langkahLevel(s).length, hasil: { ...s.hasil, ...Object.fromEntries(langkahLevel(s).filter((l) => l.nilai && !(l.id in s.hasil)).map((l) => [l.id, !salah.includes(l.id)])) } });
  it('7 dari 8 lulus, 6 dari 8 lewat jalan pintas', () => {
    expect(nilaiLevel(jawab(sesiBaru('kali-4.5', 1), ['g1']))).toBe('lulus');
    expect(nilaiLevel(jawab(sesiBaru('kali-4.5', 1), ['g1', 'g3']))).toBe('pintas');
  });
  it('jalan pintas hanya mengulang yang salah, dengan bentuk lain, sampai lulus', () => {
    let s = jawab(sesiBaru('kali-4.5', 1), ['g1', 'g3', 'g7']);
    s = { ...s, putaran: 1 };
    const tambahan = langkahLevel(s).slice(8);
    expect(tambahan.filter((l) => l.nilai).map((l) => l.id)).toEqual(['p1-g1', 'p1-g3', 'p1-g7']);
    const g3 = tambahan.find((l) => l.id === 'p1-g3')!;
    const asal = dasarLevel('kali-4.5', 1).find((l) => l.id === 'g3')!;
    expect(g3.tipe === 'isi-jawaban' && g3.soal).toEqual({ bentuk: 'misteri', a: 4, b: asal.tipe === 'isi-jawaban' && asal.soal.b });
    s = jawab(s, ['p1-g1', 'p1-g3']);
    expect(nilaiLevel(s)).toBe('pintas');
    s = { ...s, putaran: 2 };
    expect(langkahLevel(s).filter((l) => l.id.startsWith('p2-') && l.nilai).map((l) => l.id)).toEqual(['p2-g1', 'p2-g3']);
    // Daftar putaran 1 tidak berubah walau hasilnya sudah ada (penting untuk muat ulang).
    expect(langkahLevel(s).slice(8, 8 + tambahan.length)).toEqual(tambahan);
    s = jawab(s, ['p2-g1']);
    expect(belumBenar(s).map((l) => l.id)).toEqual(['g1']);
    expect(nilaiLevel(s)).toBe('lulus');
  });
  it('bentuk lain tetap soal yang sama tetapi tidak identik', () => {
    const s: Soal = { bentuk: 'hasil', a: 9, b: 4 };
    for (const p of [1, 2, 3]) { const t = bentukLain(s, p); expect(t).not.toEqual(s); expect(t.a * t.b).toBe(36); }
  });
  it('level pengajaran tanpa soal bernilai selalu lulus', () => { for (const n of [1, 2, 3, 4]) expect(nilaiLevel(sesiBaru(`kali-4.${n}`, 1))).toBe('lulus'); });
});

describe('pembukaan level', () => {
  it('tanpa mode uji, bab ×4 terkunci sampai bab sebelumnya selesai', () => {
    expect(statusBab(profil(), 'kali-4', null)).toBe('terkunci');
    expect(statusBab(profil(), 'dasar-kali', null)).toBe('belum-ada');
    expect(levelBerikut(profil(), null)).toBeNull();
    expect(statusBab(profil(['dasar-kali.6', 'kali-1.3', 'kali-2.5', 'kali-3.5']), 'kali-4', null)).toBe('terbuka');
  });
  it('level berurutan, Gerbang boleh dicoba lebih dulu', () => {
    const p = profil(['kali-4.1']);
    expect([1, 2, 3, 4, 5].map((n) => statusLevel(p, `kali-4.${n}`, 'kali-4'))).toEqual(['selesai', 'terbuka', 'terkunci', 'terkunci', 'terbuka']);
    expect(levelBerikut(p, 'kali-4')).toBe('kali-4.2');
  });
  it('lulus Gerbang membuka semua level pengajaran dan mendirikan semua bangunan', () => {
    const p = profil(['kali-4.5']);
    expect([1, 2, 3, 4].map((n) => statusLevel(p, `kali-4.${n}`, 'kali-4'))).toEqual(Array(4).fill('terbuka'));
    expect(bangunanBerdiri(p, 'kali-4')).toBe(5);
  });
});

describe('profil', () => {
  it('nama hanya huruf dan spasi, 1–12 karakter', () => {
    expect(namaSah('Naila')).toBe(true); expect(namaSah('Siti Nur')).toBe(true); expect(namaSah('Zoë')).toBe(true);
    for (const n of ['', '   ', '<b>', 'a1', 'Muhammad Abdul']) expect(namaSah(n)).toBe(false);
    expect(rapikanNama('<img src=x>Nai2la')).toBe('img srcxNail');
  });
  it('mencatat jawaban per bentuk tanpa menilai waktu', () => {
    let p = catatJawaban(profil(), { bentuk: 'hasil', a: 7, b: 4 }, { salah: [], dibantu: false, ms: 90_000 });
    expect(p.fakta['4-7-28:kali']).toMatchObject({ benar: 1, salah: 0, msTerakhir: 90_000 });
    p = catatJawaban(p, { bentuk: 'bagi', a: 28, b: 4 }, { salah: ['meleset'], dibantu: true, ms: 10 });
    expect(p.fakta['4-7-28:bagi']).toMatchObject({ benar: 0, bantuan: 1, salah: 1, jenisSalah: { meleset: 1 } });
    expect(catatJawaban(p, { bentuk: 'tambah', a: 1, b: 2 }, { salah: [], dibantu: false, ms: 1 })).toBe(p);
  });
  it('tersimpan dan terbaca lagi dari IndexedDB', async () => {
    const p = { ...profil(['kali-4.1']), aktif: 'kali-4.2', sesi: { 'kali-4.2': { ...sesiBaru('kali-4.2', 5), langkah: 3 } } };
    await simpanProfil(p);
    expect(await bacaSemuaProfil()).toEqual([p]);
    await simpanPengaturan({ suara: 0.3, efek: 0 });
    expect(await bacaPengaturan()).toEqual({ suara: 0.3, efek: 0 });
  });
});
