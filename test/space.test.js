const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'); require('../js/space.js');
const H = JSON.parse(fs.readFileSync(path.join(__dirname, '../assets/house.json'), 'utf8')), make = open => { const s = new Space(H); for (const d of open || []) s.doors[d].k = 1; return s }, R = .22;
/* everywhere someone on foot can get to from a point, on a 5 cm grid */
function reach(s, x, z) {
  const seen = new Set(), rooms = new Set(), q = [[Math.round(x * 20), Math.round(z * 20)]];
  while (q.length) { const [i, j] = q.pop(), k = i + ',' + j; if (seen.has(k)) continue; seen.add(k); rooms.add(s.room(i / 20, j / 20)); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = (i + a) / 20, Z = (j + b) / 20, p = s.push(X, Z, R); if (Math.hypot(p[0] - X, p[1] - Z) < .004) q.push([i + a, j + b]) } }
  rooms.delete(null); return rooms;
}
const wake = H.spots.wake;
test('the house has every room, door, lamp and spot the nights need', () => {
  assert.deepEqual(Object.keys(H.rooms).sort(), ['bathroom', 'bedroom', 'corner', 'cupboard', 'girl', 'hall', 'landing']); assert.deepEqual(Object.keys(H.doors).sort(), ['bathroom', 'bedroom', 'cupboard', 'girl']);
  for (const l of ['nightlight', 'hall', 'landing', 'bathroom', 'bedside', 'girlLamp', 'moon']) assert.ok(H.lamps[l], l); for (const s of ['wake', 'bed', 'under', 'phone', 'girlbed', 'girlhead', 'cam.girl', 'cam.hall', 'cam.bathroom', 'cam.bedroom']) assert.equal(H.spots[s].length, 4, s);
});
test('you can just lie under the bed, and door frames are only just taller than you', () => { assert.ok(H.slats[0] >= .32 && H.slats[1] <= .40); assert.equal(H.heights.door, 1.95) });
test('with every door open you can walk to every room but the stairs', () => { const r = reach(make(['bedroom', 'girl', 'bathroom', 'cupboard']), wake[0], wake[2]); for (const id of ['bedroom', 'hall', 'corner', 'girl', 'bathroom', 'cupboard']) assert.ok(r.has(id), id); assert.ok(!r.has('landing')) });
test('shut doors keep you where you are', () => { assert.deepEqual([...reach(make(), wake[0], wake[2])], ['bedroom']); assert.ok(!reach(make(['bedroom']), wake[0], wake[2]).has('girl')) });
test('you can get to her bed, your bed and the phone', () => { const s = make(['bedroom', 'girl']); for (const id of ['girlbed', 'bed', 'wake']) { const p = H.spots[id], q = s.push(p[0], p[2], R); assert.ok(Math.hypot(q[0] - p[0], q[1] - p[2]) < .02, id) } });
test('one big step cannot jump a wall', () => { const s = make(), p = s.walk(.5, 3, 5, 0, R); assert.equal(s.room(...p), 'hall'); const q = s.walk(.5, 3, -5, 9, R); assert.equal(s.room(...q), 'hall') });
test('walls and shut doors block sight, open ones do not', () => {
  const a = [.52, 5.5], b = [.52, 6.6]; assert.equal(make().sees(...a, ...b), false); assert.equal(make(['bedroom']).sees(...a, ...b), true); assert.equal(make().sees(.5, 1, .5, 5), true); assert.equal(make(['girl', 'bedroom']).sees(.5, 5, 4, .5), false);
});
test('sound goes round corners by the shortest open way', () => {
  const s = make(['bedroom']), far = s.path(1.3, 8.3, 7, 1), open = make(['bedroom', 'girl']).path(1.3, 8.3, 7, 1); assert.ok(far.shut >= 1 && open.shut === 0); assert.ok(open.length > 12 && open.length < 17, String(open.length)); assert.ok(open.via[1] < 6.2 && open.via[1] > 5.8, 'heard from the bedroom doorway');
  assert.equal(s.path(.5, 5, .5, 2).via, null, 'in plain sight it comes from where it is');
});
test('outside every room is null', () => assert.equal(make().room(50, 50), null));

test('a stretched hall: a step covers the ground you see, however small the steps, and comes out the far side whole', () => {
  const s = new Space({ ...H, stretch: { z: [4.94, 5.12], x: [3.95, 4.3] } }); s.stretch.z = 30; const go = d => { let z = 5.5, n = 0; while (z > 4.5 && n < 1e5) { z += s.stride('z', z, .5, -d); n++ } return n * d }; const seen = 1 + 29 * .18;
  assert.ok(Math.abs(go(.02) - seen) < .05 && Math.abs(go(.2) - seen) < .25, go(.02) + ' ' + go(.2)); assert.equal(s.stride('z', 8, 1.8, .1), .1); s.stretch.z = 1; assert.equal(s.stride('z', 5, .5, .1), .1);
});
