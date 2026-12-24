import { expect, test, type Page } from '@playwright/test';
import { benihLangkah, langkahLevel, sesiBaru } from '../../src/mesin/langkah-level';
import { BENIH, kerjakan, kerjakanLevel, langkahKini, masuk, tanamProfil } from './bantu';

let galat: string[];
test.beforeEach(({ page }) => {
  galat = [];
  page.on('pageerror', (e) => galat.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') galat.push(m.text()); });
  page.on('request', (r) => { if (!/^(data:|blob:)/.test(r.url()) && new URL(r.url()).hostname !== 'localhost') galat.push(`permintaan keluar: ${r.url()}`); });
});
test.afterEach(() => { expect(galat).toEqual([]); });

async function mulaiDi(page: Page, o: Parameters<typeof tanamProfil>[1], cari = '') {
  await page.goto('/');
  await tanamProfil(page, o);
  await page.goto(`/${cari}`);
  await masuk(page);
}

for (const [nama, tombol, vp] of [['perempuan', 'Anak perempuan', { width: 360, height: 800 }], ['laki-laki', 'Anak laki-laki', { width: 1366, height: 768 }]] as const) {
  test(`pengguna baru sampai level pertama selesai, tokoh ${nama}`, async ({ page }) => {
    await page.setViewportSize(vp);
    await page.goto('/');
    await page.getByRole('button', { name: 'Mulai', exact: true }).click();
    await page.getByLabel('Siapa nama panggilanmu?').fill('Zahra 1');
    await expect(page.getByLabel('Siapa nama panggilanmu?')).toHaveValue('Zahra ');
    await page.keyboard.press('Enter');
    await page.getByRole('radio', { name: tombol }).click();
    await page.getByRole('button', { name: 'Ini aku!' }).click();
    await expect(page.locator('.gelembung')).toContainText("Assalamu'alaikum, Zahra!");
    await page.getByRole('button', { name: 'Lanjut' }).click();
    await page.getByRole('button', { name: 'Lanjut' }).click();
    await page.getByRole('button', { name: 'Ayo bantu!' }).click();
    await expect(page.locator('.panggung')).toHaveAttribute('data-mode', '3d');
    await kerjakanLevel(page, 'kali-4.1');
    await expect(page.getByRole('heading', { name: '1 dari 5 bangunan berdiri' })).toBeVisible();
    await page.getByRole('button', { name: 'Selesai hari ini' }).click();
    await expect(page.getByRole('button', { name: 'Level 1, Lihat, selesai' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Level 2, Gambar, terbuka' })).toBeEnabled();
    await expect(page.getByRole('button', { name: 'Level 3, Trik Lipat, masih terlipat' })).toBeDisabled();
  });
}

test('muat ulang di tengah level melanjutkan dari langkah terakhir', async ({ page }) => {
  await mulaiDi(page, { level: 'kali-4.2' });
  const s = sesiBaru('kali-4.2', BENIH), ls = langkahLevel(s);
  for (const l of ls.slice(0, 2)) await kerjakan(page, l, { benih: 0 });
  await expect(langkahKini(page)).toHaveAttribute('data-langkah', ls[2]!.id);
  await page.reload();
  await masuk(page);
  await expect(langkahKini(page)).toHaveAttribute('data-langkah', ls[2]!.id);
});

test('keluar ke peta lalu bermain level lain tidak menghapus sesi', async ({ page }) => {
  await mulaiDi(page, { level: 'kali-4.2', langkah: 3, selesai: ['kali-4.1'] });
  await page.getByRole('button', { name: 'Peta' }).click();
  await page.getByRole('button', { name: /Level 5/ }).click();
  await expect(langkahKini(page)).toHaveAttribute('data-langkah', 'g1');
  await page.goBack();
  await page.getByRole('button', { name: /Level 2/ }).click();
  await expect(langkahKini(page)).toHaveAttribute('data-langkah', 'gabung');
});

for (const n of [2, 3, 4]) test(`level ${n} selesai dari awal sampai akhir`, async ({ page }) => {
  await mulaiDi(page, { level: `kali-4.${n}`, selesai: ['kali-4.1'] });
  await kerjakanLevel(page, `kali-4.${n}`);
  await expect(page.getByRole('heading', { name: '2 dari 5 bangunan berdiri' })).toBeVisible();
});

test('Gerbang: satu salah tetap lulus', async ({ page }) => {
  await mulaiDi(page, { level: 'kali-4.5' });
  await kerjakanLevel(page, 'kali-4.5', ['g4']);
  await expect(page.getByRole('heading', { name: '5 dari 5 bangunan berdiri' })).toBeVisible();
});

test('Gerbang gagal → Jalan Pintas Kertas → lulus', async ({ page }) => {
  await mulaiDi(page, { level: 'kali-4.5' });
  const salah = ['g2', 'g6', 'g7'];
  await kerjakanLevel(page, 'kali-4.5', salah);
  await expect(page.getByRole('heading', { name: 'Jalan Pintas Kertas' })).toBeVisible();
  await page.getByRole('button', { name: 'Lewat sini' }).click();
  const s = { ...sesiBaru('kali-4.5', BENIH), putaran: 1, hasil: Object.fromEntries(['g1', 'g2', 'g3', 'g4', 'g5', 'g6', 'g7', 'g8'].map((g) => [g, !salah.includes(g)])) };
  const tambahan = langkahLevel(s).slice(8);
  expect(tambahan).toHaveLength(6);
  for (const l of tambahan) await kerjakan(page, l, { benih: benihLangkah(s, l.id) });
  await expect(page.getByRole('heading', { name: '5 dari 5 bangunan berdiri' })).toBeVisible();
});

test('setiap pola salah mendapat tanggapan sendiri dan tangga bantuan tidak buntu', async ({ page }) => {
  await mulaiDi(page, { level: 'kali-4.2', langkah: 5 });
  const ucap = page.locator('.gelembung [data-ucap]'), salah = async (n: number) => { for (const d of String(n)) await page.keyboard.press(d); await page.keyboard.press('Enter'); };
  await salah(11);
  await expect(ucap).toHaveAttribute('data-ucap', /salah\.menjumlah/);
  await salah(24);
  await expect(ucap).toHaveAttribute('data-ucap', /salah\.meleset/);
  for (let i = 1; i <= 4; i++) await page.getByRole('button', { name: `Hitung kelompok ke-${i}` }).click();
  await salah(3);
  await expect(ucap).toHaveAttribute('data-ucap', /salah\.salah-operasi/);
  await page.getByRole('button', { name: 'Potong' }).click();
  await salah(99);
  await expect(ucap).toHaveAttribute('data-ucap', /bantu\.3/);
  await page.getByRole('button', { name: 'Buka lipatan' }).click();
  await salah(98);
  await expect(ucap).toHaveAttribute('data-ucap', /bantu\.bersama/);
  await salah(28);
  await expect(ucap).toHaveAttribute('data-ucap', /pujian\.bantuan/);
  await expect(page.getByRole('button', { name: 'Lanjut' })).toBeVisible();
});

test('batang yang salah harus dibetulkan sebelum menghitung', async ({ page }) => {
  await mulaiDi(page, { level: 'kali-4.4' });
  await page.locator('[data-struktur="jumlah"]').click();
  await expect(page.locator('[data-ucap]')).toHaveAttribute('data-ucap', 'cerita.salah.kelompok-sama');
  await page.locator('[data-struktur="kelompok-sama"]').click();
  for (const u of ['cerita.batang.belum-lengkap', 'cerita.batang.belum-lengkap', 'cerita.batang.bantu']) {
    await expect(page.getByRole('button', { name: 'Hitung' })).toHaveCount(0);
    await page.getByRole('button', { name: 'Periksa batang' }).click();
    await expect(page.locator('[data-ucap]')).toHaveAttribute('data-ucap', u);
  }
  await page.getByRole('button', { name: 'Periksa batang' }).click();
  await expect(page.getByRole('button', { name: 'Hitung' })).toBeVisible();
});

test('benda bisa diseret di panggung 3D', async ({ page }) => {
  await mulaiDi(page, { level: 'kali-4.1', langkah: 1 });
  await expect(page.locator('.panggung')).toHaveAttribute('data-mode', '3d');
  await page.waitForTimeout(500);
  // Titik layar dihitung dari posisi benda dan kotak yang sebenarnya.
  const titik = await page.evaluate(() => {
    type V = { clone(): V; project(k: unknown): { x: number; y: number } };
    const p = (window as unknown as { __panggung: { isi: { pos: V[]; kotak: { position: V }[] }; kamera: unknown } }).__panggung, b = document.querySelector('canvas')!.getBoundingClientRect();
    const ke = (v: V) => { const q = v.clone().project(p.kamera); return { x: b.left + ((q.x + 1) / 2) * b.width, y: b.top + ((1 - q.y) / 2) * b.height }; };
    return { benda: ke(p.isi.pos[0]!), kotak: ke(p.isi.kotak[1]!.position) };
  });
  await page.mouse.move(titik.benda.x, titik.benda.y - 8);
  await page.mouse.down();
  await page.mouse.move(titik.kotak.x, titik.kotak.y + 20, { steps: 6 });
  await page.mouse.move(titik.kotak.x, titik.kotak.y, { steps: 3 });
  await page.mouse.up();
  await expect(page.getByLabel('Isi kotak 2: 1')).toBeVisible();
  await page.mouse.click(titik.kotak.x, titik.kotak.y + 25);
  await expect(page.getByLabel('Isi kotak 2: 2')).toBeVisible();
});

test('WebGL mati: level pertama tetap bisa diselesaikan dengan versi 2D', async ({ page }) => {
  await mulaiDi(page, { level: 'kali-4.1' }, '?webgl=0');
  await expect(page.locator('.panggung')).toHaveAttribute('data-mode', '2d');
  await kerjakanLevel(page, 'kali-4.1');
  await expect(page.getByRole('heading', { name: '1 dari 5 bangunan berdiri' })).toBeVisible();
});

test('gerak dikurangi: level lipatan tetap bisa diselesaikan', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await mulaiDi(page, { level: 'kali-4.3', selesai: ['kali-4.1', 'kali-4.2'] });
  await kerjakanLevel(page, 'kali-4.3');
  await expect(page.getByRole('heading', { name: '3 dari 5 bangunan berdiri' })).toBeVisible();
});

test('bisa dimainkan dengan papan tik saja', async ({ page }) => {
  await mulaiDi(page, { level: 'kali-4.1', langkah: 2 });
  await expect(page.locator('[data-uji="isian"]')).toBeVisible();
  await page.keyboard.type('12');
  await page.keyboard.press('Enter');
  const lanjut = page.getByRole('button', { name: 'Lanjut' });
  for (let i = 0; i < 6 && !(await lanjut.evaluate((e) => e === document.activeElement)); i++) await page.keyboard.press('Tab');
  await expect(lanjut).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(langkahKini(page)).toHaveAttribute('data-langkah', 'aneh');
});

for (const [w, h] of [[360, 800], [768, 1024], [1366, 768], [1440, 900], [800, 360]] as const) {
  test(`tata letak ${w}×${h}: tanpa gulir mendatar, target sentuh ≥48 px, teks ≥18 px`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await mulaiDi(page, { level: 'kali-4.2', langkah: 5 });
    await expect(page.locator('.keypad')).toBeVisible();
    const u = await page.evaluate(() => ({
      gulir: document.documentElement.scrollWidth - innerWidth,
      kecil: [...document.querySelectorAll('button')].filter((b) => b.offsetParent).map((b) => [b.textContent, b.offsetWidth, b.offsetHeight] as const).filter(([, a, b]) => a < 48 || b < 48),
      teks: parseFloat(getComputedStyle(document.querySelector('.gelembung p')!).fontSize), soal: parseFloat(getComputedStyle(document.querySelector('.soal')!).fontSize),
      bawah: document.querySelector('.keypad')!.getBoundingClientRect().bottom - innerHeight,
    }));
    expect(u.gulir).toBeLessThanOrEqual(0);
    expect(u.kecil).toEqual([]);
    expect(u.teks).toBeGreaterThanOrEqual(18);
    expect(u.soal).toBeGreaterThanOrEqual(40);
    expect(u.bawah).toBeLessThanOrEqual(0);
  });
}
