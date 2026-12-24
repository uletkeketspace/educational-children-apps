"""Merekam suara Lipa dari naskah dengan Piper `id_ID-news_tts-medium` (penutur Indonesia; lokal, tanpa akun atau kunci API).

  pip install piper-tts praat-parselmouth sherpa-onnx numpy      (ffmpeg juga diperlukan)
  node scripts/naskah-suara.mjs naskah-suara.json
  python scripts/suara/rekam.py --naskah naskah-suara.json --model DIR_PIPER [--whisper DIR_WHISPER_SMALL] [--hanya awalan]

Model: rilis `tts-models` dan `asr-models` di github.com/k2-fsa/sherpa-onnx.
Tiap kalimat dibuat terpisah, nadanya disamakan ke suara dasar Lipa, lalu dibentuk menurut src/suara/intonasi.ts.
Dengan --whisper, beberapa pengambilan dibuat dan yang paling jelas terdengar dipilih.
"""
import argparse, json, os, re, subprocess
from multiprocessing import Pool
import numpy as np, parselmouth, sherpa_onnx
from parselmouth.praat import call

DASAR, RESONANSI, LAJU, KOMA = 244.0, 1.05, .92, .22   # nada tengah (Hz), geseran formant, laju dasar, jeda koma (detik)
A = argparse.Namespace()
st = lambda r: 12 * np.log2(r)

def mesin_tts(d):
    from piper import PiperVoice
    return PiperVoice.load(os.path.join(d, 'id_ID-news_tts-medium.onnx'))

# "e" taling (é). Semua "e" lain dibaca pepet (ə). Kamus bawaan sering keliru: kue, empat, kertas.
TALING = {'aneh': 'anéh', 'beda': 'béda', 'boleh': 'boléh', 'geser': 'gésér', 'kelereng': 'keléréng', 'kue': 'kué', 'lewat': 'léwat', 'pecah': 'pécah', 'mecah': 'mécah', 'nempel': 'némpél',
    'mereka': 'meréka', 'merah': 'mérah', 'pendek': 'péndék', 'senti': 'sénti', 'sesi': 'sési', 'tebak': 'tébak', 'tempel': 'témpél', 'selesai': 'selésai'}
EJAAN = {'masyaallah': 'masya allah', 'pop-up': 'popap', 'wusss': 'wuuus'}
def huruf_e(kata):
    if kata == 'eh': return 'é'
    for k, v in TALING.items(): kata = kata.replace(k, v)
    return re.findall('[eé]', kata)
def fonem(v, teks):
    """Fonem dari espeak, dengan "e" dibetulkan per kata. Tekanan pindah dari ə ke suku kata berikutnya."""
    hasil = []
    for kata in teks.split():
        inti = re.sub(r"[^\w'-]", '', kata.lower()); ujung = re.search(r'[.,;!?…]*$', kata)[0].replace('…', '...')
        f = ''.join(sum(v.phonemize(EJAAN.get(inti, inti)), []))
        es, letak = huruf_e(inti), [m.start() for m in re.finditer('[əɛe]', f)]
        if es and len(es) == len(letak):
            f = list(f)
            for h, i in zip(es, letak): f[i] = 'ɛ' if h == 'é' else 'ə'
            f = ''.join(f); m = re.search('ˈə([^aiuoɛəˈ]*)([aiuoɛ])', f)
            if m: f = f[:m.start()] + 'ə' + m[1] + 'ˈ' + m[2] + f[m.end():]
        elif es: print('PERIKSA e:', inti, f, flush=True)
        hasil.append(f + ujung)
    return list(' '.join(hasil))

def mesin_asr(d):
    f = lambda n: os.path.join(d, n)
    return sherpa_onnx.OfflineRecognizer.from_whisper(encoder=f('small-encoder.int8.onnx'), decoder=f('small-decoder.int8.onnx'), tokens=f('small-tokens.txt'), language='id', num_threads=1)

def pangkas(x, sr):
    n = int(sr * .01); e = np.sqrt(np.convolve(x * x, np.ones(n) / n, 'same')); i = np.where(e > e.max() * .02)[0]
    return x[max(0, i[0] - int(.02 * sr)): i[-1] + int(.06 * sr)]

def regang_koma(x, sr, n):
    """Memanjangkan hening terpanjang di dalam kalimat menjadi jeda koma yang jelas."""
    if not n: return x
    k = int(.01 * sr); e = np.array([np.sqrt(np.mean(x[i:i+k] ** 2)) for i in range(0, len(x) - k, k)]) < .02 * np.abs(x).max()
    ruas, i = [], 0
    while i < len(e):
        j = i
        while j < len(e) and e[j]: j += 1
        if j - i >= 4: ruas.append((j - i, (i + j) // 2 * k))
        i = j + 1
    for pjg, di in sorted(sorted(ruas)[-n:], key=lambda r: -r[1]):
        x = np.concatenate([x[:di], np.zeros(max(0, int((KOMA - pjg * .01) * sr))), x[di:]])
    return x

def kalimat(tts, p):
    from piper import SynthesisConfig
    x = tts.phoneme_ids_to_audio(tts.phonemes_to_ids(fonem(tts, p['teks'])), SynthesisConfig(length_scale=RESONANSI / (p['laju'] * LAJU)))
    x = regang_koma(pangkas(np.array(x, dtype=np.float64), 22050), 22050, p['teks'].rstrip(',').count(','))
    # Laju cuplik dinaikkan sedikit: resonansi ikut naik, sehingga suara terdengar lebih muda, bukan sekadar lebih tinggi.
    sr = 22050 * RESONANSI
    snd = parselmouth.Sound(x, sr); T = snd.duration
    man = call(snd, 'To Manipulation', .01, 110, 650)
    tier = call(man, 'Extract pitch tier')
    n = call(tier, 'Get number of points')
    t = np.array([call(tier, 'Get time from index', i + 1) for i in range(n)]); f = np.array([call(tier, 'Get value at index', i + 1) for i in range(n)])
    if n > 3:
        tengah = np.median(f); s = st(f / tengah)
        s = np.clip(s, -8, 8) * p['rentang']
        # Bagian rendah diangkat: ujung kalimat yang jatuh dalam terdengar seperti penyiar, bukan teman bermain.
        s = np.where(s < 0, s * (.6 if p['rentang'] > 1.15 else .75), s)
        u = t / T
        if p['akhir'] == 'seru': s += 3.6 * np.clip((u - .15) / .7, 0, 1) - 1.4            # menanjak ke kata terakhir
        elif p['akhir'] == 'tanya': s += 4.0 * np.clip((t - (T - .45)) / .4, 0, 1) - .3     # naik di ujung
        elif p['akhir'] == 'gantung': s += 2.0 * np.clip((u - .5) / .5, 0, 1)               # menggantung, belum selesai
        s = 10 * np.tanh(s / 10)
        baru = np.clip(DASAR * 2 ** ((p['nada'] + s) / 12), 140, 560)
        call(tier, 'Remove points between', 0, T)
        for a1, b1 in zip(t, baru): call(tier, 'Add point', float(a1), float(b1))
        call([man, tier], 'Replace pitch tier')
        snd = call(man, 'Get resynthesis (overlap-add)')
    snd = call(snd, 'Resample', 24000, 50); y = snd.values[0]
    aktif = y[np.abs(y) > .02 * np.abs(y).max()]
    y = y * (.1 * 10 ** (p['keras'] / 20) / np.sqrt(np.mean(aktif ** 2)))
    k = int(.008 * 24000); y[:k] *= np.linspace(0, 1, k); y[-k:] *= np.linspace(1, 0, k)
    return y

ANGKA = 'nol satu dua tiga empat lima enam tujuh delapan sembilan sepuluh sebelas'.split()
def bilang(n): return ANGKA[n] if n < 12 else ANGKA[n-10] + ' belas' if n < 20 else ANGKA[n//10] + ' puluh ' + (ANGKA[n%10] if n % 10 else '') if n < 100 else str(n)
def rata(s): return re.sub(r'[^a-z]', '', re.sub(r'\d+', lambda m: ' ' + bilang(int(m[0])) + ' ', s.lower()))
def beda(a, b):
    a, b = rata(a), rata(b); d = list(range(len(b) + 1))
    for i, c in enumerate(a, 1):
        p, d[0] = d[0], i
        for j, e in enumerate(b, 1): p, d[j] = d[j], min(d[j] + 1, d[j - 1] + 1, p + (c != e))
    return d[-1] / max(1, len(a))
def dengar(asr, y):
    s = asr.create_stream(); s.accept_waveform(16000, np.concatenate([call(parselmouth.Sound(y, 24000), 'Resample', 16000, 50).values[0], np.zeros(8000)]).astype(np.float32)); asr.decode_stream(s)
    return s.result.text.strip()

def siap(a):
    global A, TTS, ASR
    A = a; TTS = mesin_tts(a.model); ASR = mesin_asr(a.whisper) if a.whisper else None
def rekam(d):
    terbaik = None
    for _ in range(A.ambil if ASR else 1):
        y = np.concatenate([np.concatenate([kalimat(TTS, p), np.zeros(int(p['jeda'] * 24000))]) for p in d['potongan']])
        h = dengar(ASR, y) if ASR else ''; n = beda(d['lisan'], h) if ASR else 0
        if terbaik is None or n < terbaik[0]: terbaik = (n, h, y)
        if n <= .06: break
    n, h, y = terbaik
    y = np.tanh(y * 1.5) / 1.5; y *= min(1, .89 / np.abs(y).max())
    ke = os.path.join(A.ke, d['berkas']); os.makedirs(os.path.dirname(ke), exist_ok=True)
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'f32le', '-ar', '24000', '-ac', '1', '-i', '-', '-map_metadata', '-1', '-b:a', '40k', ke], input=y.astype(np.float32).tobytes(), check=True)
    return dict(id=d['id'], berkas=d['berkas'], lisan=d['lisan'], terdengar=h, beda=round(n, 3), detik=round(len(y) / 24000, 2))

if __name__ == '__main__':
    p = argparse.ArgumentParser(); p.add_argument('--naskah', required=True); p.add_argument('--model', required=True); p.add_argument('--whisper')
    p.add_argument('--hanya', default=''); p.add_argument('--ke', default='public'); p.add_argument('--ambil', type=int, default=4); p.add_argument('--proses', type=int, default=4); p.add_argument('--laporan')
    a = p.parse_args(); xs = [d for d in json.load(open(a.naskah)) if d['id'].startswith(a.hanya) or d['berkas'].startswith(a.hanya)]
    with Pool(a.proses, siap, (a,)) as pool: hasil = list(pool.imap_unordered(rekam, xs))
    hasil.sort(key=lambda h: -h['beda'])
    if a.laporan: json.dump(hasil, open(a.laporan, 'w'), ensure_ascii=False, indent=1)
    print(f'{len(hasil)} rekaman, {sum(h["detik"] for h in hasil):.0f} detik. Perlu didengar ulang:')
    for h in hasil:
        if h['beda'] > .12: print(f"  {h['beda']:.2f} {h['berkas']}: {h['lisan']}  ->  {h['terdengar']}")
