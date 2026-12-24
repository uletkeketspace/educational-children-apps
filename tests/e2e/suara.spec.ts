import { expect, test } from '@playwright/test';
import { masuk, tanamProfil } from './bantu';

/** Mesin suara tiruan: mencatat apa yang dibacakan. Suara aslinya harus didengar di perangkat. */
const tiruan = (bahasa: string) => {
  const catat: { teks: string; laju: number; nada: number }[] = [];
  Object.assign(window, { __ucap: catat, __batal: 0, SpeechSynthesisUtterance: class { onend?: () => void; rate = 1; pitch = 1; constructor(public text: string) {} } });
  Object.defineProperty(window, 'speechSynthesis', { value: {
    getVoices: () => [{ lang: bahasa, localService: true, name: 'tiruan' }],
    speak: (u: { text: string; rate: number; pitch: number; onend?: () => void }) => { catat.push({ teks: u.text, laju: u.rate, nada: u.pitch }); setTimeout(() => u.onend?.(), 40); },
    cancel: () => { (window as unknown as { __batal: number }).__batal++; },
  } });
};
type Jendela = { __ucap: { teks: string; laju: number; nada: number }[]; __batal: number };

test('suara cadangan id-ID membacakan soal tanpa nama anak dan bisa diulang', async ({ page }) => {
  await page.route('**/*.mp3', (r) => r.abort());
  await page.addInitScript(tiruan, 'id-ID');
  await page.goto('/');
  await tanamProfil(page, { level: 'kali-4.4' });
  await page.reload();
  await masuk(page);
  const ucap = () => page.evaluate(() => (window as unknown as Jendela).__ucap);
  await expect.poll(async () => (await ucap()).map((u) => u.teks).join(' ')).toMatch(/Setiap kotak berisi 6 kue\. Berapa kue semuanya\?/);
  expect((await ucap()).some((u) => u.teks.includes('Naila'))).toBe(false);
  expect(new Set((await ucap()).map((u) => u.nada)).size).toBeGreaterThan(1);
  const n = (await ucap()).length;
  await page.getByRole('button', { name: 'Ulangi suara Lipa' }).click();
  await expect.poll(async () => (await ucap()).length).toBeGreaterThan(n);
  expect(await page.evaluate(() => (window as unknown as Jendela).__batal)).toBeGreaterThan(1);
});

test('tanpa suara Indonesia hanya teks yang tampil, tidak dibaca dengan logat asing', async ({ page }) => {
  await page.route('**/*.mp3', (r) => r.abort());
  await page.addInitScript(tiruan, 'en-US');
  await page.goto('/');
  await tanamProfil(page, { level: 'kali-4.1' });
  await page.reload();
  await masuk(page);
  await expect(page.locator('.gelembung')).toContainText('Ini Kampung Empat');
  expect(await page.evaluate(() => (window as unknown as Jendela).__ucap)).toEqual([]);
});

/** Mencatat berkas yang benar-benar mulai berbunyi. */
const catatPutar = () => {
  const xs: string[] = [];
  Object.assign(window, { __putar: xs });
  const asli = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function () { if (!this.dataset.c) { this.dataset.c = '1'; this.addEventListener('playing', () => { if (this.src.startsWith('blob:')) xs.push(this.dataset.berkas!.replace('audio/', '')); }); } return asli.call(this); };
};

test('rekaman Lipa berbunyi, cerita dibacakan berurutan, dan ucapan baru menghentikan yang lama', async ({ page }) => {
  await page.addInitScript(catatPutar);
  await page.addInitScript(tiruan, 'id-ID');
  await page.goto('/');
  await tanamProfil(page, { level: 'kali-4.4' });
  await page.reload();
  await masuk(page);
  const putar = () => page.evaluate(() => (window as unknown as { __putar: string[] }).__putar);
  await expect.poll(async () => (await putar()).length, { timeout: 20_000 }).toBe(4);
  const xs = await putar();
  expect(xs[0]).toBe('k4.4.satu.mp3');
  expect(xs.slice(1).every((x) => /^c-\w+\.mp3$/.test(x))).toBe(true);
  await page.getByRole('button', { name: 'Dengarkan ceritanya lagi' }).click();
  await expect.poll(async () => (await putar()).length).toBe(5);
  await page.getByRole('button', { name: 'Intip petunjuk' }).click();
  await expect.poll(async () => (await putar()).at(-1)).toBe('cerita.intip.kelompok-sama.mp3');
  await page.waitForTimeout(6000);
  expect((await putar()).length).toBe(6);
  // Suara browser tidak ikut bicara bila rekamannya ada.
  expect(await page.evaluate(() => (window as unknown as Jendela).__ucap)).toEqual([]);
});
