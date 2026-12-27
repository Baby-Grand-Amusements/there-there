/* The rules. Knows nothing about pictures or sound: it's told what the player did and how long passed, and answers with events. SPOILERS. */
(root => {
const SLEEP = { 1: 16, 2: 20, 3: 26, 4: 22, 5: 24, 6: 28, 7: 25 };          // seconds of eyes shut, in one go
const HINTS = { 1: 'hint1', 2: 'hint2', 3: 'hint3', 4: 'hint4', 5: 'hint5', 6: 'hint6', 7: 'hint7', 8: 'hint8' };
const HINT_AFTER = 90, TORCH_AT = 9, TORCH_WAIT = 20, LAST_SLEEP = 40, STEP = .25;
const whole = (v, lo, hi, or) => Number.isFinite(v) && v >= lo && v <= hi ? Math.round(v) : or;
const say = (id, o) => ({ type: 'say', id, ...o }), cue = (name, o) => ({ type: 'cue', name, ...o });

class Game {
  constructor(o) { o = o || {}; this.calm = whole(o.calm, 0, 10, 5); this.worse = whole(o.worse, 0, 7, 0); this.begin(whole(o.night, 1, 10, 1)) }
  begin(n) { this.night = n; this.phase = 'up'; this.f = {}; this.doors = { girl: false, bathroom: false, bedroom: false }; this.idle = 0; this.shut = 0; this.total = 0; this.opened = 0; this.scored = this.hinted = false }
  get band() { return this.calm <= 3 ? 'low' : this.calm <= 6 ? 'middle' : 'high' }
  get needs() { return this.night === 9 ? TORCH_AT : this.night === 10 ? LAST_SLEEP : SLEEP[this.night] }
  save() { return { night: this.night, calm: this.calm, worse: this.worse } }

  /* A kind choice calms her by one, an unkind one costs one. Once a night, nights 2 to 8. */
  score(kind) {
    if (this.scored || this.night < 2 || this.night > 8) return [];
    this.scored = true; const by = kind ? 1 : -1; this.calm = Math.max(0, Math.min(10, this.calm + by)); this.worse = Math.max(0, Math.min(7, this.worse - by)); return [{ type: 'calm', by }];
  }
  next(n = this.night + 1) { this.begin(n); return [{ type: 'night', n }] }
  finish(which) { this.phase = 'end'; return [{ type: 'ending', which }] }

  do(action, arg) {
    if (this.phase === 'end') return []; this.idle = 0; const act = this['on_' + action]; return typeof act === 'function' ? act.call(this, arg, this.f, this.night) : [];
  }
  on_tape(_, f) { if (f.tape) return []; f.tape = true; return [cue('tapeSeen')] }
  on_open(door, f, n) {
    if (!(door in this.doors) || this.phase !== 'up') return []; if (door === 'bathroom' && n < 6) return [cue('locked')]; this.doors[door] = true;
    if (n === 3 && door === 'girl' && !f.knocked && !f.in) { f.in = true; return [...this.score(false), { type: 'jump', n: 1, how: 'slam' }] }
    if (door === 'girl') f.in = true; return [];
  }
  on_shut(door) { if (door in this.doors && this.phase === 'up') this.doors[door] = false; return [] }
  on_knock(door, f, n) {
    if (this.phase !== 'up') return []; if (n !== 3 || door !== 'girl' || f.in || f.knocked) return [cue('knock', { door })];
    f.knocked = true; return [cue('knock', { door }), { type: 'jump', n: 1, how: 'knocks' }, ...this.score(true), say('knocks1', { after: 3.2 })];
  }
  on_settle(_, f, n) {
    if (f.settled || this.phase !== 'up' || n === 7 || n === 8 || n === 10 || n === 6 && !f.led) return []; f.settled = true;
    return [cue('settled'), ...n === 1 ? [say('okay1', { after: 1.2 }), say('go1', { after: 3.4 })] : n === 2 ? [say('leave1', { after: 1.5 })] : n === 9 ? this.band === 'low' ? [say('look9low', { after: 2 })] : [say('look9', { after: 2 })] : []];
  }
  on_leave(room, f, n) {
    if (n === 2 && room === 'girl' && f.settled) return this.score(this.doors.girl);
    if (n === 6 && room === 'bathroom' && f.led && !f.out) { f.out = true; return [...this.score(!f.curtain), { type: 'jump', n: 2 }] }
    return [];
  }
  on_lookUnder(_, f, n) { if (n !== 4 || f.under || this.phase !== 'up') return []; f.under = true; return [cue('hollow')] }
  on_takeBlanket(_, f) { if (!f.under || f.blanket) return []; f.blanket = true; return [cue('blanket')] }
  on_giveBlanket(_, f) { if (!f.blanket || f.gave) return []; f.gave = true; return [cue('gaveBlanket'), ...this.score(true), say('thanks4', { after: 1 })] }
  on_liftPhone(_, f, n) { if (n !== 5 && n !== 8 || f.phone) return []; f.phone = true; return [say(n === 5 ? 'agent1' : 'agent8')] }
  on_pass(_, f, n) { if (n !== 5 || f.past) return []; f.past = true; return f.bumped ? [] : [cue('holdsBreath'), ...this.score(true)] }
  on_bump(_, f, n) { if (n !== 5 || f.past || f.bumped) return []; f.bumped = true; return [cue('phoneDrops'), ...this.score(false)] }
  on_peel(_, f, n) { if (n !== 6 || f.peeled) return []; f.peeled = true; return [cue('mirror')] }
  on_curtain(_, f, n) { if (n !== 6 || f.curtain || f.out) return []; f.curtain = true; return [cue('warmBath')] }
  on_leadGirl(_, f, n) { if (n !== 6 || f.led) return []; f.led = true; return [cue('takesHand')] }
  on_findHer(_, f, n) { if (n !== 8) return []; const s = this.score(!f.dark); this.begin(9); return [...s, { type: 'morning' }] }
  on_seeDrawing(_, f, n) { if (n !== 10 || f.drawing) return []; f.drawing = true; return [cue('drawing', { band: this.band }), cue('clockStops', { after: 4 })] }

  on_lieDown(_, f, n) {
    if (this.phase === 'bed') return []; if (n === 8) return [cue('notYet')]; if (n === 10 ? !f.drawing : n !== 7 && !f.settled) return [cue('notYet')];
    this.phase = 'bed'; this.shut = 0; const s = n === 2 ? this.score(this.doors.girl) : n === 4 && !f.under ? this.score(false) : []; return [cue(n === 10 ? 'under' : 'inBed'), ...s];
  }
  on_getUp(_, f, n) { if (this.phase !== 'bed') return []; if (n === 10) return this.finish('there'); if (f.torch) return []; this.phase = 'up'; this.shut = 0; return [cue('outOfBed')] }

  /* now: { eyesShut, room, moving, hidden, abed } */
  step(dt, now) {
    now = now || {}; if (this.phase === 'end' || now.hidden || !(dt > 0)) return []; dt = Math.min(dt, STEP); const { f, night: n } = this, out = []; this.idle += dt;
    if (this.phase === 'up') {
      if (HINTS[n] && !this.hinted && this.idle >= HINT_AFTER) { this.hinted = true; out.push(say(HINTS[n], { hint: true })) }
      if (n === 8 && !f.dark && !now.abed) { f.open = (f.open || 0) + (now.eyesShut ? 0 : dt); if (f.open >= HINT_AFTER) { f.dark = true; out.push(cue('lightsOut')) } }
      return out;
    }
    if (now.eyesShut) {
      if (this.shut === 0) out.push(cue('listen', { again: this.opened })); this.shut += dt; this.total += dt;
      if (n === 10) return this.total >= LAST_SLEEP ? [...out, ...this.finish('308')] : out;
      if (n === 9) { if (!f.torch && this.shut >= TORCH_AT) { f.torch = true; this.shut = dt; out.push(cue('torch')) } else if (f.torch && this.shut >= TORCH_WAIT) out.push(...this.seen()); return out }
      if (this.shut >= SLEEP[n]) out.push(...n === 7 ? this.score(true) : [], ...this.next());
      return out;
    }
    if (n === 10) { f.waited = (f.waited || 0) + dt; if (f.waited >= HINT_AFTER && !f.asked) { f.asked = true; out.push(say('coming')) } return out }
    if (this.shut > 0) {
      this.shut = 0; this.opened++; if (n === 9 && f.torch) return this.seen(); out.push(cue('eyesOpen', { times: this.opened }));
      if (n === 7 && this.opened === 3) out.push(...this.score(false), say('please'));
    }
    return out;
  }
  seen() { return [{ type: 'jump', n: 3 }, ...this.next(10)] }
}
root.NIGHTS = { Game, SLEEP };
})(globalThis);
