"""The twelve pieces. Each returns stems for one chapter: name -> (sound, loudness, kind). Loudness is relative, in LUFS."""
from studio import *
LAY = dict(soft=1, med=2, loud=3, p=1, mf=2)
@functools.lru_cache(None)
def I(k):
    P = dict(piano=('SalamanderGrandPiano/Samples/*.flac', r'^(?P<n>[A-G]#?)(?P<o>\d)v(?P<v>\d+)'), rhodes=('jlearman.jRhodes3d/jRhodes3d-st/*.flac', r'__(?P<n>[A-G]#?b?)(?P<o>\d)_(?P<v>\d)'), upright=('karoryfer.meatbass/Samples/pizz/*.wav', r'^(?P<n>[a-g]b?#?)(?P<o>\d)_vl(?P<v>\d)'),
             stac=('karoryfer.black-and-green-guitars/Samples/green/stac/*.wav', r'staccato_(?P<n>[a-g]b?)(?P<o>\d)'), twang=('karoryfer.black-and-green-guitars/Samples/black/ord/*.wav', r'twang_(?P<n>[a-g]b?)(?P<o>\d)_(?P<v>mf|p)'), nylon=('spanish-classical-guitar/samples/*.flac', r'^(?P<n>[A-G]#?)(?P<o>\d)'),
             cello=('VSCO/Strings/Cello Section/susvib/*.wav', r'_(?P<n>[A-G]#?)(?P<o>\d)_v(?P<v>\d)'), violins=('VSCO/Strings/Violin Section/susVib/*.wav', r'_(?P<n>[A-G]#?)(?P<o>\d)_v(?P<v>\d)'), violas=('VSCO/Strings/Viola Section/susvib/*.wav', r'_(?P<n>[A-G]#?)(?P<o>\d)_v(?P<v>\d)'),
             cspic=('VSCO/Strings/Cello Section/spic/*.wav', r'_(?P<n>[A-G]#?)(?P<o>\d)_v(?P<v>\d)'), vspic=('VSCO/Strings/Violin Section/Spic/*.wav', r'_(?P<n>[A-G]#?)(?P<o>\d)_v(?P<v>\d)'), aspic=('VSCO/Strings/Viola Section/spic/*.wav', r'_(?P<n>[A-G]#?)(?P<o>\d)_v(?P<v>\d)'),
             marimba=('VCSL/Idiophones/Struck Idiophones/Marimba/*.wav', r'_(?P<n>[A-G]#?)(?P<o>\d)_(?P<v>soft|med|loud)'), vibes=('VCSL/Idiophones/Struck Idiophones/Vibraphone/Soft Mallets/*.wav', r'_(?P<n>[A-G]#?)(?P<o>\d)_v(?P<v>\d)'), kalimba=('VCSL/Idiophones/Plucked Idiophones/Kalimba, Kenya/*.wav', r'_(?P<n>[A-G]#?)(?P<o>\d)_k'))
    return Inst(*P[k], layers=LAY)
@functools.lru_cache(None)
def D():
    v = 'virtuosity_drums/Samples/'; c = 'VCSL/Membranophones/Struck Membranophones/'; i = 'VCSL/Idiophones/Struck Idiophones/'
    return Kit(kick=v + 'kickmic/kick/*snon*', kickm=v + 'mid/kick/*snon*', snare=v + 'mid/snare/*_center_*', snaret=v + 'snaremic/snare/*_center_*', stick=v + 'mid/snare/*crossstick*', hh=v + 'mid/hh/*closed*', hh2=v + 'mid/hh/*_34_*', open=v + 'mid/hh/*open*', pedal=v + 'mid/hh/*pedal*', ride=v + 'mid/ride/*ride_vl*',
               shake=i + 'Shaker, Small/*ShakerLow*', shake2=i + 'Shaker, Small/*ShakerHigh*', tamb=i + 'Tambourine 1/*', claps=i + 'Claps/Clap_*', conga=c + 'Conga/Conga_HitN*', congaf=c + 'Conga/Conga_HitF*', tumba=c + 'Conga/Tumba_HitN*', quinto=c + 'Conga/Quinto_HitN*', bongo=c + 'Bongos/*')
def grid(L, b, pats, f, every=None, gain=1., pan=0., step=.25, loose=.004, wob=.07):
    """Patterns as strings, one character a step: a digit is how hard, a dot is a rest. A list plays bar by bar."""
    pats = [pats] if isinstance(pats, str) else pats
    for bar in range(L.bars):
        p = pats[bar % len(pats)].replace(' ', '')
        for i, c in enumerate(p):
            if c != '.': L.add(b, f(min(1, max(.05, int(c) / 9 + rng.normal(0, wob)))), bar * L.beats + i * step, gain, pan, loose, step)
    return b
def hits(L, pats, step=.25):
    pats = [pats] if isinstance(pats, str) else pats
    return [bar * L.beats + i * step for bar in range(L.bars) for i, c in enumerate(pats[bar % len(pats)].replace(' ', '')) if c != '.']
def comp_(L, inst, prog, pat, per=1, lo=52, hi=72, size=4, strum=.012, vel=.6, noroot=True, rel=.15, spread=.25):
    """Chords in a rhythm. pat: (beat, length, how hard) for each chord's bar, or a list of them taking turns."""
    b = L.new(); V = voice(prog, lo, hi, size, noroot); play = inst if callable(inst) else inst.note; pats = pat if isinstance(pat[0], list) else [pat]
    for k in range(int(L.bars / per)):
        c = V[k % len(V)]
        for bt, du, ve in pats[k % len(pats)]:
            order = c if ve > .35 or rng.random() < .8 else c[::-1]
            for j, m in enumerate(order): L.add(b, play(m, min(1, vel * ve * rng.uniform(.88, 1.1)), du * L.beat, rel=rel) if inst is not play or hasattr(inst, 'note') else play(m, vel * ve, du * L.beat), k * per * L.beats + bt + j * strum / L.beat * rng.uniform(.7, 1.3), 1, (j / max(1, len(c) - 1) - .5) * 2 * spread, .003)
    return b
def low(L, play, prog, pat, per=1, lo=33, vel=.8, fifth=True):
    """Basslines. R root, 8 octave, 5 fifth, 3 the chord's third, 7 its seventh, a a step into the next root."""
    b = L.new(); pats = pat if isinstance(pat[0], list) else [pat]; N = int(L.bars / per)
    for k in range(N):
        nm = prog[k % len(prog)]; r = root(nm, lo); nx = root(prog[(k + 1) % len(prog)], lo); _, pcs, _ = ch(nm); up = lambda i: r + ((pcs[i] - r) % 12 if i < len(pcs) else 7)
        if nx - r > 6 : nx -= 12
        m = {'R': r, '8': r + 12, '5': up(2) if fifth else r, '-': r - 5, '3': up(1), '7': up(3) if len(pcs) > 3 else r + 7, 'a': nx - 1 if nx > r else nx + 2, 'A': nx - 2 if nx > r else nx + 1}
        for bt, du, w, *v in pats[k % len(pats)]: L.add(b, play(m[w], vel * (v[0] if v else 1) * rng.uniform(.92, 1.05), du * L.beat), k * per * L.beats + bt, 1, 0, .003)
    return b
def tune(L, play, prog, scale, cells, order, per=1, lo=67, hi=84, start=None, vel=.6, pan=0., seed=3, gain=1., loose=.006):
    """Melody from a few short ideas that come back, landing on notes of the chord when it matters."""
    r = np.random.default_rng(seed); b = L.new(); S = [m for m in range(lo, hi + 1) if m % 12 in scale]; at = min(range(len(S)), key=lambda i: abs(S[i] - (start or (lo + hi) // 2))); home = at
    for bar in range(L.bars):
        cell = cells[order[bar % len(order)]] if order[bar % len(order)] is not None else []
        _, pcs, _ = ch(prog[int(bar / per) % len(prog)]); good = [i for i, m in enumerate(S) if m % 12 in pcs[1:]] or list(range(len(S)))
        for bt, du, st, *v in cell:
            at = max(0, min(len(S) - 1, at + st))
            if bt % 1 == 0 or du >= 1: at = min(good, key=lambda i: (abs(i - at), abs(i - home)))
            L.add(b, play(S[at], vel * (v[0] if v else 1) * r.uniform(.88, 1.08), du * L.beat), bar * L.beats + bt, gain, pan + r.uniform(-.08, .08), loose)
        at += int(np.sign(home - at)) * (abs(home - at) > 3)
    return b
def drone(L, inst, prog, per=2, lo=48, hi=72, size=4, vel=.5, over=.35, att=.5):
    """Held chords from real players, each overlapping the next so there's never a gap. Long notes are bowed again underneath."""
    b = L.new(); V = voice(prog, lo, hi, size); D_ = per * L.beats
    for k in range(int(L.bars / per)):
        for j, m in enumerate(V[k % len(V)]):
            left, t0 = (D_ + over * L.beats) * L.beat, k * D_
            while left > .1:
                x = inst.note(m, vel, min(left, 5.5), rel=.9).copy(); n = min(len(x), int(att * SR)); x[:n] *= (np.sin(np.linspace(0, np.pi / 2, n)) ** 2)[:, None]
                L.add(b, x, t0, 1, (j - 1.5) * .28, .01); step = min(left, len(x) / SR - .9); left -= step; t0 += step / L.beat
                if step < .5: break
    return b
def pad(L, prog, per=2, lo=50, hi=74, size=4, cut=500, env=500, det=11, over=.5, **k):
    b = L.new(); V = voice(prog, lo, hi, size); du = per * L.beats * L.beat
    for i in range(int(L.bars / per)):
        for j, m in enumerate(V[i % len(V)]): L.add(b, synth(m, du * (1 + over * .4), .7, voices=5, det=det, cut=cut, env=env, fd=du * .7, res=.4, a=du * .22, d=2, s=.9, r=du * .3, **k), i * per * L.beats, 1, (j - 1.5) * .22, 0)
    return b
def kitmix(L, kick_, snare_, hat_, extra=(), room_=.10, warm=1.5, top=9500, hatk='hh', snk='snare', secs=.7):
    k, s, h = L.new(), L.new(), L.new(); d = D()
    grid(L, k, kick_, lambda v: d.hit('kick', v)); grid(L, k, kick_, lambda v: d.hit('kickm', v) * .5)
    if snare_: grid(L, s, snare_, lambda v: d.hit(snk, v)); snk == 'snare' and grid(L, s, snare_, lambda v: d.hit('snaret', v) * .5)
    if hat_: grid(L, h, hat_, lambda v: d.hit(hatk, v, .18), pan=.22)
    for nm, p, g, pn in extra: grid(L, h, p, lambda v: d.hit(nm, v), gain=g, pan=pn)
    k = eq(k, ('pk', 62, 1.1, 5), ('pk', 330, 1, -5), ('lp', 6500)); s = eq(s, ('hp', 120), ('pk', 200, 1.2, 2.5), ('pk', 900, 1, -2)); h = eq(h, ('hp', 380), ('hs', 9000, .7, -2))
    m = lambda x, t: x * 10 ** ((t - 20 * np.log10(np.sqrt((x ** 2).mean()) + 1e-9)) / 20)
    x = m(k, -20) + m(s, -22.5) + m(h, -29); x = verb(x, secs, room_, .7, .6, .004, 5, 300); x = comp(x, -20, 3, .012, .11); return eq(sat(x, warm), ('lp', top, .6), ('hp', 32))
C = [0, 2, 4, 5, 7, 9, 11]
def key(r, minor=False, penta=False): return {(r + i) % 12 for i in ((0, 3, 5, 7, 10) if minor else (0, 2, 4, 7, 9)) } if penta else {(r + i) % 12 for i in ((0, 2, 3, 5, 7, 8, 10) if minor else C)}

def keys(c):   # Lo-fi: dusty drums, Rhodes, upright bass
    L = Loop(78, 16, .585); P = (['Fmaj9', 'Em7', 'Dm9', 'G13', 'Fmaj9', 'Em7', 'Am9', 'Am9'], ['Dm9', 'G13', 'Cmaj9', 'Am9', 'Dm9', 'Em7', 'Fmaj9', 'G9sus4'])[c]; rh, up = I('rhodes'), I('upright')
    dr = kitmix(L, ['8..2 ..7. ..7. ....', '8... ..7. .6.. ....', '8..2 ..7. ..7. ....', '8... ..7. ..7. ..5.'], ['.... 8..1 .1.. 8...', '.... 8... .1.1 8..1'], ['6.3. 6.3. 6.35 6.3.', '6.3. 6.34 6.3. 6.4.'], warm=2., top=7000)
    lt = kitmix(L, '6... .... ..5. ....', ['.... 6... .... 6...'], '5.2. 5.2. 5.2. 5.3.', snk='stick', warm=1.8, top=6500)
    pt = ([[(0, 1.9, 1), (2.5, 1.2, .62)], [(0, 1.4, .95), (1.75, .5, .5), (2.5, 1.3, .7)]], [[(0, 2.3, 1), (3.5, .45, .5)], [(.5, 1.6, .9), (2.5, 1.2, .7)]])[c]
    cr = tape(chorus(verb(comp_(L, rh, P, pt, lo=53, hi=71, vel=.62, strum=.016), 1.4, .16), .0018, 9, .35), .0013, 5, 1.7, 5200)
    bs = eq(sat(low(L, lambda m, v, d: up.note(m, v, d, .09), P, [[(0, 1.6, 'R'), (2.5, .8, '5', .75), (3.5, .45, 'a', .65)], [(0, 1.3, 'R'), (1.75, .5, 'R', .55), (2.5, 1.1, '8', .7)]], lo=33), 1.5), ('hp', 38), ('pk', 95, 1, 3), ('lp', 1800))
    cells = {0: [(.5, .5, 1), (1, .75, 1), (1.75, .75, -1), (2.5, 1.4, -1)], 1: [(0, .5, 2), (.75, .75, -1), (1.5, 2.2, -1)], 2: [(1, .5, 1), (1.5, .5, 1), (2, 1.8, 0)], 3: [(2.5, .5, -1), (3, .9, 1)]}
    pn = I('piano'); vb = I('vibes'); tw = I('twang')
    h1 = tape(echo(verb(tune(L, lambda m, v, d: pn.note(m, v, d + .5, .4), P, key(0, penta=True), cells, [0, 1, None, 3, 0, 1, 2, None], lo=67, hi=81, vel=.42, seed=4 + c), 2.2, .3), L.beat * .75, .4, .28, (400, 2600)), .0014, 7, 1.3, 4600)
    h2 = echo(verb(chorus(tune(L, lambda m, v, d: tw.note(m, v, d + .2, .2), P, key(0, penta=True), cells, [None, 2, 1, None, None, 0, None, 1], lo=60, hi=76, vel=.5, seed=9 + c, pan=-.3), .002, 7, .4), 2, .28), L.beat * 1.5, .35, .3, (300, 2800))
    tx = crackle(L) + eq(pad(L, P[::2], 2, 57, 76, 3, 420, 250), ('hp', 250)) * .10
    return L, dict(drums=(dr, -20, 'd'), light=(lt, -24, 'd'), bass=(bs, -20.5, 'b'), chords=(eq(cr, ('hp', 170), ('pk', 330, .9, -2.5)), -20.5, 'c'), hook=(h1, -25.5, 'h'), hook2=(h2, -26.5, 'h'), air=(tx, -35, 't'))

def piano(c):   # Felt piano with a heartbeat and a cello underneath
    L = Loop(84, 16); P = (['Eb', 'Eb', 'Cm7', 'Cm7', 'Abadd9', 'Abadd9', 'Bbsus4', 'Bb'], ['Cm7', 'Cm7', 'Ab', 'Ab', 'Eb/G', 'Eb/G', 'Bbsus4', 'Bb'])[c]; pn = I('piano'); V = voice([p.split('/')[0] for p in P], 51, 70, 3); b, hi_ = L.new(), L.new()
    fig = ([0, 1, 2, 1, 3, 1, 2, 1], [0, 2, 1, 3, 1, 2, 3, 2])[c]
    for bar in range(16):
        v = V[bar % 8]; t = v + [v[0] + 12]
        for i in range(8): L.add(b, pn.note(t[fig[i]], (.36, .2, .27, .19, .31, .2, .27, .22)[i] * rng.uniform(.9, 1.1), L.beat * .9, .35), bar * 4 + i * .5, 1, (t[fig[i]] - 60) / 40, .005)
    soft = lambda x: eq(x, ('lp', 2600, .6), ('pk', 260, .8, 1.5), ('hp', 90))
    lh = low(L, lambda m, v, d: pn.note(m, v, d, .5), P, [(0, 3.8, 'R'), (2, 1.8, '8', .55)], lo=39, vel=.42)
    cells = {0: [(0, 1.5, 1), (1.5, .5, 1), (2, 2, 0)], 1: [(0, 1, -1), (1, 1, -1), (2, 1.9, 1)], 2: [(1, .5, 1), (1.5, .5, 1), (2, 1, 1), (3, .9, -1)], 3: [(0, 3.6, -1)]}
    h1 = verb(eq(tune(L, lambda m, v, d: pn.note(m, v, d + .4, .5), P, key(3), cells, [0, 3, 1, 3, 2, 3, 0, 1], lo=70, hi=87, vel=.46, seed=2 + c), ('lp', 4200)), 3, .4, .8, 1.4)
    dr = L.new(); d = D(); grid(L, dr, '7... .... 6... ....', lambda v: kick(46, 60, .03, .2, .02, v)); grid(L, dr, '..2. ..3. ..2. ..3.', lambda v: eq(d.hit('shake', v), ('hp', 2500)) * .22, pan=.3, step=.25); grid(L, dr, '.... 4... .... 4..1', lambda v: d.hit('stick', v) * .35, pan=-.15)
    vc = verb(eq(drone(L, I('cello'), P[::2], 2, 43, 62, 3, .4, att=.9), ('lp', 2400), ('hp', 80)), 3, .35, .8, 1.5); vn = verb(eq(drone(L, I('violins'), P[::2], 2, 67, 82, 2, .35, att=1.2), ('lp', 4200), ('hp', 250)), 3.4, .5, .8, 1.6)
    bs = low(L, lambda m, v, d: bass808(m, d, v, 0, 2.2), P, [(0, 1.8, 'R'), (2, 1.8, 'R', .8)], lo=27)
    return L, dict(chords=(verb(soft(b), 2.2, .24, .8, 1.2), -20, 'c'), left=(verb(soft(lh), 2.2, .2), -23, 'b'), drums=(verb(dr, 1.1, .12), -22.5, 'd'), bass=(eq(bs, ('lp', 400)), -25, 'b'), cello=(vc, -24, 'p'), violins=(vn, -28, 'p'), hook=(h1, -24.5, 'h'))

def guitar(c):   # Fingerpicked nylon guitar, brushes, upright bass
    L = Loop(92, 16, .53); P = (['G', 'D/F#', 'Em7', 'Cadd9', 'G', 'D/F#', 'Cadd9', 'Dsus4'], ['Em7', 'Cadd9', 'G', 'D', 'Em7', 'Cadd9', 'Am7', 'Dsus4'])[c]; ny, up, d = I('nylon'), I('upright'), D(); b = L.new(); V = voice([p.split('/')[0] for p in P], 55, 71, 3, False)
    for bar in range(16):
        v = V[bar % 8]; r = root(P[bar % 8], 40); f5 = r + 7
        for i, (n, ve) in enumerate(((r, .8), (v[1], .45), (v[0], .4), (v[2], .6), (f5 if f5 < 55 else r + 12, .65), (v[1], .45), (v[2], .5), (v[0], .4))): L.add(b, ny.note(n, ve * rng.uniform(.88, 1.1), L.beat * 1.6, .3), bar * 4 + i * .5, 1, (n - 58) / 45, .005, .5)
        if bar % 2: L.add(b, ny.note(v[2] + (2 if (v[2] + 2) % 12 in key(7) else 1), .4, .5, .3), bar * 4 + 3.75, 1, .2)
    st = L.new()
    for bar in range(16):
        v = V[bar % 8]
        for bt, ve, up_ in ((0, .5, 0), (1, .28, 0), (1.5, .3, 1), (2.5, .42, 1), (3, .26, 0), (3.5, .32, 1)):
            for j, m in enumerate((v + [v[0] + 12])[::-1 if up_ else 1]): L.add(st, ny.note(m, ve * rng.uniform(.8, 1.1), L.beat * .55, .1), bar * 4 + bt + j * .02, 1, -.35, .004, .5)
    dr = L.new(); grid(L, dr, ['7... .... 6.4. ....', '7... ..3. 6... ....'], lambda v: d.hit('kick', v * .8), wob=.04); grid(L, dr, ['.... 6... .... 6..1', '.... 6... ..1. 6...'], lambda v: d.hit('stick', v) * .7, pan=-.1); grid(L, dr, '5232 5232 5232 5243', lambda v: d.hit('shake', v) * .55, pan=.35)
    dr = comp(verb(eq(dr, ('hp', 45), ('lp', 8500)), .8, .14, .8, .8), -22, 2.5); pc = L.new(); grid(L, pc, ['..4. ..5. .3.. 5.3.', '..4. ..5. .... 5.34'], lambda v: d.hit('conga', v) * .8, pan=-.3); grid(L, pc, ['.... ...4 .... ....', '.... .... ...5 ....'], lambda v: d.hit('tumba', v), pan=-.15); grid(L, pc, '.... 5... .... 5...', lambda v: d.hit('tamb', v, .2) * .35, pan=.4)
    bs = eq(sat(low(L, lambda m, v, d_: up.note(m, v, d_, .1), P, [[(0, 1.7, 'R'), (2, .9, '5', .8), (3, .9, 'R', .7)], [(0, 1.7, 'R'), (2, 1, '5', .8), (3.5, .45, 'a', .7)]], lo=31), 1.3), ('hp', 38), ('lp', 1600), ('pk', 90, 1, 2.5))
    cells = {0: [(0, .5, 1), (.5, .5, 1), (1, 1.4, 1)], 1: [(.5, .5, -1), (1, .5, -1), (1.5, 1, 1), (3, .8, -1)], 2: [(0, .5, 2), (.5, 1, -1), (2, .5, 1), (2.5, 1.2, -1)], 3: [(2, .5, 1), (2.5, .5, 1), (3, .9, -1)]}; ka = I('kalimba'); vb = I('vibes')
    h1 = verb(echo(tune(L, lambda m, v, d_: ka.note(m, v, None), P, key(7, penta=True), cells, [0, None, 1, 3, 0, None, 2, None], lo=71, hi=83, vel=.6, seed=6 + c, pan=.25), L.beat * .75, .35, .25), 2, .25); h2 = verb(tune(L, lambda m, v, d_: vb.note(m, v, d_ + 1, .5), P, key(7, penta=True), cells, [None, 2, None, 0, None, 1, None, 3], lo=67, hi=83, vel=.5, seed=8 + c, pan=-.2), 2.4, .3)
    vc = verb(eq(drone(L, I('violas'), [p.split('/')[0] for p in P], 1, 55, 74, 3, .35, att=.7), ('lp', 3000), ('hp', 180)), 2.6, .4)
    return L, dict(pick=(verb(eq(b, ('hp', 75), ('pk', 210, 1, -2), ('hs', 6000, .7, 1.5)), 1.4, .15), -20, 'c'), strum=(verb(eq(st, ('hp', 220)), 1.2, .12), -26, 'c'), drums=(dr, -22, 'd'), perc=(verb(pc, 1, .15), -27, 'd'), bass=(bs, -21.5, 'b'), hook=(h1, -26, 'h'), hook2=(h2, -26.5, 'h'), strings=(vc, -28, 'p'))

def strings(c):   # Driving short strings, film-score style
    L = Loop(104, 16); P = (['Dm', 'Dm', 'Bb', 'Bb', 'F', 'F', 'C', 'C'], ['Bb', 'Bb', 'C', 'C', 'Am', 'Am', 'Dm', 'Dm'])[c]; cs, vs, as_ = I('cspic'), I('vspic'), I('aspic'); a, v_, o = L.new(), L.new(), L.new(); V = voice(P, 57, 74, 3); acc = (.95, .45, .55, .45, .8, .45, .6, .5)
    for bar in range(16):
        r = root(P[bar % 8], 38); v = V[bar % 8]; f = [r, r, r + 12, r, r + 7, r, r + 12, r + 7]
        for i in range(8): L.add(a, cs.note(f[i], acc[i] * rng.uniform(.9, 1.05), .32, .15), bar * 4 + i * .5, 1, .35, .006)
        for i in range(16): m = (v + [v[0] + 12])[(0, 2, 1, 2, 3, 2, 1, 2, 0, 2, 1, 2, 3, 1, 2, 1)[i]]; L.add(v_, as_.note(m, (.8 if i % 4 == 0 else .42) * rng.uniform(.88, 1.08), .2, .12), bar * 4 + i * .25, 1, -.1, .005)
        for i in ((0, 3, 6, 8, 11, 14) if bar % 2 else (0, 3, 6, 10, 12)): L.add(o, vs.note(v[2] + 12, .75 * rng.uniform(.85, 1.05), .22, .14), bar * 4 + i * .25, 1, -.4, .006); L.add(o, vs.note(v[1] + 12, .5, .22, .14), bar * 4 + i * .25, 1, -.25, .006)
    H = lambda x, w=.3: verb(x, 2.2, w, .85, 1.5, .02, 2, 180); vc = drone(L, I('cello'), P[::2], 2, 41, 62, 3, .7, att=.35); mel = L.new(); line = ([(0, 7.6, 69), (8, 7.6, 70), (16, 4, 72), (20, 3.8, 69), (24, 7.6, 67), (32, 7.6, 74), (40, 7.6, 74), (48, 4, 77), (52, 3.8, 76), (56, 7.6, 76)], [(0, 7.6, 74), (8, 7.6, 76), (16, 4, 76), (20, 3.8, 72), (24, 7.6, 74), (32, 4, 77), (36, 3.8, 74), (40, 7.6, 79), (48, 7.6, 76), (56, 7.6, 74)])[c]
    for bt, du, m in line:
        for off in range(0, int(np.ceil(du * L.beat / 2.6))): x = I('violins').note(m, .7, min(3.2, du * L.beat - off * 2.6 + .3), .6).copy(); n = int(.3 * SR); x[:n] *= (np.linspace(0, 1, n) ** 1.2)[:, None]; L.add(mel, x, bt + off * 2.6 / L.beat, 1, -.3, 0)
    d = D(); dr = L.new(); grid(L, dr, ['8... ..4. 6... ..3.', '8... ..4. 6... 3.4.'], lambda v: kick(44, 90, .04, .3, .06, v)); grid(L, dr, ['.... 5... .... 6...'], lambda v: eq(d.hit('tumba', v), ('lp', 2500))); grid(L, dr, '4.2. 4.2. 4.2. 4.23', lambda v: d.hit('shake', v) * .35, pan=.25); pn = low(L, lambda m, v, d_: I('piano').note(m, v, d_, .4), P, [(0, 1.8, 'R'), (1.5, .5, 'R', .6), (2, 1.8, '8', .7)], lo=38, vel=.7)
    return L, dict(cello=(H(eq(a, ('hp', 55))), -21, 'c'), viola=(H(v_), -23, 'c'), violin=(H(o), -25, 'h'), long=(H(eq(vc, ('hp', 70), ('lp', 5000))), -24, 'p'), hook=(H(eq(mel, ('hp', 200), ('lp', 7500)), .4), -24, 'h'), drums=(verb(dr, 1.6, .2, .7, 1.4), -22, 'd'), bass=(H(eq(pn, ('lp', 1500)), .2), -24, 'b'))

FOUR = [k for k in range(64)]
def ekick(L, pat='9... 9... 9... 9...', f=47, top=170, d=.24, click=.22, sweep=.034): return grid(L, L.new(), pat, lambda v: kick(f, top, sweep, d, click, v), wob=0, loose=0)
def ehat(L, pat, d=.03, lo=7500, pan=.15, vel=.7, tone=.35): return grid(L, L.new(), pat, lambda v: hat(d, lo, v * vel, tone), pan=pan, loose=.002)
def arp(L, prog, f, shape, per=1, lo=60, hi=80, size=4, step=.25, vel=(1, .5, .7, .5), gate=.8, up=12):
    b = L.new(); V = voice(prog, lo, hi, size)
    for bar in range(L.bars):
        v = V[int(bar / per) % len(V)]; v = v + [m + up for m in v]
        for i in range(int(L.beats / step)):
            s = shape[(i + (bar % 2) * 0) % len(shape)]
            if s is not None: L.add(b, f(v[s % len(v)], vel[i % len(vel)] * rng.uniform(.92, 1.06), step * L.beat * gate, (bar * L.beats + i * step) / (L.bars * L.beats)), bar * L.beats + i * step, 1, .5 * (-1) ** i * .5, .002, step)
    return b
sweep_ = lambda t, lo, hi, n=2: lo + (hi - lo) * (.5 - .5 * np.cos(2 * np.pi * n * t))   # filters that open and close over the piece

def sunny(c):   # Warm disco-funk: guitar chops, live kit, round bass
    L = Loop(112, 16, .52); P = (['Bm7', 'E9', 'Amaj9', 'F#m7'], ['Dmaj9', 'E9sus4', 'C#m7', 'F#m9'])[c]; g, rh, d = I('stac'), I('rhodes'), D(); ch_ = L.new(); V = voice(P, 57, 73, 4)
    pt = ('..4. 7.3. .7.. 5.63', '.3.7 ..5. 7..4 .7.5')[c]
    for bar in range(16):
        for i, x in enumerate(pt.replace(' ', '')):
            if x != '.':
                for j, m in enumerate(V[bar % 4][-3:]): L.add(ch_, g.note(m, int(x) / 9 * rng.uniform(.85, 1.1), .11 if int(x) < 6 else .19, .04), bar * 4 + i * .25 + j * .006, 1, -.45, .003)
    dr = L.new(); k = ekick(L, '9... 9... 9... 9..2', 52, 120, .17, .15); grid(L, dr, '.... 8... .... 8..1', lambda v: d.hit('snare', v)); grid(L, dr, '.... 7... .... 7...', lambda v: d.hit('claps', v) * .4); grid(L, dr, '4.7. 4.7. 4.7. 4.73', lambda v: d.hit('hh', v, .12) * .8, pan=.25); grid(L, dr, ['.... .... .... ....', '.... .... .... ..6.'], lambda v: d.hit('open', v, .28) * .5, pan=.25)
    dr = comp(sat(verb(eq(dr, ('hp', 90), ('pk', 210, 1.2, 2)), .6, .1, .8, .6), 1.4), -20, 3) + k * 1.35 * np.sqrt((dr ** 2).mean() / (k ** 2).mean()); lt = verb(grid(L, grid(L, L.new(), '3.6. 3.6. 3.6. 3.64', lambda v: d.hit('shake', v) * .6, pan=.3), '.... 6... .... 6...', lambda v: d.hit('stick', v) * .8), .8, .12)
    pc = verb(grid(L, grid(L, L.new(), ['..5. ..63 .5.. 6.4.', '..5. .4.6 ..5. 6.45'], lambda v: d.hit('conga', v), pan=-.35), '.... 5... .... 5...', lambda v: d.hit('tamb', v, .2) * .5, pan=.45), .8, .14)
    bf = lambda m, v, du: synth(m, du, v, 1, 0, 0, 180, 1100, .12, .6, .003, .18, .75, .05, 1.4, .45)
    bs = eq(sat(low(L, bf, P, ([[(0, .6, 'R'), (.75, .2, 'R', .7), (1.5, .4, '8', .85), (2.25, .2, 'R', .7), (2.5, .45, '5', .85), (3.25, .2, '7', .75), (3.5, .4, 'a', .85)], [(0, .6, 'R'), (.75, .2, '8', .75), (1.5, .4, 'R', .8), (2, .4, '3', .8), (2.75, .2, '5', .8), (3.5, .4, 'a', .85)]], [[(0, .9, 'R'), (1.5, .4, 'R', .8), (2.25, .2, '8', .8), (2.5, .5, '5', .8), (3.5, .4, 'a', .8)]])[c], lo=33), 1.6), ('hp', 36), ('lp', 2600), ('pk', 700, 1, 2))
    cr = chorus(verb(comp_(L, rh, P, [[(0, 1.3, .9), (1.75, .5, .65), (2.75, 1, .8)], [(.5, 1, .8), (1.75, .5, .7), (2.75, 1, .75)]], lo=55, hi=73, vel=.66), 1.2, .14), .002, 11, .4)
    A = 9; cells = {0: [(0, .25, 1), (.5, .25, 1), (.75, .75, 1), (2, .25, -1), (2.5, .9, -1)], 1: [(.5, .25, 2), (.75, .25, -1), (1.5, 1.2, -1)], 2: [(0, .5, 1), (.75, .25, -1), (1.25, .75, -1), (2.75, .25, 1), (3, .7, 1)]}
    vb = I('vibes'); h1 = echo(verb(tune(L, lambda m, v, du: vb.note(m, v, du + .5, .3), P, key(A, penta=True), cells, [0, None, 1, None, 0, 2, 1, None], lo=69, hi=86, vel=.62, seed=3 + c, pan=.3), 1.6, .2), L.beat * .75, .35, .25); fl = L.new()
    h2 = echo(verb(tune(L, lambda m, v, du: synth(m, du, v, 2, 8, 1, 700, 1800, .15, .8, .006, .2, .5, .12), P, key(A, penta=True), cells, [None, 2, None, 0, None, 1, None, 2], lo=66, hi=81, vel=.5, seed=12 + c, pan=-.2), 1.6, .22), L.beat * .75, .4, .3)
    st = verb(eq(drone(L, I('violins'), P, 1, 66, 83, 3, .6, att=.25), ('hp', 300), ('lp', 6500)), 2.2, .32); b_ = FOUR
    return L, dict(drums=(dr, -19.5, 'd'), light=(lt, -26, 'd'), perc=(pc, -26, 'd'), bass=(duck(L, bs, b_, .35, .2), -19.5, 'b'), chops=(verb(eq(chorus(ch_, .0015, 9, .3), ('hp', 250), ('pk', 2400, 1, 2), ('lp', 7000)), .9, .12), -23, 'h'), chords=(duck(L, eq(cr, ('hp', 190)), b_, .3), -22.5, 'c'), hook=(h1, -25, 'h'), hook2=(h2, -27, 'h'), strings=(duck(L, st, b_, .4), -28, 'p'))

def wood(c):   # Interlocking marimbas over hand drums
    L = Loop(108, 16); P = (['Am7', 'Am7', 'Fmaj7', 'Fmaj7', 'Cadd9', 'Cadd9', 'G6', 'G6'], ['Fmaj7', 'Fmaj7', 'Am7', 'Am7', 'Dm7', 'Dm7', 'Em7', 'Em7'])[c]; mb, vb, up, d = I('marimba'), I('vibes'), I('upright'), D(); f = lambda m, v, du, t: mb.note(m, v, None)
    a = arp(L, P, f, [0, None, 2, 1, None, 2, 0, None, 3, None, 2, 1], 1, 57, 72, 4, vel=(.8, .5, .62, .5)); b = arp(L, P, f, [None, 4, None, 3, 5, None, 4, None], 1, 60, 74, 4, vel=(.55, .45, .6, .42), up=12); lowm = low(L, lambda m, v, du: mb.note(m, v, None), P, [[(0, 1, 'R'), (1.5, .5, '5', .7), (2.75, .5, '8', .7)], [(0, 1, 'R'), (.75, .5, 'R', .6), (2.5, .5, '5', .75), (3.25, .5, '8', .6)]], lo=43, vel=.75)
    k = ekick(L, '8... 8... 8... 8...', 50, 90, .2, .08); pc = L.new(); grid(L, pc, ['7..4 ..6. 4.7. ..5.', '7..4 ..6. 4.7. 5.54'], lambda v: d.hit('conga', v), pan=-.25); grid(L, pc, ['...3 .... .5.. ...4', '...3 ..4. .5.. ....'], lambda v: d.hit('quinto', v) * .8, pan=.3); grid(L, pc, '.... ..5. .... ..6.', lambda v: d.hit('tumba', v), pan=-.05)
    sh = grid(L, grid(L, L.new(), '6353 6353 6353 6354', lambda v: d.hit('shake', v) * .7, pan=.35), '.... 6... .... 6...', lambda v: d.hit('claps', v) * .35, pan=-.1); bs = eq(sat(low(L, lambda m, v, du: up.note(m, v, du, .08), P, [[(0, .9, 'R'), (1.5, .45, 'R', .7), (2.5, .9, '5', .8)], [(0, .9, 'R'), (1.5, .45, '8', .7), (2.5, .5, '5', .8), (3.5, .45, 'a', .7)]], lo=33), 1.4), ('hp', 38), ('lp', 1500), ('pk', 90, 1, 3))
    cells = {0: [(0, 1, 1), (1.5, .5, 1), (2, 1.5, 0)], 1: [(.5, .5, -1), (1, 2, -1)], 2: [(0, .5, 2), (.5, .5, -1), (1.5, 1.5, -1), (3, 1, 1)]}; h1 = verb(echo(tune(L, lambda m, v, du: vb.note(m, v, du + 1.2, .6), P, key(0, penta=True), cells, [0, None, 1, None, 2, None, 1, None], lo=69, hi=88, vel=.55, seed=5 + c, pan=-.2), L.beat * .75, .4, .28), 2.4, .28); ka = I('kalimba'); h2 = verb(echo(tune(L, lambda m, v, du: ka.note(m, v), P, key(0, penta=True), cells, [None, 2, None, 0, None, 1, None, 2], lo=69, hi=83, vel=.6, seed=15 + c, pan=.35), L.beat * .5, .4, .3), 2, .25)
    pd = verb(pad(L, P[::2], 2, 52, 74, 4, 380, 500), 2.6, .3); R = lambda x, w=.16: verb(x, 1.3, w, .9, .9)
    return L, dict(marimba=(R(a), -21, 'c'), answer=(R(b), -23.5, 'h'), low=(R(lowm, .1), -24, 'b'), drums=(k, -21.5, 'd'), perc=(R(comp(pc, -20, 2.5)), -22.5, 'd'), shaker=(R(sh, .1), -27.5, 'd'), bass=(bs, -20.5, 'b'), hook=(h1, -25, 'h'), hook2=(h2, -26.5, 'h'), pad=(duck(L, pd, FOUR, .3), -28, 'p'))

def arcade(c):   # Synthwave: pulsing bass, big soft pads, FM bells
    L = Loop(102, 16); P = (['Am', 'Am', 'F', 'F', 'C', 'C', 'G', 'G'], ['F', 'F', 'G', 'G', 'Am', 'Am', 'Em', 'Em'])[c]; d = D()
    k = ekick(L, '9... .... 9... ....', 50, 150, .2, .3); sn = L.new(); grid(L, sn, '.... 9... .... 9...', lambda v: d.hit('snare', v) * .8 + 0); grid(L, sn, '.... 9... .... 9...', lambda v: clap(v, .09) * .16); sn = verb(comp(eq(sn, ('hp', 150), ('pk', 190, 1.2, 4)), -22, 4), .9, .45, 1.1, 1.3); hh = ehat(L, '6.4. 6.4. 6.4. 6.45', .028, 8000)
    n = lambda x, t: x * 10 ** ((t - 20 * np.log10(np.sqrt((x ** 2).mean()) + 1e-9)) / 20); dr = eq(sat(n(k, -20) + n(sn, -23) + n(hh, -34), 1.4), ('lp', 10500), ('hp', 34)); lt = verb(n(hh, -30) + n(ekick(L, '7... .... 7... ....', 50, 80, .18, .05), -26), .8, .1)
    bs = low(L, lambda m, v, du: synth(m, du, v, 2, 7, 0, 160, 1500, .1, 1.1, .003, .14, .5, .05, 1.3, .5), P, [(i * .5, .42, 'R' if i % 4 != 3 else '8', (1, .7, .85, .75)[i % 4]) for i in range(8)], lo=33); bs = eq(sat(bs, 1.5), ('hp', 38), ('lp', 3800))
    A = arp(L, P, lambda m, v, du, t: synth(m, du, v, 2, 10, 1, sweep_(t, 350, 900), sweep_(t, 900, 3200), .16, 1.2, .003, .16, .35, .12), [0, 1, 2, 4, 3, 2, 4, 1], 1, 60, 76, 3, vel=(1, .6, .75, .6)); A = echo(verb(A, 1.6, .2), L.beat * .75, .45, .32)
    pd = verb(chorus(pad(L, P[::2], 2, 52, 74, 4, 600, 1100, 14), .003, 6, .5), 2.8, .3, 1, 1.5); cells = {0: [(0, 1.5, 1), (1.5, .5, 1), (2, 1.8, 0)], 1: [(0, 1, -1), (1, .5, -1), (1.5, 2.2, 1)], 2: [(.5, .5, 1), (1, .5, 1), (1.5, .5, -1), (2, 1.8, -1)], 3: [(0, 3.5, -1)]}
    h1 = verb(echo(tune(L, lambda m, v, du: synth(m, du, v, 2, 9, 0, 700, 2600, .4, .9, .02, .4, .7, .25), P, key(0, penta=True), cells, [0, 3, 1, 3, 2, 3, 0, 1], lo=67, hi=84, vel=.6, seed=21 + c), L.beat * .75, .4, .3), 2.2, .3); h2 = verb(echo(tune(L, lambda m, v, du: fm(m, du + .6, v, 3.5, 1.7, .3, 1.1), P, key(0, penta=True), cells, [None, 2, None, 0, None, 1, None, 2], lo=74, hi=90, vel=.5, seed=23 + c, pan=.25), L.beat * .5, .45, .35), 2.6, .35)
    kb = hits(L, '9... .... 9... ....')
    return L, dict(drums=(dr, -19.5, 'd'), light=(lt, -27, 'd'), bass=(duck(L, bs, kb, .35, .22), -20, 'b'), arp=(eq(A, ('hp', 260)), -23.5, 'h'), pad=(duck(L, eq(pd, ('hp', 170), ('lp', 7000)), kb, .35), -22.5, 'c'), hook=(eq(h1, ('hp', 250), ('lp', 6500)), -25, 'h'), hook2=(h2, -28, 'h'))

def drive(c):   # Melodic house: a filter that opens and closes, plucks, off-beat bass
    L = Loop(120, 16); P = (['Fm9', 'Fm9', 'Dbmaj9', 'Dbmaj9', 'Abadd9', 'Abadd9', 'Ebsus4', 'Eb'], ['Dbmaj9', 'Dbmaj9', 'Eb', 'Eb', 'Cm7', 'Cm7', 'Fm9', 'Fm9'])[c]; d = D()
    k = ekick(L, '9... 9... 9... 9...', 48, 180, .23, .2); tp = L.new(); grid(L, tp, '.... 8... .... 8...', lambda v: clap(v, .1)); grid(L, tp, '.... 6... .... 6...', lambda v: d.hit('claps', v) * .6); tp = verb(eq(tp, ('hp', 380)), 1.2, .28); hh = ehat(L, '..8. ..8. ..8. ..8.', .055, 7000) + ehat(L, '3.13 3.13 3.13 3.14', .018, 9000, -.2); sh = grid(L, L.new(), '3243 3243 3243 3244', lambda v: d.hit('shake2', v) * .6, pan=.35)
    n = lambda x, t: x * 10 ** ((t - 20 * np.log10(np.sqrt((x ** 2).mean()) + 1e-9)) / 20); dr = eq(sat(n(k, -18.5) + n(tp, -30) + n(hh, -31) + n(sh, -37), 1.25), ('hp', 30), ('lp', 12500)); lt = verb(n(hh, -30) + n(sh, -33) + n(tp, -32), .8, .1)
    bs = low(L, lambda m, v, du: synth(m, du, v, 1, 0, 0, 130, 1200, .13, .9, .004, .2, .6, .05, 1.3, .7), P, ([(.5, .4, 'R'), (1.5, .4, 'R', .9), (2.5, .4, 'R'), (3.25, .2, '8', .7), (3.5, .4, 'R', .9)], [(.5, .4, 'R'), (1.25, .2, 'R', .7), (1.5, .4, '8', .8), (2.5, .4, 'R'), (3.5, .4, '5', .9)])[c], lo=29); bs = eq(sat(bs, 1.5), ('hp', 34), ('lp', 2400))
    pl = arp(L, P, lambda m, v, du, t: synth(m, du, v, 2, 9, 0, sweep_(t, 260, 700, 1), sweep_(t, 700, 3600, 1), .13, 1.3, .002, .14, .15, .16), ([0, 2, 1, 4, 3, 1, 2, 5], [0, 3, 1, 4, 2, 1, 5, 3])[c], 1, 60, 77, 4, vel=(1, .55, .75, .6, .9, .5, .8, .6), gate=.9); pl = echo(verb(pl, 1.8, .22), L.beat * .75, .5, .4, (400, 4200)); pd = verb(chorus(pad(L, P[::2], 2, 51, 74, 4, 450, 900, 12), .003, 5, .5), 3, .32, 1, 1.6)
    cells = {0: [(0, .75, 1), (.75, .75, 1), (1.5, 1.4, 0)], 1: [(0, .75, -1), (.75, .75, 1), (1.5, .5, -1), (2.5, 1.4, -1)], 2: [(.5, .5, 2), (1.5, 1, -1), (3, .9, 1)], 3: [(0, 3, -1)]}; pn = I('piano'); h1 = echo(verb(tune(L, lambda m, v, du: pn.note(m, v, du + .4, .4), P, key(8, penta=True), cells, [0, 3, 1, None, 2, 3, 1, None], lo=68, hi=84, vel=.58, seed=31 + c), 2.8, .35), L.beat * .75, .45, .35, (350, 3500)); h2 = echo(verb(tune(L, lambda m, v, du: synth(m, du, v, 3, 12, 0, 500, 1500, .5, .7, .03, .5, .8, .3), P, key(8, penta=True), cells, [None, 0, None, 2, None, 0, None, 1], lo=63, hi=80, vel=.5, seed=33 + c), 2.6, .35), L.beat * .75, .4, .3)
    return L, dict(drums=(dr, -18.5, 'd'), light=(lt, -27.5, 'd'), bass=(bs, -20, 'b'), pluck=(duck(L, eq(pl, ('hp', 230)), FOUR, .35, .25), -22, 'h'), pad=(duck(L, eq(pd, ('hp', 160), ('lp', 6500)), FOUR, .6, .34), -22, 'c'), hook=(duck(L, h1, FOUR, .25), -25, 'h'), hook2=(duck(L, eq(h2, ('hp', 220), ('lp', 5500)), FOUR, .4), -27, 'h'))

def techno(c):   # Deep dub techno: rumble, chord stabs lost in echo
    L = Loop(126, 16); P = (['Cm9', 'Cm9', 'Cm9', 'Abmaj7'], ['Fm9', 'Fm9', 'Cm9', 'Cm9'])[c]; d = D(); k = ekick(L, '9... 9... 9... 9...', 45, 210, .26, .16, .03); r = eq(sat(verb(k, 1.1, .9, .4, .7, .03, 11, 30, 0), 2.2), ('lp', 130), ('hp', 34), ('pk', 55, 1.2, 3)); r = duck(L, r, FOUR, .9, .3)
    hh = ehat(L, '..7. ..7. ..7. ..7.', .06, 6800) + ehat(L, ['3.13 .213 3.13 .213', '3.13 .213 3.13 .234'], .016, 9500, -.25); rd = eq(grid(L, L.new(), '5.4. 5.4. 5.4. 5.4.', lambda v: d.hit('ride', v, .6), pan=.3), ('hp', 3500), ('lp', 10500)); cl = verb(grid(L, L.new(), '.... 7... .... 7...', lambda v: clap(v, .07)), 1.6, .4); rm = echo(verb(grid(L, L.new(), ['..5. ...4 .... 6...', '..5. .... .4.. 6..3'], lambda v: eq(d.hit('stick', v), ('hp', 500)), pan=-.3), 1, .2), L.beat * .75, .5, .5)
    n = lambda x, t: x * 10 ** ((t - 20 * np.log10(np.sqrt((x ** 2).mean()) + 1e-9)) / 20); dr = eq(sat(n(k, -17.5) + n(hh, -31) + n(cl, -31.5), 1.3), ('hp', 28), ('lp', 12000)); lt = verb(n(hh, -31) + n(rm, -31), .8, .1); V = voice(P, 58, 74, 4)
    st = L.new(); pt = (['..8. .... ...6 ....', '..8. .... .... .5..'], ['.... ..8. .... ..5.', '.... ..8. ...5 ....'])[c]
    for bar in range(16):
        for i, x in enumerate(pt[bar % 2].replace(' ', '')):
            if x != '.':
                t = (bar * 4 + i * .25) / 64
                for j, m in enumerate(V[bar % 4]): L.add(st, synth(m, .14, int(x) / 9, 3, 13, 0, sweep_(t, 260, 650), sweep_(t, 700, 2400), .12, 1.5, .003, .12, .2, .16), bar * 4 + i * .25, 1, (j - 1.5) * .2, 0)
    st = echo(verb(st, 2.4, .35, .9, 1.4), L.beat * .75, .62, .75, (320, 2600), taps=12); bs = eq(sat(low(L, lambda m, v, du: synth(m, du, v, 1, 0, 0, 110, 700, .1, 1.2, .003, .12, .4, .04, 1.5, .5), P, ([(.5, .2, 'R'), (.75, .2, 'R', .7), (1.5, .2, 'R', .9), (2.75, .2, '8', .7), (3.5, .2, 'R', .9)], [(.5, .2, 'R'), (1.25, .2, 'R', .7), (1.75, .2, '7', .75), (2.5, .2, 'R', .9), (3.25, .2, 'R', .7)])[c], lo=29), 1.5), ('hp', 36), ('lp', 1500))
    sq = arp(L, P, lambda m, v, du, t: synth(m, du, v, 1, 0, 1, sweep_(t, 200, 520), sweep_(t, 400, 2200), .09, 2.2, .002, .1, .1, .06), [0, None, 2, 0, None, 1, 3, None, 0, 2, None, 1, 4, None, 2, None], 1, 60, 75, 4, vel=(.9, .6, .8, .55)); sq = echo(verb(sq, 1.4, .18), L.beat * .5, .45, .35); at = verb(chorus(pad(L, P[::2], 2, 55, 79, 4, 420, 700, 15), .004, 4, .5), 4, .5, .9, 1.8)
    return L, dict(drums=(dr, -18, 'd'), rumble=(r, -24, 'b'), light=(lt, -28, 'd'), ride=(verb(rd, .8, .1), -31, 'd'), bass=(bs, -22, 'b'), stab=(duck(L, eq(st, ('hp', 260)), FOUR, .4, .28), -22.5, 'c'), seq=(duck(L, eq(sq, ('hp', 300), ('lp', 6000)), FOUR, .3), -25.5, 'h'), pad=(duck(L, eq(at, ('hp', 220), ('lp', 5000)), FOUR, .65, .36), -25, 'p'))

def rush(c):   # Liquid drum and bass
    L = Loop(172, 32); P = (['Dm9', 'Dm9', 'Bbmaj9', 'Bbmaj9', 'Fmaj9', 'Fmaj9', 'C', 'C'], ['Bbmaj9', 'Bbmaj9', 'C6', 'C6', 'Am7', 'Am7', 'Dm9', 'Dm9'])[c]; d = D(); rh, pn = I('rhodes'), I('piano')
    dr = kitmix(L, ['9... .... ..8. ....', '9... .... ..8. ..3.'], ['.... 9..2 .2.. 9...', '.... 9..2 .2.. 9.2.'], '7.5. 7.5. 7.5. 7.53', (('shake', '.3.4 .3.4 .3.4 .3.4', .5, .35),), .12, 2.2, 11500, secs=.5); lt = kitmix(L, '7... .... ..6. ....', '.... 5... .... 5...', '6.4. 6.4. 6.4. 6.4.', snk='stick', warm=1.5, top=9500, hatk='pedal')
    bs = low(L, lambda m, v, du: bass808(m, du, v, .05, 1.6) + eq(synth(m, du, v, 2, 14, 0, 260, 500, .4, .6, .01, .4, .8, .06), ('hp', 110)) [:int((du + .08) * SR)] * .35 if False else bass808(m, du, v, .05, 1.6), P, [[(0, 1.4, 'R'), (2.5, 1.2, 'R', .85)], [(0, 1.4, 'R'), (1.75, .5, '5', .75), (2.5, 1.3, '8', .7)]], lo=29); rs = eq(low(L, lambda m, v, du: synth(m, du, v, 2, 16, 0, 220, 380, .4, .7, .02, .4, .8, .08, 1.6), P, [(0, 1.5, 'R'), (2.5, 1.3, 'R', .85)], lo=41), ('hp', 100), ('lp', 1400)); bs = eq(sat(bs + rs * .5 * np.sqrt((bs ** 2).mean() / (rs ** 2).mean()), 1.4), ('hp', 30))
    cr = chorus(verb(comp_(L, rh, P[::1], [[(0, 3, .9), (3.5, .5, .55)], [(1.5, 2.4, .75)]], lo=55, hi=74, vel=.62), 2, .25), .002, 9, .4); pd = verb(chorus(pad(L, P[::2], 2, 52, 76, 4, 480, 800, 13), .003, 6, .5), 3, .35, 1, 1.5); cells = {0: [(0, 1.5, 1), (1.5, 1, 1), (3, 1, -1)], 1: [(0, 1, 1), (1.5, 2, -1)], 2: [(.5, .5, 1), (1, 1, 1), (2.5, 1.4, -1)], 3: [(0, 3.5, -1)]}
    h1 = echo(verb(tune(L, lambda m, v, du: pn.note(m, v, du + .5, .5), P, key(5, penta=True), cells, [0, 1, 3, None, 2, 3, 1, None], lo=69, hi=86, vel=.55, seed=41 + c), 2.8, .35), L.beat * 1.5, .4, .33, (350, 3800)); vb = I('vibes'); h2 = echo(verb(tune(L, lambda m, v, du: vb.note(m, v, du + 1, .5), P, key(5, penta=True), cells, [None, None, 2, 1, None, None, 0, 3], lo=72, hi=88, vel=.5, seed=43 + c, pan=.25), 2.6, .35), L.beat * .75, .45, .35)
    pc = verb(grid(L, L.new(), ['..4. .5.. ..4. .6..', '..4. .5.. 4..5 .6.4'], lambda v: d.hit('bongo', v), pan=-.35), .9, .16)
    return L, dict(drums=(dr, -19, 'd'), light=(lt, -25, 'd'), perc=(pc, -30, 'd'), bass=(bs, -19.5, 'b'), chords=(eq(cr, ('hp', 190)), -22, 'c'), pad=(eq(pd, ('hp', 180), ('lp', 6500)), -24, 'p'), hook=(h1, -24.5, 'h'), hook2=(h2, -27, 'h'))

def tide(c):   # Ambient that still moves: slow arps, strings, a soft pulse
    L = Loop(80, 16); P = (['Dadd9', 'A', 'Bm7', 'Gmaj7'], ['Gmaj7', 'A6', 'F#m7', 'Bm7'])[c]; d = D(); ar = lambda m, v, du, t: synth(m, du, v, 2, 8, 1, sweep_(t, 300, 700, 1), sweep_(t, 500, 1900, 1), .3, .8, .01, .3, .3, .35)
    a = echo(verb(arp(L, P, ar, [0, 2, 4, 1, 3, 5, 2, 4], 2, 57, 74, 4, .5, vel=(.8, .5, .65, .5), gate=1), 3, .35, .9, 1.6), L.beat * .75, .5, .4, (300, 3000)); pd = verb(chorus(pad(L, P, 2, 50, 74, 4, 420, 700, 12), .004, 4, .5), 4, .4, .9, 1.8); vc = verb(eq(drone(L, I('cello'), P, 2, 45, 64, 3, .4, att=1.4), ('lp', 2600), ('hp', 80)), 3.6, .45, .8, 1.7); vn = verb(eq(drone(L, I('violins'), P, 2, 66, 83, 3, .35, att=1.6), ('lp', 4500), ('hp', 250)), 4, .6, .8, 1.8)
    pl = L.new(); grid(L, pl, '7... .... 6... ....', lambda v: kick(44, 40, .04, .32, 0, v), wob=.03); pl = eq(pl, ('lp', 260)); sh = verb(grid(L, L.new(), '3.2. 4.2. 3.2. 4.23', lambda v: eq(d.hit('shake2', v), ('hp', 2500), ('lp', 8000)), pan=.3), 1.6, .3); bs = low(L, lambda m, v, du: bass808(m, du, v, 0, 5), P, [(0, 7.6, 'R')], 2, lo=33); pn = I('piano')
    cells = {0: [(0, 3, 1)], 1: [(0, 1.5, 1), (2, 1.9, -1)], 2: [(1, 2.5, 1)], 3: [(0, 1, 1), (1, 1, 1), (2, 2, -1)]}; h1 = echo(verb(tune(L, lambda m, v, du: pn.note(m, v, du + 1.5, 1), P, key(2, penta=True), cells, [0, None, 1, None, 2, None, 3, None], 2, 69, 86, vel=.42, seed=51 + c), 4.5, .6, .8, 1.8), L.beat * 1.5, .4, .3, (300, 2600)); h2 = verb(tune(L, lambda m, v, du: fm(m, du + 2, v, 2, .5, 1, 2.5, .01), P, key(2, penta=True), cells, [None, 0, None, 2, None, 1, None, 0], 2, 74, 90, vel=.4, seed=53 + c, pan=.3), 5, .7, .8, 2)
    return L, dict(arp=(eq(a, ('hp', 220)), -23, 'h'), pad=(eq(pd, ('hp', 130), ('lp', 5000)), -21.5, 'c'), cello=(vc, -23.5, 'p'), violins=(vn, -26.5, 'p'), drums=(pl, -25, 'd'), shaker=(sh, -33, 'd'), bass=(eq(bs, ('lp', 300)), -25, 'b'), hook=(h1, -24.5, 'h'), hook2=(h2, -29, 'h'))

def float_(c):   # For meditation: no beat, nothing to follow
    L = Loop(60, 16); P = (['Cadd9', 'Am7', 'Fmaj7', 'Gsus4'], ['Fmaj7', 'Cadd9', 'Dm7', 'Cadd9'])[c]; pd = verb(chorus(pad(L, P, 4 if False else 2, 48, 72, 4, 320, 350, 10, .8), .004, 3, .5), 5, .5, .8, 2); vc = verb(eq(drone(L, I('cello'), P, 2, 43, 62, 3, .3, att=2), ('lp', 1800), ('hp', 70)), 4.5, .55, .7, 2); vn = verb(eq(drone(L, I('violas'), P, 2, 57, 76, 3, .3, att=2.2), ('lp', 2800), ('hp', 180)), 5, .7, .7, 2)
    pn, vb = I('piano'), I('vibes'); cells = {0: [(0, 3, 1)], 1: [(1, 3, -1)], 2: [(0, 2, 1), (2, 2, 0)]}; h1 = verb(tune(L, lambda m, v, du: pn.note(m, v, du + 3, 2), P, key(0, penta=True), cells, [0, None, None, 1, 2, None, None, None], 2, 67, 84, vel=.3, seed=61 + c), 6, .8, .7, 2); h2 = verb(tune(L, lambda m, v, du: vb.note(m, v, du + 3, 2), P, key(0, penta=True), cells, [None, None, 0, None, None, 1, None, None], 2, 72, 88, vel=.3, seed=63 + c, pan=.2), 6, .8, .7, 2); bs = low(L, lambda m, v, du: bass808(m, du, v, 0, 6), P, [(0, 7.6, 'R')], 2, lo=36)
    return L, dict(pad=(eq(pd, ('hp', 110), ('lp', 3800)), -21, 'c'), cello=(vc, -23.5, 'p'), violas=(vn, -26, 'p'), bass=(eq(bs, ('lp', 260)), -27, 'b'), hook=(h1, -27, 'h'), hook2=(h2, -29, 'h'))

ALL = dict(keys=keys, piano=piano, guitar=guitar, strings=strings, sunny=sunny, wood=wood, arcade=arcade, drive=drive, techno=techno, rush=rush, tide=tide, float=float_)
