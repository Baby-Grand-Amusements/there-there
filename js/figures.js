/* The people. Each is one shape in several poses (tools/people.py); here they only blend from one pose to the next, stand somewhere, and catch the light. */
(root => {
const D = Math.PI / 180;
class Figure {
  constructor(world, name, o, bin, mask, gloss) {
    const n = this.count = o.verts; this.world = world; this.name = name; this.names = o.frames; this.size = o.size; this.index = n < 65536 ? new Uint16Array(bin, ...o.at.index) : new Uint32Array(bin, ...o.at.index); this.raw = o.frames.map((_, i) => new Int16Array(bin, ...o.at['f' + i])); this.made = []; this.blend = 0; this.a = this.b = -1; this.x = this.z = this.y = this.yaw = 0; this.matrix = BABYLON.Matrix.Identity(); this.tilt = null;
    const m = this.mesh = new BABYLON.Mesh('fig.' + name, world.scene), d = new BABYLON.VertexData(), c = new Uint8Array(bin, ...o.at.col), col = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) col[i] = c[i] / 255; d.positions = this.real(0); d.indices = this.index; d.applyToMesh(m); this.set(new BABYLON.VertexBuffer(this.engine, col, 'col', false, false, 3)); m.isPickable = false; m.alwaysSelectAsActiveMesh = true; m.doNotSyncBoundingInfo = true; m.layerMask = mask;
    const mat = m.material = world.material('fig.' + name, [[1, 1, 1], gloss], ['PROP', 'FIG']); world.prop(mat, () => [this.x, this.z, this.room], { each: (e, s) => { this.where(s); e.setMatrix('world', this.matrix); e.setFloat('blend', this.blend); if (name === 'tall') { const k = s.ir > 1.5 ? .24 : 1; e.setFloat3('tint', k, k, k) } if (this.cut) e.setFloat4('clip', ...this.cut); const l = this.lamp; if (l) { e.setFloat3('amb', ...l.amb); e.setArray3('plAt', l.at); e.setArray3('pl', l.col) } } }); this.show(false); this.pose(o.frames[0]);
  }
  get engine() { return this.world.scene.getEngine() }
  set(b) { this.mesh.setVerticesBuffer(b, false) }
  real(i) { const r = this.raw[i], p = new Float32Array(r.length), k = this.size / 32767; for (let j = 0; j < r.length; j++) p[j] = r[j] * k; return p }
  /* a pose is only unpacked the first time it's needed */
  frame(i) {
    if (this.made[i]) return this.made[i]; const p = this.real(i), n = []; BABYLON.VertexData.ComputeNormals(p, this.index, n); const P = new BABYLON.Buffer(this.engine, p, false, 3), N = new BABYLON.Buffer(this.engine, new Float32Array(n), false, 3), v = (b, k) => new BABYLON.VertexBuffer(this.engine, b, k, false, false, 3); return this.made[i] = { pA: v(P, 'pA'), pB: v(P, 'pB'), nA: v(N, 'nA'), nB: v(N, 'nB') };
  }
  ready(...names) { for (const n of names.length ? names : this.names) this.frame(this.names.indexOf(n)) }
  pose(a, b = a, k = 0) { const i = this.names.indexOf(a), j = this.names.indexOf(b); if (i < 0 || j < 0) throw new Error(`${this.name} has no pose ${i < 0 ? a : b}`); if (i !== this.a) { const f = this.frame(i); this.set(f.pA); this.set(f.nA); this.a = i } if (j !== this.b) { const f = this.frame(j); this.set(f.pB); this.set(f.nB); this.b = j } this.blend = Math.max(0, Math.min(1, k)); return this }
  /* steps: how many full strides so far */
  walk(steps) { const f = ((steps % 1) + 1) % 1 * 8, i = Math.floor(f) % 8; return this.pose('walk' + i, 'walk' + (i + 1) % 8, f - Math.floor(f)) }
  place(x, z, yaw = this.yaw / D, y = 0) { this.x = x; this.z = z; this.y = y; this.yaw = yaw * D; this.room = this.world.space.room(x, z) || undefined; return this }
  show(on) { this.on = on; this.mesh.setEnabled(!!on); return this }
  where(s) { const w = this.world, m = BABYLON.Matrix.RotationYawPitchRoll(this.yaw, this.tilt ? this.tilt[0] : 0, this.tilt ? this.tilt[1] : 0); m.setTranslationFromFloats(w.reach(s, 'x', this.x), this.y, w.reach(s, 'z', this.z)); this.matrix = m }
}
/* you: 1, the camera: 2, both: 3 */
const WHO = { girl: [3, .15], mother: [2, .15], torch: [1, .35], tall: [2, .42] };
class People {
  static async load(world) { const get = GET, [j, bin] = await Promise.all([get('assets/people.json', 'json'), get('assets/people.bin', 'arrayBuffer')]), p = new People(); for (const k in j) p[k] = new Figure(world, k, j[k], bin, ...WHO[k]); p.all = Object.keys(j).map(k => p[k]); return p }
  hide() { for (const f of this.all) { f.show(false); f.lamp = null } }
}
root.People = People; root.Figure = Figure;
})(globalThis);
