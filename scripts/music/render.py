"""python3 render.py [names]: makes every stem, sets levels by ear-weighted loudness, and saves them for the app."""
import sys, os, json, shutil, subprocess, time
import numpy as np, soundfile as sf, pyloudnorm as pl
import tracks as T
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../public/music'); WAV = '/home/claude/music-wav'; PAD = .25
TARGET = dict(float=-22, tide=-19.5)
def loud(x): return pl.Meter(T.SR).integrated_loudness(np.vstack([x, x]) if len(x) < 40 * T.SR else x)
def level(x, lufs):
    l = loud(x)
    if l < -65: l = 20 * np.log10(np.sqrt((x ** 2).mean()) + 1e-9)
    return x * 10 ** ((lufs - l) / 20)
# Mastering. TILT opens up the detail range on the darker pieces; TRIM nudges single stems, in dB.
TILT = dict(guitar=6, keys=3.5, piano=4.5, tide=3.5, wood=2, float=1.5, strings=1, sunny=1)
TRIM = {'piano/bass': -4, 'drive/bass': -1.5, 'techno/rumble': -2.5, 'techno/seq': 1.5, 'tide/bass': -2, 'guitar/drums': 1.5, 'guitar/perc': 2, 'wood/shaker': 2, 'keys/hook': 1, 'float/hook': 1.5, 'float/bass': -3, 'rush/bass': -1}
RATE = {'b': 20, 'd': 40, 'c': 36, 'h': 30, 'p': 24, 't': 12}  # kbps. Low, because eight of these play at once and cover for each other
def main(name):
    """Plays every part and keeps it, unmastered."""
    for c in (0, 1):
        t = time.time(); T.rng = __import__('studio').rng = np.random.default_rng(100 + c); L, stems = T.ALL[name](c); os.makedirs(f'{WAV}/raw/{name}', exist_ok=True)
        for k, v in stems.items(): sf.write(f'{WAV}/raw/{name}/{c}-{k}.wav', level(v[0], v[1]).astype(np.float32), T.SR, subtype='FLOAT')
        json.dump(dict(bpm=L.bpm, bars=L.bars, n=L.n, secs=L.n / T.SR, stems={k: v[2] for k, v in stems.items()}), open(f'{WAV}/raw/{name}/{c}.json', 'w')); print(f'{name}/{c}: {L.n / T.SR:.1f}s, {time.time() - t:.0f}s to make', flush=True)
def master(name):
    """Evens the pieces out against each other and saves what the app plays, with a little of the loop wrapped round each end."""
    from studio import eq
    os.makedirs(f'{WAV}/{name}', exist_ok=True); shutil.rmtree(f'{OUT}/{name}', ignore_errors=True); os.makedirs(f'{OUT}/{name}'); man = []
    for c in (0, 1):
        J = json.load(open(f'{WAV}/raw/{name}/{c}.json')); x = {}
        for k in J['stems']:
            y = sf.read(f'{WAV}/raw/{name}/{c}-{k}.wav', always_2d=True)[0] * 10 ** (TRIM.get(f'{name}/{k}', 0) / 20); g = TILT.get(name, 0)
            x[k] = eq(y, ('hs', 1500, .55, g)) if g and J['stems'][k] != 'b' else y
        g = 10 ** ((TARGET.get(name, -16.5) - loud(sum(x.values()))) / 20)
        for k, kind in J['stems'].items():
            y = x[k] * g; y = y.mean(1, keepdims=True) if kind == 'b' else y; p = int(PAD * T.SR); y = np.vstack([y[-p:], y, y[:p]]); w = f'{WAV}/{name}/{c}-{k}.wav'; sf.write(w, y.astype(np.float32), T.SR, subtype='FLOAT')
            subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', w, '-c:a', 'libopus', '-b:a', f'{RATE[kind]}k', '-vbr', 'constrained', '-application', 'audio', '-map_metadata', '-1', '-fflags', '+bitexact', f'{OUT}/{name}/{c}-{k}.webm'], check=True)
        json.dump(J, open(f'{WAV}/{name}/{c}.json', 'w')); man.append(J)
    return dict(bpm=man[0]['bpm'], bars=man[0]['bars'], secs=man[0]['secs'], stems=[{k: v for k, v in m['stems'].items()} for m in man])
if __name__ == '__main__':
    a = sys.argv[1:]; only = '--master' in a; a = [x for x in a if x[0] != '-'] or list(T.ALL)
    for n in a: only or main(n)
    if only: json.dump({n: master(n) for n in T.ALL}, open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../src/core/stems.json'), 'w'), separators=(',', ':'))
