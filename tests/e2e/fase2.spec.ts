import { expect, test, type Page } from '@playwright/test';
import { benihLangkah, langkahLevel, sesiBaru } from '../../src/mesin/langkah-level';
import { bacaProfil, BENIH, jawabPapan, kerjakan, kerjakanLevel, langkahKini, masuk, tanamProfil } from './bantu';

let galat: string[];
test.beforeEach(({ page }) => {
  galat = [];
  page.on('pageerror', (e) => galat.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') galat.push(m.text()); });
});
test.afterEach(() => { expect(galat).toEqual([]); });

async function mulaiDi(page: Page, o: Parameters<typeof tanamProfil>[1], cari = '') {
  await page.goto('/');
  await tanamProfil(page, o);
  await page.goto(`/${cari}`);
  await masuk(page);
}
// Profil tanam berversi 1 dan selesai pada 1 Januari: sekaligus menguji pemutakhiran dan absen panjang.
const TIGA = ['kali-4.1', 'kali-4.2', 'kali-4.3'];
const ke = (page: Page, n: number) => expect(langkahKini(page)).toHaveAttribute('data-langkah', `pemanasan-${n}`);

test('absen lama: pemanasan 6 fakta, yang salah muncul lagi setelah 2 soal, muat ulang melanjutkan, lalu level baru', async ({ page }) => {
  await mulaiDi(page, { selesai: TIGA });
  await page.getByRole('button', { name: 'Mulai Cerita' }).click();
  await ke(page, 0);
  await expect(page.locator('.kemajuan i')).toHaveCount(6);
  await jawabPapan(page);
  await ke(page, 1);
  const fakta = await langkahKini(page).getAttribute('data-fakta'), pertama = await jawabPapan(page, true);
  await ke(page, 2);
  await expect(page.locator('.kemajuan i')).toHaveCount(7);
  await jawabPapan(page);
  await page.reload();
  await masuk(page);
  await page.getByRole('button', { name: 'Lanjutkan Cerita' }).click();
  await ke(page, 3);
  await jawabPapan(page);
  await ke(page, 4);
  await expect(langkahKini(page)).toHaveAttribute('data-fakta', fakta!);
  await expect(page.locator('[data-ucap]')).toHaveAttribute('data-ucap', /pemanasan\.ulang/);
  expect(await jawabPapan(page)).not.toBe(pertama);
  for (const n of [5, 6]) { await ke(page, n); await jawabPapan(page); }
  await expect(page.getByRole('heading', { name: 'Pemanasan selesai' })).toBeVisible();
  const p = await bacaProfil(page), kotak = Object.values(p.jadwal).map((j) => j.kotak);
  expect(p.versi).toBe(2);
  expect(kotak.filter((k) => k === 2)).toHaveLength(5);
  expect(p.jadwal[fakta!]!.kotak).toBe(1);
  await page.getByRole('button', { name: 'Lanjut ke level' }).click();
  await expect(langkahKini(page)).toHaveAttribute('data-langkah', langkahLevel(sesiBaru('kali-4.4', 1))[0]!.id);
  // Pemanasan hanya sekali sehari.
  await page.getByRole('button', { name: 'Peta' }).click();
  await page.getByRole('button', { name: /Level 1/ }).click();
  await expect(page.locator('[data-langkah^="pemanasan"]')).toHaveCount(0);
});

test('fakta belum diajarkan: tidak ada pemanasan; sesudah Trik Lipat, besoknya ada', async ({ page }) => {
  await mulaiDi(page, { level: 'kali-4.3', selesai: ['kali-4.1', 'kali-4.2'] });
  await kerjakanLevel(page, 'kali-4.3');
  await page.getByRole('button', { name: 'Main satu level lagi' }).click();
  await expect(langkahKini(page)).not.toHaveAttribute('data-langkah', /pemanasan/);
  await page.getByRole('button', { name: 'Pengaturan suara' }).click();
  await page.getByRole('button', { name: 'Maju satu hari' }).click();
  await page.getByRole('button', { name: 'Naila' }).click();
  await page.getByRole('button', { name: 'Lanjutkan Cerita' }).click();
  await ke(page, 0);
  await expect(page.locator('.kemajuan i')).toHaveCount(6);
});

test('langsung coba Gerbang dari peta, lulus, faktanya terjadwal', async ({ page }) => {
  await mulaiDi(page, {});
  await expect(page.getByText('Sudah mahir? Boleh langsung coba Gerbang.')).toBeVisible();
  await page.getByRole('button', { name: /Level 5, Gerbang/ }).click();
  const s = (await bacaProfil(page)).sesi['kali-4.5'];
  expect(s).toBeUndefined();
  // Benih sesi acak, jadi langkah pertama dijawab dari teksnya dulu; sisanya mengikuti benih yang tersimpan.
  await jawabPapan(page);
  await expect.poll(async () => (await bacaProfil(page)).sesi['kali-4.5']?.langkah).toBe(1);
  const sesi = (await bacaProfil(page)).sesi['kali-4.5']!;
  for (const l of langkahLevel(sesi).slice(1)) await kerjakan(page, l, { benih: benihLangkah(sesi, l.id) });
  await expect(page.getByRole('heading', { name: '5 dari 5 bangunan berdiri' })).toBeVisible();
  await expect.poll(async () => Object.keys((await bacaProfil(page)).jadwal).length).toBe(10);
  await page.getByRole('button', { name: 'Selesai hari ini' }).click();
  await expect(page.getByRole('button', { name: /Level 1/ })).toBeEnabled();
});

test('Jalan Pintas gagal lagi: boleh istirahat, lalu melanjutkan hanya yang belum benar sampai lulus', async ({ page }) => {
  await mulaiDi(page, { level: 'kali-4.5' });
  const hasil = (salah: string[]) => Object.fromEntries(['g1', 'g2', 'g3', 'g4', 'g5', 'g6', 'g7', 'g8'].map((g) => [g, !salah.includes(g)]));
  await kerjakanLevel(page, 'kali-4.5', ['g1', 'g3', 'g6', 'g8']);
  await expect(page.locator('[data-ucap]')).toHaveAttribute('data-ucap', /pintas\.buka/);
  await expect(page.getByRole('button', { name: 'Istirahat dulu' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Lewat sini' }).click();
  let s = { ...sesiBaru('kali-4.5', BENIH), putaran: 1, hasil: hasil(['g1', 'g3', 'g6', 'g8']) };
  const satu = langkahLevel(s).slice(8);
  // Paling banyak 3 peragaan, semuanya sebelum soal.
  expect(satu.map((l) => !!l.nilai)).toEqual([false, false, false, true, true, true, true]);
  for (const l of satu) await kerjakan(page, l, { benih: benihLangkah(s, l.id), salah: ['p1-g3', 'p1-g8'].includes(l.id) });
  await expect(page.locator('[data-ucap]')).toHaveAttribute('data-ucap', /pintas\.istirahat/);
  await page.getByRole('button', { name: 'Istirahat dulu' }).click();
  await page.getByRole('button', { name: 'Lanjutkan Gerbang' }).click();
  s = { ...s, putaran: 2, hasil: { ...s.hasil, 'p1-g1': true, 'p1-g3': false, 'p1-g6': true, 'p1-g8': false } };
  const dua = langkahLevel(s).slice(8 + satu.length);
  expect(dua.filter((l) => l.nilai).map((l) => l.id)).toEqual(['p2-g3', 'p2-g8']);
  for (const l of dua) await kerjakan(page, l, { benih: benihLangkah(s, l.id) });
  await expect(page.getByRole('heading', { name: '5 dari 5 bangunan berdiri' })).toBeVisible();
});

test('pemanasan tetap bisa dipakai tanpa WebGL, gerak dikurangi, dan hanya papan tik', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await mulaiDi(page, { selesai: [...TIGA, 'kali-4.4', 'kali-4.5'] }, '?webgl=0');
  await page.getByRole('button', { name: 'Mulai pemanasan' }).click();
  for (let n = 0; n < 6; n++) {
    await ke(page, n);
    const [a, b] = (await page.locator('.soal').getAttribute('aria-label'))!.match(/\d+/g)!.map(Number), misteri = (await page.locator('.soal').getAttribute('aria-label'))!.includes('× berapa');
    for (const d of String(misteri ? b! / a! : a! * b!)) await page.keyboard.press(d);
    await page.keyboard.press('Enter');
    await page.getByRole('button', { name: 'Lanjut' }).press('Enter');
  }
  await page.getByRole('button', { name: 'Kembali ke peta' }).press('Enter');
  await expect(page.getByText('Semua halaman yang ada sudah terbuka.')).toBeVisible();
});
