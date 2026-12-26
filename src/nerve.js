// Nerve. A crowd that has seen something it did not like holds off for a breath, and one that has lost whoever led it runs.
import { v3, rnd } from './util.js';
import { C } from './battle.js';
const UP_ = v3(0, 1, 0);
const plain = (f) => !(f.dead || f.T.boss || f.T.still || f.T.thing || f.T.duel || f.isRival || f.great || f.held || f.T.fly);
// t: how long. Never all at once: the ones furthest off are the last to know
export function shaken(g, at, R, t, team = 1) { if (g.net?.client) return 0; let n = 0; for (const f of g.fighters) { if (f.team !== team || !plain(f)) continue; const d = f.pos.distanceTo(at); if (d > R) continue; n++; g.after(0.1 + d * 0.03 + rnd(0.15), () => { if (f.dead) return; f.dread = Math.max(f.dread || 0, t * rnd(0.8, 1.2)); if (n < 9 || Math.random() < 0.4) g.fx.ring(f.center(v3()).setY(f.pos.y + 2.2), UP_, 0.5, 0.15, 0.5, 0.3, C.white, 0.6); }); } return n; }
// somebody with a gift has gone down under your hand
export function ledDown(f, o) { const g = f.g; if (!f.elite || f.elite === 5 || f.team !== 1 || !o?.src?.isPlayer || g.war || g.net?.client || g.time < (g.nerveT || 0)) return; g.nerveT = g.time + 16; if (shaken(g, f.pos, 8, 1) > 2) g.hud?.note('THEY FALL BACK'); }
// You stepped out of a blow that had your name on it. Which way you went is your own business
export function eluded(p) { const g = p.g; if (p.remote || g.net?.client) return; let b = null, bl = 0.27; for (const f of g.fighters) { const a = f.atk; if (!a || f.dead || f.team === (p.team || 0) || a.done || f.tgt !== p || !f.T?.reach || !(a.dur > 0) || f.pos.distanceTo(p.pos) > f.T.reach * 1.25 + 0.9) continue; const l = ((a.w + a.h) / 2 - a.t / a.dur) * a.dur; if (l > 0 && l < bl) { bl = l; b = f; } }
  if (!b) return; const at = p.dodgeAt; g.after(Math.min(bl + 0.01, 0.26), () => { if (p.dead || b.dead || p.near || p.dodgeAt !== at || p.t - at >= 0.28) return; p.inv = Math.max(p.inv, 0.02); p.hurt(1, { src: b, kind: 'melee', dir: v3().subVectors(p.pos, b.pos).setY(0).normalize() }); }); }
