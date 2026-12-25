// How far from the truth are the enemies on a guest's screen? Both sides write down where everybody stands at the same moment, and the two lists are laid side by side.
//   LAB_CACHE=/tmp node --import ./tools/lab-hook.mjs tools/lab-far.mjs [ping] [jitter] [loss] [seconds] [land]
import { open } from './lab-net.mjs';
const [ping = 150, jit = 30, loss = 2, sec = 20] = process.argv.slice(2, 6).map(Number), t = process.argv[6] || 'wheat';
const T = await open(2, { q: `&ping=${ping}&jitter=${jit}&loss=${loss}` }); await T.meet(2); await T.hunt(4, { t });
await T.run(4);
for (const i of T.alive()) await T.ev(i, (i) => { globalThis.LOG = []; const F = app.frame.bind(app); app.frame = (dt) => { F(dt); const g = app.g, l = {}; if (!g?.P || g.frame % 3) return; for (const f of g.fighters) if (!f.dead && f.team === 1 && f.rig) l[f.id] = [f.pos.x, f.pos.z, f.vel.length(), f.pos.distanceTo(g.P.pos), f.atk ? 1 : 0]; LOG.push([Math.round(VT - i * 777), l]); };
  globalThis.brain = () => { const g = app.g, p = g?.P, I = app.input; if (!p || p.dead) return; const f = g.fighters.filter(q => q.team === 1 && !q.dead).sort((a, b) => a.pos.distanceTo(p.pos) - b.pos.distanceTo(p.pos))[0]; if (!f) return; p.ay = Math.atan2(f.pos.x - p.pos.x, f.pos.z - p.pos.z); I.my = f.pos.distanceTo(p.pos) > 2.4 ? 1 : 0; if (g.frame % 40 === 0) I.hit.add('attack'); }; }, i);
await T.run(sec, undefined, 1 / 30); const [A, B] = await Promise.all([0, 1].map(i => T.ev(i, () => LOG))); const M = A, all = [], near = [], jump = []; let was = {};
const at = (t) => { let lo = 0, hi = M.length - 1; while (hi - lo > 1) { const m = lo + hi >> 1; M[m][0] <= t ? lo = m : hi = m; } return [M[lo], M[hi], (t - M[lo][0]) / Math.max(1, M[hi][0] - M[lo][0])]; };
for (const [t, l] of B) { if (t < M[0][0] || t > M[M.length - 1][0]) continue; const [a, b, k] = at(t); for (const id in l) { const p = a[1][id], q = b[1][id]; if (!p || !q) continue; const x = p[0] + (q[0] - p[0]) * k, z = p[1] + (q[1] - p[1]) * k, e = Math.hypot(l[id][0] - x, l[id][1] - z); all.push(e); if (l[id][3] < 8) near.push(e); if (was[id]) jump.push(Math.hypot(l[id][0] - was[id][0], l[id][1] - was[id][1]) / 0.05); } was = l; }
const q = (l, p) => { l.sort((a, b) => a - b); return (l[Math.floor(l.length * p)] ?? 0).toFixed(2); };
console.log(`FAR ping ${ping} ${t}: all p50 ${q(all, .5)} p95 ${q(all, .95)}  near p50 ${q(near, .5)} p95 ${q(near, .95)}  speed p99 ${q(jump, .99)}  (${all.length}, ${near.length})`); await T.end(1); process.exit();
