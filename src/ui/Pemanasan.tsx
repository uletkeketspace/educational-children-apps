import { useMemo, useState } from 'preact/hooks';
import { benihDari, buatAcak } from '../mesin/acak';
import { catatJawaban, jawabPemanasan, type Profil } from '../mesin/kemajuan';
import { pemanasanUsai, soalIngatan } from '../mesin/leitner';
import type { Soal } from '../mesin/tipe';
import { PapanJawab, type HasilJawab } from './PapanJawab';
import { useAdegan, useUcapAwal } from './toko';
import { Gelembung, Tombol, useFokusAwal } from './umum';

/** 4–6 fakta lama sebelum level baru. Tidak ada nilai atau hitungan benar yang ditampilkan. */
export function Pemanasan({ profil, simpan, lanjut, keLevel }: { profil: Profil; simpan: (f: (p: Profil) => Profil) => void; lanjut: () => void; keLevel: boolean }) {
  const [p, atur] = useState(profil.pemanasan!);
  const wadah = useFokusAwal<HTMLDivElement>(p.ke);
  const usai = pemanasanUsai(p), kini = p.daftar[p.ke];
  // Benih per fakta, bukan per giliran: soal ulangan pasti berbeda bentuk dari soal pertamanya.
  const soal = useMemo(() => (kini ? soalIngatan(profil.jadwal[kini.kunci]!, buatAcak(p.benih ^ benihDari(kini.kunci)), kini.ulang) : null), [p.ke]);
  const jawab = (s: Soal, h: HasilJawab) => simpan((q) => jawabPemanasan(
    catatJawaban(q, s, { salah: h.salah, dibantu: h.bantuan > 0 || h.salah.length > 0, ms: h.ms }), s, h.salah.length ? 'salah' : h.bantuan ? 'dibantu' : 'benar'));
  if (usai || !soal || !kini) return <Usai lanjut={lanjut} keLevel={keLevel} />;
  const ucap = p.ke === 0 ? 'pemanasan.buka' : kini.ulang && p.salah.includes(kini.kunci) ? 'pemanasan.ulang' : 'pemanasan.soal';
  return (
    <section class="panel" ref={wadah} tabIndex={-1} aria-label="Pemanasan">
      <div class="kemajuan" role="progressbar" aria-label="Pemanasan" aria-valuemin={1} aria-valuemax={p.daftar.length} aria-valuenow={p.ke + 1}>
        {p.daftar.map((_, i) => <i key={i} class={i < p.ke ? 'lewat' : i === p.ke ? 'kini' : ''} />)}
      </div>
      <Gelembung />
      <div class="isi-langkah" key={p.ke} data-langkah={`pemanasan-${p.ke}`} data-fakta={kini.kunci}>
        <Satu soal={soal} ucap={ucap} jawab={(h) => jawab(soal, h)} maju={() => atur(profil.pemanasan!)} />
      </div>
    </section>
  );
}
function Satu({ soal, ucap, jawab, maju }: { soal: Soal; ucap: string; jawab: (h: HasilJawab) => void; maju: () => void }) {
  useUcapAwal(ucap);
  return <PapanJawab soal={soal} adegan={{ jenis: 'potret' }} ekspresi="berpikir" pujian="pujian.ingat" padaBenar={jawab} padaBeres={maju} />;
}
function Usai({ lanjut, keLevel }: { lanjut: () => void; keLevel: boolean }) {
  useAdegan({ jenis: 'potret' }, 'senang');
  useUcapAwal('pemanasan.selesai');
  return (
    <section class="panel" aria-label="Pemanasan selesai">
      <Gelembung />
      <div class="kerja" data-langkah="pemanasan-usai"><h2>Pemanasan selesai</h2><Tombol utama padaKlik={lanjut}>{keLevel ? 'Lanjut ke level' : 'Kembali ke peta'}</Tombol></div>
    </section>
  );
}
