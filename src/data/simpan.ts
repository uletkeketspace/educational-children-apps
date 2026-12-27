import { mutakhirkan, type Profil } from '../mesin/kemajuan';

export interface Pengaturan { suara: number; efek: number; /** Hanya mode uji. */ geserHari?: number }
export const PENGATURAN_AWAL: Pengaturan = { suara: 1, efek: 0.6 };

const NAMA_DB = 'negeri-lipat';
let db: Promise<IDBDatabase | null> | undefined;
const cadangan = new Map<string, unknown>();

/** null = penyimpanan tidak tersedia (mis. mode penyamaran); permainan tetap jalan dari memori. */
function buka(): Promise<IDBDatabase | null> {
  return (db ??= new Promise((ok) => {
    try {
      const r = indexedDB.open(NAMA_DB, 1);
      r.onupgradeneeded = () => {
        r.result.createObjectStore('profil', { keyPath: 'id' });
        r.result.createObjectStore('lain');
      };
      r.onsuccess = () => ok(r.result);
      r.onerror = () => ok(null);
      r.onblocked = () => ok(null);
    } catch { ok(null); }
  }));
}
export const penyimpananTersedia = async () => (await buka()) !== null;

async function jalankan<T>(toko: 'profil' | 'lain', mode: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>): Promise<T | undefined> {
  const d = await buka();
  if (!d) return undefined;
  return new Promise((ok, gagal) => {
    const tx = d.transaction(toko, mode);
    const r = f(tx.objectStore(toko));
    tx.oncomplete = () => ok(r.result);
    tx.onerror = tx.onabort = () => gagal(tx.error);
  });
}

export async function bacaSemuaProfil(): Promise<Profil[]> {
  const xs = (await jalankan('profil', 'readonly', (s) => s.getAll())) as Profil[] | undefined
    ?? [...cadangan.entries()].filter(([k]) => k.startsWith('p:')).map(([, v]) => v as Profil);
  return xs.map(mutakhirkan).sort((a, b) => a.dibuat.localeCompare(b.dibuat));
}
export async function simpanProfil(p: Profil): Promise<void> {
  cadangan.set(`p:${p.id}`, p);
  await jalankan('profil', 'readwrite', (s) => s.put(p));
}
export async function bacaPengaturan(): Promise<Pengaturan> {
  const x = (await jalankan('lain', 'readonly', (s) => s.get('pengaturan'))) as Partial<Pengaturan> | undefined;
  return { ...PENGATURAN_AWAL, ...x };
}
export const simpanPengaturan = (p: Pengaturan) => jalankan('lain', 'readwrite', (s) => s.put(p, 'pengaturan'));
