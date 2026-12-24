import type { ComponentChildren } from 'preact';
import { useEffect, useRef } from 'preact/hooks';
import { LipaSVG } from '../dua/gambar';
import { efek } from '../suara/efek';
import { Ikon } from './ikon';
import { lipa, ulangi, useToko } from './toko';

/** Ucapan Lipa: selalu ada teks dan tombol ulangi. */
export function Gelembung() {
  const u = useToko(lipa);
  return (
    <div class="gelembung">
      <svg class="gelembung-lipa" viewBox="-14 -10 60 60" aria-hidden="true"><LipaSVG /></svg>
      <p aria-live="polite" data-ucap={u?.kunci}><span class="sr">Lipa: </span>{u?.teks}</p>
      <button type="button" class="bulat" aria-label="Ulangi suara Lipa" onClick={ulangi}><Ikon nama="ulang" /></button>
    </div>
  );
}

export function Tombol({ utama, kelas = '', padaKlik, mati, children, label }: {
  utama?: boolean; kelas?: string; padaKlik: () => void; mati?: boolean; children: ComponentChildren; label?: string;
}) {
  return (
    <button type="button" class={`tombol ${utama ? 'utama' : ''} ${kelas}`} disabled={mati} aria-label={label}
      onClick={() => { efek('ketuk'); padaKlik(); }}>{children}</button>
  );
}

export function Penghitung({ nama, nilai, min, maks, atur, satuan }: { nama: string; nilai: number; min: number; maks: number; atur: (n: number) => void; satuan?: string }) {
  return (
    <div class="penghitung" role="group" aria-label={nama}>
      <span class="penghitung-nama">{nama}</span>
      <button type="button" class="bulat" aria-label={`Kurangi ${nama}`} disabled={nilai <= min} onClick={() => { efek('taruh'); atur(nilai - 1); }}>−</button>
      <output aria-live="polite">{nilai}{satuan && <small> {satuan}</small>}</output>
      <button type="button" class="bulat" aria-label={`Tambah ${nama}`} disabled={nilai >= maks} onClick={() => { efek('taruh'); atur(nilai + 1); }}>+</button>
    </div>
  );
}

/** Memindahkan fokus ke awal tugas saat langkah berganti, supaya pengguna papan tik tidak tersesat. */
export function useFokusAwal<T extends HTMLElement>(kunci: unknown) {
  const r = useRef<T>(null);
  useEffect(() => { r.current?.focus({ preventScroll: true }); }, [kunci]);
  return r;
}

export const Beres = ({ padaKlik, teks = 'Lanjut' }: { padaKlik: () => void; teks?: string }) => (
  <div class="beres">
    <span class="tanda-pas"><Ikon nama="centang" /> Pas!</span>
    <Tombol utama padaKlik={padaKlik}>{teks}</Tombol>
  </div>
);
