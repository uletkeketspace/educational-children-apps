import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { defineConfig } from 'vitest/config';

// Nama aplikasi hanya ditulis di src/config/app.ts; index.html mengambilnya dari sana saat build.
const nama = /NAMA_APP = '([^']+)'/.exec(readFileSync('src/config/app.ts', 'utf8'))![1]!;
// Daftar rekaman yang benar-benar ada, supaya pemutar tidak meminta berkas yang tidak ada (404).
const rekaman = existsSync('public/audio') ? readdirSync('public/audio').filter((f) => f.endsWith('.mp3')).map((f) => `audio/${f}`) : [];

export default defineConfig({
  base: './',
  define: { __REKAMAN__: JSON.stringify(rekaman) },
  plugins: [{ name: 'nama-app', transformIndexHtml: (h) => h.replaceAll('%NAMA_APP%', nama) }],
  build: { target: 'es2022', chunkSizeWarningLimit: 900 },
  test: { include: ['tests/unit/**/*.test.ts'], environment: 'node' },
});
