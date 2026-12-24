// Naskah berasal dari kode TypeScript aplikasi, jadi dimuat lewat Vite.
import { createServer } from 'vite';
export async function muatNaskah() {
  const s = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' });
  try { return (await s.ssrLoadModule('/src/suara/naskah.ts')).naskah(); } finally { await s.close(); }
}
