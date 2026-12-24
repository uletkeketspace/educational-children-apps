import { useMemo, useState } from 'preact/hooks';
import type { Struktur } from '../../content/templat-cerita';
import { buatAcak, kocok } from '../mesin/acak';
import { batangBenar, batangKosong, buatCerita, periksaBatang, type Batang, type Kepingan } from '../mesin/cerita';
import { bacaLisan } from '../suara/dialog';
import { efek } from '../suara/efek';
import { W } from '../tiga/warna';
import { Ikon } from './ikon';
import type { PropLangkah } from './langkah';
import { PapanJawab, type HasilJawab } from './PapanJawab';
import { bicara, useAdegan, useUcapAwal } from './toko';
import { Beres, Penghitung, Tombol } from './umum';

const KARTU: Record<Struktur, { nama: string; gambar: () => preact.JSX.Element }> = {
  'kelompok-sama': { nama: 'Kelompok sama banyak', gambar: () => <>{[0, 1, 2, 3].map((i) => <rect key={i} x={6 + i * 22} y="20" width="22" height="20" fill={W.aprikot} />)}</> },
  'susunan-baris': { nama: 'Baris sama banyak', gambar: () => <>{[0, 1, 2].map((i) => <rect key={i} x="14" y={8 + i * 15} width="72" height="13" fill={i % 2 ? W.biru : W.aprikot} />)}</> },
  perbandingan: { nama: 'Beberapa kali panjangnya', gambar: () => <><rect x="8" y="10" width="21" height="16" fill={W.biru} />{[0, 1, 2, 3].map((i) => <rect key={i} x={8 + i * 21} y="34" width="21" height="16" fill={W.aprikot} />)}</> },
  jumlah: { nama: 'Dua bagian digabung', gambar: () => <><rect x="6" y="20" width="30" height="20" fill={W.aprikot} /><rect x="36" y="20" width="58" height="20" fill={W.biru} /></> },
};

/** Baca → pilih struktur → susun batang → periksa batang → hitung → satuan. Urutannya tidak bisa dilompati. */
export function CeritaBatang({ langkah: l, benih, selesai, catat }: PropLangkah<'cerita-batang'>) {
  const c = useMemo(() => buatCerita(l.struktur, l.a, l.b, benih, l.templat), [l.id]);
  const lisan = bacaLisan(c.kalimat.join(' '));
  const [tahap, aturTahap] = useState<'struktur' | 'batang' | 'cocok' | 'hitung' | 'satuan' | 'beres'>('struktur');
  const [batang, aturBatang] = useState<Batang>(() => batangKosong(l.struktur));
  const [pegang, aturPegang] = useState<Kepingan | null>(null);
  const [salahBatang, aturSalahBatang] = useState(0);
  const [dicoba, aturDicoba] = useState<string[]>([]);
  const [hasil, aturHasil] = useState<HasilJawab | null>(null);
  useUcapAwal(l.ucap, undefined, lisan);

  const pilihanStruktur = useMemo(() => {
    const lain: Struktur[] = l.struktur === 'jumlah' ? ['kelompok-sama', 'perbandingan'] : l.struktur === 'perbandingan' ? ['kelompok-sama', 'jumlah'] : ['jumlah', 'perbandingan'];
    return kocok(buatAcak(benih + 1), [l.struktur, ...lain]);
  }, [l.id]);
  const satuan = useMemo(() => kocok(buatAcak(benih + 2), [c.satuan, c.templat.satuanLain]), [l.id]);
  const kepingan = useMemo<Kepingan[]>(() => [...kocok(buatAcak(benih + 3), l.a === l.b ? [l.a] : [l.a, l.b]), '?'], [l.id]);

  const pilihStruktur = (s: Struktur) => {
    if (s === l.struktur) { efek('pas'); aturTahap('batang'); bicara('cerita.susun'); } else { efek('belum'); aturDicoba((x) => [...x, s]); bicara(`cerita.salah.${l.struktur}`); }
  };
  const taruh = (di: number | 'total', nilai: Kepingan | null = pegang) => {
    efek('taruh');
    aturBatang((b) => (di === 'total' ? { ...b, total: nilai } : { ...b, bagian: b.bagian.map((x, i) => (i === di ? nilai : x)) }));
    aturPegang(null);
  };
  const periksa = () => {
    const s = periksaBatang(batang, c);
    if (!s) { efek('pas'); aturTahap('cocok'); bicara('cerita.batang.beres'); return; }
    efek('belum');
    const n = salahBatang + 1;
    aturSalahBatang(n);
    // Setelah tiga kali, Lipa membetulkan batangnya; anak mencocokkan lalu menekan Periksa lagi.
    if (n >= 3) { aturBatang(batangBenar(c)); bicara('cerita.batang.bantu'); } else bicara(`cerita.batang.${s}`);
  };

  const susun = tahap === 'batang';
  const slot = (di: number | 'total', nama: string) => {
    const v = di === 'total' ? batang.total : batang.bagian[di] ?? null;
    return (
      <button type="button" class={`slot ${v === null ? 'kosong' : ''} ${pegang !== null && v === null ? 'siap' : ''}`} disabled={!susun} aria-label={`${nama}: ${v ?? 'kosong'}`}
        onClick={() => taruh(di, pegang)} onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => { e.preventDefault(); const t = e.dataTransfer?.getData('text/plain'); if (t) taruh(di, t === '?' ? '?' : Number(t)); }}>{v ?? ''}</button>
    );
  };
  const jumlah = l.struktur === 'jumlah';
  const gambarBatang = (
    <div class={`batang ${l.struktur}`} data-uji="batang">
      {l.struktur === 'perbandingan' && <div class="batang-baris"><span class="batang-nama">{c.wadah}</span><div class="ruas" style={{ width: `${100 / Math.max(batang.segmen, 1)}%`, minWidth: '56px' }}>{slot(0, c.wadah)}</div></div>}
      <div class="batang-utama">{jumlah
        ? batang.bagian.map((_, i) => <div key={i} class={`ruas r${i}`} style={{ flexGrow: typeof batang.bagian[i] === 'number' ? (batang.bagian[i] as number) + 3 : 6 }}>{slot(i, `Bagian ${i + 1}`)}</div>)
        : Array.from({ length: batang.segmen }, (_, i) => <div key={i} class="ruas">{i === 0 && l.struktur !== 'perbandingan' ? slot(0, `Isi satu ${c.wadah}`) : <span class="gema">{batang.bagian[0] ?? ''}</span>}</div>)}</div>
      <div class="kurung"><span class="kurung-garis" />{slot('total', 'Semuanya')}</div>
    </div>
  );

  return (
    <div class="kerja cerita">
      {tahap !== 'hitung' && <Suasana senang={tahap === 'beres'} />}
      <div class="kartu-cerita">
        <p>{c.kalimat.map((k) => <span key={k}>{k} </span>)}</p>
        <button type="button" class="bulat" aria-label="Dengarkan ceritanya lagi" onClick={() => bicara(l.ucap, undefined, lisan)}><Ikon nama="ulang" /></button>
      </div>
      {tahap === 'struktur' && <>
        <p class="keterangan">Gambar mana yang cocok?</p>
        <div class="kartu-trik">{pilihanStruktur.map((s) => (
          <button type="button" key={s} class={`tombol kartu ${dicoba.includes(s) ? 'dicoba' : ''}`} data-struktur={s} onClick={() => pilihStruktur(s)}>
            <svg viewBox="0 0 100 60" aria-hidden="true" stroke="#fff" stroke-width="2">{KARTU[s].gambar()}</svg><span>{KARTU[s].nama}</span>
          </button>))}</div>
        <Tombol kelas="bantu" padaKlik={() => bicara(`cerita.intip.${l.struktur}`)}><Ikon nama="bantuan" /> Intip petunjuk</Tombol>
      </>}
      {(susun || tahap === 'cocok') && gambarBatang}
      {susun && <>
        <div class="alat">
          {!jumlah && <Penghitung nama="Potongan" nilai={batang.segmen} min={1} maks={10} atur={(n) => aturBatang((b) => ({ ...b, segmen: n }))} />}
          <div class="kepingan" role="group" aria-label="Kepingan. Pilih satu, lalu pilih tempatnya di batang.">{kepingan.map((k) => (
            <button type="button" key={k} class={`keping ${pegang === k ? 'dipilih' : ''}`} aria-pressed={pegang === k} draggable
              onDragStart={(e) => { e.dataTransfer?.setData('text/plain', String(k)); }} onClick={() => { efek('ketuk'); aturPegang(pegang === k ? null : k); }}>{k}</button>))}</div>
        </div>
        <Tombol utama padaKlik={periksa}>Periksa batang</Tombol>
      </>}
      {tahap === 'cocok' && <Tombol utama padaKlik={() => aturTahap('hitung')}>Hitung</Tombol>}
      {tahap === 'hitung' && <PapanJawab soal={c.soal} adegan={{ jenis: 'potret' }} ekspresi="berpikir" pujian="cerita.satuan"
        padaBenar={(h) => { catat(c.soal, h); aturHasil(h); aturTahap('satuan'); bicara('cerita.satuan'); }} />}
      {(tahap === 'satuan' || tahap === 'beres') && <p class="soal"><span class="kotak-jawab pas">{c.jawaban}</span> <span>{tahap === 'beres' ? c.satuan : '…'}</span></p>}
      {tahap === 'satuan' && <div class="pilihan">{satuan.map((s) => <Tombol key={s} kelas={dicoba.includes(s) ? 'dicoba' : ''} padaKlik={() => {
        if (s === c.satuan) { efek('pas'); aturTahap('beres'); bicara('pujian.cerita'); } else { efek('belum'); aturDicoba((x) => [...x, s]); bicara('cerita.satuan.salah'); }
      }}>{s}</Tombol>)}</div>}
      {tahap === 'beres' && <Beres padaKlik={() => selesai(!!hasil && hasil.salah.length === 0 && hasil.bantuan <= 1)} />}
    </div>
  );
}
/** Panggung selama membaca dan menyusun; saat menghitung, PapanJawab yang mengaturnya. */
function Suasana({ senang }: { senang: boolean }) {
  useAdegan({ jenis: 'potret' }, senang ? 'senang' : 'berpikir');
  return null;
}
