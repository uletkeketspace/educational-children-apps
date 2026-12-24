import { Group, InstancedMesh, Matrix4, MeshLambertMaterial, PlaneGeometry, DoubleSide, Color, Quaternion, Euler, Vector3, Mesh } from 'three';
import type { Adegan } from '../mesin/tipe';
import { buatAcak } from '../mesin/acak';
import type { AdeganTiga, Alat, Label } from './adegan-dasar';
import { Bangunan } from './bangunan';
import { luncur, pegas } from './gerak';
import { TokohKertas } from './tokoh';
import { W } from './warna';

const LETAK: [number, number, number, number][] = [
  [-3.75, -0.55, 0.35, 1.02], [-1.95, -1.5, 0.12, 1.02], [0.05, -1.75, 0, 1.12], [2.0, -1.45, -0.12, 1.08], [3.85, -0.45, -0.35, 1.05],
];

/** Kampung Empat: lima bangunan, satu untuk setiap level. */
export class AdeganKampung implements AdeganTiga {
  readonly grup = new Group();
  readonly kamera = { target: [0, 1.35, 0] as [number, number, number], lebar: 5.3, tinggi: 3.1, tunduk: 0.42 };
  readonly tokoh = { x: -1.35, z: 1.75, s: 0.88, ry: 0.15 };
  readonly lipa = { x: 1.55, z: 1.75, s: 1.0, ry: 0.4 };
  private b: Bangunan[];
  private t: number[];
  private kertas: InstancedMesh | null = null;

  constructor(a: Extract<Adegan, { jenis: 'kampung' }>, private alat: Alat) {
    this.b = LETAK.map(([x, z, ry, s], i) => {
      const b = new Bangunan(i, alat.bahan);
      b.grup.position.set(x, 0.01, z); b.grup.rotation.y = ry; b.grup.scale.setScalar(s);
      const by = new Mesh(new PlaneGeometry(2.5, 2.1), alat.bahan.bayang);
      by.rotation.x = -Math.PI / 2; by.position.set(0.1, 0.004, 0.1);
      b.grup.add(by); this.grup.add(b.grup);
      return b;
    });
    const awal = a.berdiri - (a.baru ? 1 : 0);
    this.t = this.b.map((b, i) => { const v = i < awal ? 1 : 0; b.buka(v); return v; });
    if (a.baru) this.dirikan(a.berdiri - 1, 450, true);
  }
  private dirikan(i: number, tunda: number, rayakan = false) {
    const b = this.b[i];
    if (!b) return;
    this.t[i] = 1;
    this.alat.gerak.main(`bangunan${i}`, 700, (t) => b.buka(t), { e: (t) => Math.min(1.02, pegas(t)), tunda, beres: () => { b.buka(1); if (rayakan) this.taburan(LETAK[i]!); } });
  }
  /** Potongan kertas jatuh pelan, sekali, tanpa kilatan. */
  private taburan([x, z]: [number, number, number, number]) {
    const { gerak } = this.alat;
    if (gerak.dikurangi || this.kertas) return;
    const n = 46, r = buatAcak(7), warna = [W.aprikot, W.biru, W.sage, W.lavender, W.kuning, W.putih];
    const inst = new InstancedMesh(new PlaneGeometry(0.13, 0.18), new MeshLambertMaterial({ side: DoubleSide }), n);
    const p = Array.from({ length: n }, () => ({ x: x + (r() - 0.5) * 3.2, z: z + (r() - 0.2) * 2.4, y: 3 + r() * 1.6, l: 0.75 + r() * 0.4, a: r() * 6, g: (r() - 0.5) * 0.8 }));
    p.forEach((_, i) => inst.setColorAt(i, new Color(warna[i % warna.length]!)));
    inst.frustumCulled = false;
    this.kertas = inst;
    this.grup.add(inst);
    const m = new Matrix4(), q = new Quaternion(), s = new Vector3(1, 1, 1);
    gerak.main('taburan', 2200, (t) => {
      p.forEach((k, i) => {
        const y = Math.max(0.03, k.y - t * 4.4 * k.l), diam = y <= 0.03;
        q.setFromEuler(diam ? new Euler(-Math.PI / 2, 0, k.a) : new Euler(k.a + t * 7, k.a, t * 4));
        inst.setMatrixAt(i, m.compose(new Vector3(k.x + Math.sin(t * 6 + k.a) * 0.25 + k.g * t, y, k.z), q, s));
      });
      inst.instanceMatrix.needsUpdate = true;
    }, { e: (t) => t });
  }
  perbarui(a: Adegan) {
    if (a.jenis !== 'kampung') return;
    let urut = 0;
    this.b.forEach((b, i) => {
      const mau = i < a.berdiri ? 1 : 0;
      if (mau === this.t[i]) return;
      if (mau) this.dirikan(i, urut++ * 160);
      else {
        this.t[i] = 0;
        this.alat.gerak.main(`bangunan${i}`, 620, (t) => b.buka(1 - t), { e: luncur, tunda: urut++ * 90 });
      }
    });
  }
  label(): Label[] { return []; }
  buang() { if (this.kertas) { this.kertas.dispose(); (this.kertas.material as MeshLambertMaterial).dispose(); } }
}

/** Anak dan Lipa dari dekat, untuk soal tanpa gambar bantu. */
export class AdeganPotret implements AdeganTiga {
  readonly grup = new Group();
  readonly kamera = { target: [0, 1.75, 0.8] as [number, number, number], lebar: 2.5, tinggi: 2.05, tunduk: 0.16 };
  readonly tokoh = { x: -0.95, z: 1.1, s: 1.08, ry: 0.22 };
  readonly lipa = { x: 1.3, z: 1.1, s: 1.2, ry: 0.45 };
  perbarui() { /* hanya ekspresi yang berubah */ }
  label(): Label[] { return []; }
}

/** Memilih tokoh: keduanya tampil setara; yang dipilih maju selangkah. */
export class AdeganPilih implements AdeganTiga {
  readonly grup = new Group();
  readonly kamera = { target: [0, 1.5, 0.6] as [number, number, number], lebar: 2.7, tinggi: 1.8, tunduk: 0.16 };
  readonly tokoh = null; readonly lipa = null;
  private anak: TokohKertas[] = [];
  private kunciWarna = '';
  constructor(a: Extract<Adegan, { jenis: 'pilih' }>, private alat: Alat) { this.perbarui(a, true); }
  perbarui(a: Adegan, awal = false) {
    if (a.jenis !== 'pilih') return;
    const { gerak, bahan } = this.alat, kunci = `${a.baju}-${a.kulit}`;
    if (kunci !== this.kunciWarna) {
      this.kunciWarna = kunci;
      const z = this.anak.map((t) => t.grup.position.z);
      for (const t of this.anak) { this.grup.remove(t.grup); t.grup.traverse((o) => { if (o instanceof Mesh) o.geometry.dispose(); }); t.buang(); }
      this.anak = (['putri', 'putra'] as const).map((jenis, i) => {
        const t = new TokohKertas({ jenis, baju: a.baju, kulit: a.kulit }, bahan, gerak, jenis);
        t.grup.position.set(i ? 1.1 : -1.1, 0, z[i] ?? 0.4); t.grup.rotation.y = i ? -0.16 : 0.16;
        this.grup.add(t.grup);
        return t;
      });
    }
    this.anak.forEach((t, i) => {
      const dipilih = (i ? 'putra' : 'putri') === a.aktif, z0 = t.grup.position.z, z1 = dipilih ? 1.35 : 0;
      t.jadi(dipilih ? 'menyemangati' : 'netral');
      if (awal) t.grup.position.z = z1;
      else gerak.main(`maju${i}`, 380, (k) => { t.grup.position.z = z0 + (z1 - z0) * k; });
    });
  }
  label(): Label[] { return []; }
  buang() { for (const t of this.anak) t.buang(); }
}
