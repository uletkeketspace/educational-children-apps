/**
 * Semua angka di sini adalah TITIK AWAL RANCANGAN, bukan temuan riset.
 * Ubah setelah diuji bersama anak.
 */
export const BELAJAR = {
  /** Jadwal Leitner (hari per kotak). */
  leitnerHari: [1, 3, 7, 14, 30],
  /** Pemanasan ingatan: banyak fakta, dan banyak soal lain sebelum yang salah muncul lagi. */
  pemanasan: { min: 4, maks: 6, selaUlang: 2 },
  /** Jalan Pintas Kertas: paling banyak peragaan per putaran, dan putaran saat Lipa menawarkan istirahat. */
  pintas: { maksAjar: 3, tawarkanIstirahat: 2 },
  /** Fase 4: porsi perkalian di Dunia 2. */
  porsiKaliDiDunia2: 0.25,

  gerbang: { jumlah: 8, lulus: 7, bantuanDihitung: 1 },
  evaluasi: { jumlah: 20, lulus: 16 },

  /** Salah ke-n membuka bantuan ke-n; setelah ini Lipa menghitung bersama sampai selesai. */
  bantuanTertinggi: 3,
  hitungBersamaSetelahSalah: 5,

  narasiMaksDetik: 12,
  /** Laju baca perkiraan untuk memeriksa panjang narasi. */
  kataPerDetik: 2,

  cerita: { maksKata: 12, maksKalimat: 3, minTemplat: 6 },
} as const;

export const KINERJA = {
  rasioPikselPonsel: 1.5,
  rasioPikselLain: 2,
  fpsMin: 28,
  jendelaDetik: 3,
  maksDrawCall: 60,
  maksSegitiga: 30_000,
} as const;
