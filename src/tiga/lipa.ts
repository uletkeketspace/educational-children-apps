import { Group, Mesh, PlaneGeometry } from 'three';
import type { Bahan } from './bahan';
import { ayun, type Gerak } from './gerak';
import { bundar, Rakit } from './rakit';
import { W } from './warna';

/** Lipa, burung origami. Menghadap -x; kaki badannya di y = 0. */
export class LipaKertas {
  readonly grup = new Group();
  private sayap = [new Group(), new Group()] as const;
  private kepala = new Group();

  constructor(bahan: Bahan, private gerak: Gerak) {
    const o = W.aprikot, tua = '#E2975A', muda = '#FBD3A8';
    const r = new Rakit();
    const T = 0.022;
    for (const s of [1, -1] as const) {
      const m = (a: [number, number, number][], h: string) => r.muka((s > 0 ? a : [...a].reverse()).map(([x, y, z]) => [x, y, z * s] as const), h, T);
      // Badan seperti perahu kertas
      m([[-0.62, 0.62, 0], [-0.12, 0.08, 0.05], [0.0, 0.42, 0.3]], muda);
      m([[-0.12, 0.08, 0.05], [0.66, 0.5, 0], [0.0, 0.42, 0.3]], o);
      m([[-0.62, 0.62, 0], [0.0, 0.42, 0.3], [0.05, 0.72, 0.02]], o);
      m([[0.0, 0.42, 0.3], [0.66, 0.5, 0], [0.05, 0.72, 0.02]], tua);
      // Ekor runcing terlipat
      m([[0.42, 0.4, 0.06], [1.22, 1.12, 0], [0.5, 0.66, 0.03]], muda);
    }
    this.grup.add(new Mesh(r.geo(), bahan.serat));

    const k = new Rakit();
    for (const s of [1, -1] as const) {
      const m = (a: [number, number, number][], h: string, tepi = T) => k.muka((s > 0 ? a : [...a].reverse()).map(([x, y, z]) => [x, y, z * s] as const), h, tepi);
      m([[-0.22, -0.3, 0], [0.22, -0.18, 0.1], [0.1, 0.42, 0.17], [-0.2, 0.36, 0.13]], o);
      m([[0.22, -0.18, 0.1], [0.34, -0.1, 0], [0.24, 0.5, 0], [0.1, 0.42, 0.17]], tua);
      // Kepala
      m([[-0.32, 0.36, 0.1], [0.02, 0.32, 0.22], [0.1, 0.72, 0.18], [-0.26, 0.78, 0.09]], muda);
      m([[0.02, 0.32, 0.22], [0.32, 0.5, 0], [0.1, 0.72, 0.18]], o);
      m([[-0.26, 0.78, 0.09], [0.1, 0.72, 0.18], [0.16, 0.98, 0], [-0.1, 0.92, 0]], o);
      m([[0.1, 0.72, 0.18], [0.32, 0.5, 0], [0.16, 0.98, 0]], tua);
      m([[-0.26, 0.78, 0.09], [-0.1, 0.92, 0], [-0.26, 0.78, 0]], o, 0);
      // Paruh
      m([[-0.32, 0.36, 0.1], [-0.27, 0.62, 0.095], [-0.72, 0.44, 0]], W.bata, 0.014);
      // Mata dan pipi menempel pada sisi muka
      k.di(-0.1, 0.58, s * 0.198, 0, s > 0 ? -0.32 : Math.PI + 0.32).tempel(bundar(0.062, 10, 0, 0, 0.075), '#33383F', 0.012).tempel(bundar(0.022, 6, s > 0 ? -0.018 : 0.018, 0.028), W.putih, 0.02);
      k.di(-0.05, 0.44, s * 0.212, 0, s > 0 ? -0.32 : Math.PI + 0.32).tempel(bundar(0.05, 8, 0, 0, 0.034), W.bata, 0.01);
      k.di();
    }
    // Jambul kertas
    k.di(0.06, 0.92, 0, 0, 0, -0.35).lembar([[-0.09, 0], [0.09, 0], [0.02, 0.3]], W.biru, { tebal: 0.03, tepi: 0.018 });
    this.kepala.position.set(-0.5, 0.72, 0);
    this.kepala.add(new Mesh(k.geo(), bahan.serat));

    this.sayap.forEach((g, i) => {
      const s = i ? -1 : 1, w = new Rakit();
      const m = (a: [number, number, number][], h: string) => w.muka((s > 0 ? a : [...a].reverse()).map(([x, y, z]) => [x, y, z * s] as const), h, T);
      m([[-0.34, 0, 0], [0.04, -0.02, 0], [0.16, 0.1, 0.98]], W.biruMuda);
      m([[0.04, -0.02, 0], [0.42, 0, 0], [0.16, 0.1, 0.98]], W.biru);
      g.position.set(0.02, 0.66, s * 0.03);
      g.rotation.x = -s * 0.85;
      g.add(new Mesh(w.geo(), bahan.serat));
    });
    const bayang = new Mesh(new PlaneGeometry(1.9, 1.1), bahan.bayang);
    bayang.rotation.x = -Math.PI / 2; bayang.position.y = 0.012;
    this.grup.add(bayang, this.kepala, ...this.sayap);
  }

  /** Dipanggil saat Lipa mulai bicara: mengepak dua kali, lalu diam. */
  kepak() {
    this.gerak.main('lipa', 900, (t) => {
      const a = 0.85 + Math.sin(t * Math.PI * 4) * 0.55 * (1 - t * 0.4);
      this.sayap[0].rotation.x = -a; this.sayap[1].rotation.x = a;
      this.kepala.rotation.z = Math.sin(t * Math.PI * 3) * 0.12;
      if (t === 1) { this.sayap[0].rotation.x = -0.85; this.sayap[1].rotation.x = 0.85; this.kepala.rotation.z = 0; }
    }, { e: ayun });
  }
}
