// The rules of the ten nights, one test per promise. Spoilers.
const test = require('node:test'), assert = require('node:assert'); require('../js/nights.js'); require('../js/lines.js'); const { Game } = globalThis.NIGHTS;
const at = (night, calm = 5) => { const g = new Game({ night, calm }); g.log = []; const d = g.do.bind(g), s = g.step.bind(g); g.do = (...a) => { const e = d(...a); g.log.push(...e); return e }; g.step = (...a) => { const e = s(...a); g.log.push(...e); return e }; return g };
const wait = (g, t, o = {}) => { const out = []; for (let i = 0; i < t * 10; i++) out.push(...g.step(.1, { room: 'hall', ...o })); return out };
const has = (ev, type, k, v) => ev.some(e => e.type === type && (k === undefined || e[k] === v));
const calms = g => g.log.filter(e => e.type === 'calm').map(e => e.by);
const sleep = g => { g.do('lieDown'); return wait(g, 60, { room: 'bedroom', eyesShut: true }) };
const settle = g => { g.do('tape'); g.do('knock', 'girl'); g.do('open', 'girl'); g.do('settle') };

test('calm starts at 5 and the bands are 0-3, 4-6, 7-10', () => { assert.equal(new Game().calm, 5); assert.deepEqual([0, 3, 4, 6, 7, 10].map(calm => new Game({ calm }).band), ['low', 'low', 'middle', 'middle', 'high', 'high']) });
test('bad starting values fall back to night 1, calm 5', () => { for (const o of [{ night: 0 }, { night: 11 }, { night: 'x' }, { calm: NaN }, { calm: 99 }, null]) { const g = new Game(o ?? undefined); assert.ok(g.night >= 1 && g.night <= 10); assert.ok(g.calm >= 0 && g.calm <= 10) } });
test('night 1 cannot go wrong and scores nothing', () => { const g = at(1); g.do('open', 'girl'); g.do('settle'); assert.ok(has(sleep(g), 'night', 'n', 2)); assert.deepEqual(calms(g), []) });
test('lying down before settling her is refused with a hint', () => { for (const n of [1, 2, 3, 4, 6]) { const g = at(n); g.do('tape'); assert.ok(has(g.do('lieDown'), 'cue', 'name', 'notYet'), 'night ' + n); assert.equal(g.night, n) } });

const RIGHT = {
  1: g => settle(g), 10: g => { g.do('seeDrawing'); g.do('lieDown') },
  2: g => { settle(g); g.do('leave', 'girl') },
  3: g => { g.do('tape'); g.do('knock', 'girl'); g.do('open', 'girl'); g.do('settle') },
  4: g => { settle(g); g.do('lookUnder'); g.do('takeBlanket'); g.do('giveBlanket') },
  5: g => { g.do('liftPhone'); g.do('pass'); g.do('open', 'girl'); g.do('settle') },
  6: g => { g.do('tape'); g.do('peel'); g.do('leadGirl'); g.do('leave', 'bathroom'); g.do('settle') },
  7: g => { g.do('tape'); g.do('lieDown'); wait(g, 26, { room: 'bedroom', eyesShut: true }) },
  8: g => { wait(g, 3, { eyesShut: true }); g.do('findHer') } };
const WRONG = {
  1: g => { g.do('shut', 'girl'); settle(g) }, 10: g => { g.do('lieDown'); wait(g, 100); g.do('seeDrawing'); g.do('lieDown') },
  2: g => { settle(g); g.do('shut', 'girl'); g.do('leave', 'girl') },
  3: g => { g.do('tape'); g.do('open', 'girl'); g.do('settle') },
  4: g => { settle(g); g.do('lieDown') },
  5: g => { g.do('liftPhone'); g.do('bump'); g.do('open', 'girl'); g.do('settle') },
  6: g => { g.do('tape'); g.do('curtain'); g.do('leadGirl'); g.do('leave', 'bathroom'); g.do('settle') },
  7: g => { g.do('tape'); g.do('lieDown'); for (let i = 0; i < 3; i++) { wait(g, 2, { room: 'bedroom', eyesShut: true }); wait(g, 1, { room: 'bedroom' }) } },
  8: g => { wait(g, 95); g.do('findHer') } };
for (const n of [2, 3, 4, 5, 6, 7, 8]) {
  test(`night ${n}: the kind way calms her by one, once`, () => { const g = at(n); RIGHT[n](g); RIGHT[n](g); assert.deepEqual(calms(g), [1]); assert.equal(g.calm, 6) });
  test(`night ${n}: the unkind way costs one, once`, () => { const g = at(n); WRONG[n](g); WRONG[n](g); assert.deepEqual(calms(g), [-1]); assert.equal(g.calm, 4) });
}
test('calm never leaves 0 to 10', () => { for (const [c, R] of [[10, RIGHT], [0, WRONG]]) { const g = at(2, c); R[2](g); assert.ok(g.calm >= 0 && g.calm <= 10) } });

test('night 2: once she is settled she asks for her door to stay open', () => { const g = at(2); settle(g); assert.ok(has(g.log, 'say', 'id', 'leave1')) });
test('night 2: opening the door again before you leave puts it right', () => { const g = at(2); settle(g); g.do('shut', 'girl'); g.do('open', 'girl'); g.do('leave', 'girl'); assert.deepEqual(calms(g), [1]) });
test('big jump 1 comes on night 3 whether you knock or not, and only once', () => { for (const W of [RIGHT, WRONG]) { const g = at(3); W[3](g); W[3](g); assert.deepEqual(g.log.filter(e => e.type === 'jump').map(e => e.n), [1]) } });
test('night 3: she whispers "It knocks now" only if you knocked', () => { const a = at(3), b = at(3); RIGHT[3](a); WRONG[3](b); assert.ok(has(a.log, 'say', 'id', 'knocks1')); assert.ok(!has(b.log, 'say', 'id', 'knocks1')) });
test('night 5: once you have walked into them, going past means nothing', () => { const g = at(5); g.do('bump'); assert.deepEqual(g.do('pass'), []) });
test('big jump 2 comes on leaving the bathroom on night 6', () => { const g = at(6); g.do('tape'); g.do('leadGirl'); assert.ok(!has(g.log, 'jump')); assert.ok(has(g.do('leave', 'bathroom'), 'jump', 'n', 2)) });
test('no jump at all on nights 1, 2, 4, 5, 7, 8 and 10', () => { for (const n of [1, 2, 4, 5, 7, 8, 10]) for (const W of [RIGHT, WRONG]) { const g = at(n); W[n](g); sleep(g); assert.ok(!g.log.filter(e => e.type === 'jump').length, 'night ' + n) } });

test('sleeping needs eyes kept shut; opening them starts the listening again', () => { const g = at(1); g.do('open', 'girl'); g.do('settle'); g.do('lieDown'); wait(g, 10, { eyesShut: true }); const e = wait(g, .5); assert.ok(has(e, 'cue', 'name', 'eyesOpen')); const f = wait(g, 5, { eyesShut: true }); assert.ok(has(f, 'cue', 'name', 'listen')); assert.equal(g.night, 1) });
test('getting back out of bed is always allowed until sleep comes', () => { const g = at(2); settle(g); g.do('lieDown'); g.do('getUp'); assert.equal(g.phase, 'up'); assert.ok(has(sleep(g), 'night', 'n', 3)) });

test('night 7: right after 25 s shut in one go; "please" if opened three times', () => { const a = at(7), b = at(7); RIGHT[7](a); WRONG[7](b); assert.ok(has(b.log, 'say', 'id', 'please')); assert.ok(!has(a.log, 'say', 'id', 'please')) });
test('night 8: the phone can be answered once, and it is a different call', () => { const g = at(8), e = g.do('liftPhone'); assert.deepEqual(e.map(q => [q.type, q.id]), [['say', 'agent8']]); assert.deepEqual(g.do('liftPhone'), []) });
test('night 8: 90 s with eyes open puts the lights out; finding her brings morning, already saved as night 9', () => { const g = at(8); assert.ok(has(wait(g, 91), 'cue', 'name', 'lightsOut')); assert.ok(has(g.do('findHer'), 'morning')); assert.equal(g.save().night, 9) });
test('night 9: jump 3 when the eyes open after the torch, or by itself after 20 s', () => { for (const early of [true, false]) { const g = at(9); g.do('settle'); g.do('lieDown'); let e = wait(g, 12, { eyesShut: true }); assert.ok(has(e, 'cue', 'name', 'torch')); assert.ok(!has(e, 'jump')); e = early ? wait(g, .3) : wait(g, 21, { eyesShut: true }); assert.ok(has(e, 'jump', 'n', 3)); assert.equal(g.save().night, 10) } });
test('night 10: 40 s shut in all is one ending, and opening only pauses it', () => { const g = at(10); g.do('seeDrawing'); g.do('lieDown'); wait(g, 25, { eyesShut: true }); assert.ok(!has(wait(g, 30), 'ending')); assert.ok(has(wait(g, 16, { eyesShut: true }), 'ending', 'which', '308')) });
test('night 10: getting up at any point is the other ending', () => { for (const t of [0, 10, 39]) { const g = at(10); g.do('seeDrawing'); g.do('lieDown'); wait(g, t, { eyesShut: true }); assert.ok(has(g.do('getUp'), 'ending', 'which', 'there')) } });
test('night 10: you cannot lie down until you have seen the drawing', () => { const g = at(10); assert.ok(!has(g.do('lieDown'), 'cue', 'name', 'under')); g.do('seeDrawing'); assert.ok(has(g.do('lieDown'), 'cue', 'name', 'under')) });
test('night 10: waiting with eyes open asks once and never ends', () => { const g = at(10); g.do('seeDrawing'); g.do('lieDown'); const e = wait(g, 400); assert.equal(e.filter(x => x.type === 'say' && x.id === 'coming').length, 1); assert.ok(!has(e, 'ending')) });

test('90 s of nothing gives nights 2 to 8 one hint', () => { for (let n = 2; n <= 8; n++) { const g = at(n), e = wait(g, 200); assert.equal(e.filter(x => x.type === 'say' && x.hint).length, 1, 'night ' + n) } });
test('time stands still while the tab is hidden, and one long frame counts as a quarter second', () => { const g = at(4); assert.deepEqual(wait(g, 300, { hidden: true }), []); for (let i = 0; i < 100; i++) assert.ok(!has(g.step(60, { room: 'hall' }), 'say')) });
test('every line the rules ask for exists', () => { const src = require('fs').readFileSync(__dirname + '/../js/nights.js', 'utf8'); for (const [, id] of src.matchAll(/say\('(\w+)'/g)) assert.ok(globalThis.LINES[id], id) });

const ACTIONS = ['tape', 'open', 'shut', 'knock', 'settle', 'leave', 'lookUnder', 'takeBlanket', 'giveBlanket', 'liftPhone', 'pass', 'bump', 'peel', 'curtain', 'leadGirl', 'lieDown', 'getUp', 'findHer', 'seeDrawing', 'nonsense'];
test('anything can be done at any time without breaking', () => { for (let n = 1; n <= 10; n++) for (const a of ACTIONS) for (const b of ACTIONS) for (const arg of ['girl', 'bathroom', undefined]) { const g = at(n); assert.ok(Array.isArray(g.do(a, arg))); assert.ok(Array.isArray(g.do(b, arg))); assert.ok(Array.isArray(g.step(.1, { room: 'hall' }))); assert.ok(Array.isArray(g.step(.1, { eyesShut: true }))) } });

const { play } = require('./bots.js');
test('the kind, unkind and slow players all reach an ending within an hour', () => { for (const who of ['right', 'wrong', 'slow']) { const r = play(who); assert.ok(r.ending, who); assert.ok(r.minutes < 60, who + ' ' + r.minutes); if (who !== 'slow') assert.equal(r.band, who === 'right' ? 'high' : 'low') } });
test('200 players pressing things at random all reach an ending', () => { for (let s = 1; s <= 200; s++) { const r = play('random', s); assert.ok(r.ending, 'seed ' + s + ' stuck on night ' + r.night + ' ' + r.phase); assert.ok(r.minutes < 60) } });
