/* Nights 4 to 10, one after another. The director runs them; this is what happens in each. SPOILERS. */
(root => {
const D = Math.PI / 180, rnd = (a, b) => a + Math.random() * (b - a), GIRL = [7.16, .72, 1.45], PHONE = [.56, .82, .17], MUM5 = [.87, 2.6], ramp = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));
const stamp = m => { m = Math.floor(m) % 1440; return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0') };
/* where something is at time t, along [time, x, z] */
const along = (path, t) => { let i = path.findIndex(p => p[0] > t); if (i < 0) i = path.length; const a = path[Math.max(0, i - 1)], b = path[Math.min(path.length - 1, i)], k = b[0] > a[0] ? ramp(t, a[0], b[0]) : 0; return [a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k] };

/* under the new bed: [seconds of eyes shut in all, name, what's heard] */
const LAST = [[19, 'step1', s => { for (let i = 0; i < 5; i++) s.play('shoe' + i, { at: [2.0 - i * .22, .05, 6.4 + i * .42], gain: 1.1, after: i * .66, caption: !i }) }], [24.5, 'sits', s => s.play('mattress', { at: [.4, .62, 8.7], gain: 1.2 })], [26, 'cloth', s => s.play('covers0', { at: [.3, .7, 8.9], gain: .8 })], [28.5, 'got', s => { s.say('got10', { at: [.3, .75, 8.95], gain: 1.7 }) }], [36, 'calm', s => s.play('sigh', { via: 'handset', gain: .7 })]];
const newHouse = () => World.view({ ir: 1, hide: new Set([...Director.HIDDEN, 'pic.talldraw', 'pic.last']), show: new Set(['boxes']), lamps: { nightlight: .7, landing: .3 }, doors: { girl: .12 } });
/* what colour each lamp's layer turns when it's daylight */
const DAY = { moon: [95, 74, 47], landing: [3.4, 3.2, 2.8], hall: [2.7, 2.6, 2.35], bathroom: [1.5, 1.6, 1.7], girlLamp: [1.7, 1.55, 1.3], shade: [.16, .15, .13] };
Object.assign(Director.prototype, {
  /* ---- 4: powder ---- */
  night4() {
    const s = this.sound, w = this.world, P = this.props, C = P.cloth, h = (n, g = 1, o) => () => s.play(n, { via: 'handset', gain: g, ...o }), foot = (t, g) => [t, () => s.play(s.any('bare', 10), { via: 'handset', gain: g, low: 900 })]; for (const g of ['powder', 'blanket', 'under']) w.you.hide.delete(g); P.night4();
    const path = [[0, 6.42, 1.0], [7.2, 6.38, .95], [9.4, 6.0, .62], [12.2, 5.2, .5], [15.4, 4.3, .5], [17, 3.2, .5]], hand = t => { const [x, z] = along(path, t); return [x + .46, .80 + .42 * ramp(t, 4.2, 7), z + .20 * ramp(t, 6, 8) - .1] }; let was = 0; C.lay(7.12, .74, .62, .2).who(2);
    this.tapeOf({
      label: 'LAST NIGHT', length: 21, at: (t, me) => {
        const v = w.cam; this.monitor.clock = '03:19:' + String(8 + Math.floor(t)).padStart(2, '0'); v.doors.girl = 1; v.breath = .009 * Math.sin(t * 1.8); me.tear = t < 15.2 ? along(path, t) : null; me.signal = 1 - .3 * Math.exp(-(((t - 3.2) / .25) ** 2));
        if (t > 3.6 && t < 16.6) C.grip(...hand(t)); if (t >= 16.6) C.hide(); if (t > was) C.step(t - was); was = t;
      },
      marks: [[.6, h('hum1', .7)], [4.4, h('covers1', .8)], [5.6, h('hum0', .6)], [7, h('covers0', .6)], foot(8.6, .7), foot(9.6, .65), foot(10.6, .6), foot(11.6, .5), foot(12.6, .4), [12, h('hum0', .35)], foot(13.6, .3), foot(14.6, .2)],
      onScreen: t => t > 5, onSeen: () => this.do('tape'), onOver: () => this.live()
    });
    this.after(5, () => this.ui.prompt('up', 'Get up'));
  },
  up4() { this.props.cloth.hide(); this.props.cloth.who(3) },
  step4(dt) {
    const C = this.props.cloth, p = this.player, f = this.game.f; if (!f.blanket) return; if (!f.gave) { const s = Math.sin(p.yaw), c = Math.cos(p.yaw), low = this.kneel ? .4 : 1, q = [p.x - c * .30 + s * .56, Math.max(.2, p.y - .15 * low), p.z + s * .30 + c * .56]; C.pins.size ? C.grip(...q) : C.hang(...q) } C.step(dt);
  },
  things4(out) {
    const f = this.game.f; if (this.kneel) { out.length = 0; if (!f.blanket && this.kneel === 'down') out.push({ id: 'blanket', at: [.30, .05, 8.66], reach: 3, wide: 1.2, label: 'Take it', tap: () => this.do('takeBlanket') }); return }
    out.push({ id: 'under', at: [.96, .2, 8.5], reach: 1.9, wide: .72, label: 'Look under the bed', tap: () => this.lookUnder() }); if (f.blanket && !f.gave) { const i = out.findIndex(t => t.id === 'her'); if (i >= 0) out.splice(i, 1); out.push({ id: 'give', at: GIRL, reach: 1.75, wide: .55, label: 'Give it back', hold: 1.1, do: () => this.do('giveBlanket') }) }
  },
  /* down on the floor, looking along it: never up at the slats */
  lookUnder() {
    const p = this.player, s = this.sound; if (p.path) return; this.kneel = 'going'; p.frozen = true; this.monitor.want = 0; this.monitor.lamp = 5; this.monitor.into = [.80, .27, 8.62]; s.play('covers0', { gain: .3, caption: false }); p.act([[.75, { x: 1.34, z: 8.62, y: 1.0, yaw: -92 * D, pitch: -.6 }], [.95, { x: 1.24, y: .25, pitch: -.40, roll: .08, yaw: -92 * D }]], () => { this.kneel = 'down'; this.do('lookUnder'); if (this.game.f.blanket) this.after(2.5, () => this.standUp()) }); this.after(1.1, () => s.play('creak1', { at: [1.3, 0, 8.6], gain: .4, caption: false }));
  },
  standUp() { const p = this.player; if (this.kneel !== 'down' || p.path) return; this.kneel = 'going'; this.monitor.lamp = 1; this.monitor.into = null; p.act([[.8, { y: 1.0, pitch: -.3, roll: 0, x: 1.36 }], [.75, { y: Player.EYE, pitch: 0 }]], () => { this.kneel = false; p.frozen = false }) },
  cue_hollow() { this.sound.play('otherIn', { at: [.25, .1, 8.9], gain: .25, caption: false }) },
  cue_blanket() { this.world.you.hide.add('blanket'); this.sound.play('covers1', { gain: .7 }); this.after(.5, () => this.standUp()) },
  cue_gaveBlanket() { const C = this.props.cloth; C.lay(7.14, .92, .62, .15); this.sound.play('covers0', { at: GIRL, gain: .6 }) },
  listen4(at, s) { let t = 2.2, z = 1.3; for (let i = 0; i < 13; i++) { const q = z, k = i % 4; at(t, () => this.hear('sweep' + k, { at: [.6, .05, q], gain: 1.5, rate: rnd(.8, .92), low: 5200 })); if (i % 3 === 2) at(t + .75, () => this.hear(s.any('shoe', 7), { at: [.6, .05, q + .3], gain: .7, low: 2200, caption: false })); t += rnd(1.05, 1.35); z += .34 } at(t + .8, () => this.hear('scared', { at: [.52, 1.2, 5.9], gain: .9 })) },

  /* ---- 5: the helpline ---- */
  night5() {
    const w = this.world, m = this.people.mother; w.stretch('z', 34.3); this.monitor.place('cam.hall'); m.pose('press').place(...MUM5, -90).show(true); this.props.lamp.setEnabled(false); this.near5 = 0;
    this.after(1.4, () => this.show(6)); this.after(4, () => this.ui.prompt('up', 'Get up'));
  },
  enter5(room, from) {
    const s = this.sound, H = this.here, lamp = this.props.lamp; if (room === 'girl') this.world.stretch('z', 1); if (room !== 'hall') return; if (from === 'bedroom') this.show(6);
    if (!H.rang) { H.rang = true; const ring = () => { lamp.setEnabled(true); s.play('ring', { at: PHONE, gain: 2.4, wet: 1.3 }) }; this.after(1.2, ring); this.after(4.6, ring) }
  },
  step5(dt) {
    const p = this.player, s = this.sound, H = this.here, f = this.game.f, d = Math.hypot(p.x - MUM5[0], p.z - MUM5[1]), inside = p.room === 'hall'; if (f.bumped && !H.dropped) return;
    const want = !inside || f.bumped || d > 3.6 ? 0 : d < .92 ? 0 : ramp(d, 3.6, 1.5) * (f.past && d < 1.7 ? .35 : 1); this.near5 += (want - this.near5) * Math.min(1, dt * (want < this.near5 ? 9 : 2.2)); if (inside && !f.bumped && !this.gasping) this.gasping = s.play('scared', { at: [MUM5[0], 1.42, MUM5[1]], gain: 0, loop: true, caption: false }); if (this.gasping) { this.gasping.gain(this.near5 * 1.5, .15); if (!inside || f.bumped) { this.gasping.stop(.2); this.gasping = null } } if (this.near5 > .3 && !H.said) { H.said = true; s.caption('scared', 'room') }
    if (inside && d < .46 && p.moving) this.do('bump'); else if (inside && H.above && p.z < MUM5[1] - .42) this.do('pass'); if (inside && p.z > MUM5[1] + .42) H.above = true;
    if (this.call && Math.hypot(p.x - PHONE[0], p.z - PHONE[2]) > 1.25) this.hangUp();
  },
  things5(out) { this.phoneThing(out) },
  phoneThing(out) { if (this.props.lamp.isEnabled() && !this.call && !this.game.f.phone) out.push({ id: 'phone', at: PHONE, reach: 1.25, wide: .6, label: 'Pick it up', tap: () => { const s = this.sound; s.play('lift', { at: PHONE, gain: .8, caption: false }); this.world.you.hide.add('phone'); this.monitor.want = 0; this.after(.7, () => this.do('liftPhone')) } }) },
  hangUp() { if (!this.call) return; this.call.stop(.05); this.call = null; this.cancel(this.hang); this.world.you.hide.delete('phone'); this.props.lamp.setEnabled(false); this.sound.play('lift', { at: PHONE, gain: .7, rate: .85, caption: false }) },
  cue_holdsBreath() { this.after(2.2, () => this.sound.play('otherOut', { at: [MUM5[0], 1.4, MUM5[1]], gain: .8 })) },
  cue_phoneDrops() { const s = this.sound; this.here.dropped = true; this.near5 = 0; if (this.gasping) { this.gasping.stop(.03); this.gasping = null } s.play('drop', { at: [.8, .1, MUM5[1] + .1], gain: 1.5 }); this.jolt(.35, 'hall', .5); this.after(.75, () => s.play('sob', { at: [MUM5[0], 1.35, MUM5[1]], gain: 1.6 })) },
  listen5(at, s) { const c = [.95, .55, MUM5[1]]; at(3.4, () => this.hear('creak1', { at: [.9, 0, MUM5[1]], gain: .9 })); at(5, () => this.hear('slide', { at: [.98, .9, MUM5[1]], gain: 3.4 })); at(8.2, () => this.hear('sob', { at: c, gain: 2.6 })); at(10.6, () => this.hear('cry0', { at: c, gain: 2.8 })); at(13.4, () => this.hear('cry1', { at: c, gain: 3 })); at(16.4, () => this.hear('cry0', { at: c, gain: 2.4, rate: .94, caption: false })); at(19, () => this.hear('cry1', { at: c, gain: 2, rate: .97, caption: false })); at(21.8, () => this.hear('otherOut', { at: c, gain: 1.6, caption: false })) },

  /* ---- 6: the bathroom ---- */
  night6() {
    const s = this.sound, w = this.world, P = this.people, M = P.mother, G = P.girl, H = w.you.hide, h = (n, g = 1, o) => () => s.play(n, { via: 'handset', gain: g, ...o }), small = (t, g = .5) => [t, () => s.play(s.any('bare', 10), { via: 'handset', gain: g, rate: 1.3, caption: false })];
    H.add('girl.head').add('girlcover.in').add('bathcurtain').delete('girlcover.out'); this.props.curtain.mesh.setEnabled(true); w.you.lamps.bathroom = 1; w.you.doors.bathroom = .13; this.herAt = [-.75, 1.0, 3.5]; this.herFrom = 0; this.mirror = this.mirror || mirrorAt(w, -.97, -.53, 1.18, 1.82, 4.3165); this.paper = this.paper || w.paper('off the mirror', 'back', 'family'); this.paper.setEnabled(false); this.warm(['mother', 'press', 'bath', 'bathlook'], ['girl', 'stand', 'shush', 'walk0', 'walk1', 'walk2', 'walk3', 'walk4', 'walk5', 'walk6', 'walk7']);
    const you = [[0, .35, 5.7], [1.5, .35, 5.15], [9, .33, 3.7], [12.5, .32, 2.7], [16, .35, 1.6], [18.5, .45, .75]], her = [[22.4, .46, .75], [27, .44, 2.12]]; M.pose('press').place(...MUM5, -90); this.monitor.place('cam.hall');
    const tape = this.tapeOf({
      label: 'LAST NIGHT', length: 35, at: (t, me) => {
        const v = w.cam; v.stretch = { x: 1, z: 34.3 }; v.lamps = { hall: .7, landing: .8, nightlight: 1 }; this.monitor.clock = '03:31:' + String(4 + Math.floor(t)).padStart(2, '0'); const cut = t > 31.4; M.show(!cut); G.show(t > 22.4 && !cut); v.doors.bathroom = cut ? Math.max(0, .55 - (t - 31.4) * .55) : 0;
        me.tear = t < 18.8 ? along(you, t) : null; me.signal = 1 - ramp(t, 15.6, 17.8) + ramp(t, 20, 20.8) - .9 * Math.exp(-(((t - 31.4) / .16) ** 2)); if (t > 22.4) { const [x, z] = along(her, t), turn_ = ramp(t, 28.2, 29.4); G.place(x, z, 180 * turn_ * turn_ * (3 - 2 * turn_)); t < 27 ? G.walk((t - 22.4) * 1.05) : G.pose('stand') }
      },
      marks: [[.4, h('scared', .8)], [2.8, h('scared', .7, { caption: false })], [5.2, h('hum0', .3)], [5.4, h('scared', .7, { caption: false })], [7.9, h('scared', .8, { caption: false })], [9.6, h('hum1', .6)], [13.6, h('hum2', .9)], [20.9, h('otherOut', .9)], small(23, .35), small(23.7), small(24.4), small(25.1), small(25.8), small(26.5), [27.3, h('sob', .5)], [31.5, h('doorShut', .8, { rate: 1.05 })]],
      onScreen: t => t > 6, onSeen: () => this.do('tape'), onOver: () => this.live()
    }); void tape; this.after(9, () => this.ui.prompt('up', 'Get up'));
  },
  live6() { const P = this.people; P.girl.show(false); this.monitor.place('cam.bathroom'); P.mother.pose('bath').place(-1.86, 2.68, 90).show(true); P.mother.y = .16 },
  up6() { this.live6(); this.after(6, () => this.callsOut('hello1')) },
  /* once you've seen her she has a finger to her lips, and she means it */
  callsOut(name) { if (this.herAt && !this.game.f.led && !this.people.girl.on) this.her(name) },
  enter6(room, from) {
    const H = this.here, f = this.game.f; if (room === 'hall' && from === 'bedroom' && !H.peek) { H.peek = true; this.show(7) } if (room === 'girl' && !f.led && !H.gone) { H.gone = true; this.after(3.2, () => this.callsOut('awake1')) }
    if (room === 'bathroom') { H.bath = H.bath || this.time; if (!this.ui.raised) this.monitor.want = 0 } if (from === 'bathroom') this.do('leave', 'bathroom');
  },
  step6(dt) {
    const p = this.player, s = this.sound, w = this.world, f = this.game.f, H = this.here, G = this.people.girl, inside = p.room === 'bathroom', near = inside && p.z < 3.62 && p.x < -.35; if (this.pulling !== undefined && w.you.pull < 1) w.you.pull = Math.min(1, w.you.pull + dt / .55); this.pulled = w.you.pull; this.props.curtain.set(w.you.pull, this.time);
    /* behind the curtain: breathing, that stops when you come close */
    const want = f.curtain || f.out || !['bathroom', 'hall'].includes(p.room) ? 0 : near ? .12 : 1; this.hid = (this.hid || 0) + (want - (this.hid || 0)) * Math.min(1, dt * (want < (this.hid || 0) ? 7 : 1.4)); if (!this.gasping && want) this.gasping = s.play('scared', { at: [-1.7, .9, 2.7], gain: 0, loop: true, caption: false }); if (this.gasping) { this.gasping.gain(this.hid * 1.25, .15); if (!want && this.hid < .02) { this.gasping.stop(.1); this.gasping = null } } if (inside && !H.said) { H.said = true; s.caption('scared', 'room') }
    if (inside && !G.on && !f.led && (f.peeled || f.curtain && this.time > H.pulledAt + 2.5 || this.time > H.bath + 7) && p.x < -.42) { const a = Math.atan2(-.32 - p.x, 3.22 - p.z) - p.yaw; if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) > 1.05) { G.pose('shush').place(-.32, 3.22, -80).show(true); this.herAt = [-.32, 1.0, 3.22] } }
    if (G.on && !this.leading) { const a = Math.atan2(p.x - G.x, p.z - G.z), d = Math.atan2(Math.sin(a - G.yaw), Math.cos(a - G.yaw)); G.yaw += d * Math.min(1, dt * 1.6); if (Math.hypot(p.x - G.x, p.z - G.z) < .44 && p.moving) this.do('leadGirl') }
    if (this.leading) this.lead(dt); if (this.paperFall !== undefined && this.paperFall < 1) { const t = this.paperFall = Math.min(1, this.paperFall + dt / 1.05), q = this.paper; q.position.set(-.75 + .05 * Math.sin(t * 5), 1.50 - (1.50 - .853) * t * t, 4.285 - .20 * Math.sin(t * Math.PI / 2)); q.rotation.set(-Math.PI / 2 * t, Math.PI, .10 * Math.sin(t * 7) * (1 - t) - .12 * t) }
  },
  things6(out) {
    const f = this.game.f, G = this.people.girl; if (!f.peeled) out.push({ id: 'mirror', at: [-.75, 1.52, 4.28], reach: 1.15, wide: .5, label: 'Peel it off', hold: 1.1, do: () => this.do('peel') }); if (!f.curtain && !f.out) out.push({ id: 'curtain', at: [-1.2, 1.35, 3.08], reach: 1.0, wide: .6, label: 'Pull it back', hold: .7, do: () => this.do('curtain') }); if (f.curtain) out.push({ id: 'bath', at: [-1.4, .5, 2.7], reach: 1.3, wide: .5, label: 'Touch it', tap: () => { this.sound.play('covers1', { at: [-1.4, .4, 2.7], gain: .3, caption: false }); this.ui.caption('[Still warm]', '', 2.6) } });
    if (G.on && !this.leading) out.push({ id: 'lead', at: [G.x, .85, G.z], reach: 1.5, wide: .55, short: true, label: 'Take her hand', tap: () => this.do('leadGirl') }); if (this.leading) out.push({ id: 'her', at: GIRL, reach: 1.75, wide: .55, label: 'Tuck her in', hold: 2.4, during: k => this.settling(k), do: () => this.do('settle') });
  },
  cue_mirror() { const w = this.world, s = this.sound; s.play('peel', { at: [-.75, 1.5, 4.28], gain: .9 }); w.you.hide.add('pic.mirror'); this.mirror.show(true); this.paper.setEnabled(true); this.paperFall = 0; if (!this.game.f.led && !this.people.girl.on) { this.people.girl.pose('shush').place(-.32, 3.22, -80).show(true); this.herAt = [-.32, 1.0, 3.22] } },
  cue_warmBath() { this.pulling = 1; this.here.pulledAt = this.time; this.sound.play('rings', { at: [-1.2, 1.9, 3.08], gain: 1.2 }) },
  cue_takesHand() { this.leading = true; this.stride = 0; this.trail = []; this.sound.play('covers1', { at: [this.people.girl.x, .8, this.people.girl.z], gain: .3, caption: false }) },
  /* she walks beside you, a little in front, holding on */
  lead(dt) {
    const p = this.player, G = this.people.girl, S = this.world.space, s = Math.sin(p.yaw), c = Math.cos(p.yaw); const spot = [[.92, -.24], [.92, .24], [1.0, 0], [.6, -.24], [.6, .24]].find(([f, r]) => { const x = s * f + c * r, z = c * f - s * r; return S.sees(p.x, p.z, p.x + x * 1.22, p.z + z * 1.22) }) || [.3, 0]; let tx = p.x + s * spot[0] + c * spot[1], tz = p.z + c * spot[0] - s * spot[1]; const T = this.trail; if (!T.length || Math.hypot(T.at(-1)[0] - p.x, T.at(-1)[1] - p.z) > .15) { T.push([p.x, p.z]); if (T.length > 30) T.shift() }
    if (!S.sees(G.x, G.z, tx, tz)) { const q = [...T].reverse().find(q => S.sees(G.x, G.z, ...q)) || [p.x, p.z]; tx = q[0]; tz = q[1] }
    const dx = tx - G.x, dz = tz - G.z, d = Math.hypot(dx, dz), v = d < .05 ? 0 : Math.min(d * 7, p.moving ? 2.7 : 1.1), q = S.walk(G.x, G.z, d ? dx / d * v * dt : 0, d ? dz / d * v * dt : 0, .13), went = Math.hypot(q[0] - G.x, q[1] - G.z), face = went / dt > .25 ? Math.atan2(q[0] - G.x, q[1] - G.z) : p.yaw, a = Math.atan2(Math.sin(face - G.yaw), Math.cos(face - G.yaw)); G.yaw += a * Math.min(1, dt * 6); G.x = q[0]; G.z = q[1]; G.room = S.room(G.x, G.z) || G.room; const was = Math.floor(this.stride * 2); if (went / dt > .12) this.stride += went / .78; else { const rest = Math.round(this.stride * 2 - .5) / 2 + .25; this.stride += (rest - this.stride) * Math.min(1, dt * 5) } if (Math.floor(this.stride * 2) !== was) this.sound.play(this.sound.any('bare', 10), { at: [G.x, .02, G.z], gain: .4, rate: 1.3, caption: false }); G.walk(this.stride); this.herAt = [G.x, 1.0, G.z];
  },
  /* leaving the bathroom: the picture comes back */
  jump2() {
    const m = this.monitor, M = this.people.mother, s = this.sound, soft = this.options.soft; m.clear = m.time + 4.2; m.want = 1; m.nearer = 1; this.ui.prompt('monitor', ''); if (soft) { M.pose('bathlook'); this.after(.5, () => s.play('gasp', { via: 'handset', gain: .5 })) }
    else { M.pose('bath'); this.after(1.25, () => { this.snap = 0; s.play('gasp', { via: 'handset', gain: 3 }); s.play('slam', { via: 'handset', gain: 1.1, rate: .7, caption: false }); s.play('tear', { via: 'handset', gain: 1.3 }).stop(.5); this.jolt(1, 'hall', 1.2); const go = () => { this.snap = Math.min(1, this.snap + .34); M.pose('bath', 'bathlook', this.snap); if (this.snap < 1) this.after(.02, go) }; go(); this.after(.14, () => { m.lurch([-1.83, .74, 2.68], .21); this.shake = 1 }); this.after(.95, () => { m.broken = 1; m.place('cam.bathroom'); this.after(.35, () => { m.broken = 0 }) }) }) }
    this.after(4, () => { m.nearer = 0; m.want = this.ui.raised ? 1 : 0; m.broken = 1; this.after(1.2, () => { M.show(false); m.broken = 0 }) });
  },
  listen6(at, s) { let t; at(2.4, () => this.hear('creak0', { at: [-.4, 0, 3.3], gain: .8, caption: false })); at(3.6, () => { t = this.hear('taps', { at: [-.8, .7, 2.6], gain: 4.5, loop: true, fade: .5 }) }); at(12.6, () => t && t.stop(.35)); at(12.8, () => this.hear('latch', { at: [-.8, .7, 2.6], gain: 1.2, rate: .7, caption: false })); at(18.2, () => this.hear('creak1', { at: [.5, 0, 6.0], gain: 1 })); for (let i = 0; i < 4; i++) at(19.4 + i * 2.35, () => this.hear('scared', { at: [.52, 1.45, 6.25], gain: 1.3, caption: !i, rate: .95 })) },

  /* ---- 7: three hours. Nothing happens tonight ---- */
  sleeper(x = .16, turn = 0, breath = 0) { const M = this.people.mother; M.pose('sleep').place(x, 8.50, 180).show(true); M.y = .60; this.props.covers.set(x, turn, breath); this.monitor.unseen = ['quilt'] },
  night7() {
    const s = this.sound, w = this.world, P = this.people, T = P.tall, m = this.monitor, h = (n, g = 1, o) => () => s.play(n, { via: 'handset', gain: g, ...o }), X = 1.24, Z = 8.62, START = 23 * 60 + 49, FAST = 400 / 60, IN = 3, SLOW = 29.7, END = 43.5; m.place('cam.bedroom'); m.dark = 1; let turn = 0, turned = 0, x = .16; this.warm(['tall', 'stand', 'swayL', 'swayR', 'left', 'right', 'bend', 'fold0', 'fold1', 'fold2']);
    /* what the tall one does once the tape slows down: [when, pose, x, how low] */
    const FOLD = [[SLOW, 'stand', X, 2.1], [SLOW + 2.6, 'stand', X, 2.1], [SLOW + 4.4, 'right', X, 2.1], [SLOW + 6.6, 'right', X, 2.1], [SLOW + 7.6, 'stand', X, 2.1], [SLOW + 9.2, 'bend', X, 1.7], [SLOW + 10.4, 'fold0', X - .06, 1.2], [SLOW + 11.4, 'fold1', X - .18, .8], [SLOW + 12.3, 'fold2', X - .34, .5], [SLOW + 13.4, 'fold2', .30, .42]];
    this.tapeOf({
      label: 'LAST NIGHT', length: END, at: (t, me) => {
        const v = w.cam, fast = Math.min(t, SLOW), min = START + fast * FAST, slow = t > SLOW; v.lamps = { moon: .35 + .65 * Math.max(0, Math.sin(fast * .11 + .4)), nightlight: 1, landing: .6 }; v.doors.bedroom = .1; v.hide.add('quilt'); m.clock = slow ? '03:07:' + String(Math.floor(t - SLOW)).padStart(2, '0') : stamp(min) + ' x400';
        const n = Math.floor(fast / 4.3); if (n !== turned) { turned = n; turn = n * 1.7; x = .16 + .07 * Math.sin(n * 2.3) } this.sleeper(x, turn + (slow ? 0 : .10 * Math.sin(t * 5)), Math.sin(t * (slow ? 1.5 : 17)));
        const here = t > IN && t < SLOW + 13.1; T.show(here); me.tear = null; me.signal = 1 - .85 * Math.exp(-(((t - IN) / .16) ** 2)) - .55 * Math.exp(-(((t - SLOW) / .22) ** 2)) - ramp(t, END - .7, END - .2); if (!here) return;
        if (!slow) { const k = .5 + .5 * Math.sin(t * 6.1 + 1.1 * Math.sin(t * 1.7)); T.pose('swayL', 'swayR', k).place(X + .012 * Math.sin(t * 13), Z, -90 + 2 * Math.sin(t * 2.9)); me.tear = [T.x, T.z, true, 2.15]; return }
        const i = Math.max(0, FOLD.findIndex(q => q[0] > t) - 1), a = FOLD[i], b = FOLD[i + 1], k0 = ramp(t, a[0], b[0]), k = k0 * k0 * (3 - 2 * k0); T.pose(a[1], b[1], k).place(a[2] + (b[2] - a[2]) * k, Z, -90); me.tear = [T.x, T.z, true, a[3] + (b[3] - a[3]) * k];
      },
      marks: [[IN + .1, h('hum1', .25, { rate: 2.2, caption: false })], [8, h('covers0', .3, { rate: 2, caption: false })], [12, h('hum0', .25, { rate: 2.4, caption: false })], [20, h('hum1', .3, { rate: 2.2, caption: false })], [SLOW + .3, h('asleepOut', .5)], [SLOW + 1.4, h('hum2', .8)], [SLOW + 4.2, h('asleepOut', .5, { caption: false })], [SLOW + 8.4, h('hum0', .7)], [SLOW + 9.4, h('creak1', .8)], [SLOW + 11.2, h('covers0', .7, { rate: .8 })], [SLOW + 12.6, h('creak2', .5)]],
      onScreen: t => t > IN + 3, onSeen: () => this.do('tape'), onOver: () => { this.live(); if (!this.up) { this.do('lieDown'); this.ui.prompt('shut', 'Close your eyes'); this.after(3.5, () => { if (!this.ui.raised) m.want = 0 }) } }
    }); this.after(9, () => this.ui.prompt('up', 'Get up'));
  },
  live7() { this.people.tall.show(false); this.sleeper(.16, 2) },
  always7() { if (!this.monitor.tape && this.monitor.up > .05) this.sleeper(.16, 2, Math.sin(this.time * 1.5)) },
  /* somebody above you, awake. Every time you look, it starts again from nearer */
  listen7(at, s, again) {
    const k = Math.min(3, again || 0), near = [[.34, .72, 8.98], [.52, .60, 8.92], [.66, .30, 8.86], [.52, .22, 8.90]][k], g = [1.5, 2.0, 2.5, 2.7][k], b = (t, n, v = 1, rate = 1, caption = true) => at(t, () => this.hear(n, { at: near, gain: g * v, rate, caption })); let h;
    at(1.3, () => { h = this.hear('scared', { at: near, gain: g * .9, loop: true, fade: .6 }) }); at(3.6, () => this.hear('mattress', { at: [near[0], .62, near[2] - .2], gain: 1.1 + .3 * k })); at(6.4, () => this.hear('covers0', { at: [.9, .45, 8.7], gain: .9 + .4 * k, rate: .8 })); if (k > 0) at(7.4, () => this.hear('creak1', { at: [1.15, .02, 8.8], gain: .9 })); at(8.4, () => h && h.stop(.9));
    b(9.6, 'otherIn', .9, 1); b(11.0, 'otherOut', .9, 1); b(13.0, 'otherIn', .8, .93, false); b(14.6, 'otherOut', .8, .93, false); at(15.6, () => this.hear('mattress', { at: [.3, .62, 9.0], gain: .8, rate: .9 })); b(16.6, 'asleepIn', .8, 1, false); b(18.3, 'asleepOut', .8); b(20.6, 'asleepIn', .7, .96, false); b(22.4, 'asleepOut', .7, .96, false)
  },

  /* ---- 8: the house stops pretending ---- */
  night8() {
    const w = this.world, m = this.monitor; Object.assign(this.here, { loops: 0, near: 0, rang: 0, tries: 0 }); this.panes = this.panes || { bathroom: doorway(w, 'bathroom'), bedroom: doorway(w, 'bedroom') }; m.place('cam.bedroom'); m.dark = 1; this.sleeper(.16, 1); this.warm(['girl', 'wave0', 'wave1']); this.nextCall = 9; this.after(1.2, () => this.show(5)); this.after(2.6, () => this.her('hello1')); this.after(4, () => this.ui.prompt('up', 'Get up')); void this.props.clocks; void this.props.snow; void this.props.across;
  },
  always8() { if (this.monitor.up > .05) this.sleeper(.16, 1, Math.sin(this.time * 1.5)) },
  up8() { const A = this.props.across, G = this.people.girl; A.show(true).draw(0, 0); this.world.you.hide.add('sky.bed'); G.lamp = A.light; G.pose('wave0').place(...A.spot, 90).show(true); G.y = .30; this.here.waving = 0; this.here.waved = 0; this.nextCall = this.time + 7 },
  enter8(room, from) { const H = this.here; if (room === 'hall' && from === 'bedroom' && !H.out) { H.out = this.time; this.props.clocks.show(true); this.after(.9, () => this.sound.caption('tick', 'room')) } },
  things8(out) { this.phoneThing(out) },
  step8(dt) {
    const p = this.player, w = this.world, s = this.sound, H = this.here, S = w.space, shut = p.shut, A = this.props.across, C = this.props.clocks, k = w.you.doors.cupboard ?? 0; if (shut !== !!H.blind) { H.blind = shut; shut ? this.shutOut() : this.openAgain() }
    if (A.on) this.wave(dt); if (w.you.lamps.hall) C.step(dt, c => { if (Math.hypot(c.x - p.x, c.z - p.z) < 5) s.play(s.any('tick', 5), { at: [c.x, c.y, c.z], gain: .5, rate: .8 + .5 * ((c.beat * 7) % 1), caption: false }) });
    /* the airing cupboard */
    const snow = this.props.snow; if (k > .01 !== !!snow.on) { snow.show(k > .01); w.you.hide[k > .01 ? 'add' : 'delete']('airing') } if (k > .01 && !this.gale) this.gale = s.play('wind', { at: [1.7, 1.3, 4.35], gain: 0, loop: true, caption: false }); if (this.gale) { this.gale.gain(k * .8, .2); if (k <= .01) { this.gale.stop(.3); this.gale = null } }
    if (shut) { this.listenFor(dt); return } this.warmth = 0;
    /* doors that come out where you started */
    const f = [Math.sin(p.yaw), Math.cos(p.yaw)], facing = a => ((a[0] - p.x) * f[0] + (a[1] - p.z) * f[1]) / (Math.hypot(a[0] - p.x, a[1] - p.z) || 1); if (H.out && !H.sealed && p.room === 'hall' && p.z < 5.72 && facing([.52, 6.05]) < .2) { H.sealed = true; this.across8(false) }
    for (const [id, d] of Object.entries(this.panes)) { const on = (w.you.doors[id] ?? 0) > .004 && (id !== 'bedroom' || H.sealed) && H.out !== undefined; d.show(on, on && (facing(d.at) > -.35 || Math.hypot(d.at[0] - p.x, d.at[1] - p.z) < 1.2)); if (on && d.through(p) && !p.path) { d.step(p); this.cameBack(id); break } }
    w.beyond = this.panes.bathroom.on ? [1, 0, 0, .101] : null;
    /* the way to her room: the further you go, the more of it there is */
    { const [lo, hi] = w.house.stretch.x, now = w.you.stretch.x, past = Math.max(0, p.x - lo) * now, in_ = p.room === 'corner', a = ramp(p.x, 1.5, 3.8), long_ = !in_ ? (p.room === 'hall' || p.room === 'landing' ? 1 : 1) : Math.max(1, Math.min(70, hi - lo + 8.4 * a * a * (3 - 2 * a) + past * 1.7) / (hi - lo)); if (long_ !== now) { w.stretch('x', long_); if (past > 0) p.x = lo + Math.min(past / long_, (hi - lo) * .9) } if (past > 2.2) H.tries += dt }
    if (H.tries > 2.5 && !H.told) { H.told = true; this.nextCall = this.time + 9; this.her('hint8', { gain: 1.25 }); this.after(1.8, () => { if (!p.shut) this.ui.prompt('shut', 'Close your eyes', 14) }) }
    if (this.time > this.nextCall) { this.nextCall = this.time + rnd(9, 13); this.her(H.told ? 'hint8' : ['hello1', 'where1', 'hint1', 'awake1'][H.asked = ((H.asked ?? -1) + 1) % 4]) }
    /* the phone, once you've been round a few times */
    if (!this.game.f.phone && !H.ringing && (H.loops > 0 && this.time > H.back + 5 || H.out && this.time > H.out + 38)) { H.ringing = true; const ring = () => { if (this.game.f.phone || this.game.night !== 8 || this.game.f.dark || H.rang++ > 9) { if (!this.call) this.props.lamp.setEnabled(false); return } this.props.lamp.setEnabled(true); if (!p.shut) s.play('ring', { at: PHONE, gain: 2.2, wet: 1.3 }); this.after(3.6, ring) }; ring() }
    if (this.call && Math.hypot(p.x - PHONE[0], p.z - PHONE[2]) > 1.25) this.hangUp();
  },
  /* the girl in the window, until somebody draws the curtain */
  wave(dt) {
    const H = this.here, A = this.props.across, G = this.people.girl, p = this.player; if (H.drawn === undefined) { const a = Math.atan2(A.at[0] - p.x, A.at[2] - p.z) - p.yaw; if (p.room === 'bedroom' && Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < .55 && !p.shut) H.waved += dt; H.waving += dt; const t = this.time, k = Math.sin(t * .9) > -.4 ? .5 - .5 * Math.cos(t * 7.5) : 0; G.pose('wave0', 'wave1', k); if (H.waved > 4.5 || H.waving > 13.5) { H.drawn = 0; this.sound.play('rings', { at: [-3.4, 1.7, 7.5], gain: .8, low: 1100 }) } return }
    if (H.drawn < 1) { H.drawn = Math.min(1, H.drawn + dt / 1.15); const k = H.drawn; A.draw(k * k * (3 - 2 * k), this.time); if (H.drawn >= 1) G.show(false) }
  },
  across8(on) { const A = this.props.across; if (!on && A.on) { A.show(false); this.people.girl.show(false); this.world.you.hide.delete('sky.bed') } },
  cameBack(id) { const w = this.world, D_ = w.you.doors, H = this.here, G = this.game.doors; H.loops++; H.back = this.time; H.sealed = true; this.across8(false); for (const d of ['bathroom', 'girl']) { delete w.moving[d]; D_[d] = 0; G[d] = false } delete w.moving.bedroom; D_.bedroom = 1; G.bedroom = true; if (id === 'bathroom') this.sound.play('latch', { at: [-.05, 1.2, 3.3], gain: .3, low: 1500, caption: false }); if (H.loops === 1) this.nextCall = Math.min(this.nextCall, this.time + 2.2) },
  /* eyes shut: it's only a house, and she's only down the hall */
  shutOut() { const w = this.world, H = this.here, d = w.you.doors, p = this.player; H.was = { ...d }; for (const id in w.moving) H.was[id] = w.moving[id].to ?? H.was[id]; if (p.z > 1.05 && p.z < 5.95 && p.x < 2.3) p.x = Math.max(.28, Math.min(.77, p.x)); /* out of a doorway that's about to be shut */ w.stretch('x', 1); w.moving = {}; Object.assign(d, { bedroom: 1, girl: 1, bathroom: 0, cupboard: 0 }); for (const q of Object.values(this.panes)) q.show(false); w.beyond = null; this.nextCall = this.time + .7; this.ui.prompt('shut', ''); if (!H.shown) { H.shown = true; this.ui.prompt('walk', 'Walk towards her', 9) } },
  openAgain() {
    const p = this.player, w = this.world, H = this.here, d = w.you.doors, r = p.room; this.warmth = 0; this.ui.prompt('walk', ''); if (r === 'bedroom' && !H.out) { Object.assign(d, H.was); return } Object.assign(d, { bathroom: 0, girl: 0, cupboard: 0, bedroom: H.was.bedroom }); this.game.doors.girl = this.game.doors.bathroom = false;
    if (r !== 'hall' && (r !== 'corner' || p.x > 3.85)) { Object.assign(p, { x: .52, z: 5.5, yaw: Math.PI, pitch: 0, vx: 0, vz: 0 }); d.bedroom = 0; this.game.doors.bedroom = false; H.loops++; H.back = this.time; H.sealed = true; this.across8(false); this.room = 'hall' } this.nextCall = this.time + rnd(2.5, 4);
  },
  /* her voice comes from where she is. There's a little warmth on that side of your eyelids too, for anyone who can't hear it */
  listenFor(dt) {
    const p = this.player, S = this.world.space, q = S.path(GIRL[0], GIRL[2], p.x, p.z), to = q.via || [GIRL[0], GIRL[2]]; let a = Math.atan2(to[0] - p.x, to[1] - p.z) - p.yaw; a = Math.atan2(Math.sin(a), Math.cos(a)); this.pulse = Math.max(0, (this.pulse || 0) - dt / 1.6); const near = ramp(q.length, 11, 1.5); this.warmth = (.10 + .20 * near) * (.55 + .85 * this.pulse) * (.45 + .55 * Math.max(0, Math.cos(a))); this.warmAt = Math.max(-.62, Math.min(.62, a * .5));
    if (p.moving && p.keys.f > .3 && Math.abs(a) < 1.5) p.yaw += a * Math.min(1, dt * 1.3);
    if (this.time > this.nextCall) { this.nextCall = this.time + rnd(2.5, 3.4); this.pulse = 1; const L = ['hint8', 'hello1', 'hint1', 'where1', 'hint8', 'awake1'], H = this.here; this.her(L[H.heard = ((H.heard ?? -1) + 1) % L.length], { gain: 1.1 + .5 * near }) }
    if (p.room === 'girl' && Math.hypot(GIRL[0] - p.x, GIRL[2] - p.z) < 1.35) this.do('findHer');
  },
  cue_lightsOut() { const w = this.world, s = this.sound; for (const id in w.you.lamps) w.you.lamps[id] = 0; s.play('latch', { via: 'head', gain: .5, rate: .6, caption: false }); s.play('thud', { at: [2.25, -1, -1], gain: 1.1 }); this.ticking = 0; this.monitor.on = false; this.monitor.want = 0; this.hangUp(); this.props.lamp.setEnabled(false); this.across8(false); this.after(.5, () => { this.player.want = 1 }); this.ui.clear(); this.here.shown = true; this.after(2.4, () => this.ui.prompt('walk', 'Listen for her', 10)) },

  /* ---- morning ---- */
  on_morning() {
    const p = this.player, w = this.world, s = this.sound, H = this.here; this.save(this.game.save()); this.daytime = true; this.jobs = []; p.want = 1; p.frozen = true; this.openEyes(); this.ui.clear(); this.warmth = .3; this.warmAt = 0; H.dawn = 0; for (const h of [...s.live]) if (h.name !== 'room') h.stop(1.2); this.ticking = 0; this.gale = null; this.after(.35, () => s.play('sigh', { at: GIRL, gain: .8 }));
    this.after(1.3, () => { s.play('birds', { loop: true, gain: .5, fade: 2.5, at: [6.2, 2.2, -4] }) }); this.after(2.3, () => this.breakDay()); this.after(3.1, () => { p.want = 0; p.frozen = false }); this.after(5, () => s.play('radio', { at: [2.3, -2, -3.1], gain: .8, loop: true, fade: 2 })); this.after(11, () => s.play('toast', { at: [2.3, -2, -3.1], gain: 1 })); this.after(9, () => s.play('dish1', { at: [2.3, -2, -3.1], gain: .8 })); this.after(16, () => s.play('dish2', { at: [2.3, -2, -3.1], gain: .7 }));
  },
  breakDay() {
    const w = this.world, y = w.you, P = this.props, S = w.space; P.hide(); this.people.hide(); w.stretch('x', 1); w.moving = {}; this.monitor.on = false; Object.assign(y.doors, { girl: 1, bedroom: 1, bathroom: 0, cupboard: 0 }); Object.assign(this.game.doors, { girl: true, bedroom: true, bathroom: false });
    y.hide = new Set([...Director.HIDDEN, 'girl.head', 'girlcover.in', 'gate']); y.breath = 0; y.day = DAY; y.sky = [150, 62, 21]; y.lamps = { moon: 1, hall: 1, landing: 1, bathroom: 1, nightlight: 0, bedside: 0, girlLamp: 1 }; P.made.show(true); P.clocks.show(true, false); w.showTime('');
    S.walls = [...w.house.walls.filter(q => !(q[0] === 1.75 && q[1] === 0 && q[2] === 2.75 && q[3] === 0)), [1.75, 0, 1.75, -3.4], [2.75, 0, 2.75, -3.4], [1.75, -3.4, 2.75, -3.4]];
  },
  thingsDay(out) { for (let i = out.length; i--;) if (out[i].id === 'bed' || out[i].id === 'her') out.splice(i, 1) },
  stepDay(dt) {
    const p = this.player, H = this.here; if (p.lids > .5) { H.dawn = Math.min(1, H.dawn + dt / 2.6); this.warmth = .3 + 1.5 * H.dawn; return } this.warmth = 0; const down = Math.max(0, Math.min(2.4, (-p.z - .02) / .25 * .2 + .1)) * (p.z < -.02 ? 1 : 0); this.sunk = (this.sunk || 0) + (down - (this.sunk || 0)) * Math.min(1, dt * 11); p.y = Player.EYE - this.sunk; const k = ramp(p.z, -.5, -2.4); this.film.flash = Math.max(this.film.flash, k * k);
    if (p.z < -1.2 && !H.gone) { H.gone = true; p.frozen = true; for (const h of [...this.sound.live]) if (h.name !== 'birds') h.stop(3.5); this.glide = 0 } if (H.gone) { p.z = Math.max(-3.0, p.z - dt * .62); this.glide += dt; if (this.glide > 2.6 && !H.done) { H.done = true; this.credits() } }
  },

  /* ---- 9: live ---- */
  night9() {
    const m = this.monitor, P = this.people, T = P.tall; m.clarity = 1; m.dark = 0; m.place('cam.bedroom'); m.label = 'CAM 2'; T.y = 0; this.body = { yaw: 0, still: 0, k: 0 }; this.lean = 0; this.sleeper(.16, 3); this.warm(['tall', 'stand', 'left', 'right', 'up', 'down', 'fold2', 'fold1', 'fold0', 'bend', 'walk0', 'walk1', 'walk2', 'walk3', 'walk4', 'walk5', 'walk6', 'walk7', 'lie'], ['torch', 'peer', 'scream']);
    this.after(1.6, () => { m.want = 1 }); this.after(3.2, () => this.her('weep0', { gain: .8 })); this.after(4.5, () => this.ui.prompt('up', 'Get up'));
  },
  up9() { const p = this.player; this.body.yaw = p.yaw; this.monitor.want = 1; this.monitor.nearer = 1; this.after(12, () => { this.monitor.nearer = 0; if (!this.ui.raised) this.monitor.want = 0 }) },
  enter9(room) { const H = this.here; if (room === 'girl' && !H.held) { H.held = true; this.after(.6, () => this.show(9)) } },
  always9() { this.spot9(); const M = this.people.mother; if (this.monitor.up > .05 && this.monitor.at === 'cam.bedroom') this.sleeper(.16, 3, Math.sin(this.time * 1.5)); else if (this.monitor.at === 'cam.girl') M.show(false); this.shadow(this.world.space && this.player) },
  /* whichever camera is nearer */
  spot9() { const p = this.player, m = this.monitor, r = p.room, at = r === 'girl' || r === 'corner' || r === 'landing' ? 'cam.girl' : 'cam.bedroom'; if (m.at === at) return; m.place(at); m.label = at === 'cam.girl' ? 'CAM 1' : 'CAM 2'; m.signal = .25; this.props.covers.mesh.setEnabled(at === 'cam.bedroom') },
  /* what the camera sees where you are */
  shadow(p) {
    const T = this.people.tall, b = this.body, now = this.time, dt = Math.min(.1, now - (b.t ?? now)); b.t = now; if (this.beam) return; const low = p.y < Player.EYE - .06, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)); T.show(p.y > .2 && !p.frozen || p.path !== null && p.y > .2); T.y = 0;
    if (low) { const F = [[.16, 'fold2'], [.40, 'fold2'], [.80, 'fold1'], [1.25, 'fold0'], [Player.EYE - .06, 'stand']]; let i = F.findIndex(f => f[0] > p.y); if (i < 1) i = 1; const a = F[i - 1], c = F[i]; T.pose(a[1], c[1], ramp(p.y, a[0], c[0])); b.yaw += wrap(p.yaw - b.yaw) * Math.min(1, dt * 5); this.tallHead = wrap(p.yaw - b.yaw); T.place(p.x, p.z, b.yaw / D); return }
    let rel = wrap(p.yaw - b.yaw); const MAX = 65 * D; if (Math.abs(rel) > MAX) { b.yaw += rel - Math.sign(rel) * MAX; rel = Math.sign(rel) * MAX } const steep = Math.abs(p.pitch) / (40 * D), wide = Math.abs(rel) / MAX, rate = p.moving ? 7 : steep > wide + .1 ? 3 : .55, d = rel * Math.min(1, dt * rate); b.yaw += d; rel -= d; this.tallHead = rel;
    /* over her bed, one long hand on her hair */
    if (this.lean > 0) { const a = Math.atan2(GIRL[0] - p.x, GIRL[2] - p.z), s = Math.sin(a), c = Math.cos(a), k = this.lean * this.lean * (3 - 2 * this.lean), x = GIRL[0] - s * .80 - c * .12, z = GIRL[2] - c * .80 + s * .12; T.pose('stand', 'bend', k).place(p.x + (x - p.x) * k, p.z + (z - p.z) * k, a / D); b.yaw = a; this.tallHead = 0; return }
    b.k += ((p.moving ? 1 : 0) - b.k) * Math.min(1, dt * 12); if (b.k > .55) T.walk(p.gone / 1.32); else if (steep > wide) T.pose('stand', p.pitch > 0 ? 'up' : 'down', steep); else T.pose('stand', rel > 0 ? 'left' : 'right', wide); T.place(p.x, p.z, b.yaw / D);
  },
  step9(dt) { const want = this.leaning ? 1 : 0; this.lean = Math.max(0, Math.min(1, this.lean + (want ? dt / 1.1 : -dt / .8))) },
  /* she gets out of bed, and then she gets down on the floor */
  listen9(at, s, again) {
    const near = [1.05, .28, 8.8]; at(1.4, () => this.hear('mattress', { at: [.3, .62, 8.7], gain: 1.3 })); at(3.1, () => this.hear('covers0', { at: [.8, .6, 8.6], gain: 1 })); at(4.4, () => this.hear('shoe0', { at: [1.12, .04, 8.35], gain: 1.7 })); at(5.0, () => this.hear('shoe3', { at: [1.14, .04, 8.5], gain: 1.7, caption: false })); at(6.6, () => this.hear('creak1', { at: [1.15, .02, 8.7], gain: 1.1 })); at(7.6, () => this.hear('otherIn', { at: [1.05, .6, 8.8], gain: 1.6 })); void again; void near;
  },
  cue_torch() {
    const s = this.sound, H = this.here, near = [.86, .24, 8.80]; H.torch = this.time; this.ui.prompt('up', ''); s.play('torchOn', { at: [1.12, .2, 8.75], gain: 2.2 }); this.after(1.2, () => { this.fear = s.play('scared', { at: near, gain: 1.7, loop: true, fade: .7 }) }); this.after(7, () => s.play('covers1', { at: [1.05, .1, 8.7], gain: .8, caption: false })); this.after(13, () => this.fear && this.fear.gain(2.6, 3)); this.ticking = 0;
  },
  /* the light comes along the floor, finds you, and stays */
  bed9() { const H = this.here; if (H.torch === undefined || this.beam) return; const t = this.time - H.torch, on = t < .1 ? 0 : 1, sweep = t < 4.5 ? Math.sin(t * 1.5) * .55 * (1 - t / 4.5) + .12 : .12; this.warmAt = sweep; this.warmth = on * (t < 4.5 ? .35 + .55 * Math.exp(-((sweep - .12) ** 2) * 14) : .95 + .06 * Math.sin(t * 9) * Math.sin(t * 5.3)) },
  jump3() {
    const p = this.player, w = this.world, s = this.sound, P = this.people, F = P.torch, T = P.tall, soft = this.options.soft; this.scare = true; this.jobs = []; this.warmth = 0; this.monitor.want = 0; this.monitor.on = false; this.ui.clear(); for (const h of [...s.live]) h.stop(.05); this.fear = null; T.show(false); p.frozen = true; p.wide = true; p.want = 0; p.path = null; this.fovTo = soft ? .74 : .80; const black = (after, tick) => this.after(after, () => { this.film.fade = 1; s.quiet(.04); F.show(false); T.show(false); T.mesh.layerMask = 2; T.cut = null; this.beam = null; p.wide = false; p.want = 1; this.fovTo = null; this.shake = 0; this.after(tick, () => s.play('tick2', { via: 'head', gain: 3.2, rate: .8, caption: false })); this.after(tick + 2.1, () => { this.scare = false; this.on_night(this.held) }) });
    if (soft) {
      Object.assign(p, { x: .34, y: .20, z: 8.86, yaw: 132 * D, pitch: -.16, roll: .10 }); T.mesh.layerMask = 1; T.pose('lie').place(.30, 8.0, 180).show(true); T.cut = [0, 0, -1, 8.52]; this.beam = { at: [1.5, .16, 7.5], col: [0, 0, 0] }; s.play('scared', { at: [1.2, .4, 8.5], gain: .7 }); const t0 = this.time, go = () => { if (!this.beam) return; const t = this.time - t0, k = Math.min(1, t / 2.6), e = k * k * (3 - 2 * k); this.beam.at = [1.46 - .48 * e, .24, 7.30 + .80 * e]; const v = .055 * Math.min(1, t / .8); this.beam.col = [v, v * .86, v * .66]; this.after(.03, go) }; go(); this.after(3.4, () => s.play('gasp', { at: [1.2, .4, 8.4], gain: .8 })); black(5.6, 1.3); return
    }
    Object.assign(p, { x: .40, y: .20, z: 8.76, yaw: 90 * D, pitch: .10, roll: .16 }); p.lids = .25; F.pose('peer').place(1.03, 8.77, -90).show(true); F.y = .215; F.cut = [0, -1, 0, .36]; this.beam = { at: [.60, .13, 8.70], col: [.030, .026, .020] }; this.after(.10, () => { s.play('scream', { at: [.95, .3, 8.77], gain: 5, wet: .6 }); s.play('scream', { via: 'head', gain: .8, rate: .985, caption: false }); this.shake = 1.5 });
    const t0 = this.time, go = () => { if (!this.beam) return; const t = this.time - t0, k = ramp(t, .10, .19); F.pose('peer', 'scream', k); this.fovTo = .80 - .32 * ramp(t, .10, .85); F.yaw = (-90 + 5 * Math.sin(t * 43) * k) * D; this.shake = t > .1 ? 1.2 : 0; const j = 1 + .7 * ramp(t, .1, .7) + .25 * Math.sin(t * 61); this.beam.at = [.60 + .04 * Math.sin(t * 47), .13 + .03 * Math.sin(t * 39), 8.70 + .05 * Math.cos(t * 53)]; this.beam.col = [.030 * j, .026 * j, .020 * j]; this.after(.012, go) }; go(); black(.92, 1.5);
  },

  /* ---- 10: eight minutes past ---- */
  night10() {
    const w = this.world, m = this.monitor, P = this.props, S = w.space; P.dust.fill(.95).show(true); P.lying(P.dust, 0); this.clockAt = [1.19, .04, 9.194]; this.running = 0; this.showClock('3:08'); m.on = true; m.broken = 1; m.signal = 0; m.want = 0; const band = this.game.band; this.last_ = this.last_ || {}; const L = this.drawing = this.last_[band] || (this.last_[band] = w.paper('last.' + band, 'last.' + band, band === 'high' ? 'address' : 'back')); L.position.set(7.688, 1.32, .42); L.rotation.set(0, Math.PI / 2, .035); L.setEnabled(true); S.blocks = [[-1.2, 7.0, -.72, 7.42], [5.0, 1.2, 5.42, 1.62]]; this.after(2, () => this.ui.prompt('up', 'Get up'));
  },
  showClock(s) { this.shown = s; this.world.showTime(s) },
  things10(out) {
    const f = this.game.f, H = this.here; for (let i = out.length; i--;) if (out[i].id === 'bed' || out[i].id === 'her') out.splice(i, 1); if (this.strange) { out.length = 0; if (!H.told) out.push({ id: 'say', at: [this.player.x + Math.sin(this.player.yaw) * .05, this.player.y, this.player.z + Math.cos(this.player.yaw) * .05], reach: 3, wide: 3, label: 'Say it', tap: () => this.sayIt() }); return }
    if (f.drawing && !H.turned) out.push({ id: 'drawing', at: [7.68, 1.32, .42], reach: 1.7, wide: .5, label: 'Turn it over', tap: () => { H.turned = true; H.turning = 0; this.sound.play('peel', { at: [7.6, 1.3, .42], gain: .5 }) } }); if (f.drawing && H.signal) out.push({ id: 'hollow', at: [.25, .05, 8.7], reach: 2.3, wide: .75, label: 'Lie down', tap: () => this.lieDown() });
  },
  step10(dt) {
    const p = this.player, H = this.here, f = this.game.f, L = this.drawing; if (this.strange) return; if (!f.drawing && p.room === 'girl') { const d = [7.688 - p.x, 1.32 - p.y, .42 - p.z], l = Math.hypot(...d), c = (d[0] * Math.sin(p.yaw) * Math.cos(p.pitch) + d[1] * Math.sin(p.pitch) + d[2] * Math.cos(p.yaw) * Math.cos(p.pitch)) / l; H.look = l < 2.3 && c > .9 && p.lids < .3 ? (H.look || 0) + dt : 0; if (H.look > .9) this.do('seeDrawing') }
    if (H.turning !== undefined && H.turning < 1) { H.turning = Math.min(1, H.turning + dt / .9); const k = H.turning, e = k * k * (3 - 2 * k); L.rotation.y = Math.PI / 2 + Math.PI * e; L.position.x = 7.688 - .17 * Math.sin(Math.PI * e) }
  },
  always10(dt) {
    const H = this.here, g = this.game, s = this.sound; if (!H.stopped && !this.strange) { this.running += dt; const n = 8 + Math.floor(this.running / 60), t = '3:' + String(n % 60).padStart(2, '0'); if (this.shown !== t) this.showClock(t); }
    if (this.newer) { const n = this.newer; n.breath = .011 * Math.sin(this.time * 3.1) * (.6 + .4 * Math.sin(this.time * 1.1)) * (H.weep ?? 1) + .007 * Math.sin(this.time * 1.7) * (1 - (H.weep ?? 1)) }
    if (H.signal && g.phase !== 'end') { const T = g.total, k = this.weeping = 1 - ramp(T, 2, 35) * .97; H.weep = k; if (this.time > (H.nextWeep || 0) && k > .06) { H.nextWeep = this.time + 5.2 + 5 * (1 - k); s.play(s.any('weep', 2), { via: 'handset', gain: .95 * k + .05, caption: k > .7 ? '[Crying]' : k > .35 ? '[Crying, quieter]' : '[Crying, hardly at all]' }) } if (g.phase === 'bed') for (const [t, id, fn] of LAST) if (T >= t && !H[id]) { H[id] = true; fn.call(this, s) } }
  },
  cue_drawing() { const s = this.sound; this.here.seen = this.time; s.play('otherOut', { via: 'head', gain: .16, rate: .8, caption: false }) },
  cue_clockStops() { this.here.stopped = true; this.ticking = 0; this.after(2.4, () => this.signal10()) },
  /* somewhere else, somebody's awake */
  signal10() { const m = this.monitor; this.here.signal = true; m.flip = 1; this.newer = m.other = newHouse(); m.place('cam.new'); m.label = 'CAM 1'; m.broken = 0; this.show(9) },
  cue_under() { const w = this.world, y = w.you; this.after(1.95, () => { y.empty = false; y.hide = new Set(Director.HIDDEN); y.lamps = { moon: .8, hall: .25 }; this.props.dust.show(false); this.drawing.setEnabled(false); w.space.blocks = w.space.furniture; this.clockAt = null; w.showTime(''); this.monitor.want = 1 }) },
  on_ending(e) { this.jobs = this.jobs.filter(() => false); this.ui.clear(); this['end_' + e.which]() },
  /* somebody has to go */
  end_there() {
    const p = this.player, w = this.world, y = w.you, s = this.sound, m = this.monitor; p.want = 1; p.frozen = true; s.play('covers0', { gain: .5 }); m.want = 0; for (const h of [...s.live]) if (/weep/.test(h.name)) h.stop(2.5); this.after(1.0, () => s.play(s.any('bare', 10), { gain: .4, caption: false })); this.after(1.9, () => s.play('creak1', { at: [.5, 0, 5], gain: .5 }));
    this.after(2.6, () => { this.strange = true; this.film.flip = 1; m.other = this.newer; y.empty = false; y.hide = new Set([...Director.HIDDEN, 'hall.pics', 'phone']); y.paper = [.42, .60, .66]; y.lamps = { landing: 1.5, moon: 1.6, nightlight: 1.6, hall: .22 }; m.gone = true; this.after(2.2, () => { this.crying = s.play('sob', { at: [.6, .8, -3], gain: 1.1, loop: true, fade: 1.5 }) }); w.you.doors = { bedroom: 0, bathroom: 0, cupboard: 0, girl: .35 }; w.stretch('z', 14); Object.assign(p, { x: .52, y: Player.EYE, z: 5.3, yaw: Math.PI, pitch: -.02, roll: 0, vx: 0, vz: 0, path: null }); this.up = true; this.bedded = false }); this.after(4.2, () => { p.want = 0; p.frozen = false; this.room = 'hall' });
  },
  sayIt() { const s = this.sound; this.here.told = true; this.ui.clear(); s.say('there1', { gain: 1, via: 'head' }); s.play('hum3', { via: 'head', gain: .5, after: 1.4, caption: false }); if (this.crying) this.crying.stop(2.4); this.after(3.6, () => { this.film.fade = 1; s.quiet(.05); this.after(1.4, () => this.over('there')) }) },
  /* or nobody does */
  end_308() {
    const p = this.player, m = this.monitor, s = this.sound, M = this.people.mother; this.weeping = 0; p.frozen = true; p.wide = true; p.want = 0; m.want = 1; m.nearer = 1; m.fixed = '03:08:00'; M.pose('settle').place(6.53, 1.16, 65).show(true); this.newer.hide.add('mum'); this.after(2.6, () => s.play('sigh', { via: 'handset', gain: .6 })); this.after(6.2, () => s.play('asleepOut', { via: 'handset', gain: .4 })); this.after(9.5, () => { this.dawn = 0 }); this.after(13, () => { this.dawn = null; p.wide = false; this.over('308') });
  },
});
root.SCENES = { along, ramp, newHouse, DAY };
})(globalThis);
