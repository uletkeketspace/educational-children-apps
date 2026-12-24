import { Group, Mesh } from 'three';
import type { Bahan } from './bahan';
import { bundar, persegi, Rakit, segi } from './rakit';
import { W } from './warna';

const jendela = (r: Rakit, x: number, y: number, z: number, w = 0.26, h = 0.32) =>
  r.di(x, y, z).tempel(persegi(w, h), W.biruMuda, 0, 0.03).tempel(persegi(0.025, h - 0.04), W.putih, 0.006).tempel(persegi(w - 0.04, 0.025), W.putih, 0.006);
const pintu = (r: Rakit, x: number, y: number, z: number, w = 0.34, h = 0.6, hex: string = W.bata) =>
  r.di(x, y, z).tempel([[-w / 2, 0], [w / 2, 0], [w / 2, h * 0.75], [w * 0.25, h], [-w * 0.25, h], [-w / 2, h * 0.75]], hex, 0, 0.026).tempel(bundar(0.025, 6, w * 0.27, h * 0.42), W.kuning, 0.008);
/** Atap pelana dengan bubungan sejajar x. */
const pelana = (r: Rakit, w: number, d: number, h: number, hex: string, sisi: string) => {
  const x = w / 2, z = d / 2, b = x * 0.72;
  r.muka([[-x, 0, z], [x, 0, z], [b, h, 0], [-b, h, 0]], hex, 0.035).muka([[x, 0, -z], [-x, 0, -z], [-b, h, 0], [b, h, 0]], hex, 0.035);
  return r.muka([[x, 0, z], [x, 0, -z], [b, h, 0]], sisi, 0.03).muka([[-x, 0, -z], [-x, 0, z], [-b, h, 0]], sisi, 0.03);
};

/** Lima bangunan Kampung Empat; masing-masing menyembunyikan angka 4 (tiang, garis, tingkat, bilah, bendera). */
const PEMBUAT: ((r: Rakit) => Rakit | void)[] = [
  // Rumah panggung bertiang empat
  (r) => {
    for (const x of [-0.6, 0.6]) for (const z of [-0.38, 0.38]) r.di(x, 0, z).kotak(0.13, 0.55, 0.13, W.krafTua, 0.015);
    r.di(0, 0.55).kotak(1.6, 0.09, 1.15, W.kraf, 0.02);
    r.di(0, 0.64).kotak(1.35, 0.78, 0.9, W.krem, 0.03);
    pintu(r, 0, 0.64, 0.462); jendela(r, -0.43, 1.05, 0.462); jendela(r, 0.43, 1.05, 0.462);
    for (let i = 0; i < 3; i++) r.di(0, i * 0.18, 0.92 - i * 0.12).kotak(0.46, 0.18, 0.13, W.kraf, 0.012);
    r.di(0, 1.4); pelana(r, 1.8, 1.35, 0.72, W.bata, W.aprikot);
  },
  // Toko kue beratap empat garis
  (r) => {
    r.di().kotak(1.55, 1.35, 1, W.aprikotMuda, 0.03);
    pintu(r, 0.44, 0, 0.512, 0.38, 0.8, W.sageTua);
    r.di(-0.26, 0.52, 0.512).tempel(persegi(0.72, 0.46), W.biruMuda, 0, 0.035);
    for (let i = 0; i < 3; i++) r.di(-0.48 + i * 0.22, 0.33, 0.56).tabung([[0, 0.055, 0.055], [0.09, 0.08, 0.08], [0.18, 0.03, 0.03]], segi(6), [W.bata, W.krem]);
    for (let i = 0; i < 4; i++) {
      const x = -0.84 + i * 0.42;
      r.di().muka([[x, 0.9, 0.92], [x + 0.42, 0.9, 0.92], [x + 0.42, 1.2, 0.5], [x, 1.2, 0.5]], i % 2 ? W.putih : W.bata, 0.014);
      r.muka([[x, 0.78, 0.92], [x + 0.21, 0.72, 0.92], [x + 0.42, 0.78, 0.92], [x + 0.42, 0.9, 0.92], [x, 0.9, 0.92]], i % 2 ? W.putih : W.bata, 0.014);
    }
    r.di(0, 1.35).kotak(1.7, 0.12, 1.12, W.sage, 0.02);
    r.di(0, 1.47).tabung([[0, 0.24, 0.24], [0.26, 0.34, 0.34]], segi(8), W.bata, { tepi: 0.014 }).tabung([[0.26, 0.38, 0.38], [0.46, 0.3, 0.3], [0.62, 0, 0]], segi(8), W.krem, { tepi: 0.014 });
    r.di(0, 2.06).tabung([[0, 0.05, 0.05], [0.07, 0.08, 0.08], [0.15, 0.03, 0.03]], segi(6), W.bata);
  },
  // Menara empat tingkat
  (r) => {
    const warna = [W.sage, W.krem, W.biru, W.aprikot];
    let y = 0;
    for (let i = 0; i < 4; i++) {
      const w = 1.25 - i * 0.2;
      r.di(0, y).kotak(w, 0.6, w * 0.8, warna[i]!, 0.028);
      if (i === 0) pintu(r, 0, y, w * 0.4 + 0.012, 0.36, 0.5); else jendela(r, 0, y + 0.3, w * 0.4 + 0.012, 0.24, 0.3);
      r.di(0, y + 0.6).kotak(w + 0.16, 0.07, w * 0.8 + 0.16, W.putih, 0.012);
      y += 0.67;
    }
    r.di(0, y).tabung([[0, 0.5, 0.42], [0.55, 0, 0]], segi(4), W.bata, { tepi: 0.03 });
    r.di(0, y + 0.5).kotak(0.03, 0.42, 0.03, W.krafTua, 0);
    r.di(0.015, y + 0.72).lembar([[0, 0], [0.34, 0.09], [0, 0.19]], W.kuning, { tebal: 0.02, tepi: 0.014 });
  },
  // Kincir angin; bilahnya terpisah supaya bisa berputar
  (r) => {
    r.di().tabung([[0, 0.62, 0.62], [1.5, 0.4, 0.4]], segi(8), W.krem, { tepi: 0.024 });
    r.tabung([[1.48, 0.5, 0.5], [2.0, 0, 0]], segi(8), W.biru, { tepi: 0.024 });
    pintu(r.di(), 0, 0.02, 0.6, 0.34, 0.58, W.sageTua); jendela(r, 0, 0.98, 0.475, 0.2, 0.24);
  },
  // Gapura dengan empat bendera
  (r) => {
    for (const s of [-1, 1]) {
      r.di(s * 0.72).kotak(0.42, 1.5, 0.42, W.lavender, 0.026);
      r.di(s * 0.72, 1.5).tabung([[0, 0.38, 0.38], [0.4, 0, 0]], segi(4), W.bata, { tepi: 0.024 });
      r.di(s * 0.72, 0.75, 0.222).tempel(bundar(0.12, 4, 0, 0, 0.17, 0), W.kuning, 0, 0.02);
    }
    r.di().lembar([[-0.52, 1.0], [-0.3, 1.18], [0, 1.26], [0.3, 1.18], [0.52, 1.0], [0.52, 1.5], [-0.52, 1.5]], W.krem, { tebal: 0.2, tepi: 0.028 });
    const w = [W.sage, W.aprikot, W.biru, W.bata];
    for (let i = 0; i < 4; i++) r.di(-0.36 + i * 0.24, 1.44, 0.13).lembar([[0, -0.24], [0.1, 0], [-0.1, 0]], w[i]!, { tebal: 0.015, tepi: 0.014 });
  },
];

export class Bangunan {
  readonly grup = new Group();
  private engsel = new Group();
  private bilah: Group | null = null;

  constructor(i: number, bahan: Bahan) {
    const r = new Rakit();
    PEMBUAT[i]!(r);
    this.engsel.add(new Mesh(r.geo(), bahan.serat));
    if (i === 3) {
      this.bilah = new Group();
      const b = new Rakit();
      for (let k = 0; k < 4; k++) b.di(0, 0, 0, 0, 0, (k * Math.PI) / 2 + 0.4).lembar([[0.02, 0.1], [0.26, 0.26], [0.22, 1.02], [0.02, 1.02]], k % 2 ? W.aprikot : W.putih, { tebal: 0.03, tepi: 0.02 });
      b.di(0, 0, 0.03).tempel(bundar(0.12, 8), W.bata, 0.02, 0.016);
      this.bilah.add(new Mesh(b.geo(), bahan.serat));
      this.bilah.position.set(0, 1.5, 0.52);
      this.engsel.add(this.bilah);
    }
    this.grup.add(this.engsel);
  }
  /** 0 = terlipat datar di halaman, 1 = berdiri. Dinding tegak dulu, lalu isinya mengembang. */
  buka(t: number) {
    const tegak = Math.min(1, t / 0.62), isi = Math.max(0, (t - 0.45) / 0.55);
    this.engsel.rotation.x = -Math.PI / 2 * (1 - tegak);
    this.engsel.scale.z = 0.03 + 0.97 * Math.min(1.06, isi);
    this.engsel.position.y = 0.03;
    if (this.bilah) this.bilah.rotation.z = t * Math.PI;
  }
}
