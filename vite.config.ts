import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { defineConfig, type Plugin } from 'vitest/config';

// Nama aplikasi hanya ditulis di src/config/app.ts; index.html mengambilnya dari sana saat build.
const nama = /NAMA_APP = '([^']+)'/.exec(readFileSync('src/config/app.ts', 'utf8'))![1]!;

/** Paket suara: sapaan kecil supaya cepat berbunyi, lalu satu paket per level, cerita, dan ucapan umum. */
const grup = (f: string) => /^(sapa|pulang)/.test(f) ? 'sapa' : /^(c-|cerita|k\d+\.4|pujian\.cerita|gerbang\.cerita)/.test(f) ? 'cerita' : /^(pemanasan|pujian\.ingat)/.test(f) ? 'pemanasan' : /^k\d+\.\d/.exec(f)?.[0].replace('.', '-') ?? 'umum';
const isi = new Map<string, { nama: string; data: Buffer }[]>();
for (const f of existsSync('public/audio') ? readdirSync('public/audio').sort() : []) {
  if (f.endsWith('.mp3')) isi.set(grup(f), [...(isi.get(grup(f)) ?? []), { nama: f, data: readFileSync(`public/audio/${f}`) }]);
}
/** Berkas rekaman → [paket, awal, panjang]. Hanya memuat rekaman yang benar-benar ada. */
const rekaman: Record<string, [string, number, number]> = {};
const paket = new Map<string, Buffer>();
for (const [g, xs] of isi) {
  const data = Buffer.concat(xs.map((x) => x.data)), url = `suara/${g}-${createHash('sha256').update(data).digest('hex').slice(0, 8)}.mp3`;
  paket.set(url, data);
  let di = 0;
  for (const x of xs) { rekaman[`audio/${x.nama}`] = [url, di, x.data.length]; di += x.data.length; }
}
let keluar = 'dist';
const paketSuara: Plugin = {
  name: 'paket-suara',
  configResolved(c) { keluar = c.build.outDir; },
  configureServer(s) {
    s.middlewares.use((q, r, lanjut) => { const p = paket.get((q.url ?? '').slice(1).split('?')[0]!); if (p) { r.setHeader('content-type', 'audio/mpeg'); r.end(p); } else lanjut(); });
  },
  generateBundle() { for (const [fileName, source] of paket) this.emitFile({ type: 'asset', fileName, source }); },
  closeBundle() { rmSync(join(keluar, 'audio'), { recursive: true, force: true }); },
};
/** Semua browser sasaran membaca woff2; salinan woff hanya menambah berkas. */
const tanpaWoff: Plugin = {
  name: 'tanpa-woff', enforce: 'pre',
  transform: (kode, id) => (id.includes('@fontsource') ? kode.replace(/,\s*url\([^)]*\.woff\)\s*format\(['"]woff['"]\)/g, '') : undefined),
};

export default defineConfig({
  base: './',
  define: { __REKAMAN__: JSON.stringify(rekaman) },
  plugins: [{ name: 'nama-app', transformIndexHtml: (h) => h.replaceAll('%NAMA_APP%', nama) }, paketSuara, tanpaWoff],
  build: { target: 'es2022', chunkSizeWarningLimit: 900 },
  test: { include: ['tests/unit/**/*.test.ts'], environment: 'node' },
});
