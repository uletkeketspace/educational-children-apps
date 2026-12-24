import type { Emosi, Ucapan } from './dialog';

const NADA: Record<Emosi, { laju: number; nada: number }> = {
  penasaran: { laju: 0.94, nada: 1.18 },
  semangat: { laju: 1.05, nada: 1.25 },
  lembut: { laju: 0.88, nada: 1.05 },
  terkejut: { laju: 1.0, nada: 1.35 },
  bangga: { laju: 0.96, nada: 1.15 },
};

let volume = 1;
let audio: HTMLAudioElement | null = null;
let nomor = 0;
const adaRekaman = new Set(__REKAMAN__);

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
  audio?.pause();
  audio = null;
  if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel();
}

const tunggu = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Ucapan baru selalu menghentikan yang lama. Tidak pernah melempar galat: teks tetap tampil. */
export async function ucapkan(u: Ucapan): Promise<SumberSuara> {
  diam();
  const saya = nomor;
  if (volume === 0) return 'teks';
  if (u.file && adaRekaman.has(u.file)) {
    try {
      audio = new Audio(new URL(u.file, document.baseURI).href);
      audio.volume = volume;
      await audio.play();
      return 'rekaman';
    } catch { if (saya !== nomor) return 'teks'; }
  }
  const suara = suaraIndonesia();
  if (!suara) return 'teks';
  void bacakan(u, suara, saya);
  return 'tts';
}

/** Kalimat dibaca satu per satu dengan nada sedikit berbeda, dan jeda pada "…". */
async function bacakan(u: Ucapan, suara: SpeechSynthesisVoice, saya: number) {
  const { laju, nada } = NADA[u.emosi];
  const potongan = u.suara.split(/(?<=[.!?…])\s*/).filter((s) => /[\p{L}\d]/u.test(s));
  for (const [i, teks] of potongan.entries()) {
    if (saya !== nomor) return;
    await new Promise<void>((beres) => {
      const x = new SpeechSynthesisUtterance(teks.replace('…', ','));
      x.voice = suara; x.lang = suara.lang; x.volume = volume;
      x.rate = laju * (i % 2 ? 1.04 : 0.98);
      x.pitch = Math.min(2, nada * (teks.endsWith('?') ? 1.08 : teks.endsWith('!') ? 1.05 : 0.97));
      x.onend = x.onerror = () => beres();
      speechSynthesis.speak(x);
    });
    await tunggu(teks.endsWith('…') ? 420 : 130);
  }
}
