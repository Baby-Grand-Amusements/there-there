/* The house as a floor plan: which room, what blocks your way, what you can see, and how sound gets to you. No graphics. */
(root => {
const near = (px, pz, w) => { const dx = w[2] - w[0], dz = w[3] - w[1], l = dx * dx + dz * dz, t = l ? Math.max(0, Math.min(1, ((px - w[0]) * dx + (pz - w[1]) * dz) / l)) : 0; return [w[0] + dx * t, w[1] + dz * t] };
const cross = (a, b, w) => { const d = (p, q, r, s, u, v) => (r - p) * (v - q) - (s - q) * (u - p), [x0, z0] = a, [x1, z1] = b; return d(x0, z0, x1, z1, w[0], w[1]) * d(x0, z0, x1, z1, w[2], w[3]) < 0 && d(w[0], w[1], w[2], w[3], x0, z0) * d(w[0], w[1], w[2], w[3], x1, z1) < 0 };
class Space {
  constructor(house) {
    this.house = house; this.walls = house.walls; this.doors = {}; this.blocks = house.blocks.map(b => b.slice()); this.stretch = { x: 1, z: 1 };
    for (const [id, d] of Object.entries(house.doors)) { const [hx, hz] = d.hinge, other = d.axis === 'x' ? [hx, 2 * d.centre[1] - hz] : [2 * d.centre[0] - hx, hz]; this.doors[id] = { ...d, id, k: 0, other } }
    this.links = [['bedroom', 'hall', 'bedroom'], ['bathroom', 'hall', 'bathroom'], ['cupboard', 'hall', 'cupboard'], ['hall', 'corner', null, [.52, .95]], ['corner', 'girl', 'girl'], ['corner', 'landing', null, [2.25, 0]]];
  }
  /* how much further apart two places are than the plan says when the house has stretched */
  extra(x0, z0, x1, z1) { const f = (k, a, b) => { const [lo, hi] = this.house.stretch[k], c = v => Math.max(lo, Math.min(hi, v)); return (this.stretch[k] - 1) * Math.abs(c(a) - c(b)) }; return f('x', x0, x1) + f('z', z0, z1) }
  long(k, v) { const [lo, hi] = this.house.stretch[k]; return v + (this.stretch[k] - 1) * Math.max(0, Math.min(hi - lo, v - lo)) }
  /* where a step along the hall really takes you: d metres of the ground as you see it */
  stride(k, v, other, d) { const n = this.stretch[k]; if (n === 1 || other < -.1 || other > 1.1) return d; const [lo, hi] = this.house.stretch[k], a = this.long(k, v) + d, end = hi + (n - 1) * (hi - lo); return (a <= lo ? a : a >= end ? a - (n - 1) * (hi - lo) : lo + (a - lo) / n) - v }
  /* the leaf's free end, k open */
  leaf(d, k = d.k) { const a = d.swing * k * Math.PI / 180, x = d.other[0] - d.hinge[0], z = d.other[1] - d.hinge[1], c = Math.cos(a), s = Math.sin(a); return [d.hinge[0] + x * c - z * s, d.hinge[1] + x * s + z * c] }
  room(x, z) { for (const [id, r] of Object.entries(this.house.rooms)) if (x >= r[0] && x <= r[2] && z >= r[1] && z <= r[3]) return id; for (const d of Object.values(this.doors)) if (Math.hypot(x - d.centre[0], z - d.centre[1]) < .4) return d.id === 'girl' ? 'corner' : 'hall'; return null }
  solid() { const s = this.walls.slice(); for (const d of Object.values(this.doors)) { const [x, z] = this.leaf(d); s.push([...d.hinge, x, z]) } return s }
  /* a round body of radius r, moved out of whatever it's in */
  push(x, z, r) {
    const walls = this.solid();
    for (let n = 0; n < 6; n++) {
      let hit = false;
      for (const w of walls) { const [qx, qz] = near(x, z, w), dx = x - qx, dz = z - qz, d = Math.hypot(dx, dz); if (d < r - 1e-6) { hit = true; if (d > 1e-6) { x = qx + dx / d * r; z = qz + dz / d * r } else x += r } }
      for (const b of this.blocks) { const qx = Math.max(b[0], Math.min(b[2], x)), qz = Math.max(b[1], Math.min(b[3], z)), dx = x - qx, dz = z - qz, d = Math.hypot(dx, dz); if (d < r - 1e-6) { hit = true; if (d > 1e-6) { x = qx + dx / d * r; z = qz + dz / d * r } else { const o = [x - b[0], b[2] - x, z - b[1], b[3] - z], i = o.indexOf(Math.min(...o)); i === 0 ? x = b[0] - r : i === 1 ? x = b[2] + r : i === 2 ? z = b[1] - r : z = b[3] + r } } }
      if (!hit) break;
    }
    return [x, z];
  }
  walk(x, z, dx, dz, r) { const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / (r * .5))); for (let i = 0; i < n; i++) [x, z] = this.push(x + dx / n, z + dz / n, r); return [x, z] }
  sees(x0, z0, x1, z1) { const a = [x0, z0], b = [x1, z1]; return !this.solid().some(w => cross(a, b, w)) }
  /* the way sound takes: how far, through how many shut doors, and the last corner before your ear (null if there isn't one) */
  path(x0, z0, x1, z1) { const p = this.way(x0, z0, x1, z1); if (this.stretch.x !== 1 || this.stretch.z !== 1) p.length += this.extra(x0, z0, x1, z1); return p }
  way(x0, z0, x1, z1) {
    const a = this.room(x0, z0), b = this.room(x1, z1), straight = Math.hypot(x1 - x0, z1 - z0); if (!a || !b || a === b) return { length: straight, shut: 0, via: null };
    const best = {}, q = [[a, x0, z0, 0, 0, null]]; let win = null;
    while (q.length) {
      const [r, x, z, len, shut, via] = q.shift(); if (best[r] !== undefined && best[r] <= len) continue; best[r] = len; if (r === b) { const l = len + Math.hypot(x1 - x, z1 - z); if (!win || l < win.length) win = { length: l, shut, via }; continue }
      for (const [p, s, door, at] of this.links) { if (p !== r && s !== r) continue; const d = door && this.doors[door], c = d ? d.centre : at; q.push([p === r ? s : p, ...c, len + Math.hypot(c[0] - x, c[1] - z), shut + (d ? 1 - Math.min(1, d.k * 3) : 0), via || c]) }
    }
    if (win && !win.shut && this.sees(x0, z0, x1, z1)) return { length: straight, shut: 0, via: null }; return win || { length: straight, shut: 1, via: null };
  }
}
root.Space = Space;
})(globalThis);
