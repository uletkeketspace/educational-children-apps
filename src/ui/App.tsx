import { useCallback, useEffect, useRef, useState } from 'preact/hooks';
import { BAB_UJI, UJI } from '../config/app';
import { bacaPengaturan, bacaSemuaProfil, PENGATURAN_AWAL, penyimpananTersedia, simpanPengaturan, simpanProfil, type Pengaturan } from '../data/simpan';
import { levelBerikut, perluPemanasan, profilBaru, siapkanPemanasan, type Profil, type Tokoh } from '../mesin/kemajuan';
import { aturGeserHari, tanggalLokal } from '../mesin/tanggal';
import { aturVolumeEfek, bukaAudio } from '../suara/efek';
import { aturVolumeSuara, bukaSuara } from '../suara/suara';
import { BuatProfil, Judul, PilihProfil, Sapaan } from './Awal';
import { Ikon } from './ikon';
import { LayarPanggung } from './Layar';
import { Level } from './Level';
import { Pemanasan } from './Pemanasan';
import { Peta } from './Peta';
import { berhentiBicara } from './toko';

type Halaman = { di: 'judul' | 'profil' | 'baru' | 'sapa' } | { di: 'peta'; sapa: boolean } | { di: 'level'; level: string; ke: number } | { di: 'pemanasan'; lalu: string | null };
const babUji = UJI ? BAB_UJI : null;
let idBaru = 0;

export function App() {
  const [h, aturH] = useState<Halaman>({ di: 'judul' });
  const [semua, aturSemua] = useState<Profil[] | null>(null);
  const [id, aturId] = useState<string | null>(null);
  const [atur, aturAtur] = useState<Pengaturan>(PENGATURAN_AWAL);
  const [tersimpan, aturTersimpan] = useState(true);
  const dialog = useRef<HTMLDialogElement>(null);
  const profil = semua?.find((p) => p.id === id) ?? null;

  useEffect(() => {
    void bacaSemuaProfil().then(aturSemua);
    void bacaPengaturan().then((x) => { if (UJI) aturGeserHari(x.geserHari ?? 0); aturAtur(x); });
    void penyimpananTersedia().then(aturTersimpan);
  }, []);
  useEffect(() => { aturVolumeSuara(atur.suara); aturVolumeEfek(atur.efek); }, [atur]);

  const pergi = useCallback((x: Halaman) => {
    berhentiBicara();
    // Tombol kembali di ponsel membawa anak ke peta, bukan keluar dari permainan.
    if (x.di === 'level' || x.di === 'pemanasan') { try { history.pushState({ level: 1 }, ''); } catch { /* bingkai terbatas */ } }
    aturH(x);
  }, []);
  useEffect(() => {
    const f = () => { berhentiBicara(); aturH((x) => (x.di === 'level' || x.di === 'pemanasan' ? { di: 'peta', sapa: false } : x)); };
    addEventListener('popstate', f);
    return () => removeEventListener('popstate', f);
  }, []);

  /** Semua perubahan profil lewat sini dan langsung ditulis ke perangkat. */
  const ubah = useCallback((f: (p: Profil) => Profil) => {
    aturSemua((xs) => xs!.map((p) => {
      if (p.id !== id) return p;
      const q = f(p);
      void simpanProfil(q).catch(() => aturTersimpan(false));
      return q;
    }));
  }, [id]);

  const keLevel = (level: string) => { ubah((p) => ({ ...p, aktif: level })); pergi({ di: 'level', level, ke: ++idBaru }); };
  /** Pemanasan mendahului level pertama hari itu; sesudahnya langsung ke level. */
  const main = (level: string | null) => {
    if (profil && perluPemanasan(profil)) { ubah((p) => ({ ...siapkanPemanasan(p), aktif: level ?? p.aktif })); pergi({ di: 'pemanasan', lalu: level }); } else if (level) keLevel(level);
  };
  const lanjutProfil = (p: Profil) => {
    aturId(p.id);
    // Di tengah level pada hari yang sama: langsung lanjut. Hari baru dimulai dari peta dan sapaan.
    if (p.aktif && !perluPemanasan(p)) pergi({ di: 'level', level: p.aktif, ke: ++idBaru }); else pergi({ di: 'peta', sapa: true });
  };
  const jadi = (nama: string, tokoh: Tokoh) => {
    const p = profilBaru(crypto.randomUUID?.() ?? `p${Date.now()}`, nama, tokoh, new Date().toISOString());
    void simpanProfil(p).catch(() => aturTersimpan(false));
    aturSemua((xs) => [...(xs ?? []), p]);
    aturId(p.id);
    pergi({ di: 'sapa' });
  };
  const keLevelPertama = () => {
    const l = profil && levelBerikut(profil, babUji);
    if (l) main(l); else pergi({ di: 'peta', sapa: false });
  };

  const diPeta = h.di === 'peta' && !!profil;
  const ubahAtur = (x: Partial<Pengaturan>) => { const b = { ...atur, ...x }; aturAtur(b); void simpanPengaturan(b).catch(() => {}); };
  return (
    <div class={`aplikasi ${diPeta ? 'di-peta' : ''} di-${h.di}`} data-tanggal={tanggalLokal()}>
      <nav class="atas" aria-label="Menu">
        {h.di === 'level' || h.di === 'pemanasan' ? <button type="button" class="tombol kecil" onClick={() => pergi({ di: 'peta', sapa: false })}><Ikon nama="kembali" /> Peta</button> : <span />}
        <button type="button" class="tombol kecil" aria-label="Pengaturan suara" onClick={() => dialog.current?.showModal()}><Ikon nama="atur" /></button>
      </nav>
      {!tersimpan && <p class="peringatan" role="status">Kemajuan tidak bisa disimpan di browser ini. Permainan tetap jalan.</p>}
      <LayarPanggung tokoh={h.di === 'level' || h.di === 'sapa' || h.di === 'pemanasan' ? profil?.tokoh ?? null : null} tampil={!diPeta} />
      {h.di === 'judul' && <Judul mulai={() => { bukaAudio(); bukaSuara(); pergi({ di: semua?.length ? 'profil' : 'baru' }); }} />}
      {h.di === 'profil' && <PilihProfil profil={semua ?? []} pilih={lanjutProfil} baru={() => pergi({ di: 'baru' })} />}
      {h.di === 'baru' && <BuatProfil jadi={jadi} />}
      {h.di === 'sapa' && profil && <Sapaan nama={profil.nama} lanjut={keLevelPertama} />}
      {h.di === 'peta' && profil && <Peta profil={profil} main={main} gantiPemain={() => pergi({ di: 'profil' })} sapa={h.sapa} />}
      {h.di === 'pemanasan' && profil?.pemanasan && <Pemanasan profil={profil} simpan={ubah} keLevel={!!h.lalu} lanjut={() => (h.lalu ? keLevel(h.lalu) : pergi({ di: 'peta', sapa: false }))} />}
      {h.di === 'level' && profil && <Level key={h.ke} level={h.level} profil={profil} simpan={ubah} keluar={() => pergi({ di: 'peta', sapa: false })} main={main} />}
      <dialog ref={dialog} aria-labelledby="judul-atur" onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }}>
        <form method="dialog">
          <h2 id="judul-atur">Suara</h2>
          <label>Suara Lipa<input type="range" min="0" max="1" step="0.1" value={atur.suara} onInput={(e) => ubahAtur({ suara: Number(e.currentTarget.value) })} /></label>
          <label>Bunyi kertas<input type="range" min="0" max="1" step="0.1" value={atur.efek} onInput={(e) => ubahAtur({ efek: Number(e.currentTarget.value) })} /></label>
          {UJI && <p class="uji">Mode uji: hari ini {tanggalLokal()}
            <button type="button" class="tombol" onClick={() => { const n = (atur.geserHari ?? 0) + 1; aturGeserHari(n); ubahAtur({ geserHari: n }); pergi({ di: 'profil' }); dialog.current?.close(); }}>Maju satu hari</button></p>}
          <button class="tombol utama">Tutup</button>
        </form>
      </dialog>
    </div>
  );
}
