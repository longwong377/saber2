// What the sky does to a fight. Fog: nobody shoots at what they cannot see, so the guns come close. Dust: while the front goes over they are blind, and the wind takes whatever is in the air.
// Storm: it strikes the ground, and does not mind whose. Hold up a blade under it and it is yours for a while.
import { v3, UP, rnd, clamp } from './util.js';
import { C } from './battle.js';
import { G } from './gfx.js';

const _a = v3();
// how far a gun can see today. 99 is all the way
export const sight = (g) => { const t = g.w?.t; return !t || g.camp ? 99 : t.sky === 'fog' ? 17 : t.front && g.w.front > 0.7 ? 13 : 99; };

export function skyfight(g, dt) { const t = g.w?.t, P = g.P; if (!t || !P || g.camp || g.finale || g.scene || g.lesson !== undefined && g.only) return; const S = sight(g);
  if (S < 99 && !g.net?.client) for (const f of g.fighters) if (f.T.gun && f.team === 1 && !f.dead && f.tgt && !f.vol && f.pos.distanceTo(f.tgt.pos) > S) f.rel = Math.max(f.rel || 0, 0.35);
  const wd = t.front ? clamp((g.w.front || 0) * 1.4 - 0.4) : 0; if (wd > 0 && g.bolts.length) { const W = G.uWind.value, L = Math.hypot(W.x, W.y) || 1, k = 4 * wd * dt; for (const b of g.bolts) if (!b.vol && !b.home && !b.fin && !b.hung) { b.v.x += W.x / L * k; b.v.z += W.y / L * k; } }
  if (!t.storm || g.net || P.dead || P.away || g.mode?.done || !g.mode?.started) return; if (!((g.combat || 0) > 0.15)) return; g.stormT = (g.stormT ?? 7) - dt; if (g.stormT > 0) return; g.stormT = rnd(8, 13);
  const l = g.fighters.filter(f => f.team === 1 && !f.dead && !f.T.fly && f.pos.distanceTo(P.pos) < 22), q = l.length && Math.random() < 0.55 ? l[Math.random() * l.length | 0].pos : _a.copy(P.pos).addScaledVector(P.vel, 0.5); strike(g, v3(q.x + rnd(-1, 1), 0, q.z + rnd(-1, 1))); }

const WAIT = 1.5, R = 3.6;
export function strike(g, p) { p.y = g.w.surf(p.x, p.z) + 0.15; for (const [r0, r1, w, t] of [[R, R - 0.1, 0.5, WAIT], [R, 0.3, 0.9, WAIT], [R + 3, R, 0.3, 0.5]]) g.fx.ring(p.clone(), UP, r0, r1, w, t, C.pack, 1.3); /* not red: it is not theirs */ g.stormP = p; g.au.play('incoming', p); for (let i = 0; i < 7; i++) g.after(i * 0.2, () => g.fx.sparks(_a.set(p.x + rnd(-R, R) * 0.7, p.y + 0.2, p.z + rnd(-R, R) * 0.7), UP, 4, C.pack, 5));
  g.after(WAIT, () => { g.stormP = null; const P = g.P, top = p.clone().add(v3(rnd(-6, 6), 46, rnd(-6, 6))), mine = !P.dead && !P.away && P.pos.distanceTo(p) < R + 0.5, held = mine && P.guard && P.armed && !P.mount, end = held ? P.bl[0].tip.clone() : p; for (let i = 0; i < 6; i++) g.after(i * 0.035, () => g.fx.zap(top, end, C.pack, 0.2 - i * 0.025, 0.35, 3)); g.fx.glow(end, C.pack, 5, 0.25, 1.4); g.flash?.(end.clone().setY(end.y + 2), C.pack, 34, 4, 0.3); g.fx.ring(p.clone(), UP, 0.5, R + 2, 1.6, 0.4, C.pack, 1); g.au.play('boom', p, 1.2); g.au.play('zap', p, 1.3); g.shake(0.8, p); g.w.mark(p.x, p.z, p.x, p.z, 2, 0.9, 0.7, 1);
    for (const f of [...g.fighters]) if (!f.dead && f.team === 1 && f.pos.distanceTo(p) < R + (f.r ?? 0.4)) f.hurt(f.T.boss || f.isRival ? 45 : 90, { dir: _a.subVectors(f.pos, p).setY(0).normalize().clone(), src: P, kind: 'thunder', heavy: true, at: f.center(v3()), poise: 60 });
    if (held) { P.live = Math.max(P.live || 0, 7); P.br = P.maxbr; P.critT = Math.max(P.critT || 0, 3); P.gain(25); g.freeze(0.1); g.hud?.note('YOU HOLD IT'); } else if (mine && P.grounded) P.hurt(26 * (g.mod.dmg ?? 1), { dir: _a.subVectors(P.pos, p).setY(0.1).normalize().clone(), src: null, kind: 'thunder', heavy: true }); }); }
