import type { Trik } from '../mesin/tipe';
import { W } from '../tiga/warna';

const g = { fill: 'none', stroke: 'currentColor', 'stroke-width': 2.4, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' } as const;
export const Ikon = ({ nama }: { nama: 'ulang' | 'kembali' | 'atur' | 'hapus' | 'bantuan' | 'tutup' | 'centang' | 'putar' | 'gunting' | 'lipat' }) => (
  <svg class="ikon" viewBox="0 0 24 24" aria-hidden="true" {...g}>
    {nama === 'ulang' && <><path d="M4 9v6h4l5 4V5L8 9z" /><path d="M16.5 9a4 4 0 0 1 0 6M19 6.5a8 8 0 0 1 0 11" /></>}
    {nama === 'kembali' && <><path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z" /><path d="M9 4v14M15 6v14" /></>}
    {nama === 'atur' && <><path d="M4 7h9M17 7h3M4 17h3M11 17h9" /><circle cx="15" cy="7" r="2.2" /><circle cx="9" cy="17" r="2.2" /></>}
    {nama === 'hapus' && <><path d="M8 5h12v14H8l-6-7z" /><path d="M11.5 9.500l5 5M16.5 9.500l-5 5" /></>}
    {nama === 'bantuan' && <><path d="M9 18h6M10 21h4" /><path d="M8.5 15A6.5 6.5 0 1 1 15.5 15z" /></>}
    {nama === 'tutup' && <path d="M6 6l12 12M18 6L6 18" />}
    {nama === 'centang' && <path d="M4 12.500l5.5 5.500L20 6.5" />}
    {nama === 'putar' && <><path d="M19 12a7 7 0 1 1-2.2-5.1" /><path d="M19.5 3v4.500H15" /></>}
    {nama === 'gunting' && <><circle cx="6" cy="6.5" r="2.5" /><circle cx="6" cy="17.5" r="2.5" /><path d="M8 8l12 9M8 16l12-9" /></>}
    {nama === 'lipat' && <path d="M4 5h16v6H4zM4 11l3 8h13V11" />}
  </svg>
);

const kotak = (x: number, y: number, w: number, h: number, f: string) => <rect x={x} y={y} width={w} height={h} rx="1.5" fill={f} stroke="#fff" stroke-width="1.6" />;
export const GambarTrik = ({ trik }: { trik: Trik }) => (
  <svg viewBox="0 0 80 56" aria-hidden="true">
    {trik === 'gandakan' && <>{kotak(6, 21, 18, 12, W.aprikot)}{kotak(31, 14, 18, 12, W.aprikot)}{kotak(31, 27, 18, 12, W.biru)}{[2, 15, 28, 41].map((y, i) => kotak(56, y, 18, 12, i % 2 ? W.biru : W.aprikot))}</>}
    {trik === 'susunan' && [0, 1, 2, 3].flatMap((y) => [0, 1, 2, 3, 4].map((x) => <circle key={`${x}${y}`} cx={18 + x * 11} cy={10 + y * 12} r="4.2" fill={y < 2 ? W.sageTua : W.aprikot} />))}
    {trik === 'hitung' && [0, 1, 2, 3, 4].map((i) => <g key={i}><circle cx={12 + i * 14} cy="34" r="5.5" fill={W.biru} /><path d={`M${12 + i * 14} 22q7-12 14 0`} fill="none" stroke={W.tinta} stroke-width="1.8" opacity={i < 4 ? 1 : 0} /></g>)}
    {trik === 'tukar' && <>{kotak(4, 16, 32, 22, W.lavender)}{kotak(52, 8, 22, 38, W.aprikot)}<path d="M39 27h9m-3.5-4l4 4-4 4" fill="none" stroke={W.tinta} stroke-width="2.2" /></>}
    {trik === 'ingat' && <><path d="M28 44h24M32 50h16M28 38a17 17 0 1 1 24 0z" fill={W.kuning} stroke={W.tinta} stroke-width="2" /></>}
  </svg>
);
export const NAMA_TRIK: Record<Trik, string> = {
  gandakan: 'Menggandakan', susunan: 'Melihat gambar', hitung: 'Menghitung satu-satu', tukar: 'Membalik soalnya', ingat: 'Memakai yang sudah tahu',
};
