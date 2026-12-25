// What happens when two blades want the same air: reading a cut, answering it, and the lock.
import { through, apart } from './answers.js';
import { v3, M4, clamp, lerp, damp, smooth, rnd, UP, TAU } from './util.js';
import { M } from './models.js';
import { pal } from './gfx.js';
import { C } from './battle.js';
import { Trail } from './fx.js';
const _a = v3(), _b = v3(), _c = v3(), _m = new M4();
// which side a blow comes from, on your screen. x right, y up. Null if it has no side
export function side(f) { const a = f?.atk; if (!a || a.ang === undefined || a.thr) return null; return [-Math.cos(a.ang), Math.max(-0.2, Math.sin(a.ang))]; }

// the few who study you while they fight: the Hollow and the Conductor
export const master = (f) => !!(f?.isRival || (f?.T?.boss && f.T.duel));
// one cut, thrown by itself and not in a flurry. Anything else you do counts as one too
export const single = (o) => { const a = o.src?.act; return !(o.src?.isPlayer && a?.k === 'slash' && o.kind !== 'throw') || !!a.solo; };
// is it in the middle of its own swing?
export const amid = (f) => !!f.atk && !f.fin && f.atk.t / f.atk.dur > f.atk.w;
// a run of cuts at one of them, unbroken. It takes the measure of your hand, catches the next one and answers at once.
// Break it, or stop and make it come to you, and the count starts again. Host only. True when the cut is spent
export function heed(g, f, src, at, o) {
  const t = g.time, n = f.isRival ? 3 : f.phase > 2 ? 3 : 4; if (f.flee || f.pw || f.held || f.armedR === false || o.kind === 'throw' || !src?.isPlayer) return false;
  if (f.ansT > t) { g.fx.sparks(at, UP, 10, C.hot, 8); g.au.play('clash', at, 0.6); src.recoil?.(0.8); return true; }
  if (f.isRival && f.rv.style === 'needle' && f.atk?.f) f.hd = 9; // it moved first so that you would
  else if (t - (f.hdT ?? -9) > 1.1) f.hd = 0; { const id = src.act?.id ?? src.fid; if (id !== f.hdI || t - (f.hdC ?? -9) > 0.35) { f.hd = (f.hd || 0) + 1; f.hdC = t; f.hdI = id; } } f.hdT = t; /* the last one before it has you: its blade catches the light */ if (f.hd === n - 1 && f.hdG !== f.hdI) { f.hdG = f.hdI; const b = f.weapon?.tip; if (b) { g.fx.glow(b, C.red, 0.95, 0.42, 1.8); g.fx.ring(b, UP, 0.9, 0.1, 0.25, 0.34, C.red, 1.2); } g.au.play('glint', f.pos, 0.9); } if (f.hd < n) return false;
  f.hd = 0; f.ansT = t + 0.42; f.dodge = 0; f.rip = 0; f.guard = 0.5; const w = _a.subVectors(src.pos, f.pos).setY(0).normalize(); g.fx.sparks(at, w, 30, C.hot, 12); g.fx.ring(at, w, 0.1, 1.9, 0.5, 0.3, C.red, 1); g.fx.glow(at, C.white, 1.1, 0.12, 1.6); g.au.play('bind2', at); g.freeze(0.06); g.shake(0.3, at); g.hud?.note('CAUGHT'); src.recoil?.(1); if (!src.remote && !src.dead) { src.act = null; src.buf = 0; src.stag = Math.max(src.stag, 0.24); src.vel.addScaledVector(w, 5); }
  f.answer(); return true; }

// a melee blow reaches someone holding a blade. Returns true when the blow is spent
export function meet(p, f, at, d) {
  const g = p.g, a = p.act; if (!p.armed || !f?.T || p.mount) return false; const s = side(f);
  // a point is met with a point: step into it and it goes past you. It is the one thing besides your feet that answers a red one
  if (a?.k === 'thrust' && f.atk?.thr && a.t < 0.26) { counter(p, f, at, 'TURNED'); return true; } if (f.atk?.red) return false;
  // swinging without pause is no defence against one who knows how to fight
  if (master(f) && (!a?.solo || f.atk?.ans)) return false;
  if (a?.k === 'slash' && a.t < a.dur * 0.62) { const c = s ? Math.cos(a.ang) * -s[0] + Math.sin(a.ang) * s[1] : 0.6;
    if (!(a.gap > 0.14) && !f.T.duel) return false; // a cut thrown on time turns the blow. One of many that happened to be in the air does not
    if (c > 0.35 || !f.T.duel || f.fin) { counter(p, f, at); through(p, f); return true; }
    if (!p.lock_ && f.T.duel && !g.net?.client && !(p.lockCd > p.t)) { p.lock_ = new Lock(g, p, f); g.actors.push(p.lock_); return true; }
    g.fx.sparks(at, p.F, 22, C.hot, 10); g.au.play('clash', at); p.recoil(0.8); p.strike(0.8, at); g.shake(0.25); return true; }
  return false; }
// the same cut, a moment sooner
function counter(p, f, at, n = 'COUNTER') { const g = p.g; g.freeze(0.1); g.shake(0.35); g.au.play('parry', at); p.strike(1, at); g.fx.sparks(at, p.F, 30, C.hot, 13); g.fx.ring(at, p.F, 0.1, 2.8, 0.8, 0.34, p.bcHot, 1.5); g.hud?.note(n); p.stats.parries++; p.gain(10); p.br = Math.min(p.maxbr, p.br + 16); p.critT = 1.5; p.inv = Math.max(p.inv, 0.3); g.net?.parried(f, p.m.break * 1.3); f.atk = null; f.poise -= 80 * p.m.break; f.flash = 1; g.dropToken(f); apart(g, f, p); f.stagDir.copy(p.FF); if (f.poise <= 0 || !f.T.duel) { f.poise = f.poiseMax; f.stagT = f.open = f.T.boss ? 2 : 1.7; g.onBreak(f, p); } else f.stagT = 0.6; if (!g.net?.client) f.parried?.(); p.hook('parry', f); }
// guarding toward the side it comes from. 1 read it, 0 no matter, -1 fooled
export function read(p, f) { const s = side(f), l = Math.hypot(p.gz.x, p.gz.y); if (!s || l < 0.3) return 0; const c = (p.gz.x * s[0] + p.gz.y * s[1]) / l; return c > 0.5 ? 1 : c < -0.4 ? -1 : 0; }

// two blades jammed together. Whoever breathes last loses
export class Lock {
  constructor(g, p, f) { this.g = g; this.p = p; this.f = f; this.k = 0.5; this.t = 0; this.w = f.isRival ? 0.2 + f.rv.rk * 0.05 : f.T.boss ? 0.3 : 0.17; this.yaw = Math.atan2(f.pos.x - p.pos.x, f.pos.z - p.pos.z); p.act = null; p.free = false; f.atk = null; g.dropToken(f); f.stagT = 0; g.au.play('parry', p.pos); p.strike(1); g.shake(0.5); g.freeze(0.08); g.hud?.note('LOCKED. PUSH ON THE DRUM'); this.c = v3(); }
  update(dt) { this.t += dt; const { g, p, f } = this, I = g.input; if (p.dead || f.dead || p.stag > 0 || !p.armed || this.t > 9) return this.end(0); const D = _a.set(Math.sin(this.yaw), 0, Math.cos(this.yaw)); f.froz = 0.12; f.yaw = this.yaw + Math.PI; f.dir.copy(D).negate(); const want = _b.copy(p.pos).addScaledVector(D, 1.45); f.pos.x = damp(f.pos.x, want.x, 14, dt); f.pos.z = damp(f.pos.z, want.z, 14, dt); f.pos.y = g.w.H(f.pos.x, f.pos.z); p.vel.multiplyScalar(Math.exp(-12 * dt)); p.pull = { a: this.yaw, t: 0.05 }; const push = (0.5 - this.k) * 0.8; p.vel.x += D.x * -push * dt * 9; p.vel.z += D.z * -push * dt * 9;
    const c = this.c.copy(p.pos).addScaledVector(D, 0.78 + (this.k - 0.5) * 0.35); c.y += 1.42 + Math.sin(this.t * 31) * 0.012; if (f.weapon) { f.weapon.dir.copy(UP).addScaledVector(p.Rt, 0.75).addScaledVector(D, -0.2 + (this.k - 0.5) * 0.8).normalize(); f.weapon.base.copy(c).addScaledVector(f.weapon.dir, -0.62); f.weapon.tip.copy(c).addScaledVector(f.weapon.dir, 0.75); }
    this.k -= this.w * (0.55 + 0.45 * Math.sin(this.t * 2.3 + 1) ** 2) * dt; /* it goes by the drums. A push on the beat moves them; any other only makes sparks */ { const w = g.crowd_, st = Math.max(0.3, w.even(2, 0.001)), per = (w.R?.st ?? 0.31) * 2, off = Math.min(st % per, per - st % per), lat = (g.app.save?.set?.late || 0) / 1000; void lat; if (off < 0.05 && this.t - (this.bt ?? -1) > per * 0.6) { this.bt = this.t; g.fx.ring(c, D, 0.9, 0.3, 0.3, 0.16, C.white, 1.1); g.au.play('drum', c, 0.55); } if (I.pressed('attack')) { const good = off < 0.115 && this.t - (this.pt ?? -1) > per * 0.6; if (good) { this.pt = this.t; this.k += 0.165 * (1 + p.rank() * 0.08); p.strike(0.8, c); g.shake(0.28); g.freeze(0.03); g.fx.ring(c, D, 0.1, 1.8, 0.6, 0.25, p.bcHot, 1.3); g.fx.sparks(c, _c.set(rnd(-1, 1), 0.6, rnd(-1, 1)), 18, C.hot, 11); } else { this.k -= 0.02; g.au.play('clash', c, 0.35); p.strike(0.3, c); g.fx.sparks(c, _c.set(rnd(-1, 1), 0.6, rnd(-1, 1)), 6, C.hot, 6); } } } if (I.pressed('shout') && p.spend(16)) { this.k += 0.34; g.au.voice('shout', p.pos); g.fx.ring(c, D, 0.1, 2.4, 0.8, 0.3, p.bcHot, 1.3); } p.buf = 0;
    if (Math.random() < 0.8) g.fx.sparks(c, _c.set(rnd(-1, 1), rnd(-0.2, 1), rnd(-1, 1)), 3, C.hot, 5); g.fx.glow(c, C.white, 0.28 + 0.1 * Math.sin(this.t * 40), 0.05, 1.5); g.gfx.light(c, C.hot, 9, 2 + Math.sin(this.t * 37)); for (const b of p.bl) b.rg = Math.max(b.rg || 0, 0.4); g.shake(0.05);
    if (I.pressed('dash')) { p.lockCd = p.t + 2.5; p.dashes = Math.max(1, p.dashes); f.cool = 0.25; return this.end(2); }
    if (this.k >= 1) return this.end(1); if (this.k <= 0) return this.end(-1); return true; }
  end(w) { const { g, p, f } = this; p.lock_ = null; p.lockCd = p.t + 2.5; f.froz = 0; if (w === 1) { f.poise = f.poiseMax; f.stagT = f.open = f.T.boss ? 2.2 : 2; f.stagDir.copy(p.FF); g.onBreak(f, p); p.critT = 2.2; p.gain(14); g.hud?.note('BROKEN'); g.au.voice('shout', p.pos); g.shake(0.6); p.act = { k: 'slash', t: 0, dur: 0.42, ang: 0.3, heavy: true, third: true, id: p.nid++, lt: 0.2, amp: 2.2, air: false, crit: true, charge: 0, hold: false, run: false, hand: 0, lunge: p.FF.clone().multiplyScalar(7) }; } else if (w === -1) { p.stag = 0.7; p.br *= 0.4; p.vel.addScaledVector(p.FF, -11).setY(3); g.au.play('clash', p.pos); g.shake(0.6); g.hud?.note('PUSHED BACK'); f.cool = 0; p.hurt(8, { src: f, dir: p.FF.clone().negate(), kind: 'push' }); } return false; }
  draw() {}
}
// a blade pulled out of someone's hand. It circles you until the note dies
export class Stolen {
  constructor(g, p, f) { this.g = g; this.p = p; this.t = 0; this.from = (f.weapon?.base || f.pos).clone(); this.b = { base: v3(), tip: v3(), pb: v3(), pt: v3() }; this.n = 0; this.a = rnd(TAU); this.trail = new Trail(12); this.L = 1.05; this.wrow = f.wrow ?? pal('P' + p.id + 'w'); }
  update(dt) { this.t += dt; const { g, p } = this; if (p.dead || this.t > 11) { g.fx.ring(this.b.base, UP, 0.6, 0.05, 0.3, 0.3, C.red, 1); g.au.play('shard', this.b.base); return false; } const k = smooth(0, 0.35, this.t); this.a += dt * 6.5; const c = _a.copy(p.pos).setY(p.pos.y + 1.05 + Math.sin(this.t * 2.6) * 0.3); const D = _b.set(Math.cos(this.a), 0.1 * Math.sin(this.a * 2), Math.sin(this.a)).normalize(); const base = _c.copy(c).addScaledVector(D, 1.0); this.b.pb.copy(this.b.base); this.b.pt.copy(this.b.tip); this.b.base.lerpVectors(this.from, base, k); this.b.tip.copy(this.b.base).addScaledVector(D, this.L); if (!this.n) { this.b.pb.copy(this.b.base); this.b.pt.copy(this.b.tip); } this.n++; this.D = (this.D || v3()).copy(D); this.trail.push(this.b.base, this.b.tip, k, g.time); if (!p.remote && k > 0.8) g.sweep(this.b, { dmg: 20 * p.m.dmg, id: 'st' + Math.floor(this.a / TAU), src: p, w: 0.2, kind: 'throw', cutWorld: false }, dt); return true; }
  draw() { if (!this.D) return; const S = _a.crossVectors(UP, this.D).normalize().clone(), N = _b.crossVectors(this.D, S).normalize(); _m.makeBasis(S, N, this.D).setPosition(_c.copy(this.b.base).addScaledVector(this.D, -0.17)); M.fang.draw(_m.elements, 0, this.wrow, 0, 0, 0); this.g.fx.blade(this.b.base, this.D, S, this.L, 0.05, C.red, { power: 0.6, dark: 1, a: smooth(11, 10.2, this.t) }); this.trail.draw(this.g.fx, C.red, this.g.time, 0.2); }
}
void clamp; void lerp;
