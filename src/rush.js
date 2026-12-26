// The Five: every giant there is, one after another, against the clock. The clock stops while you breathe.
import { v3, UP } from './util.js';
import { C } from './battle.js';
import { TYPES } from './fighters.js';
import { GIANTS } from './giants.js';
const ORDER = ['giant', 'bore', 'organG', 'queen', 'king'], NEAR = { giant: 46, king: 24 };
export const clock = (t) => `${t / 60 | 0}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
export function i_rush(m) { m.need = ORDER.length; m.prog = 0; m.at = -1; m.rest = 3; m.clock = 0; m.splits = []; m.stage = 3; }
export function rush(m, dt) { const g = m.g, P = g.P, app = g.app; if (m.over_) return; if (P.dead) return;
  if (m.rest > 0) { m.rest -= dt; m.line = m.at < 0 ? 'THE FIVE' : 'BREATHE'; if (m.rest > 0) return; m.at++; const k = ORDER[m.at], D = NEAR[k] ?? 40, a = P.ay, lim = g.w.rim - 14; let x = P.pos.x + Math.sin(a) * D, z = P.pos.z + Math.cos(a) * D; const r = Math.hypot(x, z); if (r > lim) { x *= lim / r; z *= lim / r; } if (Math.hypot(x - P.pos.x, z - P.pos.z) < 16) { x = P.pos.x * 0.2; z = P.pos.z * 0.2; } const f = g.spawn(k, x, z, { quiet: true }); f.maxhp = f.hp = TYPES[k].hp * (0.62 + 0.05 * m.at) * (g.mod.hp ?? 1); m.bossF = f; m.t0 = m.clock; g.hud?.banner(...GIANTS[k]); g.au.play('knell', f.pos, 2); return; }
  const f = m.bossF; if (!f.dead) { if (!f.coup_) m.clock += dt; m.flow(dt, 0.3); m.line = `${m.at + 1} OF 5   ${clock(m.clock)}`; return; }
  m.prog = m.at + 1; m.splits.push(m.clock - m.t0); for (const q of g.fighters) if (q.team === 1 && !q.dead) q.hurt(1e6, { dir: v3(0, 1, 0), kind: 'end', src: null });
  if (m.prog < ORDER.length) { m.rest = 7; const h = P.maxhp * 0.45; P.hp = Math.min(P.maxhp, P.hp + h); P.br = P.maxbr; g.fx.ring(P.center(v3()), UP, 0.4, 4, 1, 0.6, C.gold, 1); return; }
  m.over_ = 1; m.done = true; m.line = clock(m.clock); const B = app.save.best, t = Math.round(m.clock * 10) / 10, was = B.rush || 0, best = !was || t < was; if (best) B.rush = t; m.run.echoF = (m.run.echoF || 0) + 120; g.au.sting('win'); g.hud?.banner(clock(t), best ? 'Nobody has done it faster' : `Your best is ${clock(was)}`); app.saveNow(); g.after(5, () => { if (app.g === g && !P.dead) { app.tally?.(m); app.hold = true; app.input.unlock(); app.finish('All five. It is settled', best ? `${clock(t)}. Your best yet` : `${clock(t)}. Your best is ${clock(was)}`); } }); }
