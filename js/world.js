/* Loads the house and dresses it in light. The light was worked out in advance, one layer per lamp (tools/bake.py). Here the layers are only added up, by how bright each lamp is and how far each door is open. */
(root => {
const VS = `precision highp float;
attribute vec3 position, normal; attribute vec2 uv, uv2; uniform mat4 viewProjection, world; uniform vec4 hinge, turn, extra; varying vec3 vP, vN; varying vec2 vU, vL; varying vec4 vC;
#ifdef FIG
attribute vec3 pA, nA, pB, nB, col; uniform float blend;
#endif
#ifdef STRETCH
attribute vec4 anchor; uniform vec4 sx, sz;
float reach(float a, vec4 s) { return (s.z - 1.) * clamp(a - s.x, 0., s.y - s.x); }
float deep(float a, vec4 s) { return 1. - (1. - 1. / s.z) * .94 * pow(sin(3.14159 * clamp((a - s.x) / (s.y - s.x), 0., 1.)), .7); }
#endif
void main() {
  vec3 p = position, n = normal; vC = vec4(1.); vec2 st = uv;
#ifdef FIG
  p = mix(pA, pB, blend); n = normalize(mix(nA, nB, blend) + 1e-5); vC.rgb = col * col;
#endif
#ifdef PROP
  p = (world * vec4(p, 1.)).xyz; n = mat3(world) * n;
#else
  vec2 q = p.xz - hinge.xy; p.xz = hinge.xy + vec2(q.x * turn.x - q.y * turn.y, q.x * turn.y + q.y * turn.x); n.xz = vec2(n.x * turn.x - n.z * turn.y, n.x * turn.y + n.z * turn.x);
  p.y += extra.x * smoothstep(.56, .82, p.y);
#endif
#ifdef STRETCH
  float ax = reach(anchor.x, sx), az = reach(anchor.y, sz); p.x += ax; p.z += az; st += anchor.zw * (ax + az); vC.a = deep(anchor.x, sx) * deep(anchor.y, sz);
#endif
  vP = p; vN = n; vU = st; vL = vec2(uv2.x, 1. - uv2.y); gl_Position = viewProjection * vec4(p, 1.); if (turn.z < .5) gl_Position = vec4(2., 2., 2., 1.);
}`;
const FS = `precision highp float;
varying vec3 vP, vN; varying vec2 vU, vL; varying vec4 vC; uniform sampler2D albedo, l0, l1, l2, l3; uniform vec4 clip; uniform vec3 tint, eye, torchAt, torch, glow; uniform mat4 m0, m1, m2, m3; uniform vec4 extra, ir; uniform vec3 lampAt[16]; uniform float gloss;
#ifdef PROP
uniform vec3 amb, plAt[4], pl[4];
#endif
#ifdef POWDER
uniform sampler2D prints; uniform vec4 area; float gr(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float soft(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(gr(i), gr(i + vec2(1., 0.)), f.x), mix(gr(i + vec2(0., 1.)), gr(i + vec2(1., 1.)), f.x), f.y); }
#endif
vec4 un(sampler2D s) { vec4 v = texture2D(s, vL); return v * v * sqrt(v); }
void main() {
  if (dot(clip.xyz, vP) + clip.w < 0.) discard; vec3 base = tint * vC.rgb;
#ifdef POWDER
  { vec2 q = (vP.xz - area.xy) / area.zw; float edge = min(min(q.x, 1. - q.x) * area.z, min(q.y, 1. - q.y) * area.w) * 9., thick = texture2D(prints, q).r * smoothstep(0., 1., edge + soft(vP.xz * 9.) * .9 - .45) * (.72 + .5 * soft(vP.xz * 5.) ); if (thick < .10 + .62 * gr(floor(vP.xz * 620.))) discard; base *= .86 + .2 * soft(vP.xz * 160.); }
#endif
#ifdef CRAYON
  if (texture2D(albedo, vU).a < .45) discard;
#endif
#ifdef TEX
  vec3 t = texture2D(albedo, vU).rgb; base *= t * t * (t * .305 + .682) + t * .0125;
#endif
#ifdef UNLIT
  gl_FragColor = vec4(base * glow, 1.); return;
#endif
  vec3 n = normalize(vN), v = eye - vP; float vd = length(v); v /= vd; if (dot(n, v) < 0.) n = -n;
  vec3 e, sp = vec3(0.); float pw = mix(6., 90., gloss * gloss), sk = gloss * gloss * (.25 + .9 * pow(1. - max(dot(n, v), 0.), 4.));
#ifdef PROP
  e = amb * (.75 + .25 * n.y); for (int i = 0; i < 4; i++) { vec3 l = plAt[i] - vP; float d2 = dot(l, l); l *= inversesqrt(d2); float k = max(dot(n, l) * .85 + .15, 0.) / (d2 + .02); e += pl[i] * k; sp += pl[i] * k * pow(max(dot(n, normalize(l + v)), 0.), pw); }
#else
  vec4 a = un(l0), b = un(l1), c = un(l2), d = un(l3); e = (m0 * a + m1 * b + m2 * c + m3 * d).rgb * vC.a;
#ifdef SHINE
  mat4 m; vec4 w; for (int j = 0; j < 4; j++) { if (j == 0) { m = m0; w = a; } else if (j == 1) { m = m1; w = b; } else if (j == 2) { m = m2; w = c; } else { m = m3; w = d; }
    for (int i = 0; i < 4; i++) { vec3 li = m[i].rgb * w[i]; if (li.r + li.b > .0004) sp += li * pow(max(dot(n, normalize(normalize(lampAt[j * 4 + i] - vP) + v)), 0.), pw); } }
#endif
#endif
  vec3 l = torchAt - vP; float d2 = dot(l, l); l *= inversesqrt(d2); float k = max(dot(n, l), 0.) / (d2 + .03); e += torch * k; sp += torch * k * pow(max(dot(n, normalize(l + v)), 0.), pw);
  if (ir.w > 0.) { l = ir.xyz - vP; d2 = dot(l, l); l *= inversesqrt(d2); e += ir.w * (abs(dot(n, l)) * .8 + .2) / (d2 * .55 + .9); }
  gl_FragColor = vec4(max(base * e + max(sp, 0.) * sk * 2.2 + glow, 0.), 1.);
}`;
const UN = ['world', 'viewProjection', 'hinge', 'turn', 'extra', 'tint', 'eye', 'torchAt', 'torch', 'glow', 'm0', 'm1', 'm2', 'm3', 'ir', 'lampAt', 'gloss', 'amb', 'plAt', 'pl', 'sx', 'sz', 'blend', 'clip', 'area'], SM = ['albedo', 'l0', 'l1', 'l2', 'l3', 'prints'];
const GLOW = { 'bulb.hall': ['hall', 3.2], 'bulb.landing': ['landing', 3.2], 'bulb.bathroom': ['bathroom', 1.6], nightlight: ['nightlight', .62], 'shade.hall': ['hall', .10], 'shade.landing': ['landing', .10], 'shade.bedside': ['bedside', .16], 'shade.girlLamp': ['girlLamp', .12] };
/* [what it becomes, which pieces, which part of them] */
const CUT = [['gate', p => p.g === 'shell' && (p.m === 'paint' || p.m === 'cream'), (x, y, z) => x > 1.74 && x < 2.76 && z > -.058 && z < .002 && y > .045 && y < .84], ['airing', p => p.m === 'red' || p.m === 'slat', (x, y, z) => x > 1.16 && x < 1.96 && z > 3.94 && z < 4.86], ['sky.bed', p => p.g === 'sky', x => x < -2.1], ['boxes', p => p.g === 'bare', x => x > 4.9 && x < 5.5], ['hall.pics', p => p.g === 'stuff', (x, y, z) => y > 1.22 && y < 1.8 && z > -.02 && z < 6.02 && (x > -.02 && x < 1.07 || z < 1.07 && x < 4.62)]];
const ease = t => t * t * (3 - 2 * t);

/* What one pair of eyes sees: yours, or the camera's. A tape is just another one of these. */
const view = o => ({ doors: {}, lamps: {}, hide: new Set(), breath: 0, ir: 0, empty: false, stretch: { x: 1, z: 1 }, ...o });

class World {
  static async load(scene, { small = false, progress = () => {} } = {}) {
    const get = GET, house = await get('assets/house.json', 'json'), w = new World(); let done = 0; const all = house.maps.length + 3, tick = x => { progress(++done / all); return x };
    w.scene = scene; w.house = house; w.space = new Space(house); w.time = 0; w.you = view(); w.cam = view({ ir: 1 }); w.torchAt = new BABYLON.Vector3(); w.torch = new BABYLON.Color3(0, 0, 0); w.moving = {}; w.flick = {};
    const bin = tick(await get('assets/house.bin', 'arrayBuffer')), size = small ? 1024 : 2048, data = [0, 1, 2, 3].map(() => new Uint8Array(size * size * 4)), cv = document.createElement('canvas'); cv.width = cv.height = size; const cx = cv.getContext('2d', { willReadFrequently: true });
    const images = house.maps.map(m => get(`assets/light/${m.n}.webp`, 'blob').then(createImageBitmap));
    for (let i = 0; i < images.length; i++) { const im = await images[i]; cx.drawImage(im, 0, 0, size, size); im.close(); const px = cx.getImageData(0, 0, size, size).data, d = data[i >> 2], c = i & 3; for (let k = 0, n = px.length; k < n; k += 4) d[k + c] = px[k]; tick(); await new Promise(r => setTimeout(r)) }
    w.light = data.map(d => { const t = BABYLON.RawTexture.CreateRGBATexture(d, size, size, scene, false, false, BABYLON.Texture.BILINEAR_SAMPLINGMODE); t.wrapU = t.wrapV = 0; return t });
    w.tex = {}; w.build(bin); tick(); await Promise.all(Object.values(w.tex).map(GET.ready)); tick(); return w;
  }
  texture(n) { if (!this.tex[n]) { const t = this.tex[n] = GET.texture(`assets/tex/${n}.webp`, this.scene, BABYLON.Texture.TRILINEAR_SAMPLINGMODE); t.anisotropicFilteringLevel = 8 } return this.tex[n] }
  material(name, m, defines = []) {
    const [col, gloss] = this.house.mats[m] || m, tex = typeof col === 'string', shine = gloss > .32 && !defines.includes('PROP'), mat = new BABYLON.ShaderMaterial(name, this.scene, { vertexSource: VS, fragmentSource: FS }, { attributes: defines.includes('FIG') ? ['pA', 'nA', 'pB', 'nB', 'col'] : ['position', 'normal', 'uv', 'uv2', ...defines.includes('STRETCH') ? ['anchor'] : []], uniforms: UN, samplers: SM, defines: [...defines, tex && 'TEX', shine && 'SHINE'].filter(Boolean).map(d => '#define ' + d) });
    mat.backFaceCulling = false; if (tex) mat.setTexture('albedo', this.texture(col)); if (!defines.includes('PROP')) this.light.forEach((t, i) => mat.setTexture('l' + i, t));
    mat.setColor3('tint', tex ? BABYLON.Color3.White() : new BABYLON.Color3(...col)); mat.setFloat('gloss', gloss); mat.setVector4('hinge', new BABYLON.Vector4(0, 0, 0, 0)); mat.setVector4('turn', new BABYLON.Vector4(1, 0, 1, 0)); mat.setVector4('extra', new BABYLON.Vector4(0, 0, 0, 0)); mat.setVector4('clip', new BABYLON.Vector4(0, 0, 0, 1)); mat.setFloat('blend', 0); if (defines.includes('PROP')) { mat.setArray3('plAt', Array(12).fill(0)); mat.setArray3('pl', Array(12).fill(0)); mat.setVector3('amb', BABYLON.Vector3.Zero()) } mat.setVector3('glow', BABYLON.Vector3.Zero()); mat.setVector4('ir', new BABYLON.Vector4(0, 0, 0, 0)); for (const m of ['m0', 'm1', 'm2', 'm3']) mat.setMatrix(m, BABYLON.Matrix.Zero()); mat.setArray3('lampAt', Array(48).fill(0)); mat.setVector3('eye', BABYLON.Vector3.Zero()); mat.setVector3('torchAt', this.torchAt); mat.setVector3('torch', BABYLON.Vector3.Zero());
    return mat;
  }
  build(bin) {
    const h = this.house, lo = h.size.slice(0, 3), hi = h.size.slice(3), a = h.at, V = h.verts, P = new Uint16Array(bin, a[0][0], V * 3), N = new Int8Array(bin, a[1][0], V * 3), U = new Float32Array(bin, a[2][0], V * 2), L = new Uint16Array(bin, a[3][0], V * 2), I = new Uint32Array(bin, a[4][0], h.indices), A = a[5] ? new Float32Array(bin, a[5][0]) : null;
    this.lampAt = []; for (let i = 0; i < 16; i++) this.lampAt.push(...(h.maps[i] ? h.lamps[h.maps[i].lamp].at : [0, 0, 0])); this.parts = [];
    const more = h.parts.slice(); for (let j = 0; j < more.length; j++) { const p = more[j]; if (p.m === 'quilt') p.g = 'quilt';
      const [v, n] = p.v, d = new BABYLON.VertexData(), pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), lm = new Float32Array(n * 2); for (let i = 0; i < n * 3; i++) { const k = i % 3; pos[i] = lo[k] + P[v * 3 + i] / 65535 * (hi[k] - lo[k]); nor[i] = N[v * 3 + i] / 127 } for (let i = 0; i < n * 2; i++) lm[i] = L[v * 2 + i] / 65535;
      d.positions = pos; d.normals = nor; d.uvs = U.slice(v * 2, (v + n) * 2); d.uvs2 = lm; d.indices = I.slice(p.i[0], p.i[0] + p.i[1]); this.cut(p, pos, d, more);
      const m = new BABYLON.Mesh(p.g + ':' + p.m, this.scene); d.applyToMesh(m); const far = p.w !== undefined; if (far) m.setVerticesBuffer(new BABYLON.VertexBuffer(this.scene.getEngine(), A.slice(p.w * 4, (p.w + n) * 4), 'anchor', false, false, 4)); m.isPickable = false; m.doNotSyncBoundingInfo = true; m.freezeWorldMatrix(); const door = p.g.startsWith('door.') && p.g.slice(5); if (door) m.alwaysSelectAsActiveMesh = true;
      const mat = m.material = this.material(m.name, p.m, [p.g.startsWith('sky') && 'UNLIT', p.g === 'powder' && 'POWDER', far && 'STRETCH'].filter(Boolean)), part = { ...p, mesh: m, door, far, glow: GLOW[p.m] }; this.parts.push(part); mat.onBindObservable.add(() => this.bind(mat.getEffect(), part));
    }
    this.lampsAt = { you: new Float32Array(this.lampAt), cam: new Float32Array(this.lampAt) }; this.loose = []; this.virtual = null; this.matrices = { you: null, cam: null };
  }
  /* a few things are cut out of the piece they were built with, so they can come and go on their own */
  cut(p, pos, d, more) {
    if (p.keep) { d.indices = p.keep; return } for (const [g, from, inside] of CUT) { if (!from(p)) continue; const keep = [], gone = []; for (let i = 0; i < d.indices.length; i += 3) { const t = [d.indices[i], d.indices[i + 1], d.indices[i + 2]]; (t.every(k => inside(pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2])) ? gone : keep).push(...t) } if (gone.length) { d.indices = new Uint32Array(keep); more.push({ ...p, g, keep: new Uint32Array(gone) }) } }
  }
  /* where your eyes are, or where they'd be on the far side of a doorway or a mirror */
  get eyeAt() { return this.virtual ? this.virtual.eye : this.scene.activeCamera.globalPosition }
  get camLooks() { return this.scene.activeCamera === this.monitorCamera }
  /* the house can grow: a point past the stretch moves along with it */
  reach(s, axis, a) { const k = s.stretch[axis], [lo, hi] = this.house.stretch[axis]; return a + (k - 1) * Math.max(0, Math.min(hi - lo, a - lo)) }
  stretch(axis, k) { const s = this.you.stretch; if (s[axis] === k) return; s[axis] = k; this.space.stretch[axis] = k; for (const p of this.parts) if (p.far) p.mesh.alwaysSelectAsActiveMesh = p.door || s.x !== 1 || s.z !== 1 }
  long(e, s) { for (const k of ['x', 'z']) { const r = this.house.stretch[k]; e.setFloat4('s' + k, r[0], r[1], s.stretch[k], 0) } }
  /* beyond: a plane past which nothing's drawn, for a room that a doorway has replaced */
  clip(e, door) { const v = this.virtual; v ? e.setFloat4('clip', ...v.clip) : this.beyond && !door && !this.camLooks ? e.setFloat4('clip', ...this.beyond) : e.setFloat4('clip', 0, 0, 0, 1) }
  bind(e, p) {
    const cam = this.camLooks, s = cam ? this.cam : this.you, M = cam ? this.matrices.cam : this.matrices.you, at = this.eyeAt; if (!M) return;
    e.setVector3('eye', at); e.setArray3('lampAt', cam ? this.lampsAt.cam : this.lampsAt.you); this.clip(e, p.door); if (p.far) this.long(e, s); if (p.g === 'powder') { e.setFloat4('area', .02, .95, 1.01, 5.02); this.prints && e.setTexture('prints', this.prints) } for (let i = 0; i < 4; i++) e.setMatrix('m' + i, M[i]);
    if (p.door) { const d = this.space.doors[p.door], a = d.swing * ((this.virtual && this.virtual.doors && this.virtual.doors[p.door]) ?? s.doors[p.door] ?? 0) * Math.PI / 180; e.setFloat4('hinge', d.hinge[0], d.hinge[1], 0, 0); e.setFloat4('turn', Math.cos(a), Math.sin(a), this.shows(s, p.g) ? 1 : 0, 0) } else if (p.g === 'bathcurtain' && s.pull) { e.setFloat4('hinge', -2.18, 3.08, 0, 0); e.setFloat4('turn', 1 - .84 * s.pull, 0, this.shows(s, p.g) ? 1 : 0, 0) } else { e.setFloat4('hinge', 0, 0, 0, 0); e.setFloat4('turn', 1, 0, this.shows(s, p.g) ? 1 : 0, 0) }
    e.setFloat4('extra', p.g === 'girlcover.in' || p.g === 'girl.head' ? s.breath * (p.g === 'girl.head' ? .15 : 1) : 0, 0, 0, 0); e.setFloat4('ir', at.x, at.y, at.z, s.ir); this.lit(e, cam);
    if (p.m === 'wallpaper') e.setFloat3('tint', ...(s.paper || [1, 1, 1])); if (p.g.startsWith('sky')) { const k = s.sky || [.5, .5, .5]; e.setFloat3('glow', k[0], k[1], k[2]) } else if (p.glow && s.day) e.setFloat3('glow', ...(p.m === 'nightlight' ? [0, 0, 0] : s.day.shade)); else if (p.glow) { const k = this.level(s, p.glow[0]) * p.glow[1], l = this.house.lamps[p.glow[0]].col; e.setFloat3('glow', l[0] * k, l[1] * k, l[2] * k) } else e.setFloat3('glow', 0, 0, 0);
  }
  lit(e, cam) { const t = this.torch; e.setVector3('torchAt', this.torchAt); cam ? e.setFloat3('torch', 0, 0, 0) : e.setFloat3('torch', t.r, t.g, t.b) }
  shows(s, g) { return s.empty ? g === 'shell' || g === 'bare' || g === 'boxes' || g.startsWith('sky') || g === 'gate' || g.startsWith('door.') : (g !== 'bare' && g !== 'boxes' && g !== 'pic.last' || !!s.show && s.show.has(g)) && !s.hide.has(g) }
  level(s, id) { return (s.lamps[id] ?? 0) * (s === this.you && this.flick[id] !== undefined ? this.flick[id] : 1) }
  colour(s, lamp) { return s.day && s.day[lamp] || this.house.lamps[lamp].col }
  /* how much of each layer to add */
  weights(s) {
    return this.house.maps.map(m => {
      const L = this.level(s, m.lamp), empty = m.n.startsWith('empty.'); if (empty !== s.empty || !L) return 0; if (empty) return L;
      return m.door.length ? L * (s.doors[m.door[0]] ?? 0) : L * (1 - this.house.maps.reduce((a, o) => a + (o.lamp === m.lamp && o.door.length === 1 && !o.n.startsWith('empty.') ? s.doors[o.door[0]] ?? 0 : 0), 0));
    });
  }
  mix(s) { const w = this.weights(s), out = []; for (let j = 0; j < 4; j++) { const f = new Float32Array(16); for (let i = 0; i < 4; i++) { const m = this.house.maps[j * 4 + i]; if (!m) continue; const c = this.colour(s, m.lamp), k = w[j * 4 + i] * m.k; f[i * 4] = c[0] * k; f[i * 4 + 1] = c[1] * k; f[i * 4 + 2] = c[2] * k } out.push(BABYLON.Matrix.FromArray(f)) } return out }
  /* the general glow of a room, for things that move and so have no baked light */
  ambient(s, room) { const w = this.weights(s), o = [0, 0, 0]; this.house.maps.forEach((m, i) => { const c = this.colour(s, m.lamp), k = w[i] * (m.probe[room] || 0); for (let j = 0; j < 3; j++) o[j] += c[j] * k }); return o }
  /* the light on something that moves: the room's glow, and the four nearest lamps it can see */
  lightOn(s, x, z, room = this.space.room(x, z) || 'hall') {
    const o = { amb: this.ambient(s, room), at: new Float32Array(12), col: new Float32Array(12) }, W = { hall: 11, landing: 9, nightlight: 1.5, bathroom: 9, bedside: 4, girlLamp: 10 };
    Object.entries(this.house.lamps).filter(([id]) => id !== 'moon' && this.level(s, id) > .01).map(([id, l]) => ({ id, l, d: Math.hypot(l.at[0] - x, l.at[2] - z) })).filter(q => this.space.sees(x, z, q.l.at[0], q.l.at[2])).sort((a, b) => a.d - b.d).slice(0, 4).forEach((q, i) => { const k = W[q.id] / 39.5 * this.level(s, q.id), c = this.colour(s, q.id); o.at.set([this.reach(s, 'x', q.l.at[0]), q.l.at[1], this.reach(s, 'z', q.l.at[2])], i * 3); o.col.set(c.map(v => v * k), i * 3) }); return o;
  }
  /* light a prop from where it stands. at(): its place on the plan */
  prop(mat, at, { glow = null, each = null } = {}) {
    const kept = {}; mat.onBindObservable.add(() => { const e = mat.getEffect(), cam = this.camLooks, s = cam ? this.cam : this.you, k = cam ? 'cam' : 'you', now = this.time, eye = this.eyeAt; let l = kept[k]; if (!l || now > l.t) { const [x, z, room] = at(s); l = kept[k] = this.lightOn(s, x, z, room); l.t = now + .15 } e.setFloat3('amb', ...l.amb); e.setArray3('plAt', l.at); e.setArray3('pl', l.col); e.setVector3('eye', eye); e.setFloat4('ir', eye.x, eye.y, eye.z, s.ir); this.clip(e); this.lit(e, cam); if (glow) { const g = glow(s); e.setFloat3('glow', g[0], g[1], g[2]) } each && each(e, s) }); return mat;
  }
  /* a picture off the sheet, on both sides of a bit of paper */
  paper(name, front, back, w = .30, h = .21) {
    const side = (cell, flip) => { const m = BABYLON.MeshBuilder.CreatePlane(name, { width: w, height: h }, this.scene), a = this.house.atlas[cell], U = m.getVerticesData('position'), uv = []; for (let i = 0; i < 4; i++) { const u = U[i * 3] / w + .5, v = U[i * 3 + 1] / h + .5; uv.push(a[0] + (a[2] - a[0]) * u, a[1] + (a[3] - a[1]) * v) } m.setVerticesData('uv', uv); m.isPickable = false; m.layerMask = 3; return m }, root_ = new BABYLON.TransformNode(name, this.scene), A = side(front), B = side(back); A.parent = B.parent = root_; B.rotation.y = Math.PI; A.position.z = -.0004; B.position.z = .0004;
    for (const m of [A, B]) m.material = this.prop(this.material(name, 'pictures', ['PROP']), () => [root_.position.x, root_.position.z]); root_.setEnabled(false); return root_;
  }
  halo(at, size, colour) { const p = BABYLON.MeshBuilder.CreatePlane('halo', { size }, this.scene), m = new BABYLON.ShaderMaterial('halo', this.scene, { vertexSource: 'precision highp float; attribute vec3 position; attribute vec2 uv; uniform mat4 worldViewProjection; varying vec2 q; void main() { q = uv * 2. - 1.; gl_Position = worldViewProjection * vec4(position, 1.); }', fragmentSource: 'precision highp float; varying vec2 q; uniform vec3 c; void main() { float r = length(q), k = max(0., 1. - r); gl_FragColor = vec4(c * (k * k * k * .9 + .5 * exp(-r * r * 60.)), 1.); }' }, { attributes: ['position', 'uv'], uniforms: ['worldViewProjection', 'c'], needAlphaBlending: true }); m.alphaMode = BABYLON.Constants.ALPHA_ADD; m.disableDepthWrite = true; m.backFaceCulling = false; p.position.set(...at); p.billboardMode = 7; p.material = m; p.layerMask = 1; p.isPickable = false; m.onBindObservable.add(() => m.getEffect().setFloat3('c', ...colour())); return p }
  setLamp(id, level) { this.you.lamps[id] = level } 
  /* open a door to k over some seconds */
  swing(id, k, seconds = 1.1, done) { this.moving[id] = { from: this.you.doors[id] ?? 0, to: k, t: 0, seconds, done } }
  step(dt) {
    this.time = (this.time || 0) + dt; for (const [k, s] of [['you', this.you], ['cam', this.cam]]) { const a = this.lampsAt[k]; for (let i = 0; i < 16; i++) { a[i * 3] = this.reach(s, 'x', this.lampAt[i * 3]); a[i * 3 + 2] = this.reach(s, 'z', this.lampAt[i * 3 + 2]) } } for (const l of this.loose) l.mesh.position.set(this.reach(this.you, 'x', l.at[0]), l.at[1], this.reach(this.you, 'z', l.at[2]));
    for (const [id, m] of Object.entries(this.moving)) { m.t = Math.min(1, m.t + dt / m.seconds); this.you.doors[id] = m.from + (m.to - m.from) * ease(m.t); if (m.t >= 1) { delete this.moving[id]; m.done && m.done() } }
    for (const id in this.space.doors) this.space.doors[id].k = this.you.doors[id] ?? 0; this.matrices.you = this.mix(this.you); this.matrices.cam = this.mix(this.cam);
  }
}
World.view = view; root.World = World;
})(globalThis);
