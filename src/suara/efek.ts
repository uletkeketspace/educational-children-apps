/** Efek kertas dibuat dari kode (Web Audio), tanpa berkas. */
let ctx: AudioContext | null = null;
let volume = 0.6;
let derau: AudioBuffer | null = null;

/** Harus dipanggil dari ketukan pertama agar browser mengizinkan audio. */
export function bukaAudio() {
  try { ctx ??= new AudioContext(); void ctx.resume(); } catch { ctx = null; }
}
export const aturVolumeEfek = (v: number) => { volume = v; };

function gesek(mulai: number, lama: number, dari: number, ke: number, keras: number) {
  if (!ctx) return;
  if (!derau) {
    derau = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = derau.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (Math.random() < 0.08 ? 1 : 0.35);
  }
  const t = ctx.currentTime + mulai, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = derau; f.type = 'bandpass'; f.Q.value = 0.8;
  f.frequency.setValueAtTime(dari, t); f.frequency.exponentialRampToValueAtTime(ke, t + lama);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(keras * volume, t + lama * 0.3);
  g.gain.exponentialRampToValueAtTime(0.0001, t + lama);
  s.connect(f).connect(g).connect(ctx.destination); s.start(t); s.stop(t + lama + 0.02);
}
function ketuk(mulai: number, hz: number, lama: number, keras: number) {
  if (!ctx) return;
  const t = ctx.currentTime + mulai, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = 'sine'; o.frequency.value = hz;
  g.gain.setValueAtTime(keras * volume, t); g.gain.exponentialRampToValueAtTime(0.0001, t + lama);
  o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + lama + 0.02);
}

export type NamaEfek = 'ketuk' | 'taruh' | 'lipat' | 'pas' | 'belum' | 'berdiri';
export function efek(nama: NamaEfek) {
  if (!ctx || volume === 0) return;
  switch (nama) {
    case 'ketuk': return gesek(0, 0.05, 2200, 1400, 0.25);
    case 'taruh': gesek(0, 0.07, 900, 500, 0.4); return ketuk(0, 210, 0.09, 0.18);
    case 'lipat': gesek(0, 0.3, 700, 3200, 0.5); return gesek(0.26, 0.09, 2600, 900, 0.5);
    case 'pas': ketuk(0, 523, 0.22, 0.16); return ketuk(0.11, 784, 0.32, 0.16);
    case 'belum': return ketuk(0, 262, 0.2, 0.12);
    case 'berdiri': gesek(0, 0.5, 500, 3000, 0.6); ketuk(0.45, 523, 0.25, 0.14); ketuk(0.57, 659, 0.25, 0.14); return ketuk(0.69, 784, 0.4, 0.14);
  }
}
