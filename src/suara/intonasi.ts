import type { Emosi } from './dialog';

/**
 * Rancangan intonasi Lipa, dipakai pembuat rekaman dan suara cadangan browser.
 * `nada` dan `naik` dalam semiton dari suara dasar; `naik` ditambahkan pada setiap kalimat berikutnya,
 * sehingga ucapan menanjak dan puncaknya ada di kalimat terakhir.
 */
export interface Gaya { nada: number; naik: number; rentang: number; laju: number }
export const GAYA: Record<Emosi, Gaya> = {
  semangat: { nada: 1.5, naik: 1.6, rentang: 1.3, laju: 1 },
  bangga: { nada: 1.2, naik: 1.8, rentang: 1.3, laju: 0.98 },
  terkejut: { nada: 0.8, naik: 2.2, rentang: 1.35, laju: 0.98 },
  penasaran: { nada: 0.6, naik: 1.0, rentang: 1.2, laju: 0.95 },
  lembut: { nada: 0, naik: 0.5, rentang: 1.1, laju: 0.9 },
};

/** Tambahan semiton menurut tempatnya di permainan: Gerbang makin seru, puncaknya kampung terbuka. */
export function puncak(id: string): number {
  if (id === 'tutup.gerbang') return 1.8;
  if (id.startsWith('tutup#')) return 0.8;
  const g = /^gerbang\.soal\.(\d)$/.exec(id);
  return g ? (Number(g[1]) - 1) * 0.35 : 0;
}

/** Jeda (detik) mengikuti tanda baca, supaya anak sempat mencerna. Koma di tengah kalimat diatur perekam. */
export const JEDA = { koma: 0.22, titikKoma: 0.38, titik: 0.45, seru: 0.45, tanya: 0.6, elipsis: 0.75 } as const;

export interface Potongan { teks: string; nada: number; rentang: number; laju: number; keras: number; akhir: 'tanya' | 'seru' | 'titik' | 'gantung'; jeda: number }

/** Memecah ucapan menjadi kalimat dengan nada yang menanjak. `keras` dalam desibel. */
export function susunIntonasi(teks: string, emosi: Emosi, tambahan = 0): Potongan[] {
  const g = GAYA[emosi];
  const xs = teks.split(/(?<=[.!?…;])\s+/).filter((s) => /[\p{L}\d]/u.test(s));
  return xs.map((s, i) => {
    const akhir = s.endsWith('?') ? 'tanya' : s.endsWith('!') ? 'seru' : /[…;]$/.test(s) ? 'gantung' : 'titik';
    return {
      teks: s, akhir, rentang: g.rentang, laju: g.laju,
      // Kenaikan dibatasi supaya ucapan panjang tidak berakhir melengking.
      nada: g.nada + tambahan + Math.min(i * g.naik, 3.5),
      keras: Math.min(i, 2) * (emosi === 'lembut' ? 0.4 : 1),
      jeda: i === xs.length - 1 ? 0 : s.endsWith(';') ? JEDA.titikKoma : akhir === 'gantung' ? JEDA.elipsis : JEDA[akhir],
    };
  });
}
