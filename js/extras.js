/* Things the house does once it stops pretending. SPOILERS. */
(root => {
const TAU = Math.PI * 2, solid = (name, scene, P, N, U, I, mask = 3) => { const m = new BABYLON.Mesh(name, scene), d = new BABYLON.VertexData(); d.positions = P; d.normals = N; d.uvs = U; d.uvs2 = new Float32Array(U.length); d.indices = I; d.applyToMesh(m, true); m.isPickable = false; m.layerMask = mask; m.alwaysSelectAsActiveMesh = true; m.doNotSyncBoundingInfo = true; return m };
/* a flat piece: corners in order, facing n. uv: metres to one repeat of the picture */
const quads = list => { const P = [], N = [], U = [], I = []; for (const [c, n, per = 1] of list) { const o = P.length / 3; for (const p of c) { P.push(...p); N.push(...n); U.push((Math.abs(n[0]) > .5 ? p[2] : p[0]) / per, (Math.abs(n[1]) > .5 ? p[2] : p[1]) / per) } I.push(o, o + 1, o + 2, o, o + 2, o + 3) } return [P, N, U, I] };

/* Clocks all down the hall. Every one starts at seven minutes past three. */
const T0 = 3 * 3600 + 7 * 60, WALLS = [[0, 4.08, 1, 0, 60, .5], [0, 2.03, 1, 0, -900, .31], [0, 1.26, 1, 0, 1, 1], [1.05, 5.02, -1, 0, 3600, .23], [1.05, 3.78, -1, 0, 0, 1.45], [1.05, 1.46, -1, 0, -60, .74], [1.56, 1.05, 0, -1, 240, .41], [2.76, 1.05, 0, -1, -7200, .19]];
class Clocks extends Array {
  static get [Symbol.species]() { return Array }
  build(world) {
    const sc = world.scene, R = .108, Y = 1.55, t = world.tex.face = new BABYLON.DynamicTexture('face', { width: 256, height: 256 }, sc, true), g = t.getContext(); g.fillStyle = '#1c120b'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#3a2516'; g.beginPath(); g.arc(128, 128, 122, 0, 7); g.fill(); g.fillStyle = '#cfc3a4'; g.beginPath(); g.arc(128, 128, 106, 0, 7); g.fill(); g.fillStyle = '#17120c'; g.font = '600 31px Infant, Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; for (let i = 1; i < 13; i++) g.fillText(i, 128 + Math.sin(i * TAU / 12) * 82, 130 - Math.cos(i * TAU / 12) * 82); for (let i = 0; i < 60; i++) { const a = i * TAU / 60, l = i % 5 ? 3 : 7; g.lineWidth = i % 5 ? 1 : 2.5; g.strokeStyle = '#17120c'; g.beginPath(); g.moveTo(128 + Math.sin(a) * 102, 128 - Math.cos(a) * 102); g.lineTo(128 + Math.sin(a) * (102 - l), 128 - Math.cos(a) * (102 - l)); g.stroke() } t.update();
    for (const [x, z, dx, dz, speed, beat] of WALLS) this.push({ x, y: Y, z, dx, dz, speed, beat, t: T0, wait: Math.random() * beat, on: false, hands: true }); this.sets = [];
    for (const [who, room, at] of [[c => c.dx, 'hall', [.52, 3.2]], [c => c.dz, 'corner', [2.2, .52]]]) {
      const mine = this.filter(who), P = [], N = [], U = [], I = [], n = 28; for (const c of mine) { const rx = -c.dz, rz = c.dx, o = P.length / 3, put = (a, r, d, nr, nd, u) => { const s = Math.sin(a), k = Math.cos(a); P.push(c.x + c.dx * d + rx * s * r, c.y + k * r, c.z + c.dz * d + rz * s * r); N.push(c.dx * nd + rx * s * nr, k * nr, c.dz * nd + rz * s * nr); U.push(.5 + s * u, .5 + k * u) }; put(0, 0, .030, 0, 1, 0); for (let i = 0; i <= n; i++) { const a = i / n * TAU; put(a, R * .90, .030, 0, 1, .44); put(a, R * .92, .037, .5, .8, .45); put(a, R, .030, 1, .4, .46); put(a, R, .001, 1, 0, .47) } for (let i = 0; i < n; i++) { const a = o + 1 + i * 4, b = a + 4; I.push(o, a, b); for (let k = 0; k < 3; k++) I.push(a + k, a + k + 1, b + k + 1, a + k, b + k + 1, b + k) } }
      const face = solid('clocks', sc, P, N, U, I), H = mine.length * 12, hp = new Float32Array(H * 3), hn = new Float32Array(H * 3), hi = []; mine.forEach((c, j) => { for (let k = 0; k < 12; k++) hn.set([c.dx, 0, c.dz], (j * 12 + k) * 3); for (let q = 0; q < 3; q++) { const o = j * 12 + q * 4; hi.push(o, o + 1, o + 2, o, o + 2, o + 3) } }); const hands = solid('clock.hands', sc, hp, hn, new Float32Array(H * 2), hi), where = () => [...at, room];
      face.material = world.prop(world.material('clocks', ['face', .35], ['PROP']), where); hands.material = world.prop(world.material('clock.hands', [[.012, .010, .009], .3], ['PROP']), where); this.sets.push({ mine, face, hands, hp });
    } this.show(false); return this;
  }
  show(on, hands = true) { for (const c of this) { c.on = on; c.hands = hands; if (!on) { c.t = T0 } } for (const s of this.sets) { s.face.setEnabled(on); s.hands.setEnabled(on && hands) } if (on) this.step(0); return this }
  /* tick(clock): called on every beat */
  step(dt, tick) {
    if (!this[0].on || !this[0].hands) return; for (const c of this) { c.t += dt * c.speed; if (dt && (c.wait -= dt) <= 0) { c.wait += c.beat; c.jerk = (c.jerk || 0) + 1; tick && tick(c) } }
    for (const { mine, hands, hp } of this.sets) { mine.forEach((c, j) => { const rx = -c.dz, rz = c.dx, sec = c.speed === 0 ? c.jerk % 2 * .35 : c.speed === 1 ? Math.floor(c.t) : c.t; [[c.t / 43200, .052, .0042, .0325], [c.t / 3600, .080, .0030, .034], [sec / 60, .086, .0010, .0355]].forEach(([turn, long, wide, d], q) => { const a = turn % 1 * TAU, s = Math.sin(a), k = Math.cos(a); [[-wide, -.018], [wide, -.018], [wide * .5, long], [-wide * .5, long]].forEach(([u, v], i) => { const e = u * k + v * s, y = v * k - u * s; hp.set([c.x + c.dx * d + rx * e, c.y + y, c.z + c.dz * d + rz * e], (j * 12 + q * 4 + i) * 3) }) }) }); hands.updateVerticesData('position', hp) }
  }
}

/* The airing cupboard, with weather in it. What's inside is drawn from where you're looking, so it goes back a long way. */
class Snow {
  constructor(world) {
    const X0 = 1.152, X1 = 1.948, Z0 = 3.952, Z1 = 4.848, Y0 = .004, Y1 = 2.376, m = this.mesh = solid('snow', world.scene, ...quads([[[[X1, Y0, Z0], [X1, Y0, Z1], [X1, Y1, Z1], [X1, Y1, Z0]], [-1, 0, 0]], [[[X0, Y0, Z0], [X1, Y0, Z0], [X1, Y1, Z0], [X0, Y1, Z0]], [0, 0, 1]], [[[X0, Y0, Z1], [X1, Y0, Z1], [X1, Y1, Z1], [X0, Y1, Z1]], [0, 0, -1]], [[[X0, Y0, Z0], [X1, Y0, Z0], [X1, Y0, Z1], [X0, Y0, Z1]], [0, 1, 0]], [[[X0, Y1, Z0], [X1, Y1, Z0], [X1, Y1, Z1], [X0, Y1, Z1]], [0, -1, 0]]]), 1);
    const mat = m.material = new BABYLON.ShaderMaterial('snow', world.scene, { vertexSource: 'precision highp float; attribute vec3 position; uniform mat4 viewProjection; varying vec3 vP; void main() { vP = position; gl_Position = viewProjection * vec4(position, 1.); }', fragmentSource: `precision highp float; varying vec3 vP; uniform vec3 eye; uniform float t;
      float h(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); } float s(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1., 0.)), f.x), mix(h(i + vec2(0., 1.)), h(i + vec2(1., 1.)), f.x), f.y); }
      void main() {
        vec3 o = eye, d = normalize(vP - eye); float far = 1e3; vec3 fog = vec3(.0105, .0135, .020), c = mix(fog * 1.25, vec3(.003, .0045, .009), smoothstep(-.02, .45, d.y));
        if (d.x > .02) for (int i = 4; i >= 0; i--) { float X = 5.2 + float(i) * 2.6, k = (X - o.x) / d.x; vec3 p = o + d * k; float w = 1.5, id = floor(p.z / w + float(i) * .37), tall = 2.2 + 3.4 * h(vec2(id, float(i))), mid = (id + .5 - float(i) * .37 + .5 * (h(vec2(id, float(i) + 7.)) - .5)) * w, y = p.y + .1, saw = fract(y * 2.4 + h(vec2(id, 3.))), r = (tall - y) * .20 * (.55 + .55 * (1. - saw)); float in_ = smoothstep(.03, -.03, abs(p.z - mid) - r) * step(0., y); c = mix(c, mix(vec3(.0012, .0016, .0024), fog, 1. - exp(-(X - 1.) * .085)), in_); }
        if (d.y < 0.) { float k = -(o.y - .02) / d.y; vec3 p = o + d * k; float n = s(p.xz * 1.3) * .6 + s(p.xz * 4.) * .3 + s(p.xz * 60.) * .1, near = exp(-max(p.x - 1.1, 0.) * .9); vec3 g = vec3(.030, .037, .052) * (.62 + .75 * n) + vec3(.030, .020, .011) * near; if (p.x > 1.0) { c = mix(g, fog, 1. - exp(-length(p - o) * .10)); far = k; } }
        if (d.x > .02) for (int i = 0; i < 13; i++) { float f = float(i), X = 1.17 + .16 * (pow(1.36, f) - 1.), k = (X - o.x) / d.x; if (k < .05 || k > far) continue; vec3 p = o + d * k; float cell = .13 + .035 * f; vec2 q = vec2(p.z + .10 * sin(t * .55 + f * 2. + p.y) + f * 3.1 + t * .07, p.y + t * (.34 + .035 * f)) / cell, id = floor(q); float r1 = h(id + f * 17.), r2 = h(id + f * 31. + 5.); vec2 at = .25 + .5 * vec2(r1, r2); float size = (.0042 + .003 * r2) / cell + k * .0011 / cell, a = smoothstep(size, size * .35, length(fract(q) - at)) * step(.36, h(id + 91. + f)); c = mix(c, mix(vec3(.060, .070, .092), vec3(.12, .092, .062), exp(-(X - 1.1) * 3.)), a * exp(-k * .10)); }
        gl_FragColor = vec4(c * .66, 1.); }` }, { attributes: ['position'], uniforms: ['viewProjection', 'eye', 't'] }); mat.backFaceCulling = false; mat.onBindObservable.add(() => { const e = mat.getEffect(); e.setVector3('eye', world.eyeAt); e.setFloat('t', world.time) });
    this.drift = new Layer(world, 'snow.drift', [.50, 4.0, .66, .70], { tint: [.80, .86, .95], y: .013, px: 200 }); const g = this.drift.g, W = this.drift.W, H = this.drift.H, q = g.createRadialGradient(W, H / 2, 8, W, H / 2, W * .92); q.addColorStop(0, '#fff'); q.addColorStop(.55, '#b0b0b0'); q.addColorStop(1, '#000'); g.fillStyle = q; g.fillRect(0, 0, W, H); this.drift.tex.update(); this.show(false);
  }
  show(on) { this.on = on; this.mesh.setEnabled(on); this.drift.show(on); return this }
}

/* The window across the way. It's the same as yours. */
class Across {
  constructor(world) {
    const X = -4.7, Z0 = 6.9, Z1 = 8.2, Y0 = .85, Y1 = 1.95, sc = world.scene, LAMP = [X - 1.25, 1.72, 8.62], t = world.tex.bricks = new BABYLON.DynamicTexture('bricks', { width: 512, height: 512 }, sc, true), g = t.getContext(); g.fillStyle = '#54504a'; g.fillRect(0, 0, 512, 512); for (let j = 0; j < 12; j++) for (let i = -1; i < 5; i++) { const v = 62 + Math.random() * 36; g.fillStyle = `rgb(${v * 1.25},${v * .80},${v * .66})`; g.fillRect((i + (j % 2) / 2) * 102.4 + 3, j * 42.67 + 3, 96, 36.5) } for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(0,0,0,${Math.random() * .16})`; g.fillRect(Math.random() * 512, Math.random() * 512, 3, 2) } t.wrapU = t.wrapV = 1; t.update();
    const warm = { at: new Float32Array([...LAMP, 0, -50, 0, 0, -50, 0, 0, -50, 0]), col: new Float32Array(12) }; warm.col.set([.34, .205, .10]); this.light = { amb: [.020, .0125, .0065], ...warm }; const lit = (amb, l = warm) => ({ each: e => { e.setFloat3('amb', ...amb); e.setArray3('plAt', l.at); e.setArray3('pl', l.col) } }), none = { at: warm.at, col: new Float32Array(12) }, here = () => [X, 7.5, 'bedroom'], put = (mesh, name, m, o) => { mesh.material = world.prop(world.material(name, m, ['PROP']), here, o); this.all.push(mesh); return mesh }; this.all = [];
    const wall = (z0, z1, y0, y1) => [[[X, y0, z0], [X, y0, z1], [X, y1, z1], [X, y1, z0]], [1, 0, 0], 1.15]; put(solid('across.wall', sc, ...quads([wall(-14, Z0, -8, 12), wall(Z1, 28, -8, 12), wall(Z0 - .03, Z1 + .03, -8, Y0), wall(Z0 - .03, Z1 + .03, Y1, 12)])), 'across.wall', ['bricks', .1], lit([.0052, .0070, .0115], none));
    const B = X - 2.3, a = 5.6, b = 9.7, H = 2.38, E = X - .12; put(solid('across.room', sc, ...quads([[[[B, 0, a], [B, 0, b], [B, H, b], [B, H, a]], [1, 0, 0], 1.2], [[[B, 0, a], [E, 0, a], [E, H, a], [B, H, a]], [0, 0, 1], 1.2], [[[B, 0, b], [E, 0, b], [E, H, b], [B, H, b]], [0, 0, -1], 1.2], [[[B, H, a], [E, H, a], [E, H, b], [B, H, b]], [0, -1, 0], 1.2]])), 'across.room', 'roompaper', lit(this.light.amb));
    const bar = (y0, y1, z0, z1) => { const f = X + .05; return [[[f, y0, z0], [f, y0, z1], [f, y1, z1], [f, y1, z0]], [1, 0, 0]] }; put(solid('across.bars', sc, ...quads([bar(Y0 - .05, Y0 + .04, Z0 - .05, Z1 + .05), bar(Y1 - .04, Y1 + .05, Z0 - .05, Z1 + .05), bar(1.38, 1.41, Z0, Z1), bar(Y0, Y1, Z0 - .05, Z0 + .04), bar(Y0, Y1, Z1 - .04, Z1 + .05), bar(Y0, Y1, 7.535, 7.565)])), 'across.bars', [[.34, .33, .31], .2], lit([.0045, .0058, .0095], none));
    const c = this.curtain = new Curtain(world, 0, 1.26, Y0, Y1, 0, 120, 7, ['across.curtain', [[.42, .13, .07], .1]], { ...lit([.030, .0155, .008]) }); c.mesh.rotation.y = -Math.PI / 2; c.mesh.position.set(X - .12, 0, 6.93); this.all.push(c.mesh); this.halo = world.halo(LAMP, .55, () => [.19, .115, .058]); this.all.push(this.halo); this.spot = [X - .34, 7.88]; this.at = [X, 1.4, 7.55]; this.show(false);
  }
  /* k: 0 open, 1 drawn */
  draw(k, t) { this.curtain.set(1 - k, t) }
  show(on) { this.on = on; for (const m of this.all) m.setEnabled(on); return this }
}

/* Her bed, made. Nobody's in it. */
class Made {
  constructor(world) { const put = (name, mat, w, h, d, r, x, y, z) => { const m = pebble(name, w, h, d, r, world.scene, 9); m.position.set(x, y, z); m.layerMask = 3; m.isPickable = false; m.material = world.prop(world.material(name, mat, ['PROP']), () => [7.18, .8, 'girl']); return m }; this.all = [put('made', 'duvet', 1.0, .16, 1.28, .05, 7.18, .60, .66), put('made.fold', 'linen', 1.01, .165, .24, .05, 7.18, .605, 1.20)]; this.show(false) }
  show(on) { for (const m of this.all) m.setEnabled(on); return this }
}

const lazy = (name, make) => Object.defineProperty(Props.prototype, name, { get() { return this['_' + name] || (this['_' + name] = make(this.world)) } }); lazy('clocks', w => new Clocks().build(w)); lazy('snow', w => new Snow(w)); lazy('across', w => new Across(w)); lazy('made', w => new Made(w));
const hide = Props.prototype.hide; Props.prototype.hide = function () { hide.call(this); for (const n of ['clocks', 'snow', 'across', 'made']) this['_' + n] && this['_' + n].show(false) };
})(globalThis);
