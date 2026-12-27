import type { Struktur } from '../../content/templat-cerita';

export type Benda = 'kue' | 'buku' | 'pensil' | 'kurma';
export type Ekspresi = 'netral' | 'berpikir' | 'senang' | 'terkejut' | 'menyemangati';

/** Keadaan panggung. Objek biasa; perender 3D dan 2D sama-sama membacanya. */
export type Adegan =
  | { jenis: 'kampung'; berdiri: number; baru?: boolean }
  | { jenis: 'potret' }
  | { jenis: 'pilih'; aktif: 'putri' | 'putra'; baju: number; kulit: number }
  | { jenis: 'kotak'; kotak: number[]; sisa: number; benda: Benda; aktif?: boolean; sorot?: number | null }
  | { jenis: 'banding'; a: number; b: number; benda: Benda }
  | {
      jenis: 'lembar'; baris: number; kolom: number; benda: Benda;
      /** Berapa kali lipatan sudah dibuka: 0 → 1 baris, 1 → 2 baris, 2 → 4 baris. */
      buka?: 0 | 1 | 2;
      potong?: number | null;
      /** 0 = benda terlihat, 1 = tinggal lembar kosong. */
      pudar?: number;
      /** Baris yang sudah dihitung bersama. */
      hitung?: number;
      putar?: boolean;
      /** Lipatan ditutup dari 4 baris ke 1; tanda tanya ada di baris terakhir yang tersisa. */
      mundur?: boolean;
      seret?: 'potong' | 'susun';
      label?: 'ukuran' | 'jumlah' | 'jumlah-tanya' | 'baris' | 'tidak';
    };

export type Aksi =
  | { jenis: 'taruh'; kotak: number }
  | { jenis: 'ambil'; kotak: number }
  | { jenis: 'pilih-kotak'; kotak: number }
  | { jenis: 'potong'; nilai: number }
  | { jenis: 'susun'; baris: number; kolom: number };

/** hasil: a × b = ▢; misteri: a × ▢ = a·b; tambah: a + b = ▢ (langkah antara saat menggandakan). */
export type Soal =
  | { bentuk: 'hasil'; a: number; b: number }
  | { bentuk: 'misteri'; a: number; b: number }
  | { bentuk: 'tambah'; a: number; b: number }
  | { bentuk: 'bagi'; a: number; b: number };

export type Kegiatan =
  | { jenis: 'isi-kotak'; awal: number[]; sisa: number; tujuan: number; benda: Benda }
  | { jenis: 'buka-lipatan'; kolom: number; benda: Benda; angka?: boolean }
  | { jenis: 'atur-susunan'; baris: number; kolom: number; awal: [number, number]; benda: Benda }
  | { jenis: 'potong'; baris: number; kolom: number; tujuan: number; benda: Benda }
  | { jenis: 'putar'; baris: number; kolom: number; benda: Benda };

export type Trik = 'gandakan' | 'susunan' | 'hitung' | 'tukar' | 'ingat';

interface Dasar {
  id: string;
  ucap: string;
  ekspresi?: Ekspresi;
  /** Dinilai untuk kelulusan Gerbang. */
  nilai?: boolean;
}
export type Langkah = Dasar & (
  | { tipe: 'narasi'; adegan: Adegan; fakta?: { angka: number; dikenal: number } }
  | { tipe: 'manipulasi'; kegiatan: Kegiatan; beres: string; bantuan: [string, string, string]; lalu?: Soal }
  | { tipe: 'prediksi'; adegan: Adegan; pilihan: string[]; sesudah: Adegan; beres: string }
  | {
      tipe: 'temukan-kesalahan'; adegan: Adegan; beres: string; bantuan: [string, string, string];
      sasaran: { jenis: 'kotak'; indeks: number } | { jenis: 'pernyataan'; pilihan: { teks: string; benar: boolean }[] };
    }
  /** `ganti`: pilihan pengganti untuk faktor yang bukan angka bab, dipilih per sesi supaya Gerbang tidak bisa dihafal urutannya. */
  | { tipe: 'isi-jawaban'; soal: Soal; adegan: Adegan; beres?: string; ganti?: number[] }
  | { tipe: 'cerita-batang'; struktur: Struktur; templat?: string; a: number; b: number }
  | { tipe: 'refleksi'; pilihan: Trik[] }
);
export type TipeLangkah = Langkah['tipe'];
