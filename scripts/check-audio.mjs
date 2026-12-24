// Mendaftar rekaman yang belum ada. Keluar 0: tanpa rekaman, aplikasi memakai suara browser atau teks.
import { existsSync, readdirSync } from 'node:fs';
import { muatNaskah } from './muat-naskah.mjs';
const xs = await muatNaskah(), kurang = xs.filter((x) => !existsSync(`public/${x.berkas}`));
for (const x of kurang) console.log(`${x.berkas}\t${x.lisan}`);
const dikenal = new Set(xs.map((x) => x.berkas.replace('audio/', '')));
const asing = existsSync('public/audio') ? readdirSync('public/audio').filter((f) => f.endsWith('.mp3') && !dikenal.has(f)) : [];
if (asing.length) console.log(`\nTidak dipakai lagi: ${asing.join(', ')}`);
console.log(`\n${xs.length - kurang.length} dari ${xs.length} rekaman ada.`);
