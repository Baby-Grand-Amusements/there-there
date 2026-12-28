/* Plays the nights: turns what the rules say into things you see and hear. SPOILERS. */
(root => {
const D = Math.PI / 180, rnd = (a, b) => a + Math.random() * (b - a), GIRL = [7.16, .72, 1.45], DOOR = { girl: [4.65, 1.2, .52], bathroom: [-.05, 1.2, 3.3], bedroom: [.52, 1.2, 6.05], cupboard: [1.1, 1.2, 4.35] }, HIDDEN = ['girlcover.out', 'blanket', 'under', 'powder'];
const stamp = m => { m = Math.floor(m); return String(Math.floor(m / 60) % 24).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0') };

/* a recording. at(t): sets the picture up for that moment. marks: things heard, in seconds */
class Tape {
  constructor(o) { Object.assign(this, { t: 0, wind: 0, tear: null, signal: 1, over: false }, o) }
  step(dt) { const was = this.t; this.t = Math.max(0, Math.min(this.length, this.t + dt * (this.wind ? this.wind * 7 : 1))); this.at(this.t, this); if (!this.wind) for (const [t, fn] of this.marks || []) if (t > was && t <= this.t) fn(); if (this.onScreen && this.onScreen(this.t)) { this.watched = (this.watched || 0) + dt; if (this.watched > 1 && !this.seen) { this.seen = true; this.onSeen && this.onSeen() } } if (this.t >= this.length && !this.over) { this.over = true; this.onOver && this.onOver() } }
}

class Director {
  constructor(o) { Object.assign(this, o); this.jobs = []; this.time = 0; this.lights = { hall: 1, landing: 1, nightlight: 1, moon: 1 }; this.room = 'bedroom'; this.flicker = {}; this.scene_ = {}; this.next = rnd(20, 40); this.player.onStep = () => this.footstep() }
  after(s, fn) { const j = { at: this.time + s, fn }; this.jobs.push(j); return j }
  cancel(j) { this.jobs = this.jobs.filter(x => x !== j) }
  do(action, arg) { this.handle(this.game.do(action, arg)) }
  handle(events) { for (const e of events) { this.log && this.log.push(e); const go = () => this['on_' + e.type](e); e.after ? this.after(e.after, go) : go() } }

  /* ---- a new night ---- */
  start() {
    const n = this.game.night, w = this.world, p = this.player, s = this.sound, m = this.monitor; this.jobs = []; this.openEyes(); this.targets = null; this.here = {}; this.clean(); s.quiet(.5); this.save(this.game.save()); w.space.doors && (w.you.doors = { girl: 0, bathroom: 0, bedroom: 0, cupboard: 0 }); w.moving = {}; w.you.hide = new Set(HIDDEN); w.you.breath = 0; this.count(); this.bedded = true; m.tape = null; m.want = 0; m.broken = 0; m.on = false; this.holding = null; this.breathing = 1; this.asleep = false;
    const off = this.game.worse, L = { hall: [0, .85, 0, .8, .7, .7, 0, .6][n] ?? .7, landing: .8, nightlight: 1, moon: 1, bathroom: 0, bedside: 0, girlLamp: 0 }; if (off > 1) L.hall = 0; if (off > 2) L.landing *= .5; if (off > 4) L.landing = 0; w.you.lamps = n === 10 ? { moon: 7, landing: 4 } : L; w.you.empty = n === 10; this.film.fade = 1; this.film.lids = 1; p.want = 1; p.lids = 1; const u = w.house.spots.under; Object.assign(p, { x: u[0], y: u[1], z: u[2], yaw: 188 * D, pitch: 1.42, roll: .06, path: null, frozen: true, vx: 0, vz: 0 }); this.ui.card(n === 10 ? '3:08' : '3:07');
    s.play('room', { loop: true, gain: .055, fade: 2, caption: false }); s.play('fridge', { loop: true, gain: .3, at: [2.25, -1.8, -3], fade: 3, caption: false }); this.ticking = 1; this.up = false;
    const since = this.time, go = () => { if (n > 4 && !this.people) { this.fetchPeople(); if (this.time - since > 6) this.ui.card(this.misses > 1 ? 'Still loading. Is your connection all right?' : 'Still loading…', true); return this.after(.4, go) } if (!this.people) this.after(3, () => this.fetchPeople()); this.ui.card(''); this.film.fade = 0; p.want = 0; m.on = true; this['night' + n] ? this['night' + n]() : this.ui.prompt('up', 'Get up') }; this.after(2.6, go);
  }
  /* everything back where it was */
  clean() { const w = this.world, m = this.monitor; this.props = this.props || new Props(w); this.props.hide(); this.people && this.people.hide(); w.stretch('x', 1); w.stretch('z', 1); this.kneel = false; m.lamp = 1; m.into = null; this.follow = null; this.call = null; this.gasping = null; this.herAt = null; this.leading = false; this.pulling = this.paperFall = undefined; this.hid = 0; this.paper && this.paper.setEnabled(false); this.mirror && this.mirror.show(false); m.nearer = 0; m.clear = 0; m.dark = m.clarity = 0; m.unseen = null; for (const q of Object.values(this.panes || {})) q.show(false); this.daytime = false; this.warmth = 0; this.gale = null; this.sunk = 0; this.film.flash = 0; w.space.walls = w.house.walls; w.space.furniture = w.space.furniture || w.space.blocks; w.space.blocks = w.space.furniture; w.beyond = null; this.film.flip = 0; this.strange = false; this.newer = m.other = null; w.cam = World.view({ ir: 1 }); m.flip = 0; m.fixed = null; m.gone = false; m.label = 'CAM 1'; m.clarity = 0; this.beam = null; this.scare = this.slam = false; this.flicker = {}; this.shake = this.dim = this.dimmed = 0; this.lean = 0; this.leaning = false; this.fear = null; this.fovTo = null; this.dawn = null; this.weeping = 0; this.clockAt = null; this.player.wide = false; if (this.drawing) this.drawing.setEnabled(false); if (this.people) { this.people.tall.mesh.layerMask = 2; this.people.tall.cut = null } w.showTime('3:07'); Object.assign(w.you, { pull: 0, day: null, sky: null, empty: false, paper: null }); m.place('cam.girl') }
  /* somebody waited up. One night only, in crayon, low on the wall by her door */
  count() {
    if (this.crayon) { this.crayon.mesh.dispose(); this.crayon.tex.dispose(); this.crayon = null } const n = this.gone; this.gone = 0; if (!n || this.game.night === 8 || this.game.night === 10) return; const w = this.world, text = `you were gone for ${n} night${n > 1 ? 's' : ''}`, T = new BABYLON.DynamicTexture('crayon', { width: 1024, height: 512 }, w.scene, true), c = T.getContext(); c.clearRect(0, 0, 1024, 512); c.textBaseline = 'alphabetic'; c.fillStyle = c.strokeStyle = '#6b2422'; c.lineWidth = 7; c.lineJoin = 'round';
    [text.slice(0, 13), text.slice(14)].forEach((line, j) => { c.font = '700 132px Andika, sans-serif'; const wide = c.measureText(line).width, k = Math.min(1, 940 / wide); let x = 30 + j * 26; [...line].forEach((ch, i) => { const a = c.measureText(ch).width * k; c.save(); c.translate(x + a / 2, 200 + j * 190 + Math.sin(i * 2.1 + j) * 11 + i * 2); c.rotate(Math.sin(i * 1.7 + j * 2) * .09); c.scale(k, k * (1 + .08 * Math.sin(i * 3.3))); c.strokeText(ch, -a / 2 / k, 0); c.fillText(ch, -a / 2 / k, 0); c.restore(); x += a }) });
    c.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 9000; i++) { c.globalAlpha = .5 + Math.random() * .5; const s = 1 + Math.random() * 3.4; c.fillRect(Math.random() * 1024, Math.random() * 512, s * 1.9, s) } c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; T.update(); w.tex.crayon = T; const m = BABYLON.MeshBuilder.CreatePlane('crayon', { width: .92, height: .46 }, w.scene), at = [3.42, 1.0, 1.046]; m.position.set(...at); m.isPickable = false; m.layerMask = 1; m.material = w.prop(w.material('crayon', ['crayon', .12], ['PROP', 'CRAYON']), () => [at[0], .9, 'corner']); this.crayon = { mesh: m, tex: T, text };
  }
  /* you looked away, so the house turned you round */
  get turnable() { const p = this.player; return this.up && this.part !== 'Day' && ![7, 9, 10].includes(this.game.night) && !this.scare && !p.frozen && !p.path }
  turned() { this.player.yaw += Math.PI; if (!this.missed) { this.missed = true; this.after(.5, () => this.her('where1')) } }
  fetchPeople() { if (this.asked) return; this.asked = true; this.loadPeople().then(() => { this.asked = false }, () => { this.misses = (this.misses || 0) + 1; setTimeout(() => { this.asked = false }, 1500) }) }
  /* something she does: out of the handset if the camera's in her room, down the hall if it isn't */
  her(name, o = {}) { const near = this.player.room === 'girl', far = this.monitor.at !== 'cam.girl'; return this.sound.play(name, near || far ? { at: this.herAt || GIRL, ...o, gain: (o.gain ?? 1) * (near ? 1.1 : 2.4) } : { via: 'handset', ...o }) }
  tapeOf(o) { const m = this.monitor; m.tape = new Tape(o); m.want = 1; this.world.cam = World.view({ ir: 1, hide: new Set(HIDDEN), lamps: { nightlight: 1, landing: .6 } }); m.tape.at(0, m.tape); this.ui.prompt('wind', o.windable ? 'Wind the tape' : ''); return m.tape }
  live() { const m = this.monitor; if (!m.tape) return; m.tape = null; this.world.cam = World.view({ ir: 1 }); this.ui.prompt('wind', ''); this['live' + this.game.night] && this['live' + this.game.night]() }
  /* get poses ready behind the clock, a few at a time, so nothing stutters later */
  warm(...list) { let t = 0; for (const [who, ...poses] of list) for (const q of poses) this.after(t += .05, () => this.people[who].ready(q)) }

  night1() { const s = this.sound; this.after(2.2, () => { this.show(5); s.say('hello1', { via: 'handset' }) }); this.after(5.6, () => s.say('awake1', { via: 'handset' })); this.after(7, () => this.ui.prompt('up', 'Get up')) }
  night2() {
    const c = 7, at = t => c + t * 5, T = 2 * 60 + 41, open = t => { const m = at(t) - T; return m < 0 ? 0 : m < 1.6 ? m / 1.6 : m < 60 ? 1 : Math.max(0, 1 - (m - 60) / 1.6) };      // one second is five minutes
    const tape = this.tapeOf({ label: 'LAST NIGHT', length: 47, windable: true, at: (t, me) => { const w = this.world.cam; this.monitor.clock = stamp(at(t)) + ' x300'; w.doors.girl = .13 * open(t); w.breath = .006 * Math.sin(t * 9) + .004 * Math.sin(t * 23) * (Math.sin(t * 1.7) > .3 ? 2 : .2); me.hum(t) }, hum: t => { const k = Math.max(0, Math.min(1, (at(t) - T + 22) / 16)) * (at(t) < T + 61 ? 1 : 0); if (k > 0 && !this.humming) { this.humming = this.sound.play('hum2', { via: 'handset', gain: .5 * k, rate: 1.0 }) ; this.after(3.6, () => { this.humming = null }) } }, onScreen: t => open(t) > .5, onSeen: () => this.do('tape'), onOver: () => { tape.t = 0; tape.over = false } });
    this.after(3, () => this.ui.prompt('up', 'Get up'));
  }
  night3() {
    const s = this.sound, h = (n, g = 1, o) => () => s.play(n, { via: 'handset', gain: g, ...o }), foot = (t, g) => [t, () => s.play(s.any('bare', 10), { via: 'handset', gain: g, low: 900 })], ramp = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a))), path = [[6, 4.3, .5], [9.5, 4.9, .5], [13, 6.15, .75], [41, 6.2, .8], [45, 6.9, -.7], [47, 7.35, -1.1]];
    this.tapeOf({
      label: 'LAST NIGHT', length: 54, at: (t, me) => {
        const w = this.world.cam; this.monitor.clock = '02:41:' + String(Math.floor(t)).padStart(2, '0'); w.doors.girl = t < 48.5 ? .62 * ramp(t, 6, 8.4) : 0; w.breath = t < 44 ? .004 * Math.sin(t * 1.6) : 0; let i = path.findIndex(p => p[0] > t); if (i < 0) i = path.length; const a = path[Math.max(0, i - 1)], b = path[Math.min(path.length - 1, i)], k = b[0] > a[0] ? ramp(t, a[0], b[0]) : 0;
        me.tear = t > 6.6 && t < 49 ? [a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k] : null; me.signal = 1 - ramp(t, 44, 47) + ramp(t, 49.4, 50.2);
      },
      marks: [[.8, h('hum0', .3)], [3.2, h('come3')], [6, h('doorSlow', .5, { low: 2600 })], foot(9.6, .5), foot(10.5, .55), foot(11.5, .6), foot(12.6, .6), [14.2, h('quiet3')], [17.6, h('hum0', .55)], [24.2, h('because3')], [27.3, h('hum1', .7)], [32.2, h('stand3')], [36.4, h('hum2', .85)], [42.4, h('camera3')], [45.2, h('otherOut', 1.1)], [49.3, h('latch', .4)]],
      onScreen: t => t > 12, onSeen: () => this.do('tape'), onOver: () => this.live()
    });
    this.after(8, () => this.ui.prompt('up', 'Get up'));
  }

  /* ---- in and out of bed ---- */
  getUp() {
    if (this.up || this.player.path) return; this.openEyes(); if (this.game.phase === 'bed') { this.do('getUp'); if (this.game.phase === 'bed') return } this.up = true; this.live(); this.ui.prompt('up', ''); this.ui.prompt('shut', ''); if (this.game.phase === 'end') return; this.monitor.want = 0; const p = this.player, s = this.sound, w = this.world.house.spots.wake, n = this.game.night; p.want = 0; this['up' + n] && this['up' + n]();
    s.play('covers0', { gain: .5, caption: false }); this.dim = 1; p.act([[.6, { pitch: 1.0, roll: .3, y: .17 }], [1.35, { x: 1.16, y: .24, z: 8.52, yaw: 214 * D, pitch: .12, roll: .5 }], [.9, { x: w[0], y: .62, z: w[2], pitch: -.2, roll: .16, yaw: 206 * D }], [1.25, { y: Player.EYE, roll: 0, pitch: 0, yaw: w[3] * D }]], () => { p.frozen = false; this.bedded = false; this.walkHelp() }); this.after(1.1, () => s.play(s.any('bare', 10), { gain: .35, caption: false })); this.after(2.7, () => { this.dim = 0; s.play('creak1', { at: [1.3, 0, 8.4], gain: .35, caption: false }) }); if (n === 1 && !this.here.heard) { this.here.heard = true; this.after(5.6, () => { this.show(3); s.say('up1', { via: 'handset' }) }) }
  }
  walkHelp() { if (this.game.night === 1 && !this.here.help) { this.here.help = true; this.ui.prompt('walk', 'Walk', 9); this.after(9.5, () => this.ui.prompt('monitor', 'Look at the monitor', 8)) } }
  lieDown() {
    if (this.player.path) return; const before = this.game.phase; this.do('lieDown'); if (this.game.phase !== 'bed' || before === 'bed') return; const p = this.player, s = this.sound, u = this.world.house.spots.under; p.frozen = true; this.up = false; this.ui.clear(); this.monitor.want = 0; s.play('covers1', { gain: .5 });
    p.act([[1.25, { x: 1.28, z: 8.5, y: .95, pitch: -.42, roll: -.12, yaw: 262 * D }], [.5, { y: .6, lids: 1 }], [1.3, { x: u[0], y: u[1], z: u[2], yaw: 188 * D, pitch: 1.42, roll: .06 }], [.7, { lids: 0 }]], () => { this.bedded = true; if (this.game.night !== 10) this.ui.prompt('shut', 'Close your eyes'); this.ui.prompt('up', 'Get up') }); this.after(2.2, () => s.play('mattress', { at: [.3, .62, 8.7], gain: .55 }));
  }
  /* bring the monitor up for a while, unless it's already being looked at */
  show(sec) { const m = this.monitor; if (this.ui.raised && m.want > .5) return; this.ui.raised = false; m.want = 1; this.lower && this.cancel(this.lower); this.lower = this.after(sec, () => { if (!this.ui.raised) m.want = 0 }) }

  /* ---- what can be used, from where you stand ---- */
  things() {
    const g = this.game, p = this.player, w = this.world, out = []; if (p.path) return out; if (g.phase === 'bed' || !this.up) return out;
    for (const id of ['bedroom', 'girl', 'bathroom', 'cupboard']) { const k = w.you.doors[id]; if (w.moving[id]) continue; out.push(k > .5 ? { id, at: DOOR[id], reach: 1.25, label: 'Close', tap: () => this.shut(id) } : { id, at: DOOR[id], reach: 1.3, label: 'Open', hold: .55, do: () => this.open(id), tap: () => this.knock(id) }) }
    if (g.night !== 6 && g.night !== 8 && g.night !== 7 && g.night !== 10 && !g.f.settled) out.push({ id: 'her', at: GIRL, reach: 1.75, wide: .55, label: 'Settle her', hold: 2.4, during: k => this.settling(k), do: () => this.do('settle') });
    out.push({ id: 'bed', at: [.5, .7, 8.6], reach: 1.75, wide: .62, label: 'Lie down', tap: () => this.lieDown() }); const k = 'things' + this.part; this[k] && this[k](out); return out;
  }
  target() {
    const p = this.player, S = this.world.space, w = this.world, X = v => w.reach(w.you, 'x', v), Z = v => w.reach(w.you, 'z', v); let best = null, bs = 9; const f = [Math.sin(p.yaw) * Math.cos(p.pitch), Math.sin(p.pitch), Math.cos(p.yaw) * Math.cos(p.pitch)];
    for (const t of this.things()) { const d = [X(t.at[0]) - X(p.x), t.at[1] - p.y, Z(t.at[2]) - Z(p.z)]; if (t.short) d[1] = Math.tan(p.pitch) * Math.hypot(d[0], d[2]); const flat = Math.hypot(d[0], d[2]), l = Math.hypot(...d); if (flat > t.reach) continue; const a = Math.acos(Math.max(-1, Math.min(1, (d[0] * f[0] + d[1] * f[1] + d[2] * f[2]) / l))), lim = t.wide || .75; if (a > lim) continue; if (!DOOR[t.id] && !S.sees(p.x, p.z, t.at[0], t.at[2])) continue; const k = a / lim * (t.short ? .4 : 1); if (k < bs) { bs = k; best = t } }
    return best;
  }
  knock(id) { this.sound.play('knock1', { at: DOOR[id], gain: .8, caption: false }); this.after(.24, () => this.sound.play('knock1', { at: DOOR[id], gain: .9, caption: false })); this.after(.5, () => this.do('knock', id)) }
  open(id) {
    const s = this.sound, before = this.game.doors[id]; if (id === 'cupboard') { s.play('latch', { at: DOOR[id], gain: .5 }); s.play('doorOpen', { at: DOOR[id], gain: .4, after: .1 }); this.world.swing(id, 1, 1.3); return } this.do('open', id); if (!this.game.doors[id] || before) return; s.play('latch', { at: DOOR[id], gain: .6, caption: false }); s.play('doorOpen', { at: DOOR[id], gain: id === 'girl' ? .55 : .45, after: .12, rate: rnd(.94, 1.04) }); this.world.swing(id, 1, 1.35);
  }
  shut(id) { const s = this.sound; this.world.swing(id, 0, 1.15, () => { s.play('thud', { at: DOOR[id], gain: .35, caption: false }); s.play('latch', { at: DOOR[id], gain: .4, caption: false }) }); s.play('doorOpen', { at: DOOR[id], gain: .3, rate: .9, caption: false }); if (id !== 'cupboard') this.do('shut', id) }
  settling(k) { this.leaning = k > 0; if (k === 0) { this.hand && this.hand.stop(.3); this.hand = this.touching = null; return } if (!this.touching) { const now = this.touching = {}, then = (t, f) => this.after(t, () => this.touching === now && f()); /* let go, and what was coming doesn't */ this.hand = this.sound.play('covers1', { at: GIRL, gain: .5, caption: false }); then(.55, () => this.sound.play('covers1', { at: GIRL, gain: .4, rate: .8, caption: false })); const n = this.game.night - 1; then(.9, () => { this.sound.say('there1', { gain: .8 - .055 * n, via: 'head' }); if (n) this.sound.play('hum0', { gain: .05 * n, after: .1, via: 'head', caption: false }) }) } }

  /* ---- what the rules say ---- */
  on_say(e) { const s = this.sound, l = LINES[e.id]; if (l[0] === 'girl' || l[0] === 'whisper') { if (this.player.room !== 'girl' && this.monitor.at === 'cam.girl') this.show(4); this.her(e.id) } else if (l[0] === 'agent') { this.call = s.say(e.id, { via: 'head' }); this.hang = this.after((this.call.length || 12) + .8, () => this.hangUp()) } else if (l[0] === 'mother') s.say(e.id, { at: this.mumAt || [.45, .7, 8.9], gain: 1.3 }); else s.say(e.id, { via: 'head', gain: .6 }) }
  on_cue(e) { const f = this['cue_' + e.name]; f && f.call(this, e) }
  on_calm(e) { if (this.game.night === 9) return; if (e.by > 0) this.after(.6, () => { this.her('sigh', { gain: .7 }) }); else { if (this.monitor.at === 'cam.girl') this.show(4); this.her('gasp', { gain: .9 }); this.after(.55, () => this.her('no1')) } }
  on_night(e) { if (this.scare) { this.held = e; return } this.sleepOff(); const s = this.sound; this.film.fade = 1; s.quiet(.9); this.jobs = []; this.after(1.8, () => this.last && e.n > this.last ? this.done() : this.start()) }
  
  on_jump(e) { this['jump' + e.n](e) }
  jump1(e) {
    const s = this.sound, soft = this.options.soft; if (e.how === 'knocks') { s.play('knocks', { at: [4.62, 1.75, .5], gain: soft ? .35 : 2.6, rate: soft ? .72 : 1, wet: .7 }); this.jolt(1, 'landing', 1.4); this.after(4.6, () => { if (!this.game.doors.girl && !this.world.moving.girl) this.ajar('girl') }); return }
    this.slam = true;
  }
  /* her door drifts open on its own, only a hand's width */
  ajar(id) { this.sound.play('doorSlow', { at: DOOR[id], gain: .5 }); this.world.swing(id, .14, 3.6) }
  /* shake the view and make a lamp stutter, unless they asked for softer scares */
  jolt(k, lamp, sec) { if (this.options.soft) return; this.shake = k; this.flicker[lamp] = this.time + sec }

  cue_locked() { const s = this.sound; s.play('rattle', { at: DOOR.bathroom, gain: .9 }); if (this.game.night > 1 && !this.here.breath) { this.here.breath = true; this.after(1.1, () => s.play('scared', { at: [-1.4, 1.1, 2.7], gain: .8 })) } }
  cue_notYet() { if (this.monitor.at === 'cam.girl') this.show(4); if (!this.here.not) { this.here.not = true; this.her(['', 'awake1', 'hint2', 'hint3'][this.game.night] || 'awake1') } }
  cue_settled() { if (this.leading) { const p = this.player, H = this.world.you.hide; p.want = 1; this.after(.45, () => { this.leading = false; this.herAt = null; this.people.girl.show(false); H.delete('girl.head'); H.delete('girlcover.in'); H.add('girlcover.out') }); this.after(.8, () => { p.want = 0 }) } this.after(.8, () => { this.breathing = this.game.night === 1 ? .35 : .25 }); this.settling(0) }
  cue_inBed() {} cue_outOfBed() { this.sleepOff() } cue_tapeSeen() {}
  cue_listen(e) { this.asleep = true; const n = this.game.night; if (n === 10) return; this.ui.prompt('shut', ''); this.ui.prompt('up', ''); this.sleep = []; const at = (t, fn) => this.sleep.push(this.after(t, fn)); this['listen' + n] && this['listen' + n](at, this.sound, e.again) }
  cue_eyesOpen() { this.sleepOff(); this.ui.prompt('shut', 'Close your eyes'); this.ui.prompt('up', 'Get up') }
  sleepOff() { for (const j of this.sleep || []) this.cancel(j); this.sleep = []; this.asleep = false; for (const h of this.heard || []) h.stop(.5); this.heard = [] }
  hear(name, o) { const h = this.sound.play(name, o); (this.heard = this.heard || []).push(h); return h }

  listen1(at, s) { at(3, () => this.hear('creak2', { at: [2.2, -1, -1.5], gain: .5 })); at(8.5, () => this.hear('shoe2', { at: [2.4, .1, .4], gain: .85, low: 2400 })); at(12.5, () => this.hear('mattress', { at: [.2, .62, 8.9], gain: .5 })) }
  listen2(at, s) { at(4.2, () => this.hear('latch', { at: DOOR.girl, gain: .8 })); at(4.7, () => this.hear('doorSlow', { at: DOOR.girl, gain: 1.3 })); at(11.5, () => { for (let i = 0; i < 4; i++) this.hear('shoe' + i, { at: [4.2 - i * .7, .1, .5], gain: .9, low: 2600, after: i * .72 }) }); at(16.5, () => this.hear('otherOut', { at: [.52, 1.5, 6.6], gain: .55 })) }
  listen3(at, s) { const g = [6.9, .8, 1.3], m = [6.2, .9, 1.1], w = (t, id) => at(t, () => this.hear(id, { at: g, gain: 2.2 })), mum = (t, off, rate) => at(t, () => this.hear('got10', { at: m, gain: 1.7, low: 420, rate, offset: off, caption: false })); at(1, () => this.show(24)); at(1.2, () => this.hear('shoe1', { via: 'handset', gain: .5 })); at(2.2, () => this.hear('shoe3', { via: 'handset', gain: .55 })); at(4, () => this.hear('whoa3', { via: 'handset', gain: 1 })); at(6.6, () => this.hear('got10', { via: 'handset', gain: .5, rate: .92, caption: false, offset: .9 })); at(10, () => this.hear('whob3', { via: 'handset', gain: 1 })); at(13, () => this.hear('scared', { via: 'handset', gain: .7 })); at(17, () => this.hear('whoc3', { via: 'handset', gain: 1 })); at(20.5, () => { for (let i = 0; i < 6; i++) this.hear('shoe' + (i + 1), { at: [.55, .1, 1 + i * .75], gain: 1, low: 2600, after: i * .68 }) }); void w; void mum; void s }

  /* ---- every frame ---- */
  footstep() { const p = this.player, s = this.sound, r = p.room, soft = r === 'hall' ? p.x > .16 && p.x < .89 && p.z > .6 : r === 'corner' ? p.z > .16 && p.z < .89 && p.x > .93 : r === 'girl' ? Math.hypot((p.x - 6) / 1.1, p.z - .15) < .72 : false; s.play(s.any('bare', 10), { at: [p.x + Math.sin(p.yaw) * .2, .02, p.z + Math.cos(p.yaw) * .2], gain: soft ? .55 : .85, low: soft ? 1500 : 0, rate: rnd(.92, 1.0), caption: false }); if (this.game.night === 4 && r === 'hall') { const l = this.left = !this.left, a = p.yaw + (l ? -.07 : .07); this.props.powder.print(p.x + Math.cos(p.yaw) * (l ? -.075 : .075), p.z - Math.sin(p.yaw) * (l ? -.075 : .075), a, l) } if (Math.random() < .07) s.play(s.any('creak', 3), { at: [p.x, 0, p.z], gain: .35, rate: rnd(.9, 1.05), caption: false }); this.tail() }
  /* slippers, a little behind yours, that stop a little after you do */
  tail() { const t = this.follow; if (!t || this.time < t.from) return; const p = this.player; t.trail.push([p.x, p.z]); if (t.trail.length > 6) { const [x, z] = t.trail.shift(); this.after(rnd(.28, .4), () => this.sound.play(this.sound.any('shoe', 7), { at: [x, .05, z], gain: .62, low: 2200, caption: !t.said })); t.said = true; if (++t.n > 9) this.follow = null } }
  /* which set of scenes is running: the night, or the morning in between */
  get part() { return this.daytime ? 'Day' : this.game.night }
  entered(room, from) {
    const k = 'enter' + this.part; this[k] && this[k](room, from); if (this.daytime) return;
    const n = this.game.night, s = this.sound, H = this.here; if (room === 'girl') { H.girl = true; if (n === 1 && !H.held) { H.held = true; this.breathing = 0 } }
    if (room === 'hall' && from === 'corner' && H.girl) { this.do('leave', 'girl'); H.girl = false; if (n === 2 && !H.bath && this.game.f.settled) { H.bath = true; this.after(.5, () => { s.play('doorShut', { at: DOOR.bathroom, gain: .9 }); this.after(1.75, () => s.play('latch', { at: DOOR.bathroom, gain: .9, caption: false })) }) } if (n === 1 && this.game.f.settled && !H.odd) { H.odd = true; this.after(1.6, () => s.play('creak1', { at: [.4, 0, 7.4], gain: 1.1 })); this.after(2.5, () => s.play('covers1', { at: [1.2, .6, 8.4], gain: .7 })) } if (n === 3 && this.game.f.settled && !H.followed) { H.followed = true; this.follow = { from: this.time, trail: [], n: 0 } } }
    if (room === 'corner' && from === 'hall' && n === 2 && !H.creak) { H.creak = true; s.play('creak1', { at: [2.25, -.6, -.9], gain: .9 }) }
  }
  step(dt) {
    this.time += dt; const g = this.game, p = this.player, w = this.world, s = this.sound, m = this.monitor; for (const j of this.jobs.filter(j => j.at <= this.time)) { this.jobs = this.jobs.filter(x => x !== j); j.fn() }
    this.handle(g.step(dt, { eyesShut: p.shut && (g.night === 8 || this.bedded && g.phase === 'bed' && !p.path), room: p.room, moving: p.moving, abed: !this.up })); const r = p.room; if (r && r !== this.room) { const from = this.room; this.room = r; if (this.up) this.entered(r, from) }
    if (this.slam && r === 'girl' && p.x > 5.45) { this.slam = false; const soft = this.options.soft; w.swing('girl', 0, soft ? .8 : .13); s.play(soft ? 'thud' : 'slam', { at: DOOR.girl, gain: soft ? .6 : 2.4, after: soft ? .7 : .06 }); this.jolt(1, 'nightlight', 1.9); this.do('shut', 'girl') }
    if (this.kneel === 'down' && (Math.abs(p.keys.f) + Math.abs(p.keys.s) > .3)) this.standUp(); { const k = this.part; this['step' + k] && this.up && this['step' + k](dt); this['always' + k] && m.on && this['always' + k](dt); this['bed' + k] && !this.up && this['bed' + k](dt) } this.props.soak();
    const rate = g.night === 1 && this.breathing === 0 ? 0 : 1, br = this.breathing * .011; this.br = (this.br ?? 0) + (br - (this.br ?? 0)) * Math.min(1, dt * 1.5); w.you.breath = this.br * Math.sin(this.time * 1.9) * rate;
    w.flick.bathroom = !this.options.soft && this.time % 7.3 < .5 && Math.random() < .5 ? .72 : .97 + .03 * Math.sin(this.time * 61); for (const id of ['hall', 'landing', 'nightlight']) { const f = this.flicker[id] > this.time; w.flick[id] = f ? (Math.random() < .55 ? .04 : .8) : id === 'nightlight' ? 1 : .985 + .015 * Math.sin(this.time * 47 + id.length) }
    if (this.ticking && (this.tick = (this.tick || 0) + dt) >= 1) { this.tick -= 1; s.play(s.any('tick', 5), { at: [2.6, -.6, -1.8], gain: this.asleep ? 1.1 : .7, caption: false, wet: 1.4 }) }
    if (this.time > this.next) { this.next = this.time + rnd(24, 60); if (this.up || this.asleep) s.play(s.any('creak', 3), { at: [rnd(.2, 4), rnd(0, 1) > .5 ? 2.4 : -.3, rnd(.4, 6)], gain: rnd(.25, .5), rate: rnd(.85, 1), caption: false }) }
    /* the hum: only ever out of the handset, louder the nearer you are to its camera */
    if (m.on && !m.tape && this.up && g.night > 1 && g.night !== 8 && g.night !== 10) { const k = Math.max(0, 1 - ((m.tear || {}).d ?? 9) / 5.2); if (k > .05 && this.time > (this.nextHum || 0)) { const h = 'hum' + (Math.random() < .5 ? 0 : 1); s.play(h, { via: 'handset', gain: .15 + .6 * k }); this.nextHum = this.time + 5.5 + 6 * (1 - k) + rnd(0, 2) } }
    if (this.dawn !== null && this.dawn !== undefined) { this.dawn += dt; this.film.flash = Math.min(1, (this.dawn / 3) ** 2) } this.shake = Math.max(0, (this.shake || 0) - dt * 2.2); this.dimmed = (this.dimmed || 0) + ((this.dim || 0) - (this.dimmed || 0)) * Math.min(1, dt * 7);
  }
}
Director.Tape = Tape; Director.HIDDEN = HIDDEN; root.Director = Director;
})(globalThis);
