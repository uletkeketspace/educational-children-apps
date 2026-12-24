import { CanvasTexture, DoubleSide, MeshBasicMaterial, MeshLambertMaterial, RepeatWrapping, SRGBColorSpace, type Texture } from 'three';
import { buatAcak } from '../mesin/acak';

/** Tekstur 256×256 digambar dari kode; tidak ada unduhan. */
function kanvas(gambar: (c: CanvasRenderingContext2D, r: () => number) => void, benih: number): Texture {
  const k = document.createElement('canvas');
  k.width = k.height = 256;
  gambar(k.getContext('2d')!, buatAcak(benih));
  const t = new CanvasTexture(k);
  t.colorSpace = SRGBColorSpace;
  t.wrapS = t.wrapT = RepeatWrapping;
  t.anisotropy = 4;
  return t;
}
const serat = (c: CanvasRenderingContext2D, r: () => number, dasar: string, kuat: number) => {
  c.fillStyle = dasar; c.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2600; i++) {
    c.fillStyle = `rgba(${r() < 0.5 ? '90,70,50' : '255,255,255'},${r() * kuat})`;
    c.fillRect(r() * 256, r() * 256, 1 + r() * 2, 1 + r() * 2);
  }
  c.lineWidth = 0.8;
  for (let i = 0; i < 190; i++) {
    const x = r() * 256, y = r() * 256, a = r() * 6.3, p = 6 + r() * 16;
    c.strokeStyle = `rgba(${r() < 0.55 ? '110,85,60' : '255,255,255'},${kuat * (0.5 + r())})`;
    c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(a) * p, y + Math.sin(a) * p, x + Math.cos(a + 0.5) * p * 1.6, y + Math.sin(a + 0.5) * p * 1.6); c.stroke();
  }
};
const lecek = (c: CanvasRenderingContext2D, r: () => number) => {
  serat(c, r, '#f7f5f0', 0.08);
  // Bidang-bidang segitiga acak dengan terang berbeda: kertas yang pernah diremas.
  const n = 7, g = 256 / n, p: [number, number][][] = [];
  for (let y = 0; y <= n; y++) { p.push([]); for (let x = 0; x <= n; x++) p[y]!.push([x * g + (x % n ? (r() - 0.5) * g * 0.8 : 0), y * g + (y % n ? (r() - 0.5) * g * 0.8 : 0)]); }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const a = p[y]![x]!, b = p[y]![x + 1]!, d = p[y + 1]![x]!, e = p[y + 1]![x + 1]!;
    for (const t of r() < 0.5 ? [[a, b, d], [b, e, d]] : [[a, b, e], [a, e, d]]) {
      const v = r();
      c.fillStyle = v < 0.5 ? `rgba(80,65,50,${v * 0.2})` : `rgba(255,255,255,${(v - 0.5) * 0.9})`;
      c.beginPath(); for (const q of t) c.lineTo(q![0], q![1]); c.closePath(); c.fill();
      c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = 0.9; c.stroke();
    }
  }
};

export type NamaBahan = 'serat' | 'kraf' | 'lecek';
/** Bahan dipakai bersama oleh semua adegan pada satu panggung, lalu dibuang sekaligus. */
export class Bahan {
  private tekstur: Texture[] = [];
  readonly serat = this.buat((c, r) => serat(c, r, '#fbf9f4', 0.13), 11);
  readonly kraf = this.buat((c, r) => serat(c, r, '#efe6d8', 0.34), 23);
  readonly lecek = this.buat(lecek, 37);
  readonly bayang: MeshBasicMaterial;

  constructor() {
    const t = kanvas((c) => {
      const g = c.createRadialGradient(128, 128, 10, 128, 128, 126);
      g.addColorStop(0, 'rgba(60,50,40,.42)'); g.addColorStop(0.55, 'rgba(60,50,40,.2)'); g.addColorStop(1, 'rgba(60,50,40,0)');
      c.clearRect(0, 0, 256, 256); c.fillStyle = g; c.fillRect(0, 0, 256, 256);
    }, 1);
    this.tekstur.push(t);
    this.bayang = new MeshBasicMaterial({ map: t, transparent: true, depthWrite: false });
  }
  private buat(g: (c: CanvasRenderingContext2D, r: () => number) => void, benih: number) {
    const map = kanvas(g, benih);
    this.tekstur.push(map);
    return new MeshLambertMaterial({ map, vertexColors: true, side: DoubleSide, flatShading: true });
  }
  buang() {
    for (const t of this.tekstur) t.dispose();
    for (const m of [this.serat, this.kraf, this.lecek, this.bayang]) m.dispose();
  }
}
