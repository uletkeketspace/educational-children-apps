import { useEffect, useRef, useState } from 'preact/hooks';
import { UJI } from '../config/app';
import { AdeganDua } from '../dua/adegan-dua';
import type { Tokoh } from '../mesin/kemajuan';
import type { Panggung } from '../tiga/panggung';
import { kirimAksi, lipa, panggung, useToko } from './toko';

const param = new URLSearchParams(UJI ? location.search : '');
export const gerakDikurangi = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

function webglAda(): boolean {
  if (param.get('webgl') === '0') return false;
  try {
    const k = document.createElement('canvas'), c = k.getContext('webgl2');
    c?.getExtension('WEBGL_lose_context')?.loseContext();
    return !!c;
  } catch { return false; }
}

/** Panggung tunggal yang hidup sepanjang permainan. 3D bila bisa, selain itu SVG. */
export function LayarPanggung({ tokoh, tampil }: { tokoh: Tokoh | null; tampil: boolean }) {
  const kanvas = useRef<HTMLCanvasElement>(null), label = useRef<HTMLDivElement>(null), wadah = useRef<HTMLDivElement>(null);
  const [mode, aturMode] = useState<'memuat' | '3d' | '2d'>(() => (webglAda() ? 'memuat' : '2d'));
  const p = useRef<Panggung | null>(null);
  const keadaan = useToko(panggung);
  const kunciTokoh = tokoh ? `${tokoh.jenis}${tokoh.baju}${tokoh.kulit}` : '';
  const dua = mode === '2d';

  useEffect(() => {
    if (dua || !tampil) return;
    let batal = false, amati: ResizeObserver | undefined;
    void import('../tiga/panggung').then(({ Panggung }) => {
      if (batal || !kanvas.current) return;
      const x = new Panggung(kanvas.current, {
        tokoh, kurangiGerak: gerakDikurangi(), wadahLabel: label.current!, kirim: kirimAksi,
        gagal: () => aturMode('2d'), mutuTetap: param.get('mutu') === 'tetap',
      });
      p.current = x;
      if (UJI) (window as unknown as Record<string, unknown>).__panggung = x;
      x.pasang(panggung.nilai.adegan, panggung.nilai.ekspresi);
      amati = new ResizeObserver(() => { const b = wadah.current; if (b) x.ukuran(b.clientWidth, b.clientHeight); });
      amati.observe(wadah.current!);
      aturMode('3d');
    }).catch(() => { if (!batal) aturMode('2d'); });
    return () => { batal = true; amati?.disconnect(); p.current?.buang(); p.current = null; };
  }, [dua, tampil, kunciTokoh]);

  useEffect(() => { p.current?.pasang(keadaan.adegan, keadaan.ekspresi); }, [keadaan]);
  useEffect(() => lipa.langgan(() => p.current?.bicara()), []);

  return (
    <div class="panggung" ref={wadah} data-mode={mode} aria-hidden="true" hidden={!tampil}>
      {/* Kanvas baru untuk setiap tokoh: konteks WebGL lama sudah dibuang. */}
      {!dua && tampil && <canvas key={kunciTokoh} ref={kanvas} />}
      <div class="label-wadah" ref={label} />
      {dua && <AdeganDua adegan={keadaan.adegan} ekspresi={keadaan.ekspresi} tokoh={tokoh} />}
    </div>
  );
}
