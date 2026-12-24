// Menulis seluruh naskah rekaman beserta intonasinya sebagai JSON (dipakai scripts/suara/rekam.py).
import { writeFileSync } from 'node:fs';
import { muatNaskah } from './muat-naskah.mjs';
const xs = await muatNaskah(), ke = process.argv[2] ?? 'naskah-suara.json';
writeFileSync(ke, JSON.stringify(xs, null, 1));
console.log(`${xs.length} rekaman ditulis ke ${ke}`);
