import { Group, InstancedMesh, Matrix4, Mesh, MeshLambertMaterial, Plane, PlaneGeometry, Vector3, type BufferGeometry, type Raycaster } from 'three';
import type { Adegan } from '../mesin/tipe';
import type { AdeganTiga, Alat, Kamera, Label, Letak } from './adegan-dasar';
import { bendaDatar } from './benda';
import { ayun, pegas } from './gerak';
import { bundar, persegi, Rakit } from './rakit';
import { W } from './warna';

type A = Extract<Adegan, { jenis: 'lembar' }>;
const PITA = ['#FDF3DF', '#E3EEE6'] as const;
const MAKS_K = 10, MAKS_B = 7;

/**
 * Lembar susunan baris × kolom. Bisa dibuka dari lipatan (engsel di bawah baris),
 * dipotong, diputar, diatur ukurannya, dan gambarnya memudar.
 */
export class AdeganLembar implements AdeganTiga {
  readonly grup = new Group();
  kamera!: Kamera; tokoh!: Letak; lipa!: Letak;
  private tinggi = false;
  /** Tinggi pusat lembar. Potret: lembar naik, tokoh berdiri di bawahnya. */
  private yp = 2.5;
  /** Sedikit ke kanan di layar sempit, memberi tempat untuk label di kiri. */
  private xp = 0;
  private selSusun = 0.57;
  private papan = new Group();
  private geoBenda: BufferGeometry;
  private bahanBenda: MeshLambertMaterial;
  private pita: Group[] = [];
  private garis: Mesh | null = null;
  private a: A;
  private sel = 1;
  private bukaT: number;
  private celah = 0;
  private sudut = 0;
  private menyeret = false;
  private bayang: Mesh;

  constructor(a: A, private alat: Alat) {
    this.a = a;
    this.geoBenda = bendaDatar(a.benda);
    this.bahanBenda = alat.bahan.serat.clone();
    this.bahanBenda.transparent = true;
    this.bukaT = a.buka ?? 2;
    this.celah = a.potong ? 1 : 0;
    this.papan.rotation.x = -0.14;
    this.bayang = new Mesh(new PlaneGeometry(1, 1), alat.bahan.bayang);
    this.bayang.rotation.x = -Math.PI / 2;
    this.grup.add(this.papan, this.bayang);
    this.tata(false);
  }
  tata(tinggi: boolean) {
    this.tinggi = tinggi;
    this.yp = tinggi ? 4.5 : 2.5;
    this.xp = tinggi ? 0.3 : 0;
    this.selSusun = tinggi ? 0.5 : 0.57;
    this.kamera = tinggi ? { target: [0, 3.35, 1.2], lebar: 3.95, tinggi: 3.55, tunduk: 0.2 } : { target: [0, 2.35, 1.2], lebar: 4.85, tinggi: 2.85, tunduk: 0.2 };
    this.tokoh = tinggi ? { x: -1.75, z: 1.4, s: 0.8, ry: 0.25 } : { x: -4.05, z: 1, s: 0.98, ry: 0.4 };
    this.lipa = tinggi ? { x: 1.85, z: 1.4, s: 0.95, ry: 0.4 } : { x: 4.15, z: 1.15, s: 0.95, ry: 0.35 };
    this.papan.position.set(this.xp, this.yp, 1.4);
    this.bangun();
  }
  private get melipat() { return this.a.buka !== undefined; }
  private lebar() { return this.a.kolom * this.sel; }

  private bersih() {
    for (const p of this.papan.children.slice()) {
      p.traverse((o) => { if (o instanceof InstancedMesh) o.dispose(); else if (o instanceof Mesh) o.geometry.dispose(); });
      this.papan.remove(p);
    }
    this.pita = []; this.garis = null;
  }
  /** Satu pita berisi beberapa baris; titik asal di kiri-atas. */
  private buatPita(dari: number, n: number): Group {
    const g = new Group(), s = this.sel, { kolom, hitung, pudar = 0 } = this.a, w = kolom * s;
    const r = new Rakit();
    for (let b = 0; b < n; b++) {
      const i = dari + b, y = -b * s;
      const terhitung = hitung !== undefined && i < hitung;
      const hex = hitung !== undefined ? (terhitung ? W.kuning : W.kertas) : pudar >= 1 ? W.kertas : PITA[i % 2]!;
      r.di(0, 0, 0).lembar([[0, y - s], [w, y - s], [w, y], [0, y]], hex, { tebal: 0.05, tepi: 0.035, belakang: W.kraf });
    }
    g.add(new Mesh(r.geo(), this.alat.bahan.lecek));
    if (pudar < 1) {
      const inst = new InstancedMesh(this.geoBenda, this.bahanBenda, n * kolom), m = new Matrix4(), k = s * 0.92;
      for (let b = 0; b < n; b++) for (let c = 0; c < kolom; c++)
        inst.setMatrixAt(b * kolom + c, m.makeScale(k, k, 1).setPosition((c + 0.5) * s, -(b + 0.5) * s, 0.03));
      inst.frustumCulled = false;
      g.add(inst);
    }
    return g;
  }

  private bangun() {
    this.bersih();
    const a = this.a;
    this.bahanBenda.opacity = 1 - (a.pudar ?? 0);
    this.sel = a.seret === 'susun' ? this.selSusun : Math.min((this.tinggi ? 4.9 : 6) / a.kolom, (a.potong ? 3.8 : 4.1) / a.baris, 0.98);
    if (a.seret === 'susun') {
      const s = this.selSusun, r = new Rakit();
      r.di(0, 0, -0.08).lembar(persegi(MAKS_K * s + 0.3, MAKS_B * s + 0.3), '#E3C6A0', { tebal: 0.06, tepi: 0.05 });
      for (let x = 0; x <= MAKS_K; x++) for (let y = 0; y <= MAKS_B; y++) r.di((x - MAKS_K / 2) * s, (y - MAKS_B / 2) * s, -0.045).tempel(bundar(0.028, 4), W.krem);
      this.papan.add(new Mesh(r.geo(), this.alat.bahan.kraf));
    }
    if (this.melipat) {
      // Pita 1 → engsel → pita 2 → engsel → pita 3 dan 4
      this.pita = [this.buatPita(0, 1), this.buatPita(1, 1), this.buatPita(2, 2)];
    } else if (a.potong) {
      this.pita = [this.buatPita(0, a.potong), this.buatPita(a.potong, a.baris - a.potong)];
    } else this.pita = [this.buatPita(0, a.baris)];
    this.papan.add(...this.pita);
    if (a.potong) {
      const r = new Rakit(), w = this.lebar();
      for (let x = -w / 2 - 0.1; x < w / 2; x += 0.34) r.di(x + 0.1, 0, 0).tempel(persegi(0.2, 0.05), W.bata);
      if (a.seret === 'potong') for (const s of [-1, 1]) r.di(s * (w / 2 + 0.32), 0, 0).lembar(bundar(0.24, 10), '#A94F36', { tebal: 0.06, tepi: 0.035 })
        .tempel([[-0.09, 0.03], [0.09, 0.03], [0, 0.14]], W.putih, 0.05).tempel([[0, -0.14], [0.09, -0.03], [-0.09, -0.03]], W.putih, 0.05);
      this.garis = new Mesh(r.geo(), this.alat.bahan.serat);
      this.papan.add(this.garis);
    }
    if (a.seret === 'susun') {
      const r = new Rakit();
      r.di(0, 0, 0.06).lembar(bundar(0.27, 10), '#A94F36', { tebal: 0.06, tepi: 0.035 }).tempel([[-0.13, 0.04], [0.04, -0.13], [0.13, -0.13], [0.13, -0.04], [-0.04, 0.13], [-0.13, 0.13]], W.putih, 0.05);
      const m = new Mesh(r.geo(), this.alat.bahan.serat);
      m.position.set(-MAKS_K * this.selSusun / 2 + this.lebar(), MAKS_B * this.selSusun / 2 - a.baris * this.selSusun, 0.06);
      this.papan.add(m);
    }
    this.susun();
  }

  /** Menata pita menurut bukaan lipatan, celah potongan, dan putaran. */
  private susun() {
    const s = this.sel, a = this.a, x = a.seret === 'susun' ? (-MAKS_K * s) / 2 : -this.lebar() / 2;
    let tinggi: number;
    if (this.melipat) {
      const t1 = Math.min(1, this.bukaT), t2 = Math.max(0, this.bukaT - 1);
      const [p0, p1, p2] = this.pita as [Group, Group, Group];
      tinggi = s * (1 + t1 + 2 * t2);
      const atas = tinggi / 2;
      const engsel = (p: Group, y: number, t: number) => {
        // Terlipat = berada di belakang (sudut π), terbuka = sebidang (sudut 0).
        p.position.set(x, y, -0.03 * (1 - t));
        p.rotation.x = Math.PI * (1 - t);
      };
      p0.position.set(x, atas, 0);
      engsel(p1, atas - s, t1); p1.visible = t1 > 0.001;
      engsel(p2, atas - 2 * s, t2); p2.visible = t2 > 0.001;
    } else if (a.potong) {
      const c = 0.34 * this.celah;
      tinggi = a.baris * s + c;
      this.pita[0]!.position.set(x, tinggi / 2, 0);
      this.pita[1]!.position.set(x, tinggi / 2 - a.potong * s - c, 0);
      this.garis!.position.set(0, tinggi / 2 - a.potong * s - c / 2, 0.04);
    } else {
      tinggi = a.baris * s;
      this.pita[0]!.position.set(x, a.seret === 'susun' ? (MAKS_B * s) / 2 : tinggi / 2, 0);
    }
    this.papan.rotation.z = this.sudut;
    this.bayang.scale.set(this.lebar() * 1.25 + 0.6, 1.3, 1);
    this.bayang.position.set(this.xp, 0.015, 1.5);
  }

  perbarui(baru: Adegan) {
    if (baru.jenis !== 'lembar') return;
    const l = this.a;
    const samaBentuk = l.baris === baru.baris && l.kolom === baru.kolom && l.pudar === baru.pudar && l.hitung === baru.hitung
      && l.seret === baru.seret && l.potong === baru.potong && (l.buka === undefined) === (baru.buka === undefined) && l.benda === baru.benda;
    if (l.benda !== baru.benda) { this.geoBenda.dispose(); this.geoBenda = bendaDatar(baru.benda); }
    const { gerak } = this.alat;
    if (baru.putar && !l.putar) {
      // Putar lembar lama 90°, lalu tampilkan sebagai baris baru.
      this.a = baru;
      gerak.main('lembar', 700, (t) => { this.sudut = (Math.PI / 2) * t; this.papan.rotation.z = this.sudut; }, { e: ayun, beres: () => {
        this.sudut = 0;
        this.a = { ...baru, baris: baru.kolom, kolom: baru.baris };
        this.bangun();
        this.a = baru;
      } });
      return;
    }
    const pindahLembar = l.baris !== baru.baris || l.kolom !== baru.kolom || l.benda !== baru.benda;
    if (!baru.putar) this.sudut = 0;
    this.a = baru;
    if (this.melipat) {
      const dari = pindahLembar || l.buka === undefined ? 0 : this.bukaT, ke = baru.buka!;
      if (!samaBentuk) { this.bukaT = dari; this.bangun(); }
      if (Math.abs(dari - ke) > 1e-3) gerak.main('lembar', 650 * Math.max(1, Math.abs(ke - dari)), (t) => { this.bukaT = dari + (ke - dari) * t; this.susun(); }, { e: Math.abs(ke - dari) > 1 ? ayun : (t) => Math.min(1, pegas(t)) });
      else if (samaBentuk) this.susun();
      return;
    }
    if (samaBentuk) return;
    const celahLama = l.potong ? this.celah : 0;
    this.celah = celahLama;
    this.bangun();
    if (baru.potong && celahLama < 1) gerak.main('lembar', 420, (t) => { this.celah = t; this.susun(); }, { e: pegas });
  }

  sentuh(fase: 'turun' | 'geser' | 'naik', r: Raycaster): boolean {
    if (!this.a.seret) return false;
    if (fase === 'naik') { const m = this.menyeret; this.menyeret = false; return m; }
    if (fase === 'geser' && !this.menyeret) return false;
    this.papan.updateMatrixWorld();
    const n = new Vector3(0, 0, 1).transformDirection(this.papan.matrixWorld), o = new Vector3().setFromMatrixPosition(this.papan.matrixWorld);
    const p = r.ray.intersectPlane(new Plane().setFromNormalAndCoplanarPoint(n, o), new Vector3());
    if (!p) return false;
    this.papan.worldToLocal(p);
    const s = this.sel, a = this.a;
    if (a.seret === 'potong') {
      if (fase === 'turun') { if (Math.abs(p.x) > this.lebar() / 2 + 0.8 || Math.abs(p.y) > 2.7) return false; this.menyeret = true; }
      const k = Math.min(a.baris - 1, Math.max(1, Math.round(((a.baris * s) / 2 - p.y) / s)));
      if (k !== a.potong) this.alat.kirim({ jenis: 'potong', nilai: k });
    } else {
      const x = p.x + (MAKS_K * s) / 2, y = (MAKS_B * s) / 2 - p.y;
      if (fase === 'turun') { if (x < -0.4 || y < -0.4 || x > MAKS_K * s + 0.6 || y > MAKS_B * s + 0.6) return false; this.menyeret = true; }
      const kolom = Math.min(MAKS_K, Math.max(1, Math.round(x / s))), baris = Math.min(MAKS_B, Math.max(1, Math.round(y / s)));
      if (kolom !== a.kolom || baris !== a.baris) this.alat.kirim({ jenis: 'susun', baris, kolom });
    }
    return true;
  }

  label(): Label[] { return this.labelPapan().map((l) => ({ ...l, di: [l.di[0] + this.xp, l.di[1], l.di[2]] })); }
  private labelPapan(): Label[] {
    const a = this.a, s = this.sel, y0 = this.yp, z = 1.5, xs: Label[] = [];
    const putar = !!a.putar, baris = putar ? a.kolom : a.baris, kolom = putar ? a.baris : a.kolom;
    const kiri = a.seret === 'susun' ? (-MAKS_K * s) / 2 : (-kolom * s) / 2, kanan = -kiri;
    if (a.hitung !== undefined) {
      for (let i = 0; i < a.hitung; i++) {
        const y = y0 + (a.baris * s) / 2 - (i + 0.5) * s;
        xs.push({ teks: String(i + 1), di: [kiri - 0.12, y, z], rata: 'kanan', gaya: 'kecil' });
        const terakhir = i === a.baris - 1;
        xs.push({ teks: terakhir && a.label !== 'jumlah' ? '?' : String((i + 1) * a.kolom), di: [kanan + 0.12, y, z], rata: 'kiri', gaya: terakhir ? 'rapat tanya' : 'rapat' });
      }
      return xs;
    }
    const buka = a.buka === undefined ? a.baris : [1, 2, 4][a.buka]!;
    if (a.label === 'baris' || a.label === 'jumlah' || a.label === 'jumlah-tanya') xs.push({ teks: `${buka} baris`, di: [kiri - 0.12, y0, z], rata: 'kanan' });
    if (a.label === 'jumlah' || a.label === 'jumlah-tanya') {
      const tanya = a.label === 'jumlah-tanya' && buka === (a.mundur ? 1 : a.baris);
      xs.push({ teks: tanya ? '?' : String(buka * a.kolom), di: [kanan + 0.12, y0, z], rata: 'kiri', gaya: tanya ? 'tanya' : 'besar' });
    }
    if (a.label === 'ukuran') {
      const atas = a.seret === 'susun' ? (MAKS_B * s) / 2 : (baris * s) / 2;
      if (!a.potong) xs.push({ teks: `${baris} baris`, di: [kiri - 0.12, a.seret === 'susun' ? y0 + atas - (baris * s) / 2 : y0, z], rata: 'kanan' });
      xs.push({ teks: `isi ${kolom}`, di: [a.seret === 'susun' ? kiri + (kolom * s) / 2 : 0, y0 + atas + 0.24, z] });
    }
    if (a.potong && a.label !== 'tidak') {
      const atas = (a.baris * s + 0.34) / 2;
      xs.push({ teks: `${a.potong} baris`, di: [kiri - 0.12, y0 + atas - (a.potong * s) / 2, z], rata: 'kanan' });
      xs.push({ teks: `${a.baris - a.potong} baris`, di: [kiri - 0.12, y0 - atas + ((a.baris - a.potong) * s) / 2, z], rata: 'kanan' });
    }
    return xs;
  }
  buang() { this.geoBenda.dispose(); this.bahanBenda.dispose(); }
}

/** Tambah di kiri (dua tumpukan), kali di kanan (kelompok yang diulang). */
export class AdeganBanding implements AdeganTiga {
  readonly grup = new Group();
  readonly kamera = { target: [0, 2.3, 1] as [number, number, number], lebar: 4.7, tinggi: 2.75, tunduk: 0.2 };
  readonly tokoh = null; readonly lipa = null;
  private x: { a: number; b: number };
  private inst: InstancedMesh;
  private atas = 0;
  constructor(a: Extract<Adegan, { jenis: 'banding' }>, alat: Alat) {
    this.x = a;
    const s = Math.min(3.9 / Math.max(a.a, a.b), 3.5 / a.a, 0.62);
    const r = new Rakit(), titik: [number, number][] = [];
    const lembar = (x: number, y: number, b: number, k: number) => {
      for (let i = 0; i < b; i++) {
        r.di().lembar([[x, y - (i + 1) * s], [x + k * s, y - (i + 1) * s], [x + k * s, y - i * s], [x, y - i * s]], PITA[i % 2]!, { tepi: 0.03, belakang: W.kraf });
        for (let j = 0; j < k; j++) titik.push([x + (j + 0.5) * s, y - (i + 0.5) * s]);
      }
    };
    this.atas = Math.max((a.a * s) / 2, s * 1.4);
    lembar(-2.35 - (a.a * s) / 2, s * 1.25, 1, a.a); lembar(-2.35 - (a.b * s) / 2, -s * 0.25, 1, a.b);
    lembar(2.35 - (a.b * s) / 2, (a.a * s) / 2, a.a, a.b);
    const g = new Group();
    g.position.set(0, 2.3, 1.4); g.rotation.x = -0.14;
    this.inst = new InstancedMesh(bendaDatar(a.benda), alat.bahan.serat, titik.length);
    const m = new Matrix4();
    titik.forEach(([x, y], i) => this.inst.setMatrixAt(i, m.makeScale(s * 0.92, s * 0.92, 1).setPosition(x, y, 0.03)));
    this.inst.frustumCulled = false;
    g.add(new Mesh(r.geo(), alat.bahan.lecek), this.inst);
    this.grup.add(g);
  }
  perbarui() { /* tidak berubah selama tampil */ }
  label(): Label[] {
    const y = 2.3 + this.atas + 0.45;
    return [{ teks: `${this.x.a} + ${this.x.b}`, di: [-2.35, y, 1.4], gaya: 'besar' }, { teks: `${this.x.a} × ${this.x.b}`, di: [2.35, y, 1.4], gaya: 'besar' }];
  }
  buang() { this.inst.dispose(); }
}
