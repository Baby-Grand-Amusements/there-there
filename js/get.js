/* Downloads, with two more tries if the network trips. */
(root => {
const rest = i => new Promise(r => setTimeout(r, 450 * i * i));
root.GET = async (url, how) => { for (let i = 1; ; i++) try { const r = await fetch(url); if (!r.ok) throw new Error(url + ' ' + r.status); return await r[how]() } catch (e) { if (i > 2) throw e; await rest(i) } };
/* the same for a picture on its way to the graphics card */
root.GET.texture = (url, scene, mode) => { let i = 0; const lost = () => { if (++i > 2) { t.failed = new Error(url); t.onLost && t.onLost(t.failed); return } rest(i).then(() => { t._delayedOnError = lost; t.updateURL(url + '?' + i) }) }, t = new BABYLON.Texture(url, scene, false, true, mode, null, lost); return t };
root.GET.ready = t => new Promise((ok, no) => { if (t.isReady()) ok(); else if (t.failed) no(t.failed); else { t.onLoadObservable.addOnce(() => ok()); t.onLost = no } });
})(globalThis);
