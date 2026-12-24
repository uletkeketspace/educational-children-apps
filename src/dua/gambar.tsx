import type { ComponentChildren } from 'preact';
import type { Tokoh } from '../mesin/kemajuan';
import type { Benda, Ekspresi } from '../mesin/tipe';
import { W, WARNA_BAJU, WARNA_KULIT } from '../tiga/warna';

const P = ({ d, f, s = 2.5 }: { d: string; f: string; s?: number }) => <path d={d} fill={f} stroke="#FFFDF7" stroke-width={s} stroke-linejoin="round" />;

export const LipaSVG = ({ x = 0, y = 0, s = 1 }: { x?: number; y?: number; s?: number }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <P d="M66 62L118 18 74 52z" f="#FBD3A8" /><P d="M48 52L92 4 70 56z" f={W.biru} />
    <P d="M20 58L44 92 84 58 50 48z" f={W.aprikot} /><P d="M44 92L84 58 50 60z" f="#E2975A" /><P d="M20 58L50 60 44 92z" f="#FBD3A8" />
    <P d="M18 62L10 34 34 24 40 54z" f={W.aprikot} /><P d="M8 38L10 16 28 8 42 22 32 40z" f="#FBD3A8" /><P d="M28 8L42 22 32 40z" f="#E2975A" /><P d="M9 22L-10 32 9 36z" f={W.bata} s={2} />
    <P d="M24 10L30-6 36 14z" f={W.biru} s={2} /><ellipse cx="21" cy="23" rx="3.4" ry="4.2" fill="#33383F" /><circle cx="22.2" cy="21.5" r="1.2" fill="#fff" /><ellipse cx="19" cy="32" rx="3.4" ry="2" fill={W.bata} opacity=".7" />
  </g>
);

export function TokohSVG({ t, e, x = 0, y = 0, s = 1 }: { t: Tokoh; e: Ekspresi; x?: number; y?: number; s?: number }) {
  const b = WARNA_BAJU[t.baju]!, k = WARNA_KULIT[t.kulit]!, putri = t.jenis === 'putri', angkat = e === 'senang' || e === 'menyemangati';
  const lengan = (arah: 1 | -1, naik: boolean) => {
    const ujung = naik ? [50 + arah * 40, 52] : [50 + arah * 31, 124];
    return <><path d={`M${50 + arah * 17} 86L${ujung[0]} ${ujung[1]}`} stroke="#FFFDF7" stroke-width="17" stroke-linecap="round" /><path d={`M${50 + arah * 17} 86L${ujung[0]} ${ujung[1]}`} stroke={b.dasar} stroke-width="13" stroke-linecap="round" /><circle cx={ujung[0]} cy={ujung[1]! + (naik ? -6 : 7)} r="6" fill={k.dasar} /></>;
  };
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ellipse cx="50" cy="184" rx="38" ry="6" fill="#3c3228" opacity=".18" />
      <P d="M28 176h20v8H26zM52 176h20l2 8H52z" f={W.krafTua} />
      {putri ? <><P d="M30 130L22 176H78L70 130z" f={b.tua} />{lengan(-1, e === 'senang')}{lengan(1, angkat)}<P d="M36 80L26 146H74L64 80z" f={b.dasar} /></>
        : <><P d="M32 134L30 178H47L50 142 53 178H70L68 134z" f="#5C6D79" />{lengan(-1, e === 'senang')}{lengan(1, angkat)}<P d="M36 76L29 140H71L64 76z" f={b.dasar} /><P d="M45 78h10v52H45z" f={b.muda} /><P d="M34 82l6-3 32 46-6 4z" f={W.krafTua} s={1.5} /></>}
      <P d="M66 122h24v24H66z" f={W.kraf} /><P d="M66 122h24l-12 10z" f={W.krafTua} />
      {putri ? <><P d="M50 66L20 118 50 128 80 118z" f={b.muda} /><P d="M22 24L36 8H64L78 24 80 54 66 74H34L20 54z" f={b.muda} /><P d="M28 30L40 18H60L72 30V52L60 66H40L28 52z" f={k.dasar} /></>
        : <><P d="M24 24H76L77 56 64 72H36L23 56z" f={k.dasar} /><P d="M22 26h7v20l-7-4zM78 26h-7v20l7-4z" f="#3A3230" s={1} /><P d="M22 26L27 4H73L78 26z" f="#343C46" /><path d="M23 24H77" stroke={b.dasar} stroke-width="4" /></>}
      {e === 'senang' ? <path d="M35 44q5-7 10 0M55 44q5-7 10 0" stroke="#33383F" stroke-width="2.6" fill="none" stroke-linecap="round" />
        : <>{[40, 60].map((cx) => <g key={cx}><ellipse cx={cx} cy="43" rx={e === 'terkejut' ? 4.4 : 3.6} ry={e === 'terkejut' ? 6 : 4.8} fill="#33383F" /><circle cx={cx + 1.2} cy={e === 'berpikir' ? 40 : 41} r="1.4" fill="#fff" /></g>)}</>}
      <ellipse cx="33.5" cy="52" rx="4" ry="2.6" fill={k.pipi} /><ellipse cx="66.5" cy="52" rx="4" ry="2.6" fill={k.pipi} />
      {e === 'terkejut' ? <ellipse cx="50" cy="56" rx="3" ry="4" fill="#9C4B3E" /> : e === 'berpikir' ? <path d="M46 57h8" stroke="#33383F" stroke-width="2.4" stroke-linecap="round" />
        : <path d={angkat ? 'M42 53h16q-8 11-16 0z' : 'M44 54q6 5 12 0'} fill={angkat ? '#9C4B3E' : 'none'} stroke={angkat ? 'none' : '#33383F'} stroke-width="2.4" stroke-linecap="round" />}
    </g>
  );
}

export function BendaSVG({ b, x, y, s, o = 1 }: { b: Benda; x: number; y: number; s: number; o?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s / 24})`} opacity={o}>
      {b === 'kue' && <><circle r="9.5" fill={W.bata} stroke="#fff" /><circle r="6.5" fill={W.krem} /><circle r="2.2" fill="#C8553D" /></>}
      {b === 'buku' && <><rect x="-7" y="-9" width="14" height="18" rx="1" fill={W.biru} stroke="#fff" /><rect x="-7" y="-9" width="3" height="18" fill="#5F8BB0" /><rect x="-2" y="-5" width="7" height="4" fill={W.krem} /></>}
      {b === 'kurma' && <><ellipse rx="9.5" ry="6" fill="#8A5A3C" stroke="#fff" /><ellipse cx="-2" cy="-2" rx="4" ry="1.2" fill="#B98560" /></>}
      {b === 'pensil' && <g transform="rotate(-30)"><rect x="-2.5" y="-8" width="5" height="13" fill={W.kuning} stroke="#fff" /><path d="M-2.5-8L0-12 2.5-8z" fill={W.krem} /></g>}
    </g>
  );
}

/** Lima bangunan Kampung Empat dalam kotak 100×110. Dipakai peta dan versi 2D. */
export function BangunanSVG({ i, tegak }: { i: number; tegak: boolean }) {
  const isi: ComponentChildren[] = [
    <><P d="M22 78h8v26h-8zM40 78h8v26h-8zM54 78h8v26h-8zM72 78h8v26h-8z" f={W.krafTua} s={1.5} /><P d="M14 74h74v8H14z" f={W.kraf} /><P d="M20 44h62v30H20z" f={W.krem} /><P d="M8 46L26 16H76L94 46z" f={W.bata} /><P d="M44 54h14v20H44z" f={W.bata} /><P d="M26 52h11v12H26zM65 52h11v12H65z" f={W.biruMuda} /></>,
    <><P d="M14 36h72v68H14z" f={W.aprikotMuda} /><P d="M10 26h80v12H10z" f={W.sage} />{[0, 1, 2, 3].map((k) => <P key={k} d={`M${12 + k * 19} 44h19v14l-9.5 6-9.5-6z`} f={k % 2 ? W.putih : W.bata} s={1.5} />)}<P d="M20 68h34v22H20z" f={W.biruMuda} /><P d="M62 68h16v36H62z" f={W.sageTua} /><P d="M40 14h20l4 12H36z" f={W.bata} /><P d="M36 14q14-14 28 0z" f={W.krem} /></>,
    <>{[W.sage, W.krem, W.biru, W.aprikot].map((c, k) => <P key={k} d={`M${22 + k * 6} ${82 - k * 20}h${56 - k * 12}v21h-${56 - k * 12}z`} f={c} />)}<P d="M36 22L50 2 64 22z" f={W.bata} /><P d="M43 88h14v15H43z" f={W.bata} /><P d="M46 66h8v10h-8zM46 46h8v10h-8zM46 27h8v9h-8z" f={W.biruMuda} s={1.5} /></>,
    <><P d="M28 104L36 44H64L72 104z" f={W.krem} /><P d="M32 46L50 24 68 46z" f={W.biru} /><P d="M43 82h14v22H43z" f={W.sageTua} />{[0, 1, 2, 3].map((k) => <g key={k} transform={`rotate(${k * 90 + 25} 50 44)`}><P d="M50 38l12-4V4H50z" f={k % 2 ? W.aprikot : W.putih} s={2} /></g>)}<circle cx="50" cy="44" r="5" fill={W.bata} stroke="#fff" stroke-width="2" /></>,
    <><P d="M12 40h20v64H12zM68 40h20v64H68z" f={W.lavender} /><P d="M8 42L22 18 36 42zM64 42L78 18 92 42z" f={W.bata} /><P d="M30 46h40v14q-20-12-40 0z" f={W.krem} />{[W.sage, W.aprikot, W.biru, W.bata].map((c, k) => <P key={k} d={`M${32 + k * 9} 62h9l-4.5 11z`} f={c} s={1.5} />)}<P d="M22 66l5 8-5 8-5-8zM78 66l5 8-5 8-5-8z" f={W.kuning} s={1.5} /></>,
  ];
  return (
    <svg viewBox="0 0 100 110" aria-hidden="true">
      <ellipse cx="50" cy="104" rx="44" ry="5" fill="#3c3228" opacity=".16" />
      {/* Terlipat: gambar yang sama rebah pipih di atas halaman. */}
      <g transform={tegak ? undefined : 'translate(6 79) scale(.88 .24)'} opacity={tegak ? 1 : 0.75}>{isi[i]}</g>
    </svg>
  );
}
