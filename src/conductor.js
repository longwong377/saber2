// The Conductor. Three movements, and each one is a different fight.
//  I   the baton:   one blade against one blade. It learns the hand that does not rest.
//  II  the voices:  it goes up out of reach behind three bells. Break them and it falls.
//  III the silence: no music, no colour. Every cut you make hangs in the air, then comes back.
import { v3, clamp, smooth, lerp, rnd, hex, UP, TAU, M4 } from './util.js';
import { TYPES, Fighter } from './fighters.js';
import { C } from './battle.js';
import { palette, pal } from './gfx.js';
import { Cloth } from './rig.js';
import { M } from './models.js';
import { Spire } from './modes.js';
import { Echo } from './echo.js';
import { heSays } from './tale.js';
import { Finale } from './finale.js';

const _a = v3(), _b = v3(), _c = v3(), _r = new M4();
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

// the last thing he does. t: seconds since it was over
export class Bow {
  constructor(f) { this.f = f; const g = this.g = f.g; f.bow = this; this.t = 0; this.t0 = g.app.now; this.kn = 0; this.eye = f.lid ?? 0.8; this.loud = !!g.finale; this.T = this.loud ? 1.1 : 5.2; this.vy = Math.min(0, f.vel.y); f.vel.set(0, 0, 0); f.atk = null; f.tgt = null; f.stagT = 0; f.kneel = 0; f.flash = 0; this.skirt(); g.bow = this; g.actors.push(this); }
  // the skirt as it stood, but nothing in it
  skirt() { const f = this.f, g = this.g, k = f.k, rig = f.rig; if (g.gfx.quality === 'low') return; const w = 23, h = 9, L = 0.8 * k, C = this.sk = new Cloth(g.gfx, w, h, TAU * 0.112 * k, L, f.row, { taper: 3.3, g: 13, dr: 0.955, slot: (u, v) => v > 0.88 ? 1 : 3 }); rig.m[0] = 'canHips'; const e = rig.mats[0], y = f.pos.y + 0.05; C.fresh = false; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const v = j / (h - 1), a = this.ang(i, w), R = 0.112 + 0.17 * v ** 1.2 + 0.024 * v * Math.sin(a * 8), o = (i + j * w) * 3; _a.set(Math.sin(a) * R, 0.035 - 0.78 * v, Math.cos(a) * R * 0.95).applyMatrix4(e); C.p[o] = C.q[o] = _a.x; C.p[o + 1] = C.q[o + 1] = Math.max(y, _a.y); C.p[o + 2] = C.q[o + 2] = _a.z; } this.pin = (i, j, out) => { if (j) return 0; const a = this.ang(i, w); out.set(Math.sin(a) * 0.112, 0.035, Math.cos(a) * 0.106).applyMatrix4(rig.mats[0]); return 1; }; const J = rig.J; C.caps = [[J.hipL, J.kL, 0.1 * k], [J.hipR, J.kR, 0.1 * k], [J.kL, J.aL, 0.07 * k], [J.kR, J.aR, 0.07 * k]]; }
  // it lies in folds, not flat
  floor = (x, z) => { const p = this.f.pos, dx = x - p.x, dz = z - p.z, r = Math.sqrt(dx * dx + dz * dz), a = Math.atan2(dx, dz); return this.f.H(x, z) + 0.13 * clamp(r * 0.9) * clamp(2.1 - r) * (0.5 + 0.5 * Math.sin(a * 9 + 1.6 * Math.sin(a * 2 + 1) + r * 1.3)) ** 1.6; };
  ang(i, w) { return Math.PI + (i / (w - 1)) * TAU * 1.03; }
  hold(o, hl, hr) { const f = this.f, k = f.k, F = f.dir, W = f.weapon, t = this.t, Rx = -F.z, Rz = F.x, up = smooth(0.35, 0.95, t) * (1 - smooth(1.5, 2.5, t)), dn = smooth(1.45, 2.7, t), hit = Math.sin(clamp(t / 0.45) * Math.PI), kn = this.kn, br = Math.sin(t * 1.3) * 0.01 * (1 - smooth(3, 4.4, t)); o.kneel = kn; o.sink = 0.2 * kn; o.crouch = 0; o.stance = 0.5; o.tall = 0; o.quick = true; o.look.copy(F); o.look.y = 0.25 * hit + 1.5 * up - 1.5 * dn; o.look.normalize(); o.chestPitch = -0.2 * hit - 0.32 * up + 0.5 * dn; o.chestYaw = 0.12 * hit; o.chestRoll = 0.1 * dn; o.bend = 0;
    const P = f.pos, ch = _b.copy(f.rig.J.che); const put = (v, r, u, q) => v.set(ch.x + (Rx * r + F.x * q) * k, ch.y + u * k, ch.z + (Rz * r + F.z * q) * k); put(hr, 0.36 + 0.16 * up - 0.12 * dn, -0.42 + 0.3 * up - 0.12 * dn + br, 0.12 + 0.05 * up + 0.2 * dn); put(hl, -0.36 - 0.2 * up + 0.1 * dn, -0.42 + 0.36 * up - 0.14 * dn + br, 0.12 + 0.05 * up + 0.22 * dn); const y0 = P.y + 0.09 * k; if (hr.y < y0) hr.y = y0; if (hl.y < y0) hl.y = y0; W.dir.set(Rx * 0.75 + F.x * 0.35, -0.42 + 0.3 * up, Rz * 0.75 + F.z * 0.35).normalize(); W.side.set(Rx, 0, Rz); o.gripR.copy(W.dir); o.gripL.set(-Rx * 0.3 + F.x * 0.5, lerp(-0.8, 0.6, up), -Rz * 0.3 + F.z * 0.5).normalize(); }
  blow() {}
  update(dt) { const f = this.f, g = this.g; this.t = Math.max(this.t + dt, Math.min(g.app.now - this.t0, this.t + 0.05)); const t = this.t, gy = f.H(f.pos.x, f.pos.z); if (f.pos.y > gy + 0.02) { this.vy -= 26 * dt; f.pos.y = Math.max(gy, f.pos.y + this.vy * dt); } else { f.pos.y = gy; if (this.vy < -6) { this.vy = 0; g.fx.puff(f.pos, 14, g.dust, 1.2, 5); } } f.grounded = true; f.age += dt; { const P = g.P; if (P && P.away && !P.remote && !P.mount && P.body) { const y = g.w.surf(P.pos.x, P.pos.z); if (P.pos.y > y + 0.03) { P.pos.y = Math.max(y, P.pos.y - 9 * dt); P.body.setTranslation({ x: P.pos.x, y: P.pos.y + 0.9, z: P.pos.z }, false); } } } f.dead = true; f.noBlade = t > 1.7; this.kn = smooth(0.3, 0.72, t); if (t > 0.66 && !this.dn) { this.dn = 1; g.au.play('land', f.pos, 1.2); g.fx.puff(_a.copy(f.pos).setY(f.pos.y + 0.1), 14, g.dust, 0.9, 4); g.shake(0.5, f.pos); }
    if (t > 1.7 && !this.out) { this.out = 1; for (let i = 0; i < 26; i++) { _a.lerpVectors(f.weapon.base, f.weapon.tip, Math.random()); g.fx.p(3, _a.x, _a.y, _a.z, rnd(-0.6, 0.6), rnd(0.2, 2), rnd(-0.6, 0.6), 0.045, rnd(1, 2.6), VOICE); } }
    this.eye = t < 1.4 ? lerp(this.eye, 1.15, 0.2) : 1.15 * (1 - smooth(2.2, 3.1, t)); f.pose(dt); if (this.sk) { this.ct = (this.ct || 0) + dt; this.sk.update(dt, this.pin, this.floor, [], this.ct); }
    // it goes up in flakes of gold, slowly, and then all of him does
    const z = smooth(this.T, this.T + 1.5, t); if (t > 1.9 && Math.random() < 0.35 + z) { const n = z > 0 ? 7 : 1; for (let i = 0; i < n; i++) g.fx.p(3, f.pos.x + rnd(-0.8, 0.8), f.pos.y + rnd(0.1, 2.4), f.pos.z + rnd(-0.8, 0.8), rnd(-0.25, 0.25), rnd(0.3, 1.3), rnd(-0.25, 0.25), rnd(0.02, 0.05), rnd(1.5, 3.5), VOICE); } f.dz = z; if (z > 0.55) { this.sk?.show(false); f.cloak?.show(false); f.cloak?.dispose(); f.cloak = null; }
    if (z >= 1 || g.dead) { this.end(); return false; } return true; }
  draw() { if (!this.over) this.f.draw(); }
  end() { if (this.over) return; this.over = 1; this.sk?.dispose(); this.sk = null; this.f.dispose(); }
}

export class Conductor extends Fighter {
  constructor(...a) { super(...a); this.bossName = 'The Conductor'; palette('conF', [0xf3ece0, [0xe0a83c, 0.48], 0x140f18, [0xff5a30, 0.9]]); this.rowsA = Array(15).fill(this.row); this.rowsA[2] = this.rowsA[7] = this.rowsA[8] = pal('conF'); this.phase = 1; this.bells = []; this.ec = new Echo(this); this.beatT = 0; this.spec = 5; this.T = { ...this.T }; this.cool = 1.6; this.rig.m = [...this.rig.b.m]; this.rig.m[2] = 'conHead'; this.lowK = this.lowT = this.lid = this.scT = 0; }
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
  tune(o, hl, hr, dt = 0.016) { if (this.bow) return this.bow.hold(o, hl, hr); const a = this.atk; this.rest_(o, hl, hr, dt); if (!a?.thr) return; const k = this.k, W = this.weapon, F = this.dir, q = a.t / a.dur, e = (q < a.w ? -0.35 * smooth(0, a.w * 0.8, q) : q < a.h ? -0.35 + smooth(a.w, a.h, q) : 0.65 - 0.5 * smooth(a.h, 1, q)) - 0.7 * (a.bounce || 0), ch = _b.set(this.pos.x, this.pos.y + 1.28 * k, this.pos.z), R = _c.set(-F.z, 0, F.x); W.dir.copy(F).addScaledVector(UP, -0.12 + 0.5 * (a.bounce || 0)).normalize(); W.side.copy(R); hr.copy(ch).addScaledVector(F, (0.3 + e * 0.6) * k).addScaledVector(R, 0.12 * k); hr.y -= 0.12 * k; hl.copy(ch).addScaledVector(R, -0.4 * k).addScaledVector(F, -0.2 * k); o.gripR.copy(W.dir); o.chestYaw = -0.6 + e; o.stance = 1.4; }

  // between cuts the blade stands off his right shoulder, never over his face. While somebody is looking at him, and until his name has gone, it hangs at his side and the other hand asks for quiet
  rest_(o, hl, hr, dt) { const g = this.g, W = this.weapon, k = this.k, F = this.dir, a = this.atk || this.stagT > 0 || !this.grounded; if (g.scene && !g.finale) { this.lowT = 1; this.scT += dt; } else { this.lowT -= dt; if (this.lowT <= 0) this.scT = 0; } this.lowK += ((a || this.lowT <= 0 ? 0 : 1) - this.lowK) * (1 - Math.exp(-(a ? 16 : this.scT < 0.2 && g.scene ? 60 : 5) * dt)); const K = this.lowK < 0.01 ? 0 : this.lowK; this.lid += ((g.scene ? smooth(0.7, 1.7, this.scT) : 0.8) - this.lid) * (1 - Math.exp(-7 * dt)); if (this.atk) return;
    const Rx = -F.z, Rz = F.x, ch = _b.set(this.pos.x, this.pos.y + 1.28 * k, this.pos.z); _c.set(F.x * 0.46 + Rx * 0.5, 0.82, F.z * 0.46 + Rz * 0.5).normalize(); if (this.stagT <= 0) { W.dir.lerp(_c, 0.75).normalize(); hr.addScaledVector(_a.set(Rx, 0, Rz), 0.12 * k); hl.copy(hr).addScaledVector(W.dir, -0.13 * k); }
    if (K) { const up = smooth(0.8, 1.45, this.scT) * (1 - 0.7 * smooth(2.5, 3.1, this.scT)), br = Math.sin(this.age * 1.7) * 0.012; _c.set(F.x * 0.36 + Rx * 0.5, -0.8, F.z * 0.36 + Rz * 0.5).normalize(); W.dir.lerp(_c, K).normalize(); W.side.set(Rx, 0, Rz); _a.copy(ch); _a.x += (Rx * 0.36 + F.x * 0.06) * k; _a.z += (Rz * 0.36 + F.z * 0.06) * k; _a.y -= (0.5 - br) * k; hr.lerp(_a, K); _a.copy(ch); _a.x += (-Rx * (0.34 + 0.1 * up) + F.x * (0.05 + 0.3 * up)) * k; _a.z += (-Rz * (0.34 + 0.1 * up) + F.z * (0.05 + 0.3 * up)) * k; _a.y += (-0.5 + 0.62 * up + br) * k; hl.lerp(_a, K); _c.set(-Rx * 0.2 * (1 - up), lerp(-1, 0.9, up), -Rz * 0.2 * (1 - up)).addScaledVector(F, 0.25).normalize(); o.gripL.lerp(_c, K).normalize(); o.gripR.copy(W.dir);
      const n = 1 - smooth(0.55, 1.35, this.scT), c = g.gfx.cam.position; if (g.scene) { _c.set(c.x - ch.x, c.y - ch.y - 0.34 * k, c.z - ch.z).normalize(); _c.x = lerp(_c.x, F.x, n); _c.z = lerp(_c.z, F.z, n); _c.y -= 0.95 * n; o.look.copy(_c).normalize(); } o.chestPitch += (0.2 * n - 0.05) * K; o.tall = K; o.stance = lerp(o.stance, 0.35, K); } }
  // his eyes: a lid each, that comes down when he is hurt and stays down when he is done
  extra() { const r = this.rig; if (r.gone[2] || this.cd > 40) return; const t = this.age % 4.3, bl = t < 0.16 ? Math.sin(t / 0.16 * Math.PI) : 0, op = clamp((this.bow ? this.bow.eye : this.stagT > 0 ? Math.min(this.lid, 0.35) : this.lid) - bl), row = this.rowsA?.[2] ?? this.row, lod = this.cd > 17 ? 1 : 0; M.conCrown.draw(r.mats[2].elements, lod, row, r.heat[2], this.flash, this.dz || 0); for (const x of [-0.0365, 0.0365]) { _r.makeRotationX(1.5 - 1.2 * op).setPosition(x, 0.1275, 0.0745); _r.premultiply(r.mats[2]); M.conLid.draw(_r.elements, lod, row, 0, this.flash, this.dz || 0); } }

  // ------------------------------------------------ the end of it
  // he does not come apart. The strings go, he sinks where he stands, and what he wore settles round him
  sink_(o) { const r = this.rig, c = this.cloak; if (!r || this.pos.distanceTo(this.g.gfx.cam.position) > 75) return super.die(o); this.rig = this.cloak = null; this.bits = () => {}; this.rgT = 1; super.die(o); this.rig = r; this.cloak = c; if (this.dead) new Bow(this); }
  center(o = v3()) { return this.rgT ? o.set(this.pos.x, this.pos.y + 1.05 * this.k, this.pos.z) : super.center(o); }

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
  die(o = {}) { if (this.dead) return; for (const b of this.bells) if (!b.dead) b.hurt(1e6, { kind: 'end' }); this.ec.end(); this.g.mute = 0; this.g.ground.snuff(0); this.g.net?.event('mute', 0); o.imp?.multiplyScalar(0.25); this.sink_(o); }
  dispose() { this.g.mute = 0; if (this.bow && !this.bow.over) return; super.dispose?.(); }
}
TYPES.conductor.cls = Conductor;
