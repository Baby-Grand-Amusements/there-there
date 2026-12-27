"""Cuts the game's sounds out of the public-domain recordings in recordings.json. They stay dry: the game adds the room.
usage: foley.py KOKORO_DIR CACHE_DIR [name ...]      (Kokoro is only needed for the hum)"""
import sys, os, json, subprocess, urllib.request, numpy as np
from scipy.signal import butter, sosfilt, sosfiltfilt, resample_poly
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, '../audio/sfx'); INDEX = os.path.join(HERE, '../audio/sfx.json'); SR = 44100; rng = np.random.default_rng(307)
KOKORO, CACHE = sys.argv[1:3]; WANT = sys.argv[3:]; REC = json.load(open(os.path.join(HERE, 'recordings.json')))
_c = {}
def rec(name, a=0, b=None):
    if name not in _c:
        f = os.path.join(CACHE, name + os.path.splitext(REC[name]['url'])[1]); os.makedirs(CACHE, exist_ok=True)
        if not os.path.exists(f): urllib.request.urlretrieve(REC[name]['url'], f)
        x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).astype(float)
        _c[name] = sosfiltfilt(butter(2, 45, 'high', fs=SR, output='sos'), x)
    x = _c[name]; return x[int(a * SR):int(b * SR) if b else None]
def fade(x, a=.005, b=.05):
    x = np.array(x, float); a, b = min(int(a * SR), len(x) // 2), min(int(b * SR), len(x) // 2)
    if a: x[:a] *= np.sin(np.linspace(0, np.pi / 2, a)) ** 2
    if b: x[-b:] *= np.cos(np.linspace(0, np.pi / 2, b)) ** 2
    return x
def f(x, kind, hz, o=2): return sosfilt(butter(o, hz, kind, fs=SR, output='sos'), x)
def slow(x, k): n = int(len(x) * k); return np.interp(np.linspace(0, len(x) - 1, n), np.arange(len(x)), x)     # like a tape: longer and lower
def pk(x, db=-3): return x * 10 ** (db / 20) / (np.abs(x).max() + 1e-9)
S = {}
def sound(name, frm, fn, **k): S[name] = (frm if isinstance(frm, list) else [frm], fn, k)

def walk(prefix, name, cuts, n0=0):     # one real walk, cut only in the gaps between the steps
    for i, (t, u) in enumerate(zip(cuts, cuts[1:])): sound(f'{prefix}{n0 + i}', name, lambda t=t, u=u: fade(rec(name, t - .03, u - .02), .012, .12))
walk('bare', 'bare1', [.27, .93, 1.70, 2.37, 2.95, 3.72, 4.35]); walk('bare', 'bare2', [1.20, 1.84, 2.48, 3.12, 3.68], 6); walk('shoe', 'shoes', [.38, 1.07, 1.87, 2.40, 3.08, 3.74, 4.40, 4.98])
for i, a in enumerate((.40, 1.40, 2.39, 3.39, 4.39)): sound(f'tick{i}', 'clock', lambda a=a: fade(rec('clock', a, a + .32), .003, .1))
sound('creak0', 'boards', lambda: fade(rec('boards', .32, 1.2), .004, .12)); sound('creak1', 'cupboard', lambda: fade(rec('cupboard', .36, .80), .004, .1)); sound('creak2', 'cupboard', lambda: fade(rec('cupboard', 1.44, 1.95), .004, .1))
sound('doorOpen', 'hinge', lambda: fade(rec('hinge', .72, 1.88), .02, .06)); sound('doorShut', 'hinge', lambda: fade(rec('hinge', 2.84, 4.75), .03, .1)); sound('doorSlow', 'hinge', lambda: fade(rec('hinge', .35, 4.95), .02, .15))
sound('latch', 'handle', lambda: fade(rec('handle', .035, .50), .003, .1)); sound('thud', 'doorshut', lambda: fade(rec('doorshut', .245, 1.15), .003, .3)); sound('rattle', ['handle', 'doorshut'], lambda: np.concatenate([fade(rec('handle', .035, .26), .003, .04), fade(rec('handle', .04, .24), .003, .04) * .8, fade(rec('doorshut', .10, .24), .003, .05) * 2]))
sound('slam', ['slam', 'bang'], lambda: (lambda a, b: np.pad(pk(a), (0, max(0, len(b) - len(a)))) + np.pad(pk(f(b, 'low', 400), -4), (0, max(0, len(a) - len(b)))))(fade(rec('slam', .035, .85), .001, .2), fade(rec('bang', 1.63, 2.6), .001, .3)))
sound('knock0', 'knock', lambda: fade(rec('knock', .575, 1.1), .002, .15)); sound('knock1', 'knock', lambda: fade(rec('knock', .155, .33), .002, .04)); sound('knocks', 'bang', lambda: fade(rec('bang', 1.075, 2.55), .001, .3))
sound('asleepIn', 'sleeper', lambda: fade(rec('sleeper', 3.52), .12, .35)); sound('asleepOut', 'sleeper', lambda: fade(rec('sleeper', 1.36, 3.12), .08, .35))
sound('otherOut', 'breath', lambda: fade(f(slow(rec('breath', .5, 3.2), 1.22), 'high', 80), .15, .6)); sound('otherIn', 'breath', lambda: fade(f(slow(rec('breath', 0, .53), 1.5), 'high', 80), .1, .12))
sound('gasp', 'breath', lambda: fade(f(slow(rec('breath', .02, .53), .72), 'high', 300), .05, .02)); sound('sigh', 'breath', lambda: fade(f(slow(rec('breath', .52, 1.9), .74), 'high', 250), .08, .5)); sound('scared', 'scared', lambda: fade(rec('scared', 2.55, 4.7), .03, .2))
sound('covers0', 'cloth', lambda: fade(rec('cloth'), .01, .15)); sound('covers1', 'cloth3', lambda: fade(rec('cloth3'), .01, .1)); sound('mattress', 'boards', lambda: fade(f(rec('boards', .32, 1.2), 'low', 2500, 1), .004, .15))
def loop(x, t=1.5):
    n = int(t * SR); w = np.sin(np.linspace(0, np.pi / 2, n)); y = x[:-n].copy(); y[:n] = y[:n] * w + x[-n:] * w[::-1]; return y
sound('room', 'roomtone', lambda: loop(f(rec('roomtone', 2, 17.5), 'low', 6000)), db=-6); sound('fridge', 'fridge', lambda: loop(f(f(rec('fridge', 2, 15.5), 'high', 38), 'low', 420)), db=-6)
def static():
    n = 5 * SR; cr = (rng.random(n) < .0012) * rng.normal(size=n) * 6; return loop(f(f(rng.normal(size=n) * .35 + cr, 'high', 300), 'low', 4800) * (.6 + .4 * np.sign(np.sin(2 * np.pi * 50 * np.arange(n) / SR))), .5)
sound('tear', 'made', static); sound('hiss', 'made', lambda: loop(f(f(rng.normal(size=5 * SR), 'high', 500), 'low', 5200), .5))

def hum(base, T1, T2):
    """a closed mouth and two falling notes: the tune of "there, there", with a breath before it"""
    sys.argv = ['x', KOKORO, '.']; sys.path.insert(0, HERE); import voices as V, dsp as D
    V.speak('hello', V.CHILD, 1.0); x, _ = V.K.create('hˈmː, hˈmː.', voice=.5 * V.K.get_voice_style('am_michael') + .5 * V.K.get_voice_style('af_heart'), speed=.7, is_phonemes=True)
    f0, sp, ap = D.analyse(x.astype(float)); v = np.flatnonzero(f0 > 0); v = v[len(v) // 4:len(v) // 3]; MS, MA = sp[v].mean(0), ap[v].mean(0)
    n = int((T1 + T2) * 200); k = np.arange(n) / 200; g = 1 / (1 + np.exp(-(k - T1) / .05)); hz = base * (1.189 * (1 - g) + g) * (1 + D.drift(n, 900, .007)) * (1 - .05 * np.exp(-k / .09))
    am = np.clip(np.minimum(k / .22, (k[-1] - k) / .7), 0, 1) * (1 - .45 * np.exp(-((k - T1) / .07) ** 2)) * (1 + .10 * D.drift(n, 700, 1))
    x = resample_poly(D.synth(hz, np.repeat(MS[None], n, 0) * (am[:, None] ** 2 + 1e-7), np.repeat(np.clip(MA * 1.25 + .03, 0, 1)[None], n, 0)), 147, 80)
    b = rec('breath', .5, 3.2); air = f(slow(b, len(x) / len(b))[:len(x)], 'low', 2600); q = min(len(air), len(x)); e = np.interp(np.arange(q) / SR, k, am); x = x[:q] / np.abs(x).max() + .55 * air[:q] / np.abs(air).max() * e ** .7
    i = pk(fade(f(slow(rec('breath', 0, .53), 1.25), 'high', 200), .1, .12)) * .5; return np.concatenate([i, np.zeros(int(.09 * SR)), pk(x)])
for i, a in enumerate(((104, 1.0, 1.7), (104, 1.0, 2.0), (98, 1.3, 2.6), (92, 1.5, 3.0))): sound(f'hum{i}', ['made', 'breath'], lambda a=a: hum(*a))

def mixed(*xs):
    n = max(len(x) + int(t * SR) for x, t in xs); y = np.zeros(n)
    for x, t in xs: i = int(t * SR); y[i:i + len(x)] += x
    return y
# night 4: a hand brush on boards
for i, (a, k) in enumerate(((.55, 1.7), (1.62, 1.9), (2.75, 1.6), (3.6, 1.8))): sound(f'sweep{i}', 'bristles', lambda a=a, k=k: (lambda x: f(f(x, 'high', 260), 'low', 5200) * np.sin(np.pi * np.linspace(0, 1, len(x)) ** .7) ** 1.3)(slow(rec('bristles', a, a + .42), k)))
# night 5: the telephone, and somebody by the wall
sound('ring', 'bell', lambda: fade(f(rec('bell', .85, 3.0), 'high', 500), .004, .05)); sound('lift', 'clatter1', lambda: fade(rec('clatter1'), .002, .1)); sound('drop', ['clatter3', 'doorshut'], lambda: mixed((pk(fade(rec('clatter3', .30, 1.8), .002, .2)), 0), (pk(f(fade(rec('doorshut', .245, .6), .002, .2), 'low', 300), -9), .02)))
sound('slide', ['cloth', 'doorshut'], lambda: (lambda x: mixed((pk(f(f(x, 'low', 2400), 'high', 120) * np.linspace(.5, 1, len(x)) ** 1.5), 0), (pk(f(fade(rec('doorshut', .245, .8), .004, .3), 'low', 240), -5), len(x) / SR - .12)))(slow(fade(rec('cloth', .11), .03, .1), 2.6)))
def voice(phon, who, speed=.8):
    sys.argv = ['x', KOKORO, '.']; sys.path.insert(0, HERE); import voices as V, dsp as D
    V.speak('hello', V.CHILD, 1.0); x, _ = V.K.create(phon, voice=sum(w * V.K.get_voice_style(v) for v, w in who.items()), speed=speed, is_phonemes=True); f0, sp, ap = D.analyse(x.astype(float)); return D, f0, sp, ap
MUM = {'af_heart': .7, 'af_nicole': .3}; KID = {'zf_xiaoyi': .35, 'af_jessica': .65}
def vowel(phon, who): D, f0, sp, ap = voice(phon, who); v = np.flatnonzero(f0 > 0); v = v[len(v) // 3:len(v) * 2 // 3]; return D, sp[v].mean(0), ap[v].mean(0)
def sobs(who, hz, beats, throat=1.0, seed=1, hush=.35):
    """short voiced breaths that catch and fall, with a shaky breath in between: [(start, length, pitch factor, loudness)]"""
    r = np.random.default_rng(seed); D, MS, MA = vowel('hˈʌː ʌː.', who); T = beats[-1][0] + beats[-1][1] + .35; n = int(T * 200); hz_, am = np.zeros(n), np.zeros(n)
    for t, l, q, g in beats:
        k = np.arange(int(l * 200)); u = k / len(k); i = int(t * 200); e = np.minimum(1, u / .12) * (1 - u) ** .9; hz_[i:i + len(k)] = hz * q * (1.06 - .28 * u + .05 * np.sin(u * 34 + r.random() * 6)) ; am[i:i + len(k)] = g * e
    if throat != 1: MS = D.shorten_throat(np.repeat(MS[None], 2, 0), throat)[0]
    x = resample_poly(D.synth(hz_ * (1 + r.normal(size=n) * .006), np.repeat(MS[None], n, 0) * (am[:, None] ** 2 + 1e-8), np.repeat(np.clip(MA + (1 - MA) * hush, 0, 1)[None], n, 0)), 147, 80); return x
def cry(who, hz, beats, throat, seed, breaths, hush=.35):
    y = [(pk(sobs(who, hz, beats, throat, seed, hush)), .0)]
    for t, k, g in breaths: y.append((pk(fade(f(slow(rec('breath', .02, .53), k), 'high', 420), .06, .05)) * g, t))
    return f(mixed(*y), 'low', 7000)
A_ = [(.0, .24, 1.0, 1), (.27, .17, .95, .7), (.48, .15, .9, .5)]; B_ = [(.0, .30, 1.06, 1), (.36, .18, .98, .75), (.58, .16, .93, .6), (.78, .13, .88, .4)]
sound('sob', ['made', 'breath'], lambda: cry(MUM, 330, A_, 1, 1, [(.72, .62, .5)])); sound('cry0', ['made', 'breath'], lambda: cry(MUM, 300, A_, 1, 2, [(.75, .7, .55)], .5)); sound('cry1', ['made', 'breath'], lambda: cry(MUM, 285, B_, 1, 3, [(1.02, .8, .5)], .55))
C_ = [(.0, .42, 1.0, .8), (.50, .30, 1.06, 1), (.86, .24, .96, .7)]; D_ = [(.0, .55, 1.04, 1), (.66, .22, .95, .6), (.94, .20, .9, .5)]
sound('weep0', ['made', 'breath'], lambda: cry(KID, 400, C_, 1.22, 4, [(1.2, .55, .5)], .15)); sound('weep1', ['made', 'breath'], lambda: cry(KID, 380, D_, 1.22, 5, [(1.25, .6, .5)], .2))
# night 6: a bath nobody is having
sound('taps', ['filling', 'water'], lambda: loop(mixed((pk(rec('filling', .1, 4.9)), 0), (pk(f(np.tile(rec('water', .02, 3.3), 2)[:int(4.8 * SR)], 'high', 300), -9), 0)), .6), db=-6); sound('rings', ['chain', 'cloth'], lambda: mixed((pk(f(fade(rec('chain'), .002, .1), 'high', 900), -4), 0), (pk(f(fade(rec('chain'), .002, .1), 'high', 900), -8), .16), (pk(fade(rec('cloth'), .02, .15)), .03)))
sound('peel', ['paper2', 'paper4'], lambda: mixed((pk(fade(slow(rec('paper4'), 1.35), .01, .05), -5), 0), (pk(fade(rec('paper2'), .01, .1)), .62)))
# night 8 and the morning after
sound('wind', 'gale', lambda: loop(rec('gale', .05, 4.95), 1.0), db=-6); sound('birds', 'birds', lambda: loop(f(rec('birds', .05, 4.95), 'high', 900), .8), db=-6); sound('dish0', 'dish1', lambda: fade(rec('dish1'), .002, .1)); sound('dish1', 'dish2', lambda: fade(rec('dish2'), .002, .1)); sound('dish2', 'dish3', lambda: fade(rec('dish3'), .002, .1)); sound('toast', ['spring', 'switch'], lambda: mixed((pk(fade(rec('switch', 0, .2), .001, .08)), 0), (pk(f(fade(rec('spring', 0, .6), .002, .4), 'high', 500), -8), .01)))
def tune():
    """a slow waltz of our own on a cheap kitchen radio"""
    b = .42; notes = [(0, 72, 2), (2, 76, 1), (3, 79, 2), (5, 77, 1), (6, 76, 2), (8, 74, 1), (9, 72, 3), (12, 74, 2), (14, 77, 1), (15, 81, 2), (17, 79, 1), (18, 77, 1), (19, 76, 1), (20, 74, 1), (21, 72, 3)]; chords = [(48, 52, 55), (48, 52, 55), (53, 57, 60), (48, 52, 55), (50, 53, 57), (53, 57, 60), (55, 59, 62), (48, 52, 55)]; y = np.zeros(int((24 * b + 1.2) * SR)); hz = lambda m: 440 * 2 ** ((m - 69) / 12)
    def add(t, l, m, g, clar):
        n = int(l * SR); k = np.arange(n) / SR; q = hz(m) * k * 2 * np.pi + (.18 * np.sin(k * 31) if clar else 0); e = np.minimum(1, k / (.03 if clar else .004)) * (np.clip((l - k) / .08, 0, 1) if clar else np.exp(-k * 5)); w = sum(np.sin(q * h) / h ** 1.1 for h in ((1, 3, 5, 7) if clar else (1, 2, 3, 4, 5, 6))); i = int(t * SR); y[i:i + n] += (g * e * w)[:len(y) - i]
    for t, m, l in notes: add(t * b, l * b * 1.02, m, .5, True)
    for i, c in enumerate(chords): add(i * 3 * b, 1.1, c[0] - 0, .5, False); [add((i * 3 + j) * b, .7, m, .22, False) for j in (1, 2) for m in c[1:]]
    y = f(f(y, 'high', 420, 3), 'low', 2700, 3); return np.tanh(y / np.abs(y).max() * 2) + .01 * f(rng.normal(size=len(y)), 'band', (500, 3000))
sound('radio', 'made', lambda: fade(tune(), .3, .8), db=-6)
# night 9
sound('torchOn', 'switch', lambda: fade(rec('switch', 0, .25), .001, .1))
def scream():
    D, MS, MA = vowel('ˈɑːː ɑː.', MUM); T = 1.05; n = int(T * 200); u = np.arange(n) / n; hz = np.interp(u, [0, .10, .22, .60, .85, 1], [560, 980, 1180, 1120, 900, 640]) * (1 + .018 * np.sin(u * T * 2 * np.pi * 8.5) + rng.normal(size=n) * .012); am = np.interp(u, [0, .03, .7, 1], [0, 1, .85, 0]); MS = D.shorten_throat(np.repeat(MS[None], 2, 0), 1.12)[0]
    x = pk(resample_poly(D.synth(hz, np.repeat(MS[None], n, 0) * (am[:, None] ** 2 + 1e-8), np.repeat(np.clip(MA + (1 - MA) * .22, 0, 1)[None], n, 0)), 147, 80), 0); t = np.arange(len(x)) / SR; x *= 1 + .55 * np.sin(2 * np.pi * 74 * t + 1.5 * np.sin(2 * np.pi * 9 * t)); s = pk(slow(rec('shriek'), .8), -7); y = mixed((x, 0), (f(s, 'high', 500), .0)); y = np.tanh(y * 2.4); return fade(f(y, 'high', 380), .002, .06)
sound('scream', ['made', 'shriek'], scream, db=-1)

if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True); idx = json.load(open(INDEX)) if WANT and os.path.exists(INDEX) else {}
    for name, (frm, fn, k) in S.items():
        if WANT and name not in WANT: continue
        x = pk(fn(), k.get('db', -3)); idx[name] = {'t': round(len(x) / SR, 3), 'from': frm}
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-b:a', '80k', os.path.join(OUT, name + '.mp3')], input=x.astype(np.float32).tobytes(), check=True)
    json.dump(idx, open(INDEX, 'w'), indent=1); print(len(idx), 'sounds', round(sum(s['t'] for s in idx.values())), 's')
