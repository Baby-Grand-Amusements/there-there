// Pretend players that finish the whole game against the rules alone. Spoilers.
require('../js/nights.js'); const { Game } = globalThis.NIGHTS;
const rand = s => () => ((s = Math.imul(s ^ s >>> 15, 2246822519) + 0x9e3779b9 | 0) >>> 0) / 2 ** 32;
const DO = {   // what each night takes: [kind way, unkind way]
  1: [[['open', 'girl'], ['settle']]], 2: [[['tape'], ['open', 'girl'], ['settle'], ['leave', 'girl']], [['tape'], ['open', 'girl'], ['settle'], ['shut', 'girl'], ['leave', 'girl']]],
  3: [[['tape'], ['knock', 'girl'], ['open', 'girl'], ['settle']], [['tape'], ['open', 'girl'], ['settle']]], 4: [[['tape'], ['open', 'girl'], ['settle'], ['lookUnder'], ['takeBlanket'], ['giveBlanket']], [['tape'], ['open', 'girl'], ['settle']]],
  5: [[['liftPhone'], ['pass'], ['open', 'girl'], ['settle']], [['bump'], ['open', 'girl'], ['settle']]], 6: [[['tape'], ['leadGirl'], ['leave', 'bathroom'], ['settle']], [['tape'], ['curtain'], ['leadGirl'], ['leave', 'bathroom'], ['settle']]],
  7: [[['tape']]], 8: [[['findHer']], [['WAIT', 95], ['findHer']]], 9: [[['open', 'girl'], ['settle']]], 10: [[['seeDrawing']]] };
const ANY = ['tape', 'open', 'shut', 'knock', 'settle', 'leave', 'lookUnder', 'takeBlanket', 'giveBlanket', 'liftPhone', 'pass', 'bump', 'peel', 'curtain', 'leadGirl', 'lieDown', 'getUp', 'findHer', 'seeDrawing'];
exports.play = (who, seed = 1) => {
  const r = rand(seed * 7919), g = new Game(); let t = 0, ending = null; const see = ev => { for (const e of ev) if (e.type === 'ending') ending = e.which };
  const wait = (s, o) => { for (let i = 0; i < s * 5 && !ending; i++) { see(g.step(.2, { room: 'hall', ...o })); t += .2 } };
  while (!ending && t < 3600) {
    const n = g.night;
    if (who === 'random') { for (let i = 0; i < 6 && g.night === n && !ending; i++) { see(g.do(ANY[r() * ANY.length | 0], ['girl', 'bathroom', 'bedroom'][r() * 3 | 0])); wait(r() * 4, { eyesShut: r() < .3 }) } if (r() < .6) continue }
    if (who === 'slow') wait(100, {});
    const [kind, unkind] = DO[n]; for (const [a, b] of who === 'wrong' && unkind || kind) { if (a === 'WAIT') wait(b, {}); else { see(g.do(a, b)); wait(3, {}) } if (g.night !== n || ending) break }
    if (g.night !== n || ending) continue;
    see(g.do('lieDown')); if (n === 7 && who === 'wrong') for (let i = 0; i < 3; i++) { wait(2, { eyesShut: true }); wait(1, {}) }
    wait(who === 'random' ? r() * 60 : 60, { eyesShut: true });
  }
  return { ending, minutes: t / 60, night: g.night, phase: g.phase, calm: g.calm, band: g.band };
};
