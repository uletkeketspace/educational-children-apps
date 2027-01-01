// PDF.js loads fonts, character maps and image decoders on demand.
// Serve them from this app, so nothing is fetched from the internet.
import { cpSync, rmSync } from "node:fs";

const target = new URL("../public/pdfjs/", import.meta.url);
rmSync(target, { recursive: true, force: true });
for (const folder of ["cmaps", "standard_fonts", "wasm", "iccs"]) {
  cpSync(new URL(`../node_modules/pdfjs-dist/${folder}/`, import.meta.url), new URL(`${folder}/`, target), {
    recursive: true,
  });
}
