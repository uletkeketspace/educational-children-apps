export const luncur = (t: number) => 1 - (1 - t) ** 3;
export const ayun = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
/** Kertas yang membuka: lewat sedikit, lalu kembali. */
export const pegas = (t: number) => { const c = 1.35; return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2; };

interface Animasi { kunci: string; mulai: number; tunda: number; lama: number; f: (t: number) => void; e: (t: number) => number; beres: (() => void) | undefined }

/** Penjadwal animasi. Kosong berarti panggung tidak perlu digambar ulang. */
export class Gerak {
  private xs: Animasi[] = [];
  constructor(private bangun: () => void, public dikurangi: boolean) {}
  get sibuk() { return this.xs.length > 0; }
  main(kunci: string, lama: number, f: (t: number) => void, o: { e?: (t: number) => number; tunda?: number; beres?: () => void } = {}) {
    this.batal(kunci);
    if (this.dikurangi) { f(1); o.beres?.(); this.bangun(); return; }
    this.xs.push({ kunci, mulai: performance.now(), tunda: o.tunda ?? 0, lama, f, e: o.e ?? luncur, beres: o.beres });
    if (!o.tunda) f((o.e ?? luncur)(0));
    this.bangun();
  }
  batal(kunci: string) { this.xs = this.xs.filter((a) => a.kunci !== kunci); }
  kosongkan() { this.xs = []; }
  langkah(kini: number) {
    for (const a of [...this.xs]) {
      const t = (kini - a.mulai - a.tunda) / a.lama;
      if (t < 0 || !this.xs.includes(a)) continue;
      if (t >= 1) { this.xs = this.xs.filter((x) => x !== a); a.f(1); a.beres?.(); } else a.f(a.e(t));
    }
  }
}
