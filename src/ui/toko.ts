import { useEffect, useLayoutEffect, useState } from 'preact/hooks';
import type { Adegan, Aksi, Ekspresi } from '../mesin/tipe';
import { ucapan, type Ucapan } from '../suara/dialog';
import { diam, ucapkan } from '../suara/suara';

/** Penyimpan kecil yang bisa dilanggani; cukup untuk panggung dan ucapan Lipa. */
export function buatToko<T>(nilai: T) {
  const xs = new Set<(v: T) => void>();
  return {
    get nilai() { return nilai; },
    atur(v: T) { nilai = v; for (const f of [...xs]) f(v); },
    langgan(f: (v: T) => void) { xs.add(f); return () => void xs.delete(f); },
  };
}
export function useToko<T>(t: ReturnType<typeof buatToko<T>>): T {
  const [v, atur] = useState(t.nilai);
  useLayoutEffect(() => { atur(() => t.nilai); return t.langgan((x) => atur(() => x)); }, [t]);
  return v;
}

export interface KeadaanPanggung { adegan: Adegan; ekspresi: Ekspresi }
export const panggung = buatToko<KeadaanPanggung>({ adegan: { jenis: 'kampung', berdiri: 0 }, ekspresi: 'netral' });
let penerima: ((a: Aksi) => void) | null = null;
export const kirimAksi = (a: Aksi) => penerima?.(a);

/** Menampilkan adegan selama komponen ini ada, dan menerima sentuhan dari kanvas. */
export function useAdegan(adegan: Adegan, ekspresi: Ekspresi = 'netral', padaAksi?: (a: Aksi) => void) {
  const kunci = JSON.stringify([adegan, ekspresi]);
  useLayoutEffect(() => { panggung.atur({ adegan, ekspresi }); }, [kunci]);
  // Pembersihan hanya melepas penerima miliknya sendiri; komponen baru bisa sudah memasang miliknya.
  useLayoutEffect(() => {
    const saya = padaAksi ?? null;
    penerima = saya;
    return () => { if (penerima === saya) penerima = null; };
  });
}

export const lipa = buatToko<Ucapan | null>(null);
/** `tambahan` ikut dibacakan (mis. teks cerita) tetapi tidak ditampilkan di gelembung. */
export function bicara(id: string, isi?: Record<string, string>, tambahan = '') {
  const u = ucapan(id, isi);
  const penuh = tambahan ? { ...u, suara: `${u.suara} ${tambahan}`, file: null } : u;
  lipa.atur(penuh);
  void ucapkan(penuh);
}
export const ulangi = () => { if (lipa.nilai) { const u = { ...lipa.nilai }; lipa.atur(u); void ucapkan(u); } };
export const berhentiBicara = () => { diam(); };
export const useUcapAwal = (id: string, isi?: Record<string, string>, tambahan?: string) =>
  useEffect(() => { bicara(id, isi, tambahan); }, [id]);
