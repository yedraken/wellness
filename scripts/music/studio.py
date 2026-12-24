"""A small recording studio: sampler, synths, mixing desk. Everything is made as a loop, so every tail, echo
and filter wraps round the end and back to the start, and the join can't be heard."""
import os, re, glob, functools
import numpy as np, soundfile as sf, soxr
from numba import njit

SR = 48000
LIB = os.environ.get('SAMPLES', '/home/claude/samples')
rng = np.random.default_rng(7)
NOTE = {'c': 0, 'c#': 1, 'db': 1, 'd': 2, 'd#': 3, 'eb': 3, 'e': 4, 'f': 5, 'f#': 6, 'gb': 6, 'g': 7, 'g#': 8, 'ab': 8, 'a': 9, 'a#': 10, 'bb': 10, 'b': 11}
hz = lambda m: 440.0 * 2 ** ((np.asarray(m, float) - 69) / 12)

# ───────────── Recordings
def load(path):
    x, sr = sf.read(path, dtype='float32', always_2d=True)
    if x.shape[1] == 1: x = np.repeat(x, 2, 1)
    x = x[:, :2]
    if sr != SR: x = soxr.resample(x, sr, SR)
    a = np.abs(x).max(1); pk = a.max() + 1e-9
    on = np.argmax(a > pk * 0.02)                      # start just before the sound does, so everything is in time
    return x[max(0, on - 48):]

def pitch(x, near):
    """Where a recording really sits, to within a cent or two, so instruments are in tune with each other."""
    s = x[int(.08 * SR):int(.08 * SR) + 32768].mean(1)
    if len(s) < 8192: return None
    S = np.abs(np.fft.rfft(s * np.hanning(len(s)), 1 << 18)); f = np.fft.rfftfreq(1 << 18, 1 / SR)
    best = None
    for o in (-12, 0, 12):
        c = hz(near + o) * 2 ** (np.arange(-70, 71) / 1200); e = np.zeros(len(c))
        for h, w in ((1, 1), (2, .7), (3, .5)): e += w * np.interp(c * h, f, S)
        e -= .6 * np.interp(c * .5, f, S) + .5 * np.interp(c * 1.5, f, S)
        k = int(np.argmax(e)); 
        if best is None or e[k] > best[0]: best = (e[k], o, k - 70)
    return best[1], best[2]

class Inst:
    """Notes from recordings. `rx` pulls the note name (and layer, if there is one) out of each file name."""
    def __init__(s, pattern, rx, gain=1.0, octave=None, tune=True, layers=None):
        s.z, s.gain, s.cache, s.rr = [], gain, {}, 0
        for p in sorted(glob.glob(f'{LIB}/{pattern}')):
            m = re.search(rx, os.path.basename(p), re.I)
            if not m: continue
            g = m.groupdict(); n = NOTE[g['n'].lower()] + 12 * (int(g['o']) + 1); lay = g.get('v') or '1'
            s.z.append(dict(m=n, v=(layers or {}).get(lay, int(lay) if lay.isdigit() else 1), p=p, c=0))
        assert s.z, pattern
        if tune:
            got = [pitch(load(z['p']), z['m']) for z in s.z[::max(1, len(s.z) // 9)]]; got = [g for g in got if g]
            o = octave if octave is not None else int(np.median([g[0] for g in got]))
            for z in s.z: z['m'] += o; z['todo'] = True
        s.levels = sorted({z['v'] for z in s.z})
    def raw(s, z):
        if 'x' not in z:
            x = load(z['p'])
            if z.pop('todo', None):
                g = pitch(x, z['m']); z['c'] = g[1] if g and g[0] == 0 else 0
            z['x'] = x
        return z['x']
    def note(s, m, vel=.7, dur=None, rel=.12):
        want = s.levels[min(len(s.levels) - 1, int(vel * len(s.levels)))]
        zs = [z for z in s.z if z['v'] == want] or s.z
        d = min(abs(z['m'] - m) for z in zs); zs = [z for z in zs if abs(z['m'] - m) == d]
        s.rr += 1; z = zs[s.rr % len(zs)]; key = (z['p'], m)
        if key not in s.cache:
            x = s.raw(z); r = 2 ** ((m - z['m'] - z['c'] / 100) / 12)
            if len(x) > 9 * SR: x = x[:9 * SR].copy(); x[-SR:] *= np.linspace(1, 0, SR)[:, None]
            s.cache[key] = x if abs(r - 1) < 2e-4 else soxr.resample(x, SR * r, SR, quality='HQ')
        x = s.cache[key] * (s.gain * (.35 + .65 * vel) if len(s.levels) > 1 else s.gain * vel)
        if dur is not None:
            n = int(dur * SR); r = int(rel * SR)
            if n + r < len(x): x = x[:n + r].copy(); x[n:] *= (np.cos(np.linspace(0, np.pi, r)) * .5 + .5)[:, None]
        return x

class Kit:
    def __init__(s, **sounds): s.s = {k: [load(p) for p in sorted(glob.glob(f'{LIB}/{v}'))] for k, v in sounds.items()}; s.i = 0; assert all(s.s.values()), [k for k, v in s.s.items() if not v]
    def hit(s, k, vel=.8, cut=None):
        l = s.s[k]; n = len(l); s.i += 1
        x = l[min(n - 1, max(0, int(vel * n + rng.uniform(-.8, .8))))] if n > 4 else l[s.i % n]
        x = x * (.25 + .75 * vel)
        if cut and int(cut * SR) < len(x): c = int(cut * SR); x = x[:c].copy(); r = min(c, int(.03 * SR)); x[-r:] *= np.linspace(1, 0, r)[:, None]
        return x

# ───────────── A loop to put things on
class Loop:
    def __init__(s, bpm, bars, swing=.5, beats=4): s.bpm, s.bars, s.swing, s.beat = bpm, bars, swing, 60 / bpm; s.n = int(round(bars * beats * 60 / bpm * SR)); s.beats = beats
    def new(s): return np.zeros((s.n, 2), np.float64)
    def at(s, beat, sub=.25):
        """Beat position to samples. Off-beat subdivisions are pushed late by the swing."""
        k = beat / sub; w = int(np.floor(k + 1e-6)); f = k - w
        t = beat * s.beat
        if s.swing != .5 and w % 2 == 1 and abs(f) < .02: t += (s.swing - .5) * 2 * sub * s.beat
        return int(round(t * SR))
    def add(s, b, x, beat, gain=1., pan=0., loose=.004, sub=.25):
        i = s.at(beat, sub) + int(rng.normal(0, loose) * SR) if loose else s.at(beat, sub)
        l, r = np.cos((pan + 1) * np.pi / 4) * 1.414, np.sin((pan + 1) * np.pi / 4) * 1.414
        x = x[:s.n * 2] * np.array([l, r]) * gain; i %= s.n
        while len(x): k = min(len(x), s.n - i); b[i:i + k] += x[:k]; x = x[k:]; i = 0
        return b

# ───────────── The desk. All of it treats the audio as a circle.
def _f(x): return np.fft.rfft(x, axis=0)
def _t(X, n): return np.fft.irfft(X, n, axis=0)
def biquad(kind, f, q=.707, g=0.):
    A = 10 ** (g / 40); w = 2 * np.pi * f / SR; c, a = np.cos(w), np.sin(w) / (2 * q); s = 2 * np.sqrt(A) * a
    return {'lp': ([(1 - c) / 2, 1 - c, (1 - c) / 2], [1 + a, -2 * c, 1 - a]), 'hp': ([(1 + c) / 2, -1 - c, (1 + c) / 2], [1 + a, -2 * c, 1 - a]), 'bp': ([a, 0, -a], [1 + a, -2 * c, 1 - a]),
            'pk': ([1 + a * A, -2 * c, 1 - a * A], [1 + a / A, -2 * c, 1 - a / A]),
            'ls': ([A * (A + 1 - (A - 1) * c + s), 2 * A * (A - 1 - (A + 1) * c), A * (A + 1 - (A - 1) * c - s)], [A + 1 + (A - 1) * c + s, -2 * (A - 1 + (A + 1) * c), A + 1 + (A - 1) * c - s]),
            'hs': ([A * (A + 1 + (A - 1) * c + s), -2 * A * (A - 1 + (A + 1) * c), A * (A + 1 + (A - 1) * c - s)], [A + 1 - (A - 1) * c + s, 2 * (A - 1 - (A + 1) * c), A + 1 - (A - 1) * c - s])}[kind]
def eq(x, *bands):
    n = len(x); z = np.exp(-2j * np.pi * np.arange(n // 2 + 1) / n); H = np.ones(len(z), complex)
    for b in bands:
        B, A = biquad(*b); H *= (B[0] + B[1] * z + B[2] * z * z) / (A[0] + A[1] * z + A[2] * z * z)
    return _t(_f(x) * H[:, None], n)

@functools.lru_cache(None)
def room(secs, dark, size, seed):
    """An echo pattern like a real room's: a few early reflections, then a smooth tail whose top end dies first."""
    r = np.random.default_rng(seed); n = int(secs * 1.6 * SR); t = np.arange(n) / SR; out = np.zeros((n, 2))
    for ch in (0, 1):
        N = np.fft.rfft(r.normal(size=n)); f = np.fft.rfftfreq(n, 1 / SR)
        for lo, hi, k in ((0, 250, 1.15), (250, 900, 1.), (900, 3000, .8), (3000, 7000, .5), (7000, 24000, .28)):
            band = np.fft.irfft(N * (1 / (1 + (lo / np.maximum(f, 1)) ** 6)) * (1 / (1 + (f / hi) ** 6)), n)
            out[:, ch] += band * np.exp(-6.9 * t / (secs * k * (dark if lo >= 900 else 1)))
        out[:, ch] *= 1 - np.exp(-t / (.012 * size))
        for _ in range(9): out[int((.006 + r.random() ** 1.3 * .055) * size * SR), ch] += r.choice([-1, 1]) * r.uniform(.8, 2.2)
    return out / np.sqrt((out ** 2).sum(0).mean())
def verb(x, secs=1.8, wet=.2, dark=1., size=1., pre=.012, seed=1, lowcut=220, dry=1.):
    n = len(x); h = room(secs, dark, size, seed); k = np.zeros((n, 2)); p = int(pre * SR); h = np.vstack([np.zeros((p, 2)), h])
    for i in range(0, len(h), n): s = h[i:i + n]; k[:len(s)] += s
    s = eq(x, ('hp', lowcut)); m = s @ np.array([[.8, .2], [.2, .8]])
    return x * dry + _t(_f(m) * _f(k), n) * wet
def echo(x, secs, fb=.45, wet=.3, tone=(300, 3500), ping=True, taps=9):
    s = eq(x, ('hp', tone[0]), ('lp', tone[1])); o = np.zeros_like(x); d = int(secs * SR); g = 1.
    for k in range(1, taps):
        y = np.roll(s, d * k, 0); y = y[:, ::-1] * [1., .55] if ping and k % 2 else y * ([.55, 1.] if ping else [1., 1.]); o += y * g; g *= fb
        if k % 2: s = eq(s, ('lp', tone[1] * .85))
    return x + o * wet
def chorus(x, depth=.0025, turns=8, wet=.5, delay=.009, voices=2):
    n = len(x); t = np.arange(n); o = np.zeros_like(x)
    for v in range(voices):
        for ch in (0, 1):
            d = (delay + v * .004 + depth * np.sin(2 * np.pi * (turns + v) * t / n + ch * 1.7 + v * 2.1)) * SR; p = (t - d) % n; i = p.astype(int); f = p - i
            o[:, ch] += x[i, ch] * (1 - f) + x[(i + 1) % n, ch] * f
    return x * (1 - wet * .5) + o * wet / voices
def tape(x, wow=.0011, turns=5, drive=1.4, top=9000):
    """Slight speed wobble, warmth and softened top, like a cassette or a record."""
    n = len(x); t = np.arange(n); d = (wow * np.sin(2 * np.pi * turns * t / n) + wow * .25 * np.sin(2 * np.pi * turns * 7 * t / n)) * SR; p = (t - d) % n; i = p.astype(int); f = (p - i)[:, None]
    return eq(sat(x[i] * (1 - f) + x[(i + 1) % n] * f, drive), ('lp', top, .6))
def sat(x, drive=1.5, mix=1.):
    pk = np.sqrt((x ** 2).mean()) * 4 + 1e-9; y = x / pk * drive
    return x * (1 - mix) + (np.tanh(y + .08 * y * y) - 0) / np.tanh(drive) * pk * mix * .9
@njit(cache=True)
def _env(p, a, r):
    e = 0.; o = np.empty(len(p))
    for _ in range(2):
        for i in range(len(p)): e += (p[i] - e) * (a if p[i] > e else r); o[i] = e
    return o
def follow(x, att, rel): return _env(np.sqrt((x ** 2).mean(1) + 1e-12), 1 - np.exp(-1 / (att * SR)), 1 - np.exp(-1 / (rel * SR)))
def comp(x, thr=-18, ratio=3, att=.01, rel=.12, key=None, make=True):
    e = 20 * np.log10(follow(x if key is None else key, att, rel) + 1e-9); g = np.minimum(0, (thr - e) * (1 - 1 / ratio)); y = x * (10 ** (g / 20))[:, None]
    return y * (np.sqrt((x ** 2).mean()) / (np.sqrt((y ** 2).mean()) + 1e-12)) if make else y
def duck(L, x, beats, amount=.6, back=.32):
    """The breathing you hear in house music: everything dips under the kick and swells back."""
    g = np.ones(L.n); n = int(back * SR); s = 1 - amount * (1 - np.sin(np.linspace(0, np.pi / 2, n)) ** 1.6); a = int(.004 * SR); s[:a] = np.linspace(1, s[a], a)
    for b in beats: i = L.at(b) % L.n; idx = (i + np.arange(n)) % L.n; g[idx] = np.minimum(g[idx], s)
    return x * g[:, None]
def width(x, w): m, s = x.mean(1), (x[:, 0] - x[:, 1]) / 2 * w; return np.stack([m + s, m - s], 1)
def swell(L, x, cycles, lo=.5, phase=0.): t = np.arange(L.n) / L.n; return x * (lo + (1 - lo) * (.5 - .5 * np.cos(2 * np.pi * (cycles * t + phase))))[:, None]

# ───────────── Synths
@njit(cache=True, fastmath=True)
def _ladder(x, cut, res, drive):
    """Four-stage filter with feedback, the sound of a classic analogue synth."""
    y = np.empty(len(x)); a = b = c = d = 0.
    for i in range(len(x)):
        g = 1 - np.exp(-2 * np.pi * min(cut[i], 18000.) / 96000.)
        for k in range(2):
            u = np.tanh(drive * (x[i] - res * d)); a += g * (u - a); b += g * (a - b); c += g * (b - c); d += g * (c - d)
        y[i] = d
    return y
@njit(cache=True, fastmath=True)
def _saw(f, n, ph, shape, pw):
    o = np.empty(n); dt = f / 48000.; p = ph
    def bl(t): return 0.
    for i in range(n):
        v = 2 * p - 1
        if p < dt: t = p / dt; v -= t + t - t * t - 1
        elif p > 1 - dt: t = (p - 1) / dt; v -= t * t + t + t + 1
        if shape:
            q = (p + pw) % 1.; w = 2 * q - 1
            if q < dt: t = q / dt; w -= t + t - t * t - 1
            elif q > 1 - dt: t = (q - 1) / dt; w -= t * t + t + t + 1
            v = (v - w) * .7
        o[i] = v; p += dt
        if p >= 1: p -= 1
    return o
def adsr(n, a, d, s, r, hold):
    t = np.arange(n) / SR; e = np.where(t < a, t / max(a, 1e-4), s + (1 - s) * np.exp(-(t - a) / max(d, 1e-4))); h = hold; k = t > h
    e[k] = (e[int(h * SR) - 1] if int(h * SR) > 0 and int(h * SR) < n else s) * np.exp(-(t[k] - h) / max(r, 1e-4) * 3); return e
def synth(m, dur, vel=.8, voices=3, det=9, shape=0, cut=900, env=2500, fd=.25, res=1., a=.004, d=.3, s=.6, r=.2, drive=1.1, sub=0., wide=.7, track=.35, pw=.5):
    n = int((dur + r * 1.6) * SR); o = np.zeros((n, 2)); f0 = float(hz(m)); t = np.arange(n) / SR
    c = np.clip((cut + env * vel * np.exp(-t / fd)) * (f0 / 220) ** track, 40, 16000)
    for ch in ((0, 1) if voices > 1 else (0,)):
        x = np.zeros(n)
        for v in range(voices):
            k = 0 if voices == 1 else (v / (voices - 1) * 2 - 1); f = f0 * 2 ** ((k * det + rng.normal(0, .6)) / 1200); g = 1 if voices == 1 else 1 - wide * (.5 + .5 * k * (1 if ch else -1))
            x += _saw(f, n, rng.random(), shape, pw) * g
        x /= np.sqrt(voices); o[:, ch] = _ladder(x * .5, c, res, drive)
    if voices == 1: o[:, 1] = o[:, 0]
    if sub: o += (np.sin(2 * np.pi * f0 * t) * sub)[:, None]
    return o * (adsr(n, a, d, s, r, dur) * vel)[:, None]
def fm(m, dur, vel=.8, ratio=2., idx=2., idec=.25, d=1.2, a=.003, det=4, r2=None):
    n = int((dur + .3) * SR); t = np.arange(n) / SR; f = float(hz(m)); o = np.zeros((n, 2))
    for ch, dd in ((0, -det), (1, det)):
        g = f * 2 ** (dd / 1200); I = idx * vel * np.exp(-t / idec); mod = np.sin(2 * np.pi * g * ratio * t) * I
        if r2: mod += np.sin(2 * np.pi * g * r2 * t) * I * .3 * np.exp(-t / .06)
        o[:, ch] = np.sin(2 * np.pi * g * t + mod)
    return o * (np.minimum(1, t / a) * np.exp(-t / d) * np.clip((dur + .3 - t) / .25, 0, 1) * vel)[:, None]
def bass808(m, dur, vel=.8, drop=0, d=.9): n = int((dur + .08) * SR); t = np.arange(n) / SR; f = hz(m) * (1 + drop * np.exp(-t / .03)); x = np.tanh(1.7 * np.sin(2 * np.pi * np.cumsum(f) / SR)) * np.exp(-t / d) * np.clip((dur + .08 - t) / .08, 0, 1) * np.minimum(1, t / .004) * vel; return np.stack([x, x], 1)
def kick(f=48, top=170, sweep=.035, d=.28, click=.25, vel=1.): n = int(.6 * SR); t = np.arange(n) / SR; x = np.sin(2 * np.pi * np.cumsum(f + top * np.exp(-t / sweep)) / SR) * np.exp(-(t / d) ** 1.4); x = np.tanh(1.6 * x); c = rng.normal(size=n) * np.exp(-t / .0025) * click; c = np.diff(c, prepend=0); x = (x + c * .6) * np.minimum(1, t / .0008) * np.clip((.6 - t) / .05, 0, 1) * vel; return np.stack([x, x], 1)
def hat(d=.035, lo=7000, vel=.7, tone=.35): n = int((d * 7 + .01) * SR); t = np.arange(n) / SR; o = np.zeros((n, 2)); met = sum(np.sign(np.sin(2 * np.pi * f * t + i)) for i, f in enumerate((3150, 4210, 5380, 6240, 7930, 8640))) / 6
def _noise(n): return rng.normal(size=(n, 2))
def hat(d=.035, lo=7000, vel=.7, tone=.35):
    n = int((d * 7 + .02) * SR); t = np.arange(n) / SR; met = sum(np.sign(np.sin(2 * np.pi * f * t + i)) for i, f in enumerate((3150, 4210, 5380, 6240, 7930, 8640))) / 6
    x = _noise(n) * .5 * (1 - tone) + (met * tone)[:, None]; x = eq(np.vstack([x, np.zeros((2000, 2))]), ('hp', lo), ('hp', lo * .8), ('lp', 13500))[:n]; return x * (np.exp(-t / d) * vel)[:, None]
def clap(vel=.8, d=.11): n = int(.45 * SR); t = np.arange(n) / SR; e = sum(np.exp(-np.maximum(0, t - k) / .008) * (t >= k) for k in (0, .011, .023)) * .6 + np.exp(-np.maximum(0, t - .03) / d) * (t >= .03); return eq(_noise(n), ('bp', 1500, .9), ('hp', 700))[:n] * (e * vel)[:, None]
def crackle(L, amt=1.):
    x = _noise(L.n) * .004; 
    for _ in range(int(L.n / SR * 7)): i = rng.integers(L.n); k = rng.integers(8, 60); a = rng.exponential(.05); s = rng.normal(size=k) * np.exp(-np.arange(k) / (k / 4)) * a; idx = (i + np.arange(k)) % L.n; p = rng.uniform(.2, .8); x[idx, 0] += s * (1 - p); x[idx, 1] += s * p
    return eq(x, ('hp', 500), ('lp', 6500)) * amt

# ───────────── Chords. Written as names, voiced so each finger moves as little as possible.
Q = {'': (0, 4, 7), 'm': (0, 3, 7), 'maj7': (0, 4, 7, 11), 'm7': (0, 3, 7, 10), '7': (0, 4, 7, 10), 'maj9': (0, 4, 7, 11, 14), 'm9': (0, 3, 7, 10, 14), '9': (0, 4, 7, 10, 14), 'add9': (0, 4, 7, 14), 'madd9': (0, 3, 7, 14), 'sus2': (0, 2, 7), 'sus4': (0, 5, 7), '7sus4': (0, 5, 7, 10), '6': (0, 4, 7, 9), '69': (0, 4, 7, 9, 14), 'm11': (0, 3, 7, 10, 14, 17), '13': (0, 4, 10, 14, 21), 'm6': (0, 3, 7, 9), '5': (0, 7), '9sus4': (0, 5, 7, 10, 14)}
def ch(name): m = re.match(r'([A-G][#b]?)([^/]*)(?:/([A-G][#b]?))?$', name); r = NOTE[m[1].lower()]; return r, [(r + i) % 12 for i in Q[m[2]]], NOTE[m[3].lower()] if m[3] else r
def voice(names, lo=52, hi=72, size=4, drop_root=False):
    out, prev = [], None
    import itertools
    for nm in names:
        r, pcs, _ = ch(nm); p = [x for x in dict.fromkeys(pcs) if not (drop_root and x == r and len(pcs) > size)]
        if len(p) > size: p = [x for x in p if x != (r + 7) % 12][:size] if len(p) - 1 >= size else p[:size]
        opts = [sorted(c) for c in itertools.product(*[[m for m in range(lo, hi + 1) if m % 12 == x] for x in p])]
        opts = [c for c in opts if len(set(c)) == len(c) and all(b - a >= 2 if a >= 60 else b - a >= 3 for a, b in zip(c, c[1:])) and max(b - a for a, b in zip(c, c[1:])) <= 9] or opts
        k = (lambda c: abs(np.mean(c) - (lo + hi) / 2)) if prev is None else (lambda c: sum(min(abs(a - b) for b in prev) for a in c) + abs(np.mean(c) - (lo + hi) / 2) * .35)
        prev = min(opts, key=k); out.append(prev)
    return out
def root(name, lo=36): b = ch(name)[2]; return lo + (b - lo) % 12
