"""usage: bake.py TEX_DIR WORK_DIR look VIEW,... LAMP,...   quick renders, to judge the house by eye
          bake.py TEX_DIR WORK_DIR mesh                    unwrap everything onto one sheet, save it, write assets/house.bin and house.json
          bake.py TEX_DIR WORK_DIR light NAME ...          one lightmap each, from that saved sheet (names: see MAPS)
          bake.py TEX_DIR WORK_DIR pack                    encode the lightmaps and textures for the game"""
import sys, os, json, time, math, struct, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); ASSETS = os.path.join(HERE, '../assets'); SIZE = 2048
TEX, WORK, CMD = sys.argv[1:4]; ARG = sys.argv[4:]; os.makedirs(WORK, exist_ok=True); os.makedirs(f'{ASSETS}/light', exist_ok=True); os.makedirs(f'{ASSETS}/tex', exist_ok=True)
# light through an open door is its own map, and the game mixes the two by how far the door is open
MAPS = {'nightlight': ('nightlight', ()), 'nightlight.girl': ('nightlight', ('girl',)), 'hall': ('hall', ()), 'hall.bedroom': ('hall', ('bedroom',)), 'hall.bathroom': ('hall', ('bathroom',)), 'landing': ('landing', ()), 'landing.girl': ('landing', ('girl',)), 'bathroom': ('bathroom', ()), 'bathroom.bathroom': ('bathroom', ('bathroom',)), 'bedside': ('bedside', ()), 'bedside.bedroom': ('bedside', ('bedroom',)), 'girlLamp': ('girlLamp', ()), 'girlLamp.girl': ('girlLamp', ('girl',)), 'moon': ('moon', ()), 'empty.moon': ('moon', ('bedroom', 'girl', 'bathroom')), 'empty.landing': ('landing', ('bedroom', 'girl', 'bathroom'))}
CUTS = {'z': (4.9, 5.95), 'x': (3.7, 4.45)}; STRETCH = {'z': (4.94, 5.12), 'x': (3.95, 4.30)}       # the strips the game pulls longer: bare wall, clear of pictures and their shadows. CUTS only decides what counts as long, and changing it changes the light sheet
if CMD != 'pack':
    import bpy, bmesh, house as H
    from mathutils import Vector, Matrix
def setup(samples):
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; c = sc.cycles; c.device = 'CPU'; c.samples = samples; c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'; c.max_bounces = 7; c.diffuse_bounces = 5; c.glossy_bounces = 2; c.caustics_reflective = c.caustics_refractive = False; c.sample_clamp_indirect = 3
    w = bpy.data.worlds.new('w'); sc.world = w; w.node_tree.nodes['Background'].inputs[1].default_value = 0; return sc
def swing(id, k):
    d = H.DOORS[id]; hx, hy = d['hinge']; return Matrix.Translation((hx, hy, 0)) @ Matrix.Rotation(math.radians(d['swing'] * k), 4, 'Z') @ Matrix.Translation((-hx, -hy, 0))

def islands(me):
    """which piece of the sheet each pixel belongs to (-1: none), and five sets of pieces such that neighbours don't share a set"""
    from scipy.ndimage import distance_transform_edt, find_objects
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import connected_components
    me.calc_loop_triangles(); L = len(me.loops); uv = np.empty(L * 2, np.float32); me.uv_layers['lm'].data.foreach_get('uv', uv); uv = uv.reshape(-1, 2); vi = np.empty(L, np.int32); me.loops.foreach_get('vertex_index', vi); T = np.empty(len(me.loop_triangles) * 3, np.int32); me.loop_triangles.foreach_get('loops', T); T = T.reshape(-1, 3)
    # the front of a plank and its lit edge touch on the sheet, but they're different surfaces
    co = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', co); q = co.reshape(-1, 3)[vi[T]]; N = np.cross(q[:, 1] - q[:, 0], q[:, 2] - q[:, 0]); N /= np.maximum(np.linalg.norm(N, axis=1), 1e-12)[:, None]; ax = np.abs(N).argmax(1); side = np.where(np.abs(N).max(1) > .985, 1 + ax * 2 + (N[np.arange(len(N)), ax] > 0), 0)
    key = np.unique(np.concatenate([vi[T].reshape(-1, 1), np.round(uv[T].reshape(-1, 2) * 16384).astype(np.int64), np.repeat(side, 3)[:, None]], 1), axis=0, return_inverse=True)[1].reshape(-1); K = key.reshape(-1, 3); n = key.max() + 1; lab = connected_components(coo_matrix((np.ones(len(K) * 2), (np.r_[K[:, 0], K[:, 1]], np.r_[K[:, 1], K[:, 2]])), (n, n)), directed=False)[1][K[:, 0]]; M = np.full((SIZE, SIZE), -1, np.int32); P = uv[T] * SIZE - .5
    for q, k in zip(P, lab):
        x0, y0 = np.maximum(np.ceil(q.min(0) - .01), 0).astype(int); x1, y1 = np.minimum(np.floor(q.max(0) + .01), SIZE - 1).astype(int)
        if x1 < x0 or y1 < y0: continue
        gx, gy = np.meshgrid(np.arange(x0, x1 + 1), np.arange(y0, y1 + 1)); (ax, ay), (bx, by), (cx, cy) = q; d = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay)
        if abs(d) < 1e-9: continue
        u = ((gx - ax) * (cy - ay) - (cx - ax) * (gy - ay)) / d; v = ((bx - ax) * (gy - ay) - (gx - ax) * (by - ay)) / d; ok = (u > -.02) & (v > -.02) & (u + v < 1.02); M[gy[ok], gx[ok]] = k
    near = set(); F = M[tuple(distance_transform_edt(M < 0, return_distances=False, return_indices=True))]
    for dx, dy in ((1, 0), (0, 1), (6, 0), (0, 6), (6, 6), (6, -6), (12, 0), (0, 12)):
        a, b = F, np.roll(F, (dy, dx), (0, 1)); m = a != b; near |= {(min(p), max(p)) for p in zip(a[m].tolist(), b[m].tolist())}
    link = {}; [(link.setdefault(p, []).append(q), link.setdefault(q, []).append(p)) for p, q in near]; size = np.bincount(M[M >= 0], minlength=lab.max() + 1); col = np.full(lab.max() + 1, -1)
    for k in np.argsort(-size):
        w = np.zeros(5)
        for q in link.get(k, ()):
            if col[q] >= 0: w[col[q]] += 1 + min(size[k], size[q]) ** .5
        col[k] = int(w.argmin())
    sets = [(M >= 0) & (col[M] == c) for c in range(5)]; print(len(set(lab)), 'pieces', [int(s.sum()) for s in sets]); wide = np.zeros(lab.max() + 1); [wide.__setitem__(k, size[k] / max(q[0].stop - q[0].start, q[1].stop - q[1].start)) for k, q in enumerate(find_objects(M + 1)) if q]; return np.where(M >= 0, wide[M], 0).astype(np.float32), [(s, distance_transform_edt(~s, return_distances=False, return_indices=True).astype(np.int16)) for s in sets], distance_transform_edt(M < 0, return_distances=False, return_indices=True).astype(np.int16)

def clean_apart(a, path, I):
    """clean each set of pieces by itself, with its own light spread into the gaps, so a dark hidden face never smears onto the lit one beside it"""
    from scipy.ndimage import gaussian_filter
    wide, sets, fill = I; out = np.zeros_like(a); narrow = np.clip((56 - wide) / 32, 0, 1)[..., None]
    for s, i in sets:
        s3 = s[..., None]; soft = lambda x, r: gaussian_filter(x * s3, (r, r, 0)) / np.maximum(gaussian_filter(s.astype(np.float32), r), 1e-5)[..., None]
        x = np.minimum(np.nan_to_num(a.astype(np.float32)), soft(a.astype(np.float32), 4) * 3 + .002); g = soft(x, 3); b = clean(np.where(s3, x, g[tuple(i)]), path)
        out = np.where(s3, b * (1 - narrow) + soft(b, 3.5) * narrow, out)          # strips a few pixels wide have too little in them for the denoiser, so those are simply averaged along
    return out[tuple(fill)]
def clean(a, path):
    """take the grain out of a lightmap by photographing it flat, one pixel to one pixel, with Cycles' own denoiser"""
    from scipy.ndimage import median_filter
    a = np.nan_to_num(a.astype(np.float32)); med = np.stack([median_filter(a[..., k], 5) for k in range(3)], 2); a = np.minimum(a, med * 3 + .002); n = a.shape[0]; old = bpy.context.window.scene; sc = bpy.data.scenes.new('flat'); bpy.context.window.scene = sc; sc.render.engine = 'CYCLES'; c = sc.cycles; c.samples = 1; c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'; c.denoising_input_passes = 'RGB'; c.denoising_prefilter = 'NONE'; c.pixel_filter_type = 'BOX'; c.filter_width = .01; c.use_adaptive_sampling = False
    img = bpy.data.images.new('flat', n, n, float_buffer=True, alpha=False); img.colorspace_settings.name = 'Non-Color'; img.pixels.foreach_set(np.concatenate([a, np.ones((n, n, 1), np.float32)], 2).ravel()); me = bpy.data.meshes.new('flat'); me.from_pydata([(-.5, -.5, 0), (.5, -.5, 0), (.5, .5, 0), (-.5, .5, 0)], [], [[0, 1, 2, 3]]); u = me.uv_layers.new(name='u'); [setattr(u.data[i], 'uv', q) for i, q in enumerate(((0, 0), (1, 0), (1, 1), (0, 1)))]
    m = bpy.data.materials.new('flat'); t = m.node_tree; t.nodes.clear(); e = t.nodes.new('ShaderNodeEmission'); x = t.nodes.new('ShaderNodeTexImage'); x.image = img; x.interpolation = 'Closest'; o_ = t.nodes.new('ShaderNodeOutputMaterial'); t.links.new(x.outputs[0], e.inputs[0]); t.links.new(e.outputs[0], o_.inputs[0]); me.materials.append(m); sc.collection.objects.link(bpy.data.objects.new('flat', me))
    cam = bpy.data.cameras.new('flat'); cam.type = 'ORTHO'; cam.ortho_scale = 1; k = bpy.data.objects.new('flatcam', cam); k.location = (0, 0, 1); sc.collection.objects.link(k); sc.camera = k; sc.render.resolution_x = sc.render.resolution_y = n; sc.view_settings.view_transform = 'Raw'; sc.render.image_settings.file_format = 'OPEN_EXR'; sc.render.image_settings.color_depth = '32'; sc.render.filepath = path; bpy.ops.render.render(write_still=True, scene='flat')
    r = bpy.data.images.load(path, check_existing=False); r.colorspace_settings.name = 'Non-Color'; b = np.empty(n * n * 4, np.float32); r.pixels.foreach_get(b); os.remove(path); bpy.context.window.scene = old; [bpy.data.objects.remove(o) for o in list(sc.collection.objects)]; bpy.data.scenes.remove(sc); [bpy.data.images.remove(i) for i in (img, r)]; return b.reshape(n, n, 4)[..., :3]

if CMD == 'look':
    H.build(TEX, json.load(open(f'{TEX}/atlas.json'))); sc = setup(32); sc.render.resolution_x, sc.render.resolution_y = 512, 320; sc.view_settings.view_transform = 'AgX'; sc.view_settings.exposure = 2.2; ms = [o for o in bpy.data.objects if o.type == 'MESH']
    V = {'hall': ((.52, 5.85, 1.72), (.52, 0, 1.05)), 'corner': ((.5, .75, 1.72), (4.6, .5, 1.0)), 'back': ((.7, .5, 1.72), (.45, 6, 1.1)), 'bedroom': ((1.9, 6.6, 1.75), (-.3, 9.2, .5)), 'bedroom2': ((-1.0, 8.4, 1.7), (1.4, 6.3, .9)), 'girl': ((4.95, .5, 1.72), (7.5, .6, .6)), 'girl2': ((7.3, .1, 1.5), (4.8, .2, .9)), 'bathroom': ((-.35, 3.9, 1.7), (-2.1, 2.7, .6)), 'under': ((.3, 8.7, .16), (.9, 8.2, .3)), 'stairs': ((2.25, .7, 1.7), (2.25, -3.2, .3)), 'camgirl': ((7.45, -1.3, 1.5), (5.4, 1.3, .7)), 'phone': ((.6, 1.3, 1.6), (.5, .1, .8)), 'head': ((6.35, 1.15, 1.45), (7.2, 1.4, .65)), 'mirror': ((-.9, 3.2, 1.7), (-.75, 4.3, 1.4))}
    for o in ms:
        if o['g'].startswith('door.') and o['g'] != 'door.cupboard': o.matrix_world = swing(o['g'][5:], 1)
        o.hide_render = o['g'] in ('girlcover.out', 'bare', 'pic.last')
        if o['m'] == 'night': e = o.data.materials[0].node_tree.nodes['Principled BSDF']; e.inputs['Emission Strength'].default_value = 0
    H.lights(*(ARG[1] if len(ARG) > 1 else 'nightlight,moon').split(','))
    for o in ms:
        if o['g'] == 'sky': o.visible_shadow = False
    for v in ARG[0].split(','):
        p, t = map(Vector, V[v]); cam = bpy.data.cameras.new('c'); cam.lens = 19; cam.clip_start = .02; o = bpy.data.objects.new('c', cam); o.location = p; o.rotation_euler = (t - p).to_track_quat('-Z', 'Y').to_euler(); bpy.context.collection.objects.link(o); sc.camera = o; sc.render.filepath = f'{WORK}/look_{v}.png'; bpy.ops.render.render(write_still=True)

if CMD == 'mesh':
    H.build(TEX, json.load(open(f'{TEX}/atlas.json'))); ms = [o for o in bpy.data.objects if o.type == 'MESH']; groups = sorted({o['g'] for o in ms}); mats = sorted(H.MATS); print(len(ms), 'objects', groups)
    for o in ms:
        me = o.data
        # two stretches of wall can be pulled longer by the game: the end of the hall and the end of the corridor. Long things stretch, small things ride along whole
        X = np.array([v.co[:] for v in me.vertices]); lo_, hi_ = X.min(0), X.max(0); mid_ = (lo_ + hi_) / 2; long = [False, False]
        for ax, (s0, s1) in ((1, CUTS['z']), (0, CUTS['x'])):
            if lo_[ax] <= s0 + .02 and hi_[ax] >= s1 - .02 and (ax == 1 or hi_[1] < 1.2):
                long[ax] = True; bm = bmesh.new(); bm.from_mesh(me)
                for at_ in (s0, s1): bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=[at_ if i == ax else 0 for i in range(3)], plane_no=[1 if i == ax else 0 for i in range(3)])
                bm.to_mesh(me); bm.free()
        n = len(me.vertices); X = np.empty(n * 3, np.float32); me.vertices.foreach_get('co', X); X = X.reshape(-1, 3); a = o.get('a'); long = [a is None and hi_[k] - lo_[k] > .6 and lo_[k] <= STRETCH[q][0] and hi_[k] >= STRETCH[q][1] and (k == 1 or hi_[1] < 1.2) for k, q in ((0, 'x'), (1, 'z'))]; an = np.stack([X[:, k] if long[k] else np.full(n, a if a is not None and k == o['along'] else mid_[k], np.float32) for k in (0, 1)], 1)
        for k, nm in ((0, 'ax'), (1, 'ay')): q = me.attributes.new(nm, 'FLOAT', 'POINT'); q.data.foreach_set('value', an[:, k].astype(np.float32))
        n = len(me.polygons)
        for nm, val in (('grp', groups.index(o['g'])), ('mt', mats.index(o['m']))): (me.attributes[nm] if nm in me.attributes else me.attributes.new(nm, 'INT', 'FACE')).data.foreach_set('value', [val] * n)
        sk = me.attributes.new('sharp_face', 'BOOLEAN', 'FACE') if 'sharp_face' not in me.attributes else None
    bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in ms]; bpy.context.view_layer.objects.active = ms[0]; bpy.ops.object.join(); o = bpy.context.object; me = o.data; o.name = 'house'
    me.uv_layers.new(name='lm'); me.uv_layers.active = me.uv_layers['lm']; t = time.time(); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(62), margin_method='FRACTION', island_margin=.0011, area_weight=0, correct_aspect=False, scale_to_bounds=False); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(rotate=True, rotate_method='CARDINAL', scale=True, margin_method='FRACTION', margin=.0011, shape_method='CONCAVE'); bpy.ops.object.mode_set(mode='OBJECT'); print('unwrapped', round(time.time() - t), 's')
    bm = bmesh.new(); bm.from_mesh(me)                      # cut at the strips now, so the light sheet stays as it was
    for ax, q in ((1, STRETCH['z']), (0, STRETCH['x'])):
        for at_ in q: bmesh.ops.bisect_plane(bm, geom=[x for x in bm.verts[:] + bm.edges[:] + bm.faces[:]], plane_co=[at_ if i == ax else 0 for i in range(3)], plane_no=[1 if i == ax else 0 for i in range(3)], dist=1e-5)
    bm.to_mesh(me); bm.free()
    md = o.modifiers.new('flat', 'WEIGHTED_NORMAL'); md.mode = 'FACE_AREA'; md.weight = 100; md.thresh = .01; md.keep_sharp = True; bpy.ops.object.modifier_apply(modifier='flat'); me = o.data          # big faces stay flat, and only the bevels bend the light
    me.calc_loop_triangles(); L = len(me.loops); T = len(me.loop_triangles); co = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3); vi = np.empty(L, np.int32); me.loops.foreach_get('vertex_index', vi); nr = np.empty(L * 3, np.float32); me.corner_normals.foreach_get('vector', nr); nr = nr.reshape(-1, 3)
    g = lambda n: (lambda a: (me.uv_layers[n].data.foreach_get('uv', a), a.reshape(-1, 2))[1])(np.empty(L * 2, np.float32)); uv, lm = g('uv'), g('lm'); tri = np.empty(T * 3, np.int32); me.loop_triangles.foreach_get('loops', tri); tri = tri.reshape(-1, 3); tp = np.empty(T, np.int32); me.loop_triangles.foreach_get('polygon_index', tp)
    ga = np.empty(len(me.polygons), np.int32); me.attributes['grp'].data.foreach_get('value', ga); ma = np.empty(len(me.polygons), np.int32); me.attributes['mt'].data.foreach_get('value', ma)
    e = lm[tri]; p, q = e[:, 1] - e[:, 0], e[:, 2] - e[:, 0]; area = np.abs(p[:, 0] * q[:, 1] - p[:, 1] * q[:, 0]).sum() / 2; w = co[vi[tri]]; m2 = np.linalg.norm(np.cross(w[:, 1] - w[:, 0], w[:, 2] - w[:, 0]), axis=1).sum() / 2; print('sheet used', round(float(area), 3), 'surface', round(float(m2)), 'm2', 'texels per metre', round(math.sqrt(area * SIZE * SIZE / m2)))
    lo, hi = co.min(0) - .01, co.max(0) + .01; blobs = [[], [], [], [], [], []]; table = []; A = np.stack([(lambda q: (me.attributes[n].data.foreach_get('value', q), q)[1])(np.empty(len(me.vertices), np.float32)) for n in ('ax', 'ay')], 1); vs = ix = 0
    for gi, gn in enumerate(groups):
        for mi, mn in enumerate(mats):
            t = tri[(ga[tp] == gi) & (ma[tp] == mi)]
            if not len(t): continue
            l = t.ravel(); key = np.concatenate([np.round((co[vi[l]] - lo) / (hi - lo) * 65535), np.round(nr[l] * 127), np.round(uv[l] * 4096), np.round(lm[l] * 65535)], 1).astype(np.int64); u, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); q = u
            blobs[0].append(q[:, [0, 2, 1]].astype(np.uint16)); blobs[1].append(q[:, [3, 5, 4]].astype(np.int8)); blobs[2].append(uv[l][first].astype(np.float32)); blobs[3].append(np.clip(q[:, 8:10], 0, 65535).astype(np.uint16)); blobs[4].append(inv.reshape(-1).astype(np.uint32))
            p = co[vi[l]]; far = (A[vi[l]][:, 0] > STRETCH['x'][0]).any() or (A[vi[l]][:, 1] > STRETCH['z'][0]).any(); w_ = -1
            if far:                                          # where each corner is tied, and how its texture runs along the stretch
                w_ = sum(len(b) for b in blobs[5]); av = A[vi[l]][first]; tv = inv.reshape(-1, 3); P, Q = co[vi[l]][first], uv[l][first]; du = np.zeros((len(u), 2)); ax = 1 if (P[:, 1].max() > 1.95) and gn != 'x' else 0
                for ax in (0, 1):
                    e1, e2 = P[tv[:, 1]] - P[tv[:, 0]], P[tv[:, 2]] - P[tv[:, 0]]; f1, f2 = Q[tv[:, 1]] - Q[tv[:, 0]], Q[tv[:, 2]] - Q[tv[:, 0]]; N_ = np.cross(e1, e2); nn = (N_ ** 2).sum(1) + 1e-12; d = np.zeros((len(tv), 3)); d[:, ax] = 1
                    d -= N_ * ((d * N_).sum(1) / nn)[:, None]; b1 = (np.cross(d, e2) * N_).sum(1) / nn; b2 = (np.cross(e1, d) * N_).sum(1) / nn; g_ = f1 * b1[:, None] + f2 * b2[:, None]; ok = av[:, 1] > STRETCH['z'][0] - .001 if ax == 1 else (av[:, 1] <= STRETCH['z'][0] - .001) & (av[:, 0] > STRETCH['x'][0] - .001)
                    for k in range(3): i_ = tv[:, k]; m_ = ok[i_]; du[i_[m_]] = g_[m_]
                blobs[5].append(np.concatenate([av, du], 1).astype(np.float32))
            table.append(dict(**({'w': w_} if far else {}), g=gn, m=mn, v=[vs, len(u)], i=[ix, len(l)], lo=[round(float(p[:, k].min()), 3) for k in (0, 2, 1)], hi=[round(float(p[:, k].max()), 3) for k in (0, 2, 1)])); vs += len(u); ix += len(l)
    b = b''; at = []
    for x in blobs: a = np.concatenate(x).tobytes(); a += b'\0' * (-len(a) % 4); at.append([len(b), len(a)]); b += a
    open(f'{ASSETS}/house.bin', 'wb').write(b); sl = [float(min(v.co.z for v in x.data.vertices)) for x in []]
    r = lambda v: round(float(v), 4); col = {n: [r(c) for c in H.MATS[n].node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value[:3]] if not any(x.type == 'TEX_IMAGE' for x in H.MATS[n].node_tree.nodes) else n for n in mats}; gloss = {n: r(1 - H.MATS[n].node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value) for n in mats}
    J = dict(size=[r(lo[0]), r(lo[2]), r(lo[1]), r(hi[0]), r(hi[2]), r(hi[1])], at=at, verts=vs, indices=ix, parts=table, mats={n: [col[n], gloss[n]] for n in mats}, rooms={k: [r(x) for x in v] for k, v in H.ROOMS.items()}, walls=[[r(x) for x in w] for w in H.WALLS], blocks=[[r(x) for x in w] for w in H.BLOCKS], doors={k: dict(hinge=[r(x) for x in d['hinge']], axis={'x': 'x', 'y': 'z'}[d['axis']], width=d['width'], swing=d['swing'], centre=[r(x) for x in d['centre']]) for k, d in H.DOORS.items()}, spots={k: [r(v[0]), r(v[2]), r(v[1]), v[3]] for k, v in H.SPOTS.items()}, stretch=STRETCH, lamps={k: dict(at=[r(v[0][1]), r(v[0][3]), r(v[0][2])], col=v[0][5]) for k, v in H.LAMPS.items()}, slats=[.322, .34], heights=dict(ceiling=H.H, door=H.DOOR_H), atlas=H.ATLAS)
    json.dump(J, open(f'{ASSETS}/house.json', 'w'), separators=(',', ':')); json.dump(groups, open(f'{WORK}/groups.json', 'w')); bpy.ops.wm.save_as_mainfile(filepath=f'{WORK}/house.blend'); print('verts', vs, 'tris', ix // 3, 'parts', len(table), 'bytes', len(b))

if CMD in ('light', 'clean'):          # clean: do only the cleaning again, from the raw light a bake leaves behind
    H.build(TEX, json.load(open(f'{TEX}/atlas.json'))); lampdefs = H.LAMPS; doors = dict(H.DOORS); bpy.ops.wm.open_mainfile(filepath=f'{WORK}/house.blend'); H.DOORS.update(doors); groups = json.load(open(f'{WORK}/groups.json')); sc = setup(int(os.environ.get('SAMPLES', 96))); src = bpy.data.objects['house']; parts = {}; I = islands(src.data)
    def finish(name, a): t = time.time(); a = clean_apart(a, f'{WORK}/{name}.exr', I); np.save(f'{WORK}/lm_{name}.npy', a.astype(np.float16)); print(name, 'cleaned in', round(time.time() - t), 's', 'mean', float(a.mean()), 'max', float(a.max()), flush=True)
    if CMD == 'clean': [finish(n, np.load(f'{WORK}/raw_{n}.npy').astype(np.float32)) for n in ARG]; ARG = []
    for gi, gn in enumerate(groups):
        me = src.data.copy(); bm = bmesh.new(); bm.from_mesh(me); a = bm.faces.layers.int['grp']; bmesh.ops.delete(bm, geom=[f for f in bm.faces if f[a] != gi], context='FACES'); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new(gn, me); bpy.context.collection.objects.link(o); parts[gn] = o; me.uv_layers.active = me.uv_layers['lm']; me.uv_layers['lm'].active_render = False; me.uv_layers['uv'].active_render = True
        o['m'] = 'x'; o['g'] = gn
    bpy.data.objects.remove(src); img = bpy.data.images.new('lm', SIZE, SIZE, float_buffer=True, alpha=False); img.colorspace_settings.name = 'Non-Color'
    for m in bpy.data.materials:
        if m.node_tree: t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = img; m.node_tree.nodes.active = t; t.select = True
    # the lamps sit inside their bulbs and shades' glass, so those parts throw no shadow
    glow = [m for m in bpy.data.materials if m.name.startswith('bulb') or m.name == 'nightlight']
    for m in glow:
        n = m.node_tree; b = n.nodes['Principled BSDF']; lp = n.nodes.new('ShaderNodeLightPath'); tr = n.nodes.new('ShaderNodeBsdfTransparent'); mx = n.nodes.new('ShaderNodeMixShader'); om = n.nodes['Material Output']; mth = n.nodes.new('ShaderNodeMath'); mth.operation = 'MAXIMUM'; n.links.new(lp.outputs['Is Shadow Ray'], mth.inputs[0]); n.links.new(lp.outputs['Is Diffuse Ray'], mth.inputs[1]); n.links.new(mth.outputs[0], mx.inputs[0]); n.links.new(b.outputs[0], mx.inputs[1]); n.links.new(tr.outputs[0], mx.inputs[2]); n.links.new(mx.outputs[0], om.inputs[0])
    for name in ARG:
        t0 = time.time(); lamp, opened = MAPS[name]
        for o in [o for o in bpy.data.objects if o.type == 'LIGHT']: bpy.data.objects.remove(o)
        H.LAMPS.update(lampdefs); H.lights(lamp)
        for gn, o in parts.items():
            if gn.startswith('door.'): o.matrix_world = swing(gn[5:], 1 if gn[5:] in opened else 0)
        gone = {'bare', 'pic.last', 'sky', 'powder'}; furnished = {g for g in groups if g not in ('shell', 'bare', 'pic.last') and not g.startswith('door.')}; asleep = {'girlcover.in', 'girl.head'}
        passes = [(set(groups) - gone - {'girlcover.out'}, gone | {'girlcover.out'}), ({'girlcover.out'}, gone | asleep), ({'powder'}, (gone - {'powder'}) | {'girlcover.out'})] if not name.startswith('empty') else [(set(groups) - furnished, furnished)]
        for i, (target, hidden) in enumerate(passes):
            bpy.ops.object.select_all(action='DESELECT')
            for gn, o in parts.items(): o.hide_render = gn in hidden; o.select_set(gn in target)
            bpy.context.view_layer.objects.active = next(o for g, o in parts.items() if o.select_get()); bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, margin=6, margin_type='EXTEND', use_clear=i == 0)
        a = np.empty(SIZE * SIZE * 4, np.float32); img.pixels.foreach_get(a); a = a.reshape(SIZE, SIZE, 4)[..., :3]; t1 = time.time(); np.save(f'{WORK}/raw_{name}.npy', a.astype(np.float16)); print(name, 'lit in', round(t1 - t0), 's', flush=True); finish(name, a)

if CMD == 'pack':
    from PIL import Image
    J = json.load(open(f'{ASSETS}/house.json')); B = open(f'{ASSETS}/house.bin', 'rb').read(); at = J['at']; view = lambda i, t, w: np.frombuffer(B, t, at[i][1] // np.dtype(t).itemsize, at[i][0])
    lo, hi = np.array(J['size'][:3]), np.array(J['size'][3:]); pos = view(0, np.uint16, 3)[:J['verts'] * 3].reshape(-1, 3) / 65535 * (hi - lo) + lo; nrm = view(1, np.int8, 3)[:J['verts'] * 3].reshape(-1, 3) / 127; luv = view(3, np.uint16, 2)[:J['verts'] * 2].reshape(-1, 2) / 65535; idx = view(4, np.uint32, 1)[:J['indices']]
    tri = np.concatenate([idx[p['i'][0]:p['i'][0] + p['i'][1]] + p['v'][0] for p in J['parts'] if p['g'] in ('shell', 'stuff')]).reshape(-1, 3); a, b, c = pos[tri[:, 0]], pos[tri[:, 1]], pos[tri[:, 2]]; area = np.linalg.norm(np.cross(b - a, c - a), axis=1) / 2; mid = (a + b + c) / 3 + nrm[tri].mean(1) * .05; uvm = luv[tri].mean(1); LUM = np.array([.2126, .7152, .0722]); J['maps'] = []
    for n, (lamp, opened) in MAPS.items():
        f = f'{WORK}/lm_{n}.npy'
        if not os.path.exists(f): print('no map yet:', n); continue
        x = (np.load(f).astype(np.float32) @ LUM) / float(np.dot(J['lamps'][lamp]['col'], LUM)); s = float(np.percentile(x[x > 0], 99.7)); v = np.clip(x / s, 0, 1) ** .4; im = Image.fromarray((v[::-1] * 255 + np.random.default_rng(1).random(v.shape)).clip(0, 255).astype(np.uint8), 'L'); im.save(f'{ASSETS}/light/{n}.webp', quality=86, method=5)
        val = x[(uvm[:, 1] * (SIZE - 1)).astype(int), (uvm[:, 0] * (SIZE - 1)).astype(int)]; probe = {}
        for r, q in J['rooms'].items(): m = (mid[:, 0] > q[0]) & (mid[:, 0] < q[2]) & (mid[:, 2] > q[1]) & (mid[:, 2] < q[3]) & (mid[:, 1] > 0); probe[r] = round(float((val[m] * area[m]).sum() / max(area[m].sum(), 1e-6)), 5)
        J['maps'].append(dict(n=n, lamp=lamp, door=list(opened), k=round(s, 5), probe=probe))
    json.dump(J, open(f'{ASSETS}/house.json', 'w'), separators=(',', ':'))
    for t in {v[0] for v in J['mats'].values() if isinstance(v[0], str)}: im = Image.open(f'{TEX}/{t}.png').convert('RGB'); im.save(f'{ASSETS}/tex/{t}.webp', quality=82 if t != 'pictures' else 88, method=5)
    print({d: round(sum(os.path.getsize(f'{ASSETS}/{d}/{f}') for f in os.listdir(f'{ASSETS}/{d}')) / 1e6, 2) for d in ('light', 'tex')}, 'MB')
