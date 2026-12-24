export type Acak = () => number;
/** mulberry32: benih yang sama memberi soal yang sama setelah muat ulang. */
export function buatAcak(benih: number): Acak {
  let t = benih >>> 0;
  return () => {
    t = (t + 0x6d2b79f5) >>> 0;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}
export const bulat = (r: Acak, min: number, maks: number) => min + Math.floor(r() * (maks - min + 1));
export const pilih = <T>(r: Acak, xs: readonly T[]): T => xs[Math.floor(r() * xs.length)]!;
export function kocok<T>(r: Acak, xs: readonly T[]): T[] {
  const y = [...xs];
  for (let i = y.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [y[i], y[j]] = [y[j]!, y[i]!];
  }
  return y;
}
/** FNV-1a: benih per langkah dari teks. */
export function benihDari(s: string): number {
  let h = 2166136261;
  for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
}
