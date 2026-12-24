import { BufferGeometry, Color, Float32BufferAttribute, Matrix4, Quaternion, ShapeUtils, Vector2, Vector3, Euler } from 'three';
import { W } from './warna';

type T2 = readonly [number, number];
type T3 = readonly [number, number, number];
const cache = new Map<string, Color>();
const warna = (h: string) => { let c = cache.get(h); if (!c) cache.set(h, (c = new Color(h))); return c; };
const UV = 0.42;

/** Tapak penampang untuk `tabung`, pada radius 1. */
export const segi = (n: number, putar = 0.5): T2[] =>
  Array.from({ length: n }, (_, i) => { const a = ((i + putar) / n) * Math.PI * 2; return [Math.sin(a), Math.cos(a)] as const; });
/** Persegi bersudut potong: sisi depannya lebar dan rata, cocok untuk wajah. */
export const PERSEGI_POTONG: T2[] = [[-0.72, 1], [0.72, 1], [1, 0.62], [1, -0.62], [0.72, -1], [-0.72, -1], [-1, -0.62], [-1, 0.62]];
export const PERSEGI: T2[] = [[-1, 1], [1, 1], [1, -1], [-1, -1]];

/** Merakit banyak potongan kertas menjadi satu geometri berwarna verteks (satu draw call). */
export class Rakit {
  private p: number[] = [];
  private c: number[] = [];
  private u: number[] = [];
  private m = new Matrix4();
  private n = 0;

  /** Letak potongan berikutnya. */
  di(x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s: number | T3 = 1): this {
    const sk = typeof s === 'number' ? new Vector3(s, s, s) : new Vector3(...s);
    this.m.compose(new Vector3(x, y, z), new Quaternion().setFromEuler(new Euler(rx, ry, rz)), sk);
    return this;
  }

  private titik(v: Vector3, c: Color, terang: number, u: number, w: number) {
    this.p.push(v.x, v.y, v.z); this.c.push(c.r * terang, c.g * terang, c.b * terang); this.u.push(u * UV, w * UV);
  }

  /** Satu bidang datar. `tepi` = lebar potongan putih di pinggirnya. */
  muka(titik: readonly T3[], hex: string, tepi = 0, hexTepi: string = W.putih): this {
    const v = titik.map((t) => new Vector3(...t).applyMatrix4(this.m));
    const nrm = new Vector3();
    for (let i = 0; i < v.length; i++) {
      const a = v[i]!, b = v[(i + 1) % v.length]!;
      nrm.x += (a.y - b.y) * (a.z + b.z); nrm.y += (a.z - b.z) * (a.x + b.x); nrm.z += (a.x - b.x) * (a.y + b.y);
    }
    if (nrm.lengthSq() < 1e-12) return this;
    nrm.normalize();
    const ax = new Vector3().subVectors(v[1]!, v[0]!).normalize();
    const ay = new Vector3().crossVectors(nrm, ax);
    const o = v[0]!;
    const q = v.map((x) => { const d = x.clone().sub(o); return new Vector2(d.dot(ax), d.dot(ay)); });
    const ke3 = (t: Vector2) => o.clone().addScaledVector(ax, t.x).addScaledVector(ay, t.y);
    // Beda terang tipis antarpotongan memberi kesan buatan tangan.
    const terang = 0.975 + ((this.n++ * 7919) % 50) / 1000;
    const isi = tepi > 0 ? susut(q, tepi) : q;
    const c = warna(hex), ct = warna(hexTepi), geser = (this.n * 0.37) % 3;
    for (const [i, j, k] of ShapeUtils.triangulateShape(isi, []) as [number, number, number][])
      for (const t of [i, j, k]) this.titik(ke3(isi[t]!), c, terang, isi[t]!.x + geser, isi[t]!.y);
    if (tepi > 0) for (let i = 0; i < q.length; i++) {
      const j = (i + 1) % q.length;
      for (const t of [q[i]!, q[j]!, isi[j]!, q[i]!, isi[j]!, isi[i]!]) this.titik(ke3(t), ct, 1, t.x, t.y);
    }
    return this;
  }

  /** Karton tipis tegak menghadap +z, dari titik 2D berlawanan arah jarum jam. */
  lembar(t: readonly T2[], hex: string, o: { tebal?: number; tepi?: number; belakang?: string; z?: number } = {}): this {
    const h = (o.tebal ?? 0.05) / 2, z = o.z ?? 0;
    this.muka(t.map(([x, y]) => [x, y, z + h] as const), hex, o.tepi ?? 0.035);
    this.muka([...t].reverse().map(([x, y]) => [x, y, z - h] as const), o.belakang ?? hex, o.tepi ?? 0.035);
    for (let i = 0; i < t.length; i++) {
      const a = t[i]!, b = t[(i + 1) % t.length]!;
      this.muka([[a[0], a[1], z + h], [a[0], a[1], z - h], [b[0], b[1], z - h], [b[0], b[1], z + h]], W.putih);
    }
    return this;
  }

  /** Bidang satu sisi tanpa tebal, untuk tempelan kecil. */
  tempel(t: readonly T2[], hex: string, z = 0, tepi = 0): this {
    return this.muka(t.map(([x, y]) => [x, y, z] as const), hex, tepi);
  }

  /** Kotak dengan alas di y=0. */
  kotak(w: number, h: number, d: number, hex: string | { sisi: string; atas?: string; depan?: string }, tepi = 0.03): this {
    const s = typeof hex === 'string' ? hex : hex.sisi;
    const atas = typeof hex === 'string' ? hex : hex.atas ?? s, depan = typeof hex === 'string' ? hex : hex.depan ?? s;
    const x = w / 2, z = d / 2;
    this.muka([[-x, 0, z], [x, 0, z], [x, h, z], [-x, h, z]], depan, tepi);
    this.muka([[x, 0, -z], [-x, 0, -z], [-x, h, -z], [x, h, -z]], s, tepi);
    this.muka([[x, 0, z], [x, 0, -z], [x, h, -z], [x, h, z]], s, tepi);
    this.muka([[-x, 0, -z], [-x, 0, z], [-x, h, z], [-x, h, -z]], s, tepi);
    this.muka([[-x, h, z], [x, h, z], [x, h, -z], [-x, h, -z]], atas, tepi);
    return this.muka([[-x, 0, -z], [x, 0, -z], [x, 0, z], [-x, 0, z]], s);
  }

  /** Badan bersegi: daftar cincin [y, rx, rz] dari bawah ke atas. */
  tabung(cincin: readonly T3[], tapak: readonly T2[], hex: string | readonly string[], o: { tepi?: number; hexTepi?: string; lewati?: number[]; geserZ?: number[] } = {}): this {
    const n = tapak.length;
    const t = (k: number, i: number): T3 => {
      const [y, rx, rz] = cincin[k]!, [x, z] = tapak[i % n]!;
      return [x * rx, y, z * rz + (o.geserZ?.[k] ?? 0)];
    };
    const hexDi = (k: number) => (typeof hex === 'string' ? hex : hex[Math.min(k, hex.length - 1)]!);
    for (let k = 0; k < cincin.length - 1; k++) for (let i = 0; i < n; i++) {
      if (o.lewati?.includes(i)) continue;
      const kecil = cincin[k + 1]![1] < 1e-3;
      const q = kecil ? [t(k, i), t(k, i + 1), t(k + 1, i)] : [t(k, i), t(k, i + 1), t(k + 1, i + 1), t(k + 1, i)];
      this.muka(q, hexDi(k), o.tepi ?? 0, o.hexTepi);
    }
    if (!o.lewati) {
      const a = cincin.length - 1;
      if (cincin[a]![1] > 1e-3) this.muka(tapak.map((_, i) => t(a, i)), hexDi(a), o.tepi ?? 0, o.hexTepi);
      this.muka(tapak.map((_, i) => t(0, n - 1 - i)), hexDi(0), 0);
    }
    return this;
  }

  geo(): BufferGeometry {
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(this.p, 3));
    g.setAttribute('color', new Float32BufferAttribute(this.c, 3));
    g.setAttribute('uv', new Float32BufferAttribute(this.u, 2));
    g.computeVertexNormals();
    return g;
  }
}

/** Menyusutkan poligon ke dalam sejauh d; aman untuk potongan kecil dan sudut lancip. */
function susut(q: Vector2[], d0: number): Vector2[] {
  const tengah = q.reduce((a, b) => a.add(b), new Vector2()).divideScalar(q.length);
  const d = Math.min(d0, 0.32 * Math.min(...q.map((t) => t.distanceTo(tengah))));
  return q.map((t, i) => {
    const s = q[(i + q.length - 1) % q.length]!, l = q[(i + 1) % q.length]!;
    const a = t.clone().sub(s).normalize(), b = l.clone().sub(t).normalize();
    const na = new Vector2(-a.y, a.x), nb = new Vector2(-b.y, b.x);
    const arah = na.clone().add(nb);
    if (arah.lengthSq() < 1e-6) return t.clone().addScaledVector(na, d);
    arah.normalize();
    return t.clone().addScaledVector(arah, Math.min(d / Math.max(0.3, arah.dot(na)), d * 2.6));
  });
}

/** Lingkaran bersegi sebagai titik 2D. */
export const bundar = (r: number, n = 8, x = 0, y = 0, ry = r, putar = 0.5): T2[] =>
  Array.from({ length: n }, (_, i) => { const a = ((i + putar) / n) * Math.PI * 2; return [x + Math.cos(a) * r, y + Math.sin(a) * ry] as const; });
export const persegi = (w: number, h: number, x = 0, y = 0): T2[] =>
  [[x - w / 2, y - h / 2], [x + w / 2, y - h / 2], [x + w / 2, y + h / 2], [x - w / 2, y + h / 2]];
