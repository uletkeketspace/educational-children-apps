import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import { BELAJAR } from '../config/learning';
import { jawabanSoal } from '../mesin/fakta';
import { teksSoal } from '../mesin/langkah-level';
import { kenaliSalah, type JenisSalah } from '../mesin/salah';
import type { Adegan, Benda, Ekspresi, Soal } from '../mesin/tipe';
import { efek } from '../suara/efek';
import { Ikon } from './ikon';
import { bicara, useAdegan } from './toko';
import { Penghitung, Tombol } from './umum';

export interface HasilJawab { salah: JenisSalah[]; bantuan: number; ms: number }
type Mode = 'awal' | 'banding' | 'hitung' | 'susunan' | 'peraga' | 'bersama';

/** Bentuk yang diperagakan: 7×4 diperagakan sebagai 4 baris berisi 7 (dibalik dulu). */
function bentukPeraga(s: Soal): { baris: number; kolom: number } {
  if (s.bentuk === 'hasil' && s.b === 4 && s.a !== 4) return { baris: 4, kolom: s.a };
  return { baris: s.a, kolom: s.b };
}
/** Pertolongan menjumlah: pecah puluhan dan satuan, tanpa menyebut hasil akhirnya. */
function pecahTambah(a: number, b: number, tingkat: number): string[] {
  const p = Math.floor(a / 10) * 10 + Math.floor(b / 10) * 10, s = (a % 10) + (b % 10);
  if (a < 10 || b < 10) {
    const [besar, kecil] = [Math.max(a, b), Math.min(a, b)];
    return tingkat < 2 ? [`Mulai dari ${besar}`] : [`Mulai dari ${besar}, maju ${kecil} langkah`];
  }
  const x = [`${a - (a % 10)} + ${b - (b % 10)} = ${p}`];
  if (tingkat >= 2) x.push(`${a % 10} + ${b % 10} = ${s}`);
  if (tingkat >= 3) x.push(`${p} + ${s} = ?`);
  return x;
}

export function PapanJawab({ soal, adegan, benda = 'kue', ekspresi = 'netral', pujian, padaBenar, padaBeres }: {
  soal: Soal; adegan: Adegan; benda?: Benda; ekspresi?: Ekspresi;
  /** Id dialog pujian khusus; bila kosong dipilih menurut cara yang dipakai. */
  pujian?: string | undefined;
  padaBenar: (h: HasilJawab) => void;
  padaBeres?: (() => void) | undefined;
}) {
  const [isi, tampilkan] = useState('');
  // Ref selalu berisi ketikan terbaru, walau layar belum sempat digambar ulang.
  const isiKini = useRef('');
  const aturIsi = (x: string) => { isiKini.current = x; tampilkan(x); };
  const [salah, aturSalah] = useState<JenisSalah[]>([]);
  const [bantuan, aturBantuan] = useState(0);
  const [mode, aturMode] = useState<Mode>('awal');
  const [hitung, aturHitung] = useState(0);
  const [buka, aturBuka] = useState<0 | 1 | 2>(0);
  const [potong, aturPotong] = useState<number | null>(null);
  const [kolom, aturKolom] = useState(1);
  const [beres, aturBeres] = useState(false);
  const [goyang, aturGoyang] = useState(0);
  const mulai = useRef(performance.now());
  const papan = useRef<HTMLDivElement>(null);
  const benar = jawabanSoal(soal), misteri = soal.bentuk === 'misteri', tambah = soal.bentuk === 'tambah';
  const { baris, kolom: kol } = bentukPeraga(soal);
  const bukaMaks = baris === 4 ? 2 : 1;

  const lembar = (x: Partial<Extract<Adegan, { jenis: 'lembar' }>>): Adegan => ({ jenis: 'lembar', baris, kolom: kol, benda, ...x });
  const adeganKini: Adegan = tambah ? adegan
    : mode === 'banding' ? { jenis: 'banding', a: soal.a, b: soal.b, benda }
    : mode === 'hitung' ? lembar({ hitung })
    : mode === 'susunan' ? (misteri ? lembar({ kolom, seret: 'susun', label: 'ukuran' }) : lembar({ potong, seret: potong ? 'potong' : undefined, label: 'ukuran' } as Partial<Extract<Adegan, { jenis: 'lembar' }>>))
    : mode === 'peraga' ? (misteri ? lembar({ buka: (2 - buka) as 0 | 1 | 2, pudar: 1, mundur: true, label: 'jumlah-tanya' }) : lembar({ buka, label: 'jumlah-tanya' }))
    : mode === 'bersama' ? lembar({ hitung: baris, label: 'jumlah' })
    : adegan;
  useAdegan(adeganKini, beres ? 'senang' : mode === 'awal' ? ekspresi : 'berpikir', (a) => {
    if (beres) return;
    if (a.jenis === 'susun') aturKolom(a.kolom);
    if (a.jenis === 'potong') aturPotong(a.nilai);
  });

  const naikkan = (ucap?: string) => {
    if (bantuan >= BELAJAR.bantuanTertinggi) { aturMode('bersama'); bicara('bantu.bersama'); return; }
    const t = bantuan + 1;
    aturBantuan(t);
    if (tambah) { bicara('bantu.tambah'); return; }
    if (t === 2) { aturMode('susunan'); aturKolom(1); }
    if (t === 3) { aturMode('peraga'); aturBuka(0); }
    bicara(ucap ?? (t > 1 && misteri ? `bantu.${t}.misteri` : `bantu.${t}`));
  };

  const periksa = () => {
    if (!isiKini.current || beres) return;
    const jenis = kenaliSalah(soal, Number(isiKini.current));
    if (jenis === null) {
      aturBeres(true);
      efek('pas');
      const dibantu = salah.length > 0 || bantuan > 0;
      bicara(dibantu ? 'pujian.bantuan' : pujian ?? (adegan.jenis === 'potret' && !tambah && !misteri ? 'pujian.gandakan' : 'pujian.gambar'));
      padaBenar({ salah, bantuan, ms: performance.now() - mulai.current });
      return;
    }
    efek('belum');
    aturGoyang((g) => g + 1);
    aturIsi('');
    const semua = [...salah, jenis];
    aturSalah(semua);
    if (semua.length >= BELAJAR.hitungBersamaSetelahSalah) { aturMode('bersama'); bicara('bantu.bersama'); return; }
    const pertama = !salah.includes(jenis) && soal.bentuk === 'hasil';
    if (pertama && jenis === 'menjumlah') { aturMode('banding'); bicara('salah.menjumlah'); return; }
    if (pertama && jenis === 'meleset') { aturMode('hitung'); aturHitung(0); bicara('salah.meleset'); return; }
    if (pertama && jenis === 'salah-operasi') { aturBantuan(Math.max(2, bantuan)); aturMode('susunan'); bicara('salah.salah-operasi'); return; }
    naikkan(bantuan === 0 ? 'salah.lainnya' : undefined);
  };

  const ketik = (k: string) => { if (beres) return; efek('ketuk'); const x = isiKini.current; aturIsi(k === 'hapus' ? x.slice(0, -1) : x.length < 3 ? (x === '0' ? k : x + k) : x); };
  // Layout effect: papan tik sudah aktif sejak soal pertama kali terlihat.
  useLayoutEffect(() => {
    const f = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]')) return;
      // Fokus pindah ke papan supaya Enter berikutnya memeriksa jawaban, bukan menekan tombol bantu.
      if (/^\d$/.test(e.key)) { papan.current?.focus({ preventScroll: true }); ketik(e.key); }
      else if (e.key === 'Backspace') { e.preventDefault(); ketik('hapus'); }
      else if (e.key === 'Enter' && !(e.target instanceof HTMLButtonElement)) periksa();
    };
    addEventListener('keydown', f);
    return () => removeEventListener('keydown', f);
  });

  const [kiri, kanan] = teksSoal(soal).split('▢');
  const kotak = <span key={goyang} class={`kotak-jawab ${goyang ? 'goyang' : ''} ${beres ? 'pas' : ''}`} data-uji="isian">{beres ? benar : isi || <span class="kosong">?</span>}</span>;
  return (
    <div class="papan" ref={papan} tabIndex={-1}>
      <p class="soal" aria-label={`${teksSoal(soal).replace('▢', 'berapa')}. Isian: ${isi || 'kosong'}`}><span>{kiri}</span>{kotak}<span>{kanan}</span></p>
      {!beres && alat()}
      {beres ? padaBeres && <div class="beres"><span class="tanda-pas"><Ikon nama="centang" /> Pas!</span><Tombol utama padaKlik={padaBeres}>Lanjut</Tombol></div> : (
        <div class="keypad" role="group" aria-label="Papan angka">
          {[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((n) => <button type="button" key={n} class="tombol angka" onClick={() => ketik(String(n))}>{n}</button>)}
          <button type="button" class="tombol bantu" onClick={() => { efek('ketuk'); naikkan(); }}><Ikon nama="bantuan" /> Bantuan</button>
          <button type="button" class="tombol hapus" aria-label="Hapus angka" onClick={() => ketik('hapus')}><Ikon nama="hapus" /></button>
          <Tombol utama kelas="periksa" mati={!isi} padaKlik={periksa}>Periksa</Tombol>
        </div>
      )}
    </div>
  );

  /** Alat bantu sesuai mode; semuanya punya padanan ketuk untuk gerakan di panggung. */
  function alat() {
    if (tambah) return bantuan ? <div class="alat catatan">{pecahTambah(soal.a, soal.b, mode === 'bersama' ? 3 : bantuan).map((t) => <span key={t}>{t}</span>)}{mode === 'bersama' && <b>{benar}</b>}</div> : null;
    switch (mode) {
      case 'hitung': return <div class="alat"><Tombol mati={hitung >= baris} padaKlik={() => { efek('taruh'); aturHitung(hitung + 1); }}>Hitung kelompok ke-{Math.min(hitung + 1, baris)}</Tombol></div>;
      case 'susunan': return misteri
        ? <div class="alat"><Penghitung nama="Isi baris" nilai={kolom} min={1} maks={10} atur={aturKolom} /><span class="jumlah">Jumlahnya {baris * kolom}</span></div>
        : <div class="alat">{potong === null ? <Tombol padaKlik={() => { efek('lipat'); aturPotong(1); }}><Ikon nama="gunting" /> Potong</Tombol>
          : <Penghitung nama="Baris di atas" nilai={potong} min={1} maks={baris - 1} atur={aturPotong} />}</div>;
      case 'peraga': return <div class="alat"><Tombol mati={buka >= bukaMaks} padaKlik={() => { efek('lipat'); aturBuka((buka + 1) as 1 | 2); }}><Ikon nama="lipat" /> {misteri ? 'Lipat ke belakang' : 'Buka lipatan'}</Tombol></div>;
      default: return null;
    }
  }
}
