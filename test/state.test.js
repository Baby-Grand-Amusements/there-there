const test = require('node:test'), assert = require('node:assert'); require('../js/state.js'); const { load, save, nightsAway, DEFAULTS } = STATE;
const box = v => ({ v, getItem() { return this.v ?? null }, setItem(k, x) { this.v = String(x) } });
const fresh = { night: 1, calm: 5, worse: 0, seen: null, lastPlayed: 0, options: DEFAULTS };
test('a first visit starts at night 1 with default options', () => assert.deepEqual(load(box()), fresh));
test('storage that throws, is missing, or holds junk, starts afresh', () => {
  assert.deepEqual(load(null), fresh); assert.deepEqual(load({ getItem() { throw new Error('blocked') } }), fresh);
  for (const junk of ['', '{', 'null', '[]', '7', '"hi"', '{"options":7}', '{"night":"4"}', '{"night":99,"calm":-3,"worse":1e9,"seen":"maybe","lastPlayed":"x"}']) assert.deepEqual(load(box(junk)), fresh, junk);
});
test('bad options are replaced one at a time', () => {
  const o = load(box(JSON.stringify({ night: 4, options: { volume: 7, captions: 'yes', soft: true, look: .5, bright: null, junk: 1 } })));
  assert.equal(o.night, 4); assert.deepEqual(o.options, { ...DEFAULTS, soft: true, look: .5 });
});
test('what is saved comes back', () => { const b = box(), s = { night: 9, calm: 2, worse: 3, seen: '308', lastPlayed: 1234, options: { ...DEFAULTS, volume: .4, toggleEyes: true } }; assert.equal(save(b, s), true); assert.deepEqual(load(b), s) });
test('saving never throws', () => { assert.equal(save(null, fresh), false); assert.equal(save({ setItem() { throw new Error('full') } }, fresh), false) });
test('defaults cannot be changed by accident', () => { load(box()).options.volume = 0; assert.equal(DEFAULTS.volume, .9) });
test('nights away counts the midnights gone by', () => {
  const at = (d, h) => new Date(2026, 11, d, h).getTime();
  assert.equal(nightsAway({ lastPlayed: at(20, 9) }, at(20, 23)), 0); assert.equal(nightsAway({ lastPlayed: at(20, 23) }, at(21, 1)), 1); assert.equal(nightsAway({ lastPlayed: at(20, 1) }, at(27, 0)), 7); assert.equal(nightsAway({ lastPlayed: 0 }, at(27, 0)), 0); assert.equal(nightsAway({ lastPlayed: at(27, 0) }, at(20, 0)), 0);
});
