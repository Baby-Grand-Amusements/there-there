/* Words on the screen: captions, prompts, the ring that fills while you hold. */
(root => {
const $ = id => document.getElementById(id), KEY = { up: ['E'], shut: ['Space'], walk: ['W', 'A', 'S', 'D'], monitor: ['Q'], wind: ['A', 'D'] };
/* a phone has no keys: name its buttons instead. The big button already says “Get up” */
const PAD = { shut: ['Eyes'], monitor: ['Monitor'] }, THUMB = { walk: ': drag on the left', wind: ': drag sideways, on the left' }, HELP = { Walk: 'Drag on the left side', Look: 'Drag on the right side', Use: 'The big button. Some things you hold.', 'Look closer': 'Tap twice on the right side', Monitor: 'The Monitor button', 'Close your eyes': 'Hold the Eyes button' };
class UI {
  constructor() { this.raised = false; this.once = false; this.list = {}; this.ends = {}; this.now = this.busy = 0; this.capEnd = Infinity; this.captions = true; this.touch = matchMedia('(pointer: coarse)').matches; document.body.classList.toggle('touch', this.touch); if (this.touch) $('keys').replaceChildren(...Object.entries(HELP).flatMap(([a, b]) => [['dt', a], ['dd', b]].map(([t, textContent]) => Object.assign(document.createElement(t), { textContent })))) }
  /* everything here keeps the game's time, so nothing runs out behind the pause screen */
  tick(dt) { this.now += dt; for (const id in this.ends) if (this.now >= this.ends[id]) this.prompt(id, ''); if (this.now >= this.capEnd) { this.capEnd = Infinity; $('cap').classList.remove('on') } }
  prompt(id, text, seconds) { delete this.ends[id]; if (text) { this.list[id] = text; if (seconds) this.ends[id] = this.now + seconds } else delete this.list[id]; this.draw() }
  clear() { this.list = {}; this.ends = {}; this.draw() }
  draw() { $('prompts').replaceChildren(...Object.entries(this.list).filter(([id]) => !this.touch || id !== 'up').map(([id, text]) => { const li = document.createElement('li'); li.append(...((this.touch ? PAD : KEY)[id] || []).map(k => Object.assign(document.createElement('kbd'), { textContent: k })), (id === 'shut' && !this.once ? 'Hold: ' : '') + text + (this.touch && THUMB[id] || '')); return li })) }
  caption(text, who, seconds) { const c = $('cap'); if (!this.captions || !text) { c.className = ''; return } const line = !!who; if (!line && this.busy > this.now) return; c.textContent = text; c.className = line ? 'on' : 'on sfx'; if (line) this.busy = this.now + seconds; this.capEnd = this.now + seconds }
  card(text, small) { const c = $('card'); if (text) c.textContent = text; c.className = text ? 'on' + (small ? ' small' : '') : '' }
  aim(t, k, lids) { const h = $('hud'), cls = (t ? 'can ' : '') + (k > 0 ? 'hold ' : '') + (lids > .3 ? 'lids' : ''); if (h.className !== cls) h.className = cls; if (t) { const s = t.label + (t.hold ? ' (hold)' : ''); if ($('what').textContent !== s) $('what').textContent = s } $('ring').style.setProperty('--k', k); if (this.touch) { const u = this.list.up ? 'Get up' : t ? t.label : 'Use'; if ($('t-use').textContent !== u) $('t-use').textContent = u } }
}
root.UI = UI;
})(globalThis);
