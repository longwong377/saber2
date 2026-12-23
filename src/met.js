// Who you have met, and how many of each you have silenced.
export const keyOf = (f) => f.isRival ? 'rv:' + f.rv.style : f.type;
const book = (s) => s.foes || (s.foes = {});
export function seen(g) { const a = g.app, P = g.P; if (a.state !== 'field' || g.camp || !P || !g.mode || g.fighters.length === 0) return; const B = book(a.save); for (const f of g.fighters) { if (f.team !== 1 || f.dead || f.shown || f.hidden) continue; const k = keyOf(f); if (B[k]?.m || k === 'dummy' || f.pos.distanceToSquared(P.pos) > (f.T.fly && f.r > 1.5 ? 4900 : 1300)) continue; (B[k] || (B[k] = { n: 0 })).m = 1; } }
export function fell(g, f, o) { if (f.team !== 1 || f.type === 'dummy' || f.shown || !g.mode || g.mode.obj === 'sandbox') return; const s = o?.src || f.lastSrc; if (s && s.isPlayer && s !== g.P) return; const B = book(g.app.save), k = keyOf(f), b = B[k] || (B[k] = { n: 0 }); b.m = 1; b.n++; }
