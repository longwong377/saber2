// The land remembers you. Where you fell there is a blade in a heap of stones. Where you have won, somebody
// keeps a fire going, with a mask on a pole beside it for each time, up to five.
import { v3, M4, clamp, rnd, UP, TAU, hex } from './util.js';
import { M } from './models.js';
import { pal } from './gfx.js';
import { C } from './battle.js';
const _m = new M4(), WARM = hex(0xffa050).multiplyScalar(2.2);
const of = (s, t) => (s.lands ||= {})[t] ||= { w: 0, fell: null };
export const landWon = (s, t) => { if (t) of(s, t).w++; };
export const landFell = (s, t, by) => { if (t) of(s, t).fell = { by: by || '', n: s.best?.hunts || 0 }; };
export function memory(g, s, t) { const L = s.lands?.[t]; if (!L || g.net || !L.fell && !L.w) return; const w = g.w, P = g.P, used = [];
  const at = (r0, r1, side) => { for (let i = 0; i < 40; i++) { const a = P.ay + side * rnd(0.35, 1.25), r = rnd(r0, r1), x = P.pos.x + Math.sin(a) * r, z = P.pos.z + Math.cos(a) * r; if (w.wet(x, z) > 0.1 || Math.hypot(x, z) > w.rim - 20) continue; const y = w.H(x, z); if (Math.abs(w.surf(x, z) - y) > 0.3 || Math.abs(w.H(x + 1.5, z) - y) > 0.8 || Math.abs(w.H(x, z + 1.5) - y) > 0.8) continue; if (w.statics.some(q => Math.hypot(q.x - x, q.z - z) < 4.5) || used.some(q => Math.hypot(q.x - x, q.z - z) < 8)) continue; const p = v3(x, y, z); used.push(p); return p; } return null; };
  const fell = L.fell && at(11, 19, 1), won = L.w && at(12, 22, -1), n = Math.min(5, L.w); if (won) for (let i = 0; i < n; i++) { const a = i / 5 * TAU + 0.6, x = won.x + Math.sin(a) * 2.3, z = won.z + Math.cos(a) * 2.3; w.addStatic('maskpole', x, w.H(x, z) - 0.1, z, a, 0.8 + 0.12 * (i % 3)); }
  if (fell) { w.addStatic('cairn', fell.x, fell.y - 0.1, fell.z, rnd(TAU), 1.7); w.mark(fell.x, fell.z, fell.x + 0.1, fell.z, 2.6, 0.1, 0.5, 1); }
  const D = v3(0.12, -1, 0.08).normalize(), S = v3().crossVectors(UP, D).normalize(), N = v3().crossVectors(D, S).normalize(), hilt = fell && fell.clone().addScaledVector(D, -2.5); let ta = 0, tb = 0, t_ = 0;
  g.actors.push({ blow() {}, update(dt) { t_ += dt; if (P.away || P.dead) return true;
    if (fell && !ta && P.pos.distanceTo(fell) < 2.6) { ta = 1; L.fell = null; P.br = P.maxbr; P.flow = 5; P.flowT = 6; g.hud?.banner('YOU FELL HERE', L0 ? `To ${L0}. Not again` : 'Not again'); g.au.play('toll', fell, 1); g.fx.ring(fell.clone().setY(fell.y + 0.3), UP, 0.5, 7, 1, 0.7, P.bcHot, 1.2); g.fx.sparks(hilt, UP, 24, P.bcHot, 7); }
    if (won) { if (Math.random() < dt * 14) g.fx.p(3, won.x + rnd(-0.2, 0.2), won.y + 0.2, won.z + rnd(-0.2, 0.2), rnd(-0.3, 0.3), rnd(1, 2.4), rnd(-0.3, 0.3), 0.1, 0.7, C.ember); if (!tb && P.pos.distanceTo(won) < 3 && P.hp < P.maxhp * 0.98) { tb = 1; const d = P.maxhp * (0.1 + 0.04 * n); P.hp = Math.min(P.maxhp, P.hp + d); g.hud?.note('THEY KEEP A FIRE FOR YOU'); g.au.play('perfect', won); g.fx.ring(won.clone().setY(won.y + 0.3), UP, 0.5, 6, 1, 0.7, WARM, 1.2); } }
    return true; },
  draw() { if (won) { const k = tb ? 0.45 : 1; const p = v3(won.x, won.y + 0.45, won.z); g.fx.glow(p, WARM, (0.9 + 0.12 * Math.sin(t_ * 11)) * k, 0.05, 0.6); g.gfx.light(p, C.ember, 11, (1.7 + 0.25 * Math.sin(t_ * 9)) * k); }
    if (fell) { _m.makeBasis(S, N, D).setPosition(hilt.x, hilt.y, hilt.z); M.fang?.draw(_m.elements, 0, pal('P' + P.id + 'w'), 0, 0, 0); g.fx.blade(hilt, D, S.clone(), 1.5, 0.06, P.bcHot, { power: ta ? 0.1 : 0.45 + 0.15 * Math.sin(t_ * 1.7), a: ta ? 0.4 : 1 }); if (!ta) { g.gfx.light(hilt, P.bcHot, 8, 1.3); g.fx.line([hilt.clone(), hilt.clone().setY(hilt.y + 4), hilt.clone().setY(hilt.y + 9)], 0.035, P.bcHot, 0.35); } } } });
  const L0 = L.fell?.by || ''; void clamp; }
