import type { BufferGeometry } from 'three';
import type { Benda } from '../mesin/tipe';
import { bundar, persegi, Rakit, segi } from './rakit';
import { W } from './warna';

const COKELAT = '#8A5A3C';
/** Versi berisi, untuk diletakkan di dalam kotak. Alas di y = 0, lebar kira-kira 0,45. */
export function bendaTebal(b: Benda): BufferGeometry {
  const r = new Rakit(), o8 = segi(8);
  switch (b) {
    case 'kue':
      r.tabung([[0, 0.14, 0.14], [0.2, 0.2, 0.2]], o8, W.bata, { tepi: 0.012 });
      r.tabung([[0.2, 0.225, 0.225], [0.31, 0.17, 0.17], [0.4, 0.07, 0.07]], o8, [W.krem, W.krem], { tepi: 0.008 });
      r.di(0, 0.38).tabung([[0, 0.035, 0.035], [0.05, 0.062, 0.062], [0.11, 0.02, 0.02]], segi(6), '#C8553D');
      break;
    case 'buku':
      r.kotak(0.36, 0.1, 0.44, { sisi: W.putih, atas: W.biru }, 0.022);
      r.di(-0.17, -0.004).kotak(0.045, 0.112, 0.45, '#5F8BB0', 0.006);
      r.di(0.03, 0.104, 0, -Math.PI / 2).tempel(persegi(0.17, 0.12), W.krem, 0, 0.012);
      break;
    case 'kurma':
      r.di(0, 0.1, 0, 0, 0, Math.PI / 2 - 0.12).tabung([[-0.21, 0.03, 0.03], [-0.12, 0.09, 0.1], [0.1, 0.095, 0.105], [0.21, 0.03, 0.03]], segi(7), [COKELAT, '#9C6A47', COKELAT], { tepi: 0.005 });
      break;
    case 'pensil':
      r.di(0, 0.06, 0, Math.PI / 2 - 0.02).tabung([[-0.24, 0.05, 0.05], [0.12, 0.05, 0.05], [0.24, 0.008, 0.008]], segi(6), [W.kuning, W.krem]);
  }
  return r.geo();
}

/** Versi tempelan untuk lembar susunan; muat dalam sel 1×1, menghadap +z. */
export function bendaDatar(b: Benda): BufferGeometry {
  const r = new Rakit();
  switch (b) {
    case 'kue': {
      const t = Array.from({ length: 20 }, (_, i) => { const a = (i / 20) * Math.PI * 2, q = i % 2 ? 0.33 : 0.385; return [Math.cos(a) * q, Math.sin(a) * q] as const; });
      r.tempel(t, W.bata, 0.01).tempel(bundar(0.27, 12), W.krem, 0.03, 0.02).tempel(bundar(0.085, 8), '#C8553D', 0.05);
      break;
    }
    case 'buku':
      r.tempel(persegi(0.56, 0.7), W.biru, 0.01, 0.035).tempel(persegi(0.08, 0.7, -0.2), '#5F8BB0', 0.03).tempel(persegi(0.26, 0.16, 0.05, 0.12), W.krem, 0.03, 0.014);
      break;
    case 'kurma':
      r.tempel(bundar(0.34, 10, 0, 0, 0.21), COKELAT, 0.01, 0.026).tempel(bundar(0.17, 8, -0.04, 0.05, 0.045), '#B98560', 0.03);
      break;
    case 'pensil':
      r.di(0, 0, 0.01, 0, 0, 0.5).tempel(persegi(0.13, 0.5, 0, -0.05), W.kuning, 0, 0.018).tempel([[-0.065, 0.2], [0.065, 0.2], [0, 0.36]], W.krem);
  }
  return r.geo();
}
