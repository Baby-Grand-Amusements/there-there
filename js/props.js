/* Things the later nights need: a blanket that hangs and drags, powder and dust that keep a footprint. */
(root => {
const V = BABYLON.Vector3, BED = [6.72, .02, 7.64, 1.84, .60];

/* A small square of cloth: points on strings, pulled down by its own weight. */
class Cloth {
  constructor(world, name, mat, w, h, nx, nz) {
    Object.assign(this, { world, nx, nz, w, h, on: false, pins: new Map(), left: 0 }); const n = this.n = nx * nz; this.p = new Float32Array(n * 3); this.q = new Float32Array(n * 3); this.nor = new Float32Array(n * 3); this.links = [];
    const I = this.index = [], U = [], at = (i, j) => j * nx + i, dx = w / (nx - 1), dz = h / (nz - 1), link = (a, b, l, k = 1) => this.links.push([a * 3, b * 3, l, k]);
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { U.push(i / (nx - 1) * .7, j / (nz - 1) * .7); if (i) link(at(i, j), at(i - 1, j), dx); if (j) link(at(i, j), at(i, j - 1), dz); if (i && j) { const l = Math.hypot(dx, dz); link(at(i, j), at(i - 1, j - 1), l, .6); link(at(i - 1, j), at(i, j - 1), l, .6); I.push(at(i - 1, j - 1), at(i, j - 1), at(i, j), at(i - 1, j - 1), at(i, j), at(i - 1, j)) } if (i > 1) link(at(i, j), at(i - 2, j), dx * 2, .12); if (j > 1) link(at(i, j), at(i, j - 2), dz * 2, .12) }
    const m = this.mesh = new BABYLON.Mesh(name, world.scene), d = new BABYLON.VertexData(); d.positions = this.p; d.normals = this.nor; d.uvs = U; d.uvs2 = new Float32Array(n * 2); d.indices = I; d.applyToMesh(m, true); m.alwaysSelectAsActiveMesh = true; m.doNotSyncBoundingInfo = true; m.isPickable = false; m.material = world.prop(world.material(name, mat, ['PROP']), () => { const c = this.middle(); return [c[0], c[2]] }, { each: (e, s) => { const k = s.ir ? 5 : 1.4; e.setFloat3('tint', k, k, k) } }); m.setEnabled(false);
  }
  /* spread it out flat, a little rumpled, centred on a spot */
  lay(x, y, z, yaw = 0) { const s = Math.sin(yaw), c = Math.cos(yaw); for (let j = 0, k = 0; j < this.nz; j++) for (let i = 0; i < this.nx; i++, k += 3) { const a = (i / (this.nx - 1) - .5) * this.w, b = (j / (this.nz - 1) - .5) * this.h; this.p[k] = x + a * c + b * s; this.p[k + 1] = y + .012 * Math.sin(i * 1.9 + j) * Math.cos(j * 1.3); this.p[k + 2] = z - a * s + b * c } this.q.set(this.p); this.pins.clear(); this.on = true; this.mesh.setEnabled(true); this.draw(); return this }
  /* hang it from one hand */
  grip(x, y, z) { const g = Math.floor(this.nx / 2) - 1; for (let i = 0; i < 3; i++) this.pins.set(g + i, [x + (i - 1) * .02, y - Math.abs(i - 1) * .012, z]) }
  hang(x, y, z) { for (let j = 0, k = 0; j < this.nz; j++) for (let i = 0; i < this.nx; i++, k += 3) { this.p[k] = x + (i / (this.nx - 1) - .5) * .16; this.p[k + 1] = y - j / (this.nz - 1) * this.h * .95; this.p[k + 2] = z + .05 * Math.sin(i * 1.6) } this.q.set(this.p); this.pins.clear(); this.grip(x, y, z); this.on = true; this.mesh.setEnabled(true) }
  drop() { this.pins.clear() }
  hide() { this.on = false; this.pins.clear(); this.mesh.setEnabled(false) }
  who(mask) { this.mesh.layerMask = mask; return this }
  middle() { const k = (Math.floor(this.nz / 2) * this.nx + Math.floor(this.nx / 2)) * 3; return [this.p[k], this.p[k + 1], this.p[k + 2]] }
  step(dt) { if (!this.on) return; this.left = Math.min(.1, this.left + dt); let moved = false; while (this.left >= 1 / 60) { this.left -= 1 / 60; this.tick(); moved = true } if (moved) this.draw() }
  tick() {
    const { p, q } = this; for (let k = 0; k < p.length; k++) { const v = (p[k] - q[k]) * .975; q[k] = p[k]; p[k] += v - (k % 3 === 1 ? 9.8 / 3600 : 0) }
    for (let n = 0; n < 7; n++) { for (const [a, b, l, s] of this.links) { const x = p[b] - p[a], y = p[b + 1] - p[a + 1], z = p[b + 2] - p[a + 2], d = Math.sqrt(x * x + y * y + z * z) || 1e-6, f = (d - l) / d * .5 * s; p[a] += x * f; p[a + 1] += y * f; p[a + 2] += z * f; p[b] -= x * f; p[b + 1] -= y * f; p[b + 2] -= z * f } for (const [i, at] of this.pins) { p[i * 3] = at[0]; p[i * 3 + 1] = at[1]; p[i * 3 + 2] = at[2] } }
    for (let k = 0; k < p.length; k += 3) { let y = .012; if (p[k] > BED[0] && p[k] < BED[2] && p[k + 2] > BED[1] && p[k + 2] < BED[3]) { const top = BED[4] + .10 * Math.exp(-(((p[k] - 7.18) / .22) ** 2)); if (p[k + 1] > top - .16) y = top; else if (p[k] < 7.1) { p[k] = BED[0] } } if (p[k + 1] < y) { p[k + 1] = y; q[k] += (p[k] - q[k]) * .55; q[k + 2] += (p[k + 2] - q[k + 2]) * .55 } }
  }
  draw() { BABYLON.VertexData.ComputeNormals(this.p, this.index, this.nor); this.mesh.updateVerticesData('position', this.p); this.mesh.updateVerticesData('normal', this.nor) }
}

/* The bath curtain, on its rail: deep soft folds that bunch up when it's pulled. */
class Curtain {
  constructor(world, x0, x1, y0, y1, z, nx = 150, ny = 9, [name, mat] = ['bath.curtain', [[.50, .49, .46], .22]], o = {}) {
    Object.assign(this, { x0, x1, y0, y1, z, nx, ny, k: -1 }); const m = this.mesh = new BABYLON.Mesh(name, world.scene), d = new BABYLON.VertexData(), I = this.I = []; this.P = new Float32Array(nx * ny * 3); this.N = new Float32Array(nx * ny * 3); for (let j = 1; j < ny; j++) for (let i = 1; i < nx; i++) { const a = j * nx + i; I.push(a - nx - 1, a - nx, a, a - nx - 1, a, a - 1) }
    d.positions = this.P; d.normals = this.N; d.uvs = new Float32Array(nx * ny * 2); d.uvs2 = d.uvs; d.indices = I; d.applyToMesh(m, true); m.isPickable = false; m.layerMask = 3; m.alwaysSelectAsActiveMesh = true; m.doNotSyncBoundingInfo = true; m.material = world.prop(world.material(name, mat, ['PROP']), () => [(x0 + x1) / 2, z + .3, 'bathroom'], o); m.setEnabled(false);
  }
  set(k, t = 0) {
    if (k === this.k && k !== 0) return; this.k = k; const { nx, ny, P } = this, w = (this.x1 - this.x0) * (1 - .84 * k); for (let j = 0, q = 0; j < ny; j++) { const v = j / (ny - 1); for (let i = 0; i < nx; i++, q += 3) { const u = i / (nx - 1), f = u * 15 * Math.PI * 2 + 1.3 * Math.sin(u * 19) + .25 * Math.sin(v * 3 + u * 9); P[q] = this.x0 + w * (u + .012 * Math.sin(f * .5)); P[q + 1] = this.y1 + (this.y0 - this.y1) * v; P[q + 2] = this.z + (.020 + .016 * v + .02 * k) * Math.sin(f) + .008 * v * Math.sin(u * 5 + t * .9) } } BABYLON.VertexData.ComputeNormals(P, this.I, this.N); this.mesh.updateVerticesData('position', P); this.mesh.updateVerticesData('normal', this.N);
  }
}

/* The quilt on the big bed with somebody under it. Only the camera ever sees it like this. */
class Covers {
  constructor(world, nx = 64, nz = 52) {
    Object.assign(this, { nx, nz }); const m = this.mesh = new BABYLON.Mesh('covers', world.scene), d = new BABYLON.VertexData(), I = this.I = [], U = []; this.P = new Float32Array(nx * nz * 3); this.N = new Float32Array(nx * nz * 3); for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { U.push(i / (nx - 1) * 1.05, j / (nz - 1) * .85); if (i && j) { const a = j * nx + i; I.push(a - nx - 1, a - nx, a, a - nx - 1, a, a - 1) } }
    d.positions = this.P; d.normals = this.N; d.uvs = U; d.uvs2 = new Float32Array(nx * nz * 2); d.indices = I; d.applyToMesh(m, true); m.isPickable = false; m.layerMask = 2; m.alwaysSelectAsActiveMesh = true; m.doNotSyncBoundingInfo = true; m.material = world.prop(world.material('covers', 'quilt', ['PROP']), () => [.2, 8.5]); m.setEnabled(false);
  }
  /* x: where she's lying. turn: how she has the covers bunched. breath: -1 to 1 */
  set(x, turn = 0, breath = 0) {
    const { nx, nz, P } = this, X0 = -.57, X1 = .97, D = .30, Z0 = 7.63, Z1 = 9.14, bell = (v, c, w) => Math.exp(-(((v - c) / w) ** 2)); for (let j = 0, q = 0; j < nz; j++) { const v = j / (nz - 1); for (let i = 0; i < nx; i++, q += 3) {
      const s = i / (nx - 1) * (X1 - X0 + 2 * D) - D, r = v * (Z1 - Z0 + D) - D, u = Math.max(0, Math.min(X1 - X0, s)), z = Math.max(Z0, Z0 + r), over = Math.max(0, -s, s - (X1 - X0), -r), px = X0 + u, side = (px - x) / (.21 + .05 * bell(z, 8.98, .2)), long_ = z < 7.9 ? Math.max(0, (z - 7.62) / .28) : 1;
      const body = Math.exp(-(Math.abs(side) ** 3)) * long_ * (.135 + .10 * bell(z, 8.86, .30) + .05 * bell(z, 8.40, .2) + .05 * bell(z, 7.86, .09) + .006 * breath * bell(z, 8.86, .25)), wr = .012 * Math.sin(px * 23 + turn * 2.1 + Math.sin(z * 9 + turn)) * Math.sin(z * 14 + turn * 1.7) + .012 * Math.sin(px * 11 - z * 13 + turn * 3.1);
      P[q] = px + (s < 0 ? -.012 : s > X1 - X0 ? .012 : 0) * Math.min(1, over * 20) + .012 * Math.sin(z * 21 + turn) * Math.min(1, over * 6); P[q + 1] = .672 + body + wr - over * .97; P[q + 2] = z + .03 * bell(v, 1, .08) * Math.sin(px * 12 + turn) } } BABYLON.VertexData.ComputeNormals(P, this.I, this.N); this.mesh.updateVerticesData('position', P); this.mesh.updateVerticesData('normal', this.N); this.mesh.setEnabled(true);
  }
}

/* A layer of powder or dust lying on the floor: a picture of how thick it is, that can be trodden in. */
class Layer {
  constructor(world, name, [x, z, w, l], { mesh = true, tint = [.8, .78, .74], y = .004, px = 254 } = {}) {
    this.area = [x, z, w, l]; this.world = world; this.px = px; this.marks = []; this.W = Math.round(w * px); this.H = Math.round(l * px); this.tex = new BABYLON.DynamicTexture(name, { width: this.W, height: this.H }, world.scene, false); this.tex.wrapU = this.tex.wrapV = 0; this.g = this.tex.getContext();
    if (mesh) { const m = this.mesh = BABYLON.MeshBuilder.CreateGround(name, { width: w, height: l }, world.scene); m.position.set(x + w / 2, y, z + l / 2); m.isPickable = false; m.layerMask = 3; m.material = world.prop(world.material(name, [tint, .05], ['PROP', 'POWDER']), () => [x + w / 2, z + l / 2], { each: e => { e.setFloat4('area', x, z, w, l); e.setTexture('prints', this.tex) } }); m.setEnabled(false) }
  }
  show(on) { this.mesh && this.mesh.setEnabled(on); return this }
  fill(k = 1) { const g = this.g, v = Math.round(k * 255); g.globalAlpha = 1; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(0, 0, this.W, this.H); this.marks = []; this.dirty = true; return this }
  /* one long bare foot. k: how much powder is left where it stood */
  print(x, z, yaw, left, k = 0, a = .94) {
    const g = this.g, [X, Z, , l] = this.area, s = left ? -1 : 1, c = Math.round(k * 255); this.marks.push({ x, z, yaw, left, long: .30 }); g.save(); g.translate((x - X) * this.px, (Z + l - z) * this.px); g.rotate(yaw); g.scale(this.px * s, -this.px); const blob = (u, v, a_, b, t = 0) => { g.beginPath(); g.ellipse(u, v, a_, b, t, 0, 7); g.fill() };
    for (const [grow, alpha] of [[.006, a * .45], [0, a]]) { g.fillStyle = `rgb(${c},${c},${c})`; g.globalAlpha = alpha; const r = grow; blob(-.002, -.118, .026 + r, .033 + r); blob(.012, -.03, .015 + r, .075 + r, .05); blob(.002, .050, .036 + r, .034 + r, -.25); blob(-.024, .118, .0125 + r, .026 + r, .05); blob(-.002, .122, .0085 + r, .025 + r); blob(.014, .113, .008 + r, .023 + r, -.05); blob(.028, .099, .0075 + r, .020 + r, -.1); blob(.040, .081, .0072 + r, .015 + r, -.18) } g.restore(); this.dirty = true;
  }
  step() { if (this.dirty) { this.dirty = false; this.tex.update() } }
}

class Props {
  constructor(world) {
    this.world = world; this.cloth = new Cloth(world, 'blanket.held', 'duvet', .50, .62, 11, 13).who(3); this.powder = new Layer(world, 'powder', [.02, .95, 1.01, 5.02], { mesh: false }); world.prints = this.powder.tex; this.trail = new Layer(world, 'trail', [.05, 6.1, 1.35, 2.6], { y: .012, px: 200 }); this.dust = new Layer(world, 'dust', [-.52, 7.7, 1.44, 1.9], { tint: [.17, .155, .135], y: .0025, px: 200 });
  }
  get covers() { return this._covers || (this._covers = new Covers(this.world)) }
  get curtain() { return this._curtain || (this._curtain = new Curtain(this.world, -2.18, -.50, .27, 1.985, 3.08)) }
  /* the light on the hall phone that says somebody's still there */
  get lamp() { if (this._lamp) return this._lamp; const w = this.world, m = this._lamp = BABYLON.MeshBuilder.CreateSphere('phone.lamp', { diameter: .012, segments: 8 }, w.scene), at = [.60, .806, .222]; m.isPickable = false; m.layerMask = 3; m.position.set(...at); m.material = w.prop(w.material('phone.lamp', [[1, 1, 1], .1], ['PROP', 'UNLIT']), () => [at[0], at[2]], { glow: () => [1.1, .07, .02] }); const h = this._halo = w.halo(at, .32, () => [.055, .004, .001]); h.parent = null; m.onEnabledStateChangedObservable.add(on => h.setEnabled(on)); h.setEnabled(false); m.setEnabled(false); return m }
  /* the prints from your door to your bed, and the dust you have been lying in */
  night4() {
    const P = this.powder.fill(1), T = this.trail.fill(0).show(true), D = this.dust.fill(.62).show(true), g = D.g; let left = false; for (let z = 1.12; z < 5.9; z += .56) { left = !left; P.print(.52 + (left ? -.075 : .075) + .015 * Math.sin(z * 9), z, .03 * Math.sin(z * 5) + (left ? -.07 : .07), left) }
    for (const [x, z, yaw, l, k] of [[.47, 6.42, .02, false, .95], [.68, 6.95, .22, true, .86], [.80, 7.46, .20, false, .76], [1.06, 7.98, .18, true, .64], [1.16, 8.42, -1.1, false, .56]]) T.print(x, z, yaw, l, k, 1);
    this.lying(D, 0);
  }
  /* a long thin shape, where the dust has been lain in */
  lying(D, k) {
    const g = D.g, [X, Z, , l] = D.area, px = D.px, c = Math.round(k * 255), at = (x, z) => [(x - X) * px, (Z + l - z) * px], body = (grow, a) => { g.globalAlpha = a; g.strokeStyle = g.fillStyle = `rgb(${c},${c},${c})`; g.lineCap = g.lineJoin = 'round'; const line = (w, ...q) => { g.lineWidth = (w + grow) * px; g.beginPath(); q.forEach((p, i) => i ? g.lineTo(...at(...p)) : g.moveTo(...at(...p))); g.stroke() }; g.beginPath(); g.ellipse(...at(.25, 9.38), (.085 + grow / 2) * px, (.13 + grow / 2) * px, 0, 0, 7); g.fill(); line(.09, [.25, 9.25], [.25, 9.12]); line(.24, [.25, 9.06], [.24, 8.66]); line(.075, [.14, 9.06], [.06, 8.62], [.09, 8.16]); line(.075, [.36, 9.06], [.45, 8.64], [.42, 8.18]); line(.11, [.19, 8.62], [.13, 8.18], [.16, 7.80]); line(.11, [.30, 8.62], [.34, 8.2], [.28, 7.80]) };
    g.save(); g.filter = 'blur(3px)'; body(.07, .5); body(.02, .9); g.restore(); D.dirty = true;
  }
  hide() { this.cloth.hide(); this._curtain && this._curtain.mesh.setEnabled(false); this._covers && this._covers.mesh.setEnabled(false); this.lamp.setEnabled(false); this.trail.show(false); this.dust.show(false) }
  /* send any new prints to the screen */
  soak() { for (const l of [this.powder, this.trail, this.dust]) l.step() }
}
root.Props = Props; root.Curtain = Curtain; root.Cloth = Cloth; root.Layer = Layer;
})(globalThis);
