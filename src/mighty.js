// The great ones keep time as well. Each has a set of moves it plays in order, every one of them lands on a drum,
// and whatever comes in gold can be stopped dead by one small wolf with a sword up at the right moment.
import { v3, clamp, UP, rnd, smooth } from './util.js';
import { C } from './battle.js';
import { shatter } from './fighters.js';
import { act } from './foes.js';
// seconds until a drum it likes, at least this far off
export function drum(f, lo, set = 'all') { const c = f.g.crowd_; let T = c.next(lo, set); if (T > lo * 1.7 + 0.3) T = c.next(lo, 'all'); return T > lo * 2 + 0.4 ? lo : T; }
// a blow on its way. `near` says whether this one stands where it will land. Red is to be stepped out of, gold may be turned
export function aim(f, k, T, o = {}) { const g = f.g, c = g.crowd_, b = { f, k, p: g.net?.client ? g.P : f.tgt, a: null, fin: 1, t0: c.now, land: c.now + T, T, gl: 0, red: !!o.red, part: o.part ?? 0, at: o.at?.clone(), r: o.r || 5, near: o.near, fe: o.fe ? T * 0.5 : 0 }; b.near ??= b.at ? (p) => Math.hypot(p.pos.x - b.at.x, p.pos.z - b.at.z) < b.r + 1.2 : null; c.inc.push(b); if (b.at && !o.bare) g.hazards.push({ p: b.at.clone(), r: b.r, t: T, team: 1, gold: b.red ? 0 : 1 }); g.au.play('warn', b.at || f.pos); return b; }
// how far along it is: 0 when it began, 1 when it lands
// one that hesitates looks as if it lands at half the time, stops short, draws back, and then comes
export const along = (b) => { const k = clamp(1 - (b.land - b.f.g.crowd_.now) / b.T); return !b.fe ? k : k < 0.5 ? smooth(0, 0.5, k) * 0.8 : k < 0.62 ? 0.8 - 0.28 * smooth(0.5, 0.62, k) : 0.52 + 0.48 * (k - 0.62) / 0.38; };
// everybody it reaches. A guest answers for themself and for nobody else. b.sw: it sweeps by. Whoever it touches early is struck on the drum all the same, so running at it never cheats you of your answer
export function reach(f, b, dmg, hit, lift = 0.35) { const g = f.g; for (const q of g.foesOf(1)) { if (q.dead || q.remote || q.owner?.remote || !q.isPlayer && g.net?.client) continue; if (b.sw && b.land - g.crowd_.now > 0.04) { if (hit(q)) (b.due ??= new Set()).add(q); continue; } if (!b.due?.delete(q) && !hit(q)) continue; const d = v3().subVectors(q.pos, b.at || f.pos).setY(0); if (d.lengthSq() < 0.05) d.set(rnd(-1, 1), 0, rnd(-1, 1)); q.hurt(dmg * (g.mod.dmg ?? 1), { dir: d.normalize().setY(lift).normalize(), src: f, kind: 'blast', heavy: true, mighty: 1, red: b.red, part: b.part, at: q.center(v3()) }); } }
// a thing that sweeps by touches you on the drum, not a little before it because it happens to be wide
export const timed = (b) => { const l = b.land - b.f.g.crowd_.now; return l < 0.05 || l > 0.32; };
export const within = (at, r, h = 3.4) => (q) => Math.hypot(q.pos.x - at.x, q.pos.z - at.z) < r && Math.abs(q.pos.y - at.y) < h;
// the one it was meant for. 0 stopped dead, a part of it through a guard that was merely up, 1 all of it
export function turn(p, o, d) { const g = p.g, f = o.src, a = p.act, at = p.center(v3()); if (o.red || p.mount || !f) return 1; const cut = p.armed && a && (a.k === 'slash' && a.t < a.dur * 0.62 && a.gap > 0.14 || a.k === 'thrust' && a.t < 0.26);
  if (!cut && !(p.guard && p.guardT < p.parW + (g.slack || 0) + 0.03)) { if (!p.guard) return 1; g.fx.sparks(at, UP, 26, C.hot, 10); g.au.play('clash', at, 1); g.shake(0.5); if (d * 1.5 > p.br) { p.guardBreak(d); return 0.6; } p.br -= d * 1.5; p.recoil(0.8); return 0.3; }
  f.trn = g.time; p.icpt = { p: at.clone(), t: p.t }; p.exact = !cut && p.guardT < 0.075; p.stats.parries++; p.gain(14); p.br = Math.min(p.maxbr, p.br + 30); p.critT = 2.2; p.bigT = 1; p.inv = Math.max(p.inv, 0.6); p.strike(1, at); g.freeze(0.15); g.shake(0.7); g.au.play('parry', at); g.au.play('boom', at, 0.7); const y = v3(p.pos.x, p.pos.y + 0.1, p.pos.z);
  g.fx.sparks(at, UP, 44, C.hot, 17); g.fx.glow(at, C.white, 0.8, 0.1, 0.9); g.fx.ring(at, p.F, 0.1, 3.4, 1, 0.4, p.bcHot, 1.6); g.fx.ring(y, UP, 0.6, 9, 0.9, 0.55, C.gold, 1.1); g.fx.puff(y, 7, g.dust, 0.7, 13); g.w.mark(p.pos.x, p.pos.z, p.pos.x, p.pos.z, 2.2, 0.1, 0.4, 1); g.flash(at, C.hot, 5, 3.4, 0.2);
  if (p.exact) { p.hook('exact'); g.au.play('perfect', at); } g.hud?.note(p.exact ? 'PERFECT' : 'TURNED'); p.hook('parry', f); if (g.net?.client) g.net.parried(f, o.part ?? 0); else f.turned?.(o.part ?? 0, p); return 0; }
// something it does a little later, told by the drums and not by the clock on the wall
const run = (c) => c.now - (c.skip || 0);
export function later(f, T, fn) { (f.due_ ||= []).push([run(f.g.crowd_) + T, fn]); }
export function due(f) { if (!f.due_?.length) return; const t = run(f.g.crowd_); const l = f.due_.filter(q => q[0] <= t); if (!l.length) return; f.due_ = f.due_.filter(q => q[0] > t); for (const q of l) q[1](); }
// what it does next. It knows a few phrases, plays one from end to end, and never the same one twice running
export function next(f, key, l) { if (f.songK !== key) { f.songK = key; f.songI = 0; f.phr = null; } if (!f.phr || f.songI >= f.phr.length) { const q = l.length > 1 ? l.filter(p => p !== f.phL) : l; f.phr = f.phL = q[Math.random() * q.length | 0]; f.songI = 0; } return f.phr[f.songI++]; }
// halfway it changes. It gets up out of whatever you had it in, and plays the rest faster
const HALF = { giant: ['IT RINGS FASTER NOW', 'Every step throws a ring. Jump them'], king: ['HE GETS UP AGAIN', 'Both hands now'], bore: ['IT HAS STOPPED HIDING', 'It will run at you'], organG: ['EVERY PIPE IS OPEN', 'Send them all back'], queen: ['SHE IS COMING FOR YOU', 'Stand and catch her chain'] };
export const pace = (f) => Math.sqrt(f.g.mod.aggr ?? 1) * (f.halfd > 1 ? 1.85 : f.halfd ? f.sec ? 1.55 : 1.7 : 1.35);
export function gate(f) { const g = f.g, G = f.maxhp * 0.5; if (f.halfd > (f.sec ? 1 : 0) || f.hp > G) return; f.halfd = f.sec ? 2 : 1; f.hp = G; if (!f.legs?.length || f.legs.some(l => l.hp > 0)) f.fell = Math.min(f.fell, 0.7); f.songK = null; f.cool = 2.4; g.freeze(0.12); g.slowT = Math.max(g.slowT, 0.9); g.shake(1.2, f.pos); g.au.play('knell', f.pos, 2); g.au.play('boom', f.pos, 1.2); shatter(g, f.center(v3()), v3(0, 5, 0), 22); g.fx.ring(v3(f.pos.x, g.w.surf(f.pos.x, f.pos.z) + 0.3, f.pos.z), UP, 2, 34, 4, 0.9, C.gold, 1); const w = f.sec?.turn || HALF[f.type]; if (w) { g.hud?.banner(w[0], w[1]); if (!g.net?.client) g.net?.event('banner', w[0], w[1]); } }
// a ring along the ground, let go so that it is under your feet on a drum
export function ringOn(f, at, lo, dmg, sp, max, set = 'blows') { const g = f.g, t = f.tgt, d = t ? Math.hypot(t.pos.x - at.x, t.pos.z - at.z) : 8, T = drum(f, lo + d / sp, set); later(f, Math.max(0.05, T - d / sp), () => { if (!f.dead && !(f.fell > 0)) g.wave(at.clone(), 1, dmg * (g.mod.dmg ?? 1), sp, max, { src: f }); }); return T; }
// the small notes between its big ones. Not while it is hurt, and not while you hold what you just turned
export const chain = (f, T, fn) => later(f, T, () => { if (!f.dead && !(f.fell > 0) && !(f.g.time - (f.trn ?? -9) < 3.4)) fn(); });
// stones, glass, coals: one to a beat, each at where you will be. They go back the way they came if you meet them
export function spit(f, from, n, lo, o = {}) { const g = f.g; let T = lo; for (let i = 0; i < n; i++) { T = drum(f, i ? T + (o.gap ?? 0.4) : lo); const go = Math.max(0.05, T - 0.95), L = T - go; chain(f, go, () => { const t = f.tgt; if (!t) return; const s = from(i), q = t.pos.clone().addScaledVector(t.vel || UP, 0.4 * L); q.y = g.w.surf(q.x, q.z); const r = (v) => [v.x, v.y, v.z].map(x => Math.round(x * 100) / 100); act(g, 'shell', { a: r(s), b: r(q), T: L, h: o.h ?? 7, r: 2.5, dmg: 10 * (g.mod.dmg ?? 1), team: 1, s: f.id }); g.au.play('shoot', s); g.fx.puff(s, 5, g.dust, 0.8, 5); }); } return T; }
// tell the others: what, which part, where, and the moment it lands
export const tell = (f, k, s, d, T = 0) => { const n = f.g.net; if (n && !n.client) n.event('gi', f.id, [k, s, d, n.at(T)]); };
export const left = (f, at) => at === undefined ? 0 : Math.max(0.12, (at - (f.g.net?.at(0) ?? 0)) / 1000);
