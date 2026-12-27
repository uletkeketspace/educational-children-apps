/** Tanggal lokal ditulis `YYYY-MM-DD`, jadi bisa dibandingkan sebagai teks. */
let geser = 0;
/** Hanya dipakai mode uji untuk mencoba hari berikutnya tanpa menunggu. */
export const aturGeserHari = (n: number) => { geser = n; };

/** Tanggal lokal perangkat, bukan UTC. */
export function tanggalLokal(d = new Date()): string {
  const x = geser ? new Date(d.getFullYear(), d.getMonth(), d.getDate() + geser) : d;
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
}
// Hitungan hari memakai UTC supaya hari yang berisi 23 atau 25 jam tidak menggeser hasil.
const nomorHari = (t: string) => { const [y, m, d] = t.split('-').map(Number); return Date.UTC(y!, m! - 1, d!) / 86_400_000; };
export const tambahHari = (t: string, n: number) => new Date((nomorHari(t) + n) * 86_400_000).toISOString().slice(0, 10);
/** Banyak hari dari `a` ke `b`; negatif bila `b` lebih dulu. */
export const selisihHari = (a: string, b: string) => nomorHari(b) - nomorHari(a);
