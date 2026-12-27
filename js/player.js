/* You: walking, looking, blinking, and getting in and out of bed. */
(root => {
const EYE = 1.86, RADIUS = .22, PACE = 1.32, STEP = .66, D = Math.PI / 180, lerp = (a, b, t) => a + (b - a) * t, soft = t => t * t * (3 - 2 * t), near = (a, b, r, dt) => b + (a - b) * Math.exp(-r * dt);
class Player {
  constructor(space) { this.space = space; this.x = 0; this.z = 0; this.y = EYE; this.yaw = 0; this.pitch = 0; this.roll = 0; this.vx = this.vz = 0; this.gone = 0; this.lids = 0; this.want = 0; this.zoom = 0; this.keys = { f: 0, s: 0, zoom: false, shut: false }; this.sway = true; this.time = 0; this.path = null; this.frozen = false; this.onStep = () => {}; this.at(space.house.spots.wake) }
  at([x, , z, yaw]) { this.x = x; this.z = z; this.yaw = yaw * D; this.pitch = 0; this.roll = 0; this.y = EYE; this.path = null; this.vx = this.vz = 0 }
  look(dx, dy) { if (this.path) return; const k = 1 - this.zoom * .55; this.yaw += dx * k; this.pitch = Math.max(-1.35, Math.min(1.35, this.pitch + dy * k)) }
  faceAway() { this.yaw += Math.PI; this.pitch = 0 }
  get moving() { return Math.hypot(this.vx, this.vz) > .15 }
  get shut() { return this.lids > .97 }
  get room() { return this.space.room(this.x, this.z) }
  /* move the head along a set of poses: [seconds, {x,y,z,yaw,pitch,roll,lids}] */
  act(steps, done) { const pose = () => ({ x: this.x, y: this.y, z: this.z, yaw: this.yaw, pitch: this.pitch, roll: this.roll }); this.path = { steps, i: 0, t: 0, from: pose(), pose, done }; this.vx = this.vz = 0 }
  step(dt) {
    this.time += dt; const k = this.keys, shut = this.want > .5 || k.shut && !this.wide; this.lids = shut ? Math.min(1, this.lids + dt / .32) : Math.max(0, this.lids - dt / .55); this.zoom = near(this.zoom, k.zoom && !this.path ? 1 : 0, 7, dt);
    if (this.path) {
      const p = this.path, [sec, to] = p.steps[p.i]; p.t += dt; const u = soft(Math.min(1, p.t / sec)); for (const f of ['x', 'y', 'z', 'pitch', 'roll']) if (to[f] !== undefined) this[f] = lerp(p.from[f], to[f], u); if (to.yaw !== undefined) { const a = Math.atan2(Math.sin(to.yaw - p.from.yaw), Math.cos(to.yaw - p.from.yaw)); this.yaw = p.from.yaw + a * u } if (to.lids !== undefined) this.want = to.lids;
      if (p.t >= sec) { p.i++; p.t = 0; p.from = p.pose(); if (p.i >= p.steps.length) { this.path = null; p.done && p.done() } } return;
    }
    if (this.frozen) { this.vx = this.vz = 0; return }
    let f = k.f, s = k.s; const m = Math.hypot(f, s); if (m > 1) { f /= m; s /= m } const pace = PACE * (this.lids > .5 ? .62 : 1) * (1 - .35 * this.zoom) * (f < 0 ? .75 : 1), sn = Math.sin(this.yaw), cs = Math.cos(this.yaw); this.vx = near(this.vx, (sn * f + cs * s) * pace, 9, dt); this.vz = near(this.vz, (cs * f - sn * s) * pace, 9, dt);
    const x = this.x, z = this.z, S = this.space, p = S.walk(x, z, S.stride('x', x, z, this.vx * dt), S.stride('z', z, x, this.vz * dt), RADIUS); this.x = p[0]; this.z = p[1]; const d = Math.hypot(S.long('x', p[0]) - S.long('x', x), S.long('z', p[1]) - S.long('z', z)), before = Math.floor(this.gone / STEP); this.gone += d; if (Math.floor(this.gone / STEP) > before) this.onStep();
  }
  /* put the camera where the head is */
  apply(cam) {
    const w = this.gone / STEP * Math.PI, go = Math.min(1, Math.hypot(this.vx, this.vz) / PACE), on = this.sway && !this.path ? 1 : 0, t = this.time, idle = on * .0022;
    cam.position.set(this.x + Math.cos(this.yaw) * Math.sin(w) * .011 * go * on, this.y - Math.abs(Math.sin(w)) * .020 * go * on + Math.sin(t * 1.25) * .003 * on, this.z - Math.sin(this.yaw) * Math.sin(w) * .011 * go * on);
    cam.rotation.set(-this.pitch + (Math.sin(t * .83) + Math.sin(t * 1.9) * .4) * idle, this.yaw + (Math.sin(t * .61) + Math.sin(t * 1.37 + 1) * .5) * idle, this.roll + Math.sin(w) * .003 * go * on); cam.fov = lerp(this.fov || .98, .42, soft(this.zoom));
  }
}
Player.EYE = EYE; Player.RADIUS = RADIUS; root.Player = Player;
})(globalThis);
