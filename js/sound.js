/* Every sound, placed in the house. It comes round corners, gets muffled by shut doors, and some of it only comes out of the handset. */
(root => {
const CAPTION = { knocks: '[Three knocks]', knock0: '[You knock]', rattle: '[Locked]', slam: '[The door slams]', doorOpen: '[A door opens]', doorSlow: '[A door, slowly]', doorShut: '[A door closes]', scared: '[Someone breathing]', asleepOut: '[Breathing, asleep]', otherOut: '[Someone breathing]', gasp: '[A sharp breath]', sigh: '[A breath out]', hum: '[Humming]', mattress: '[A mattress creaks]', shoe: '[Slippers]', sweep: '[Someone sweeping]', ring: '[A phone rings]', drop: '[Something hits the floor]', sob: '[A sob]', slide: '[Someone slides down the wall]', cry: '[Someone crying, quietly]', taps: '[Water running]', rings: '[The curtain slides back]', peel: '[Tape peels off]', tick: '[Clocks ticking, all of them wrong]', wind: '[Wind]', birds: '[Birds]', radio: '[A radio, downstairs]', toast: '[Somebody making toast]', dish: '[Plates]', weep: '[Crying]', torchOn: '[A torch clicks on]', scream: '[A scream]', knock: '[A knock]', creak: '[A floorboard]', covers: '[Covers rustle]', latch: '[A latch clicks]', thud: '[A thud]' };
const V = (n, a, b) => a + Math.random() * (b - a);
class Sound {
  constructor(space) { this.space = space; this.ctx = null; this.buf = {}; this.live = new Set(); this.waiting = []; this.now = 0; this.ear = { x: 0, y: 1.8, z: 0, yaw: 0, pitch: 0 }; this.handset = { on: 1, up: 0, signal: 1 }; this.onCaption = () => {}; this.volume = .9; this.last = {} }
  /* must be called from a click */
  start() {
    if (this.ctx) { this.ctx.resume(); return } const Audio = window.AudioContext || window.webkitAudioContext; if (!Audio) return; try { this.ctx = new Audio() } catch { return } const c = this.ctx, g = (v, to) => { const n = c.createGain(); n.gain.value = v; to && n.connect(to); return n }, f = (type, hz, q, to) => { const n = c.createBiquadFilter(); n.type = type; n.frequency.value = hz; n.Q.value = q; n.connect(to); return n };
    this.master = g(this.volume); const lim = c.createDynamicsCompressor(); lim.threshold.value = -5; lim.ratio.value = 12; lim.attack.value = .002; lim.release.value = .16; this.master.connect(lim); lim.connect(c.destination); this.mix = g(1, this.master);
    const n = Math.round(c.sampleRate * .42), ir = c.createBuffer(2, n, c.sampleRate); for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); let lp = 0; for (let i = 0; i < n; i++) { const t = i / c.sampleRate, e = Math.exp(-t / .062) + .16 * Math.exp(-t / .13); lp += (Math.random() * 2 - 1 - lp) * (.55 - .4 * Math.min(1, t / .2)); d[i] = t < .004 ? 0 : lp * e } } const rv = c.createConvolver(); rv.buffer = ir; rv.connect(g(1, this.mix)); this.wet = g(.55, rv);
    /* the handset: a cheap little speaker in your right hand */
    this.speaker = c.createPanner(); this.speaker.panningModel = 'HRTF'; this.speaker.refDistance = 1; this.speaker.rolloffFactor = 0; this.speaker.connect(this.mix); this.setAt(this.speaker, .28, -.34, -.38); const sg = this.sg = g(.3, this.speaker), sh = c.createWaveShaper(); sh.curve = Float32Array.from({ length: 1025 }, (_, i) => Math.tanh((i / 512 - 1) * 2.1) / Math.tanh(2.1)); sh.connect(sg); this.radio = f('highpass', 330, .7, f('lowpass', 4300, .8, f('peaking', 1900, 1, sh))); this.hiss = g(0, this.radio); this.meter = c.createAnalyser(); this.meter.fftSize = 512; sh.connect(this.meter); this.wave = new Float32Array(512);
  }
  setAt(p, x, y, z) { if (p.positionX) { p.positionX.value = x; p.positionY.value = y; p.positionZ.value = z } else p.setPosition(x, y, z) }
  async load(progress = () => {}) {
    const sfx = await GET('audio/sfx.json', 'json'), list = [...Object.keys(sfx).map(k => [k, `audio/sfx/${k}.mp3`]), ...Object.keys(LINES).map(k => [k, `audio/voice/${k}.mp3`])]; let done = 0; this.raw = {};
    await Promise.all(list.map(async ([k, u]) => { try { this.raw[k] = await GET(u, 'arrayBuffer') } catch (e) { console.warn('missing sound: ' + k) } progress(++done / list.length) }));
  }
  /* safe to call twice at once: the title and the button both do. A sound that won't open is only missing */
  decode() { return this.decoding = this.decoding || (this.ctx ? this.open() : undefined) }
  async open() { await Promise.all(Object.entries(this.raw).map(async ([k, b]) => { try { this.buf[k] = await this.ctx.decodeAudioData(b) } catch (e) { console.warn('unreadable sound: ' + k) } })); this.raw = null; if (!this.buf.hiss || !this.buf.tear) return; const h = this.ctx.createBufferSource(); h.buffer = this.buf.hiss; h.loop = true; h.connect(this.hiss); h.start(); const t = this.ctx.createBufferSource(); t.buffer = this.buf.tear; t.loop = true; this.tear = this.ctx.createGain(); this.tear.gain.value = 0; t.connect(this.tear); this.tear.connect(this.radio); t.start() }
  /* via: 'room' (at a place), 'handset', or 'head' */
  play(name, o = {}) {
    const c = this.ctx; if (!c || !this.buf[name]) return { stop() {}, gain() {}, length: 0, over: true }; const { at = null, gain = 1, loop = false, via = at ? 'room' : 'head', rate = 1, after = 0, offset = 0, low = 0, caption = true, wet = 1, fade = .02 } = o, s = c.createBufferSource(), g = c.createGain(), t = c.currentTime + after; s.buffer = this.buf[name]; s.loop = loop; s.playbackRate.value = rate; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + fade); s.connect(g);
    const h = { name, at, level: gain, length: s.buffer.duration / rate, over: false, low, stop: (sec = .08) => { const n = c.currentTime; g.gain.cancelScheduledValues(n); g.gain.setTargetAtTime(0, n, sec / 3); try { s.stop(n + sec + .05) } catch { } }, gain: (v, sec = .1) => { h.level = v; g.gain.cancelScheduledValues(c.currentTime); g.gain.setTargetAtTime(v, c.currentTime, sec / 3) }, move: p => { h.at = p } };
    if (via === 'handset') g.connect(this.radio); else if (via === 'head') g.connect(this.mix); else { const lp = h.lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = .4; const p = h.pan = c.createPanner(); p.panningModel = 'HRTF'; p.distanceModel = 'inverse'; p.refDistance = 1; p.rolloffFactor = .95; g.connect(lp); lp.connect(p); p.connect(this.mix); const w = h.wet = c.createGain(); w.gain.value = .3 * wet; lp.connect(w); w.connect(this.wet); h.wetness = wet; this.place(h, true) }
    this.live.add(h); s.onended = () => { h.over = true; this.live.delete(h); s.disconnect(); g.disconnect() }; s.start(t, offset); if (caption && gain > .05) this.caption(name, via, after, caption); return h;
  }
  caption(name, via, after = 0, words) { const l = LINES[name], show = typeof words === 'string' ? ['', words] : l ? [l[0], l[2] || l[1]] : CAPTION[name] || CAPTION[name.replace(/\d$/, '')] ? ['', CAPTION[name] || CAPTION[name.replace(/\d$/, '')]] : null; const key = l ? name : show && show[1]; if (!show || !l && this.last[key] > this.now - 6) return; this.last[key] = this.now; const parts = show[1].split(' | '), sec = l ? this.buf[name]?.duration || 2 : 1.5, all = parts.reduce((a, p) => a + p.length + 14, 0); let t = after; for (const p of parts) { const d = sec * (p.length + 14) / all; this.later(() => this.onCaption(p, show[0], Math.max(1.8, d + (parts.length > 1 ? 0 : .7))), t); t += d } }
  /* captions keep the game's time, so they stop when it does */
  later(fn, sec) { if (sec > 0) this.waiting.push({ at: this.now + sec, fn }); else fn() }
  tick(dt) { this.now += dt; for (const w of this.waiting.filter(w => w.at <= this.now)) { this.waiting.splice(this.waiting.indexOf(w), 1); w.fn() } }
  /* where it seems to come from, and how muffled, given the way round */
  place(h, now) {
    if (!h.pan) return; const e = this.ear, [x, y, z] = h.at, r = this.space.path(x, z, e.x, e.z), v = r.via || [x, z]; let dx = v[0] - e.x, dy = y - e.y, dz = v[1] - e.z; const near = Math.hypot(dx, dz) || .01, far = Math.max(r.length, .25), k = r.via ? far / near : 1; dx *= k; dz *= k;
    const s = Math.sin(e.yaw), c = Math.cos(e.yaw), X = dx * c - dz * s, F = dx * s + dz * c; this.setAt(h.pan, X, dy, -F); const hz = Math.min(h.low || 2e4, r.shut > 0 ? 15000 * Math.pow(420 / 15000, Math.min(1, r.shut)) : r.via ? 5200 : 18000), t = this.ctx.currentTime; now ? h.lp.frequency.setValueAtTime(hz, t) : h.lp.frequency.setTargetAtTime(hz, t, .08); h.wet.gain.setTargetAtTime((r.via ? .75 : .3) * h.wetness, t, .1); h.hz = hz; h.far = far;
  }
  step(ear) { this.ear = ear; if (!this.ctx) return; for (const h of this.live) this.place(h); const m = this.handset, t = this.ctx.currentTime; this.hiss.gain.setTargetAtTime(m.on * (.010 + .022 * m.up + .05 * (1 - m.signal)), t, .1); this.tear && this.tear.gain.setTargetAtTime(m.on * (1 - m.signal) * .5 * (.35 + .65 * m.up), t, .05); this.sg.gain.setTargetAtTime(.20 + .21 * m.up, t, .1); this.setAt(this.speaker, .30 - .22 * m.up, -.42 + .3 * m.up, -.36) }
  /* how loud the handset is just now, 0 to 1 */
  level() { if (!this.meter) return 0; this.meter.getFloatTimeDomainData(this.wave); let m = 0; for (const v of this.wave) m = Math.max(m, Math.abs(v)); this.lev = Math.max(m, (this.lev || 0) * .9); return Math.min(1, this.lev * 1.5) }
  say(id, o = {}) { return this.play(id, { gain: 1, ...o }) }
  quiet(sec = .4) { this.waiting = []; for (const h of [...this.live]) h.stop(sec) }
  duck(v, sec = .3) { if (this.ctx) this.mix.gain.setTargetAtTime(v, this.ctx.currentTime, sec / 3) }
  setVolume(v) { this.volume = v; if (this.master) this.master.gain.setTargetAtTime(v, this.ctx.currentTime, .03) }
  pause() { this.ctx && this.ctx.suspend() } resume() { this.ctx && this.ctx.resume() }
  any(prefix, n) { let i; do i = Math.floor(Math.random() * n); while (n > 1 && i === this['_' + prefix]); this['_' + prefix] = i; return prefix + i }
}
Sound.between = V; Sound.CAPTION = CAPTION; root.Sound = Sound;
})(globalThis);
