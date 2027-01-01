// Drives the real app in a browser: import, annotate, edit, export, delete.
// Needs Playwright (npm install --no-save playwright) and the app running with
// an EMPTY data folder:
//   DATA_DIR=/tmp/annotate-e2e python start.py --no-browser
//   npm run e2e
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const { chromium } = createRequire(import.meta.url)("playwright");
const URL_ = process.env.APP_URL ?? "http://localhost:8000";
const fixtures = fileURLToPath(new URL("../../backend/tests/fixtures/", import.meta.url));
const output = fileURLToPath(new URL("./output/", import.meta.url));
mkdirSync(output, { recursive: true });

const browser = await chromium.launch();
const problems = [];

async function open(options) {
  const context = await browser.newContext({ acceptDownloads: true, ...options });
  const page = await context.newPage();
  page.on("pageerror", (e) => problems.push(String(e)));
  page.on("console", (m) => m.type() === "error" && problems.push(m.text()));
  page.on("dialog", (d) => d.accept());
  await page.goto(URL_);
  return page;
}

async function importPdf(page, name) {
  await page.setInputFiles("input[type=file]", fixtures + name);
  await page.locator(".page canvas").first().waitFor();
}

const word = (page, number, text) => page.locator(`#page-${number}`).getByRole("button", { name: text, exact: true });

try {
  const page = await open({ viewport: { width: 1200, height: 800 } });
  assert.equal(await page.locator(".projects li").count(), 0, "Start with an empty DATA_DIR");

  // A repeated word: annotate the second "bank" only.
  await importPdf(page, "english.pdf");
  await word(page, 1, "bank").nth(1).click();
  assert.equal(await page.locator(".panel .phrase").textContent(), "bank");
  await page.getByLabel("New note").fill("Tempat menyimpan uang");
  await page.getByRole("button", { name: "Save note" }).click();
  await page.locator(".highlight").waitFor();
  const highlight = await page.locator(".highlight").boundingBox();
  const second = await page.locator("#page-1").getByRole("button", { name: "bank, has a note" }).boundingBox();
  assert.ok(Math.abs(highlight.x - second.x) < 1 && Math.abs(highlight.y - second.y) < 1);

  // Drag across a phrase.
  await word(page, 1, "river").hover();
  await page.mouse.down();
  await word(page, 1, "was").hover();
  await word(page, 1, "quiet.").hover();
  await page.mouse.up();
  assert.equal(await page.locator(".panel .phrase").textContent(), "river was quiet.");
  await page.getByLabel("New note").fill("Sungai itu tenang");
  await page.getByRole("button", { name: "Save note" }).click();
  await page.locator(".panel li").nth(1).waitFor();

  // Move the first note to another word.
  await page.locator("#page-1").getByRole("button", { name: "bank, has a note" }).click();
  await page.getByRole("button", { name: "Edit or move" }).click();
  await page.locator("#page-1").getByRole("button", { name: "bank", exact: true }).nth(1).click();
  await word(page, 1, "account").click();
  assert.equal(await page.locator(".panel .phrase").textContent(), "account");
  await word(page, 1, "before").click();
  await page.getByRole("button", { name: "Save note" }).click();
  await page.getByText("account before", { exact: true }).waitFor();

  // Notes survive a reload, and export downloads a file.
  await page.reload();
  await page.locator(".highlight").first().waitFor();
  assert.equal(await page.locator(".panel li").count(), 2);
  await page.screenshot({ path: output + "desktop.png" });
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export" }).click();
  await (await download).saveAs(output + "english-annotated.pdf");

  // Every rotation: the word's hit area must match where it is drawn.
  await page.getByText("All PDFs").click();
  await importPdf(page, "rotated.pdf");
  for (const number of [1, 2, 3, 4]) {
    await page.locator(`#page-${number}`).scrollIntoViewIfNeeded();
    await word(page, number, "river").click();
    await page.getByLabel("New note").fill(`page ${number}`);
    await page.getByRole("button", { name: "Save note" }).click();
    await page.locator(`#page-${number} .highlight`).waitFor();
    await page.waitForTimeout(300);
    await page.locator(`#page-${number}`).screenshot({ path: output + `rotated-${number}.png` });
  }

  // A scan is explained instead of silently doing nothing.
  await page.getByText("All PDFs").click();
  await page.setInputFiles("input[type=file]", fixtures + "scanned.pdf");
  await page.getByText("No selectable text here").waitFor();

  // A wrong file gives a clear error.
  await page.getByText("All PDFs").click();
  await page.setInputFiles("input[type=file]", { name: "fake.pdf", mimeType: "application/pdf", buffer: Buffer.from("hello") });
  await page.getByText("This file is not a PDF").waitFor();
  await page.screenshot({ path: output + "home.png" });
  problems.splice(0, problems.length, ...problems.filter((p) => !p.includes("415")));

  // Arabic on a phone, by touch.
  const phone = await open({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
  await importPdf(phone, "arabic_browser.pdf");
  await word(phone, 1, "عِلْمٌ").first().tap();
  await word(phone, 1, "نَافِعٌ").first().tap();
  assert.equal(await phone.locator(".panel .phrase").textContent(), "عِلْمٌ نَافِعٌ");
  await phone.getByLabel("New note").fill("ilmu yang bermanfaat (عِلْمٌ نَافِعٌ)");
  await phone.waitForTimeout(300);
  await phone.screenshot({ path: output + "phone-writing.png" });
  await phone.getByRole("button", { name: "Save note" }).tap();
  await phone.locator(".highlight").first().waitFor();
  await phone.waitForTimeout(300);
  await phone.screenshot({ path: output + "phone-note.png" });
  const overflow = await phone.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  assert.ok(overflow <= 0, "The page must not scroll sideways");
  const arabic = phone.waitForEvent("download");
  await phone.getByRole("button", { name: "Export" }).tap();
  await (await arabic).saveAs(output + "arabic-annotated.pdf");

  // Delete everything.
  await page.reload();
  await page.getByRole("button", { name: "Delete all my data" }).click();
  await page.locator(".projects").waitFor({ state: "detached" });

  assert.deepEqual(problems, []);
  console.log("All browser checks passed.");
} finally {
  await browser.close();
}
