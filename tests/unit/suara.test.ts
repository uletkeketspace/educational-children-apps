import { describe, expect, it } from 'vitest';
import { ISI_BAB } from '../../content/bab';
import { benihLangkah, sesiBaru } from '../../src/mesin/langkah-level';
import { buatCerita } from '../../src/mesin/cerita';
import { berkasKalimat, DIALOG } from '../../src/suara/dialog';
import { puncak, susunIntonasi } from '../../src/suara/intonasi';
import { naskah, terbilang } from '../../src/suara/naskah';

describe('intonasi Lipa', () => {
  it('setiap ucapan menanjak: kalimat berikutnya tidak pernah lebih rendah', () => {
    for (const d of DIALOG) {
      const n = susunIntonasi(d.teks, d.emosi, puncak(d.id)).map((p) => p.nada);
      expect(n, d.id).toEqual([...n].sort((a, b) => a - b));
      if (n.length > 1) expect(n.at(-1)!, d.id).toBeGreaterThan(n[0]!);
      expect(Math.max(...n), d.id).toBeLessThanOrEqual(7);
    }
  });
  it('Gerbang makin semangat dan puncaknya saat kampung terbuka', () => {
    const n = [1, 2, 3, 4, 5].map((i) => puncak(`gerbang.soal.${i}`));
    expect(n).toEqual([...n].sort((a, b) => a - b));
    expect(puncak('tutup.gerbang')).toBeGreaterThan(Math.max(...n, puncak('tutup#1')));
  });
  it('saat salah, Lipa lebih tenang daripada saat memuji', () => {
    const awal = (id: string) => { const d = DIALOG.find((x) => x.id === id)!; return susunIntonasi(d.teks, d.emosi)[0]!; };
    expect(awal('salah.lainnya#1').nada).toBeLessThan(awal('pujian.gambar#1').nada);
    expect(awal('salah.lainnya#1').laju).toBeLessThan(awal('pujian.gambar#1').laju);
  });
  it('jeda sebelum kejutan lebih panjang', () => {
    const [a, b] = susunIntonasi('Lalu… wusss! Angin.', 'terkejut');
    expect(a!.jeda).toBeGreaterThan(b!.jeda);
  });
});

describe('naskah rekaman', () => {
  const xs = naskah(), ada = new Set(xs.map((x) => x.berkas));
  it('nama berkas unik, angka ditulis sebagai kata, tanpa nama anak', () => {
    expect(ada.size).toBe(xs.length);
    for (const x of xs) expect(x.lisan, x.berkas).not.toMatch(/[\d×÷▢{}]/);
  });
  it('setiap cerita yang bisa muncul punya berkas untuk semua kalimatnya', () => {
    for (const level of Object.values(ISI_BAB).flat()) for (const l of level) if (l.tipe === 'cerita-batang') {
      for (let benih = 0; benih < 300; benih++) for (const templat of l.nilai ? [l.templat, undefined] : [l.templat]) {
        const c = buatCerita(l.struktur, l.a, l.b, benihLangkah(sesiBaru('kali-4.4', benih), l.id), templat);
        for (const k of c.kalimat) expect(ada.has(berkasKalimat(k)), k).toBe(true);
      }
    }
  });
  it('terbilang', () => {
    expect([4, 10, 11, 16, 20, 36, 100, 112].map(terbilang)).toEqual(['empat', 'sepuluh', 'sebelas', 'enam belas', 'dua puluh', 'tiga puluh enam', 'seratus', 'seratus dua belas']);
  });
});
