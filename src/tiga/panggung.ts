import { Color, DirectionalLight, Group, HemisphereLight, InstancedMesh, Mesh, PerspectiveCamera, Raycaster, Scene, Vector2, Vector3, WebGLRenderer } from 'three';
import { KINERJA } from '../config/learning';
import type { Tokoh } from '../mesin/kemajuan';
import type { Adegan, Aksi, Ekspresi } from '../mesin/tipe';
import type { AdeganTiga, Alat, Label, Letak } from './adegan-dasar';
import { AdeganKampung, AdeganPilih, AdeganPotret } from './adegan-dunia';
import { AdeganKotak } from './adegan-kotak';
import { AdeganBanding, AdeganLembar } from './adegan-lembar';
import { Bahan } from './bahan';
import { Gerak } from './gerak';
import { buatLatar } from './latar';
import { LipaKertas } from './lipa';
import { TokohKertas } from './tokoh';

export interface Opsi {
  tokoh: Tokoh | null;
  kurangiGerak: boolean;
  wadahLabel: HTMLElement;
  kirim: (a: Aksi) => void;
  /** Konteks WebGL hilang dan tidak kembali: pindah ke versi 2D. */
  gagal: () => void;
  mutuTetap?: boolean;
}

/** Satu kanvas untuk semua adegan. Menggambar hanya saat ada perubahan. */
export class Panggung {
  private r: WebGLRenderer;
  private scene = new Scene();
  private kamera = new PerspectiveCamera(26, 1, 1, 60);
  private bahan = new Bahan();
  private gerak: Gerak;
  private latar = buatLatar(this.bahan);
  private anak: TokohKertas | null = null;
  private lipa: LipaKertas;
  private isi: AdeganTiga | null = null;
  private adegan: Adegan | null = null;
  private minta = 0;
  private w = 1; private h = 1;
  private rasio: number;
  private hidup = true;
  private terakhir = 0; private jumlahBingkai = 0; private waktuSibuk = 0; private turun = 0;
  private fpsAkhir = 0;
  private elLabel: HTMLSpanElement[] = [];
  private jari: number | null = null;
  private buangAcara: (() => void)[] = [];

  constructor(private kanvas: HTMLCanvasElement, private o: Opsi) {
    this.r = new WebGLRenderer({ canvas: kanvas, antialias: true, powerPreference: 'low-power' });
    const ponsel = matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 600;
    this.rasio = Math.min(devicePixelRatio || 1, ponsel ? KINERJA.rasioPikselPonsel : KINERJA.rasioPikselLain);
    this.gerak = new Gerak(() => this.gambar(), o.kurangiGerak);
    this.scene.background = new Color('#FBE8D0');
    const m = new DirectionalLight('#FFF4E4', 1.75);
    m.position.set(-4.5, 6, 9);
    this.scene.add(new HemisphereLight('#FFFDF8', '#F0E2CF', 2.25), m, this.latar.grup, this.latar.hiasan);
    this.lipa = new LipaKertas(this.bahan, this.gerak);
    this.lipa.grup.visible = false;
    this.scene.add(this.lipa.grup);
    if (o.tokoh) { this.anak = new TokohKertas(o.tokoh, this.bahan, this.gerak); this.anak.grup.visible = false; this.scene.add(this.anak.grup); }

    const dengar = <K extends keyof HTMLElementEventMap>(n: K, f: (e: HTMLElementEventMap[K]) => void, op?: AddEventListenerOptions) => {
      kanvas.addEventListener(n, f, op); this.buangAcara.push(() => kanvas.removeEventListener(n, f, op));
    };
    dengar('pointerdown', (e) => { if (this.jari !== null) return; if (this.sentuh('turun', e)) { this.jari = e.pointerId; kanvas.setPointerCapture(e.pointerId); } });
    dengar('pointermove', (e) => { if (e.pointerId === this.jari) this.sentuh('geser', e); });
    const naik = (e: PointerEvent) => { if (e.pointerId === this.jari) { this.jari = null; this.sentuh('naik', e); } };
    dengar('pointerup', naik); dengar('pointercancel', naik);
    const hilang = (e: Event) => { e.preventDefault(); this.hidup = false; o.gagal(); };
    kanvas.addEventListener('webglcontextlost', hilang);
    this.buangAcara.push(() => kanvas.removeEventListener('webglcontextlost', hilang));
    const tampak = () => { this.terakhir = 0; if (!document.hidden) this.gambar(); };
    document.addEventListener('visibilitychange', tampak);
    this.buangAcara.push(() => document.removeEventListener('visibilitychange', tampak));
  }

  private sentuh(fase: 'turun' | 'geser' | 'naik', e: PointerEvent): boolean {
    if (!this.isi?.sentuh) return false;
    const k = this.kanvas.getBoundingClientRect(), r = new Raycaster();
    r.setFromCamera(new Vector2(((e.clientX - k.left) / k.width) * 2 - 1, 1 - ((e.clientY - k.top) / k.height) * 2), this.kamera);
    const ya = this.isi.sentuh(fase, r);
    if (ya) this.gambar();
    return ya;
  }

  private letakkan(g: Group, l: Letak) {
    g.visible = l !== null;
    if (l) { g.position.set(l.x, 0, l.z); g.scale.setScalar(l.s); g.rotation.y = l.ry ?? 0; }
  }

  pasang(a: Adegan, e: Ekspresi) {
    // Susunan yang bisa diatur memakai ukuran sel berbeda, jadi dibuat ulang.
    const ganti = !this.adegan || this.adegan.jenis !== a.jenis || (a.jenis === 'kotak' && this.adegan.jenis === 'kotak'
      && (a.benda !== this.adegan.benda || a.kotak.length !== this.adegan.kotak.length || !!a.aktif !== !!this.adegan.aktif
        || total(a) !== total(this.adegan)));
    if (ganti) {
      this.lepas();
      const alat: Alat = { bahan: this.bahan, gerak: this.gerak, kirim: this.o.kirim };
      this.isi = a.jenis === 'kampung' ? new AdeganKampung(a, alat) : a.jenis === 'kotak' ? new AdeganKotak(a, alat)
        : a.jenis === 'lembar' ? new AdeganLembar(a, alat) : a.jenis === 'banding' ? new AdeganBanding(a, alat)
        : a.jenis === 'pilih' ? new AdeganPilih(a, alat) : new AdeganPotret();
      this.scene.add(this.isi.grup);
      this.tinggi = null;
      this.aturTata();
    } else this.isi!.perbarui(a);
    this.adegan = a;
    this.anak?.jadi(e);
    this.gambar();
  }
  bicara() { if (this.lipa.grup.visible) this.lipa.kepak(); }

  private lepas() {
    if (!this.isi) return;
    this.gerak.kosongkan();
    if (this.anak) this.anak.grup.position.y = 0;
    this.scene.remove(this.isi.grup);
    this.isi.buang?.();
    this.isi.grup.traverse((o) => { if (o instanceof Mesh) o.geometry.dispose(); });
    this.isi = null;
  }

  private tinggi: boolean | null = null;
  private aturTata() {
    if (!this.isi) return;
    const tinggi = this.w / this.h < 1.02;
    if (tinggi !== this.tinggi) {
      this.tinggi = tinggi;
      this.isi.tata?.(tinggi);
      if (this.anak) this.letakkan(this.anak.grup, this.isi.tokoh);
      this.letakkan(this.lipa.grup, this.isi.lipa);
    }
    this.aturKamera();
  }
  private aturKamera() {
    if (!this.isi) return;
    const { target, lebar, tinggi, tunduk } = this.isi.kamera, k = this.kamera, asp = this.w / this.h;
    const tn = Math.tan((k.fov * Math.PI) / 360), jarak = Math.max(tinggi / tn, lebar / (tn * asp));
    const t = new Vector3(...target);
    k.aspect = asp;
    k.position.set(t.x, t.y + Math.sin(tunduk) * jarak, t.z + Math.cos(tunduk) * jarak);
    k.near = Math.max(1, jarak - 12); k.far = jarak + 22;
    k.lookAt(t);
    k.updateProjectionMatrix();
  }
  ukuran(w: number, h: number) {
    if (w < 2 || h < 2) return;
    this.w = w; this.h = h;
    this.r.setPixelRatio(this.rasio);
    this.r.setSize(w, h, false);
    this.aturTata();
    // Langsung digambar agar tidak ada kedipan kosong setelah ukuran berubah.
    this.bingkai();
  }

  private gambar() {
    if (this.minta || !this.hidup || document.hidden) return;
    this.minta = requestAnimationFrame((t) => {
      this.minta = 0;
      if (!this.hidup) return;
      this.gerak.langkah(t);
      this.bingkai();
      if (this.gerak.sibuk) { this.ukurFps(t); this.gambar(); } else this.terakhir = 0;
    });
  }
  private bingkai() {
    if (!this.hidup) return;
    this.r.render(this.scene, this.kamera);
    this.tulisLabel(this.gerak.sibuk && this.adegan?.jenis === 'lembar' ? [] : this.isi?.label() ?? []);
  }
  /** Rata-rata di bawah batas selama 3 detik animasi: kurangi piksel dulu, lalu hiasan. */
  private ukurFps(t: number) {
    if (this.terakhir) { const d = t - this.terakhir; if (d < 1000) { this.waktuSibuk += d; this.jumlahBingkai++; } }
    this.terakhir = t;
    if (this.waktuSibuk < KINERJA.jendelaDetik * 1000) return;
    this.fpsAkhir = (this.jumlahBingkai * 1000) / this.waktuSibuk;
    this.waktuSibuk = this.jumlahBingkai = 0;
    if (this.fpsAkhir >= KINERJA.fpsMin || this.o.mutuTetap) return;
    this.turun++;
    if (this.rasio > 1) { this.rasio = Math.max(1, this.rasio - 0.5); this.ukuran(this.w, this.h); }
    else this.latar.hiasan.visible = false;
  }

  private tulisLabel(xs: Label[]) {
    const w = this.o.wadahLabel;
    while (this.elLabel.length < xs.length) { const s = document.createElement('span'); this.elLabel.push(s); w.append(s); }
    this.elLabel.forEach((el, i) => {
      const l = xs[i];
      el.hidden = !l;
      if (!l) return;
      const p = new Vector3(...l.di).project(this.kamera);
      if (el.textContent !== l.teks) el.textContent = l.teks;
      el.className = `label ${l.gaya ?? ''}`;
      const x = (((p.x + 1) / 2) * this.w).toFixed(1), y = (((1 - p.y) / 2) * this.h).toFixed(1), rata = l.rata === 'kanan' ? '100%' : l.rata === 'kiri' ? '0%' : '50%';
      // Persen mengacu pada lebar label sendiri, jadi label dijepit di dalam layar tanpa mengukur tata letak.
      const st = `translate(clamp(4px, ${x}px - ${rata}, ${this.w - 4}px - 100%), calc(${y}px - 50%))`;
      if (el.style.transform !== st) el.style.transform = st;
    });
  }

  statistik() {
    const i = this.r.info;
    return { drawCall: i.render.calls, segitiga: i.render.triangles, geometri: i.memory.geometries, tekstur: i.memory.textures, fps: Math.round(this.fpsAkhir), rasio: this.rasio, turun: this.turun };
  }
  buang() {
    this.hidup = false;
    cancelAnimationFrame(this.minta);
    this.lepas();
    for (const f of this.buangAcara) f();
    this.scene.traverse((o) => { if (o instanceof InstancedMesh) o.dispose(); if (o instanceof Mesh) o.geometry.dispose(); });
    this.anak?.buang();
    this.bahan.buang();
    this.r.dispose();
    for (const e of this.elLabel) e.remove();
  }
}
const total = (a: Extract<Adegan, { jenis: 'kotak' }>) => a.kotak.reduce((x, y) => x + y, 0) + a.sisa;
