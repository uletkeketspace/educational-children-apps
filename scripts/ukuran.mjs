// Membandingkan hasil build dengan anggaran di docs/SPEC.md bagian 9.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
const html = readFileSync('dist/index.html', 'utf8');
const f = readdirSync('dist/assets').map((n) => { const b = readFileSync(`dist/assets/${n}`); return { n, gz: /\.woff2?$/.test(n) ? b.length : gzipSync(b).length }; });
const kb = (n) => `${(n / 1024).toFixed(1)} KB`;
const awal = f.filter((x) => x.n.endsWith('.js') && html.includes(x.n)).reduce((s, x) => s + x.gz, 0);
const total = f.filter((x) => !x.n.endsWith('.woff')).reduce((s, x) => s + x.gz, 0) + gzipSync(html).length;
console.log(`JS awal (gzip): ${kb(awal)} dari 300 KB\nThree.js terpisah: ${f.filter((x) => x.n.endsWith('.js') && !html.includes(x.n)).map((x) => kb(x.gz)).join(', ')}\nSampai bisa bermain: ${kb(total)} dari 1536 KB`);
const suara = (existsSync('dist/suara') ? readdirSync('dist/suara') : []).map((n) => [n, statSync(`dist/suara/${n}`).size]);
console.log(`Paket suara (diunduh saat dibutuhkan): ${kb(suara.reduce((s, x) => s + x[1], 0))}\n${suara.map(([n, b]) => `  ${n} ${kb(b)}`).join('\n')}`);
if (awal > 300 * 1024 || total > 1.5 * 1024 * 1024) { console.error('Melebihi anggaran'); process.exit(1); }
