// There is one bowl left in the pot, and more than one of you. Whoever gets it does not forget it before the hunt is over.
import { v3, hex, rnd, UP, TAU } from './util.js';
import { C } from './battle.js';
import { whisper } from './tale.js';
const HOT = hex(0xffc860).multiplyScalar(2.4), _a = v3();
const TAKES = ['Me? You are sure? You look worse than I do.', 'I will remember this. I will. Do not laugh.', 'My mother would like you.', 'Half. We go halves. No? No. All right.', 'It is only turnip. Why am I crying? It is only turnip.'];
const PAYS = ['That was for the soup.', 'Behind me. BEHIND me!', 'Get up. I still owe you half a bowl.', 'Not this one. Not tonight.'];
// at the fire: go and stand by one of them
export function serve(f, dt) {
  const g = f.g, P = g.P, r = f.run; if (r.bowl || g.net || r.single || g.app.hold || !f.sat_ || g.scene || P.away || P.camOverride) return; if ((f.bwT = (f.bwT || 0) + dt) < 2.5) return; f.bw ||= new Map(); const c = f.hearth, W = g.wolves.find(w => w.owner === P && !w.dead), l = (g.band?.up || []).filter(m => m.man && !m.dead && m.pos.distanceTo(c) < 4.4).slice(0, 5); if (W) l.push(W);
  let on = null, bd = 1.75; for (const m of l) { const d = Math.hypot(P.pos.x - m.pos.x, P.pos.z - m.pos.z) - (m === W ? 0.7 : 0); if (d < bd && !P.act) { bd = d; on = m; } }
  for (const m of l) { let w = f.bw.get(m) || 0; w = m === on ? Math.min(1, w + dt / 1.3) : Math.max(0, w - dt * 2); f.bw.set(m, w); if (m === on && f.bwOn !== m) { f.bwOn = m; g.hud?.banner('THE LAST BOWL', m === W ? 'Give it to your wolf, and it hunts harder until this is over' : 'Give it to ' + m.man.n + ', and they will not let you fall'); g.au.play('ui'); } }
  if (!on) f.bwOn = null; if (!on || f.bw.get(on) < 1) return;
  r.bowl = on === W ? 'wolf' : on.man.n; f.bw.clear(); const p = on.pos; g.au.play('heal', p); g.fx.ring(v3(p.x, p.y + 0.3, p.z), UP, 0.3, 3.4, 0.7, 0.7, HOT, 1.1); if (on === W) { W.howl?.(); whisper('', 'It licks the bowl, and then your hand, and then the bowl.'); } else { whisper(on.man.n, TAKES[(f.stage + (r.seed || 0)) % TAKES.length], 0, on); on.man.xp = (on.man.xp || 0) + 6; } g.app.keepRun?.();
}
// steam over the pot while there is one left, and the ring round whoever you are standing by
export function steam(f) { const g = f.g, r = f.run, c = f.hearth; if (r.bowl || g.net || r.single || !f.bw) return; for (const [m, w] of f.bw) { if (w <= 0) continue; const L = [], n = 28, k = Math.ceil(w * n), R = 1.15; for (let i = 0; i <= k; i++) { const q = i / n * TAU, x = m.pos.x + Math.cos(q) * R, z = m.pos.z + Math.sin(q) * R; L.push(v3(x, g.w.surf(x, z) + 0.12, z)); } g.fx.line(L, 0.09, HOT, 0.95); } if (Math.random() < 0.2) g.fx.p(2, c.x + rnd(-0.1, 0.1), c.y + 1.1, c.z + rnd(-0.1, 0.1), 0, 0.7, 0, 0.14, 1.4, C.white, { a: 0.14, grow: 0.5 }); }
// the wolf that ate runs on it
export function fed(P, r) { if (r?.bowl === 'wolf') P.m.wolf = (P.m.wolf || 1) * 1.35; }
// the blow that would have put you down lands on somebody else
export function stepIn(p, o) {
  const g = p.g, r = g.app.run; if (!r?.bowl || r.bowl === 'wolf' || g.net || r.paid || g.finale || p.hp > 0) return false; const m = (g.band?.up || []).find(q => q.man?.n === r.bowl && !q.dead && !q.down && !q.away); if (!m) return false;
  r.paid = 1; p.hp = p.maxhp * 0.35; p.inv = Math.max(p.inv || 0, 1.6); p.stag = 0; const s = o?.src?.pos, d = s ? _a.subVectors(s, p.pos).setY(0) : _a.copy(p.FF); if (d.lengthSq() < 0.01) d.copy(p.FF); d.normalize(); const x = p.pos.x + d.x * 0.95, z = p.pos.z + d.z * 0.95; m.pos.set(x, g.w.H(x, z), z); m.yaw = Math.atan2(d.x, d.z); m.vel.set(0, 0, 0);
  const c = m.center(v3()); g.slowT = Math.max(g.slowT, 1.3); g.freeze(0.12); g.shake(0.8); g.au.play('toll', c, 1.2); g.fx.ring(c, UP, 0.4, 7, 1.6, 0.6, C.gold, 1.4); g.fx.glow(c, C.white, 1.6, 0.2, 1.8); g.hud?.banner(m.man.n.toUpperCase() + ' STEPS IN', 'Get them back on their feet'); whisper(m.man.n, PAYS[(r.seed || 0) % PAYS.length], 0, m); const T = g.app.save.tale; if (T) T.stood = m.man.n;
  g.after(0.12, () => { if (!m.dead && !m.down) m.die({ dir: d.clone().negate(), kind: 'blade', src: o?.src || null }); }); g.app.keepRun?.(); return true;
}
