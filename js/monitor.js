/* The baby monitor: a handset with a live picture from one camera. Wherever you stand in the shot, the picture tears. */
(root => {
/* band: x, half width, strength, top */
const NV = `float hh(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
/* dark: 0 the band is a tear in the picture, 1 it's a smear with something in it */
vec3 night(sampler2D s, vec2 u, float t, vec4 band, float signal, float gain, float dark) {
  float row = floor(u.y * 144.), r = hh(vec2(row, floor(t * 18.))), d = abs(u.x - band.x), in_ = band.z * (1. - smoothstep(band.y * .55, band.y * 1.25, d + (hh(vec2(row * .37, floor(t * 11.))) - .5) * band.y * .8)) * smoothstep(band.w + .06, band.w - .04, u.y + (r - .5) * .05);
  float bad = 1. - signal, roll = fract(u.y + bad * t * 1.7), jump = (r - .5) * (.012 * step(.93, r) + bad * .30) + in_ * (hh(vec2(row, floor(t * 24.))) - .5) * mix(.34, .05, dark); vec2 q = vec2(u.x + jump, mix(u.y, roll, smoothstep(.35, .9, bad)));
  vec3 c = texture2D(s, q).rgb; float l = dot(c, vec3(.35, .5, .15)) * gain; l = 1. - exp(-l * 1.7); l = pow(l, .62);
  float n = hh(floor(u * vec2(288., 216.)) + fract(t) * 317.), sn = hh(floor(u * vec2(150., 144.)) + fract(t * 1.3) * 211.); float drag = 0.; if (dark > 0. && in_ > .01) { for (int i = 0; i < 5; i++) drag += dot(texture2D(s, q + vec2(0., (float(i) - 1.) * .035 + (r - .5) * .03)).rgb, vec3(.35, .5, .15)) * gain * .2; drag = pow(1. - exp(-drag * 1.7), .62); } l = mix(l, mix(.12 + sn * .62, min(l, drag) * .30 + (sn - .5) * .05, dark), in_ * mix(.74, .60, dark)); l = mix(l, sn * .7, smoothstep(.25, 1., bad) * .9); l += (n - .5) * .13; l *= .90 + .10 * sin(u.y * 216. * 3.14159); l *= 1. - .9 * dot(u - .5, u - .5);
  return max(l, 0.) * vec3(.80, 1., .93); }`;
root.NIGHTVISION = NV;
/* a box with soft edges */
function pebble(name, w, h, d, r, scene, n = 7) {
  const m = BABYLON.MeshBuilder.CreateBox(name, { size: 1 }, scene); m.dispose(); const P = [], N = [], U = [], I = []; for (let ax = 0; ax < 3; ax++) for (const s of [-1, 1]) { const o = P.length / 3; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const e = t => t < .5 ? -1 + Math.min(1, t * 2 * 1.6) * .0 + (t * 2) * 1 : t * 2 - 1, a = e(i / n), b = e(j / n), v = [0, 0, 0]; v[ax] = s; v[(ax + 1) % 3] = a; v[(ax + 2) % 3] = b; const half = [w / 2, h / 2, d / 2], p = v.map((q, k) => q * half[k]), inn = p.map((q, k) => Math.max(-half[k] + r, Math.min(half[k] - r, q))), df = p.map((q, k) => q - inn[k]), l = Math.hypot(...df) || 1, nn = df.map(q => q / l); P.push(...inn.map((q, k) => q + nn[k] * r)); N.push(...nn); U.push(inn[0] / w + .5 + nn[0] * r / w, inn[1] / h + .5 + nn[1] * r / h) } for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = o + j * (n + 1) + i; I.push(a, a + 1, a + n + 2, a, a + n + 2, a + n + 1) } }
  const v = new BABYLON.VertexData(); v.positions = P; v.normals = N; v.uvs = U; v.indices = I; const out = new BABYLON.Mesh(name, scene); v.applyToMesh(out); return out;
}
root.pebble = pebble;
class Monitor {
  constructor(world, scene, player) {
    this.world = world; this.scene = scene; this.player = player; this.up = 0; this.want = 0; this.time = 0; this.signal = 1; this.band = [0, .05, 0, 1]; this.clock = '03:07:22'; this.label = 'CAM 1'; this.on = false; this.broken = 0; this.tape = null; this.clarity = 0; this.dark = 0; this.level = 0; this.lamp = 1; this.gain = 3.2; this.at = 'cam.girl';
    const c = this.cam = world.monitorCamera = new BABYLON.FreeCamera('monitor', BABYLON.Vector3.Zero(), scene); c.fov = 1.02; c.minZ = .05; c.maxZ = 30; c.layerMask = 2; this.place('cam.girl');
    const t = this.rtt = new BABYLON.RenderTargetTexture('monitor', { width: 384, height: 288 }, scene, false, true, BABYLON.Constants.TEXTURETYPE_HALF_FLOAT); t.activeCamera = c; t.clearColor = new BABYLON.Color4(0, 0, 0, 1); t.renderList = null; t.renderListPredicate = m => (m.layerMask & 2) !== 0 && !m.handset; t.refreshRate = 0; scene.customRenderTargets.push(t);
    this.body(scene);
  }
  /* where the camera stands, and what it looks at */
  /* the picture jumps in close on something, until the camera is next placed */
  lurch(at, fov) { this.cam.setTarget(new BABYLON.Vector3(...at)); this.cam.fov = fov; this.cam.computeWorldMatrix(true) }
  place(spot) { const p = this.home = this.world.house.spots[spot], LOOK = { 'cam.girl': [6.15, .55, .95], 'cam.hall': [.52, .9, 6], 'cam.bathroom': [-1.75, .62, 2.66], 'cam.bedroom': [-.2, .55, 8.9], 'cam.new': [6.15, .55, .95] }; this.at = spot; this.cam.position.set(p[0], p[1], p[2]); this.cam.fov = 1.02; this.cam.setTarget(new BABYLON.Vector3(...LOOK[spot])); this.cam.computeWorldMatrix(true) }
  body(scene) {
    const root_ = this.node = new BABYLON.TransformNode('handset', scene), w = this.world, M = (name, col, gloss, x = []) => w.material(name, [col, gloss], ['PROP', ...x]), put = (m, mat) => { m.parent = root_; m.material = mat; m.layerMask = 1; m.isPickable = false; m.handset = true; m.renderingGroupId = 1; m.alwaysSelectAsActiveMesh = true; mat.backFaceCulling = false; mat.onBindObservable.add(() => this.bind(mat.getEffect(), mat)); return m };
    const white = M('hs.white', [.46, .45, .42], .5), dark = M('hs.dark', [.012, .012, .014], .72), grey = M('hs.grey', [.10, .10, .105], .4);
    put(pebble('hs.body', .150, .100, .024, .011, scene, 9), white); const bez = put(pebble('hs.bezel', .104, .080, .006, .003, scene, 5), dark); bez.position.set(-.016, .002, -.0105);
    for (let i = 0; i < 4; i++) { const b = put(pebble('hs.b' + i, .013, .013, .006, .0029, scene, 5), grey); b.position.set(.055, .030 - i * .0185, -.0115) }
    const an = put(BABYLON.MeshBuilder.CreateCylinder('hs.aerial', { height: .085, diameterTop: .006, diameterBottom: .010, tessellation: 12 }, scene), dark); an.position.set(.062, .084, .003);
    const sm = this.screenMat = new BABYLON.ShaderMaterial('hs.screen', scene, { vertexSource: 'precision highp float; attribute vec3 position; attribute vec2 uv; uniform mat4 worldViewProjection; varying vec2 vU; void main() { vU = uv; gl_Position = worldViewProjection * vec4(position, 1.); }', fragmentSource: `precision highp float; varying vec2 vU; uniform sampler2D pic, text; uniform vec4 band, k; uniform float dark, flip; ${NV}\nvoid main() { vec3 c = night(pic, vec2(mix(vU.x, 1. - vU.x, flip), vU.y), k.x, band, k.y, k.w, dark); vec4 t = texture2D(text, vU); c = mix(c, t.rgb, t.a * .92); gl_FragColor = vec4(c * c * k.z, 1.); }` }, { attributes: ['position', 'uv'], uniforms: ['worldViewProjection', 'band', 'k', 'dark', 'flip'], samplers: ['pic', 'text'] }); sm.backFaceCulling = false; sm.setTexture('pic', this.rtt); sm.onBindObservable.add(() => { const e = sm.getEffect(); e.setFloat4('band', ...this.band); e.setFloat4('k', this.time % 97, this.signal, this.on ? .10 + .09 * this.up : 0, this.gain); e.setFloat('dark', this.dark); e.setFloat('flip', this.flip || 0) });
    const s = this.screen = BABYLON.MeshBuilder.CreatePlane('hs.screen', { width: .092, height: .069 }, scene); s.parent = root_; s.position.set(-.016, .002, -.0142); s.material = sm; s.layerMask = 1; s.isPickable = false; s.renderingGroupId = 1; s.handset = true; s.alwaysSelectAsActiveMesh = true;
    this.text = new BABYLON.DynamicTexture('hs.text', { width: 384, height: 288 }, scene, false); this.text.hasAlpha = true; sm.setTexture('text', this.text); this.leds = [];
    for (let i = 0; i < 6; i++) { const m = w.material('hs.led' + i, [[.02, .02, .02], .1], ['PROP']); const l = put(pebble('hs.led' + i, .0085, .0032, .003, .0014, scene, 4), m); l.position.set(-.046 + i * .0125, -.0435, -.0112); this.leds.push({ m, i }) }
    this.glows = new Map(this.leds.map(l => [l.m, l.i])); this.write();
  }
  bind(e, mat) {
    const p = this.player, w = this.world, cam = this.scene.activeCamera, a = this.amb || [0, 0, 0], i = this.glows.get(mat); e.setVector3('eye', cam.globalPosition); e.setFloat3('amb', a[0] * .8 + .0006, a[1] * .8 + .0006, a[2] * .8 + .0007); e.setFloat4('turn', 1, 0, 1, 0); e.setFloat4('ir', 0, 0, 0, 0); e.setVector3('torchAt', w.torchAt); const t = w.torch; e.setFloat3('torch', t.r * .02, t.g * .02, t.b * .02);
    if (this.pl) { e.setArray3('plAt', this.pl.at); e.setArray3('pl', this.pl.col) }
    if (i === undefined) e.setFloat3('glow', 0, 0, 0); else { const k = this.on && this.level * 6 > i + .25 ? 1 : 0; i > 3 ? e.setFloat3('glow', .36 * k, .03 * k, .01 * k) : e.setFloat3('glow', .04 * k, .26 * k, .05 * k) }
  }
  write() {
    const g = this.text.getContext(); g.clearRect(0, 0, 384, 288); g.font = '700 19px Andika, Verdana, sans-serif'; g.textBaseline = 'top'; const put = (s, x, y, c = '#dfeee6', al = 'left') => { g.textAlign = al; g.fillStyle = '#000a'; g.fillText(s, x + 1.5, y + 1.5); g.fillStyle = c; g.fillText(s, x, y) };
    if (this.tape) { put('▶ ' + this.tape.label, 14, 10); if (Math.floor(this.time * 2) % 2) put('PLAYBACK', 370, 10, '#dfeee6', 'right') } else { put(this.label, 14, 10); put('LIVE', 370, 10, '#ff8a70', 'right') } put(this.clock, 14, 256); if (this.signal < .35) put('NO SIGNAL', 192, 130, '#dfeee6', 'center'); this.text.update(); this.wrote = [this.clock, this.label, !!this.tape, this.signal < .35, Math.floor(this.time * 2) % 2].join();
  }
  /* the tear stands where you stand (or where a tape says) */
  tearAt(x, z, seen = true, top = 2.05) {
    { const w = this.world, s = w.cam; x = w.reach(s, 'x', x); z = w.reach(s, 'z', z) } const c = this.cam, V = c.getViewMatrix(true), P = c.getProjectionMatrix(true), at = y => BABYLON.Vector3.TransformCoordinates(new BABYLON.Vector3(x, y, z), V.multiply(BABYLON.Matrix.PerspectiveFovLH(c.fov, 384 / 288, c.minZ, c.maxZ))), v = BABYLON.Vector3.TransformCoordinates(new BABYLON.Vector3(x, 1, z), V), d = Math.hypot(x - c.position.x, z - c.position.z); void P;
    if (v.z < .15) return { x: .5, w: 0, k: 0, d, top: 1 }; const mid = at(1), hi = at(top), px = mid.x / 2 + .5; return { x: px, w: Math.min(.5, .15 / v.z + .012), k: seen && px > -.2 && px < 1.2 ? 1 : 0, d, top: hi.y / 2 + .5 };
  }
  step(dt, { quiet = false } = {}) {
    this.time += dt; this.up += ((this.on ? this.want : 0) - this.up) * (1 - Math.exp(-7 * dt)); { const s = this.world.cam, h = this.home; this.cam.position.set(this.world.reach(s, 'x', h[0]), h[1], this.world.reach(s, 'z', h[2])) } { const a = this.world.ambient(this.world.cam, this.at.split('.')[1] === 'new' ? 'girl' : this.at.split('.')[1]), l = a[0] * .35 + a[1] * .5 + a[2] * .15; this.gain += (3.2 * Math.min(1, .030 / (l + .006)) - this.gain) * Math.min(1, dt * 3) } const c = this.cam.position, home = this.home, w = this.world, p = this.player; let t, seen = true;
    const tape = this.tape; if (tape) { tape.step(dt); t = tape.tear ? this.tearAt(...tape.tear) : { k: 0, x: .5, w: 0, d: 9, top: 1 } } else if (this.other) { w.cam = this.other; t = { k: 0, x: .5, w: 0, d: 9, top: 1 }; seen = false } else { Object.assign(w.cam, { doors: w.you.doors, lamps: w.you.lamps, hide: this.unseen ? new Set([...w.you.hide, ...this.unseen]) : w.you.hide, breath: w.you.breath, empty: w.you.empty, stretch: w.you.stretch, sky: w.you.sky, day: w.you.day, pull: w.you.pull }); seen = this.at === 'cam.bathroom' ? p.room === 'bathroom' : w.space.sees(home[0], home[2], p.x, p.z); t = this.tearAt(p.x, p.z, seen, p.y < .6 ? .42 : 2.05) } w.cam.ir = this.at === 'cam.bedroom' ? 2.6 : 1;
    this.tear = t; const k = this.clear > this.time ? 0 : t.k * (1 - this.clarity), b = this.band; b[0] = t.x; b[1] = t.w * (1 - .22 * this.dark); b[2] += (k - b[2]) * Math.min(1, dt * 9); b[3] = t.top; const near = tape ? tape.signal ?? 1 : this.clarity >= 1 || !seen || this.clear > this.time ? 1 : Math.max(0, Math.min(1, (t.d - 1.05) / 1.1)), sig = Math.min(near, 1 - this.broken); this.signal += (sig - this.signal) * Math.min(1, dt * 6);
    this.node.setEnabled(this.on && !this.gone); this.rtt.refreshRate = this.on && !quiet ? 2 : 0; if (!this.tape && Math.floor(this.time) !== this.sec) { this.sec = Math.floor(this.time); this.clock = this.fixed || '03:07:' + String((22 + this.sec) % 60).padStart(2, '0') } if ([this.clock, this.label, !!this.tape, this.signal < .35, Math.floor(this.time * 2) % 2].join() !== this.wrote) this.write();
  }
  /* hold it in front of you */
  hold(cam, wide) {
    const u = this.up, t = this.time, p = this.player, bob = Math.sin(p.gone / .66 * Math.PI) * .004 * (p.moving ? 1 : 0), L = (a, b) => a + (b - a) * u, tall = Math.min(1, wide / 1.25), n = this.node; n.parent = cam; const bed = p.y < .5 ? .045 * u : 0; const near = this.close = (this.close || 0) + ((this.nearer || 0) - (this.close || 0)) * .12; n.position.set(L(.128 * tall, .030 * tall) - .012 * near * (1 - bed * 10) + bob, L(-.150, -.032 + bed * .3) + Math.abs(bob) * .6 + Math.sin(t * 1.2) * .0008, L(.285, .235 + .08 * (1 - tall)) - bed - .075 * near); n.rotation.set(L(-.42, -.05), L(-.22, -.03), L(-.05, -.012) + Math.sin(t * .9) * .003);
    n.computeWorldMatrix(true); const at = BABYLON.Vector3.TransformCoordinates(new BABYLON.Vector3(-.016, .002, -.06), n.getWorldMatrix()); this.world.torchAt.copyFrom(at); const low = p.y < .5; if (low) this.world.torchAt.y = Math.min(at.y, p.y + .04); if (this.into) this.world.torchAt.set(...this.into); this.lamped = (this.lamped || 1) + (this.lamp - (this.lamped || 1)) * .04; const k = (low ? .22 : 1) * this.lamped * (this.on ? (.010 + .006 * Math.sin(t * 13) * Math.sin(t * 7.3) * (1.2 - this.signal)) * (.55 + .8 * u) : 0); this.world.torch.set(k * .78, k, k * .94);
  }
}
root.Monitor = Monitor;
})(globalThis);
