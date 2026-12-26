// The bind: two blades jammed together. It is a reading contest. Their weight shifts and you lean with it; you strike on the drum;
// they gather to shove and you turn it at the last moment (and are not drawn by a false one); read them three times running and they open.
import { v3, clamp, damp, rnd, UP } from './util.js';
import { C } from './battle.js';

const _a = v3(), _b = v3(), _c = v3();
// where their weight is, as the way you must lean: left, right, high, low
export const LEAN = [[-1, 0], [1, 0], [0, 1], [0, -1]];
export const TURN = 0.24; // how late you may turn a shove, and no earlier

export class Lock {
  constructor(g, p, f) { this.g = g; this.p = p; this.f = f; this.k = 0.5; this.t = 0; const r = this.r = f.isRival ? f.rv.rk : f.T.boss ? 2 : 1; this.w = f.isRival ? 0.17 + r * 0.035 : f.T.boss ? 0.24 : 0.15; this.yaw = Math.atan2(f.pos.x - p.pos.x, f.pos.z - p.pos.z);
    this.lean = Math.random() * 4 | 0; this.every = Math.max(1.1, 2.1 - r * 0.22); this.lt = 1.2; this.moved = 0; this.match = 0; this.reads = 0; this.read_ = 1; this.open = 0; this.sv = null; this.st = rnd(1.8, 2.8); this.dull = 0; this.run = 0; this.phase = 1; this.how = 'cut';
    p.act = null; p.free = false; f.atk = null; g.dropToken(f); f.stagT = 0; g.au.play('parry', p.pos); p.strike(1); g.shake(0.5); g.freeze(0.08); g.hud?.note('LOCKED. LEAN WITH THEM'); this.c = v3(); }
  // which way you are leaning, or -1
  held(I) { const x = I.mx, y = I.my; if (Math.hypot(x, y) < 0.45) return -1; return Math.abs(x) > Math.abs(y) ? (x < 0 ? 0 : 1) : (y > 0 ? 2 : 3); }
  good(c) { const { g, p } = this; g.fx.ring(c, this.D, 0.1, 1.8, 0.6, 0.25, p.bcHot, 1.3); g.fx.sparks(c, _c.set(rnd(-1, 1), 0.6, rnd(-1, 1)), 18, C.hot, 11); p.strike(0.8, c); g.shake(0.28); g.freeze(0.03); }
  bad(c, n = 6) { const { g, p } = this; g.au.play('clash', c, 0.35); p.strike(0.3, c); g.fx.sparks(c, _c.set(rnd(-1, 1), 0.6, rnd(-1, 1)), n, C.hot, 6); }
  update(dt) { this.t += dt; const { g, p, f } = this, I = g.input; if (p.dead || f.dead || p.stag > 0 || !p.armed || this.t > 12) return this.end(0); const D = this.D = (this.D || v3()).set(Math.sin(this.yaw), 0, Math.cos(this.yaw)); f.froz = 0.12; f.yaw = this.yaw + Math.PI; f.dir.copy(D).negate(); const want = _b.copy(p.pos).addScaledVector(D, 1.45); f.pos.x = damp(f.pos.x, want.x, 14, dt); f.pos.z = damp(f.pos.z, want.z, 14, dt); f.pos.y = g.w.H(f.pos.x, f.pos.z); p.vel.multiplyScalar(Math.exp(-12 * dt)); p.pull = { a: this.yaw, t: 0.05 }; const push = (0.5 - this.k) * 0.8; p.vel.x += D.x * -push * dt * 9; p.vel.z += D.z * -push * dt * 9;
    const L = LEAN[this.lean], c = this.c.copy(p.pos).addScaledVector(D, 0.78 + (this.k - 0.5) * 0.35); c.y += 1.42 + Math.sin(this.t * 31) * 0.012 + L[1] * 0.16; c.addScaledVector(p.Rt, L[0] * 0.22);
    if (f.weapon) { f.weapon.dir.copy(UP).addScaledVector(p.Rt, 0.75 - L[0] * 0.6).addScaledVector(D, -0.2 + (this.k - 0.5) * 0.8 - L[1] * 0.35).normalize(); f.weapon.base.copy(c).addScaledVector(f.weapon.dir, -0.62); f.weapon.tip.copy(c).addScaledVector(f.weapon.dir, 0.75); }
    // their weight moves
    this.moved += dt; this.lt -= dt; if (this.lt <= 0 && !this.sv && this.open <= 0) { this.lean = (this.lean + 1 + (Math.random() * 3 | 0)) % 4; this.lt = this.every * rnd(0.75, 1.35); this.moved = 0; this.read_ = 0; g.au.play('clash', c, 0.3); }
    const h = this.held(I), match = h === this.lean; this.match = match ? 1 : 0;
    // quick to follow is a read. Three running and they are open
    if (match && !this.read_) { this.read_ = 1; if (this.moved < 0.34 + (g.slack || 0)) { this.reads++; g.au.play('drum', c, 0.3); if (this.reads >= 3) { this.reads = 0; this.open = 0.75; g.au.play('warn', c); } } else this.reads = 0; }
    if (this.open > 0) { this.open -= dt; if (I.pressed('attack')) { this.how = 'wound'; this.k = 1; this.good(c); } }
    this.k -= this.w * (match ? 0.3 : 1) * (this.open > 0 ? 0 : 1) * dt;
    // the drums. A strike on the beat moves them, further if you are leaning right and further again if you have not missed
    const cr = g.crowd_, st = cr.even(2, 0.001), per = (cr.R?.st ?? 0.31) * 2, off = Math.min(st % per, per - st % per); this.phase = (st % per) / per;
    if (per - st % per < 0.05 && this.t - (this.bt ?? -1) > per * 0.6) { this.bt = this.t; g.au.play('drum', c, 0.55); }
    if (this.open <= 0 && this.how !== 'wound' && I.pressed('attack')) { if (off < 0.115 && this.t - (this.pt ?? -1) > per * 0.6) { this.pt = this.t; this.k += (match ? 0.11 + this.run * 0.015 : 0.035) * (1 + p.rank() * 0.08); if (match) this.run = Math.min(4, this.run + 1); this.good(c); } else { this.k -= 0.035; this.run = 0; this.bad(c); } }
    // the shove. The ring comes all the way in; a false one dies on the way
    this.dull = Math.max(0, this.dull - dt); this.st -= dt; if (!this.sv && this.st <= 0 && this.open <= 0) { this.sv = { t: 0, d: Math.max(0.75, 1.1 - this.r * 0.09), feint: this.r >= 2 && Math.random() < 0.35 }; this.st = rnd(2.4, 4); g.au.play('warn', c); }
    const s = this.sv; if (s) { s.t += dt; if (I.pressed('guard') && this.dull <= 0) { if (!s.feint && s.t >= s.d - TURN - (g.slack || 0)) { this.k += 0.22; if (this.k >= 1) this.how = 'turned'; this.sv = null; g.au.play('parry', c); g.hud?.note('TURNED'); this.good(c); g.freeze(0.07); } else { this.dull = 0.6; this.k -= 0.06; this.bad(c); } }
      if (this.sv) { if (s.feint && s.t > s.d * 0.68) this.sv = null; else if (s.t > s.d + 0.05) { this.sv = null; this.k -= 0.18 + this.r * 0.015; this.run = 0; this.reads = 0; g.shake(0.6); this.bad(c, 20); g.au.play('boom', c, 0.6); p.recoil(0.6); } } }
    if (I.pressed('shout') && p.spend(16)) { this.k += 0.25; g.au.voice('shout', p.pos); g.fx.ring(c, D, 0.1, 2.4, 0.8, 0.3, p.bcHot, 1.3); } p.buf = 0;
    if (Math.random() < 0.8) g.fx.sparks(c, _c.set(rnd(-1, 1), rnd(-0.2, 1), rnd(-1, 1)), this.match ? 2 : 4, C.hot, 5); g.fx.glow(c, this.open > 0 ? C.gold : C.white, 0.28 + 0.1 * Math.sin(this.t * 40) + (this.open > 0 ? 0.35 : 0), 0.05, 1.5); g.gfx.light(c, C.hot, 9, 2 + Math.sin(this.t * 37)); for (const b of p.bl) b.rg = Math.max(b.rg || 0, 0.4); g.shake(0.05);
    if (I.pressed('dash')) { p.lockCd = p.t + 2.5; p.dashes = Math.max(1, p.dashes); f.cool = 0.25; return this.end(2); }
    if (this.k >= 1) return this.end(1); if (this.k <= 0) return this.end(-1); return true; }
  // however you won it is how it ends
  end(w) { const { g, p, f } = this; p.lock_ = null; p.lockCd = p.t + 2.5; f.froz = 0; if (w === 1) { const turned = this.how === 'turned', wound = this.how === 'wound'; f.poise = f.poiseMax; f.stagT = f.open = (f.T.boss ? 2.2 : 2) + (turned ? 1 : 0); f.stagDir.copy(turned ? p.Rt : p.FF); g.onBreak(f, p); p.critT = 2.2; p.gain(wound ? 26 : 14); g.hud?.note(wound ? 'WOUND ROUND' : turned ? 'THROWN' : 'BROKEN'); g.au.voice('shout', p.pos); g.shake(0.6); p.act = { k: 'slash', t: 0, dur: 0.42, ang: wound ? -0.8 : 0.3, heavy: true, third: true, id: p.nid++, lt: 0.2, amp: 2.2, air: false, crit: true, charge: 0, hold: false, run: false, hand: 0, lunge: p.FF.clone().multiplyScalar(turned ? 3 : 7) }; if (wound && !g.net?.client) f.hurt(60 * p.m.dmg, { dir: p.FF.clone(), src: p, kind: 'blade', heavy: true, at: f.center(v3()) }); } else if (w === -1) { p.stag = 0.7; p.br *= 0.4; p.vel.addScaledVector(p.FF, -11).setY(3); g.au.play('clash', p.pos); g.shake(0.6); g.hud?.note('PUSHED BACK'); f.cool = 0; p.hurt(8, { src: f, dir: p.FF.clone().negate(), kind: 'push' }); } return false; }
  draw() {}
}
void _a; void clamp;
