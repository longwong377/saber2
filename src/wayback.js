// A land you come back to in the same hunt is the way you left it: the same holes, the same stumps, the same gaps where things stood.
const r2 = (v) => Math.round(v * 1000) / 1000;
// what was done to it, small enough to carry in a save
export function wounds(w) { const cut = [], gone = []; w.base.forEach((s, i) => { if (s.gone) gone.push(i); else if (s.clips.length && cut.length < 60) cut.push([i, s.clips.map(c => c.map(r2)), s.whole ? 1 : 0, s.top ? 1 : 0]); }); return { n: w.base.length, holes: w.holes.sort((a, b) => b[2] - a[2]).slice(0, 40), cut, gone }; }
export function reopen(w, o) { if (!o || o.n !== w.base.length) return false; for (const i of o.gone || []) { const s = w.base[i]; if (s && !s.gone) w.drop(s); } for (const [i, c, whole, top] of o.cut || []) { const s = w.base[i]; if (!s || s.gone) continue; s.clips = c.map(q => [...q]); s.whole = whole; if (!top) s.top = null; w._collide(s); } for (const h of o.holes || []) w.crater(...h); w.dirty = true; return true; }
