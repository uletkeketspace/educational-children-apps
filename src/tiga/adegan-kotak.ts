import { Group, InstancedMesh, Matrix4, Mesh, Plane, PlaneGeometry, Quaternion, Vector3, type Raycaster } from 'three';
import type { Adegan } from '../mesin/tipe';
import type { AdeganTiga, Alat, Kamera, Label, Letak } from './adegan-dasar';
import { bendaTebal } from './benda';
import { ayun, pegas } from './gerak';
import { Rakit } from './rakit';
import { W } from './warna';

type A = Extract<Adegan, { jenis: 'kotak' }>;
const L = 2.02, D = 1.9, S = 1.12;

/** Kotak-kotak berisi benda. Benda bisa diseret; ketuk kotak untuk menaruh, ketuk isinya untuk mengambil. */
export class AdeganKotak implements AdeganTiga {
  readonly grup = new Group();
  kamera!: Kamera; tokoh!: Letak; lipa!: Letak;
  /** Potret: kotak 2×2 supaya benda cukup besar untuk jari. */
  private tinggi = false;
  private bayang: Mesh[] = [];
  private inst: InstancedMesh;
  private pos: Vector3[] = [];
  private milik: number[] = [];
  private kotak: Mesh[] = [];
  private alas: Mesh;
  private bingkai: Mesh;
  private a: A;
  private seret: { i: number; asal: number; geser: boolean } | null = null;
  private turunDi: Vector3 | null = null;
  private utama = -1;

  constructor(a: A, private alat: Alat) {
    this.a = a;
    const { bahan } = alat;
    const r = new Rakit(), t = 0.07, h = 0.42;
    r.kotak(L, 0.06, D, { sisi: W.kraf, atas: W.krem }, 0.03);
    r.di(0, 0.02, D / 2).kotak(L, h, t, W.kraf, 0.022).di(0, 0.02, -D / 2).kotak(L, h + 0.12, t, W.kraf, 0.022);
    for (const s of [-1, 1]) r.di((s * L) / 2, 0.02).kotak(t, h, D, W.kraf, 0.022);
    // Pita bernomor kosong di depan kotak agar terbaca sebagai kemasan
    r.di(0, 0.05, D / 2 + 0.04).tempel([[-0.32, 0.05], [0.32, 0.05], [0.32, 0.32], [-0.32, 0.32]], W.putih, 0, 0.02);
    const g = r.geo();
    a.kotak.forEach(() => {
      const m = new Mesh(g, bahan.kraf);
      const b = new Mesh(new PlaneGeometry(L * 1.35, D * 1.4), bahan.bayang);
      b.rotation.x = -Math.PI / 2; 
      this.bayang.push(b); this.kotak.push(m); this.grup.add(m, b);
    });
    const f = new Rakit();
    f.kotak(L + 0.3, 0.05, D + 0.3, W.kuning, 0.05);
    this.bingkai = new Mesh(f.geo(), bahan.serat);
    this.bingkai.visible = false;
    const n = new Rakit();
    n.di(0, 0.02, 3.35, -Math.PI / 2).lembar([[-3.3, -0.72], [3.3, -0.72], [3.45, 0.7], [-3.45, 0.7]], W.biruMuda, { tepi: 0.05, tebal: 0.03 });
    this.alas = new Mesh(n.geo(), bahan.lecek);
    this.alas.visible = !!a.aktif;
    const total = a.kotak.reduce((x, y) => x + y, 0) + a.sisa;
    this.inst = new InstancedMesh(bendaTebal(a.benda), bahan.serat, Math.max(1, total));
    this.inst.frustumCulled = false;
    this.grup.add(this.bingkai, this.alas, this.inst);
    a.kotak.forEach((k, i) => { for (let j = 0; j < k; j++) this.milik.push(i); });
    for (let j = 0; j < a.sisa; j++) this.milik.push(-1);
    this.tata(false);
  }

  tata(tinggi: boolean) {
    this.tinggi = tinggi;
    const aktif = !!this.a.aktif;
    this.kamera = tinggi ? { target: [0, 0.85, aktif ? 1.05 : 0.3], lebar: 2.9, tinggi: aktif ? 3.75 : 2.9, tunduk: 0.78 }
      : { target: [0, 0.85, aktif ? 1.3 : 0.8], lebar: 4.75, tinggi: aktif ? 3.35 : 2.9, tunduk: 0.6 };
    this.tokoh = tinggi ? { x: -1.45, z: -2.0, s: 0.85, ry: 0.25 } : { x: -2.6, z: -1.35, s: 0.92, ry: 0.25 };
    this.lipa = tinggi ? { x: 1.5, z: -1.95, s: 0.95, ry: 0.5 } : { x: 2.75, z: -1.2, s: 1.05, ry: 0.5 };
    this.kotak.forEach((m, i) => { m.position.set(this.xKotak(i), 0.02, this.zKotak(i)); this.bayang[i]!.position.set(this.xKotak(i), 0.013, this.zKotak(i) + 0.05); });
    this.alas.scale.x = tinggi ? 0.78 : 1; this.alas.position.z = tinggi ? 0.55 : 0;
    this.alat.gerak.batal('benda');
    this.pos = this.tujuan();
    this.tulis();
    if (this.a.sorot != null) this.bingkai.position.set(this.xKotak(this.a.sorot), 0, this.zKotak(this.a.sorot));
  }
  private xKotak(i: number) { return this.tinggi ? (i % 2 ? 1.17 : -1.17) : (i - (this.a.kotak.length - 1) / 2) * 2.28; }
  private zKotak(i: number) { return this.tinggi ? (i < 2 ? -0.45 : 1.68) : 0.75; }
  /** Letak setiap benda menurut pemiliknya. */
  private tujuan(): Vector3[] {
    const urut = new Map<number, number>(), jumlah = new Map<number, number>();
    for (const m of this.milik) jumlah.set(m, (jumlah.get(m) ?? 0) + 1);
    return this.milik.map((m) => {
      const k = urut.get(m) ?? 0, n = jumlah.get(m)!;
      urut.set(m, k + 1);
      if (m < 0) {
        const lebar = this.tinggi ? 6 : 8, kol = Math.min(lebar, n);
        return new Vector3(((k % lebar) - (kol - 1) / 2) * 0.76, 0.05, (this.tinggi ? 3.57 : 3.02) + Math.floor(k / lebar) * 0.62);
      }
      const kol = n <= 4 ? 2 : 3, brs = Math.ceil(n / kol);
      return new Vector3(this.xKotak(m) + ((k % kol) - (kol - 1) / 2) * 0.6, 0.09, this.zKotak(m) + (Math.floor(k / kol) - (brs - 1) / 2) * 0.56);
    });
  }
  private tulis() {
    const m = new Matrix4(), q = new Quaternion(), s = new Vector3(S, S, S);
    this.pos.forEach((p, i) => this.inst.setMatrixAt(i, m.compose(p, q, s)));
    this.inst.instanceMatrix.needsUpdate = true;
    this.inst.boundingSphere = null;
  }

  perbarui(baru: Adegan) {
    if (baru.jenis !== 'kotak') return;
    const kini = baru.kotak.map((_, i) => this.milik.filter((m) => m === i).length);
    const lepas: number[] = [];
    const ambil = (dari: number, n: number) => {
      const xs = this.milik.map((m, i) => [m, i] as const).filter(([m]) => m === dari).map(([, i]) => i).reverse();
      if (xs.includes(this.utama)) { xs.splice(xs.indexOf(this.utama), 1); xs.unshift(this.utama); }
      for (const i of xs.slice(0, n)) lepas.push(i);
    };
    baru.kotak.forEach((n, i) => ambil(i, Math.max(0, kini[i]! - n)));
    ambil(-1, Math.max(0, this.milik.filter((m) => m < 0).length - baru.sisa));
    baru.kotak.forEach((n, i) => { for (let j = kini[i]!; j < n; j++) { const x = lepas.shift(); if (x !== undefined) this.milik[x] = i; } });
    for (const x of lepas) this.milik[x] = -1;
    this.a = baru;
    this.utama = -1;
    this.pindah();
    const s = baru.sorot;
    this.bingkai.visible = s != null;
    if (s != null) this.bingkai.position.set(this.xKotak(s), 0, this.zKotak(s));
    this.kotak.forEach((m, i) => { m.position.y = s === i ? 0.06 : 0.02; });
  }
  private pindah() {
    const dari = this.pos.map((p) => p.clone()), ke = this.tujuan();
    if (dari.every((p, i) => p.distanceTo(ke[i]!) < 1e-3)) return this.tulis();
    this.alat.gerak.main('benda', 340, (t) => {
      this.pos.forEach((p, i) => {
        p.lerpVectors(dari[i]!, ke[i]!, t);
        p.y += Math.sin(Math.PI * Math.min(1, t)) * Math.min(0.9, dari[i]!.distanceTo(ke[i]!) * 0.3);
      });
      this.tulis();
    }, { e: ayun });
  }
  /** Kotak di bawah titik lantai, atau -1. */
  private kotakDi(p: Vector3) { return this.a.kotak.findIndex((_, i) => Math.abs(p.x - this.xKotak(i)) < 1.12 && Math.abs(p.z - this.zKotak(i)) < 1.06); }
  private lantai(r: Raycaster, y = 0.3) { return r.ray.intersectPlane(new Plane(new Vector3(0, 1, 0), -y), new Vector3()); }

  sentuh(fase: 'turun' | 'geser' | 'naik', r: Raycaster): boolean {
    const p = this.lantai(r);
    if (fase === 'turun') {
      if (!p) return false;
      this.turunDi = p;
      const kena = this.a.aktif ? r.intersectObject(this.inst)[0]?.instanceId : undefined;
      if (kena !== undefined) { this.seret = { i: kena, asal: this.milik[kena]!, geser: false }; return true; }
      return this.kotakDi(p) >= 0;
    }
    if (fase === 'geser') {
      const s = this.seret;
      if (!s || !p || !this.turunDi) return false;
      if (!s.geser && p.distanceTo(this.turunDi) < 0.18) return true;
      s.geser = true;
      this.alat.gerak.batal('benda');
      const q = this.lantai(r, 0.75)!;
      this.pos[s.i]!.set(q.x, 0.65, q.z);
      this.tulis();
      return true;
    }
    const s = this.seret, awal = this.turunDi;
    this.seret = null; this.turunDi = null;
    if (!awal) return false;
    if (s?.geser) {
      const ke = p ? this.kotakDi(p) : -1;
      this.utama = s.i;
      if (ke === s.asal) this.pindah();
      else {
        if (s.asal >= 0) this.alat.kirim({ jenis: 'ambil', kotak: s.asal });
        if (ke >= 0) this.alat.kirim({ jenis: 'taruh', kotak: ke });
      }
      return true;
    }
    const k = this.kotakDi(awal);
    if (!this.a.aktif) { if (k >= 0) this.alat.kirim({ jenis: 'pilih-kotak', kotak: k }); return k >= 0; }
    if (s && s.asal >= 0) this.alat.kirim({ jenis: 'ambil', kotak: s.asal });
    else if (k >= 0) this.alat.kirim({ jenis: 'taruh', kotak: k });
    return true;
  }
  /** Goyang kecil sebagai tanggapan sentuhan. */
  goyang(k: number) {
    const m = this.kotak[k];
    if (m) this.alat.gerak.main(`goyang${k}`, 380, (t) => { m.rotation.z = Math.sin(t * Math.PI * 3) * 0.05 * (1 - t); }, { e: pegas });
  }
  label(): Label[] { return this.a.kotak.map((_, i) => ({ teks: `Kotak ${i + 1}`, di: [this.xKotak(i), 0.22, this.zKotak(i) + D / 2 + 0.06], gaya: 'kecil' })); }
  buang() { this.inst.dispose(); }
}
