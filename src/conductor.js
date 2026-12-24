// The Conductor. Three movements, and each one is a different fight.
//  I   the baton:   one blade against one blade. It learns the hand that does not rest.
//  II  the voices:  it goes up out of reach behind three bells. Break them and it falls.
//  III the silence: no music, no colour. Every cut you make hangs in the air, then comes back.
import { v3, clamp, smooth, rnd, hex, UP, TAU } from './util.js';
import { TYPES, Fighter } from './fighters.js';
import { C } from './battle.js';
import { palette, pal } from './gfx.js';
import { Spire } from './modes.js';
import { Echo } from './echo.js';
import { heSays } from './tale.js';
import { Finale } from './finale.js';

const _a = v3(), _b = v3(), _c = v3();
const VOICE = hex(0xffc46a).multiplyScalar(2.6), COLD = hex(0xdfe8ff).multiplyScalar(2.4);
// [angle, length, windup end, cut end, lunge, flags]  r: a guard will not hold it  t: thrust  f: feint
const SETS = {
  1: [[[0.3, 1.0, 0.5, 0.7, 7], [2.8, 0.85, 0.44, 0.68, 7]], [[3.14, 1.0, 0.5, 0.7, 7], [0, 0.8, 0.42, 0.66, 7], [1.57, 1.35, 0.62, 0.77, 9]], [[0, 1.25, 0.6, 0.74, 14, 'rt']], [[2.3, 0.75, 0.74, 0.8, 0, 'f'], [-0.8, 0.95, 0.46, 0.68, 9]]],
  2: [[[0.3, 0.85, 0.46, 0.68, 8], [2.8, 0.7, 0.4, 0.66, 7], [0.3, 0.7, 0.4, 0.66, 7]], [[0, 1.1, 0.58, 0.73, 15, 'rt'], [1.57, 0.95, 0.46, 0.68, 8]], [[1.57, 1.1, 0.54, 0.72, 10]]],
  3: [[[0.2, 0.62, 0.42, 0.66, 9], [2.9, 0.52, 0.36, 0.64, 8], [-0.7, 0.52, 0.36, 0.64, 8], [2.3, 0.52, 0.36, 0.64, 8], [1.57, 1.0, 0.58, 0.73, 11]], [[0, 0.85, 0.56, 0.72, 17, 'rt'], [0, 0.85, 0.56, 0.72, 17, 'rt']], [[3.14, 0.6, 0.74, 0.8, 0, 'f'], [0, 0.6, 0.38, 0.62, 10], [3.14, 0.52, 0.36, 0.62, 8], [1.57, 0.8, 0.5, 0.7, 10]]],
};
const REST = { 1: [1.0, 1.7], 2: [0.8, 1.5], 3: [0.9, 1.5] };

// one of its three voices: a bell that only sings
export class Voice extends Spire {
  update(dt) { this.spawnT = 9; super.update(dt); }
}

export class Conductor extends Fighter {
  constructor(...a) { super(...a); this.bossName = 'The Conductor'; palette('conF', [0xf3ece0, [0xe0a83c, 0.48], 0x140f18, [0xff5a30, 0.9]]); this.rowsA = Array(15).fill(this.row); this.rowsA[2] = this.rowsA[7] = this.rowsA[8] = pal('conF'); this.phase = 1; this.bells = []; this.ec = new Echo(this); this.beatT = 0; this.spec = 5; this.T = { ...this.T }; this.cool = 1.6; }
  line() { return this.phase === 2 && this.T.fly ? this.bells.length + (this.bells.length === 1 ? ' VOICE LEFT' : ' VOICES LEFT') : this.phase === 3 ? 'YOUR CUTS COME BACK' : ''; }
  // while its voices sing nothing touches it
  ward(d, o) { if (!this.T.fly || o.kind === 'end' || o.kind === 'land') return false; const g = this.g; if (d > 8 && !(this.wdT > g.time)) { this.wdT = g.time + 1.2; g.fx.ring(this.center(v3()), UP, 1, 3, 0.5, 0.35, VOICE, 1); g.au.play('knell', this.pos); if (o.src?.isPlayer) g.hud?.note(this.fin ? 'SEND THEM HOME' : 'BREAK THE VOICES'); } return true; }
  hurt(d, o = {}) { if (this.fin && !this.fin.fol) { d = this.fin.take(d, o); o = { ...o, poise: 0 }; } const r = super.hurt(d, o); if (!this.dead && !this.g.net?.client) this.turnPage(); return r; }
  turnPage() { const f = this.hp / this.maxhp; if (this.fin) return; if (this.lastly) { if (f < this.lastly && !(this.T.fly && this.bells.length)) this.last(); return; } if (this.phase === 1 && f < 0.68) this.voices(); else if (this.phase === 2 && !this.T.fly && f < 0.36) this.silence(); }
  last(o) { this.fin = new Finale(this, this.g.mode, o); if (o) this.net = null; else this.g.net?.event('last', this.id, this.fin.opts()); this.fin.begin(); if (o?.on) for (const k of this.fin.lands.slice(0, o.on)) this.fin.colour(k, 60); }
  mark(n, a, b) { const g = this.g; this.phase = n; this.atk = null; this.seq = null; this.cool = 1.4; this.rage = 0; g.dropToken(this); g.hud?.banner(a, b); g.net?.event('banner', a, b); g.au.play('knell', this.pos, 2); heSays(g, n); g.fx.ring(this.center(v3()), UP, 1, 24, 5, 1.1, n === 3 ? COLD : VOICE, 1.4); g.shake(1, this.pos); g.slowT = Math.max(g.slowT, 0.5); }

  // ------------------------------------------------ II
  voices(n = 3) { const g = this.g; this.mark(2, 'THE VOICES', n > 3 ? 'Five bells hold it up' : 'Three bells hold it up'); this.T.fly = true; this.alt = 7.5; this.grounded = false; this.stagT = 0; this.beatT = 1.8; this.bar = 0; const a0 = rnd(TAU);
    for (let i = 0; i < n; i++) { const a = a0 + i * TAU / n, R = n > 3 ? 21 : 17; let x = this.pos.x + Math.cos(a) * R, z = this.pos.z + Math.sin(a) * R; const r = Math.hypot(x, z); if (r > 140) { x *= 140 / r; z *= 140 / r; } g.w.push(x, z, 2.5); x = g.w._px; z = g.w._pz; const f = g.spawn('spire', x, z, { cls: Voice, quiet: true }); f.maxhp = f.hp = 230 * (g.mod.hp ?? 1); f.pos.y = g.w.surf(x, z) - 6; this.bells.push(f); g.fx.puff(v3(x, g.w.surf(x, z), z), 22, g.dust, 1.4, 8); } }
  // the volley keeps time: four notes from one bell, then the next. Any of them can be sent back
  sing(dt) { const g = this.g, t = this.tgt; this.bells = this.bells.filter(b => !b.dead); if (!this.bells.length) return this.fallDown(); this.beatT -= dt * (1 + 0.12 * (3 - this.bells.length)); if (!t || this.beatT > 0) return; const n = this.bar++; const step = n % 6; const b = this.bells[(n / 6 | 0) % this.bells.length];
    if (step < 4) { this.beatT += 0.34; b.sw = 1; const s = b.center(v3()); s.y += 0.8; const to = t.center(v3()).addScaledVector(t.vel, 0.12); g.fire(s, to.sub(s).normalize(), { sp: 25, dmg: this.dmg * 0.42, team: this.team, src: this, big: step === 3, col: step === 3 ? C.red : VOICE }); g.au.play('struck', s, 0.8); }
    else if (step === 4) { this.beatT += 0.5; g.wave(b.pos.clone(), this.team, this.dmg * 0.6, 13, 30, { src: this }); }
    else this.beatT += 1.25; }
  fallDown() { const g = this.g; this.T.fly = false; this.grounded = false; this.vel.set(0, -16, 0); this.stagT = this.open = 4.2; this.firm = 0; this.poise = this.poiseMax; g.hud?.banner('IT FALLS', 'Now'); g.net?.event('banner', 'IT FALLS', 'Now'); g.freeze(0.12); this.cool = 0.4; }

  // one more bell, wherever it is wanted
  bell(x, z) { const f = this.g.spawn('spire', x, z, { cls: Voice, quiet: true }); f.fin = 1; this.bells.push(f); return f; }
  // the point of it, driven straight in
  tune(o, hl, hr) { const a = this.atk; if (!a?.thr) return; const k = this.k, W = this.weapon, F = this.dir, q = a.t / a.dur, e = (q < a.w ? -0.35 * smooth(0, a.w * 0.8, q) : q < a.h ? -0.35 + smooth(a.w, a.h, q) : 0.65 - 0.5 * smooth(a.h, 1, q)) - 0.7 * (a.bounce || 0), ch = _b.set(this.pos.x, this.pos.y + 1.28 * k, this.pos.z), R = _c.set(-F.z, 0, F.x); W.dir.copy(F).addScaledVector(UP, -0.12 + 0.5 * (a.bounce || 0)).normalize(); W.side.copy(R); hr.copy(ch).addScaledVector(F, (0.3 + e * 0.6) * k).addScaledVector(R, 0.12 * k); hr.y -= 0.12 * k; hl.copy(ch).addScaledVector(R, -0.4 * k).addScaledVector(F, -0.2 * k); o.gripR.copy(W.dir); o.chestYaw = -0.6 + e; o.stance = 1.4; }

  // ------------------------------------------------ III
  silence() { const g = this.g; this.mark(3, 'THE SILENCE', 'Your own cuts come back'); g.mute = 1; g.ground.snuff(1); g.net?.event('mute', 1); for (const f of g.fighters) if (f.team === this.team && f !== this && !f.dead && !f.T.boss) g.after(rnd(0.1, 0.8), () => { if (!f.dead) f.hurt(1e6, { dir: v3(0, 1, 0), kind: 'end', src: null }); }); }
  listen(dt) { this.ec.update(dt); }

  // ------------------------------------------------ the hand
  meleeMind() {} // in the air it only falls
  mind(dt, d, wish, dx, dz) { if (this.fin) return this.fin.mind(dt, d, wish, dx, dz); const g = this.g, t = this.tgt; this.cool -= dt * (g.mod.aggr ?? 1); this.spec -= dt; this.turnPage(); if (this.fin) return this.fin.mind(dt, d, wish, dx, dz);
    if (this.T.fly) { this.sing(dt); const R = 9; wish.set(dx / d, 0, dz / d).multiplyScalar(d > R + 4 ? 0.5 : 0); this.home_ = this.home_ || this.pos.clone(); return true; }
    if (this.phase === 3) this.listen(dt);
    if (this.atk) { const a = this.atk; a.t += a.land ? g.crowd_.keep(a, (a.w + a.h) / 2 * a.dur - a.t, dt) : dt; const k = a.t / a.dur; a.move = k < a.w ? (d > this.T.reach * 0.7 ? this.T.spd * 0.8 : 0) : k < a.h ? (d > 1.9 ? a.lunge : 1) : 0; a.track = k < a.w ? 8 : 1; wish.copy(this.dir); if (a.f && k > a.w) { this.next(true); return true; } if (k > a.w && !a.whoosh) { a.whoosh = 1; this.swing++; g.au.play('whoosh', this.pos, 1); } if (k >= 1) this.next(d < this.T.reach * 2.4); return true; }
    if (this.spec <= 0 && d < 24 && this.lastly) { this.spec = rnd(8, 11); if (Math.random() < 0.5) this.leap(t); else { const w = g.crowd_.next(0.7 + d / 15, 'blows') - d / 15; g.au.play('warn', this.pos); this.cool = Math.max(this.cool, w + 0.9); g.fx.ring(v3(this.pos.x, g.w.surf(this.pos.x, this.pos.z) + 0.15, this.pos.z), UP, 3, 0.3, 0.5, w, C.red, 1.2); g.after(w, () => { if (!this.dead && !this.fin) g.wave(this.pos.clone(), this.team, this.dmg * 0.6, 15, 24, { src: this }); }); } return true; }
    if (this.spec <= 0 && d < 24) { this.spec = rnd(6, 9) - this.phase * 0.7; const r = Math.random(); if (this.phase === 3 || r < 0.35) { this.leap(t); return true; } if (r < 0.7) { const n = this.phase; for (let k = 0; k < n; k++) g.after(0.35 + k * 0.6, () => { if (!this.dead) g.wave(this.pos.clone(), this.team, this.dmg * 0.7, 15, 24, { src: this }); }); g.au.play('warn', this.pos); this.cool = Math.max(this.cool, 0.6 + n * 0.55); } else this.phrase(t); }
    if (d < this.T.reach * 1.25 && this.cool <= 0 && g.token(this)) { this.begin(); return true; }
    const D = this.cool <= 0 ? 0 : 5, s = this.strafe; if (Math.random() < dt * 0.4) this.strafe *= -1; if (d > D + 1) { wish.set(dx / d, 0, dz / d).multiplyScalar(d > 10 ? 1.3 : 0.85); wish.x += dz / d * s * 0.25; wish.z -= dx / d * s * 0.25; } else if (d < D - 1) wish.set(-dx / d, 0, -dz / d).multiplyScalar(0.55); else wish.set(dz / d * s, 0, -dx / d * s).multiplyScalar(0.45); return true; }
  begin(set) { const l = SETS[this.phase]; this.seq = [...(set || l[Math.random() * l.length | 0])]; this.one(); }
  one() { const m = this.seq.shift(), fl = m[5] || '', g = this.g; this.atk = { t: 0, dur: m[1], w: m[2], h: m[3], lunge: m[4], ang: m[0], red: fl.includes('r'), thr: fl.includes('t'), f: fl.includes('f'), id: Math.random() }; const a = this.atk, cr = g.crowd_, mid = (a.w + a.h) / 2; if (a.red || m[1] > 0.9) g.au.play('warn', this.pos); if (this.lastly && !a.f && this.tgt?.isPlayer) { const L = cr.next(Math.max(0.42, a.dur * mid * 0.92), 'all'); a.dur = L / mid; a.land = cr.call(this, L); } else if (this.tgt?.isPlayer) g.telegraph(this); }
  next(on) { if (on && this.seq?.length) return this.one(); this.atk = null; const [a, b] = REST[this.phase]; this.cool = rnd(a, b); this.g.dropToken(this); }
  answer() { this.seq = [[0.4, 0.8, 0.55, 0.75, 9]]; this.one(); this.atk.ans = 1; this.g.tok.add(this); this.g.au.play('warn', this.pos); }
  // a run of notes from the baton itself
  phrase(t) { const g = this.g; for (let k = 0; k < 6; k++) g.after(0.3 + k * 0.17, () => { if (this.dead || this.stagT > 0 || !this.tgt) return; const s = this.center(v3()); s.y += 1.4; s.addScaledVector(_b.set(-this.dir.z, 0, this.dir.x), (k - 2.5) * 0.5); const to = this.tgt.center(v3()); g.fire(s, to.sub(s).normalize(), { sp: 27, dmg: this.dmg * 0.36, team: this.team, src: this, col: VOICE }); }); this.cool = Math.max(this.cool, 1.5); }
  leap(t) { const g = this.g, T = 1.05, w = g.w; this.vel.set((t.pos.x - this.pos.x) / T, 19 * (g.grav ?? 1) * T / 2, (t.pos.z - this.pos.z) / T); const l = Math.hypot(this.vel.x, this.vel.z); if (l > 30) { this.vel.x *= 30 / l; this.vel.z *= 30 / l; } this.grounded = false; this.pos.y += 0.1; this.tumble = 0; g.au.play('warn', this.pos); g.fx.puff(this.pos, 16, g.dust, 1.1, 6); g.hazards.push({ p: t.pos.clone(), r: 6, t: T, team: this.team }); g.fx.ring(v3(t.pos.x, w.surf(t.pos.x, t.pos.z) + 0.15, t.pos.z), UP, 6, 5, 0.6, T, C.red, 1.4); }
  update(dt) { super.update(dt); const g = this.g; if (this.dead) return; if (this.T.fly && this.bells.length) for (const b of this.bells) if (!b.dead) { const c = b.center(v3()); g.fx.line([c, this.center(v3())], 0.09, VOICE, 0.5 + 0.3 * Math.sin(g.time * 7)); } if (this.phase === 3 && Math.random() < dt * 14) g.fx.p(1, this.pos.x + rnd(-1, 1), this.pos.y + rnd(0, 3.6), this.pos.z + rnd(-1, 1), 0, 0.7, 0, 0.09, 1, COLD); }
  die(o = {}) { if (this.dead) return; for (const b of this.bells) if (!b.dead) b.hurt(1e6, { kind: 'end' }); this.ec.end(); this.g.mute = 0; this.g.ground.snuff(0); this.g.net?.event('mute', 0); o.imp?.multiplyScalar(0.25); super.die(o); }
  dispose() { this.g.mute = 0; super.dispose?.(); }
}
TYPES.conductor.cls = Conductor;
