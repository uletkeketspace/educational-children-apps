import { Group, Mesh, PlaneGeometry } from 'three';
import type { Tokoh } from '../mesin/kemajuan';
import type { Ekspresi } from '../mesin/tipe';
import type { Bahan } from './bahan';
import { ayun, pegas, type Gerak } from './gerak';
import { bundar, persegi, PERSEGI_POTONG, Rakit, segi } from './rakit';
import { W, WARNA_BAJU, WARNA_KULIT } from './warna';

const HITAM = '#33383F';

/** Alis, mata, dan mulut dari potongan kertas kecil. Bidang wajah ada di z = 0. */
function wajah(e: Ekspresi, pipi: string, putri: boolean) {
  const r = new Rakit();
  const mata = (x: number) => {
    if (e === 'senang') {
      // Mata tersenyum: lengkung tipis.
      const t = Array.from({ length: 6 }, (_, i) => { const a = Math.PI * (0.1 + (0.8 * i) / 5); return [x + Math.cos(a) * 0.085, 0.0 + Math.sin(a) * 0.075] as const; });
      const b = [...t].reverse().map(([p, q]) => [x + (p - x) * 0.62, q * 0.62 - 0.005] as const);
      return void r.di().tempel([...t, ...b], HITAM, 0.012);
    }
    const besar = e === 'terkejut' ? 1.22 : 1;
    r.di().tempel(bundar(0.062 * besar, 10, x, 0.02, 0.088 * besar), HITAM, 0.012);
    const [gx, gy] = e === 'berpikir' ? [0.024, 0.045] : [0.02, 0.03];
    r.tempel(bundar(0.022, 6, x + gx, 0.02 + gy), W.putih, 0.018);
    if (putri) { const s = Math.sign(x); r.tempel(s > 0 ? [[x + 0.05, 0.06], [x + 0.115, 0.105], [x + 0.045, 0.1]] : [[x - 0.045, 0.1], [x - 0.115, 0.105], [x - 0.05, 0.06]], HITAM, 0.012); }
  };
  mata(-0.17); mata(0.17);
  const alis = (x: number, naik: number, miring: number) => r.di(x, 0.17 + naik, 0.012, 0, 0, miring).tempel(persegi(0.13, 0.028), HITAM);
  const [n1, m1, n2, m2] = { netral: [0, 0.08, 0, -0.08], berpikir: [0.06, 0.2, 0.01, -0.1], senang: [0.03, 0.18, 0.03, -0.18], terkejut: [0.07, 0.1, 0.07, -0.1], menyemangati: [0.02, 0, 0.02, 0] }[e] as [number, number, number, number];
  alis(-0.17, n1, m1); alis(0.17, n2, m2);
  r.di().tempel(bundar(0.062, 8, -0.27, -0.12, 0.045), pipi, 0.008).tempel(bundar(0.062, 8, 0.27, -0.12, 0.045), pipi, 0.008);
  const senyum = (w: number, d: number, isi = false) => {
    const a = Array.from({ length: 7 }, (_, i) => { const t = -1 + (2 * i) / 6; return [t * w, -0.17 - d * (1 - t * t)] as const; });
    const b = isi ? [[w, -0.155] as const, [-w, -0.155] as const] : [...a].reverse().map(([x, y]) => [x * 0.9, y + 0.026] as const);
    r.tempel([...a, ...b], isi ? '#9C4B3E' : HITAM, 0.012);
    if (isi) r.tempel(persegi(w * 1.3, 0.026, 0, -0.172), W.putih, 0.018);
  };
  if (e === 'terkejut') r.tempel(bundar(0.05, 9, 0, -0.2, 0.065), '#9C4B3E', 0.012);
  else if (e === 'berpikir') r.di(0.03, 0, 0, 0, 0, 0.06).tempel(persegi(0.11, 0.028, 0, -0.19), HITAM, 0.012);
  else if (e === 'netral') senyum(0.085, 0.04);
  else senyum(0.115, 0.1, true);
  return r.geo();
}

/** Anak penjelajah dari kertas. Kaki di y = 0, tinggi kira-kira 2,75. */
export class TokohKertas {
  readonly grup = new Group();
  private kepala = new Group();
  private lengan = [new Group(), new Group()] as const;
  private wajah: Mesh;
  private ekspresi: Ekspresi = 'netral';
  private pose = { ka: 0, ki: 0, kaDepan: 0, miring: 0 };
  private geos: Partial<Record<Ekspresi, ReturnType<typeof wajah>>> = {};

  constructor(private t: Tokoh, bahan: Bahan, private gerak: Gerak, private kunci = 'tokoh') {
    const baju = WARNA_BAJU[t.baju]!, kulit = WARNA_KULIT[t.kulit]!, putri = t.jenis === 'putri';
    const o8 = segi(8), o6 = segi(6);
    const b = new Rakit();
    // Sepatu
    for (const x of [-0.19, 0.19]) b.di(x, 0, 0.09).tabung([[0, 0.15, 0.23], [0.11, 0.15, 0.22], [0.19, 0.11, 0.13]], PERSEGI_POTONG, [W.krafTua, W.kraf], { tepi: 0.012, geserZ: [0, 0, -0.06] });
    if (putri) {
      // Rok panjang longgar dan tunik; lipitnya terlihat dari sisi yang bergantian maju.
      const lipit = segi(16).map(([x, z], i) => [x * (i % 2 ? 1 : 0.9), z * (i % 2 ? 1 : 0.9)] as const);
      b.di().tabung([[0.09, 0.52, 0.44], [0.62, 0.42, 0.35]], lipit, baju.tua, { tepi: 0.009, hexTepi: baju.dasar });
      b.tabung([[0.07, 0.535, 0.455], [0.1, 0.53, 0.45]], lipit, W.putih);
      b.tabung([[0.5, 0.53, 0.43], [1.05, 0.41, 0.32], [1.6, 0.34, 0.26]], o8, [baju.dasar, baju.dasar], { tepi: 0.011, hexTepi: baju.muda });
      b.tabung([[0.48, 0.54, 0.44], [0.515, 0.537, 0.437]], o8, W.putih);
      b.di(0, 0.52, 0.405, -0.19).tempel(persegi(0.13, 0.56, 0, 0.28), baju.muda, 0.02, 0.012);
    } else {
      for (const x of [-0.18, 0.18]) b.di(x).tabung([[0.12, 0.17, 0.18], [0.98, 0.2, 0.22]], o6, '#5C6D79', { tepi: 0.009, hexTepi: '#8595A0' });
      b.di().tabung([[0.72, 0.47, 0.35], [1.2, 0.41, 0.3], [1.58, 0.37, 0.27], [1.72, 0.2, 0.18]], o8, baju.dasar, { tepi: 0.011, hexTepi: baju.muda });
      b.tabung([[0.7, 0.48, 0.36], [0.735, 0.477, 0.357]], o8, W.putih);
      // Plaket dan kerah baju koko
      b.di(0, 0.78, 0.335, -0.115).tempel(persegi(0.17, 0.82, 0, 0.42), baju.muda, 0.016, 0.014);
      for (let i = 0; i < 3; i++) b.tempel(bundar(0.026, 6, 0, 0.74 - i * 0.2), baju.tua, 0.026);
      b.di().tabung([[1.63, 0.22, 0.2], [1.76, 0.19, 0.175]], o8, baju.muda, { tepi: 0.012 });
    }
    // Tas penjelajah: tali, badan, tutup, dan kancing
    if (!putri) b.di(0.02, 1.2, 0.33, -0.08, 0, 0.62).tempel(persegi(0.075, 1.12), W.krafTua, 0.03, 0.01);
    else b.di(0.5, 0.84, 0.16).tempel(persegi(0.06, 0.5, 0, 0.2), W.krafTua, 0.1);
    b.di(0.56, 0.56, 0.16, 0, 0.32).kotak(0.4, 0.36, 0.2, W.kraf, 0.018);
    b.di(0.56, 0.56, 0.16, 0, 0.32).lembar([[-0.21, 0.17], [0, 0.11], [0.21, 0.17], [0.21, 0.38], [-0.21, 0.38]], W.krafTua, { z: 0.115, tebal: 0.02, tepi: 0.014 });
    b.tempel(bundar(0.035, 6, 0, 0.18), W.kuning, 0.135);
    const badan = new Mesh(b.geo(), bahan.serat);

    // Lengan panjang berporos di bahu
    this.lengan.forEach((g, i) => {
      const s = i ? 1 : -1, r = new Rakit();
      r.di(0, 0, 0, 0, 0, s * 0.13).tabung([[-0.74, 0.13, 0.14], [-0.35, 0.115, 0.13], [0.02, 0.1, 0.12]], o6, baju.dasar, { tepi: 0.009, hexTepi: baju.muda });
      r.tabung([[-0.77, 0.137, 0.147], [-0.7, 0.137, 0.147]], o6, baju.muda, { tepi: 0.008 });
      r.tabung([[-0.95, 0.055, 0.07], [-0.86, 0.095, 0.105], [-0.76, 0.08, 0.09]], o6, kulit.dasar);
      g.position.set(s * 0.36, 1.52, 0.02);
      g.add(new Mesh(r.geo(), bahan.serat));
    });

    // Kepala berporos di leher
    const k = new Rakit();
    const depan = 0.44;
    if (putri) {
      // Hijab: tudung kepala, bagian leher, lalu juntaian sampai siku
      k.di().tabung([[0.0, 0.33, 0.29], [0.13, 0.5, 0.42], [0.62, 0.55, 0.46], [0.85, 0.46, 0.39], [0.98, 0.22, 0.2]], PERSEGI_POTONG, baju.muda, { tepi: 0.012, hexTepi: baju.dasar, geserZ: [0, 0, 0, -0.03, -0.06] });
      k.di(0, 0.4, 0.44).tempel(bundar(0.395, 12, 0, -0.01, 0.325), baju.dasar, 0.022, 0.012);
      k.tempel(bundar(0.35, 12, 0, -0.02, 0.285), kulit.dasar, 0.034, 0.01);
      const j = new Rakit();
      j.di(0, -1.72).tabung([[0.98, 0.72, 0.47], [1.42, 0.6, 0.43], [1.7, 0.36, 0.33], [1.8, 0.3, 0.27]], segi(10), [baju.muda, baju.muda], { tepi: 0.011, hexTepi: baju.dasar });
      j.tabung([[0.955, 0.73, 0.48], [0.99, 0.725, 0.475]], segi(10), W.putih);
      // Lipatan menyilang di dada
      j.di(0, -1.72).muka([[-0.33, 1.72, 0.33], [0.05, 1.16, 0.5], [0.3, 1.2, 0.49], [0.31, 1.7, 0.34]], W.putih, 0.02);
      const juntai = new Mesh(j.geo(), bahan.serat);
      juntai.position.y = 1.72;
      this.grup.add(juntai);
    } else {
      k.di().tabung([[-0.06, 0.15, 0.15], [0.1, 0.36, 0.33], [0.2, 0.47, 0.42], [0.66, 0.48, 0.42]], PERSEGI_POTONG, kulit.dasar, { tepi: 0.008 });
      for (const s of [-1, 1]) k.di(s * 0.49, 0.36, 0, 0, 0, 0).tabung([[-0.09, 0.045, 0.06], [0.03, 0.065, 0.09], [0.11, 0.04, 0.07]], o6, kulit.dasar);
      // Rambut di belakang dan samping, lalu peci
      k.di().tabung([[0.3, 0.505, 0.45], [0.7, 0.515, 0.46]], PERSEGI_POTONG, '#3A3230', { tepi: 0.01, lewati: [0, 1, 7] });
      for (const s of [-1, 1]) k.di(s * 0.44, 0.44, 0.31, 0, s * 0.62).tempel([[-0.09, 0], [0.09, -0.04], [0.1, 0.26], [-0.1, 0.26]], '#3A3230', 0.03, 0.008);
      k.di().tabung([[0.62, 0.53, 0.475], [0.98, 0.46, 0.41]], PERSEGI_POTONG, '#343C46', { tepi: 0.022 });
      k.tabung([[0.62, 0.535, 0.48], [0.69, 0.522, 0.469]], PERSEGI_POTONG, baju.dasar, { tepi: 0.01 });
    }
    this.kepala.position.y = 1.72;
    this.wajah = new Mesh(this.geoWajah('netral'), bahan.serat);
    this.wajah.position.set(0, putri ? 0.38 : 0.37, putri ? depan + 0.036 : 0.425);
    this.kepala.add(new Mesh(k.geo(), bahan.serat), this.wajah);

    const bayang = new Mesh(new PlaneGeometry(1.9, 1.5), bahan.bayang);
    bayang.rotation.x = -Math.PI / 2; bayang.position.set(0.05, 0.012, 0.02);
    this.grup.add(bayang, badan, this.kepala, ...this.lengan);
    this.terapkan();
  }

  private geoWajah(e: Ekspresi) { return (this.geos[e] ??= wajah(e, WARNA_KULIT[this.t.kulit]!.pipi, this.t.jenis === 'putri')); }
  private terapkan() {
    const { ka, ki, kaDepan, miring } = this.pose;
    this.lengan[0].rotation.z = -ki; this.lengan[1].rotation.z = ka; this.lengan[1].rotation.x = -kaDepan;
    this.kepala.rotation.z = miring;
  }
  jadi(e: Ekspresi) {
    if (e === this.ekspresi) return;
    this.ekspresi = e;
    this.wajah.geometry = this.geoWajah(e);
    const dari = { ...this.pose };
    const ke = {
      netral: { ka: 0, ki: 0, kaDepan: 0, miring: 0 },
      berpikir: { ka: -0.3, ki: 0, kaDepan: 1.88, miring: -0.1 },
      senang: { ka: 2.3, ki: 2.3, kaDepan: 0, miring: 0.06 },
      terkejut: { ka: 0.9, ki: 0.9, kaDepan: 0, miring: 0 },
      menyemangati: { ka: 2.4, ki: 0.25, kaDepan: 0, miring: 0.08 },
    }[e];
    this.gerak.main(`${this.kunci}-pose`, 420, (t) => {
      for (const k of ['ka', 'ki', 'kaDepan', 'miring'] as const) this.pose[k] = dari[k] + (ke[k] - dari[k]) * t;
      this.terapkan();
    }, { e: pegas });
    if (e === 'senang') this.lompat();
  }
  lompat() {
    this.gerak.main(`${this.kunci}-lompat`, 520, (t) => { this.grup.position.y = Math.sin(Math.PI * t) * 0.28; }, { e: ayun });
  }
  /** Geometri wajah yang sedang tidak terpasang tidak ikut dibuang oleh panggung. */
  buang() { for (const g of Object.values(this.geos)) g?.dispose(); }
}
