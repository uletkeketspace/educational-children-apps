import data from '../../content/dialog.id.json';
import { benihDari } from '../mesin/acak';
import { puncak } from './intonasi';

export type Emosi = 'penasaran' | 'semangat' | 'lembut' | 'terkejut' | 'bangga';
export interface Dialog { id: string; teks: string; emosi: Emosi; arahan: string; file: string | null; dinamis?: true }

export const DIALOG = data as Dialog[];
const peta = new Map(DIALOG.map((d) => [d.id, d]));
const variasi = new Map<string, Dialog[]>();
for (const d of DIALOG) {
  const [dasar, no] = d.id.split('#');
  if (no) variasi.set(dasar!, [...(variasi.get(dasar!) ?? []), d]);
}
const terakhir = new Map<string, string>();

export const adaDialog = (id: string) => peta.has(id) || variasi.has(id);

/** Id kelompok (mis. `tutup`) memberi salah satu variasi, tidak pernah sama dua kali berturut-turut. */
export function ambilDialog(id: string, acak: () => number = Math.random): Dialog {
  const satu = peta.get(id);
  if (satu) return satu;
  const semua = variasi.get(id);
  if (!semua) throw new Error(`Dialog ${id} tidak ada`);
  const calon = semua.filter((d) => d.id !== terakhir.get(id));
  const d = calon[Math.floor(acak() * calon.length)]!;
  terakhir.set(id, d.id);
  return d;
}

/** Ucapan jadi: teks untuk mata, teks untuk telinga, dan rekaman bila ada. */
export interface Ucapan { kunci: string; teks: string; suara: string; emosi: Emosi; puncak: number; berkas: string[] }

export function ucapan(id: string, isi: Record<string, string> = {}): Ucapan {
  const d = ambilDialog(id);
  const ganti = (nilai: Record<string, string>) => d.teks.replace(/\{(\w+)\}/g, (_, k: string) => nilai[k] ?? '');
  return {
    kunci: d.id, teks: ganti(isi), emosi: d.emosi, puncak: puncak(d.id), berkas: d.file ? [d.file] : [],
    // Nama anak hanya tampil di teks; suara memakai "penjelajah".
    suara: bacaLisan(ganti({ ...isi, nama: 'penjelajah' })),
  };
}

/** Rekaman satu kalimat cerita, dikenali dari isinya. */
export const berkasKalimat = (kalimat: string) => `audio/c-${benihDari(kalimat).toString(36)}.mp3`;

/** Tanda hitung dibaca sebagai kata, supaya TTS tidak melewatinya. */
export const bacaLisan = (s: string) => s
  .replace(/×/g, ' kali ').replace(/÷/g, ' dibagi ').replace(/\+/g, ' tambah ')
  .replace(/=/g, ' sama dengan ').replace(/▢/g, ' berapa ').replace(/\bcm\b/g, 'senti').replace(/\s+/g, ' ').trim();
