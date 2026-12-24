"""Merekam suara Lipa dari naskah dengan Supertonic 3 (lokal, tanpa akun atau kunci API).

  pip install sherpa-onnx praat-parselmouth soundfile numpy      (ffmpeg juga diperlukan)
  node scripts/naskah-suara.mjs naskah-suara.json
  python scripts/suara/rekam.py --naskah naskah-suara.json --model DIR_SUPERTONIC [--whisper DIR_WHISPER_SMALL] [--hanya awalan]

Model: rilis `tts-models` dan `asr-models` di github.com/k2-fsa/sherpa-onnx.
Tiap kalimat dibuat terpisah, nadanya disamakan ke suara dasar Lipa, lalu dibentuk menurut src/suara/intonasi.ts.
Dengan --whisper, beberapa pengambilan dibuat dan yang paling jelas terdengar dipilih.
"""
import argparse, json, os, re, subprocess
from multiprocessing import Pool
import numpy as np, parselmouth, sherpa_onnx
from parselmouth.praat import call

SUARA, DASAR, RESONANSI, LANGKAH = 2, 232.0, 1.09, 16   # penutur, nada tengah (Hz), geseran formant
A = argparse.Namespace()
st = lambda r: 12 * np.log2(r)

def mesin_tts(d):
    f = lambda n: os.path.join(d, n)
    m = sherpa_onnx.OfflineTtsSupertonicModelConfig(duration_predictor=f('duration_predictor.int8.onnx'), text_encoder=f('text_encoder.int8.onnx'),
        vector_estimator=f('vector_estimator.int8.onnx'), vocoder=f('vocoder.int8.onnx'), tts_json=f('tts.json'), unicode_indexer=f('unicode_indexer.bin'), voice_style=f('voice.bin'))
    return sherpa_onnx.OfflineTts(sherpa_onnx.OfflineTtsConfig(model=sherpa_onnx.OfflineTtsModelConfig(supertonic=m, num_threads=1, provider='cpu')))
def mesin_asr(d):
    f = lambda n: os.path.join(d, n)
    return sherpa_onnx.OfflineRecognizer.from_whisper(encoder=f('small-encoder.int8.onnx'), decoder=f('small-decoder.int8.onnx'), tokens=f('small-tokens.txt'), language='id', num_threads=1)

def pangkas(x, sr):
    n = int(sr * .01); e = np.sqrt(np.convolve(x * x, np.ones(n) / n, 'same')); i = np.where(e > e.max() * .02)[0]
    return x[max(0, i[0] - int(.02 * sr)): i[-1] + int(.06 * sr)]

def kalimat(tts, p):
    g = sherpa_onnx.GenerationConfig(); g.sid = SUARA; g.num_steps = LANGKAH; g.extra['lang'] = 'id'
    g.speed = p['laju'] / RESONANSI
    a = tts.generate(p['teks'].replace('…', '...'), g)
    x = pangkas(np.array(a.samples, dtype=np.float64), a.sample_rate)
    # Laju cuplik dinaikkan: resonansi ikut naik, sehingga suara terdengar lebih muda, bukan sekadar lebih tinggi.
    sr = a.sample_rate * RESONANSI
    snd = parselmouth.Sound(x, sr); T = snd.duration
    man = call(snd, 'To Manipulation', .01, 110, 650)
    tier = call(man, 'Extract pitch tier')
    n = call(tier, 'Get number of points')
    t = np.array([call(tier, 'Get time from index', i + 1) for i in range(n)]); f = np.array([call(tier, 'Get value at index', i + 1) for i in range(n)])
    if n > 3:
        tengah = np.median(f); s = st(f / tengah)
        s = np.clip(s, -9, 9) * p['rentang']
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
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'f32le', '-ar', '24000', '-ac', '1', '-i', '-', '-map_metadata', '-1', '-b:a', '48k', ke], input=y.astype(np.float32).tobytes(), check=True)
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
