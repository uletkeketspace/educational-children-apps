import { useEffect, useRef } from 'preact/hooks';
import { NAMA_DUNIA, NAMA_LEVEL, SIMPUL, idLevel } from '../../content/urutan-bab';
import { ISI_BAB } from '../../content/bab';
import { BAB_UJI, UJI } from '../config/app';
import { BangunanSVG } from '../dua/gambar';
import { bangunanBerdiri, levelBerikut, perluPemanasan, statusBab, statusLevel, type Profil } from '../mesin/kemajuan';
import { bicara, lipa } from './toko';
import { Gelembung, Tombol } from './umum';
import { Ikon } from './ikon';

const BAB = UJI ? BAB_UJI : null;
const TEKS_STATUS = { selesai: 'selesai', terbuka: 'terbuka', terkunci: 'masih terlipat', 'belum-ada': 'masih terlipat' } as const;

/** Halaman buku yang digulir. Bab tanpa isi tampil sebagai kertas terlipat, bukan tombol. */
export function Peta({ profil, main, gantiPemain, sapa }: { profil: Profil; main: (l: string | null) => void; gantiPemain: () => void; sapa: boolean }) {
  const kini = useRef<HTMLLIElement>(null);
  const berikut = profil.aktif ?? levelBerikut(profil, BAB);
  const babKini = berikut?.split('.')[0] ?? SIMPUL.find((s) => s.id in ISI_BAB && statusBab(profil, s.id, BAB) !== 'terkunci')?.id;
  useEffect(() => { kini.current?.scrollIntoView({ block: 'center' }); if (sapa) bicara('pulang'); else lipa.atur(null); }, []);
  const hangat = perluPemanasan(profil);
  const [, no] = berikut?.split('.') ?? [];
  const simpul = SIMPUL.find((s) => s.id === berikut?.split('.')[0]);
  return (
    <main class="peta">
      <header class="peta-atas"><h1><span class="sr">Peta </span>{profil.nama}</h1><Tombol padaKlik={gantiPemain}>Ganti pemain</Tombol></header>
      <ol class="jalur">
        {SIMPUL.map((s, i) => {
          const st = statusBab(profil, s.id, BAB), buka = st === 'terbuka' || st === 'selesai';
          return (
            <>
              {(i === 0 || SIMPUL[i - 1]!.dunia !== s.dunia) && <li key={`d${s.dunia}`} class={`dunia d${s.dunia}`}><h2>{NAMA_DUNIA[s.dunia]}</h2></li>}
              <li key={s.id} ref={s.id === babKini ? kini : undefined} class={`simpul d${s.dunia} ${buka ? 'buka' : 'lipat'} k${i % 4}`}>
                {buka ? (
                  <section class="halaman-bab" aria-label={s.judul}>
                    <h3><span class="tanda">{s.tanda}</span> {s.judul}<small>{bangunanBerdiri(profil, s.id)} dari {s.level.length} berdiri</small></h3>
                    <div class="level-daftar">{s.level.map((j, n) => {
                      const id = idLevel(s.id, n + 1), sl = statusLevel(profil, id, BAB), tegak = n < 0 || id in profil.selesai || st === 'selesai';
                      return (
                        <button type="button" key={id} class={`level ${sl} ${id === berikut ? 'berikut' : ''}`} disabled={sl === 'terkunci'} data-level={id} onClick={() => main(id)}
                          aria-label={`Level ${n + 1}, ${NAMA_LEVEL[j]}, ${TEKS_STATUS[sl]}`}>
                          <BangunanSVG i={n} tegak={tegak} /><span>{NAMA_LEVEL[j]}</span>
                          {tegak && <i class="cap"><Ikon nama="centang" /></i>}
                        </button>);
                    })}</div>
                    {statusLevel(profil, idLevel(s.id, s.level.length), BAB) === 'terbuka' && !(idLevel(s.id, s.level.length - 1) in profil.selesai) && <p class="keterangan">Sudah mahir? Boleh langsung coba Gerbang.</p>}
                  </section>
                ) : <div class="lipatan" aria-label={`${s.judul}, ${TEKS_STATUS[st]}`} role="img"><span class="tanda">{s.tanda}</span></div>}
              </li>
            </>);
        })}
      </ol>
      <footer class="peta-bawah">
        <Gelembung />
        {berikut && simpul ? <Tombol utama padaKlik={() => main(berikut)}>{profil.aktif ? 'Lanjutkan' : 'Mulai'} {NAMA_LEVEL[simpul.level[Number(no) - 1]!]}</Tombol>
          : hangat ? <Tombol utama padaKlik={() => main(null)}>Mulai pemanasan</Tombol>
          : babKini ? <p class="keterangan">Semua halaman yang ada sudah terbuka. Boleh dikunjungi lagi.</p>
          : <p class="keterangan">Bab pertama belum ada di versi ini.</p>}
      </footer>
    </main>
  );
}
