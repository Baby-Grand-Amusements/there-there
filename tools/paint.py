"""Draws every texture in the house. usage: paint.py OUT_DIR   -> *.png, and atlas.json saying where each picture sits (u0, v0, u1, v1; v up)"""
import sys, os, json, math, numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont
from scipy.ndimage import gaussian_filter, map_coordinates
OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True); rng = np.random.default_rng(307); N = 1024
def nz(n, s, sy=None):   # tiling smooth noise, 0 mean, unit spread
    x = gaussian_filter(rng.normal(size=(n, n)), (sy or s, s), mode='wrap'); return (x - x.mean()) / x.std()
def rgb(*c): return np.array(c, float)
def out(name, a, size=None):
    im = Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)); im = im.resize((size, size), Image.LANCZOS) if size else im; im.save(f'{OUT}/{name}.png')
yy, xx = np.mgrid[0:N, 0:N] / N

def damask(ground, ink, faint, rep=3, grime=1.0, name='wallpaper'):
    """a worn, slightly wrong pattern: stems and fans that nearly look like faces if you stare"""
    im = Image.new('L', (N, N), 0); d = ImageDraw.Draw(im); w = N / rep
    for r in range(-1, rep * 2 + 2):
        for c in range(-1, rep + 2):
            cx, cy = (c + .5 * (r % 2)) * w, r * w / 2; g = lambda x, y: (cx + x * w, cy + y * w)
            for s in (-1, 1):
                for k in range(5):
                    a = math.radians(-90 + s * (12 + k * 27)); L = .235 - k * .018; p = [g(s * .02 + math.cos(a) * L * t + s * .06 * math.sin(t * 3.1), .06 + math.sin(a) * L * t) for t in np.linspace(0, 1, 14)]; d.line(p, fill=210, width=int(w * .02)); q = p[-1]; e = w * (.024 - k * .002); d.ellipse([q[0] - e, q[1] - e * 1.4, q[0] + e, q[1] + e * 1.4], fill=235)
                p = [g(s * (.03 + .16 * math.sin(t * math.pi)), .06 + .30 * t) for t in np.linspace(0, 1, 18)]; d.line(p, fill=190, width=int(w * .014)); x, y = g(s * .062, -.035); e = w * .017; d.ellipse([x - e, y - e * 1.7, x + e, y + e * 1.7], fill=0); d.ellipse([x - e, y - e * 1.7, x + e, y + e * 1.7], outline=230, width=3)
            x, y = g(0, .02); d.ellipse([x - w * .03, y - w * .05, x + w * .03, y + w * .06], fill=225); x, y = g(0, .34); d.ellipse([x - w * .022, y - w * .035, x + w * .022, y + w * .035], fill=200)
    a = gaussian_filter(np.asarray(im, float) / 255, 1.1, mode='wrap'); wear = np.clip(.62 + .22 * nz(N, 22) + .12 * nz(N, 3), .1, 1); a = (a * wear)[..., None]
    base = rgb(*ground) * (1 + .035 * nz(N, 1.2)[..., None] + .05 * nz(N, 60)[..., None] * grime); base = base * (1 - .03 * (np.sin(xx * 2 * np.pi * 85) > .3)[..., None]); c = base * (1 - a) + rgb(*ink) * a; st = np.clip(nz(N, 26, 70) - 1.5, 0, 1)[..., None] * .25 * grime
    seam = np.exp(-((xx - .5) * N / 1.6) ** 2)[..., None] * .16; out(name, c * (1 - st * rgb(.4, .7, 1)) * (1 - seam))
damask((.42, .35, .22), (.25, .155, .075), 0)
from PIL import ImageEnhance; ImageEnhance.Brightness(Image.open(f'{OUT}/wallpaper.png')).enhance(1.42).save(f'{OUT}/pale.png')
damask((.40, .36, .31), (.29, .24, .22), 0, rep=2, grime=.8, name='roompaper')
def girlpaper():
    im = Image.new('RGB', (N, N), (178, 152, 140)); d = ImageDraw.Draw(im)
    for i in range(8): d.rectangle([i * N / 8, 0, i * N / 8 + N / 16, N], fill=(166, 138, 128))
    for r in range(8):
        for c in range(8):
            x, y = (c + .25 + .5 * (r % 2)) * N / 8 % N, (r + .5) * N / 8
            for ox in (0, -N, N):
                X = x + ox; 
                if (r + c) % 2: d.ellipse([X - 17, y - 8, X + 17, y + 14], fill=(214, 198, 180)); d.ellipse([X + 9, y - 21, X + 29, y - 3], fill=(214, 198, 180)); d.ellipse([X + 12, y - 40, X + 18, y - 14], fill=(214, 198, 180)); d.ellipse([X + 19, y - 40, X + 25, y - 14], fill=(214, 198, 180)); d.ellipse([X + 21, y - 15, X + 24, y - 12], fill=(70, 40, 36))
                else: [d.ellipse([X + 11 * math.cos(k * 1.257) - 7, y + 11 * math.sin(k * 1.257) - 7, X + 11 * math.cos(k * 1.257) + 7, y + 11 * math.sin(k * 1.257) + 7], fill=(150, 92, 92)) for k in range(5)]; d.ellipse([X - 5, y - 5, X + 5, y + 5], fill=(214, 186, 120))
    a = np.asarray(im.filter(ImageFilter.GaussianBlur(1)), float) / 255; out('girlpaper', a * (.92 + .03 * nz(N, 1.2)[..., None] + .05 * nz(N, 50)[..., None]) * .82)
girlpaper()
def wood(name, dark, light, planks, gap=.006, shade=.16):
    c = np.zeros((N, N, 3)); w = N // planks
    for i in range(planks):
        off = rng.integers(0, N); g = nz(N, 1.1, 90)[:, :w] * .5 + nz(N, 5, 160)[:, :w] * .8 + np.sin((np.arange(w)[None] / w * 9 + 1.6 * nz(N, 40, 130)[:, :w]) * 2.2) * .55; t = np.clip(.5 + .2 * g + rng.normal() * shade, 0, 1)[..., None]; c[:, i * w:(i + 1) * w] = rgb(*dark) * (1 - t) + rgb(*light) * t
        if gap: k = max(1, int(gap * N)); c[:, i * w:i * w + k] *= .25; e = int(rng.integers(0, N)); c[e:e + 3, i * w:(i + 1) * w] *= .3
    out(name, c * (1 + .06 * nz(N, 30)[..., None]))
wood('boards', (.115, .062, .030), (.27, .155, .08), 8); wood('darkwood', (.075, .036, .018), (.185, .095, .048), 2, 0, .05); wood('slat', (.24, .165, .095), (.42, .31, .19), 3, 0, .1)
def paint():
    t = np.clip(nz(N, 14) - 1.9, 0, 1)[..., None]; out('paint', rgb(.56, .52, .43) * (1 + .022 * nz(N, 1, 18)[..., None] + .05 * nz(N, 50)[..., None]) * (1 - t * .35))
paint(); out('ceiling', rgb(.55, .52, .46) * (1 + .05 * nz(N, 2.2)[..., None] + .06 * nz(N, 60)[..., None]) * (1 - np.clip(nz(N, 45) - 1.5, 0, 1)[..., None] * rgb(.18, .28, .45)))
def carpet():   # the runner: u across, v along
    c = np.ones((N, N, 3)) * rgb(.235, .052, .045); e = np.minimum(xx, 1 - xx); 
    for lo, hi, col in ((0, .035, (.09, .05, .03)), (.05, .064, (.42, .29, .13)), (.10, .125, (.10, .055, .04)), (.135, .142, (.42, .29, .13))): c[(e >= lo) & (e < hi)] = col
    u, v = (xx - .5) / .36, (yy * 2 % 1 - .5) * 1.4; r = abs(u) + abs(v); inn = abs(u) < .98
    for lo, hi, col in ((.60, .66, (.42, .29, .13)), (.40, .60, (.075, .07, .095)), (.30, .345, (.42, .29, .13)), (0, .14, (.40, .27, .12))): c[inn & (r >= lo) & (r < hi)] = col
    r2 = abs(abs(u) - .82) * 1.6 + abs(abs(v) - .52) * 1.3; c[inn & (r2 < .16)] = (.40, .27, .12); c[inn & (r2 < .08)] = (.10, .055, .04); worn = np.exp(-((xx - .5) / .2) ** 2)[..., None] * (.5 + .2 * nz(N, 40)[..., None])
    c = c * (1 - .45 * worn) + rgb(.20, .125, .085) * .45 * worn; out('carpet', c * (1 + .20 * nz(N, .8)[..., None] + .08 * nz(N, 6)[..., None]))
carpet()
def tiles():
    k = 7; u, v = xx * k % 1, yy * k % 1; g = np.minimum(np.minimum(u, 1 - u), np.minimum(v, 1 - v)); i = (xx * k).astype(int) * 31 + (yy * k).astype(int); sh = rng.normal(size=400)[i % 400]; c = rgb(.40, .47, .42) * (1 + .03 * sh[..., None] + .02 * nz(N, 3)[..., None]); m = (g < .022)[..., None]; out('tiles', np.where(m, rgb(.20, .19, .16) * (1 + .15 * nz(N, 5)[..., None]), c * (1 - .12 * np.clip(.06 - g, 0, .06)[..., None] / .06)))
    a = ((xx * 6).astype(int) + (yy * 6).astype(int)) % 2; out('lino', np.where(a[..., None] == 1, rgb(.33, .30, .23), rgb(.10, .13, .12)) * (1 + .07 * nz(N, 1.4)[..., None] + .1 * nz(N, 40)[..., None]))
tiles()
def cloth(name, col, pat=None, weave=.05):
    c = np.ones((N, N, 3)) * rgb(*col); c = pat(c) if pat else c; w = np.sin(xx * 2 * np.pi * 180) * np.sin(yy * 2 * np.pi * 180); out(name, c * (1 + weave * w[..., None] + .03 * nz(N, 2)[..., None] + .05 * nz(N, 50)[..., None]), 512)
def patches(c):
    k = 6; i = (xx * k).astype(int), (yy * k).astype(int); pal = np.array([(.30, .13, .10), (.20, .22, .27), (.42, .34, .24), (.24, .25, .16), (.38, .22, .16), (.16, .12, .14)]); q = pal[(i[0] * 7 + i[1] * 3 + i[0] * i[1]) % 6]; u, v = xx * k % 1, yy * k % 1; s = np.minimum(np.minimum(u, 1 - u), np.minimum(v, 1 - v)); f = ((np.sin(u * 40) * np.sin(v * 40) > .5) & ((i[0] + i[1]) % 2 == 0))[..., None] * .06; return (q + f) * (1 - .45 * np.exp(-(s / .02) ** 2))[..., None]
def stars(c):
    im = Image.new('L', (N, N), 0); d = ImageDraw.Draw(im)
    for r in range(8):
        for q in range(8): x, y = ((q + .5 * (r % 2) + .25) * N / 8) % N, (r + .5) * N / 8; R = 22 if (r + q) % 3 else 13; d.polygon([(x + (R if k % 2 == 0 else R * .42) * math.sin(k * math.pi / 5), y - (R if k % 2 == 0 else R * .42) * math.cos(k * math.pi / 5)) for k in range(10)], fill=255)
    a = np.asarray(im, float)[..., None] / 255; return c * (1 - a) + rgb(.62, .55, .38) * a
cloth('linen', (.60, .57, .50)); cloth('quilt', (0, 0, 0), patches); cloth('duvet', (.23, .25, .40), stars); cloth('curtain', (.23, .15, .10), lambda c: c * (1 + .25 * (np.sin(xx * 2 * np.pi * 14) > .6)[..., None]))

def rug():   # u goes round it, v from the middle out
    k = 13; i = (yy[::-1] * k).astype(int); pal = np.array([(.34, .13, .12), (.42, .33, .24), (.17, .19, .27), (.40, .24, .20), (.24, .23, .16)]); f = yy[::-1] * k % 1; knot = .75 + .25 * np.abs(np.sin(xx * np.pi * 190 + i * 1.7)); out('rug', pal[i * 2 % 5] * (knot * (1 - .5 * np.abs(f - .5) ** 1.5 * 2.8) * (1 + .12 * nz(N, 4)))[..., None], 512)
rug()
g = nz(N, .7, 60) * .6 + nz(N, 2.5, 120) * .7; out('hair', (rgb(.085, .046, .026) + rgb(.21, .125, .07) * np.clip(.32 + .27 * g, 0, 1)[..., None]), 512)
def night():   # what the windows look out on: rain-dark sky, bare trees, one lit window a long way off
    r = np.random.default_rng(11); im = Image.new('L', (N, N), 0); d = ImageDraw.Draw(im)
    def branch(x, y, a, L, w):
        if L < 9: return
        q = (x + L * math.cos(a), y + L * math.sin(a)); d.line([(x, y), q], fill=255, width=max(1, int(w))); [branch(*q, a + r.normal() * .22 + k, L * r.uniform(.66, .84), w * .68) for k in (-.36, .34)]
    [branch(x, N, -math.pi / 2 + r.normal() * .08, r.uniform(110, 170), 13) for x in (90, 330, 560, 700, 930)]
    d.rectangle([0, N * .86, N, N], fill=255); t = np.asarray(im.filter(ImageFilter.GaussianBlur(1.6)), float)[..., None] / 255; sky = rgb(.050, .068, .110) * (1.15 - .8 * np.abs(yy - .62))[..., None] * (1 + .16 * nz(N, 70, 24)[..., None]); c = sky * (1 - t) + rgb(.008, .010, .016) * t; c[590:602, 806:815] = (.42, .30, .12); out('night', c)
night()

# ------------------------------------------------ photographs and drawings, all on one sheet
A = 2048; sheet = Image.new('RGB', (A, A), (30, 24, 18)); atlas = {}; cur = [8, 8, 0]
def place(name, im):
    w, h = im.size
    if cur[0] + w + 8 > A: cur[0] = 8; cur[1] += cur[2] + 8; cur[2] = 0
    x, y = cur[0], cur[1]; assert y + h <= A, name; sheet.paste(im, (x, y)); atlas[name] = [(x + 1) / A, 1 - (y + h - 1) / A, (x + w - 1) / A, 1 - (y + 1) / A]; cur[0] += w + 8; cur[2] = max(cur[2], h)
def photo(w, h, people, back='wall', seed=0, tear=None):
    """a faded family snap: soft shapes only. people: (x, height, 'w' woman | 'g' girl | 'b' baby | 'o' old)"""
    s = 3; r = np.random.default_rng(seed); W, HH = w * s, h * s; im = Image.new('RGB', (W, HH)); d = ImageDraw.Draw(im)
    if back == 'beach': d.rectangle([0, 0, W, HH * .45], fill=(168, 172, 160)); d.rectangle([0, HH * .45, W, HH * .60], fill=(96, 112, 108)); d.rectangle([0, HH * .60, W, HH], fill=(176, 150, 110))
    elif back == 'garden': d.rectangle([0, 0, W, HH], fill=(90, 98, 62)); [d.ellipse([x - 40, y - 34, x + 40, y + 34], fill=tuple(int(v) for v in (r.integers(50, 100), r.integers(66, 112), r.integers(36, 62)))) for x, y in zip(r.integers(0, W, 90), r.integers(0, int(HH * .8), 90))]; d.rectangle([0, HH * .78, W, HH], fill=(104, 108, 66))
    elif back == 'house': d.rectangle([0, 0, W, HH], fill=(150, 156, 148)); d.rectangle([W * .18, HH * .34, W * .82, HH * .86], fill=(120, 74, 56)); d.polygon([(W * .12, HH * .36), (W * .5, HH * .10), (W * .88, HH * .36)], fill=(66, 54, 50)); [d.rectangle([W * a, HH * b, W * (a + .13), HH * (b + .15)], fill=(34, 32, 34)) for a, b in ((.26, .42), (.61, .42), (.26, .65), (.61, .65))]; d.rectangle([W * .45, HH * .62, W * .55, HH * .86], fill=(50, 34, 28)); d.rectangle([0, HH * .86, W, HH], fill=(96, 100, 64)); d.rectangle([W * .62, HH * .425, W * .735, HH * .565], fill=(64, 56, 44))
    elif back == 'sea': [d.line([(0, HH * t), (W, HH * t + 6 * math.sin(t * 40))], fill=tuple(int(v) for v in rgb(92, 104, 112) * (1.2 - t * .8 + .1 * math.sin(t * 90))), width=4) for t in np.linspace(0, 1, HH // 3)]; d.polygon([(W * .55, HH * .46), (W * .66, HH * .46), (W * .60, HH * .22)], fill=(150, 140, 120))
    else: d.rectangle([0, 0, W, HH], fill=(112, 88, 66)); [d.line([(x, 0), (x, HH)], fill=(102, 80, 60), width=5) for x in range(0, W, 34)]
    im = im.filter(ImageFilter.GaussianBlur(3)); d = ImageDraw.Draw(im)
    for x, ht, k in people:
        X, top = x * W, HH * (1 - ht); u = HH * ht; hr = u * {'w': .105, 'g': .15, 'b': .2, 'o': .11}[k]; skin = (186, 146, 116); hair = {'w': (70, 40, 24), 'g': (104, 62, 32), 'b': (150, 110, 70), 'o': (150, 146, 138)}[k]; cl = {'w': (74, 84, 104), 'g': (156, 70, 62), 'b': (206, 196, 176), 'o': (84, 66, 84)}[k]; cy = top + hr * 1.15; sh = u * {'w': .19, 'g': .2, 'b': .24, 'o': .2}[k]
        if k in 'wg': d.ellipse([X - hr * 1.12, cy - hr * 1.15, X + hr * 1.12, cy + hr * (2.0 if k == 'w' else 2.3)], fill=hair)
        d.rectangle([X - hr * .38, cy + hr * .5, X + hr * .38, cy + hr * 1.6], fill=(166, 126, 98)); d.rounded_rectangle([X - sh, cy + hr * 1.3, X + sh, HH + 40], radius=int(sh * .6), fill=cl); d.ellipse([X - hr * .82, cy - hr, X + hr * .82, cy + hr * 1.12], fill=skin); d.pieslice([X - hr * .95, cy - hr * 1.18, X + hr * .95, cy + hr * .75], 180, 360, fill=hair) if k != 'b' else None
        sh_ = Image.new('L', im.size, 0); q = ImageDraw.Draw(sh_)                       # no faces: only the dents where they'd be, blown out by the flash
        for e in (-1, 1): q.ellipse([X + e * hr * .36 - hr * .22, cy - hr * .08, X + e * hr * .36 + hr * .22, cy + hr * .26], fill=170)
        q.ellipse([X - hr * .26, cy + hr * .52, X + hr * .26, cy + hr * .70], fill=120); im.paste((116, 74, 58), (0, 0), sh_.filter(ImageFilter.GaussianBlur(hr * .10))); gl = Image.new('L', im.size, 0); ImageDraw.Draw(gl).ellipse([X - hr * .7, cy - hr * .9, X + hr * .6, cy + hr * .5], fill=90); im.paste((250, 232, 205), (0, 0), gl.filter(ImageFilter.GaussianBlur(hr * .3))); d = ImageDraw.Draw(im)
    im = im.filter(ImageFilter.GaussianBlur(4.2)).resize((w, h), Image.LANCZOS); a = np.asarray(im, float) / 255; g = a.mean(2, keepdims=True); a = a * .62 + g * rgb(1.06, .92, .70) * .38; Y, X_ = np.mgrid[0:h, 0:w]; vig = 1 - .35 * (((X_ / w - .5) ** 2 + (Y / h - .5) ** 2) * 2)[..., None]; a = a * vig * .86 + .06 + r.normal(size=(h, w, 1)) * .018
    if tear is not None: jag = (tear + .012 * np.sin(np.arange(h) / 31) + .004 * gaussian_filter(r.normal(size=h), 1.2) * 2 + .02 * (np.arange(h) / h - .5)) * w; a[X_ > jag[:, None]] = (.17, .14, .10); a[abs(X_ - jag[:, None]) < 1.6] = (.8, .78, .7)
    return Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8))
place('wedding', photo(240, 304, [(.46, .74, 'w')], 'garden', 1, tear=.70)); place('baby', photo(192, 240, [(.42, .84, 'w'), (.70, .42, 'b')], 'wall', 2)); place('beach', photo(272, 216, [(.38, .72, 'w'), (.62, .46, 'g')], 'beach', 3)); place('school', photo(176, 224, [(.5, .74, 'g')], 'wall', 4)); place('gran', photo(208, 272, [(.5, .80, 'o')], 'wall', 5)); place('house', photo(320, 240, [], 'house', 6)); place('cut', photo(192, 240, [(.36, .78, 'w')], 'garden', 7, tear=.58)); place('girl1', photo(192, 240, [(.52, .70, 'g')], 'garden', 8)); place('girl2', photo(256, 320, [(.40, .80, 'w'), (.66, .52, 'g')], 'wall', 9)); place('girl3', photo(208, 256, [(.48, .60, 'g')], 'beach', 10)); place('two', photo(272, 224, [(.36, .76, 'w'), (.62, .54, 'g')], 'house', 11)); place('sea', photo(400, 304, [], 'sea', 12)); place('mum', photo(192, 240, [(.5, .80, 'w')], 'wall', 13))

def crayon(w, h, fn, paper=(226, 216, 194), seed=0):
    """wax on paper: strokes wobble and skip"""
    r = np.random.default_rng(seed); ink = np.zeros((h, w)); col = np.zeros((h, w, 3)); tooth = gaussian_filter(r.normal(size=(h, w)), .8); tooth /= tooth.std()
    def stroke(pts, c, wd=5, press=.85):
        im = Image.new('L', (w, h), 0); d = ImageDraw.Draw(im); P = []; pts = [(x * w, y * h) for x, y in pts]
        for (x0, y0), (x1, y1) in zip(pts, pts[1:]): n = max(2, int(math.hypot(x1 - x0, y1 - y0) / 7)); P += [(x0 + (x1 - x0) * i / n + r.normal() * .9, y0 + (y1 - y0) * i / n + r.normal() * .9) for i in range(n)]
        P.append(pts[-1]); d.line(P, fill=255, width=wd, joint='curve'); m = np.asarray(im.filter(ImageFilter.GaussianBlur(.8)), float) / 255 * np.clip(press + .42 * tooth, 0, 1); nonlocal ink, col; col[:] = col * (1 - m[..., None]) + np.array(c) * m[..., None]; ink[:] = np.maximum(ink, m)
    def ring(x, y, rx, ry, c, wd=5, turns=1.15): stroke([(x + rx * math.cos(t), y + ry * math.sin(t)) for t in np.linspace(.3, .3 + turns * 2 * math.pi, 34)], c, wd)
    def scrub(x0, y0, x1, y1, c, n=14, wd=6, press=.6): stroke([(x0 + (x1 - x0) * ((i % 2) if True else 0) + r.normal() * .008, y0 + (y1 - y0) * i / n) for i in range(n + 1)], c, wd, press)
    fn(stroke, ring, scrub, r); p = np.array(paper) / 255 * (1 + .015 * tooth[..., None]); return Image.fromarray((np.clip(p * (1 - ink[..., None]) + col * ink[..., None], 0, 1) * 215).astype(np.uint8))
K, RD, BL, GR, YL, PK, BR = (.07, .06, .07), (.70, .12, .10), (.14, .24, .55), (.16, .42, .18), (.85, .65, .12), (.80, .38, .45), (.38, .22, .10)
def man(st, ring, x, y, s, c, hair=None, dress=False, smile=1):
    ring(x, y, .045 * s, .06 * s, c); st([(x, y + .06 * s), (x, y + .24 * s)], c); st([(x - .08 * s, y + .12 * s), (x, y + .10 * s), (x + .08 * s, y + .12 * s)], c)
    if dress: st([(x, y + .09 * s), (x - .07 * s, y + .27 * s), (x + .07 * s, y + .27 * s), (x, y + .09 * s)], c, 6)
    st([(x - .03 * s, y + .36 * s), (x, y + .24 * s), (x + .03 * s, y + .36 * s)], c); st([(x - .02 * s, y + .015 * s), (x - .018 * s, y + .017 * s)], K, 5); st([(x + .02 * s, y + .015 * s), (x + .022 * s, y + .017 * s)], K, 5); st([(x - .02 * s, y + .032 * s), (x, y + (.032 + .01 * smile) * s), (x + .02 * s, y + .032 * s)], RD, 3)
    if hair: [st([(x + k * .045 * s, y - .05 * s), (x + k * .062 * s, y + .06 * s)], hair, 6) for k in (-1, -.8, .8, 1)]
def tall(st, x, foot, top, c=K):   # far too long for the page
    for k in range(5): st([(x + (k - 2) * .006, top), (x + (k - 2) * .008, foot)], c, 7, .95)
    st([(x, top + .10), (x - .10, top + .30), (x - .085, foot - .06)], c, 5); st([(x, top + .10), (x + .10, top + .30), (x + .085, foot - .06)], c, 5); [st([(x + s * .085, foot - .06), (x + s * .085 + d * .02, foot + .02)], c, 3) for s in (-1, 1) for d in (-1, 0, 1)]
def d1(st, ring, scrub, r): scrub(.0, .88, 1, 1, GR, 8, 9); st([(.55, .88), (.55, .50), (.70, .34), (.86, .50), (.86, .88)], BR, 6); ring(.14, .16, .07, .10, YL, 7, 2.4); man(st, ring, .24, .42, 1.15, BL, BR, True); man(st, ring, .40, .60, .75, RD, BR, True)
def d2(st, ring, scrub, r): ring(.5, .42, .24, .20, BR, 7); ring(.32, .26, .07, .06, BR, 6); ring(.68, .26, .07, .06, BR, 6); ring(.42, .40, .02, .015, K, 6, 2); ring(.58, .40, .02, .015, K, 6, 2); st([(.42, .52), (.5, .56), (.58, .52)], K, 5); scrub(.32, .64, .68, .9, BR, 18, 8, .5)
def d3(st, ring, scrub, r): scrub(0, 0, 1, .8, (.10, .11, .20), 34, 12, .75); ring(.78, .20, .06, .09, YL, 7, 2.5); st([(.12, .95), (.12, .55), (.45, .55), (.45, .95)], BR, 7); man(st, ring, .24, .46, .6, PK, BR); [st([(x, y), (x + .012, y + .012)], YL, 5) for x, y in r.random((14, 2)) * (.9, .6)]
def d4(st, ring, scrub, r): man(st, ring, .22, .52, 1.0, PK, BR, True); tall(st, .52, .90, -.05); st([(.06, .95), (.94, .95)], GR, 7); st([(.80, .92), (.80, .36), (.96, .36), (.96, .92)], BR, 6)
def d5(st, ring, scrub, r): st([(.18, .95), (.18, .16), (.82, .16), (.82, .95)], BR, 8); scrub(.21, .19, .79, .94, K, 40, 10, .8); ring(.70, .58, .02, .015, YL, 6, 2)
def d6(st, ring, scrub, r): [ring(.5 + .02 * k, .5, .30 - .05 * k, .34 - .055 * k, c, 8) for k, c in enumerate((RD, YL, GR, BL, PK))]
for i, fn in enumerate((d1, d2, d3, d4, d5, d6)): place(f'draw{i + 1}', crayon(*((300, 210) if i in (0, 2, 3, 5) else (210, 300)), fn, seed=i + 40))
def back(st, ring, scrub, r): scrub(.03, .03, .10, .06, (.62, .58, .46), 5, 9, .5); scrub(.90, .94, .97, .97, (.62, .58, .46), 5, 9, .5)
place('back', crayon(300, 210, back, seed=77))
def height():
    w, h = 120, 1100; im = Image.new('RGB', (w, h), (176, 160, 128)); d = ImageDraw.Draw(im); ft = ImageFont.load_default(20)
    r = np.random.default_rng(5)
    for i, (z, t) in enumerate(((.78, 'aged 2'), (.90, 'aged 3'), (1.01, 'aged 4'), (1.09, 'aged 5'), (1.16, 'aged 6'))): y = int(h * (1 - (z - .13) / 1.78)); d.line([(8, y), (58, y - 1)], fill=(48, 52, 92), width=3); d.text((62, y - 14), t[5:], fill=(48, 52, 92), font=ft)
    for z in (1.70, 1.79, 1.885): y = int(h * (1 - (z - .13) / 1.78)); [d.line([(6 + r.normal() * 3, y + k + r.normal() * 2), (92 + r.normal() * 5, y + k + r.normal() * 4)], fill=(150, 26, 30), width=5) for k in range(2)]
    d.line([(98, 40), (102, 4)], fill=(150, 26, 30), width=5); d.line([(90, 16), (102, 4), (112, 18)], fill=(150, 26, 30), width=5); return im.filter(ImageFilter.GaussianBlur(.7))
place('height', height())
# ---- drawings for the later nights. New ones go at the end, so the older ones stay where the house expects them
ABC = dict(A=[[(0, 1), (.5, 0), (1, 1)], [(.2, .62), (.8, .62)]], B=[[(0, 0), (0, 1)], [(0, .45), (.6, .4), (.85, .7), (.6, 1), (0, 1)]], D=[[(0, 0), (0, 1), (.7, .9), (.95, .5), (.7, .1), (0, 0)]], E=[[(.9, 0), (0, 0), (0, 1), (.9, 1)], [(0, .5), (.7, .5)]], H=[[(0, 0), (0, 1)], [(.9, 0), (.9, 1)], [(0, .5), (.9, .5)]], O=[[(.5 + .5 * math.cos(t), .5 + .5 * math.sin(t)) for t in np.linspace(0, 6.6, 18)]], R=[[(0, 1), (0, 0), (.7, .06), (.8, .3), (.1, .5), (.9, 1)]], S=[[(.9, .12), (.45, 0), (.1, .2), (.8, .7), (.5, 1), (0, .88)]], Y=[[(0, 0), (.45, .5)], [(1, 0), (.2, 1)]], one=[[(.2, .2), (.5, 0), (.5, 1)]], two=[[(.05, .2), (.5, 0), (.9, .25), (0, 1), (1, 1)]])
def letters(st, text, x, y, w, h, c, wd=6, gap=1.45):
    for i, ch in enumerate(text):
        for line in ABC.get({'1': 'one', '2': 'two'}.get(ch, ch), []): st([(x + (i * gap + u) * w, y + v * h + .012 * math.sin(i * 2.3)) for u, v in line], c, wd)
def family(st, ring, scrub, r):      # Mum, her, and somebody who doesn't fit on the page
    st([(.02, .955), (.98, .945)], GR, 7); man(st, ring, .16, .40, 1.35, BL, BR, True); man(st, ring, .39, .60, .86, PK, BR, True, 2)
    for x in (.63, .80): [st([(x + (k - 2) * .008, -.05), (x + (k - 2) * .007 + .01, .90)], K, 7, .95) for k in range(5)]; [st([(x + .01, .90), (x + .01 + d * .028, .965)], K, 4) for d in (-1, 0, 1)]
    [st([(.60 + k * .006, -.05), (.545 + k * .006, .34), (.47 + k * .004, .685)], K, 5) for k in range(3)]; [st([(.47, .685), (.445 + d * .010, .725 + d * .008)], K, 3) for d in (-1, 0, 1)]
def tallman(st, ring, x=.56): tall(st, x, .90, .13); ring(x, .085, .030, .060, K, 6, 2.6)
def last_low(st, ring, scrub, r): tallman(st, ring); [scrub(.38, .20 + .02 * k, .74, .80, c, 24, 9, .85) for k, c in enumerate((K, RD, K))]; [st([(.40 + r.random() * .1, .16 + r.random() * .1), (.62 + r.random() * .12, .74 + r.random() * .1)], K, 9) for _ in range(7)]
def last_middle(st, ring, scrub, r): st([(.3, .95), (.96, .94)], GR, 7); tallman(st, ring, .68); letters(st, 'BYE', .10, .34, .085, .24, PK, 8)
def last_high(st, ring, scrub, r): st([(.03, .95), (.97, .945)], GR, 7); ring(.12, .17, .06, .085, YL, 7, 2.4); man(st, ring, .34, .53, 1.05, PK, BR, True, 2); tallman(st, ring, .60); [st([(.40, .655), (.45, .64), (.505, .60 + .01 * k)], K, 4) for k in range(3)]; st([(.80, .92), (.80, .52), (.88, .40), (.96, .52), (.96, .92)], BR, 6)
def address(st, ring, scrub, r): letters(st, '12 ASH', .14, .20, .085, .22, BL, 7); letters(st, 'ROAD', .20, .56, .10, .24, BL, 7)
for i, (n, fn) in enumerate(dict(family=family, **{'last.low': last_low, 'last.middle': last_middle, 'last.high': last_high}, address=address).items()): place(n, crayon(300, 210, fn, seed=90 + i))
sheet.save(f'{OUT}/pictures.png'); json.dump(atlas, open(f'{OUT}/atlas.json', 'w'))
