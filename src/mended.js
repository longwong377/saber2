// The third time you meet a great one it is not the same one. Somebody has mended it, or woken it, and it has had time to think.
import { v3, UP } from './util.js';
import { C } from './battle.js';
import { palette, pal, madeOf } from './gfx.js';
import { M } from './models.js';
import { TYPES } from './fighters.js';
import { Second } from './second.js';
import { act } from './foes.js';
import { aim, reach, within, drum, ringOn, later } from './mighty.js';
export const SECOND = {
  giant: ['The Carillon, Hung Again', 'A new bell on every foot. Jump them one by one'],
  king: ['The King, Awake', 'He throws his crown first. Stand inside it, then get out'],
  bore: ['The Old Bore', 'It ploughs a line at you. Step across, not back'],
  organG: ['The Sisters', 'One sings, and the other answers. Send back both'],
  queen: ['The Winter Queen', 'Her lamps come down in a ring. The last one is for you'],
};
const COAT = {
  giant: [0xb4cdbd, [0xc98f5a, 0.45], 0x1c2a2c, [0x58ffd4, 0.95]], king: [0x8c3a32, [0xe8c060, 0.48], 0x1a1016, [0xff5a3a, 0.95]], bore: [0x55525f, [0xd8d0c4, 0.5], 0x14141c, [0xb45aff, 0.95]],
  organG: [0x6d4060, [0xe6b64c, 0.48], 0x1c1020, [0xff7ad0, 0.95]], queen: [0xe8f0f8, [0xa8c4e0, 0.5], 0x2a3a58, [0x86d8ff, 0.95]],
};
const TURN = { giant: ['EVERY BELL AT ONCE', 'It does not stop to breathe now'], king: ['HE STANDS UP', 'He has put the crown back on'], bore: ['IT IS TIRED OF DIGGING', 'It wants to see you'], organG: ['BOTH TOGETHER', 'Neither will wait for the other'], queen: ['THE LAMPS GO OUT', 'She can see you without them'] };
// how many times you have stood in front of this one before
export const again = (save, k) => save?.tale?.gm?.[k] || 0;
export const metOne = (save, k) => { const T = save.tale; if (T) (T.gm ||= {})[k] = (T.gm[k] || 0) + 1; };
export const isSecond = (save, k, seed) => { const n = again(save, k); return n > 1 && (n === 2 || (seed >>> 3) % 3 > 0); };
const live = (f) => !f.dead && !(f.fell > 0) && f.tgt && !f.tgt.dead;
const A = (v) => [Math.round(v.x * 100) / 100, Math.round(v.y * 100) / 100, Math.round(v.z * 100) / 100];
const ground = (f, x, z) => v3(x, f.g.w.surf(x, z), z);
// one blow out of the ground, at a place, on a drum
const burst = (f, at, T, o = {}) => { const g = f.g, r = o.r || 3, b = aim(f, 'own', T, { at, r, red: o.red }); later(f, T, () => { if (f.dead) return; reach(f, b, o.dmg || 20, within(at.clone(), r, 4)); g.fx.puff(at, o.big ? 26 : 12, g.dust, 1.4, 12); g.fx.ring(at.clone().setY(at.y + 0.2), UP, 0.5, r * 2.1, 1.6, 0.5, o.col || C.gold, 1.2); g.au.play('boom', at, o.big ? 1.2 : 0.6); g.shake(o.big ? 0.8 : 0.35, at); g.w.mark(at.x, at.z, at.x, at.z, r * 0.45, 0.1, 0.5, 1); g.impulse(at, r + 1, 8, UP); }); return b; };
const OWN = {
  // a ring from each foot in turn, going round
  giant(f) { let T = 1; f.legs.filter(l => l.hp > 0).forEach((l, i) => { T = ringOn(f, v3(l.p.x, 0, l.p.z), 1.1 + i * 0.62, 15, 17, 40); f.g.after(i * 0.3, () => { f.g.au.play('toll', l.p, 0.8); f.g.fx.ring(l.p.clone().setY(l.p.y + 0.4), UP, 4, 0.6, 0.7, 0.5, C.gold, 1.3); }); }); return T + 0.6; },
  // six stones land round you, one to a beat, and then what they were guarding
  king(f) { const g = f.g, P = f.tgt.pos.clone(), a0 = Math.random() * 6.28; let T = 0; for (let i = 0; i < 6; i++) { T = drum(f, 1.1 + i * 0.3); const a = a0 + i * 1.047, q = ground(f, P.x + Math.sin(a) * 6.6, P.z + Math.cos(a) * 6.6), go = T - 0.95; later(f, Math.max(0.05, go), () => { if (!f.dead) act(g, 'shell', { a: A(v3(f.pos.x, f.pos.y + 3, f.pos.z)), b: A(q), T: 0.95, h: 9, r: 2.5, dmg: 11 * (g.mod.dmg ?? 1), team: 1, s: f.id }); }); } const T2 = drum(f, T + 1.05, 'big'); burst(f, ground(f, P.x, P.z), T2, { r: 4.6, red: 1, big: 1, dmg: 32, col: C.red }); return T2 + 0.8; },
  // a furrow that starts at it and goes on through you
  bore(f) { const P = f.tgt.pos, dx = P.x - f.pos.x, dz = P.z - f.pos.z, d = Math.hypot(dx, dz) || 1, n = 7, s = Math.max(3.6, Math.min(5.2, d / 4.5)); let T = 0; for (let i = 0; i < n; i++) { T = 1.15 + i * 0.2; const k = d - s * (n - 3 - i); if (k < 3) continue; const x = f.pos.x + dx / d * k, z = f.pos.z + dz / d * k; burst(f, ground(f, x, z), T, { r: 2.7, red: 1, dmg: 22, col: C.violet }); } return T + 0.7; },
  // three from one side, three from the other, and then all of it together
  organG(f) { const g = f.g; let T = 0; for (let i = 0; i < 8; i++) { T = drum(f, 1.1 + i * 0.36 + (i > 2 ? 0.3 : 0) + (i > 5 ? 0.35 : 0)); const s = i > 5 ? (i % 2 ? 1 : -1) : i < 3 ? -1 : 1, go = T - 0.95; later(f, Math.max(0.05, go), () => { const t = f.tgt; if (!live(f)) return; const y = f.yaw + Math.PI / 2, q = t.pos.clone().addScaledVector(t.vel || UP, 0.4); q.y = g.w.surf(q.x, q.z); const from = v3(f.pos.x + Math.sin(y) * 4.4 * s, f.pos.y + 5, f.pos.z + Math.cos(y) * 4.4 * s); act(g, 'shell', { a: A(from), b: A(q), T: 0.95, h: 5, r: 2.4, dmg: 10 * (g.mod.dmg ?? 1), team: 1, s: f.id }); g.au.play('shoot', from); g.fx.puff(from, 5, g.dust, 0.8, 5); }); } return T + 0.6; },
  // lamps, from the outside in
  queen(f) { const P = f.tgt.pos.clone(), a0 = Math.random() * 6.28; let T = 0; for (let i = 0; i < 9; i++) { const last = i === 8, r = last ? 0 : 9.5 - i * 0.85, a = a0 + i * 2.4; T = last ? drum(f, 1.2 + i * 0.24 + 0.45, 'big') : 1.2 + i * 0.24; const go = Math.max(0.05, T - 1.1); later(f, go, () => { if (!live(f)) return; const q = last ? f.tgt.pos : P, at = ground(f, q.x + Math.sin(a) * r, q.z + Math.cos(a) * r), top = at.clone().setY(at.y + 26), L = T - go, g = f.g; burst(f, at, L, { r: last ? 3.6 : 2.6, dmg: last ? 26 : 15, big: last, col: C.ice }); let t = 0; g.actors.push({ blow() {}, update(dt) { t += dt; return t < L; }, draw() { const u = Math.min(1, t / L), y = top.y + (at.y - top.y) * u * u, p = v3(at.x, y, at.z); g.fx.glow(p, C.ice, last ? 2.2 : 1.4, 0.05, 1); g.fx.line([p, p.clone().setY(y + 5)], 0.12, C.ice, 0.6); g.gfx.light(p, C.ice, 10, 1.6); } }); }); } return T + 0.8; },
};
export const coat = (k) => palette('s2' + k, COAT[k], madeOf(k)?.join(' '));
// what it was, made into what it is
export function second(f) { const k = f.type; if (!SECOND[k] || f.g.net) return f; f.sec = { turn: TURN[k] }; f.halfd = 1; f.bossName = SECOND[k][0]; f.row = coat(k); let t = 7; const g = f.g;
  g.actors.push({ blow() {}, update(dt) { if (f.dead) return false; if (!live(f) || g.scene || f.due_?.length || g.P.away) return true; t -= dt; if (t > 0 || k === 'bore' && f.mode_ !== 'under' || k === 'king' && f.arms.every(a => a.k === 'stuck')) return true; t = f.halfd > 1 ? 7 : 11; const T = OWN[k](f); f.cool = Math.max(f.cool || 0, T); if (k === 'bore') f.mt = Math.max(f.mt || 0, T); if (!f.ownd) { f.ownd = 1; g.hud?.note(SECOND[k][1].split('. ')[0].toUpperCase()); } return true; } }); return f; }

// he has climbed onto the top of it, and beats the time it moves to
export function rider(f) { const g = f.g, c = new Second(g, f.pos.clone()); c.f.row = pal(TYPES.conductor.pal); c.smoke = () => {}; const at = v3(), TOP = { giant: ['bm', 'carBody', 0.92], king: ['hm', 'kHead', 0.8], organG: ['bm', 'oBody', 0.9] }[f.type]; let n = 0, b = null, sd = null;
  g.actors.push({ blow() {}, update(dt) { if (f.dead) { c.gone = true; return false; } const now = g.crowd_.now, q = g.crowd_.inc.find(q => q.f === f && q.land > now); if (q && q !== sd && q.land - now < 0.62) { sd = q; n++; b = { id: 'rd' + n, land: q.land, at: now, lead: 0.6, fol: 0.5, ang: n & 1 ? 0.7 : Math.PI - 0.7, big: q.red ? 1 : 0, red: q.red ? 1 : 0 }; } if (b && now > b.land + b.fol) b = null;
    if (TOP && f[TOP[0]]) { const B = M[TOP[1]].box; at.set((B.min.x + B.max.x) / 2, B.max.y * TOP[2], (B.min.z + B.max.z) / 2).applyMatrix4(f[TOP[0]]); } else at.copy(f.pos).setY(f.pos.y + (f.topY || 4)); const t = g.P.pos, tip = c.move(dt, at, Math.atan2(t.x - at.x, t.z - at.z), b, now); g.fx.glow(tip, C.gold, b ? 1.6 : 0.8, 0.05, b ? 1.4 : 0.7); g.gfx.light(at, C.gold, 9, 1.2); return true; } }); return c; }
