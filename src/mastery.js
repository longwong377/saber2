// What a blade teaches the hand that keeps faith with it: three moves each, earned by fighting well.
//  1  after a dash.   2  after a thrust.   3  a third strike held to the end.
import { v3, clamp, rnd, angDiff, UP, TAU } from './util.js';
import { C } from './battle.js';
import { crescent } from './verses.js';
const _a = v3(), _b = v3();
export const MOVES3 = {
  fang: [['Through Cut', 'Dash, then strike'], ['Rising Tooth', 'Thrust, then strike'], ['Moon Cut', 'Hold the third strike']],
  twins: [['Scissor', 'Dash, then strike'], ['Hornet', 'Thrust, then strike'], ['Whirl', 'Hold the third strike']],
  jaw: [['Wheel', 'Dash, then strike'], ['Vault', 'Thrust, then strike'], ['Petals', 'Hold the third strike']],
  maul: [['Shoulder', 'Dash, then strike'], ['Long Drive', 'Thrust, then strike'], ['Fault', 'Hold the third strike']],
};
export const NEED3 = [25, 140, 420];
export const mastOf = (s) => (s.mast ||= {});
export const learnt = (n) => NEED3.filter(q => (n || 0) >= q).length;
const foes = (p, r) => p.g.fighters.filter(f => f.team === 1 && !f.dead && f.pos.distanceTo(p.pos) < r + f.r);
const wound = (p, f, d, o = {}) => { const at = f.center(v3()); f.hurt(d * p.m.dmg, { src: p, dir: p.FF.clone(), kind: 'blade', at, cut: f.rig ? [rnd() < 0.5 ? 1 : 3, at, v3(rnd(-1, 1), 1, rnd(-1, 1)).normalize()] : null, ...o }); };
const slash = (p, o) => { const f = p.F0; const a = p.act = { k: 'slash', solo: true, t: 0, dur: f.dur, ang: 0, heavy: true, third: false, id: p.nid++, air: false, amp: 1.85, crit: true, charge: 0, hold: false, run: false, hand: f.dual ? 2 : 0, mv: 1, ...o }; a.lt ??= a.dur * 0.6; p.combo = 0; p.comboT = 0.4; p.free = false; p.swT = p.t; p.g.net?.act?.(p, 'slash', a); return a; };
const ahead = (p, r) => { const t = p.lockOn(r); if (!t) return [p.FF.clone(), r * 0.7, null]; const d = v3().subVectors(t.pos, p.pos).setY(0), l = d.length() || 1; return [d.divideScalar(l), l, t]; };
const say = (p, i) => p.g.hud?.note(MOVES3[p.form][i][0].toUpperCase());

const DO = {
  fang: [
    // past them before they know. The cuts open when you have stopped
    (p) => { const g = p.g, [d, l] = ahead(p, 9), at = p.pos.clone(), go = clamp(l + 2.6, 5, 11), T = 0.2; slash(p, { ang: 0.12, dur: 0.46, lt: T, lunge: d.clone().multiplyScalar(go / T), amp: 1.85 }); const again = g.time - (p.tcT ?? -9) < 2.2; p.tcT = g.time; p.inv = Math.max(p.inv, 0.2); p.ghost = 0.3; g.au.play('dash', p.pos); g.after(0.34, () => { if (p.dead) return; const b = p.pos.clone(), ab = v3().subVectors(b, at).setY(0), L = ab.length() || 1; ab.divideScalar(L); g.fx.line([at.clone().setY(at.y + 1.15), b.clone().setY(b.y + 1.15)], 0.16, p.bcHot, 1); let n = 0; for (const f of g.fighters) { if (f.team !== 1 || f.dead) continue; _a.subVectors(f.pos, at).setY(0); const u = _a.dot(ab); if (u < -0.6 || u > L + 1 || _a.addScaledVector(ab, -u).length() > 1.7 + f.r) continue; { const c = f.center(v3()), h = f.hitPart ? f.hitPart(c.clone().addScaledVector(ab, -1.2), c.clone().addScaledVector(ab, 1.2), 0.5) : null; if (h) g.strike(f, h, v3(0.1, 1, 0.1).normalize(), ab.clone().multiplyScalar(24), { src: p, dmg: (again ? 26 : 56) * p.m.dmg, kind: 'blade', heavy: !again, launch: 0 }); else wound(p, f, again ? 26 : 56); } g.fx.sparks(f.center(v3()), UP, 12, p.bcHot, 9); n++; } if (n) { g.freeze(0.07); g.au.play('cut', b); p.critT = 1; } }); },
    // up you both go
    (p) => { const g = p.g, [d, l, t] = ahead(p, 5); slash(p, { ang: Math.PI / 2, dur: 0.44, lt: 0.16, lunge: d.multiplyScalar(clamp((l - 1.6) / 0.16, 0, 15)) }); g.after(0.13, () => { if (p.dead) return; p.vel.y = 10.2; p.grounded = false; p.pos.y += 0.08; p.jumps = 1; p.dashes = 2; for (const f of foes(p, 3.4)) if (_a.subVectors(f.pos, p.pos).setY(0).normalize().dot(p.FF) > 0.2 || f === t) { f.hurt(24 * p.m.dmg, { src: p, dir: UP, kind: 'blade', heavy: true }); if (!f.dead) f.launch(v3(p.FF.x * 0.6, 11, p.FF.z * 0.6), 2); } g.fx.ring(p.pos, UP, 0.3, 2.6, 0.7, 0.3, p.bcHot, 1); }); },
    (p) => { const b = crescent(p, p.F.clone(), 96 * p.m.dmg, 3.4); b.pierce = 40; b.life = 1.2; p.g.shake(0.4); p.g.au.play('rend', p.pos); }],
  twins: [
    (p) => { const g = p.g, [d, l] = ahead(p, 8); slash(p, { ang: 0.35, dur: 0.36, lt: 0.17, lunge: d.multiplyScalar(clamp((l - 1.1) / 0.17, 0, 30)) }); const id = p.nid; for (let i = 1; i <= 4; i++) g.after(0.2 + i * 0.35, () => { for (const f of p.scis?.id === id ? p.scis.l : []) if (!f.dead) { f.hurt(9 * p.m.dmg, { src: p, dir: UP, kind: 'bleed' }); g.fx.sparks(f.center(v3()), UP, 4, C.red, 4); } }); p.scis = { id, l: new Set() }; },
    (p) => { p.sting = 6; p.stingC = 1; },
    (p, a) => { a.amp = TAU * 3; a.dur = Math.max(1.05, a.dur * 1.5); a.t = a.dur * 0.3; a.whirl = 1; a.lt = a.dur; a.hand = 2; p.g.au.play('whoosh', p.pos, 1.6); }],
  jaw: [
    (p) => { slash(p, { ang: 0, amp: TAU * 2, dur: 0.62, lt: 0.4, lunge: p.FF.clone().multiplyScalar(7), whirl: 0 }); p.shell = Math.max(p.shell, 0.5); p.g.fx.ring(p.center(v3()), UP, 0.6, 3.4, 0.6, 0.4, p.bcHot, 1); for (const f of foes(p, 3)) f.stagT = Math.max(f.stagT, f.T.boss ? 0 : 0.6); },
    (p) => { const [d, l] = ahead(p, 8); p.act = null; p.vel.set(d.x * clamp(l + 1.5, 5, 10), 11.5, d.z * clamp(l + 1.5, 5, 10)); p.grounded = false; p.pos.y += 0.08; p.jumps = 1; p.inv = Math.max(p.inv, 0.35); p.flipT = 0.42; p.vault = 0.42; p.g.au.play('jump', p.pos); p.g.fx.puff(p.pos, 8, p.g.dust, 0.6, 3); },
    (p) => { for (let i = 0; i < 10; i++) { const w = i / 10 * TAU + p.ay; p.g.after((i % 2) * 0.08, () => crescent(p, v3(Math.sin(w), 0, Math.cos(w)), 40 * p.m.dmg, 1.5)); } p.g.au.play('rend', p.pos); }],
  maul: [
    (p) => { const g = p.g, [d] = ahead(p, 10), hit = new Set(); p.act = { k: 'thrust', t: 0, dur: 0.5, id: p.nid++, lt: 0.34, lunge: d.clone().multiplyScalar(23), crit: true, mv: 1 }; p.inv = Math.max(p.inv, 0.2); g.au.play('dash', p.pos); for (let i = 0; i < 8; i++) g.after(i * 0.045, () => { if (p.dead) return; for (const f of foes(p, 2)) { if (hit.has(f)) continue; hit.add(f); f.hurt(46 * p.m.dmg * p.m.slam, { src: p, dir: d, kind: 'slam', heavy: true, poise: 90 }); if (!f.dead) f.launch(v3(d.x * 12 + rnd(-2, 2), 6, d.z * 12 + rnd(-2, 2)), rnd(-4, 4)); g.shake(0.3); g.au.play('clash', f.pos, 0.8); g.fx.puff(f.pos, 7, g.dust, 0.7, 4); } }); },
    (p) => { const g = p.g, [d, l, t] = ahead(p, 6); slash(p, { ang: Math.PI / 2, dur: 0.62, lt: 0.2, lunge: d.clone().multiplyScalar(clamp((l - 1.9) / 0.2, 0, 14)) }); g.after(0.26, () => { if (p.dead) return; for (const f of foes(p, 3.9)) { if (_a.subVectors(f.pos, p.pos).setY(0).normalize().dot(p.FF) < 0.3 && f !== t) continue; f.hurt(60 * p.m.dmg * p.m.slam, { src: p, dir: d, kind: 'slam', heavy: true, poise: 120 }); if (f.dead || f.T.boss) continue; f.launch(v3(d.x * 24, 10, d.z * 24), 6); fly(p, f); } g.shake(0.6); g.freeze(0.08); g.au.play('boom', p.pos, 0.8); }); },
    (p) => { const g = p.g, F = p.FF.clone(), o = p.pos.clone(); for (let i = 1; i < 8; i++) g.after(i * 0.07, () => { const q = v3(o.x + F.x * i * 2.7 + rnd(-0.7, 0.7), 0, o.z + F.z * i * 2.7 + rnd(-0.7, 0.7)); q.y = g.w.surf(q.x, q.z); g.explode(q, 3 + i * 0.12, 40 * p.m.dmg * p.m.slam, 0, { src: p, col: p.bcHot }); }); g.shake(0.8); }],
};
// one of them, thrown hard enough to be the weapon
function fly(p, f) { const g = p.g, hit = new Set([f]); let t = 0; g.actors.push({ update(dt) { t += dt; if (t > 1.1 || (t > 0.2 && f.grounded)) { if (!f.dead) { f.hurt(30 * p.m.slam, { src: p, kind: 'crush', dir: UP }); g.fx.puff(f.pos, 10, g.dust, 0.8, 4); } return false; } for (const q of g.fighters) if (q.team === 1 && !q.dead && !hit.has(q) && q.pos.distanceTo(f.pos) < 1.5 + q.r) { hit.add(q); q.hurt(48 * p.m.slam, { src: p, kind: 'crush', dir: _b.copy(f.vel).normalize().clone(), poise: 90 }); if (!q.dead) q.launch(v3(f.vel.x * 0.5, 5, f.vel.z * 0.5), 3); g.au.play('clash', q.pos); g.fx.sparks(q.center(v3()), UP, 14, C.hot, 9); } return true; } }); }

// asked by the hand before every ordinary strike. True when a move was made instead
export function special(p) { const n = p.mst ?? 0; if (!n || p.mount || p.bare) return false; const l = DO[p.form]; if (n > 0 && p.grounded && p.t - (p.dodgeAt ?? -9) < 0.42) { p.dodgeAt = -9; say(p, 0); l[0](p); return true; } if (n > 1 && p.t - (p.thrAt ?? -9) < 0.85) { p.thrAt = -9; say(p, 1); l[1](p); return true; } return false; }
// a strike held as long as it goes, at the moment it is let go
export function full(p, a) { if ((p.mst ?? 0) < 3 || a.m3 || p.mount) return; a.m3 = 1; say(p, 2); DO[p.form][2](p, a); }
export function step(p, dt) {
  const a = p.act; if (a?.whirl) { p.vel.x += (p.wish.x * 8.5 - p.vel.x) * Math.min(1, dt * 9); p.vel.z += (p.wish.z * 8.5 - p.vel.z) * Math.min(1, dt * 9); a.lunge = p.wish.lengthSq() > 0.01 ? p.wish.clone().multiplyScalar(8.5) : null; p.whT = (p.whT || 0) - dt; if (p.whT <= 0) { p.whT = 0.16; for (const f of foes(p, 2.7)) wound(p, f, 17); } }
  if (p.sting > 0 && !p.dead) { if (p.stag > 0 || p.guard) p.sting = 0; else if (!a || a.t >= a.dur * 0.85) { p.sting--; const [d, l] = ahead(p, 4.5); p.act = { k: 'thrust', t: 0, dur: 0.12, id: p.nid++, lt: 0.06, lunge: d.multiplyScalar(clamp((l - 1.2) / 0.06, 0, 9)), crit: p.sting === 0, mv: 1 }; p.g.au.play('whoosh', p.pos, 0.6); } }
  if (p.vault > 0) { p.vault -= dt; if (p.vault <= 0 && !p.grounded) { p.act = { k: 'plunge', t: 0, dur: 3, id: p.nid++ }; p.vel.set(p.vel.x * 0.5, -22, p.vel.z * 0.5); } } }

// ------------------------------------------------ keeping count
export function keepCount(p, save, on = true) {
  const T = mastOf(save); const set = () => { p.mst = learnt(T[p.form]); }; p.on('form', set); set(); if (!on) return; const last = [];
  const add = (n) => { const k = p.form; if (p.bare || p.g.mode?.done) return; const was = learnt(T[k]); T[k] = (T[k] || 0) + n; const is = learnt(T[k]); if (is > was) { p.mst = is; const m = MOVES3[k][is - 1]; const show = () => { if (p.g.only || p.g.scene) { p.g.after(3, show); return; } p.g.hud?.banner(m[0].toUpperCase(), m[1]); p.g.au.play('perfect', p.pos); p.g.fx.ring(p.center(v3()), UP, 0.4, 5, 0.8, 0.6, p.bcHot, 1.4); }; p.g.after(0.9, show); p.g.app.saveNow(); } };
  p.on('kill', (q, f, o) => { const k = o.kind || 'blade'; const fresh = !last.includes(k); last.push(k); if (last.length > 3) last.shift(); add(0.6 + (fresh ? 0.8 : 0) + (q.chain > 9 ? 0.6 : 0) + (f.T.thr > 3 ? 1.5 : 0)); });
  p.on('parry', () => add(2.2)); p.on('deflect', (q, b, perfect) => { if (perfect) add(1); }); p.on('ghost', () => add(1.5)); p.on('hit', (q, f) => { if (q.scis && q.act?.mv && q.form === 'twins') q.scis.l.add(f); }); }
void angDiff;
