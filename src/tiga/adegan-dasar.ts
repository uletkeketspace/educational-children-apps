import type { Group, Raycaster } from 'three';
import type { Adegan, Aksi } from '../mesin/tipe';
import type { Bahan } from './bahan';
import type { Gerak } from './gerak';

export interface Label { teks: string; di: [number, number, number]; gaya?: 'besar' | 'tanya' | 'kecil' | 'rapat' | 'rapat tanya'; rata?: 'kiri' | 'kanan' }
export interface Kamera { target: [number, number, number]; lebar: number; tinggi: number; tunduk: number }
export type Letak = { x: number; z: number; s: number; ry?: number } | null;
export interface Alat { bahan: Bahan; gerak: Gerak; kirim: (a: Aksi) => void }

export interface AdeganTiga {
  readonly grup: Group;
  readonly kamera: Kamera;
  readonly tokoh: Letak;
  readonly lipa: Letak;
  perbarui(a: Adegan): void;
  /** Menata ulang untuk panggung yang lebih tinggi daripada lebarnya (ponsel potret). */
  tata?(tinggi: boolean): void;
  label(): Label[];
  /** Mengembalikan true bila sentuhan ditangani (supaya halaman tidak bergulir). */
  sentuh?(fase: 'turun' | 'geser' | 'naik', r: Raycaster): boolean;
  buang?(): void;
}
