/* What's remembered between visits. Never throws: if storage is blocked the game still runs. */
(root => {
const KEY = 'there-there', DEFAULTS = Object.freeze({ volume: .9, captions: true, soft: false, look: 1, bright: 1, sway: true, toggleEyes: false }), RANGE = { volume: [0, 1], look: [.2, 3], bright: [.6, 1.8] };
const num = (v, lo, hi, or) => typeof v === 'number' && v >= lo && v <= hi ? v : or, whole = (v, lo, hi, or) => Math.round(num(v, lo, hi, or));
function clean(o) {
  o = o && typeof o === 'object' ? o : {}; const p = o.options && typeof o.options === 'object' ? o.options : {}, options = {};
  for (const k in DEFAULTS) options[k] = RANGE[k] ? num(p[k], ...RANGE[k], DEFAULTS[k]) : typeof p[k] === 'boolean' ? p[k] : DEFAULTS[k];
  return { night: whole(o.night, 1, 10, 1), calm: whole(o.calm, 0, 10, 5), worse: whole(o.worse, 0, 7, 0), seen: o.seen === 'there' || o.seen === '308' ? o.seen : null, lastPlayed: num(o.lastPlayed, 0, 1e15, 0), options };
}
const load = s => { try { return clean(JSON.parse(s.getItem(KEY))) } catch { return clean() } };
const save = (s, v) => { try { s.setItem(KEY, JSON.stringify(v)); return true } catch { return false } };
const day = t => { const d = new Date(t); return Math.round(new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12).getTime() / 864e5) };
const nightsAway = (s, now) => s.lastPlayed ? Math.max(0, day(now) - day(s.lastPlayed)) : 0;
root.STATE = { load, save, nightsAway, DEFAULTS };
})(globalThis);
