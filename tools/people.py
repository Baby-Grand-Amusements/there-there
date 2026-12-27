"""Builds the people from MakeHuman's public-domain (CC0) body: shaped, dressed, given hair, and posed here. One shape per pose; the game only blends between them.
usage: people.py CACHE_DIR      writes assets/people.bin and people.json.   Metres, y up, facing +z, origin on the floor between the feet."""
import sys, os, json, math, urllib.request, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); ASSETS = os.path.join(HERE, '../assets'); CACHE = sys.argv[1]; URL = 'https://raw.githubusercontent.com/makehumancommunity/makehuman/master/makehuman/data/'; rng = np.random.default_rng(307)
def get(p):
    f = os.path.join(CACHE, p)
    if not os.path.exists(f): os.makedirs(os.path.dirname(f), exist_ok=True); urllib.request.urlretrieve(URL + p, f)
    return f
BASE = []; GROUP = {}; g_ = None
for l in open(get('3dobjs/base.obj')):
    p = l.split()
    if p and p[0] == 'v': BASE.append([float(x) for x in p[1:4]])
    elif p and p[0] == 'g': g_ = p[1]
    elif p and p[0] == 'f': GROUP.setdefault(g_, []).append([int(q.split('/')[0]) - 1 for q in p[1:]])
BASE = np.array(BASE); SK = json.load(open(get('rigs/default.mhskel'))); WT = json.load(open(get('rigs/default_weights.mhw')))['weights']; BONES = []
def order(b): (order(SK['bones'][b]['parent']) if SK['bones'][b]['parent'] and SK['bones'][b]['parent'] not in BONES else None); (BONES.append(b) if b not in BONES else None)
for b_ in SK['bones']: order(b_)
IX = {b: i for i, b in enumerate(BONES)}; PAR = [IX[SK['bones'][b]['parent']] if SK['bones'][b]['parent'] else -1 for b in BONES]; WB = np.zeros((len(BASE), len(BONES)), np.float32)
for b, l in WT.items():
    for i, w in l: WB[int(i), IX[b]] += w
WB /= np.maximum(WB.sum(1, keepdims=True), 1e-6)
def target(p):
    d = np.zeros_like(BASE)
    for l in open(get(f'targets/{p}.target')):
        q = l.split()
        if len(q) == 4 and q[0] != '#': d[int(q[0])] = [float(x) for x in q[1:]]
    return d
def shape(**t): return (BASE + sum(target(k) * w for k, w in t['t'].items())) * .1

def rot(ax, deg):
    a = math.radians(deg); u = np.array(ax, float); u /= np.linalg.norm(u); c, s = math.cos(a), math.sin(a); K = np.array([[0, -u[2], u[1]], [u[2], 0, -u[0]], [-u[1], u[0], 0]]); return np.eye(3) + s * K + (1 - c) * K @ K
X, Y, Z = (1, 0, 0), (0, 1, 0), (0, 0, 1)
def R(*steps): m = np.eye(3); [None for a, d in steps if (m := rot(a, d) @ m) is None]; return m
def between(a, b):
    a, b = a / np.linalg.norm(a), b / np.linalg.norm(b); c = np.cross(a, b); s = np.linalg.norm(c); return np.eye(3) if s < 1e-6 else rot(c, math.degrees(math.atan2(s, float(a @ b))))
def square(along, face):
    a = along / np.linalg.norm(along); f = face - a * (face @ a); f = f / np.linalg.norm(f); return np.stack([a, f, np.cross(a, f)], 1)
def about(p, r): m = np.eye(4); m[:3, :3] = r; m[:3, 3] = p - r @ p; return m
def at(m, p): return m[:3, :3] @ p + m[:3, 3]

class Rig:
    def __init__(s, V): s.V = V; J = SK['joints']; s.h = np.array([V[J[SK['bones'][b]['head']]].mean(0) for b in BONES]); s.t = np.array([V[J[SK['bones'][b]['tail']]].mean(0) for b in BONES])
    def j(s, b): return s.h[IX[b]]
    def stretch(s, k):
        """make bones longer and thinner: {bone prefix: (along, across)}"""
        M = np.zeros((len(BONES), 4, 4)); nh = s.h.copy()
        for i, b in enumerate(BONES):
            p = PAR[i]; nh[i] = s.h[i] if p < 0 else at(M[p], s.h[i]); a, c = next((v for q, v in k.items() if b.startswith(q)), (1, 1)); d = s.t[i] - s.h[i]; d = d / max(np.linalg.norm(d), 1e-6); m = np.eye(4); m[:3, :3] = c * np.eye(3) + (a - c) * np.outer(d, d); m[:3, 3] = nh[i] - m[:3, :3] @ s.h[i]; M[i] = m
        return M
    def pose(s, turn={}, reach={}, plant={}, hold={}, move=(0, 0, 0), spin=None):
        """turn: extra rotation per bone. reach: {'L': (wrist target, which way the elbow points)}. plant: {'L': (ankle target, which way the knee points, foot rotation)}. hold: a bone's absolute rotation"""
        M = [None] * len(BONES); root = np.eye(4); root[:3, :3] = np.eye(3) if spin is None else spin; root[:3, 3] = np.array(move) + s.h[0] - root[:3, :3] @ s.h[0]; bend = {}
        for side in 'LR':
            for spec, up, lo, end in ((reach, 'upperarm01', 'lowerarm01', 'wrist'), (plant, 'upperleg01', 'lowerleg01', 'foot')):
                if side in spec: bend[f'{up}.{side}'] = ('up', spec[side], f'{lo}.{side}', f'{end}.{side}'); bend[f'{lo}.{side}'] = ('lo', spec[side], None, f'{end}.{side}')
        for i, b in enumerate(BONES):
            P = root if PAR[i] < 0 else M[PAR[i]]; h = at(P, s.h[i]); r = np.eye(3)
            if b in bend:
                kind, spec, lo, end = bend[b]; T, pole = np.array(spec[0], float), np.array(spec[1], float); e = at(P, s.h[IX[end]])
                if kind == 'up':
                    k = at(P, s.h[IX[lo]]); a, c = np.linalg.norm(k - h), np.linalg.norm(e - k); d = T - h; L = min(np.linalg.norm(d), (a + c) * .999); u = d / np.linalg.norm(d); pole = pole - u * (pole @ u); pole /= np.linalg.norm(pole); x = (a * a - c * c + L * L) / (2 * L); y = math.sqrt(max(a * a - x * x, 0)); r = between(k - h, u * x + pole * y)
                else: r = between(e - h, T - h)
            if b in turn: r = r @ turn[b] if b in bend else turn[b]
            m = about(h, r) @ P
            if b in hold: m = np.eye(4); m[:3, :3] = hold[b]; m[:3, 3] = h - hold[b] @ s.h[i]
            if b.startswith('foot.') and b[-1] in plant: q = plant[b[-1]][2] if len(plant[b[-1]]) > 2 else np.eye(3); m = np.eye(4); m[:3, :3] = q; m[:3, 3] = h - q @ s.h[i]
            M[i] = m
        return np.array(M)
def skin(M, V, W): A = np.einsum('vb,bij->vij', W, M.astype(np.float32)); return np.einsum('vij,vj->vi', A[:, :3, :3], V) + A[:, :3, 3]

def normals(V, F):
    n = np.zeros_like(V); F = np.asarray(F); T = np.concatenate([F[:, [0, 1, 2]], F[:, [0, 2, 3]]]) if F.shape[1] == 4 else F; c = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); [np.add.at(n, T[:, k], c) for k in range(3)]; return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)
def take(V, W, faces): F = np.asarray(faces); u, inv = np.unique(F, return_inverse=True); return V[u], W[u], inv.reshape(F.shape)
def finer(V, W, F):
    """each quad into four, then relaxed a little"""
    E = {}; nv, nw = [V], [W]; n = len(V); mv, mw, out = [], [], []
    def mid(a, b):
        nonlocal n; k = (a, b) if a < b else (b, a)
        if k not in E: E[k] = n; n += 1; mv.append((V[a] + V[b]) / 2); mw.append((W[a] + W[b]) / 2)
        return E[k]
    for f in F: a, b, c, d = map(int, f); ab, bc, cd, da = mid(a, b), mid(b, c), mid(c, d), mid(d, a); m = n; n += 1; mv.append((V[a] + V[b] + V[c] + V[d]) / 4); mw.append((W[a] + W[b] + W[c] + W[d]) / 4); out += [[a, ab, m, da], [ab, b, bc, m], [m, bc, c, cd], [da, m, cd, d]]
    V2, W2, F2 = np.concatenate([V, mv]), np.concatenate([W, mw]), np.array(out); s = np.zeros_like(V2); k = np.zeros(len(V2)); [(np.add.at(s, F2[:, i], V2[F2[:, j]]), np.add.at(k, F2[:, i], 1)) for i in range(4) for j in ((i + 1) % 4, (i - 1) % 4)]; return V2 * .5 + s / k[:, None] * .5, W2, F2

def smooth(V, F, n, mask=None, pin=True):
    """relax a surface; mask says how much each point may move, and open edges stay put"""
    E = np.unique(np.sort(np.concatenate([F[:, [i, (i + 1) % 4]] for i in range(4)]), axis=1), axis=0, return_counts=True); e, c = E; k = np.zeros(len(V)); np.add.at(k, e[:, 0], 1); np.add.at(k, e[:, 1], 1); m = np.ones(len(V)) if mask is None else mask.copy()
    if pin: m[np.unique(e[c == 1])] = 0
    for _ in range(n): s = np.zeros_like(V); np.add.at(s, e[:, 0], V[e[:, 1]]); np.add.at(s, e[:, 1], V[e[:, 0]]); V = V + (s / np.maximum(k, 1)[:, None] - V) * (m * .6 * (k > 0))[:, None]
    return V
def share(W, *start): return W[:, [i for i, b in enumerate(BONES) if b.startswith(start)]].sum(1)

class Person:
    def __init__(s, V, stretch=None):
        s.rig = Rig(V); s.V = V if not stretch else skin(s.rig.stretch(stretch), V, WB)
        if stretch: s.rig = Rig(s.V)
        s.foot = s.V[[i for f in GROUP['body'] for i in f], 1].min(); s.parts = []; s.frames = {}; s.phone = None
    def add(s, V, W, F, col): s.parts.append((V, W, np.asarray(F), np.broadcast_to(col, (len(V), 3)).copy()))
    def body(s, keep, paint):
        F = [f for f in GROUP['body'] if keep(s.V[f].mean(0))]; V, W, F = take(s.V, WB, F); s.add(V, W, F, paint(V, W))
    def eyes(s, white=(.55, .52, .48), iris=(.035, .022, .014)):
        for side in 'lr': V, W, F = take(s.V, WB, GROUP[f'helper-{side}-eye']); V, W, F = finer(V, W, F); c = V.mean(0); d = np.linalg.norm((V - c)[:, :2], axis=1) + (V[:, 2] < c[2]) * 9; r = np.linalg.norm(V - c, axis=1).max(); V = c + (V - c) * .985; s.add(V, W, F, np.where((d < r * .56)[:, None], np.where((d < r * .24)[:, None], .004, np.array(iris)), np.array(white)))
        for q in ('helper-l-eyelashes-1', 'helper-l-eyelashes-2', 'helper-r-eyelashes-1', 'helper-r-eyelashes-2'): V, W, F = take(s.V, WB, GROUP[q]); s.add(V, W, F, (.012, .008, .006))
    def mouth(s, k=1):
        for q, c in (('helper-upper-teeth', (.5, .46, .38)), ('helper-lower-teeth', (.42, .38, .32)), ('helper-tongue', (.22, .06, .05))): V, W, F = take(s.V, WB, GROUP[q]); s.add(V, W, F, np.array(c) * (k if q != 'helper-tongue' else k * k * .5))
    def gown(s, col, hem, sleeve, ease=.012, folds=.011, seed=1, flare=.05, follow=1.0):
        """a loose top from the body's own outline, and a skirt with folds that deepen towards the hem"""
        T = GROUP['helper-tights']; sk = np.array([i for f in GROUP['helper-skirt'] for i in f]); waist = s.V[sk, 1].max(); chest = s.rig.j('spine01')[1]; start = s.rig.j('upperarm01.L')[1] * .30 + waist * .70; arm = {k: s.rig.j(f'upperarm01.{k}') for k in 'LR'}; wrist = {k: s.rig.j(f'wrist.{k}') for k in 'LR'}; neck = s.rig.j('neck02')[1]
        def top(c):
            k = 'L' if c[0] > 0 else 'R'; d = wrist[k] - arm[k]; t = (c - arm[k]) @ d / (d @ d); return c[1] > start - .05 and (abs(c[0]) < abs(arm[k][0]) + .01 and c[1] < neck - .012 or t < sleeve and abs(c[0]) > abs(arm[k][0]) - .03)
        V, W, F = take(s.V, WB, [f for f in T if top(s.V[f].mean(0))]); arms = np.clip(share(W, 'upperarm', 'lowerarm', 'wrist') * 1.6, 0, 1); V = smooth(V, F, 26, 1 - arms * .8); V, W, F = finer(V, W, F); arms = np.clip(share(W, 'upperarm', 'lowerarm', 'wrist') * 1.6, 0, 1); n = normals(V, F); V = V + n * (ease * (.75 + .1 * arms) + ease * .10 * np.sin(V[:, 1] * 52 + V[:, 0] * 34 + seed) * np.sin(V[:, 0] * 61 + V[:, 2] * 40))[:, None]; shade = .90 + .10 * np.sin(V[:, 1] * 41 + V[:, 0] * 57); s.add(V, W, F, np.array(col) * shade[:, None])
        # the skirt hangs from the hips in rings, never clinging between the legs
        B = s.V[np.unique(sk)]; na, nr = 88, 26; ang = np.arange(na) / na * 2 * math.pi; ys = np.linspace(start, hem, nr); rx = rz = 0; cz = None; rows, wts, tone = [], [], []; knee = s.rig.j('lowerleg01.L')[1]; hipy = s.rig.j('upperleg01.L')[1]; body = s.V[[i for f in T for i in f]]; bw = WB[[i for f in T for i in f]]; trunk = np.abs(body[:, 0]) < abs(arm['L'][0]) + .02; body, bw = body[trunk], bw[trunk]
        for j, y in enumerate(ys):
            band = body[np.abs(body[:, 1] - max(y, hipy - .03)) < .022]; band = band[np.abs(band[:, 0]) < abs(arm['L'][0]) * .93]; hx, hz = np.abs(band[:, 0]).max(), (band[:, 2].max() - band[:, 2].min()) / 2; c = (band[:, 2].max() + band[:, 2].min()) / 2; cz = c if cz is None else cz * .8 + c * .2; t = j / (nr - 1); in_ = ease * min(1.25, .55 + j * .22); rx, rz = max(rx * .996, hx + in_), max(rz * .996, hz + in_); fx, fz = rx + flare * t ** 1.2, rz + flare * 1.15 * t ** 1.2; fade = min(1, t * 1.6); f = np.sin(ang * 9 + 1.3 * np.sin(ang * 2 + seed) + .8 * t) * .7 + .3 * np.sin(ang * 17 + seed * 2 + t); g = 1 + 0 * f; o = folds * min(1, t * 1.6) * f; P = np.stack([np.sin(ang) * (fx + o), np.full(na, y) + (.006 * np.sin(ang * 5 + seed) if j == nr - 1 else 0), cz + np.cos(ang) * (fz + o)], 1); rows.append(P); tone.append(.86 + .14 * f * min(1, t * 1.6))
            w = np.zeros((na, len(BONES)), np.float32); side = np.clip(.5 + P[:, 0] / fx * .75, 0, 1); side = side * side * (3 - 2 * side); top_ = np.clip((y - hipy + .05) / max(waist - hipy, .01), 0, 1); top_ = top_ * top_ * (3 - 2 * top_); kn = np.clip((knee + .05 - y) / .10, 0, 1) * follow
            near = np.array([bw[np.argmin(((body - q) ** 2).sum(1))] for q in P]) if top_ > 0 else 0
            for q, v in (('L', side), ('R', 1 - side)): w[:, IX[f'upperleg01.{q}']] = v * (1 - kn); w[:, IX[f'lowerleg01.{q}']] = v * kn
            wts.append(w * (1 - top_) + near * top_)
        V, W = np.concatenate(rows), np.concatenate(wts); F = np.array([[j * na + i, (j + 1) * na + i, (j + 1) * na + (i + 1) % na, j * na + (i + 1) % na] for j in range(nr - 1) for i in range(na)]); s.add(V, W, F, np.array(col) * np.concatenate(tone)[:, None])
    def hair(s, n, length, col, down=(0, -1, 0), width=.011, fringe=.03, clump=.0, seed=3, stay='head'):
        """locks from the scalp, falling the way 'down' points, kept outside the head, neck and shoulders"""
        r = np.random.default_rng(seed); eye = (s.V[[i for f in GROUP['helper-l-eye'] for i in f]].mean(0) + s.V[[i for f in GROUP['helper-r-eye'] for i in f]].mean(0)) / 2; top = s.V[[i for f in GROUP['body'] for i in f], 1].max(); H = top - s.rig.j('head')[1]; hv = [i for i in {i for f in GROUP['body'] for i in f} if WB[i, IX['head']] > .5 and s.V[i, 1] > eye[1]]; P = s.V[hv]; mid = np.array([0, eye[1] + .02 * 1, (P[:, 2].min() + P[:, 2].max()) / 2]); rad = np.array([np.abs(P[:, 0]).max(), top - mid[1], (P[:, 2].max() - P[:, 2].min()) / 2]) * 1.03
        F = [f for f in GROUP['body'] if all(WB[i, IX['head']] > .3 for i in f) and (lambda c: c[1] > eye[1] + fringe + max(0, c[2] - mid[2]) * .62 or c[2] < mid[2] - .1 * rad[2] and c[1] > eye[1] - .055)(s.V[f].mean(0))]; V, W, F = take(s.V, WB, F); nn = normals(V, F); s.add(V + nn * .006, W, F, np.array(col) * .55); C = V[F].mean(1); N = nn[F].mean(1)
        sh = [(s.rig.j('neck02') + (0, 0, -.004), np.array([.052, .12, .055])), (s.rig.j('spine01') + (0, -.02, .0), np.array([abs(s.rig.j('upperarm01.L')[0]) * 1.05, .10, .085]))]; down = np.array(down, float); vs, ws, fs, cs = [], [], [], []; k = 0; m = 9
        for i in r.integers(0, len(C), n):
            p = C[i] + N[i] * .004 + r.normal(size=3) * .002; part = np.sign(p[0] + r.normal() * .006) or 1; back = np.array([part * .5, 0, -1.0 if p[2] < mid[2] + .3 * rad[2] else -.55]); d = N[i] * .12 + back * .5; L = length * r.uniform(.72, 1.05); w0 = width * r.uniform(.6, 1.25); path = [p]; tone = r.uniform(.75, 1.2)
            for j in range(m - 1):
                d = d / np.linalg.norm(d) * .55 + down * (.45 + .25 * j) + r.normal(size=3) * .07; d /= np.linalg.norm(d); p = p + d * L / (m - 1)
                for c, q in ((mid, rad * (1.02 + .035 * r.random())), *((a, b * (1.02 + .06 * r.random())) for a, b in sh)):
                    e = (p - c) / q; l = np.linalg.norm(e); p = c + e / max(l, 1e-6) * q if l < 1 else p
                path.append(p)
            path = np.array(path); T = np.gradient(path, axis=0); o = path - mid; o[:, 1] *= .2; S = np.cross(T, o); S /= np.maximum(np.linalg.norm(S, axis=1, keepdims=True), 1e-6); t = np.linspace(0, 1, m); w = w0 * (.45 + .55 * np.minimum(1, t * 5)) * (1 - t ** 3 * .85); up = np.cross(S, T); up /= np.maximum(np.linalg.norm(up, axis=1, keepdims=True), 1e-6)
            for q, off in ((-1, 0), (0, .35), (1, 0)): vs.append(path + S * (w * q)[:, None] + up * (w * off)[:, None]); cs.append(np.array(col)[None] * (tone * (.55 + .6 * np.sin(np.pi * np.minimum(1, t * 1.3)) ** .7) * (1.25 if q == 0 else .7))[:, None])
            wt = np.zeros((m, len(BONES)), np.float32); q = np.clip((s.rig.j('neck01')[1] - path[:, 1]) / .10, 0, 1) if down[1] < 0 else np.zeros(m); wt[:, IX[stay]] = 1 - q * .85; wt[:, IX['spine01']] = q * .85; ws += [wt] * 3
            for a in (0, 1): fs += [[k + a * m + j, k + a * m + j + 1, k + (a + 1) * m + j + 1, k + (a + 1) * m + j] for j in range(m - 1)]
            k += 3 * m
        s.add(np.concatenate(vs), np.concatenate(ws), fs, np.concatenate(cs))
    def frame(s, name, lift=0, phone=False, **k):
        M = s.rig.pose(**k); out = []
        for V, W, F, C in s.parts: out.append(skin(M, V, W))
        if s.phone is not None:
            box = np.array([[x, y, z] for x in (-1, 1) for y in (-1, 1) for z in (-1, 1)], float); e = [at(M[IX['head']], np.array(q)) for q in s.phone]; u = e[1] - e[0]; u /= np.linalg.norm(u); o = M[IX['head']][:3, :3] @ np.array([1., 0, 0]); o -= u * (o @ u); o /= np.linalg.norm(o); q = np.cross(o, u); c = (e[0] * .62 + e[1] * .38) + o * .034; out[-1] = c + (box[:, [0]] * .011 * o + box[:, [1]] * .078 * u + box[:, [2]] * .023 * q) * (1 if phone else 1e-3)
        s.frames[name] = np.concatenate(out) - [0, s.foot - lift, 0]; return s.frames[name]
    def hold_phone(s, ear, mouth): s.phone = (ear, mouth); s.add(np.zeros((8, 3)), np.eye(len(BONES), dtype=np.float32)[[IX['head']] * 8], [[0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3]], (.10, .10, .11))
    def hang(s, fwd=0, out=.03, bend=.985, turn=0):
        """where the wrists go when the arms simply hang"""
        o = {}
        for k, q in (('L', 1), ('R', -1)): a, b, c = s.rig.j(f'upperarm01.{k}'), s.rig.j(f'lowerarm01.{k}'), s.rig.j(f'wrist.{k}'); L = (np.linalg.norm(b - a) + np.linalg.norm(c - b)) * bend; f = fwd * q if turn else fwd; o[k] = (a + [q * out, -math.sqrt(L * L - f * f - out * out), f], (q * .5, 0, -1))
        return o

def face_paint(p, skin_, lip, brow, blush=.0, tired=.25):
    e = {k: p.V[[i for f in GROUP[f'helper-{k}-eye'] for i in f]].mean(0) for k in 'lr'}; H = np.linalg.norm(e['l'] - e['r']) / .062
    def paint(V, W):
        c = np.tile(np.array(skin_, float), (len(V), 1)); hd = W[:, [i for i, b in enumerate(BONES) if b in ('head', 'jaw') or b[:4] in ('oris', 'ocul', 'temp', 'spec', 'riso', 'leva', 'orbi')]].sum(1); front = hd * (V[:, 2] > (e['l'][2] - .05)); mix = lambda k, q: c.__setitem__(slice(None), c * (1 - (k * front)[:, None]) + np.array(q) * (k * front)[:, None])
        for k, sg in (('l', 1), ('r', -1)):
            d = (V - e[k]) / H; x, y = d[:, 0] * sg, d[:, 1]; mix(tired * np.exp(-(x / .021) ** 2 - ((y + .006) / .017) ** 2), np.array(skin_) * [.45, .36, .38]); mix(.9 * np.exp(-((y - .0215 - .004 * np.cos((x + .002) * 70)) / .0032) ** 4) * (np.abs(x + .002) < .021), brow); mix(blush * np.exp(-((x - .004) / .02) ** 2 - ((y + .034) / .016) ** 2), np.array(skin_) * [1.05, .62, .55])
        L = W[:, [i for i, b in enumerate(BONES) if b[:4] == 'oris']].sum(1); m = p.rig.j('oris05') if 'oris05' in IX else e['l']; d = (V - (e['l'] + e['r']) / 2) / H; mix(.75 * np.clip(L * 1.5 - .55, 0, 1) * (np.abs(d[:, 0]) < .026) * (np.abs(d[:, 1] + .070) < .013), lip); return c
    return paint

def walk(p, name, n, stride, lift, sink=.02, lean=0, arms=14, over={}, lead=None, stoop={}, close=.6):
    """n steps of a walk on the spot"""
    r = p.rig; hip = {k: r.j(f'foot.{k}') for k in 'LR'}
    for i in range(n):
        ph = i / n * 2 * math.pi; plant = {}
        for k, o in (('L', 0), ('R', math.pi)): a = (ph + o) % (2 * math.pi); t = a / math.pi; z, y = (stride * (.5 - t), 0) if t < 1 else (stride * (-.5 + (t - 1)) , lift * math.sin((t - 1) * math.pi)); f = hip[k] * [close, 1, 1] + [0, y, z]; plant[k] = (f, (0, 0, 1), R((X, (18 * math.sin((t - 1) * math.pi) if t > 1 else 0) - 8 * (t < .15))))
        s_ = math.sin(ph); h_ = p.hang(-arms * math.cos(ph) * .01, turn=1); T = {'spine03': R((Y, 4 * math.cos(ph)), (X, lean)), **stoop, **over}; (h_.__setitem__(lead[0], lead[1:]) if lead else None); p.frame(f'{name}{i}', turn=T, plant=plant, move=(.012 * s_, -sink - .008 * math.cos(2 * ph), 0), reach=h_)

def stood(p, close=.62): return {k: (p.rig.j(f'foot.{k}') * [close, 1, 1], (0, 0, 1), R((Y, 9 if k == 'L' else -9))) for k in 'LR'}
def girl():
    c, b = .86, .14; V = shape(t={'macrodetails/caucasian-female-child': c, 'macrodetails/caucasian-female-baby': b, 'macrodetails/universal-female-child-averagemuscle-averageweight': c * .5, 'macrodetails/universal-female-child-averagemuscle-minweight': c * .5, 'macrodetails/universal-female-baby-averagemuscle-averageweight': b}); q = Person(V); p = Person(V * (1.13 / (q.V[[i for f in GROUP['body'] for i in f], 1].max() - q.foot))); hem = p.foot + .22; wr = p.rig.j('wrist.L'); ch = p.rig.j('spine01')[1]
    p.body(lambda q: q[1] > ch + .01 and abs(q[0]) < .09 or abs(q[0]) > abs(wr[0]) - .05 or q[1] < hem + .08, face_paint(p, (.60, .43, .35), (.42, .19, .17), (.12, .07, .045), blush=.25, tired=.35)); p.eyes(iris=(.05, .03, .018)); p.gown((.52, .50, .47), hem, .92, ease=.013, folds=.011, seed=4, flare=.075, follow=.55); p.hair(1050, .27, (.055, .034, .022), width=.0056, fringe=.030)
    r = p.rig; print('girl', round(float(p.V[:, 1].max() - p.foot), 2), 'm'); feet = stood(p); h = p.hang(.03); p.frame('stand', reach=h, plant=feet, move=(0, -.004, 0))
    e = p.V[[i for f in GROUP['helper-l-eye'] for i in f]].mean(0); lips = np.array([0, e[1] - .058, e[2] + .035]); curl = {f'finger{f}-{j}.L': R((X, -70 if j == 1 else -85)) for f in (3, 4, 5) for j in (1, 2)}
    point = r.j('finger2-1.L') - r.j('wrist.L'); up_ = R((Y, 270)) @ between(point, np.array([0, 1, 0]))
    p.frame('shush', turn={**curl, 'neck02': R((X, 5))}, hold={'wrist.L': up_}, reach={**h, 'L': (lips - up_ @ (r.t[IX['finger2-3.L']] - r.j('wrist.L')) + [.002, .012, .012], (.5, -1, .1))}, plant=feet, move=(0, -.004, 0))
    for i, a in enumerate((-16, 18)): sh = r.j('upperarm01.L'); p.frame(f'wave{i}', turn={'wrist.L': R((Z, a))}, reach={**h, 'L': (sh + [.13 + .03 * (a / 16), .22, .14], (1, -.4, 0))}, plant=feet, move=(0, -.004, 0))
    walk(p, 'walk', 8, .30, .045, arms=3, lead=('L', r.j('upperarm01.L') + [.05, .20, -.16], (1, 0, -.2))); return p

def mother():
    A = {'macrodetails/caucasian-female-young': 1, 'macrodetails/universal-female-young-averagemuscle-averageweight': .4, 'macrodetails/universal-female-young-averagemuscle-minweight': .6}; V = shape(t=A); p = Person(V); hem = p.foot + .16; wr = p.rig.j('wrist.L'); ch = p.rig.j('spine01')[1]
    p.body(lambda q: q[1] > ch + .015 and abs(q[0]) < .13 or abs(q[0]) > abs(wr[0]) - .05 or q[1] < hem + .08, face_paint(p, (.56, .41, .34), (.36, .17, .15), (.07, .042, .028), blush=.05, tired=.6)); p.eyes(); p.gown((.36, .37, .42), hem, .95, ease=.030, folds=.018, seed=7, flare=.075); p.hair(1000, .30, (.045, .027, .018), width=.0078, fringe=.030, seed=5)
    r = p.rig; print('mother', round(float(p.V[:, 1].max() - p.foot), 2), 'm'); e = p.V[[i for f in GROUP['helper-l-eye'] for i in f]].mean(0); fist = {f'finger{f}-{j}.L': R((X, -42)) for f in (2, 3, 4, 5) for j in (1, 2)}; ear = np.array([.078, e[1] - .012, e[2] - .085]); mouth_ = np.array([.045, e[1] - .085, e[2] + .015]); p.hold_phone(ear, mouth_); feet = stood(p); h = p.hang(.05, out=.02); hand = np.array([.135, e[1] - .150, e[2] - .045])
    p.frame('stand', phone=True, turn={**fist, 'neck02': R((X, 9)), 'head': R((X, 6), (Y, -7)), 'clavicle.L': R((Z, 6)), 'clavicle.R': R((Z, -7)), 'wrist.L': R((Z, 16))}, reach={**h, 'L': (hand, (.35, -1, .1))}, plant=feet, move=(0, -.006, 0))
    p.frame('press', phone=True, turn={**fist, 'neck02': R((X, -4)), 'head': R((X, -6), (Y, -24)), 'clavicle.L': R((Z, 9)), 'clavicle.R': R((Z, -10)), 'spine03': R((X, -4)), 'wrist.L': R((Z, 16))}, reach={**h, 'L': (hand + [-.005, 0, -.02], (.35, -1, .1))}, plant=feet, move=(0, -.006, 0))     # flat against the wall, face turned away
    p.frame('settle', turn={'spine05': R((X, 18)), 'spine04': R((X, 14)), 'spine03': R((X, 12)), 'spine02': R((X, 8)), 'neck02': R((X, 8)), 'head': R((X, 8), (Y, 8)), 'wrist.L': R((X, -20))}, reach={'L': (np.array([.10, p.foot + .80, .56]), (1, .2, -.3)), 'R': (np.array([-.19, p.foot + .74, .34]), (-1, 0, -.4))}, plant=feet, move=(0, -.012, -.09))     # bent over a small bed, a hand on her hair
    root = r.j('root'); sit = -(root[1] - p.foot) + .13                                  # sitting in the dry bath, knees up, both hands over her mouth
    def bath(name, look, hands):
        an = {k: np.array([.075 if k == 'L' else -.075, p.foot + .065, .47]) for k in 'LR'}; base = {'spine04': R((X, 14)), 'spine03': R((X, 12)), 'spine02': R((X, 8)), **look}; pl = {k: (an[k], (0, 1, .25)) for k in 'LR'}; M = r.pose(turn=base, move=(0, sit, -.12), plant=pl); H = M[IX['head']]; Q = H[:3, :3]; mouth = at(H, np.array([0, e[1] - .074, e[2] + .030])); hold, reach = {}, {}
        for k, s_, out in (('L', 1, .012), ('R', -1, .034)):          # palms in, fingers across her mouth, one hand over the other
            wrist, knuckle = r.j(f'wrist.{k}'), r.j(f'finger3-1.{k}'); h_ = square(Q @ [-s_ * .86, .50, .05], Q @ [0, 0, -1]) @ square(knuckle - wrist, np.array([0, -1., 0])).T; hold[f'wrist.{k}'] = h_; reach[k] = (mouth + Q @ [s_ * .012, -.006, out] - h_ @ (knuckle - wrist) * 1.15, (s_, -1, .4))
        p.frame(name, turn=base, hold=hold, move=(0, sit, -.12), plant=pl, reach=reach)
    bath('bath', {'neck02': R((X, 4)), 'head': R((X, 3), (Y, -12))}, True); bath('bathlook', {'neck02': R((X, -13)), 'head': R((X, -19))}, True)
    spin = R((X, -90)); mv = np.array([0, -(root[1] - p.foot) + .10, 0]); T = lambda q: spin @ (np.array(q) - r.h[0]) + r.h[0] + mv          # on her back, one hand by her face; flat where the quilt will be
    s = p.frame('sleep', turn={'neck02': R((X, 10)), 'head': R((X, 4), (Y, 34))}, spin=spin, move=mv, reach={'L': (T(h['L'][0]), spin @ np.array([1., 0, -.3])), 'R': (T([-.20, e[1] - .06, .05]), spin @ np.array([-1, -.4, .2]))}); s[:, 1] = .05 + (s[:, 1] - .05) * (1 - .86 * np.clip((s[:, 2] + .46) / .14, 0, 1))
    return p

def torch_face():
    """only the head and shoulders, upside down over the edge of the bed, hair falling to the floor. Two shapes: peering, and screaming"""
    A = {'macrodetails/caucasian-female-young': 1, 'macrodetails/universal-female-young-averagemuscle-averageweight': .5, 'macrodetails/universal-female-young-averagemuscle-minweight': .5}; U = 'expression/units/caucasian/'; scared = {f'{U}eyebrows-{k}-inner-up': .9 for k in ('left', 'right')} | {f'{U}eye-{k}-opened-up': .7 for k in ('left', 'right')} | {f'{U}mouth-part-later': .4}; scream = {f'{U}eyebrows-{k}-inner-up': 1.1 for k in ('left', 'right')} | {f'{U}eyebrows-{k}-up': .5 for k in ('left', 'right')} | {f'{U}eye-{k}-opened-up': 1.3 for k in ('left', 'right')} | {f'{U}mouth-open': 1.45, f'{U}neck-platysma': .8}
    out = None; V0 = shape(t=A); tooth = V0[np.unique([i for q in ('helper-upper-teeth', 'helper-lower-teeth') for f in GROUP[q] for i in f])]; tc = tooth.mean(0); near_ = lambda v: abs(v[0]) < .040 and abs(v[1] - tc[1]) < .035 and v[2] > tc[2] - .08
    tris = np.array([t for f in GROUP['body'] if near_(V0[list(f)].mean(0)) for t in ((f[0], f[1], f[2]), (f[0], f[2], f[3]))]); inside = set()
    for i in np.unique(tris):          # inside the mouth = something is in front of it when the mouth is shut
        a_, b_, c_ = (V0[tris[:, k], :2] for k in range(3)); q_ = V0[i, :2] + [2.3e-4, 1.7e-4]; x_ = lambda p, q: p[:, 0] * q[:, 1] - p[:, 1] * q[:, 0]; d_ = x_(b_ - a_, c_ - a_); d_ = np.where(np.abs(d_) < 1e-12, 1e-12, d_); u = x_(q_ - a_, c_ - a_) / d_; v = x_(b_ - a_, q_ - a_) / d_; z = V0[tris[:, 0], 2] * (1 - u - v) + V0[tris[:, 1], 2] * u + V0[tris[:, 2], 2] * v
        if ((u > .001) & (v > .001) & (u + v < .999) & (z > V0[i, 2] + .0025) & ~(tris == i).any(1)).any(): inside.add(int(i))
    def dark(P, paint):          # the inside of the mouth is a hole
        def f(V, W): c = paint(V, W); D = np.array(sorted(inside)); k = np.array([np.abs(P.V[D] - v).sum(1).min() < 1e-6 for v in V]); c[k] = (.006, .002, .002); return c
        return f
    for name, ex in (('peer', scared), ('scream', scream)):
        V = shape(t={**A, **ex}); cheek = np.array(sorted(inside)); V[cheek] = V[cheek] * [.86, 1, 1] - [0, 0, .004]; p = Person(V); ch = p.rig.j('spine01')[1]; p.foot = 0; p.body(lambda q: q[1] > ch - .02 and abs(q[0]) < .15, dark(p, face_paint(p, (.60, .45, .38), (.36, .17, .15), (.07, .042, .028), tired=.8))); p.eyes((.62, .60, .57), (.020, .013, .009)); p.mouth(.6); p.hair(900, .40, (.050, .030, .020), down=(0, 1, 0), width=.0078, fringe=.030, seed=5)
        M = p.rig.pose(spin=R((Z, 180))); q = p.rig.j('head'); c = at(M[IX['head']], q); f = np.concatenate([skin(M, V_, W_) for V_, W_, _, _ in p.parts]) - c
        if out is None: out = p; out.frames = {}
        out.frames[name] = f
    print('torch', out.frames['peer'].shape); return out

def tall():
    V = shape(t={'macrodetails/caucasian-male-old': .7, 'macrodetails/caucasian-male-young': .3, 'macrodetails/universal-male-old-minmuscle-minweight': .7, 'macrodetails/universal-male-young-minmuscle-minweight': .3, 'armslegs/l-hand-fingers-length-incr': 1.6, 'armslegs/r-hand-fingers-length-incr': 1.6})
    bf = np.array(GROUP['body']); N_ = normals(V, bf); br = share(WB, 'breast'); ribs = share(WB, 'spine', 'breast', 'clavicle') > .6; q = lambda P: np.stack([np.ones(len(P)), P[:, 0] ** 2, P[:, 1], P[:, 1] ** 2, P[:, 0] ** 2 * P[:, 1], P[:, 0] ** 4], 1); fit = ribs & (br < .02) & (N_[:, 2] > .35) & (V[:, 2] > 0); co = np.linalg.lstsq(q(V[fit]), V[fit, 2], rcond=None)[0]; k_ = np.clip(br * 6, 0, 1) * (N_[:, 2] > -.6); V[:, 2] = V[:, 2] * (1 - k_) + np.minimum(V[:, 2], q(V) @ co) * k_; soft = np.clip(share(WB, 'spine', 'pelvis', 'breast', 'clavicle', 'shoulder', 'upperleg01') * 1.3, 0, 1); V = smooth(V, bf, 70, soft, False); V = smooth(V, bf, 16, np.clip(share(WB, 'head', 'jaw', 'oris', 'oculi', 'orbicularis', 'levator', 'special', 'temporalis', 'risorius') * 1.2, 0, 1), False); p = Person(V, {'upperarm': (1.34, .70), 'lowerarm': (1.42, .68), 'wrist': (1.05, .8), 'metacarpal': (1.2, .85), 'finger': (1.35, .72), 'upperleg': (1.20, .70), 'lowerleg': (1.24, .72), 'foot': (1.1, .85), 'neck': (1.55, .74), 'spine': (1.03, .84), 'clavicle': (.9, .85), 'shoulder': (.95, .85), 'pelvis': (.9, .85), 'head': (1.06, .90)}); h = p.V[[i for f in GROUP['body'] for i in f], 1].max() - p.foot; k = 2.03 / h; p = Person(p.V * k); r = p.rig
    n = lambda V: .8 + .4 * np.sin(V[:, [0]] * 60 + V[:, [1]] * 23) * np.sin(V[:, [1]] * 41 + V[:, [2]] * 50); p.body(lambda q: True, lambda V, W: np.array([.050, .046, .044]) * n(V)); print('tall', round(float(p.V[[i for f in GROUP['body'] for i in f], 1].max() - p.foot), 2), 'm; fingertips at', round(float(r.j('wrist.L')[1] - p.foot), 2))
    stoop = {'spine02': R((X, 5)), 'neck01': R((X, 12)), 'head': R((X, 2)), 'clavicle.L': R((Z, -5)), 'clavicle.R': R((Z, 5))}; feet = stood(p, .7); h = p.hang(.07, out=.015); st = dict(reach=h, plant=feet, move=(0, -.008, 0)); down = {}; p.frame('stand', turn=stoop, **st)
    for q, a in (('left', 65), ('right', -65)): p.frame(q, turn={**stoop, 'neck01': stoop['neck01'] @ R((Y, a * .35)), 'head': stoop['head'] @ R((Y, a * .65))}, **st)
    for q, a in (('up', -40), ('down', 45)): p.frame(q, turn={**stoop, 'neck01': stoop['neck01'] @ R((X, a * .5)), 'head': stoop['head'] @ R((X, a * .5))}, **st)
    for q, a in (('swayL', 4), ('swayR', -4)): p.frame(q, turn={**stoop, 'spine05': R((Z, a * .5)), 'spine03': R((Z, a)), 'neck01': stoop['neck01'] @ R((Z, -a * 2.2))}, reach={k: (v[0] + [-.045 * a / 4, 0, 0], v[1]) for k, v in h.items()}, plant=feet, move=(-.02 * a / 4, -.010, 0))
    walk(p, 'walk', 8, .62, .05, sink=.03, arms=9, stoop=stoop, close=.55); an = {k: r.j(f'foot.{k}') for k in 'LR'}; H = r.j('root')[1] - p.foot
    p.frame('bend', turn={**down, 'spine05': R((X, 22)), 'spine04': R((X, 16)), 'spine03': R((X, 14)), 'spine02': R((X, 12)), 'neck01': R((X, 14)), 'head': R((X, 14)), 'wrist.L': R((X, -30))}, plant={k: (an[k], (0, 0, 1)) for k in 'LR'}, move=(0, -.05, -.10), reach={'L': (np.array([.12, p.foot + .93, .80]), (1, .3, -.3)), 'R': (np.array([-.24, p.foot + .72, .36]), (-1, 0, -.4))})
    for i, (d, b, a) in enumerate(((.38, 46, .30), (.72, 74, .10), (.92, 88, .06))): p.frame(f'fold{i}', turn={**down, 'spine05': R((X, b * .30)), 'spine04': R((X, b * .25)), 'spine03': R((X, b * .22)), 'spine02': R((X, b * .15)), 'neck01': R((X, 10 - b * .25)), 'head': R((X, 6))}, plant={k: (an[k] + [0, 0, .0], (np.sign(an[k][0]) * .8, .4, 1)) for k in 'LR'}, move=(0, -H * d * .86, -.10 - .10 * i), reach={'L': (np.array([.26, p.foot + a + .06, .55 + .08 * i]), (1, .7, -.4)), 'R': (np.array([-.26, p.foot + a + .06, .50 + .10 * i]), (-1, .7, -.4))})
    spin = R((X, -90)); root = r.j('root'); mv = np.array([0, -(root[1] - p.foot) + .11, 0]); T = lambda q: spin @ (np.array(q) - r.h[0]) + r.h[0] + mv; sh = r.j('upperarm01.R'); wrist, knuckle = r.j('wrist.R'), r.j('finger3-1.R'); h_ = square(np.array([-.94, -.34, 0]), np.array([0, 0, -1.])) @ square(knuckle - wrist, np.array([0, -1., 0])).T          # on its back on the floor, one hand out to the side
    p.frame('lie', turn={'neck01': R((X, -4))}, spin=spin, move=mv, hold={'wrist.R': spin @ h_, 'foot.L': spin, 'foot.R': spin}, reach={'L': (T(h['L'][0]), spin @ np.array([1., 0, -.3])), 'R': (T([sh[0] - .33, sh[1] - .27, -.035]), spin @ np.array([-.4, -1., -.1]))})
    return p

if __name__ == '__main__':
    P = {'girl': girl(), 'mother': mother(), 'torch': torch_face(), 'tall': tall()}; b = b''; J = {}
    for name, p in P.items():
        F, C, n = [], [], 0
        for V, W, f, c in p.parts: F.append((np.concatenate([f[:, [0, 1, 2]], f[:, [0, 2, 3]]]) if f.shape[1] == 4 else f) + n); C.append(c); n += len(V)
        T = np.concatenate(F).astype(np.uint16 if n < 65536 else np.uint32); C = np.concatenate(C); size = max(float(np.abs(f).max()) for f in p.frames.values()) * 1.001; o = dict(verts=n, size=round(size, 5), frames=list(p.frames), at={})
        for k, a in [('index', T), ('col', (np.sqrt(np.clip(C, 0, 1)) * 255).round().astype(np.uint8)), *[('f' + str(i), np.round(np.stack([v[:, 0], v[:, 1], v[:, 2]], 1) / size * 32767).astype(np.int16)) for i, v in enumerate(p.frames.values())]]: r = a.tobytes(); r += b'\0' * (-len(r) % 4); o['at'][k] = [len(b), int(a.size)]; b += r
        J[name] = o; print(name, n, 'verts', len(T), 'tris', len(p.frames), 'poses')
    open(f'{ASSETS}/people.bin', 'wb').write(b); json.dump(J, open(f'{ASSETS}/people.json', 'w'), separators=(',', ':')); print(round(len(b) / 1e6, 2), 'MB')
