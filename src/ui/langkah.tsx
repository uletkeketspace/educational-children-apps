import { useEffect, useRef, useState } from 'preact/hooks';
import type { Adegan, Aksi, Langkah, Soal } from '../mesin/tipe';
import { efek } from '../suara/efek';
import { GambarTrik, Ikon, NAMA_TRIK } from './ikon';
import { PapanJawab, type HasilJawab } from './PapanJawab';
import { bicara, useAdegan, useUcapAwal } from './toko';
import { Beres, Penghitung, Tombol } from './umum';

type L<T extends Langkah['tipe']> = Extract<Langkah, { tipe: T }>;
export interface PropLangkah<T extends Langkah['tipe']> {
  langkah: L<T>;
  benih: number;
  catat: (s: Soal, h: HasilJawab) => void;
  /** `mandiri`: selesai tanpa salah dan paling banyak bantuan tingkat 1. */
  selesai: (mandiri: boolean) => void;
}
const mandiri = (h: HasilJawab) => h.salah.length === 0 && h.bantuan <= 1;

export function Narasi({ langkah: l, selesai }: PropLangkah<'narasi'>) {
  useAdegan(l.adegan, l.ekspresi);
  useUcapAwal(l.ucap);
  return (
    <div class="kerja">
      {l.fakta && <ol class="strip" aria-label={`Fakta ${l.fakta.angka}`}>{Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
        <li key={n} class={n <= l.fakta!.dikenal ? 'dikenal' : ''}>{l.fakta!.angka} × {n}{n <= l.fakta!.dikenal && <><Ikon nama="centang" /><span class="sr"> sudah dikenal</span></>}</li>))}</ol>}
      <Tombol utama padaKlik={() => selesai(true)}>{l.fakta ? 'Lanjut' : 'Ayo!'}</Tombol>
    </div>
  );
}

export function Manipulasi(p: PropLangkah<'manipulasi'>) {
  const [bantuan, aturBantuan] = useState<number | null>(null);
  const [hasil, aturHasil] = useState<HasilJawab | null>(null);
  const { langkah: l, selesai, catat } = p, k = l.kegiatan;
  if (bantuan === null || !l.lalu) return <Kerjakan {...p} padaTuntas={(b) => (l.lalu ? aturBantuan(b) : selesai(b <= 1))} />;
  const soal = l.lalu;
  const adegan: Adegan = k.jenis === 'atur-susunan' ? { jenis: 'lembar', baris: k.baris, kolom: k.kolom, benda: k.benda, label: 'ukuran' } : { jenis: 'potret' };
  return <PapanJawab soal={soal} adegan={adegan} padaBenar={(h) => { catat(soal, h); aturHasil(h); }} padaBeres={() => selesai(bantuan <= 1 && !!hasil && mandiri(hasil))} />;
}

function Kerjakan({ langkah: l, padaTuntas }: PropLangkah<'manipulasi'> & { padaTuntas: (bantuan: number) => void }) {
  const k = l.kegiatan;
  const [kotak, aturKotak] = useState(k.jenis === 'isi-kotak' ? { isi: k.awal, sisa: k.sisa } : { isi: [], sisa: 0 });
  const [ukuran, aturUkuran] = useState<[number, number]>(k.jenis === 'atur-susunan' ? k.awal : [4, 1]);
  const [potong, aturPotong] = useState(1);
  const [buka, aturBuka] = useState<0 | 1 | 2>(0);
  const [putar, aturPutar] = useState(false);
  const [bantuan, aturBantuan] = useState(0);
  const [tahap, aturTahap] = useState<'kerja' | 'beres'>('kerja');
  const jeda = useRef(0);
  useUcapAwal(l.ucap);
  useEffect(() => () => clearTimeout(jeda.current), []);

  const salahKotak = k.jenis === 'isi-kotak' ? kotak.isi.reduce((s, n, i) => (Math.abs(n - k.tujuan) > Math.abs((kotak.isi[s] ?? k.tujuan) - k.tujuan) ? i : s), 0) : 0;
  const sorot = k.jenis === 'isi-kotak' && bantuan >= 2 && kotak.isi[salahKotak] !== k.tujuan ? salahKotak : null;
  const tuntas = tahap !== 'kerja';
  const adegan = ((): Adegan => {
    switch (k.jenis) {
      case 'isi-kotak': return { jenis: 'kotak', kotak: kotak.isi, sisa: kotak.sisa, benda: k.benda, aktif: true, sorot: tuntas ? null : sorot };
      case 'buka-lipatan': return { jenis: 'lembar', baris: 4, kolom: k.kolom, benda: k.benda, buka, label: k.angka ? 'jumlah' : 'baris' };
      case 'atur-susunan': return { jenis: 'lembar', baris: ukuran[0], kolom: ukuran[1], benda: k.benda, seret: tuntas ? undefined : 'susun', label: 'ukuran' } as Adegan;
      case 'potong': return { jenis: 'lembar', baris: k.baris, kolom: k.kolom, benda: k.benda, potong, seret: tuntas ? undefined : 'potong' } as Adegan;
      case 'putar': return { jenis: 'lembar', baris: k.baris, kolom: k.kolom, benda: k.benda, putar, label: 'ukuran' };
    }
  })();
  const taruh = (i: number, n: 1 | -1) => aturKotak((s) => {
    if (n > 0 ? s.sisa <= 0 : (s.isi[i] ?? 0) <= 0) return s;
    efek('taruh');
    return { isi: s.isi.map((x, j) => (j === i ? x + n : x)), sisa: s.sisa - n };
  });
  const padaAksi = (a: Aksi) => {
    if (tuntas) return;
    if (a.jenis === 'taruh') taruh(a.kotak, 1);
    if (a.jenis === 'ambil') taruh(a.kotak, -1);
    if (a.jenis === 'potong') { efek('taruh'); aturPotong(a.nilai); }
    if (a.jenis === 'susun') { efek('taruh'); aturUkuran([a.baris, a.kolom]); }
  };

  const tamat = () => { aturTahap('beres'); efek('pas'); bicara(l.beres); };
  const bukaLipatan = () => {
    const n = Math.min(2, buka + 1) as 1 | 2;
    efek('lipat'); aturBuka(n);
    if (n === 2) jeda.current = window.setTimeout(tamat, 700);
  };
  const putarkan = () => { efek('lipat'); aturPutar(true); jeda.current = window.setTimeout(tamat, 800); };
  const benar = () => (k.jenis === 'isi-kotak' ? kotak.isi.every((n) => n === k.tujuan) : k.jenis === 'atur-susunan' ? ukuran[0] === k.baris && ukuran[1] === k.kolom
    : k.jenis === 'potong' ? potong === k.tujuan : false);
  const bantu = () => {
    const t = Math.min(3, bantuan + 1);
    aturBantuan(t);
    bicara(l.bantuan[t - 1]!);
    if (t < 3) return;
    // Bantuan 3 memperagakan satu langkah; sisanya tetap dikerjakan anak.
    if (k.jenis === 'isi-kotak') {
      if (kotak.sisa > 0) { const i = kotak.isi.findIndex((n) => n < k.tujuan); if (i >= 0) taruh(i, 1); else taruh(kotak.isi.findIndex((n) => n > k.tujuan), -1); }
      else { const dari = kotak.isi.findIndex((n) => n > k.tujuan), ke = kotak.isi.findIndex((n) => n < k.tujuan); if (dari >= 0) taruh(dari, -1); if (dari >= 0 && ke >= 0) taruh(ke, 1); }
    }
    if (k.jenis === 'buka-lipatan') bukaLipatan();
    if (k.jenis === 'atur-susunan') aturUkuran(([, n]) => [k.baris, n]);
    if (k.jenis === 'potong') aturPotong(k.tujuan);
    if (k.jenis === 'putar') putarkan();
  };
  const periksa = () => { if (benar()) tamat(); else { efek('belum'); bantu(); } };

  useAdegan(adegan, tuntas ? 'senang' : bantuan ? 'berpikir' : l.ekspresi, padaAksi);
  if (tuntas) return <div class="kerja"><Beres padaKlik={() => padaTuntas(bantuan)} /></div>;

  return (
    <div class="kerja">
      {k.jenis === 'isi-kotak' && <div class="kotak-kendali">{kotak.isi.map((n, i) => (
        <div key={i} class={`kendali ${sorot === i ? 'sorot' : ''}`} role="group" aria-label={`Kotak ${i + 1}`}>
          <button type="button" class="bulat" aria-label={`Taruh di kotak ${i + 1}`} disabled={kotak.sisa <= 0} onClick={() => taruh(i, 1)}>+</button>
          <output aria-label={`Isi kotak ${i + 1}: ${n}`}>{n}</output>
          <button type="button" class="bulat" aria-label={`Ambil dari kotak ${i + 1}`} disabled={n <= 0} onClick={() => taruh(i, -1)}>−</button>
        </div>))}</div>}
      {k.jenis === 'atur-susunan' && <div class="alat dua-kendali">
        <Penghitung nama="Baris" nilai={ukuran[0]} min={1} maks={7} atur={(n) => aturUkuran([n, ukuran[1]])} />
        <Penghitung nama="Isi baris" nilai={ukuran[1]} min={1} maks={10} atur={(n) => aturUkuran([ukuran[0], n])} />
      </div>}
      {k.jenis === 'potong' && <div class="alat"><Penghitung nama="Baris di atas" nilai={potong} min={1} maks={k.baris - 1} atur={aturPotong} /></div>}
      <div class="baris-tombol">
        <Tombol kelas="bantu" padaKlik={bantu}><Ikon nama="bantuan" /> Bantuan</Tombol>
        {k.jenis === 'buka-lipatan' ? <Tombol utama mati={buka >= 2} padaKlik={bukaLipatan}><Ikon nama="lipat" /> Buka lipatan</Tombol>
          : k.jenis === 'putar' ? <Tombol utama mati={putar} padaKlik={putarkan}><Ikon nama="putar" /> Putar lembaran</Tombol>
          : <Tombol utama padaKlik={periksa}>Periksa</Tombol>}
      </div>
    </div>
  );
}

export function Prediksi({ langkah: l, selesai }: PropLangkah<'prediksi'>) {
  const [tebakan, atur] = useState<string | null>(null);
  useAdegan(tebakan ? l.sesudah : l.adegan, tebakan ? 'terkejut' : l.ekspresi);
  useUcapAwal(l.ucap);
  if (tebakan) return <div class="kerja"><p class="keterangan">Tebakanmu: {tebakan}</p><Tombol utama padaKlik={() => selesai(true)}>Lanjut</Tombol></div>;
  return (
    <div class="kerja">
      <p class="keterangan">Ini hanya tebakan. Tidak ada yang salah.</p>
      <div class="pilihan">{l.pilihan.map((p) => <Tombol key={p} padaKlik={() => { atur(p); efek('lipat'); bicara(l.beres); }}>{p}</Tombol>)}</div>
    </div>
  );
}

export function TemukanKesalahan({ langkah: l, selesai }: PropLangkah<'temukan-kesalahan'>) {
  const [bantuan, aturBantuan] = useState(0);
  const [beres, aturBeres] = useState(false);
  const [dicoba, aturDicoba] = useState<string[]>([]);
  const s = l.sasaran;
  const adegan: Adegan = l.adegan.jenis === 'kotak' && s.jenis === 'kotak' ? { ...l.adegan, sorot: beres || bantuan >= 3 ? s.indeks : null } : l.adegan;
  useUcapAwal(l.ucap);
  const bantu = () => { const t = Math.min(3, bantuan + 1); aturBantuan(t); bicara(l.bantuan[t - 1]!); };
  const pilih = (kunci: string, benar: boolean) => {
    if (beres) return;
    if (benar) { aturBeres(true); efek('pas'); bicara(l.beres); } else { efek('belum'); aturDicoba((x) => [...x, kunci]); bantu(); }
  };
  useAdegan(adegan, beres ? 'terkejut' : l.ekspresi, (a) => { if (a.jenis === 'pilih-kotak' && s.jenis === 'kotak') pilih(String(a.kotak), a.kotak === s.indeks); });
  if (beres) return <div class="kerja"><Beres padaKlik={() => selesai(bantuan <= 1)} /></div>;
  return (
    <div class="kerja">
      <div class={s.jenis === 'kotak' ? 'pilihan empat' : 'pilihan tegak'}>
        {s.jenis === 'kotak' && l.adegan.jenis === 'kotak' ? l.adegan.kotak.map((_, i) => <Tombol key={i} kelas={dicoba.includes(String(i)) ? 'dicoba' : ''} padaKlik={() => pilih(String(i), i === s.indeks)}>Kotak {i + 1}</Tombol>)
          : s.jenis === 'pernyataan' && s.pilihan.map((p) => <Tombol key={p.teks} kelas={dicoba.includes(p.teks) ? 'dicoba' : ''} padaKlik={() => pilih(p.teks, p.benar)}>{p.teks}</Tombol>)}
      </div>
      <Tombol kelas="bantu" padaKlik={bantu}><Ikon nama="bantuan" /> Bantuan</Tombol>
    </div>
  );
}

export function IsiJawaban({ langkah: l, selesai, catat }: PropLangkah<'isi-jawaban'>) {
  const [h, atur] = useState<HasilJawab | null>(null);
  useUcapAwal(l.ucap);
  const benda = 'benda' in l.adegan ? l.adegan.benda : 'kue';
  return <PapanJawab soal={l.soal} adegan={l.adegan} benda={benda} ekspresi={l.ekspresi ?? 'netral'} pujian={l.beres}
    padaBenar={(x) => { atur(x); catat(l.soal, x); }} padaBeres={() => selesai(!!h && mandiri(h))} />;
}

export function Refleksi({ langkah: l, selesai, simpan }: PropLangkah<'refleksi'> & { simpan: (t: L<'refleksi'>['pilihan'][number]) => void }) {
  const [dipilih, atur] = useState<string | null>(null);
  useAdegan({ jenis: 'potret' }, dipilih ? 'senang' : 'berpikir');
  useUcapAwal(l.ucap);
  return (
    <div class="kerja">
      <div class="kartu-trik">{l.pilihan.map((t) => (
        <button type="button" key={t} class={`tombol kartu ${dipilih === t ? 'dipilih' : ''}`} aria-pressed={dipilih === t}
          onClick={() => { if (dipilih) return; efek('ketuk'); atur(t); simpan(t); bicara('refleksi.terima'); }}>
          <GambarTrik trik={t} /><span>{NAMA_TRIK[t]}</span>
        </button>))}</div>
      {dipilih && <Tombol utama padaKlik={() => selesai(true)}>Lanjut</Tombol>}
    </div>
  );
}
