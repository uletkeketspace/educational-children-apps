import { Group, Mesh, PlaneGeometry } from 'three';
import type { Bahan } from './bahan';
import { bundar, Rakit, segi } from './rakit';
import { W } from './warna';

const bukit = (w: number, h: number, puncak: number[]) => {
  const atas = puncak.map((p, i) => [w / 2 - (w * i) / (puncak.length - 1), h * p] as const);
  return [[-w / 2, 0] as const, [w / 2, 0] as const, ...atas];
};
const awan = (r: Rakit, x: number, y: number, z: number, s: number) =>
  r.di(x, y, z, 0, 0, 0, s).lembar([[-0.9, 0], [0.9, 0], [1.02, 0.2], [0.82, 0.42], [0.5, 0.42], [0.34, 0.7], [-0.06, 0.78], [-0.36, 0.52], [-0.72, 0.5], [-1, 0.24]], W.putih, { tepi: 0, tebal: 0.06 });
const pohon = (r: Rakit, x: number, z: number, s: number, hex: string) => {
  r.di(x, 0.02, z, 0, x, 0, s).kotak(0.12, 0.35, 0.12, W.krafTua, 0.01);
  r.tabung([[0.3, 0.46, 0.46], [0.85, 0.12, 0.12]], segi(6), hex, { tepi: 0.022 }).tabung([[0.7, 0.36, 0.36], [1.3, 0, 0]], segi(6), hex, { tepi: 0.022 });
};

/** Buku pop-up terbuka: sampul, tumpukan halaman, bukit berlapis, matahari, dan awan. */
export function buatLatar(bahan: Bahan): { grup: Group; hiasan: Group } {
  const grup = new Group(), hiasan = new Group();
  const sampul = new Rakit();
  // Meja kerja di bawah buku, supaya layar tinggi tidak kosong
  sampul.di().muka([[-30, -0.43, 26], [30, -0.43, 26], [30, -0.43, -4.2], [-30, -0.43, -4.2]], '#EBD3AF');
  sampul.di(0, -0.42, 0.55).kotak(13.6, 0.12, 9.1, W.bata, 0.05);
  grup.add(new Mesh(sampul.geo(), bahan.kraf));

  const r = new Rakit();
  for (const s of [-1, 1]) {
    // Tumpukan halaman dengan pinggiran bergaris, lalu halaman atas yang sedikit melengkung ke jilidan
    for (let i = 0; i < 4; i++) r.di(s * 3.3, -0.3 + i * 0.065, 0.55, 0, 0, 0).kotak(6.5 - i * 0.05, 0.06, 8.7 - i * 0.04, i % 2 ? '#EDE3CE' : W.kertas, 0);
    const halaman = (x0: number, y0: number, x1: number, y1: number, hex: string) => {
      const a: [number, number, number][] = [[s * x0, y0, 4.85], [s * x1, y1, 4.85], [s * x1, y1, -3.75], [s * x0, y0, -3.75]];
      r.di().muka(s > 0 ? a : a.reverse(), hex, 0);
    };
    halaman(0, -0.1, 0.35, -0.02, '#EADFC9'); halaman(0.35, -0.02, 6.5, 0, W.kertas);
    // Rumput tercetak di halaman
    const g: [number, number, number][] = [[s * 0.38, 0.006, 3.5], [s * 2.6, 0.006, 4.1], [s * 5.4, 0.006, 3.6], [s * 6.1, 0.006, 0.6], [s * 5.7, 0.006, -3.2], [s * 0.38, 0.006, -3.2]];
    r.muka(s > 0 ? g : g.reverse(), '#CFE0CC', 0.05);
  }
  grup.add(new Mesh(r.geo(), bahan.serat));

  const b = new Rakit();
  b.di(0, 0, -3.35).lembar(bukit(12.6, 3.3, [0.45, 0.72, 0.6, 0.86, 1, 0.8, 0.66, 0.9, 0.7, 0.5]), W.biruMuda, { tepi: 0.06 });
  b.di(-1.4, 0, -2.95).lembar(bukit(9.6, 2.3, [0.3, 0.62, 0.95, 1, 0.74, 0.5, 0.66, 0.5, 0.3]), W.sageMuda, { tepi: 0.06 });
  b.di(2.4, 0, -2.6).lembar(bukit(8, 1.55, [0.25, 0.6, 0.85, 1, 0.8, 0.55, 0.7, 0.35]), W.sage, { tepi: 0.055 });
  grup.add(new Mesh(b.geo(), bahan.lecek));

  const h = new Rakit();
  h.di(3.6, 4.35, -3.6).lembar(bundar(0.72, 14), W.kuning, { tepi: 0.05 });
  awan(h, -3.9, 3.75, -3.1, 0.95); awan(h, 1.5, 4.3, -3.2, 0.7);
  pohon(h, -5.4, -1.7, 1.15, W.sageTua); pohon(h, -4.75, -2.2, 0.85, W.sage); pohon(h, 5.35, -1.5, 1.1, W.sageTua); pohon(h, 4.7, -2.1, 0.8, W.sage);
  hiasan.add(new Mesh(h.geo(), bahan.serat));
  const bayang = new Mesh(new PlaneGeometry(12.6, 1.6), bahan.bayang);
  bayang.rotation.x = -Math.PI / 2; bayang.position.set(0, 0.012, -2.5);
  grup.add(bayang);
  return { grup, hiasan };
}
