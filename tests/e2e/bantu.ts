import { expect, type Page } from '@playwright/test';
import { buatCerita } from '../../src/mesin/cerita';
import { jawabanSoal } from '../../src/mesin/fakta';
import { benihLangkah, langkahLevel, sesiBaru } from '../../src/mesin/langkah-level';
import type { Langkah, Soal } from '../../src/mesin/tipe';

/** Menulis profil langsung ke IndexedDB supaya test bisa mulai dari level dan langkah tertentu. */
export async function tanamProfil(page: Page, o: { level?: string; langkah?: number; selesai?: string[]; jenis?: 'putri' | 'putra'; nama?: string; hasil?: Record<string, boolean>; putaran?: number } = {}) {
  await page.evaluate(async (o) => {
    const db = await new Promise<IDBDatabase>((ok, gagal) => {
      const r = indexedDB.open('negeri-lipat', 1);
      r.onupgradeneeded = () => { r.result.createObjectStore('profil', { keyPath: 'id' }); r.result.createObjectStore('lain'); };
      r.onsuccess = () => ok(r.result); r.onerror = () => gagal(r.error);
    });
    const tx = db.transaction('profil', 'readwrite');
    tx.objectStore('profil').put({
      id: 'uji', versi: 1, nama: o.nama ?? 'Naila', tokoh: { jenis: o.jenis ?? 'putri', baju: 0, kulit: 1 }, dibuat: '2026-01-01T00:00:00Z',
      selesai: Object.fromEntries((o.selesai ?? []).map((l) => [l, '2026-01-01'])),
      sesi: o.level ? { [o.level]: { level: o.level, benih: 7, langkah: o.langkah ?? 0, hasil: o.hasil ?? {}, putaran: o.putaran ?? 0 } } : {},
      aktif: o.level ?? null, fakta: {}, refleksi: [],
    });
    await new Promise((ok) => { tx.oncomplete = ok; });
    db.close();
  }, o);
}
export async function masuk(page: Page) {
  await page.getByRole('button', { name: 'Mulai', exact: true }).click();
  await page.getByRole('button', { name: 'Naila' }).click();
}

const klik = (page: Page, nama: string | RegExp) => page.getByRole('button', { name: nama, exact: typeof nama === 'string' }).first().click();
async function ketik(page: Page, n: number) {
  for (const d of String(n)) await klik(page, d);
  await klik(page, 'Periksa');
}
async function jawabSoal(page: Page, s: Soal, salahDulu?: number) {
  if (salahDulu !== undefined) await ketik(page, salahDulu);
  await ketik(page, jawabanSoal(s));
}
export const langkahKini = (page: Page) => page.locator('[data-langkah]');

/** Mengerjakan satu langkah seperti anak: hanya lewat kendali yang terlihat di panel. */
export async function kerjakan(page: Page, l: Langkah, o: { benih: number; salah?: boolean }) {
  await expect(langkahKini(page)).toHaveAttribute('data-langkah', l.id);
  switch (l.tipe) {
    case 'narasi': await klik(page, /^(Ayo!|Lanjut)$/); return;
    case 'prediksi': await klik(page, l.pilihan[0]!); await klik(page, 'Lanjut'); return;
    case 'isi-jawaban': await jawabSoal(page, l.soal, o.salah ? 99 : undefined); await klik(page, 'Lanjut'); return;
    case 'refleksi': await page.locator('.kartu').first().click(); await klik(page, 'Lanjut'); return;
    case 'temukan-kesalahan':
      await klik(page, l.sasaran.jenis === 'kotak' ? `Kotak ${l.sasaran.indeks + 1}` : l.sasaran.pilihan.find((p) => p.benar)!.teks);
      await klik(page, 'Lanjut'); return;
    case 'manipulasi': {
      const k = l.kegiatan;
      if (k.jenis === 'isi-kotak') {
        for (const [i, n] of k.awal.entries()) for (let j = n; j > k.tujuan; j--) await klik(page, `Ambil dari kotak ${i + 1}`);
        for (const [i, n] of k.awal.entries()) for (let j = n; j < k.tujuan; j++) await klik(page, `Taruh di kotak ${i + 1}`);
      }
      if (k.jenis === 'atur-susunan') {
        for (let j = k.awal[0]; j < k.baris; j++) await klik(page, 'Tambah Baris');
        for (let j = k.awal[1]; j < k.kolom; j++) await klik(page, 'Tambah Isi baris');
      }
      if (k.jenis === 'potong') for (let j = 1; j < k.tujuan; j++) await klik(page, 'Tambah Baris di atas');
      if (k.jenis === 'buka-lipatan') { await klik(page, 'Buka lipatan'); await klik(page, 'Buka lipatan'); } else await klik(page, k.jenis === 'putar' ? 'Putar lembaran' : 'Periksa');
      await klik(page, 'Lanjut');
      if (l.lalu) { await jawabSoal(page, l.lalu, o.salah ? 99 : undefined); await klik(page, 'Lanjut'); }
      return;
    }
    case 'cerita-batang': {
      const c = buatCerita(l.struktur, l.a, l.b, o.benih, l.templat);
      await page.locator(`[data-struktur="${l.struktur}"]`).click();
      const taruh = async (keping: string, slot: number) => { await page.locator('.keping', { hasText: keping }).first().click(); await page.locator('.slot').nth(slot).click(); };
      if (l.struktur === 'jumlah') { await taruh(String(l.a), 0); await taruh(String(l.b), 1); await taruh('?', 2); } else {
        for (let j = 1; j < l.a; j++) await klik(page, 'Tambah Potongan');
        await taruh(String(l.b), 0); await taruh('?', 1);
      }
      await klik(page, 'Periksa batang'); await klik(page, 'Hitung');
      await jawabSoal(page, c.soal, o.salah ? 99 : undefined);
      await klik(page, c.satuan); await klik(page, 'Lanjut');
    }
  }
}
/** Menjawab soal yang tampil di papan, dibaca dari teksnya. */
export async function jawabPapan(page: Page, salah = false): Promise<string> {
  const teks = (await page.locator('.soal').getAttribute('aria-label'))!, [a, b] = teks.match(/\d+/g)!.map(Number);
  if (salah) await ketik(page, 99);
  await ketik(page, teks.includes('× berapa') ? b! / a! : a! * b!);
  await klik(page, 'Lanjut');
  return teks;
}
export const BENIH = 7;
export async function kerjakanLevel(page: Page, level: string, salah: string[] = []) {
  const s = sesiBaru(level, BENIH);
  for (const l of langkahLevel(s)) await kerjakan(page, l, { benih: benihLangkah(s, l.id), salah: salah.includes(l.id) });
}

export const bacaProfil = (page: Page) => page.evaluate(async () => {
  const db = await new Promise<IDBDatabase>((ok) => { const r = indexedDB.open('negeri-lipat', 1); r.onsuccess = () => ok(r.result); });
  const p = await new Promise((ok) => { const r = db.transaction('profil').objectStore('profil').get('uji'); r.onsuccess = () => ok(r.result); });
  db.close();
  return p;
}) as Promise<import('../../src/mesin/kemajuan').Profil>;
