import type { Ucapan } from './dialog';
import { susunIntonasi } from './intonasi';

let volume = 1;
/** Satu elemen dipakai terus: iPad hanya mengizinkan elemen yang pernah diputar lewat ketukan. */
let audio: HTMLAudioElement | null = null;
let nomor = 0;

export type SumberSuara = 'rekaman' | 'tts' | 'teks';

const suaraIndonesia = (): SpeechSynthesisVoice | null => {
  if (typeof speechSynthesis === 'undefined') return null;
  const xs = speechSynthesis.getVoices().filter((v) => /^(id|in)([-_]|$)/i.test(v.lang));
  return xs.find((v) => v.localService) ?? xs[0] ?? null;
};
// Sebagian browser memuat daftar suara belakangan; panggilan ini memancingnya.
if (typeof speechSynthesis !== 'undefined') { try { speechSynthesis.getVoices(); } catch { /* teks saja */ } }

export const aturVolumeSuara = (v: number) => { volume = v; if (audio) audio.volume = v; if (v === 0) diam(); };

export function diam() {
  nomor++;
  if (audio) { audio.onended = null; audio.pause(); }
  if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel();
}

const SENYAP = 'data:audio/wav;base64,UklGRiwAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQgAAACAgICAgICAgA==';
/** Dipanggil dari ketukan pertama, supaya ucapan berikutnya boleh berbunyi tanpa ketukan. */
export function bukaSuara() {
  if (audio) return;
  audio = new Audio(SENYAP);
  audio.play().catch(() => { /* dicoba lagi saat Lipa bicara */ });
  for (const g of ['suara/sapa', 'suara/umum']) for (const p of new Set(Object.values(__REKAMAN__).map((x) => x[0]))) if (p.startsWith(g)) muatPaket(p).catch(() => { /* dicoba lagi saat dipakai */ });
}

const tunggu = (ms: number) => new Promise((r) => setTimeout(r, ms));
const paket = new Map<string, Promise<Blob>>();
function muatPaket(url: string): Promise<Blob> {
  let p = paket.get(url);
  if (!p) {
    p = fetch(new URL(url, document.baseURI).href).then((r) => { if (!r.ok) throw new Error(`${r.status}`); return r.blob(); });
    paket.set(url, p);
    p.catch(() => paket.delete(url));
  }
  return p;
}

/** Ucapan baru selalu menghentikan yang lama. Tidak pernah melempar galat: teks tetap tampil. */
export async function ucapkan(u: Ucapan): Promise<SumberSuara> {
  diam();
  const saya = nomor;
  if (volume === 0) return 'teks';
  // Semua bagian harus punya rekaman; separuh rekaman dan separuh suara browser terdengar seperti dua orang.
  if (u.berkas.length && u.berkas.every((b) => __REKAMAN__[b])) {
    try {
      await putar(u.berkas, saya);
      return 'rekaman';
    } catch { if (saya !== nomor) return 'teks'; }
  }
  const suara = suaraIndonesia();
  if (!suara) return 'teks';
  void bacakan(u, suara, saya);
  return 'tts';
}

/** Memutar berkas berurutan dengan jeda napas. Selesai begitu berkas pertama mulai berbunyi. */
async function putar(berkas: string[], saya: number, ke = 0): Promise<void> {
  const a = (audio ??= new Audio());
  const [url, awal, panjang] = __REKAMAN__[berkas[ke]!]!;
  const blob = await muatPaket(url);
  if (saya !== nomor) return;
  if (a.src.startsWith('blob:')) URL.revokeObjectURL(a.src);
  a.src = URL.createObjectURL(blob.slice(awal, awal + panjang, 'audio/mpeg'));
  a.dataset.berkas = berkas[ke]!;
  a.volume = volume;
  a.onended = async () => {
    if (ke + 1 >= berkas.length) return;
    await tunggu(280);
    if (saya === nomor) putar(berkas, saya, ke + 1).catch(() => { /* teksnya tetap di layar */ });
  };
  await a.play();
}

/** Cadangan: suara browser, dengan rancangan intonasi yang sama dengan rekaman. */
async function bacakan(u: Ucapan, suara: SpeechSynthesisVoice, saya: number) {
  for (const p of susunIntonasi(u.suara, u.emosi, u.puncak)) {
    if (saya !== nomor) return;
    await new Promise<void>((beres) => {
      const x = new SpeechSynthesisUtterance(p.teks.replace('…', ','));
      x.voice = suara; x.lang = suara.lang; x.volume = volume;
      x.rate = p.laju;
      x.pitch = Math.min(2, 1.25 * 2 ** ((p.nada + (p.akhir === 'seru' ? 1 : p.akhir === 'tanya' ? 0.8 : 0)) / 12));
      x.onend = x.onerror = () => beres();
      speechSynthesis.speak(x);
    });
    await tunggu(p.jeda * 1000);
  }
}
