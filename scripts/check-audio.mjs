// Mendaftar rekaman yang belum ada. Keluar 0: tanpa rekaman, aplikasi memakai suara browser atau teks.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
const d = JSON.parse(readFileSync('content/dialog.id.json', 'utf8')).filter((x) => x.file);
const kurang = d.filter((x) => !existsSync(`public/${x.file}`));
for (const x of kurang) console.log(`${x.file}\t${x.teks}`);
const dikenal = new Set(d.map((x) => x.file.replace('audio/', '')));
const asing = existsSync('public/audio') ? readdirSync('public/audio').filter((f) => f.endsWith('.mp3') && !dikenal.has(f)) : [];
if (asing.length) console.log(`\nTidak dipakai dialog mana pun: ${asing.join(', ')}`);
console.log(`\n${d.length - kurang.length} dari ${d.length} rekaman ada.`);
