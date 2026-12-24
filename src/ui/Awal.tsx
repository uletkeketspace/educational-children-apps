import { useEffect, useState } from 'preact/hooks';
import { MAKS_NAMA, MAKS_PROFIL, NAMA_APP } from '../config/app';
import { TokohSVG } from '../dua/gambar';
import { namaSah, rapikanNama, type Profil, type Tokoh } from '../mesin/kemajuan';
import { WARNA_BAJU, WARNA_KULIT } from '../tiga/warna';
import { bicara, useAdegan } from './toko';
import { Gelembung, Tombol, useFokusAwal } from './umum';

export function Judul({ mulai }: { mulai: () => void }) {
  useAdegan({ jenis: 'kampung', berdiri: 5 });
  return (
    <section class="panel judul">
      <h1>{NAMA_APP}</h1>
      <p>Buka lipatannya, temukan logikanya.</p>
      <Tombol utama padaKlik={mulai}>Mulai</Tombol>
    </section>
  );
}

export function PilihProfil({ profil, pilih, baru }: { profil: Profil[]; pilih: (p: Profil) => void; baru: () => void }) {
  const r = useFokusAwal<HTMLElement>('profil');
  useAdegan({ jenis: 'kampung', berdiri: 5 });
  return (
    <section class="panel" ref={r} tabIndex={-1}>
      <h2>Siapa yang bermain?</h2>
      <div class="kartu-profil">{profil.map((p) => (
        <button type="button" key={p.id} class="tombol kartu" onClick={() => pilih(p)}>
          <svg viewBox="0 -4 100 130" aria-hidden="true"><TokohSVG t={p.tokoh} e="netral" /></svg><span>{p.nama}</span>
        </button>))}</div>
      {profil.length < MAKS_PROFIL ? <Tombol padaKlik={baru}>Pemain baru</Tombol> : <p class="keterangan">Sudah ada {MAKS_PROFIL} pemain di perangkat ini.</p>}
    </section>
  );
}

export function BuatProfil({ jadi }: { jadi: (nama: string, t: Tokoh) => void }) {
  const [tahap, aturTahap] = useState<'nama' | 'tokoh'>('nama');
  const [nama, aturNama] = useState('');
  const [t, atur] = useState<Tokoh>({ jenis: 'putri', baju: 0, kulit: 1 });
  const r = useFokusAwal<HTMLElement>(tahap === 'tokoh' ? tahap : null);
  useAdegan(tahap === 'nama' ? { jenis: 'kampung', berdiri: 5 } : { jenis: 'pilih', aktif: t.jenis, baju: t.baju, kulit: t.kulit });
  if (tahap === 'nama') return (
    <section class="panel">
      <form class="formulir" onSubmit={(e) => { e.preventDefault(); if (namaSah(nama)) { aturNama(nama.trim()); aturTahap('tokoh'); } }}>
        <label for="nama">Siapa nama panggilanmu?</label>
        <input id="nama" value={nama} maxLength={MAKS_NAMA} autocomplete="off" autocapitalize="words" spellcheck={false} ref={(el) => { if (el && !nama) el.focus(); }}
          onInput={(e) => { const v = rapikanNama(e.currentTarget.value); e.currentTarget.value = v; aturNama(v); }} />
        <p class="keterangan">Huruf saja, paling banyak {MAKS_NAMA}. Nama hanya disimpan di perangkat ini.</p>
        <button class="tombol utama" disabled={!namaSah(nama)}>Lanjut</button>
      </form>
    </section>
  );
  const warna = (nama: string, xs: readonly { nama: string; dasar: string }[], nilai: number, ubah: (i: number) => void) => (
    <div class="palet" role="radiogroup" aria-label={nama}><span>{nama}</span>{xs.map((w, i) => (
      <button type="button" key={w.nama} role="radio" aria-checked={nilai === i} aria-label={w.nama} style={{ background: w.dasar }} onClick={() => ubah(i)} />))}</div>
  );
  return (
    <section class="panel" ref={r} tabIndex={-1}>
      <h2>Pilih penjelajahmu, {nama}</h2>
      <div class="pilihan" role="radiogroup" aria-label="Tokoh">
        {([['putri', 'Anak perempuan'], ['putra', 'Anak laki-laki']] as const).map(([j, n]) => (
          <button type="button" key={j} role="radio" aria-checked={t.jenis === j} class={`tombol ${t.jenis === j ? 'dipilih' : ''}`} onClick={() => atur({ ...t, jenis: j })}>{n}</button>))}
      </div>
      {warna('Baju', WARNA_BAJU, t.baju, (baju) => atur({ ...t, baju }))}
      {warna('Kulit', WARNA_KULIT, t.kulit, (kulit) => atur({ ...t, kulit }))}
      <Tombol utama padaKlik={() => jadi(nama, t)}>Ini aku!</Tombol>
    </section>
  );
}

export function Sapaan({ nama, lanjut }: { nama: string; lanjut: () => void }) {
  const [i, atur] = useState(1);
  useAdegan({ jenis: 'kampung', berdiri: i === 1 ? 5 : 0 }, i === 1 ? 'senang' : i === 2 ? 'terkejut' : 'menyemangati');
  useEffect(() => { bicara(`sapa.${i}`, { nama }); }, [i]);
  return (
    <section class="panel">
      <Gelembung />
      <div class="kerja"><Tombol utama padaKlik={() => (i < 3 ? atur(i + 1) : lanjut())}>{i < 3 ? 'Lanjut' : 'Ayo bantu!'}</Tombol></div>
    </section>
  );
}
