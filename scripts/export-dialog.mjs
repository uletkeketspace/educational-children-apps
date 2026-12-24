// Menghasilkan naskah CSV untuk pengisi suara atau layanan suara AI.
import { readFileSync, writeFileSync } from 'node:fs';
const d = JSON.parse(readFileSync('content/dialog.id.json', 'utf8'));
const sel = (s) => `"${String(s ?? '').replaceAll('"', '""')}"`;
const baris = d.filter((x) => !x.dinamis).map((x) => [x.id, x.teks, x.emosi, x.arahan, x.file].map(sel).join(','));
const ke = process.argv[2] ?? 'naskah-dialog.csv';
writeFileSync(ke, '\uFEFF' + ['id,teks,emosi,arahan,berkas', ...baris].join('\r\n') + '\r\n');
console.log(`${baris.length} dialog ditulis ke ${ke}. ${d.length - baris.length} dialog berisi nama atau cerita, tidak direkam.`);
