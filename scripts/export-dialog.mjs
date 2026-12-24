// Menghasilkan naskah CSV untuk pengisi suara atau layanan suara AI, termasuk kalimat cerita.
import { readFileSync, writeFileSync } from 'node:fs';
import { muatNaskah } from './muat-naskah.mjs';
const dialog = new Map(JSON.parse(readFileSync('content/dialog.id.json', 'utf8')).map((d) => [d.id, d]));
const sel = (s) => `"${String(s ?? '').replaceAll('"', '""')}"`;
const xs = await muatNaskah();
const baris = xs.map((x) => {
  const d = dialog.get(x.id);
  return [x.id, x.lisan, d?.emosi ?? 'lembut', d?.arahan ?? 'Mendongeng.', x.berkas].map(sel).join(',');
});
const ke = process.argv[2] ?? 'naskah-dialog.csv';
writeFileSync(ke, '\uFEFF' + ['id,teks,emosi,arahan,berkas', ...baris].join('\r\n') + '\r\n');
console.log(`${baris.length} baris ditulis ke ${ke}.`);
