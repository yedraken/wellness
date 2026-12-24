"""Reads the meters on each piece: balance, width, groove, key and loop joins. Needs the WAVs from render.py."""
import sys, os, json, glob, numpy as np, soundfile as sf, pyloudnorm as pl
W = '/home/claude/music-wav'; SR = 48000
KEY = dict(keys=0, piano=3, guitar=7, strings=5, sunny=9, wood=0, arcade=0, drive=8, techno=3, rush=5, tide=2, float=0)
def meters(x, bpm=None, key=None):
    m, s = x.mean(1), (x[:, 0] - x[:, 1]) / 2; S = np.abs(np.fft.rfft(m)) ** 2; f = np.fft.rfftfreq(len(m), 1 / SR); tot = S[f > 30].sum()
    b = [10 * np.log10(S[(f >= lo) & (f < hi)].sum() / tot + 1e-9) for lo, hi in ((30, 90), (90, 250), (250, 700), (700, 2000), (2000, 6000), (6000, 16000))]
    r = dict(lufs=round(float(pl.Meter(SR).integrated_loudness(x)), 1), peak=round(20 * np.log10(np.abs(x).max()), 1), bands=[round(v) for v in b], width=round(float(np.sqrt((s ** 2).mean() / (m ** 2).mean())), 2), under6k=round(float(S[(f > 30) & (f < 6000)].sum() / tot), 3))
    h, n = 480, 2048; fr = np.lib.stride_tricks.sliding_window_view(m, n)[::h] * np.hanning(n); M = np.log1p(200 * np.abs(np.fft.rfft(fr, axis=1))); o = np.maximum(0, np.diff(M, axis=0)).sum(1); o = o - o.mean()
    if bpm:
        ac = np.fft.irfft(np.abs(np.fft.rfft(o, 2 * len(o))) ** 2)[:len(o)]; ac /= ac[0]; L = 60 / bpm * SR / h; r['groove'] = round(float(max(ac[int(L * k) - 1:int(L * k) + 3].max() for k in (1, 2, 4))), 2)
    if key is not None:
        c = np.zeros(12); k = (f > 110) & (f < 2000); np.add.at(c, np.round(69 + 12 * np.log2(f[k] / 440)).astype(int) % 12, S[k]); r['in_key'] = round(float(c[[(key + i) % 12 for i in (0, 2, 4, 5, 7, 9, 11)]].sum() / c.sum()), 3)
    e = np.array([np.sqrt((m[i:i + SR] ** 2).mean()) for i in range(0, len(m) - SR, SR // 2)]); r['moves_db'] = round(float(20 * np.log10(np.percentile(e, 95) / (np.percentile(e, 5) + 1e-9))), 1); return r
if __name__ == '__main__':
    for d in sys.argv[1:] or sorted(os.listdir(W)):
        for c in (0, 1):
            j = f'{W}/{d}/{c}.json'
            if not os.path.exists(j): continue
            J = json.load(open(j)); P = SR // 4; mix = 0; worst = 0; quiet = []
            for k in J['stems']:
                x = sf.read(f'{W}/{d}/{c}-{k}.wav', always_2d=True)[0]; x = np.repeat(x, 2, 1) if x.shape[1] == 1 else x; y = x[P:-P]; jn = np.abs(np.diff(np.vstack([y[-200:], y[:200]]), axis=0)).max(); worst = max(worst, jn / (np.abs(np.diff(y, axis=0)).max() + 1e-9)); mix = mix + y
            print(f'{d}/{c}', meters(mix, J['bpm'], KEY[d]), 'join', round(float(worst), 2))
