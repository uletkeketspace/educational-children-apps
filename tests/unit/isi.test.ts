import { describe, expect, it } from 'vitest';
import { ISI_BAB } from '../../content/bab';
import { TEMPLAT, type Struktur } from '../../content/templat-cerita';
import { SEMUA_LEVEL, SIMPUL } from '../../content/urutan-bab';
import { BELAJAR } from '../../src/config/learning';
import { buatAcak, bulat } from '../../src/mesin/acak';
import { batangBenar, batangKosong, buatCerita, nilaiBatang, periksaBatang } from '../../src/mesin/cerita';
import { jawabanSoal, kunciFakta, SEMUA_FAKTA } from '../../src/mesin/fakta';
import type { Langkah, Soal } from '../../src/mesin/tipe';
import { adaDialog, ambilDialog, bacaLisan, DIALOG, ucapan } from '../../src/suara/dialog';

describe('fakta', () => {
  it('semua fakta 1–10 benar dan pembagiannya tanpa sisa', () => {
    expect(SEMUA_FAKTA).toHaveLength(100);
    for (const { a, b, hasil } of SEMUA_FAKTA) {
      let n = 0;
      for (let i = 0; i < a; i++) n += b;
      expect(hasil).toBe(n);
      expect(jawabanSoal({ bentuk: 'hasil', a, b })).toBe(n);
      expect(jawabanSoal({ bentuk: 'misteri', a, b })).toBe(b);
      expect(jawabanSoal({ bentuk: 'bagi', a: n, b: a })).toBe(b);
      expect(n % a).toBe(0);
    }
  });
  it('6×7 dan 7×6 satu keluarga', () => { expect(kunciFakta(7, 6)).toBe('6-7-42'); expect(kunciFakta(6, 7)).toBe('6-7-42'); });
});

describe('peta', () => {
  it('22 bab, 3 evaluasi, 111 level', () => {
    expect(SIMPUL.filter((s) => s.jenis === 'bab')).toHaveLength(22);
    expect(SIMPUL.filter((s) => s.jenis === 'evaluasi')).toHaveLength(3);
    expect(SEMUA_LEVEL).toHaveLength(111);
    expect(new Set(SEMUA_LEVEL.map((l) => l.id)).size).toBe(111);
  });
  it('urutan sesuai bagian 4', () => {
    const sepuluh = Array.from({ length: 10 }, (_, i) => i + 1);
    expect(SIMPUL.map((s) => s.id)).toEqual(['dasar-kali', ...sepuluh.map((n) => `kali-${n}`), 'evaluasi-kali', 'dasar-bagi', ...sepuluh.map((n) => `bagi-${n}`), 'evaluasi-bagi', 'evaluasi-akhir']);
  });
  it('tidak ada prasyarat yang belum diajarkan', () => {
    const tahu = new Set<string>();
    for (const s of SIMPUL) {
      for (const p of s.prasyarat) expect(tahu.has(p) || s.mengajarkan.includes(p), `${s.id} butuh ${p}`).toBe(true);
      for (const m of s.mengajarkan) tahu.add(m);
    }
  });
});

const semuaLangkah = Object.entries(ISI_BAB).flatMap(([bab, lv]) => lv.flatMap((ls, i) => ls.map((l) => ({ l, di: `${bab}.${i + 1}/${l.id}` }))));
const soalDari = (l: Langkah): Soal[] => (l.tipe === 'isi-jawaban' ? [l.soal] : l.tipe === 'manipulasi' && l.lalu ? [l.lalu] : []);

describe('isi bab', () => {
  it('jumlah level sama dengan peta dan Gerbang berisi 8 soal', () => {
    for (const [bab, lv] of Object.entries(ISI_BAB)) {
      const s = SIMPUL.find((x) => x.id === bab)!;
      expect(lv).toHaveLength(s.level.length);
      expect(lv.at(-1)!.filter((l) => l.nilai)).toHaveLength(BELAJAR.gerbang.jumlah);
      for (const ls of lv) expect(new Set(ls.map((l) => l.id)).size).toBe(ls.length);
      expect(lv.flat().filter((l) => l.tipe === 'cerita-batang').length).toBeGreaterThanOrEqual(3);
    }
  });
  it('setiap id dialog yang dipakai ada', () => {
    for (const { l, di } of semuaLangkah) {
      const ids = [l.ucap, ...('beres' in l && l.beres ? [l.beres] : []), ...('bantuan' in l ? l.bantuan : [])];
      for (const id of ids) expect(adaDialog(id), `${di}: ${id}`).toBe(true);
    }
    for (const t of ['menjumlah', 'meleset', 'salah-operasi', 'lainnya']) expect(adaDialog(`salah.${t}`)).toBe(true);
    for (const s of ['kelompok-sama', 'susunan-baris', 'perbandingan', 'jumlah']) for (const k of ['salah', 'intip']) expect(adaDialog(`cerita.${k}.${s}`)).toBe(true);
    for (const s of ['belum-lengkap', 'segmen', 'isi', 'tanya', 'bantu', 'beres']) expect(adaDialog(`cerita.batang.${s}`)).toBe(true);
  });
  it('ucapan sebelum menjawab tidak membocorkan jawaban', () => {
    const angka = (t: string) => (t.match(/\d+/g) ?? []).map(Number);
    for (const { l, di } of semuaLangkah) for (const s of soalDari(l)) {
      const jawab = jawabanSoal(s);
      if (jawab === s.a || (s.bentuk !== 'misteri' && jawab === s.b)) continue;
      expect(angka(ucapan(l.ucap).suara), di).not.toContain(jawab);
    }
    // Bantuan umum dipakai di semua soal, jadi tidak boleh menyebut angka sama sekali.
    for (const d of DIALOG) if (/^(bantu|salah)\./.test(d.id)) expect(angka(d.teks), d.id).toEqual([]);
  });
  it('narasi tanpa interaksi paling lama 12 detik', () => {
    for (const { l, di } of semuaLangkah) if (l.tipe === 'narasi') expect(ucapan(l.ucap).teks.split(/\s+/).length / BELAJAR.kataPerDetik, di).toBeLessThanOrEqual(BELAJAR.narasiMaksDetik);
  });
});

describe('cerita', () => {
  const struktur: Struktur[] = ['kelompok-sama', 'susunan-baris', 'perbandingan', 'jumlah'];
  it.each(struktur)('%s punya minimal 6 templat', (s) => { expect(TEMPLAT.filter((t) => t.struktur === s).length).toBeGreaterThanOrEqual(BELAJAR.cerita.minTemplat); });
  it.each(TEMPLAT.map((t) => [t.id, t] as const))('%s konsisten pada 200 angka acak', (_, t) => {
    const r = buatAcak(99);
    for (let i = 0; i < 200; i++) {
      const a = bulat(r, ...t.a), b = bulat(r, ...t.b), c = buatCerita(t.struktur, a, b, i * 31, t.id), batang = batangBenar(c);
      expect(periksaBatang(batang, c)).toBeNull();
      expect(nilaiBatang(batang, t.struktur)).toBe(c.jawaban);
      expect(jawabanSoal(c.soal)).toBe(c.jawaban);
      expect(c.jawaban).toBe(t.struktur === 'jumlah' ? a + b : a * b);
      expect(c.satuan).toBe(t.satuan);
      const teks = c.kalimat.join(' ');
      expect(teks).not.toMatch(/[{}]/);
      expect(teks.toLowerCase()).toContain(t.satuan);
      expect(t.satuanLain).not.toBe(t.satuan);
      for (const n of [a, b]) expect(teks.match(/\d+/g)!.map(Number)).toContain(n);
      expect(c.kalimat.length).toBeLessThanOrEqual(BELAJAR.cerita.maksKalimat);
      for (const k of c.kalimat) expect(k.split(/\s+/).length).toBeLessThanOrEqual(BELAJAR.cerita.maksKata);
    }
  });
  it('batang yang keliru dikenali jenisnya', () => {
    const c = buatCerita('kelompok-sama', 4, 6, 1, 'ks-kotak-kue');
    expect(periksaBatang(batangKosong('kelompok-sama'), c)).toBe('belum-lengkap');
    expect(periksaBatang({ segmen: 6, bagian: [4], total: '?' }, c)).toBe('segmen');
    expect(periksaBatang({ segmen: 4, bagian: [4], total: '?' }, c)).toBe('isi');
    expect(periksaBatang({ segmen: 4, bagian: ['?'], total: 6 }, c)).toBe('tanya');
    const j = buatCerita('jumlah', 4, 8, 1);
    expect(periksaBatang({ segmen: 2, bagian: [8, 4], total: '?' }, j)).toBeNull();
    expect(periksaBatang({ segmen: 2, bagian: [4, 4], total: '?' }, j)).toBe('isi');
  });
});

describe('dialog', () => {
  it('setiap dialog punya teks, emosi, arahan, dan jalur cadangan', () => {
    for (const d of DIALOG) {
      expect(d.teks.trim()).not.toBe('');
      expect(['penasaran', 'semangat', 'lembut', 'terkejut', 'bangga']).toContain(d.emosi);
      expect(d.arahan.trim()).not.toBe('');
      // cerita.soal seluruhnya berisi cerita; kalimatnya direkam satu per satu.
      expect(d.id === 'cerita.soal' ? d.file === null : /^audio\/[\w.-]+\.mp3$/.test(d.file ?? '')).toBe(true);
    }
  });
  it('variasi minimal 5 dan tidak berulang berturut-turut', () => {
    for (const id of new Set(DIALOG.filter((d) => d.id.includes('#')).map((d) => d.id.split('#')[0]!))) {
      expect(DIALOG.filter((d) => d.id.startsWith(`${id}#`)).length).toBeGreaterThanOrEqual(5);
      let lama = '';
      for (let i = 0; i < 40; i++) { const d = ambilDialog(id); expect(d.id).not.toBe(lama); lama = d.id; }
    }
  });
  it('nama hanya di teks, suara memakai penjelajah', () => {
    const u = ucapan('sapa.1', { nama: 'Naila' });
    expect(u.teks).toContain('Naila');
    expect(u.suara).not.toContain('Naila');
    expect(u.suara).toContain('penjelajah');
  });
  it('tanda hitung dibaca sebagai kata', () => { expect(bacaLisan('4 × 6 = ▢')).toBe('4 kali 6 sama dengan berapa'); });
});
