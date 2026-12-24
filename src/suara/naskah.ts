import { ISI_BAB } from '../../content/bab';
import { NAMA_CERITA, TEMPLAT } from '../../content/templat-cerita';
import { isiKalimat, pasanganNama } from '../mesin/cerita';
import { bacaLisan, berkasKalimat, DIALOG, type Emosi } from './dialog';
import { puncak, susunIntonasi, type Potongan } from './intonasi';

export interface Naskah { berkas: string; id: string; lisan: string; potongan: Potongan[] }

const SATUAN = ['nol', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'delapan', 'sembilan', 'sepuluh', 'sebelas'];
export function terbilang(n: number): string {
  if (n < 12) return SATUAN[n]!;
  if (n < 20) return `${SATUAN[n - 10]} belas`;
  if (n < 100) return `${SATUAN[Math.floor(n / 10)]} puluh${n % 10 ? ` ${SATUAN[n % 10]}` : ''}`;
  if (n < 200) return `seratus${n % 100 ? ` ${terbilang(n - 100)}` : ''}`;
  return `${SATUAN[Math.floor(n / 100)]} ratus${n % 100 ? ` ${terbilang(n % 100)}` : ''}`;
}
const lafal = (s: string) => bacaLisan(s).replace(/\d+/g, (n) => terbilang(Number(n)));

/** Semua kalimat cerita yang mungkin muncul di bab yang sudah ada, termasuk soal ganti di Jalan Pintas. */
export function kalimatCerita(): { teks: string; ke: number }[] {
  const semua = new Map<string, number>();
  for (const level of Object.values(ISI_BAB).flat()) for (const l of level) {
    if (l.tipe !== 'cerita-batang') continue;
    const templat = TEMPLAT.filter((t) => t.id === l.templat || (l.nilai && t.struktur === l.struktur && l.a >= t.a[0] && l.a <= t.a[1] && l.b >= t.b[0] && l.b <= t.b[1]));
    for (const t of templat) for (let i = 0; i < NAMA_CERITA.length; i++) {
      t.teks.forEach((s, ke) => semua.set(isiKalimat(s, l.a, l.b, pasanganNama(i)), ke));
    }
  }
  return [...semua].map(([teks, ke]) => ({ teks, ke }));
}

/** Seluruh rekaman yang dibutuhkan aplikasi, lengkap dengan intonasinya. */
export function naskah(): Naskah[] {
  const dialog = DIALOG.filter((d) => d.file).map((d) => {
    const lisan = lafal(d.teks.replaceAll('{nama}', 'penjelajah'));
    return { berkas: d.file!, id: d.id, lisan, potongan: susunIntonasi(lisan, d.emosi, puncak(d.id)) };
  });
  const cerita = kalimatCerita().map(({ teks, ke }) => {
    const lisan = lafal(teks), emosi: Emosi = teks.endsWith('?') ? 'penasaran' : 'lembut';
    // Tiap kalimat cerita adalah berkas sendiri, jadi tanjakannya diberikan menurut urutannya.
    return { berkas: berkasKalimat(teks), id: 'cerita', lisan, potongan: susunIntonasi(lisan, emosi, 0.3 + ke * 0.6) };
  });
  return [...dialog, ...cerita];
}
