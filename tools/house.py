"""Builds the upstairs in Blender. Run by bake.py, or on its own to render a look: house.py OUT_DIR look [spot ...]
Metres. Blender is z up; x runs right, y runs from the corner (0) up the hall to your bedroom (6). The game swaps y and z."""
import bpy, bmesh, math, os, random, sys
from mathutils import Vector, Matrix, noise
R = random.Random(307)
H = 2.38; W = 1.05                       # ceiling, hall width
DOOR_H = 1.95; DOOR_W = .76
OBJ = {}                                 # material name -> list of objects
MATS = {}
G = ['shell']                            # which of these new things belong to
DOORS = {}; SPOTS = {}; ROOMS = {}; WALLS = []; BLOCKS = []

def clear():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    for d in (OBJ, MATS, DOORS, SPOTS, ROOMS): d.clear()
    WALLS.clear(); BLOCKS.clear()

def mat(name, rough=.8, spec=.3, tex=None, glow=None, col=None):
    if name in MATS: return MATS[name]
    m = bpy.data.materials.new(name); m.use_nodes = True; n = m.node_tree; b = n.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = rough; b.inputs['Specular IOR Level'].default_value = spec
    if tex:
        t = n.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(os.path.join(TEX, tex + '.png'), check_existing=True); uv = n.nodes.new('ShaderNodeUVMap'); uv.uv_map = 'uv'; n.links.new(uv.outputs[0], t.inputs[0]); n.links.new(t.outputs[0], b.inputs['Base Color'])
    if col: b.inputs['Base Color'].default_value = (*col, 1)
    if glow: b.inputs['Emission Color'].default_value = (*glow, 1); b.inputs['Emission Strength'].default_value = 1
    MATS[name] = m; return m

def add(me_or_ob, m, group='static'):
    o = me_or_ob
    if not o.data.materials: o.data.materials.append(MATS[m])
    o['m'] = m; o['g'] = G[0] if group == 'static' else group; return o

def mesh(name, verts, faces, m, uv=None, smooth=False, group='static'):
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(v) for v in verts], [], faces); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    l = me.uv_layers.new(name='uv')
    if uv: 
        for i, p in enumerate(me.loops): l.data[i].uv = uv[i]
    else: boxuv(o)
    if smooth: me.shade_smooth()
    return add(o, m, group)

def boxuv(o, s=1.0):
    """1 texture repeat = 1 metre, projected along each face's main axis"""
    me = o.data; l = me.uv_layers.get('uv') or me.uv_layers.new(name='uv'); mw = o.matrix_world
    for p in me.polygons:
        n = p.normal; a = max(range(3), key=lambda i: abs(n[i]))
        for li in p.loop_indices:
            v = me.vertices[me.loops[li].vertex_index].co; u = (v.y, v.z) if a == 0 else (v.x, v.z) if a == 1 else (v.x, v.y); l.data[li].uv = (u[0] * s, u[1] * s)

def box(x0, x1, y0, y1, z0, z1, m, bevel=0, group='static', seg=2, name='box'):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); 
    for v in bm.verts: v.co = Vector(((x0 + x1) / 2 + v.co.x * (x1 - x0), (y0 + y1) / 2 + v.co.y * (y1 - y0), (z0 + z1) / 2 + v.co.z * (z1 - z0)))
    if bevel: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=bevel, segments=seg, affect='EDGES', profile=.5)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); boxuv(o)
    if bevel: me.shade_smooth(); me.set_sharp_from_angle(angle=math.radians(40))
    return add(o, m, group)

def lathe(pts, at, m, n=20, group='static', axis='z', smooth=True):
    v, f = [], []
    for r, h in pts:
        for i in range(n): a = 2 * math.pi * i / n; p = (r * math.cos(a), r * math.sin(a), h); v.append(p if axis == 'z' else (p[2], p[0], p[1]) if axis == 'x' else (p[0], p[2], p[1]))
    for j in range(len(pts) - 1):
        for i in range(n): a, b = j * n + i, j * n + (i + 1) % n; q = [a, b, b + n, a + n]; f.append(q if axis != 'y' else q[::-1])
    return mesh('lathe', [Vector(p) + Vector(at) for p in v], f, m, smooth=smooth, group=group)

def tube(path, r, m, n=6, group='static'):
    v, f = [], []; P = [Vector(p) for p in path]
    for i, p in enumerate(P):
        d = (P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]).normalized(); a = d.orthogonal().normalized(); b = d.cross(a)
        for k in range(n): t = 2 * math.pi * k / n; v.append(p + (a * math.cos(t) + b * math.sin(t)) * r)
    for i in range(len(P) - 1):
        for k in range(n): a, b = i * n + k, i * n + (k + 1) % n; f.append([a, b, b + n, a + n])
    return mesh('tube', v, f, m, smooth=True, group=group)

def sheet(nx, ny, fn, m, group='static', uvs=1.0, both=False):
    """a cloth-like surface: fn(u, v) -> point"""
    v = [fn(i / nx, j / ny) for j in range(ny + 1) for i in range(nx + 1)]; f, uv = [], []
    for j in range(ny):
        for i in range(nx): a = j * (nx + 1) + i; f.append([a, a + 1, a + nx + 2, a + nx + 1]); uv += [(i / nx * uvs, j / ny * uvs), ((i + 1) / nx * uvs, j / ny * uvs), ((i + 1) / nx * uvs, (j + 1) / ny * uvs), (i / nx * uvs, (j + 1) / ny * uvs)]
    return mesh('sheet', v, f, m, uv=uv, smooth=True, group=group)

# ------------------------------------------------ walls
def wall(axis, at, a, b, side, m, holes=(), z0=0, z1=H, block=True, skirt=True, step=.6):
    """one face of a wall. axis 'x': the plane x = at, running a..b along y. side: +1 if the room is on the + side. holes: (a, b, z0, z1)"""
    cuts = sorted({a, b, *[c for h in holes for c in h[:2]]}); k = cuts[:]
    for p, q in zip(cuts, cuts[1:]):
        n = max(1, round((q - p) / step)); k += [p + (q - p) * i / n for i in range(1, n)]
    k = sorted(set(k)); zs = sorted({z0, z1, *[c for h in holes for c in h[2:]]}); v, f, uv = [], [], []
    for p, q in zip(k, k[1:]):
        for s, t in zip(zs, zs[1:]):
            c = ((p + q) / 2, (s + t) / 2)
            if any(h[0] < c[0] < h[1] and h[2] < c[1] < h[3] for h in holes): continue
            i = len(v); pts = [(p, s), (q, s), (q, t), (p, t)]; v += [(at, u, w) if axis == 'x' else (u, at, w) for u, w in pts]; o = [0, 1, 2, 3] if (side > 0) == (axis == 'x') else [3, 2, 1, 0]; f.append([i + j for j in o]); uv += [pts[j] for j in o]
    mesh('wall', v, f, m, uv=uv)
    gaps = [h for h in holes if h[2] < .1]; c = sorted([a, b, *[x for h in gaps for x in h[:2]]])
    for p, q in zip(c[::2], c[1::2]):
        if q - p < .02: continue
        if block: WALLS.append([at, p, at, q] if axis == 'x' else [p, at, q, at])
        if skirt and z0 < .1:
            d = .016 * side; lo, hi = sorted((at, at + d)); (box(lo, hi, p, q, 0, .15, 'paint', .003) if axis == 'x' else box(p, q, lo, hi, 0, .15, 'paint', .003))
            lo, hi = sorted((at, at + d * 1.5)); (box(lo, hi, p, q, 0, .035, 'paint', .003) if axis == 'x' else box(p, q, lo, hi, 0, .035, 'paint', .003))

def flat(x0, x1, y0, y1, z, up, m, hole=None, step=.6):
    nx, ny = max(1, round((x1 - x0) / step)), max(1, round((y1 - y0) / step)); v = [(x0 + (x1 - x0) * i / nx, y0 + (y1 - y0) * j / ny, z) for j in range(ny + 1) for i in range(nx + 1)]; f, uv = [], []
    for j in range(ny):
        for i in range(nx): a = j * (nx + 1) + i; q = [a, a + 1, a + nx + 2, a + nx + 1]; q = q if up else q[::-1]; f.append(q); uv += [v[k][:2] for k in q]
    return mesh('flat', v, f, m, uv=uv)

def door(id, axis, at, c, hinge, swing, thick=.12, m='paint', w=DOOR_W):
    """a doorway through the wall between at and at + thick (either sign), centred on c. hinge: -1 or +1 end. swing: which way it opens, in degrees"""
    a, b = c - w / 2, c + w / 2; lo, hi = sorted((at, at + thick)); P = lambda u0, u1, d0, d1, z0, z1, mm='paint', bv=.003, g='static': box(d0, d1, u0, u1, z0, z1, mm, bv, g) if axis == 'x' else box(u0, u1, d0, d1, z0, z1, mm, bv, g)
    P(a - .02, a + .012, lo, hi, 0, DOOR_H + .02); P(b - .012, b + .02, lo, hi, 0, DOOR_H + .02); P(a - .02, b + .02, lo, hi, DOOR_H - .012, DOOR_H + .02)          # lining
    for s, d in ((-1, lo), (1, hi)):                                                                                                                              # architrave
        for q0, q1, z0, z1 in ((a - .085, a - .004, 0, DOOR_H + .006), (b + .004, b + .085, 0, DOOR_H + .006), (a - .085, b + .085, DOOR_H + .006, DOOR_H + .085)):
            P(q0, q1, *sorted((d, d + s * .02)), z0, z1, bv=.006); m0, m1 = q0 + (q1 - q0) * .3, q0 + (q1 - q0) * .7
    # the leaf, modelled closed, with four sunk panels each side
    g = 'door.' + id; mid = (lo + hi) / 2; t = .019; u0, u1 = a + .016, b - .016; z0, z1 = .008, DOOR_H - .018; st = .105
    P(u0, u0 + st, mid - t, mid + t, z0, z1, m, .004, g); P(u1 - st, u1, mid - t, mid + t, z0, z1, m, .004, g); P(c - .045, c + .045, mid - t, mid + t, z0 + .1, z1 - .1, m, .004, g)
    for q0, q1 in ((z0, z0 + .2), (.86, 1.02), (z1 - .11, z1)): P(u0 + st - .002, u1 - st + .002, mid - t + .0015, mid + t - .0015, q0, q1, m, .004, g)          # a hair back from the strip that crosses them, or they'd shade each other black
    P(u0 + .05, u1 - .05, mid - .007, mid + .007, z0 + .05, z1 - .05, m, 0, g)
    kx = u0 + .06 if hinge > 0 else u1 - .06
    for s in (-1, 1):
        at_ = (mid + s * t, kx, .98) if axis == 'x' else (kx, mid + s * t, .98); k = lathe([(.027, 0), (.027, .005), (.01, .009), (.009, .03), (.021, .038), (.027, .052), (.022, .066), (0, .071)], (0, 0, 0), 'brass', 14, g, 'z')
        rot = Matrix.Rotation(math.radians(90 * s), 4, 'Y') if axis == 'x' else Matrix.Rotation(math.radians(-90 * s), 4, 'X'); k.data.transform(Matrix.Translation(at_) @ rot); 
    h = b - .012 if hinge > 0 else a + .012; DOORS[id] = dict(hinge=[mid, h] if axis == 'x' else [h, mid], axis=axis, width=w, swing=swing, centre=[mid, c] if axis == 'x' else [c, mid], a=[lo, a] if axis == 'x' else [a, lo], b=[hi, b] if axis == 'x' else [b, hi])
    for e in (a, b): WALLS.append([lo, e, hi, e] if axis == 'x' else [e, lo, e, hi])
    return (a - .02, b + .02, 0, DOOR_H + .02)

def block(x0, x1, y0, y1): BLOCKS.append([x0, y0, x1, y1])

# ------------------------------------------------ things
def frame(axis, at, side, c, z, w, h, pic, m='darkwood', tilt=0, glass=True, name=None):
    d = .018 * side; g = 'static' if not name else 'pic.' + name; b = .022
    P = lambda u0, u1, z0, z1, d0, d1, mm, bv=0: (box(*sorted((at + d0 * side, at + d1 * side)), u0, u1, z0, z1, mm, bv, g) if axis == 'x' else box(u0, u1, *sorted((at + d0 * side, at + d1 * side)), z0, z1, mm, bv, g))
    parts = [P(c - w / 2, c + w / 2, z - h / 2, z - h / 2 + b, .002, .022, m, .003), P(c - w / 2, c + w / 2, z + h / 2 - b, z + h / 2, .002, .022, m, .003), P(c - w / 2, c - w / 2 + b, z - h / 2, z + h / 2, .002, .022, m, .003), P(c + w / 2 - b, c + w / 2, z - h / 2, z + h / 2, .002, .022, m, .003)]
    u0, u1, z0, z1 = c - w / 2 + b, c + w / 2 - b, z - h / 2 + b, z + h / 2 - b; dd = at + .01 * side; pts = [(u0, z0), (u1, z0), (u1, z1), (u0, z1)]; i = ATLAS[pic]; uv = [(i[0], i[1]), (i[2], i[1]), (i[2], i[3]), (i[0], i[3])]
    flip = (side > 0) != (axis == 'x'); q0, q1, q2, q3 = c - w / 2, c + w / 2, z - h / 2, z + h / 2; pp = [(q0, q2), (q1, q2), (q1, q3), (q0, q3)]; mesh('pale', [(at + .0015 * side, u, v) if axis == 'x' else (u, at + .0015 * side, v) for u, v in pp], [[0, 1, 2, 3] if not flip else [3, 2, 1, 0]], 'pale', uv=pp if not flip else pp[::-1], group='bare')
    if flip: uv = [uv[1], uv[0], uv[3], uv[2]]
    o = [0, 1, 2, 3] if not flip else [3, 2, 1, 0]; parts.append(mesh('pic', [(dd, u, w_) if axis == 'x' else (u, dd, w_) for u, w_ in pts], [o], 'pictures', uv=[uv[k] for k in o], group=g))
    if tilt:
        M = Matrix.Translation((at, c, z + h / 2) if axis == 'x' else (c, at, z + h / 2)) @ Matrix.Rotation(math.radians(tilt), 4, 'X' if axis == 'x' else 'Y') @ Matrix.Translation(-Vector((at, c, z + h / 2) if axis == 'x' else (c, at, z + h / 2)))
        for p in parts: p.data.transform(M)
    for p in parts: p['a'], p['along'] = c, 1 if axis == 'x' else 0

def paper(axis, at, side, c, z, w, h, pic, tilt=0, name=None):
    """a drawing taped to the wall, corners lifting"""
    i = ATLAS[pic]; n = 6; flip = (side > 0) != (axis == 'x'); cs, sn = math.cos(math.radians(tilt)), math.sin(math.radians(tilt)); g = 'pic.' + name if name else 'static'
    def fn(u, v):
        x, y = (u - .5) * w, (v - .5) * h; lift = .003 + .012 * (abs(u - .5) * 2) ** 3 * (abs(v - .5) * 2) ** 3; X, Z = c + x * cs - y * sn, z + x * sn + y * cs; return (at + side * lift, X, Z) if axis == 'x' else (X, at + side * lift, Z)
    o = sheet(n, n, fn, 'pictures', g); l = o.data.uv_layers['uv']
    for d in l.data: u, v = d.uv; d.uv = (i[0] + (i[2] - i[0]) * ((1 - u) if flip else u), i[1] + (i[3] - i[1]) * v)
    if flip: o.data.flip_normals()

def curtain(axis, at, a, b, z0, z1, m, depth=.05, folds=None, side=1, group='static', open_=0):
    n = int((b - a) / .02); k = folds or (b - a) / .11
    def fn(u, v):
        t = a + (b - a) * u; w = math.sin(u * k * 2 * math.pi + math.sin(u * 9) * 1.3) * depth * (.55 + .45 * (1 - v)) + .015 * math.sin(u * k * 5.1 + 2); return (at + side * w, t, z0 + (z1 - z0) * v) if axis == 'x' else (t, at + side * w, z0 + (z1 - z0) * v)
    o = sheet(n, 10, fn, m, group, uvs=(b - a))
    if axis == 'y': o.data.flip_normals()
    return o

def pillow(cx, cy, cz, w, d, h, m, dent=None, rot=0, group='static'):
    n = 18; c, s = math.cos(rot), math.sin(rot); parts = []
    for sg in (1, -1):
        def fn(u, v):
            x, y = u * 2 - 1, v * 2 - 1; e = max(0, 1 - abs(x) ** 3.2) ** .5 * max(0, 1 - abs(y) ** 3.2) ** .5; pin = 1 - .07 * (1 - abs(x * y)) * (abs(x) ** 6 + abs(y) ** 6); z = sg * e * h / 2 * (1 + .12 * noise.noise(Vector((x * 2.3, y * 2.3, cx * 7 + sg))))
            if dent and sg > 0: q = (x - dent[0]) ** 2 / .16 + (y - dent[1]) ** 2 / .22; z -= dent[2] * math.exp(-q)
            X, Y = x * w / 2 * pin, y * d / 2 * pin; return (cx + X * c - Y * s, cy + X * s + Y * c, cz + z)
        o = sheet(n, n, fn, m, group)
        if sg < 0: o.data.flip_normals()

def bed(x0, x1, y0, y1, head, z_top, m, iron=False, legs=.36):
    """head: +1 if the pillows are at y1. Slats at legs height, for lying under."""
    ys = (y0, y1) if head > 0 else (y1, y0); s = head; dw = 'darkwood'
    for x in (x0 + .03, x1 - .03):
        for y in (y0 + .03, y1 - .03): box(x - .03, x + .03, y - .03, y + .03, 0, legs + .12, dw, .006)
    box(x0, x0 + .028, y0 + .03, y1 - .03, legs - .06, legs + .12, dw, .004); box(x1 - .028, x1, y0 + .03, y1 - .03, legs - .06, legs + .12, dw, .004)
    hb = ys[1]; box(x0, x1, *sorted((hb, hb + s * .035)), .2, 1.05, dw, .008); box(x0 - .015, x1 + .015, *sorted((hb - s * .01, hb + s * .045)), 1.03, 1.075, dw, .01); fb = ys[0]; box(x0, x1, *sorted((fb, fb - s * .03)), .2, legs + .2, dw, .008)
    n = int((y1 - y0) / .135)
    for i in range(n): y = y0 + .06 + (y1 - y0 - .12) * i / (n - 1); box(x0 + .03, x1 - .03, y - .035, y + .035, legs - .018, legs, 'slat', .003)
    box((x0 + x1) / 2 - .02, (x0 + x1) / 2 + .02, y0 + .03, y1 - .03, legs - .055, legs - .019, 'slat', .003)
    flat(x0 + .03, x1 - .03, y0 + .03, y1 - .03, legs + .001, 0, 'ticking')
    o = box(x0 + .03, x1 - .03, y0 + .03, y1 - .03, legs + .002, z_top, m, .05, seg=4); block(x0 - .02, x1 + .02, min(y0, y1), max(y0, y1))

def duvet(x0, x1, y0, y1, z, drop, m, humps, group='static', seed=0, fold=None, res=.03, thick=.05):
    """covers thrown over a bed. humps: (x, y, sx, sy, height). fold: (y, towards) turned back from there"""
    nx, ny = int((x1 - x0 + 2 * drop) / res), int((y1 - y0) / res)
    def fn(u, v):
        X, Y = x0 - drop + (x1 - x0 + 2 * drop) * u, y0 + (y1 - y0) * v; over = max(0, x0 - X, X - x1); x = min(max(X, x0 - .02), x1 + .02); q = Vector((X * 1.6, Y * 1.6, seed))
        zz = z + thick + .035 * noise.noise(q) + .022 * noise.noise(q * 2.7) + .012 * (1 - abs(noise.noise(q * 5.1)) * 2)
        for hx, hy, sx, sy, hh in humps: d = ((X - hx) / sx) ** 2 + ((Y - hy) / sy) ** 2; zz += hh * math.exp(-d * d * .7) * (1 + .22 * noise.noise(q * 3.3))
        if over: k = over; f = .018 * math.sin(Y * 21 + 2 * noise.noise(q * 2)) * min(1, k * 6); zz = zz * 1 - max(0, k - .015) * .97; x = (x0 - .025 - f if X < x0 else x1 + .025 + f)
        return (x, Y + .012 * noise.noise(q * 3 + Vector((9, 0, 0))), max(zz, .05))
    return sheet(nx, ny, fn, m, group, uvs=2)

def head(cx, cy, cz):
    """the back of a child's head on a pillow. She's on her side, facing the wall. Crown towards +y, face towards +x."""
    A = (.088, .108, .078); g = 'girl.head'; n = 22; sk = lambda th, ph, k=1: Vector((cx - A[0] * k * math.sin(th) * math.cos(ph), cy + A[1] * k * math.cos(th), cz + A[2] * k * math.sin(th) * math.sin(ph)))     # th from the crown, ph 0 at the back of the head
    v = [sk(math.pi * j / 14, 2 * math.pi * i / n) for j in range(15) for i in range(n)]; f = [[j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i] for j in range(14) for i in range(n)]; mesh('skull', v, f, 'skin', smooth=True, group=g)
    v, f, uv = [], [], []; N_ = 30; M_ = 16                                                    # hair close to the head
    for j in range(M_ + 1):
        for i in range(N_ + 1): ph = -2.05 + 4.1 * i / N_; th = .02 + 2.25 * j / M_ * (1 - .22 * abs(ph / 2.05) ** 3); r = 1.10 + .05 * math.sin(ph * 17 + th * 2.2) * .5 + .05 * noise.noise(Vector((ph * 5, th * 1.6, 2))) + .05 * (j / M_); v.append(sk(th, ph, r))
    for j in range(M_):
        for i in range(N_): a = j * (N_ + 1) + i; f.append([a, a + N_ + 1, a + N_ + 2, a + 1]); uv += [(i / N_ * 1.3, j / M_), (i / N_ * 1.3, (j + 1) / M_), ((i + 1) / N_ * 1.3, (j + 1) / M_), ((i + 1) / N_ * 1.3, j / M_)]
    mesh('hair', v, f, 'hair', uv=uv, smooth=True, group=g)
    for k in range(120):                                                                        # and long locks of it, over the pillow and down her back
        ph = R.uniform(-1.75, 1.75); t0 = R.uniform(.25, 1.7); L = R.uniform(.16, .30); P = [sk(t0 + (2.0 - t0) * i / 5, ph + .05 * math.sin(i), 1.12 + .03 * R.random()) for i in range(6)]; d = Vector((-.55 - .5 * R.random(), -.9, .1 * math.sin(ph))).normalized(); p = P[-1].copy()
        for i in range(8): d = (d + Vector((R.uniform(-.16, .10), R.uniform(-.1, .1), -.42))).normalized(); p = p + d * L / 8; floor_ = .628 + .012 * R.random() + (.03 if p.y > 1.42 else 0); (setattr(p, 'z', floor_), setattr(d, 'z', max(d.z, -.05))) if p.z < floor_ else None; P.append(p.copy())
        w0 = R.uniform(.004, .0085); v, f, uv = [], [], []; m_ = len(P)
        for i, q in enumerate(P):
            dd = (P[min(i + 1, m_ - 1)] - P[max(i - 1, 0)]).normalized(); o_ = (q - Vector((cx, cy, cz))) if i < 7 else Vector((0, 0, 1)); s_ = dd.cross(o_).normalized(); u_ = s_.cross(dd).normalized(); w_ = w0 * (1 - (i / (m_ - 1)) ** 2.5 * .93) * (.55 + .45 * min(1, i / 2))
            for a in range(6): t = a / 6 * 2 * math.pi; v.append(q + s_ * math.cos(t) * w_ + u_ * math.sin(t) * w_ * .38)
        for i in range(m_ - 1):
            for a in range(6): b = (a + 1) % 6; f.append([i * 6 + a, i * 6 + b, i * 6 + 6 + b, i * 6 + 6 + a]); uv += [(k * .13 + a * .03, i / m_), (k * .13 + a * .03 + .03, i / m_), (k * .13 + a * .03 + .03, (i + 1) / m_), (k * .13 + a * .03, (i + 1) / m_)]
        mesh('lock', v, f, 'hair', uv=uv, smooth=True, group=g)

def lampshade(x, y, z, r0, r1, h, m, group='static'): lathe([(r0, 0), (r1, h)], (x, y, z), m, 24, group)

def person_lump(): pass

# ------------------------------------------------ pictures: name -> uv box in the pictures atlas (paint.py draws it)
ATLAS = {}

def build(tex, atlas):
    global TEX; clear(); TEX = tex; ATLAS.clear(); ATLAS.update(atlas)
    mat('wallpaper', .85, .2, 'wallpaper'); mat('paint', .42, .4, 'paint'); mat('ceiling', .95, .1, 'ceiling'); mat('carpet', 1, .05, 'carpet'); mat('boards', .45, .4, 'boards'); mat('girlpaper', .85, .2, 'girlpaper'); mat('roompaper', .85, .2, 'roompaper'); mat('tiles', .2, .5, 'tiles'); mat('lino', .35, .4, 'lino')
    mat('darkwood', .4, .4, 'darkwood'); mat('slat', .7, .2, 'slat'); mat('linen', .95, .1, 'linen'); mat('quilt', .95, .1, 'quilt'); mat('duvet', .95, .1, 'duvet'); mat('curtain', .95, .1, 'curtain'); mat('pictures', .6, .3, 'pictures'); mat('brass', .3, .5, col=(.45, .30, .12)); mat('black', .4, .4, col=(.02, .02, .022)); mat('cream', .4, .4, col=(.55, .50, .40)); mat('white', .25, .5, col=(.72, .72, .70)); [mat('shade.' + l, .9, .1, col=(.62, .50, .34)) for l in ('hall', 'landing', 'bedside', 'none')]; [mat('bulb.' + l, .5, .2, col=(.6, .55, .45)) for l in ('hall', 'landing', 'bathroom')]; mat('shade.girlLamp', .9, .1, col=(.60, .30, .30)); mat('rug', 1, .05, 'rug'); mat('hair', .45, .4, 'hair'); mat('skin', .55, .3, col=(.52, .32, .23)); mat('pale', .85, .2, 'pale'); mat('ticking', 1, .05, col=(.030, .024, .020)); mat('card', .9, .1, col=(.36, .24, .14)); mat('red', .6, .3, col=(.42, .05, .04)); mat('blue', .7, .2, col=(.10, .17, .30)); mat('pink', .8, .2, col=(.60, .30, .30)); mat('green', .7, .2, col=(.14, .26, .15)); mat('night', 1, 0, 'night'); mat('fur', 1, .05, col=(.24, .15, .08))
    T = .1                                                                          # wall thickness
    # ---- the hall: x 0..W, y 0..6. The corridor: x 0..4.6, y 0..W
    bath = door('bathroom', 'x', 0, 3.30, -1, 88, -T); cup = door('cupboard', 'x', W, 4.35, 1, 80, T, w=.62); bedr = door('bedroom', 'y', 6, .52, -1, 92, T); her = door('girl', 'x', 4.6, .52, 1, 95, T)
    wall('x', 0, 0, 6, 1, 'wallpaper', [bath]); wall('x', W, W, 6, -1, 'wallpaper', [cup]); wall('y', 6, 0, W, -1, 'wallpaper', [bedr])
    st0, st1 = 1.75, 2.75; wall('y', 0, 0, 4.6, 1, 'wallpaper', [(st0, st1, 0, H)]); wall('y', W, W, 4.6, -1, 'wallpaper'); wall('x', 4.6, 0, W, -1, 'wallpaper', [her])
    flat(0, W, W, 6, 0, 1, 'boards'); flat(0, 4.6, 0, W, 0, 1, 'boards'); flat(0, W, W, 6, H, 0, 'ceiling'); flat(0, 4.6, 0, W, H, 0, 'ceiling')
    def runner(x0, x1, y0, y1, along):
        def fn(u, v): X, Y = x0 + (x1 - x0) * u, y0 + (y1 - y0) * v; e = min(u, 1 - u, 1) if along == 'y' else min(v, 1 - v); return (X, Y, .004 + min(.007, e * .3) + .0022 * noise.noise(Vector((X * 5, Y * 3, 1))))
        o = sheet(max(4, int((x1 - x0) / .1)), max(4, int((y1 - y0) / .1)), fn, 'carpet'); l = o.data.uv_layers['uv']
        for d in l.data: u, v = d.uv; d.uv = (u, v * (y1 - y0) / .72) if along == 'y' else (v, u * (x1 - x0) / .72)
    G[0] = 'stuff'
    runner(.165, .885, .60, 5.86, 'y'); runner(.93, 4.5, .165, .885, 'x')
    mat('powder', 1, .05, col=(.72, .70, .67)); sheet(10, 50, lambda u, v: (.02 + 1.01 * u, .95 + 5.02 * v, .0165), 'powder', 'powder')
    G[0] = 'shell'
    box(-.0, W, 6 - .0, 6 + T, -.01, .006, 'darkwood', .002); box(4.6, 4.6 + T, .1, .94, -.01, .006, 'darkwood', .002); box(-T, 0, 2.9, 3.7, -.01, .006, 'darkwood', .002)
    # picture rail, and the hall's things
    for a in (('x', 0, 0, 6, 1), ('x', W, W, 6, -1), ('y', 0, 0, st0 - .06, 1), ('y', 0, st1 + .06, 4.6, 1), ('y', W, W, 4.6, -1)):
        ax, at, p, q, s = a; lo, hi = sorted((at, at + s * .022)); (box(lo, hi, p, q, 2.03, 2.065, 'paint', .006) if ax == 'x' else box(p, q, lo, hi, 2.03, 2.065, 'paint', .006))
    G[0] = 'stuff'
    frame('x', 0, 1, 5.35, 1.52, .30, .38, 'wedding'); frame('x', 0, 1, 4.72, 1.50, .24, .30, 'baby', tilt=1.2); frame('x', 0, 1, 2.35, 1.53, .34, .27, 'beach'); frame('x', 0, 1, 1.72, 1.50, .22, .28, 'school', tilt=-1.6); frame('x', W, -1, 5.45, 1.55, .26, .34, 'gran'); frame('x', W, -1, 3.25, 1.52, .40, .30, 'house'); frame('x', W, -1, 2.55, 1.50, .24, .30, 'cut', tilt=.8); frame('x', W, -1, 1.9, 1.53, .24, .30, 'girl1'); frame('y', W, -1, 2.3, 1.52, .32, .40, 'girl2'); frame('y', W, -1, 3.2, 1.5, .26, .32, 'girl3', tilt=1.5); frame('y', 0, 1, 3.55, 1.52, .34, .28, 'two')
    # phone table at the corner, straight ahead as you come out of your room
    tx0, tx1, ty = .24, .80, .30; box(tx0, tx1, .012, ty, .70, .725, 'darkwood', .005); box(tx0 + .03, tx1 - .03, .02, ty - .02, .58, .70, 'darkwood', .003)
    for x in (tx0 + .035, tx1 - .035):
        for y in (.035, ty - .035): lathe([(.017, 0), (.012, .05), (.02, .3), (.014, .5), (.02, .6)], (x, y, 0), 'darkwood', 10)
    block(tx0, tx1, 0, ty + .02); px, py = .56, .17; box(px - .10, px + .10, py - .09, py + .09, .727, .765, 'cream', .012); box(px - .085, px + .085, py - .06, py + .05, .765, .80, 'cream', .016)
    lathe([(.045, 0), (.047, .008), (.02, .012), (0, .012)], (px, py + .045, .785), 'cream', 20); SPOTS['phone'] = [px, py, .8, 0]
    h = [box(px - .115, px + .115, py - .045, py - .010, .812, .836, 'cream', .010, 'phone'), lathe([(.028, 0), (.03, .02), (.02, .032)], (px - .09, py - .028, .797), 'cream', 14, 'phone'), lathe([(.028, 0), (.03, .02), (.02, .032)], (px + .09, py - .028, .797), 'cream', 14, 'phone')]
    tube([(px - .10 - .012 * math.sin(t * .9), py + .02 + t * .002, .75 - .045 * math.sin(t / 40 * math.pi) + .006 * math.sin(t * 1.9)) for t in range(41)], .003, 'cream', 5); lathe([(.045, 0), (.04, .08), (.055, .15), (.03, .19), (.028, .22)], (.34, .16, .727), 'blue', 16)
    for i in range(7): a = i * 1.1; tube([(.34, .16, .93), (.34 + .03 * math.cos(a), .16 + .03 * math.sin(a), 1.08), (.34 + (.06 + .02 * (i % 3)) * math.cos(a), .16 + .06 * math.sin(a), 1.17 + .02 * (i % 2))], .002, 'fur', 4); lathe([(0, 0), (.012, .008), (.016, .022), (0, .03)], (.34 + (.06 + .02 * (i % 3)) * math.cos(a), .16 + .06 * math.sin(a), 1.165 + .02 * (i % 2)), 'pink' if i % 2 else 'fur', 7)
    G[0] = 'shell'
    # ceiling light, waist-high switches, a radiator, coat hooks
    for lx, ly, id in ((W / 2, 3.7, 'hall'), (3.4, W / 2, 'landing')): lathe([(.05, H), (.05, H - .02), (.012, H - .03), (.012, H - .16)], (lx, ly, 0), 'cream', 12); lathe([(.055, H - .16), (.15, H - .30), (.145, H - .305), (.05, H - .165)], (lx, ly, 0), 'shade.' + id, 22); lathe([(0, H - .275), (.025, H - .26), (.03, H - .235), (.018, H - .20), (.016, H - .16)], (lx, ly, 0), 'bulb.' + id, 12)
    for ax, at, s, c in (('x', 0, 1, 5.80), ('x', 0, 1, 2.78), ('y', 0, 1, 1.3), ('x', 4.6, -1, 1.0)): lo, hi = sorted((at, at + s * .010)); (box(lo, hi, c - .04, c + .04, .93, 1.01, 'cream', .003) if ax == 'x' else box(c - .04, c + .04, lo, hi, .93, 1.01, 'cream', .003)); lo, hi = sorted((at, at + s * .017)); (box(lo, hi, c - .008, c + .008, .955, .985, 'cream', .002) if ax == 'x' else box(c - .008, c + .008, lo, hi, .955, .985, 'cream', .002))
    for i in range(9): x = 3.05 + i * .055; box(x, x + .045, .03, .095, .16, .72, 'cream', .016)
    box(3.03, 3.56, .045, .08, .18, .22, 'cream', .01); block(3.0, 3.6, 0, .11)
    # ---- stairs down, a gate across them, a window over them
    n = 12; rise, go = .2, .25; wall('x', st0, -3.4, 0, 1, 'wallpaper', z0=-2.6, skirt=False, block=False); wall('x', st1, -3.4, 0, -1, 'wallpaper', z0=-2.6, skirt=False, block=False); wall('y', -3.4, st0, st1, 1, 'wallpaper', [(1.95, 2.55, .75, 1.75)], z0=-2.6, skirt=False, block=False); flat(st0, st1, -3.4, 0, H, 0, 'ceiling')
    for i in range(n): y = -i * go; z = -(i + 1) * rise; box(st0, st1, y - go, y + (0 if i else 0), z - .03, z, 'boards', .006); box(st0, st1, y - .012, y, z, z + rise, 'paint'); sheet(4, 3, lambda u, v, y=y, z=z: (st0 + .2 + .6 * u, y - go * v, z + .008), 'carpet')
    flat(st0, st1, -3.4, -n * go, -n * rise, 1, 'boards'); 
    for x in [st0 + .05 + i * .09 for i in range(11)]: box(x - .009, x + .009, -.035, -.017, .08, .80, 'paint', .003)
    box(st0 + .01, st1 - .01, -.042, -.01, .80, .835, 'paint', .005); box(st0 + .01, st1 - .01, -.042, -.01, .05, .085, 'paint', .005); WALLS.append([st0, 0, st1, 0]); box(2.43, 2.49, -.055, -.0, .74, .80, 'cream', .006)
    for z0, z1 in ((.75, .79), (1.71, 1.75), (1.235, 1.265)): box(1.95, 2.55, -3.45, -3.40, z0, z1, 'paint', .004)
    for x0, x1 in ((1.95, 1.99), (2.51, 2.55), (2.235, 2.265)): box(x0, x1, -3.45, -3.40, .75, 1.75, 'paint', .004)
    tube([(st1 - .06, .0, .92), (st1 - .06, -3.2, -1.62)], .022, 'darkwood', 10)
    # ---- your bedroom: x -1.75..2.25, y 6.1..9.7
    bx0, bx1, by0, by1 = -1.75, 2.25, 6 + T, 9.7; win = (6.9, 8.2, .85, 1.95)
    wall('y', by0, bx0, bx1, 1, 'roompaper', [bedr]); wall('x', bx0, by0, by1, 1, 'roompaper', [win]); wall('x', bx1, by0, by1, -1, 'roompaper'); wall('y', by1, bx0, bx1, -1, 'roompaper'); flat(bx0, bx1, by0, by1, 0, 1, 'boards'); flat(bx0, bx1, by0, by1, H, 0, 'ceiling')
    for z0, z1 in ((.82, .86), (1.93, 1.97), (1.38, 1.41)): box(bx0 - .06, bx0 - .01, 6.9, 8.2, z0, z1, 'paint', .004)
    for y0, y1 in ((6.9, 6.94), (8.16, 8.2), (7.535, 7.565)): box(bx0 - .06, bx0 - .01, y0, y1, .85, 1.95, 'paint', .004)
    G[0] = 'shell'
    box(bx0 - .06, bx0 + .12, 6.84, 8.26, .80, .83, 'paint', .006); G[0] = 'stuff'; curtain('x', bx0 + .07, 6.62, 7.12, .12, 2.12, 'curtain'); curtain('x', bx0 + .07, 7.86, 8.5, .12, 2.12, 'curtain'); tube([(bx0 + .07, 6.55, 2.13), (bx0 + .07, 8.57, 2.13)], .012, 'brass', 8)
    ex0, ex1, ey0, ey1 = -.55, .95, 7.66, 9.62; bed(ex0, ex1, ey0, ey1, 1, .60, 'linen'); SPOTS['bed'] = [ex1 + .42, 8.55, 0, 90]; SPOTS['under'] = [(ex0 + ex1) / 2 + .1, 8.75, .15, 180]
    sheet(22, 18, lambda u, v: (.02 + .52 * u + .03 * math.sin(v * 9), 8.45 + .42 * v + .04 * math.sin(u * 7), .012 + .05 * abs(noise.noise(Vector((u * 5, v * 5, 4)))) + .03 * abs(noise.noise(Vector((u * 11, v * 9, 6))))), 'duvet', 'blanket')
    sheet(8, 5, lambda u, v: (-.22 + .13 * u, 9.02 + .06 * v + .03 * u * u, .006 + .018 * math.sin(v * 3.14) * (1 - u * .3)), 'pink', 'under'); box(-.20, -.05, 8.80, 8.812, .002, .008, 'black', .001, 'under'); [box(-.198 + i * .0075, -.195 + i * .0075, 8.775, 8.80, .002, .007, 'black', 0, 'under') for i in range(20)]; lathe([(0, 0), (.005, .001), (.006, .005), (.004, .009), (0, .010)], (.10, 9.12, .001), 'white', 9, 'under')
    pillow(-.18, 9.32, .68, .66, .42, .17, 'linen'); pillow(.58, 9.30, .665, .66, .42, .15, 'linen', dent=(.1, -.1, .055), rot=.06)
    duvet(ex0, ex1, 7.64, 9.02, .60, .30, 'quilt', [(.05, 8.3, .42, .5, .10), (.62, 8.75, .33, .26, .20), (-.2, 7.95, .3, .3, .06)], seed=3); sheet(30, 6, lambda u, v: (ex0 + (ex1 - ex0) * u, 8.98 + .16 * v + .02 * math.sin(u * 11), .655 + .05 * math.sin(v * 3.1) + .02 * noise.noise(Vector((u * 6, v * 3, 5))) + (.09 * math.exp(-((u - .8) / .16) ** 2))), 'linen')
    for x in (1.02,): box(x, x + .42, 9.26, 9.66, 0, .56, 'darkwood', .006); box(x - .01, x + .43, 9.25, 9.67, .56, .58, 'darkwood', .006); box(x + .03, x + .39, 9.245, 9.262, .33, .52, 'darkwood', .004); lathe([(0, 0), (.012, .004), (.012, .018), (0, .022)], (x + .21, 9.245, .425), 'brass', 10, axis='y'); block(x, x + .42, 9.24, 9.7)
    box(1.10, 1.28, 9.36, 9.46, .582, .655, 'black', .008); SPOTS['clock'] = [1.19, 9.355, .62, 0]; lathe([(.055, 0), (.06, .01), (.02, .03), (.014, .06), (.03, .12), (.012, .2), (.012, .24)], (1.36, 9.50, .582), 'cream', 18); lathe([(.075, .80), (.13, .63 + .0), (.127, .63), (.073, .80)][::-1], (1.36, 9.50, .17), 'shade.bedside', 24)
    lathe([(.03, 0), (.034, .09), (.032, .09), (.028, .006), (0, .006)], (1.13, 9.55, .582), 'white', 16)
    box(-1.70, -1.12, 8.75, 9.62, 0, 2.02, 'darkwood', .008); box(-1.12, -1.10, 8.78, 9.18, .12, 1.95, 'darkwood', .006); box(-1.12, -1.10, 9.20, 9.60, .12, 1.95, 'darkwood', .006); block(-1.75, -1.10, 8.75, 9.7)
    for y in (9.14, 9.24): lathe([(0, 0), (.012, .004), (.012, .02), (0, .025)], (-1.10, y, 1.05), 'brass', 10, axis='x')
    box(1.78, 2.22, 6.75, 7.85, 0, .82, 'darkwood', .008); box(1.76, 2.22, 6.73, 7.87, .82, .845, 'darkwood', .006); block(1.76, 2.25, 6.73, 7.87); mat('mirror', .08, .8, col=(.05, .055, .06)); box(2.17, 2.20, 6.98, 7.62, .92, 1.62, 'darkwood', .01); box(2.164, 2.172, 7.02, 7.58, .96, 1.58, 'mirror')
    for z in (.08, .33, .58):
        for y in (6.78, 7.32): box(1.768, 1.782, y, y + .50, z, z + .21, 'darkwood', .004); lathe([(0, 0), (-.012, .004), (-.012, .018), (0, .022)], (1.768, y + .25, z + .1), 'brass', 10, axis='x')
    box(1.72, 2.0, 8.2, 8.62, .42, .46, 'darkwood', .008); [box(x - .015, x + .015, y - .015, y + .015, 0, .42, 'darkwood', .003) for x in (1.75, 1.97) for y in (8.23, 8.59)]; box(1.96, 1.99, 8.2, 8.62, .46, .95, 'darkwood', .008); block(1.7, 2.25, 8.15, 8.66); o = sheet(16, 14, lambda u, v: (1.70 + .30 * u, 8.2 + .42 * v + .02 * math.sin(u * 7), .47 + .05 * noise.noise(Vector((u * 4, v * 4, 8))) + (.46 * max(0, u - .8) * 5 if u > .8 else 0)), 'blue')
    G[0] = 'shell'
    lathe([(.13, H), (.13, H - .015), (.012, H - .02), (.012, H - .1)], (.3, 7.4, 0), 'cream', 14); lathe([(.06, H - .1), (.17, H - .26), (.165, H - .265), (.055, H - .105)], (.3, 7.4, 0), 'shade.none', 22); G[0] = 'stuff'; frame('y', by1, -1, .2, 1.55, .5, .38, 'sea'); frame('x', bx1, -1, 9.0, 1.5, .24, .30, 'mum')
    G[0] = 'shell'
    # ---- her room: x 4.7..7.7, y -1.5..1.9
    gx0, gx1, gy0, gy1 = 4.6 + T, 7.7, -1.5, 1.9; gw = (5.7, 6.7, .9, 1.9)
    wall('x', gx0, gy0, gy1, 1, 'girlpaper', [her]); wall('x', gx1, gy0, gy1, -1, 'girlpaper'); wall('y', gy0, gx0, gx1, 1, 'girlpaper', [gw]); wall('y', gy1, gx0, gx1, -1, 'girlpaper'); flat(gx0, gx1, gy0, gy1, 0, 1, 'boards'); flat(gx0, gx1, gy0, gy1, H, 0, 'ceiling')
    for z0, z1 in ((.87, .91), (1.88, 1.92), (1.385, 1.415)): box(5.7, 6.7, gy0 - .06, gy0 - .01, z0, z1, 'paint', .004)
    for x0, x1 in ((5.7, 5.74), (6.66, 6.7), (6.185, 6.215)): box(x0, x1, gy0 - .06, gy0 - .01, .9, 1.9, 'paint', .004)
    box(5.64, 6.76, gy0 - .06, gy0 + .10, .85, .88, 'paint', .006); G[0] = 'stuff'; curtain('y', gy0 + .06, 5.45, 5.98, .5, 2.05, 'pink', .035); curtain('y', gy0 + .06, 6.42, 6.95, .5, 2.05, 'pink', .035); tube([(5.4, gy0 + .06, 2.06), (7.0, gy0 + .06, 2.06)], .010, 'cream', 8)
    hx0, hx1, hy0, hy1 = 6.72, 7.64, .02, 1.84; bed(hx0, hx1, hy0, hy1, 1, .52, 'linen', legs=.34); pillow(7.18, 1.56, .585, .62, .40, .15, 'linen', dent=(-.05, 0, .04)); SPOTS['girlbed'] = [hx0 - .38, 1.15, 0, -90]; SPOTS['girlhead'] = [7.16, 1.47, .68, 0]
    head(7.17, 1.50, .700)
    duvet(hx0, hx1, 0.0, 1.34, .52, .24, 'duvet', [(7.20, .98, .19, .36, .19), (7.10, .52, .25, .24, .15)], seed=11, group='girlcover.in'); duvet(hx0, hx1, 0.0, 1.20, .52, .24, 'duvet', [(7.05, .4, .3, .24, .09), (7.3, .85, .2, .2, .06)], seed=12, group='girlcover.out')
    box(6.24, 6.60, 1.52, 1.86, 0, .46, 'cream', .008); box(6.22, 6.62, 1.50, 1.87, .46, .48, 'cream', .006); block(6.2, 6.64, 1.48, 1.9); lathe([(.05, 0), (.052, .008), (.035, .02), (0, .02)], (6.42, 1.69, .48), 'cream', 18); mat('nightlight', .6, .1, col=(.8, .6, .4)); lathe([(0, .165), (.035, .155), (.056, .12), (.062, .085), (.052, .045), (.035, .018)][::-1], (6.42, 1.69, .48), 'nightlight', 22)
    box(4.74, 5.06, -1.44, -.35, 0, .03, 'cream', .004); [box(4.74, 5.06, -1.44, -.35, z, z + .022, 'cream', .003) for z in (.36, .70, 1.04)]; box(4.74, 5.06, -1.46, -1.44, 0, 1.06, 'cream', .004); box(4.74, 5.06, -.35, -.33, 0, 1.06, 'cream', .004); block(4.7, 5.08, -1.5, -.30)
    for i in range(26): z = (.03, .382, .722)[i % 3]; y = -1.40 + (i // 3) * .055 + (.45 if i % 3 == 1 else 0); h = .17 + .07 * R.random(); box(4.80, 4.98 + .03 * R.random(), y, y + .026 + .018 * R.random(), z, z + h, R.choice(['red', 'blue', 'green', 'cream', 'pink', 'darkwood']), .002)
    def bear(x, y, z, s, yaw, m='fur'):
        c, q = math.cos(yaw), math.sin(yaw); P = lambda a, b, h: (x + (a * c - b * q) * s, y + (a * q + b * c) * s, z + h * s)
        def ball(p, r, m=m, sq=1): lathe([(r * s * math.sin(math.pi * i / 8), -r * s * sq * math.cos(math.pi * i / 8)) for i in range(9)], p, m, 12)
        ball(P(0, 0, .13), .12, sq=1.1); ball(P(0, -.01, .32), .095); ball(P(0, -.09, .30), .042, 'cream'); ball(P(0, -.132, .315), .012, 'black'); [ball(P(k * .075, .0, .40), .035) for k in (-1, 1)]; [ball(P(k * .12, -.05, .17), .045, sq=1.6) for k in (-1, 1)]; [ball(P(k * .075, -.13, .05), .052) for k in (-1, 1)]; [ball(P(k * .035, -.082, .345), .009, 'black') for k in (-1, 1)]
    bear(4.90, -.62, 1.062, .9, math.radians(90)); bear(5.55, 1.66, 0, 1.35, math.radians(20), 'fur'); bear(4.92, -1.1, .722, .55, math.radians(70), 'pink')
    box(5.02, 5.60, -1.3 + 2.55, 1.86, 0, .015, 'cream') if False else None
    def rug(u, v): a = u * 2 * math.pi; r = v * .72; return (6.0 + r * math.cos(a) * 1.15, .15 + r * math.sin(a), .006 + .004 * noise.noise(Vector((u * 20, v * 9, 0))))
    sheet(40, 8, rug, 'rug'); 
    for i, (x, y, r, m_) in enumerate(((5.75, -.45, .035, 'red'), (5.86, -.38, .032, 'blue'), (6.1, .55, .03, 'green'), (6.5, -.62, .034, 'red'))): box(x - r, x + r, y - r, y + r, .001, .001 + 2 * r, m_, .004)
    paper('y', gy1, -1, 5.45, 1.35, .30, .21, 'draw1', 3); paper('y', gy1, -1, 5.85, 1.48, .21, .30, 'draw2', -4); paper('y', gy1, -1, 5.50, 1.68, .30, .21, 'draw3', -2); paper('x', gx1, -1, .42, 1.32, .30, .21, 'draw4', 2, 'talldraw'); paper('x', gx1, -1, 1.15, 1.45, .21, .30, 'draw5', -3); paper('x', gx1, -1, -.6, 1.4, .30, .21, 'draw6', 5)
    paper('x', gx0, 1, -.12, 1.02, .10, 1.78, 'height'); G[0] = 'shell'; lathe([(.05, H), (.05, H - .02), (.012, H - .03), (.012, H - .14)], (6.2, .2, 0), 'cream', 12); lathe([(.02, H - .14), (.17, H - .24), (.175, H - .30), (.17, H - .295), (.02, H - .145)], (6.2, .2, 0), 'shade.girlLamp', 22)
    G[0] = 'shell'
    # ---- the bathroom: x -2.2..-.1, y 2.3..4.35
    tx0, tx1, ty0, ty1 = -2.2, -T, 2.3, 4.35; wall('x', tx1, ty0, ty1, -1, 'tiles', [bath], skirt=False); wall('x', tx0, ty0, ty1, 1, 'tiles', skirt=False); wall('y', ty0, tx0, tx1, 1, 'tiles', skirt=False); wall('y', ty1, tx0, tx1, -1, 'tiles', skirt=False); flat(tx0, tx1, ty0, ty1, 0, 1, 'lino'); flat(tx0, tx1, ty0, ty1, H, 0, 'ceiling')
    box(-2.18, -.55, 2.32, 2.36, 0, .56, 'white', .01); box(-2.18, -.55, 3.00, 3.04, 0, .56, 'white', .01); box(-.59, -.55, 2.32, 3.04, 0, .56, 'white', .01); box(-2.18, -2.14, 2.32, 3.04, 0, .56, 'white', .01); box(-2.16, -.57, 2.34, 3.02, .12, .16, 'white'); box(-2.19, -.53, 2.31, 3.06, .555, .585, 'white', .012).data.transform(Matrix.Identity(4)); block(-2.2, -.53, 2.3, 3.06)
    lathe([(.12, 0), (.09, .1), (.08, .3), (.12, .36), (.19, .40), (.20, .43)], (-1.75, 4.02, 0), 'white', 22); box(-1.96, -1.54, 4.18, 4.34, .38, .78, 'white', .02); block(-2.0, -1.5, 3.7, 4.35); lathe([(.09, 0), (.07, .1), (.06, .6), (.09, .7)], (-.75, 4.12, 0), 'white', 18); box(-1.02, -.48, 3.90, 4.34, .70, .84, 'white', .03); block(-1.04, -.46, 3.88, 4.35); box(-1.0, -.5, 4.325, 4.345, 1.15, 1.85, 'darkwood', .006); box(-.97, -.53, 4.318, 4.326, 1.18, 1.82, 'mirror')
    for i, (x, z, w_, h_, t_) in enumerate(((-.86, 1.68, .21, .30, 3), (-.64, 1.66, .21, .30, -5), (-.85, 1.35, .30, .21, -3), (-.62, 1.33, .21, .30, 6), (-.75, 1.52, .30, .21, 1))): paper('y', 4.318 - .003 * i, -1, x, z, w_, h_, 'back', t_, 'mirror')
    curtain('y', 3.08, -2.18, -.52, .28, 1.98, 'white', .04, group='bathcurtain'); tube([(-2.2, 3.08, 2.0), (-.12, 3.08, 2.0)], .012, 'white', 8)
    lathe([(.07, H), (.07, H - .03), (.03, H - .04), (.10, H - .09), (.115, H - .14), (.09, H - .20), (0, H - .225)], (-1.1, 3.4, 0), 'bulb.bathroom', 20)
    # ---- the airing cupboard
    cx0, cx1, cy0, cy1 = W + T, 1.95, 3.95, 4.85; wall('x', cx0, cy0, cy1, 1, 'ceiling', [cup], skirt=False); wall('x', cx1, cy0, cy1, -1, 'ceiling', skirt=False); wall('y', cy0, cx0, cx1, 1, 'ceiling', skirt=False); wall('y', cy1, cx0, cx1, -1, 'ceiling', skirt=False); flat(cx0, cx1, cy0, cy1, 0, 1, 'boards'); flat(cx0, cx1, cy0, cy1, H, 0, 'ceiling')
    lathe([(.2, .0), (.2, .85), (.14, 1.0), (.03, 1.04), (.03, H)], (1.7, 4.4, .02), 'red', 24); [box(1.2, 1.93, cy0 + .02, cy0 + .2, z, z + .02, 'slat', .002) for z in (1.3, 1.65)]; block(1.45, 1.95, 3.95, 4.85)
    mesh('sky', [(bx0 - .4, 5.6, 0), (bx0 - .4, 9.6, 0), (bx0 - .4, 9.6, 2.8), (bx0 - .4, 5.6, 2.8)], [[0, 1, 2, 3]], 'night', uv=[(0, 0), (1, 0), (1, 1), (0, 1)], group='sky'); mesh('sky', [(4.2, gy0 - .4, 0), (8.2, gy0 - .4, 0), (8.2, gy0 - .4, 2.8), (4.2, gy0 - .4, 2.8)], [[0, 1, 2, 3]], 'night', uv=[(1, 0), (0, 0), (0, 1), (1, 1)], group='sky'); mesh('sky', [(.4, -3.8, 0), (4.1, -3.8, 0), (4.1, -3.8, 2.8), (.4, -3.8, 2.8)], [[0, 1, 2, 3]], 'night', uv=[(0, 0), (1, 0), (1, 1), (0, 1)], group='sky')
    box(-1.2, -.72, 7.0, 7.42, 0, .36, 'card', .004, 'bare'); box(-1.2, -.72, 7.19, 7.24, .361, .363, 'cream', 0, 'bare'); box(5.0, 5.42, 1.2, 1.62, 0, .32, 'card', .004, 'bare'); box(5.0, 5.42, 1.39, 1.44, .321, .323, 'cream', 0, 'bare'); box(1.10, 1.28, 9.20, 9.30, 0, .073, 'black', .008, 'bare'); SPOTS['clock.floor'] = [1.19, 9.195, .04, 0]; paper('x', gx1, -1, .42, 1.32, .30, .21, 'back', 2, 'last')
    ROOMS.update(bedroom=[bx0, by0, bx1, by1], hall=[0, W, W, 6], corner=[0, 0, 4.6, W], landing=[st0, -3.4, st1, 0], bathroom=[tx0, ty0, tx1, ty1], girl=[gx0, gy0, gx1, gy1], cupboard=[cx0, cy0, cx1, cy1])
    SPOTS.update({'wake': [1.37, 8.35, 0, 200], 'stairs': [2.25, .5, 0, 180], 'cam.girl': [7.5, -1.32, 2.02, 32], 'cam.hall': [.52, .40, 1.9, 0], 'cam.bathroom': [-.14, 2.50, 1.42, 80], 'cam.bedroom': [2.1, 6.25, 1.95, 32], 'cam.new': [7.5, -1.32, 2.02, 32], 'nightlight': [6.42, 1.69, .58, 0], 'monitor': [1.19, 9.5, .6, 0]})

LAMPS = {   # name -> [(kind, x, y, z, watts, colour, size)]
    'nightlight': [('POINT', 6.42, 1.69, .575, 1.5, (1, .50, .20), .045)], 'hall': [('POINT', W / 2, 3.7, H - .30, 11, (1, .66, .36), .035)], 'landing': [('POINT', 3.4, W / 2, H - .30, 9, (1, .66, .36), .035)], 'bathroom': [('POINT', -1.1, 3.4, H - .15, 9, (.85, .95, 1), .08)],
    'bedside': [('POINT', 1.36, 9.50, .90, 4, (1, .62, .32), .04)], 'girlLamp': [('POINT', 6.2, .2, H - .28, 10, (1, .70, .45), .04)],
    'moon': [('SUNWIN', -3.2, 7.55, 3.2, 1.7, (.42, .58, 1), 0), ('SUNWIN2', 6.2, -3.2, 3.0, 1.5, (.42, .58, 1), 0), ('SUNWIN3', 2.25, -5.2, 2.9, 1.6, (.42, .58, 1), 0)] }

def lights(*names):
    for o in [o for o in bpy.data.objects if o.type == 'LIGHT']: bpy.data.objects.remove(o)
    for o in bpy.data.objects:                                                      # the lamp sits inside its bulb
        if o.type == 'MESH' and (o.get('m', '').startswith('bulb') or o.get('m') == 'nightlight'): o.visible_shadow = o.visible_diffuse = False
    for name, (kind, x, y, z, w, col, size) in [(n, l) for n in names for l in LAMPS[n]]:
        if kind == 'POINT': d = bpy.data.lights.new(name, 'POINT'); d.energy = w; d.shadow_soft_size = size; o = bpy.data.objects.new(name, d); o.location = (x, y, z)
        else:
            tgt = {'SUNWIN': (.6, 7.7, .3), 'SUNWIN2': (6.1, .4, .2), 'SUNWIN3': (2.2, -.6, -.4)}[kind]; d = bpy.data.lights.new(name, 'SPOT'); d.energy = w * 90; d.spot_size = math.radians(42); d.spot_blend = .3; d.shadow_soft_size = .03; o = bpy.data.objects.new(name, d); o.location = (x, y, z); o.rotation_euler = (Vector(tgt) - Vector((x, y, z))).to_track_quat('-Z', 'Y').to_euler()
        d.color = col; bpy.context.collection.objects.link(o)
        if kind != 'POINT':   # a little sky through the glass
            wx = {'SUNWIN': (-1.85, 7.55, 1.4, (0, math.radians(-90), 0), 1.2, 1.0), 'SUNWIN2': (6.2, -1.62, 1.4, (math.radians(90), 0, 0), .9, .95), 'SUNWIN3': (2.25, -3.52, 1.25, (math.radians(90), 0, 0), .55, .95)}[kind]
            d = bpy.data.lights.new(name + 'sky', 'AREA'); d.shape = 'RECTANGLE'; d.size = wx[4]; d.size_y = wx[5]; d.energy = 1.6; d.color = (.32, .45, .9); o = bpy.data.objects.new(name + 'sky', d); o.location = wx[:3]; o.rotation_euler = wx[3]; bpy.context.collection.objects.link(o)
