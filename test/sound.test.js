// Every sound the game asks for exists, is loud enough, starts promptly and may be used. Listening to the files needs ffmpeg.
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), { execFileSync, spawnSync } = require('child_process'); require('../js/lines.js');
const A = path.join(__dirname, '../audio'), SFX = JSON.parse(fs.readFileSync(path.join(A, 'sfx.json'), 'utf8')), REC = JSON.parse(fs.readFileSync(path.join(__dirname, '../tools/recordings.json'), 'utf8'));
/* without ffmpeg those two are skipped, except on GitHub, where it should be there */
const skip = spawnSync('ffmpeg', ['-version']).status !== 0 && !process.env.CI && 'needs ffmpeg';
const pcm = f => { const b = execFileSync('ffmpeg', ['-v', 'error', '-i', f, '-ac', '1', '-ar', '22050', '-f', 'f32le', '-'], { maxBuffer: 1 << 28 }); return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + (b.length & ~3))) };
const peak = x => x.reduce((m, v) => Math.max(m, Math.abs(v)), 0), db = v => 20 * Math.log10(v + 1e-9);
const check = (name, x) => { const p = peak(x), first = x.findIndex(v => Math.abs(v) > p * .06) / 22050; assert.ok(db(p) >= -14 && db(p) <= -.3, `${name} peaks at ${db(p).toFixed(1)} dB`); assert.ok(first < .15, `${name} starts after ${first.toFixed(2)} s of nothing`) };
test('every spoken line is recorded', { skip }, () => { for (const id of Object.keys(LINES)) { const f = path.join(A, 'voice', id + '.mp3'); assert.ok(fs.existsSync(f), 'missing ' + id); check(id, pcm(f)) } });
test('every sound is there, and is as long as sfx.json says', { skip }, () => { for (const [name, s] of Object.entries(SFX)) { const x = pcm(path.join(A, 'sfx', name + '.mp3')); check(name, x); assert.ok(Math.abs(x.length / 22050 - s.t) < .12, `${name}: ${x.length / 22050} s, not ${s.t}`) } });
test('there are no leftover sound files', () => { for (const f of fs.readdirSync(path.join(A, 'sfx'))) assert.ok(SFX[path.parse(f).name], f); for (const f of fs.readdirSync(path.join(A, 'voice'))) assert.ok(LINES[path.parse(f).name], f) });
test('enough different footsteps that they never sound copied', () => { for (const [k, n] of [['bare', 8], ['shoe', 6], ['tick', 4], ['creak', 2]]) assert.ok(Object.keys(SFX).filter(s => s.startsWith(k)).length >= n, k) });
test('every recording is public domain, and none is of a child', () => { for (const [k, r] of Object.entries(REC)) { assert.equal(r.licence, 'CC0', k); assert.ok(r.by && r.page && r.url, k); assert.ok(!/baby|child|kid|infant|girl/i.test(r.title), k) } });
test('sounds built from recordings name them', () => { for (const [k, s] of Object.entries(SFX)) for (const r of s.from) assert.ok(r === 'made' || REC[r], k + ' ' + r) });
