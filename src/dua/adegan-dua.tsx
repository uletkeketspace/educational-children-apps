import type { Tokoh } from '../mesin/kemajuan';
import type { Adegan, Ekspresi } from '../mesin/tipe';
import { W } from '../tiga/warna';
import { BangunanSVG, BendaSVG, LipaSVG, TokohSVG } from './gambar';

const Teks = ({ x, y, s = 20, children }: { x: number; y: number; s?: number; children: string | number }) =>
  <text x={x} y={y} font-size={s} font-weight="700" fill={W.tinta} text-anchor="middle" dominant-baseline="central">{children}</text>;

/**
 * Pengganti panggung 3D bila WebGL tidak ada. Hanya gambar: semua kendali sudah
 * tersedia sebagai tombol HTML di panel, jadi setiap langkah tetap bisa diselesaikan.
 */
export function AdeganDua({ adegan: a, ekspresi: e, tokoh }: { adegan: Adegan; ekspresi: Ekspresi; tokoh: Tokoh | null }) {
  return (
    <svg class="dua" viewBox="0 0 480 360" role="presentation" preserveAspectRatio="xMidYMid meet">
      <path d="M-300 360V230Q120 170 240 220T780 190V360z" fill={W.sageMuda} /><path d="M-300 360V290Q160 240 240 270T780 260V360z" fill="#CFE0CC" />
      {isi(a, e, tokoh)}
    </svg>
  );
}

function isi(a: Adegan, e: Ekspresi, tokoh: Tokoh | null) {
  switch (a.jenis) {
    case 'kampung': return <>{[0, 1, 2, 3, 4].map((i) => <svg key={i} x={6 + i * 94} y={i % 2 ? 70 : 100} width="92" height="101"><BangunanSVG i={i} tegak={i < a.berdiri} /></svg>)}
      {tokoh && <TokohSVG t={tokoh} e={e} x={120} y={190} s={0.86} />}<LipaSVG x={280} y={240} s={0.95} /></>;
    case 'potret': return <>{tokoh && <TokohSVG t={tokoh} e={e} x={70} y={50} s={1.6} />}<LipaSVG x={285} y={170} s={1.5} /></>;
    case 'pilih': return (['putri', 'putra'] as const).map((j, i) => <g key={j} opacity={a.aktif === j ? 1 : 0.6}><TokohSVG t={{ jenis: j, baju: a.baju, kulit: a.kulit }} e={a.aktif === j ? 'menyemangati' : 'netral'} x={(a.aktif === j ? 60 : 78) + i * 210} y={a.aktif === j ? 40 : 90} s={a.aktif === j ? 1.65 : 1.3} /></g>);
    case 'kotak': return <>{a.kotak.map((n, i) => {
      const x = 18 + i * 114;
      return <g key={i}><rect x={x - (a.sorot === i ? 6 : 0)} y={a.sorot === i ? 84 : 90} width={a.sorot === i ? 114 : 102} height={a.sorot === i ? 142 : 130} rx="6" fill={a.sorot === i ? W.kuning : 'none'} />
        <rect x={x} y="90" width="102" height="130" rx="4" fill={W.krem} stroke={W.kraf} stroke-width="7" />
        {Array.from({ length: n }, (_, j) => <BendaSVG key={j} b={a.benda} x={x + 21 + (j % 3) * 30} y={112 + Math.floor(j / 3) * 28} s={28} />)}<Teks x={x + 51} y={72} s={17}>{i + 1}</Teks></g>;
    })}{a.aktif && <><rect x="30" y="250" width="420" height="80" rx="6" fill={W.biruMuda} stroke="#fff" stroke-width="4" />{Array.from({ length: a.sisa }, (_, j) => <BendaSVG key={j} b={a.benda} x={64 + (j % 10) * 39} y={274 + Math.floor(j / 10) * 32} s={30} />)}</>}</>;
    case 'banding': {
      const s = Math.min(200 / Math.max(a.a, a.b), 220 / a.a, 32);
      const pita = (x0: number, y0: number, n: number, k: string) => Array.from({ length: n }, (_, j) => <BendaSVG key={k + j} b={a.benda} x={x0 + (j + 0.5) * s} y={y0 + s / 2} s={s} />);
      return <><Teks x={120} y={50} s={26}>{`${a.a} + ${a.b}`}</Teks><Teks x={360} y={50} s={26}>{`${a.a} × ${a.b}`}</Teks>
        <rect x={120 - a.a * s / 2} y="90" width={a.a * s} height={s} fill={W.kertas} />{pita(120 - a.a * s / 2, 90, a.a, 'a')}<rect x={120 - a.b * s / 2} y={110 + s} width={a.b * s} height={s} fill={W.kertas} />{pita(120 - a.b * s / 2, 110 + s, a.b, 'b')}
        {Array.from({ length: a.a }, (_, i) => <g key={i}><rect x={360 - a.b * s / 2} y={90 + i * s} width={a.b * s} height={s} fill={i % 2 ? '#E3EEE6' : W.kertas} stroke="#fff" />{pita(360 - a.b * s / 2, 90 + i * s, a.b, `c${i}`)}</g>)}</>;
    }
    case 'lembar': {
      const brs = a.putar ? a.kolom : a.baris, kol = a.putar ? a.baris : a.kolom;
      const s = Math.min(330 / kol, 250 / brs, 58), tampil = a.buka === undefined ? brs : [1, 2, 4][a.buka]!, celah = a.potong ? 16 : 0;
      const x0 = 240 - (kol * s) / 2, y0 = 180 - (tampil * s + celah) / 2, yB = (i: number) => y0 + i * s + (a.potong && i >= a.potong ? celah : 0);
      return <>{Array.from({ length: tampil }, (_, i) => {
        const terhitung = a.hitung !== undefined && i < a.hitung;
        return <g key={i}><rect x={x0} y={yB(i)} width={kol * s} height={s} fill={terhitung ? W.kuning : i % 2 ? '#E3EEE6' : '#FDF3DF'} stroke="#fff" stroke-width="3" />
          {(a.pudar ?? 0) < 1 && Array.from({ length: kol }, (_, j) => <BendaSVG key={j} b={a.benda} x={x0 + (j + 0.5) * s} y={yB(i) + s / 2} s={s} o={1 - (a.pudar ?? 0)} />)}
          {terhitung && <><Teks x={x0 - 18} y={yB(i) + s / 2}>{i + 1}</Teks><Teks x={x0 + kol * s + 24} y={yB(i) + s / 2}>{i === brs - 1 && a.label !== 'jumlah' ? '?' : (i + 1) * kol}</Teks></>}</g>;
      })}
        {a.potong && <path d={`M${x0 - 14} ${yB(a.potong) - celah / 2}H${x0 + kol * s + 14}`} stroke={W.bata} stroke-width="4" stroke-dasharray="9 6" />}
        {a.hitung === undefined && a.label !== 'tidak' && a.label && <Teks x={x0 - 38} y={180} s={17}>{`${tampil} baris`}</Teks>}
        {a.label === 'ukuran' && <Teks x={240} y={y0 - 16} s={17}>{`isi ${kol}`}</Teks>}
        {(a.label === 'jumlah' || a.label === 'jumlah-tanya') && a.hitung === undefined && <Teks x={x0 + kol * s + 30} y={180} s={26}>{a.label === 'jumlah-tanya' && tampil === (a.mundur ? 1 : brs) ? '?' : tampil * kol}</Teks>}</>;
    }
  }
}
