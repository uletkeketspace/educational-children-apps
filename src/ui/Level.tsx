import { useMemo, useRef, useState } from 'preact/hooks';
import { NAMA_LEVEL, SEMUA_LEVEL } from '../../content/urutan-bab';
import { bangunanBerdiri, catatJawaban, ingat, selesaikanLevel, type Profil } from '../mesin/kemajuan';
import { benihLangkah, langkahLevel, nilaiLevel, sesiBaru, type Sesi } from '../mesin/langkah-level';
import { tanggalLokal } from '../mesin/tanggal';
import { BELAJAR } from '../config/learning';
import type { Soal } from '../mesin/tipe';
import { efek } from '../suara/efek';
import { CeritaBatang } from './CeritaBatang';
import { IsiJawaban, Manipulasi, Narasi, Prediksi, Refleksi, TemukanKesalahan } from './langkah';
import type { HasilJawab } from './PapanJawab';
import { useAdegan, useUcapAwal } from './toko';
import { Gelembung, Tombol, useFokusAwal } from './umum';

export function Level({ level, profil, simpan, keluar, main }: {
  level: string; profil: Profil; simpan: (f: (p: Profil) => Profil) => void; keluar: () => void; main: (l: string) => void;
}) {
  const info = SEMUA_LEVEL.find((l) => l.id === level)!;
  const [sesi, aturSesi] = useState<Sesi>(() => profil.sesi[level] ?? sesiBaru(level, (Date.now() ^ (profil.dibuat.length * 7919)) >>> 0));
  const [tamat, aturTamat] = useState<{ baru: boolean } | null>(null);
  const [pintas, aturPintas] = useState(false);
  const langkah = useMemo(() => langkahLevel(sesi), [sesi.level, sesi.putaran]);
  const l = langkah[Math.min(sesi.langkah, langkah.length - 1)]!;
  const wadah = useFokusAwal<HTMLDivElement>(`${l.id}${pintas}${!!tamat}`);
  const maju = useRef(false);

  const tulis = (s: Sesi) => { aturSesi(s); simpan((p) => ({ ...p, aktif: level, sesi: { ...p.sesi, [level]: s } })); };
  const selesai = (mandiri: boolean) => {
    if (maju.current) return;
    maju.current = true;
    queueMicrotask(() => { maju.current = false; });
    const s: Sesi = { ...sesi, langkah: sesi.langkah + 1, hasil: l.nilai ? { ...sesi.hasil, [l.id]: mandiri } : sesi.hasil };
    if (s.langkah < langkah.length) return tulis(s);
    if (nilaiLevel(s) === 'pintas') { tulis({ ...s, putaran: s.putaran + 1 }); aturPintas(true); return; }
    const baru = !(level in profil.selesai);
    simpan((p) => selesaikanLevel(p, level));
    aturTamat({ baru });
  };
  // Hanya soal asli Gerbang yang menguji ingatan. Soal pengajaran dan Jalan Pintas baru saja diperagakan.
  const menguji = !!l.nilai && !/^p\d+-/.test(l.id);
  const catat = (s: Soal, h: HasilJawab) => simpan((p) => {
    const q = catatJawaban(p, s, { salah: h.salah, dibantu: h.bantuan > 0 || h.salah.length > 0, ms: h.ms });
    return menguji ? ingat(q, s, h.salah.length ? 'salah' : h.bantuan ? 'dibantu' : 'benar') : q;
  });

  if (tamat) return <Penutup profil={profil} bab={info.simpul.id} baru={tamat.baru} gerbang={info.jenis === 'gerbang'} keluar={keluar} main={main} level={level} />;
  const umum = { benih: benihLangkah(sesi, l.id), selesai, catat };
  return (
    <section class="panel" ref={wadah} tabIndex={-1} aria-label={`${info.simpul.judul}, ${NAMA_LEVEL[info.jenis]}`}>
      <div class="kemajuan" role="progressbar" aria-label="Langkah" aria-valuemin={1} aria-valuemax={langkah.length} aria-valuenow={sesi.langkah + 1}>
        {langkah.map((x, i) => <i key={x.id} class={i < sesi.langkah ? 'lewat' : i === sesi.langkah ? 'kini' : ''} />)}
      </div>
      <Gelembung />
      <div class="isi-langkah" key={pintas ? 'pintas' : l.id} data-langkah={l.id} data-tipe={l.tipe}>
        {pintas ? <BukaPintas putaran={sesi.putaran} lanjut={() => aturPintas(false)} nanti={keluar} />
          : l.tipe === 'narasi' ? <Narasi langkah={l} {...umum} />
          : l.tipe === 'manipulasi' ? <Manipulasi langkah={l} {...umum} />
          : l.tipe === 'prediksi' ? <Prediksi langkah={l} {...umum} />
          : l.tipe === 'temukan-kesalahan' ? <TemukanKesalahan langkah={l} {...umum} />
          : l.tipe === 'isi-jawaban' ? <IsiJawaban langkah={l} {...umum} />
          : l.tipe === 'cerita-batang' ? <CeritaBatang langkah={l} {...umum} />
          : <Refleksi langkah={l} {...umum} simpan={(trik) => simpan((p) => ({ ...p, refleksi: [...p.refleksi, { level, trik, tanggal: tanggalLokal() }] }))} />}
      </div>
    </section>
  );
}

function BukaPintas({ putaran, lanjut, nanti }: { putaran: number; lanjut: () => void; nanti: () => void }) {
  const lelah = putaran >= BELAJAR.pintas.tawarkanIstirahat;
  useAdegan({ jenis: 'potret' }, 'menyemangati');
  useUcapAwal(lelah ? 'pintas.istirahat' : 'pintas.buka');
  return <div class="kerja"><h2>Jalan Pintas Kertas</h2><Tombol utama padaKlik={lanjut}>Lewat sini</Tombol>{lelah && <button type="button" class="tautan" onClick={nanti}>Istirahat dulu</button>}</div>;
}

function Penutup({ profil, bab, baru, gerbang, keluar, main, level }: { profil: Profil; bab: string; baru: boolean; gerbang: boolean; keluar: () => void; main: (l: string) => void; level: string }) {
  const berdiri = bangunanBerdiri(profil, bab);
  useAdegan({ jenis: 'kampung', berdiri, baru }, 'senang');
  useUcapAwal(gerbang ? 'tutup.gerbang' : 'tutup');
  useMemo(() => efek('berdiri'), []);
  const i = SEMUA_LEVEL.findIndex((x) => x.id === level), lanjut = SEMUA_LEVEL[i + 1];
  const adaLanjut = !gerbang && lanjut && lanjut.simpul.id === bab && !(lanjut.id in profil.selesai);
  return (
    <section class="panel penutup" aria-label="Sesi selesai">
      <Gelembung />
      <div class="kerja" data-langkah="penutup">
        <h2>{berdiri} dari 5 bangunan berdiri</h2>
        <Tombol utama padaKlik={keluar}>Selesai hari ini</Tombol>
        {adaLanjut && <button type="button" class="tautan" onClick={() => main(lanjut.id)}>Main satu level lagi</button>}
      </div>
    </section>
  );
}
