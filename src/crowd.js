// A crowd that keeps time. Every blow lands on the drums of the land you are in, so you can hear it coming.
// The guns aim together, speak together on the first beat and then have to load; the blades come in one after another between.
// The deeper the hunt, the more of the drums they play.
import { v3, hex, clamp, smooth, rnd } from './util.js';
import { rhythm, PIECES } from './pieces.js';
const HOT = hex(0xffe2a8).multiplyScalar(3.4), RED = hex(0xff5a30).multiplyScalar(3.4), _a = v3(), _b = v3(), UP3 = v3(0, 1, 0);
export const FLY = 34, AIM = 0.85; // how fast a shot travels, and how long they hold their aim
// Two of them, together. a: the first blow, b: the second, gap: seconds between them at the least, on: the field they learn it by
// 0 over the shoulder, 1 low and wide, 2 held back, 5 the red one. s: the first is a shield
const PAIRS = [
  { n: 'shears', a: 1, b: 1, gap: 0, on: 2 }, // from both sides at once, low. One jump, or one good turn
  { n: 'hammers', a: 0, b: 0, gap: 0.5, on: 2 }, // one, and one
  { n: 'stairs', a: 0, b: 1, gap: 0.6, on: 3 }, // high, then low
  { n: 'wait', a: 0, b: 2, gap: 1, on: 4 }, // one now, and one that keeps you waiting
  { n: 'trap', a: 5, b: 1, gap: 0.85, on: 5 }, // you are gone from the red one, and there is a hook where you went
  { n: 'gate', a: 6, b: 0, gap: 0.55, on: 3, s: 1 }, // the shield opens you, the spear comes past it
  { n: 'tide', a: 1, b: 2, gap: 0.9, on: 6 }, // over the first, and down into the second
];
const LINK = hex(0xffc060).multiplyScalar(2.2);
export class Crowd {
  constructor(g) { this.g = g; this.t = 3; this.w = this.owe = this.last = this.pk = this.duo = this.ln = undefined; this.v = null; this.n = 0; this.now = 0; this.pos = 0; this.dp = 0; this.R = null; this.inc = []; }
  // ---- the beat. The music leads; with no music the field counts for itself
  tick(dt) { const g = this.g, c = g.au?.place?.(), k = c?.k || (g.finale ? 'last' : PIECES[g.w.key] ? g.w.key : 'theme'), s = g.mode?.stage ?? 0; const key = k + s + g.players.length; if (this.key !== key) { this.key = key; this.R = rhythm(k, this.every(s)); } const R = this.R, N = R.n * 2; let now, pos; if (c) { now = c.t; pos = c.i; } else { now = g.time; pos = (g.time / R.st + (this.sh || 0)) % N; } let d = pos - this.pos; if (d < -N / 2) d += N; this.dp = d > 0 && d < 1 ? d : Math.min(1, dt / R.st); this.pos = pos;
    // another tune, or none: the clock jumps, and whatever is on its way jumps with it
    const j = now - this.now - dt; this.now = now; if (Math.abs(j) > 0.25) { this.skip = (this.skip || 0) + j; for (const b of this.inc) { b.land += j; b.t0 += j; } for (const f of g.fighters) { if (f.atk?.land) f.atk.land += j; if (f.duo) f.duo.land += j; } if (this.duo) { this.duo.t1 += j; this.duo.t2 += j; } for (const p of g.players) if (p.landAt !== undefined) p.landAt += j; if (this.v) this.v.land += j; if (this.quiet) this.quiet += j; } this.src = c ? 1 : 0;
    // every blow on its way to somebody. The edge is heard before it falls
    if (this.inc.length) this.inc = this.inc.filter(b => { const l = b.land - now; if (l > 0.12 && b.a && !b.fin && !b.duo && (b.f.dead || b.f.atk !== b.a && b.f.stagT > 0) && this.led(b.f, 1)) this.hand(b); if (b.off || b.f.dead || b.a && b.f.atk !== b.a || !b.a && !b.fin && b.f.stagT > 0 || l < -0.12) { /* it fell short. The next of them takes the drum after it */ if (l < -0.12 && !b.off && !b.fin && !b.duo && b.a && !b.f.dead && b.p && this.led(b.f, 1) && b.f.pos.distanceToSquared(b.p.pos) > ((b.f.T.reach || 2) + 1) ** 2) this.hand(b); return false; } if (!b.gl && l < this.ting + (c?.lat || 0)) { b.gl = 1; g.au.play('glint', b.f.pos, 1); } return true; }); }
  // somebody else takes it up, whoever stands nearest and has nothing to do
  hand(b) { this.owe = this.now + 2.5; const p = b.p; if (!p?.pos) return; let q = null, bd = 60; for (const f of this.g.fighters) { if (f === b.f || f.tgt !== p || f.atk || f.duo || f.stagT > 0 || f.held || f.T.gun || f.T.bomb || !f.T.reach || !f.grounded || !this.led(f)) continue; const d = f.pos.distanceToSquared(p.pos); if (d < bd) { bd = d; q = f; } } if (q) { q.cool = 0; if (p.landAt > this.now) p.landAt = -9; } }
  // it has begun
  call(f, wait) { const g = this.g, b = f.inc_ = { f, p: f.tgt, a: f.atk || null, t0: this.now, land: this.now + wait, gl: 0 }; if (b.p?.isPlayer) { this.inc.push(b); g.telegraph(f, wait); } return b.land; }
  // a guest is told of a blow, or of a volley, by whoever leads: how long it has left, by their clock
  hear(f, a, wait) { const g = this.g; if (wait > 4) return; this.inc = this.inc.filter(b => b.f !== f); this.inc.push({ f, p: g.P, a, t0: this.now, land: this.now + wait, gl: 0 }); }
  volley(id, wait, n) { const g = this.g; this.v = { p: g.P, l: [], gone: 1, at: g.time + wait, land: this.now + wait, t0: g.time, n, id, back: 0 }; g.au.play('warn', g.P.pos); }
  // two who stand on either side of you say it with a knock of their shafts, and a line runs between them. Then one goes, and then the other
  pair(dt) { const g = this.g, D = this.duo; if (D) { const p = D.p, l = D.l.filter(q => !q.off && !q.f.dead && !(q.f.stagT > 0 && !q.went)); if (l.length === 2 && !l[0].went && !l[1].went || l.length === 2 && this.now < D.t1) { const A = l[0].f, B = l[1].f; if ((this.ln = (this.ln || 0) + dt) > 0.05) { this.ln = 0; const a = _a.copy(A.pos), b = _b.copy(B.pos); a.y += 1.25; b.y += 1.25; const m = a.clone().lerp(b, 0.5); m.y += 0.35; g.fx.line([a.clone(), m, b.clone()], 0.012, LINK, 0.09); } }
      if (p.dead || p.away || this.now > D.t2 + 0.2 || !l.length) { for (const q of D.l) if (q.f.duo === q) q.f.duo = null; this.duo = null; this.pt = (g.time < (this.often || 0) ? rnd(2, 3.5) : rnd(9, 14)) / Math.max(0.7, g.mod.aggr ?? 1); if (!p.dead && !p.away && D.l.every(q => q.went) && (p.pairN || 0) >= D.need && (p.hurtT ?? 9) > this.now - D.t1 + 0.1) this.beaten(D); } return; }
    if ((this.pt = (this.pt ?? 7) - dt) > 0 || this.v || this.now < (this.quiet ?? 0) || g.finale) return; this.pt = 0.6; const s = g.mode?.stage ?? 0; if (s < 2) return;
    const p = g.players[Math.random() * g.players.length | 0]; if (!p || p.dead || p.away || p.lock_) return; const L = g.fighters.filter(f => f.tgt === p && !f.atk && !f.duo && !(f.stagT > 0) && !f.held && f.grounded && !(f.rise > 0) && this.led(f) && !f.T.gun && !f.T.fly && !f.T.bomb && f.T.reach && f.pos.distanceToSquared(p.pos) < 64); if (L.length < 2) return;
    const an = (f) => Math.atan2(f.pos.x - p.pos.x, f.pos.z - p.pos.z); for (let i = 0, k = (this.pk = (this.pk ?? (Math.random() * 7 | 0)) + 1); i < PAIRS.length; i++) { const P = PAIRS[(k + i) % PAIRS.length]; if (s < P.on) continue; let A = null, B = null, best = 0.75; for (const a of L) if (!!a.T.shield === !!P.s) for (const b of L) if (a !== b && !b.T.shield) { let q = Math.abs(an(a) - an(b)); if (q > Math.PI) q = Math.PI * 2 - q; if (P.s) q = 1.9 - q; if (q > best && q < 2.7) { best = q; A = a; B = b; } } if (!A) continue;
      const t1 = this.next(Math.max(this.ting + 0.25, A.leadOf(P.a) + 0.3, P.gap ? 0 : B.leadOf(P.b) + 0.3), 'blows'), t2 = P.gap ? this.next(Math.max(t1 + P.gap, B.leadOf(P.b) + 0.3), 'all') : t1; if (t1 > 3 || t2 - t1 > P.gap + 1) return; const mk = (f, m, t) => f.duo = { f, m, land: this.now + t, p }; this.duo = { p, n: P.n, need: P.gap ? 2 : 1, t1: this.now + t1, t2: this.now + t2, l: [mk(A, P.a, t1), mk(B, P.b, t2)] }; p.landAt = this.now + t2; p.pairN = 0; for (const f of [A, B]) { f.cool = 9; g.tok.add(f); g.au.play('clash', f.pos, 0.45); if (f.rig) g.fx.sparks(f.rig.J.wR, UP3, 8, LINK, 4); } return; } }
  // both answered: the two of them are open at once, and your song knows it
  beaten(D) { const g = this.g, p = D.p; for (const q of D.l) { const f = q.f; if (f.dead) continue; f.atk = null; f.poise = f.poiseMax; f.stagT = f.open = 1.9; f.cool = 1.5; g.dropToken(f); g.onBreak(f, p); } g.slowT = Math.max(g.slowT, 0.35); p.critT = Math.max(p.critT || 0, 1.8); p.gain?.(8); if (!p.remote) { p.wsong?.more(D.l[1].f); if (p === g.P) g.hud?.note('BOTH OF THEM'); } }
  toll(v) { if (v.rang || !v.p.isPlayer || this.g.time < v.at - 0.42) return; v.rang = 1; }
  // is that drum still free on this one's account? Then it is taken
  book(p, wait) { const at = this.now + wait; if (Math.abs(at - (p.landAt ?? -9)) < 0.3 || this.v && this.v.p === p && Math.abs(at - this.v.land) < 0.42) return false; p.landAt = at; return true; }
  // seconds from one blow to the next, on the whole
  every(s) { const g = this.g; return Math.max(0.55, (this.hunt ? Math.min([1.15, 0.75, 0.9, 0.88][s] ?? 0.82, 2.15 * Math.pow(0.885, s)) * 0.82 : 2.3 * Math.pow(0.895, s) * 0.82) / Math.pow(g.mod.aggr ?? 1, 0.8) / (1 + 0.3 * (g.players.length - 1))); }
  // the fields where they are still being learned: one more of them at a time, slower to wind up, and not as hard
  get early() { const s = this.g.mode?.stage ?? 9; return this.hunt ? [4, 3, 2, 1, 0.8][s] || 0 : 0; }
  // an open field of the hunt: from the second one on there is always somebody about to ask
  get hunt() { const g = this.g; return !g.war && !g.big && !!g.mode?.run && g.mode.obj !== 'endless'; }
  // a blow that was cut short is still owed to you: somebody else asks the question, on the next drum of any size
  get owed() { return this.now < (this.owe ?? -9); }
  // the edge is heard one beat ahead of the blow, or two where the beat is quick
  get ting() { const st = this.R?.st ?? 0.36; return st * Math.ceil(0.33 / st) + 0.012; }
  // does a drum fall exactly this many seconds from now? set: blows, all or big
  on(wait, set = 'blows') { const R = this.R; if (!R) return true; if (this.g.mute) return Math.random() < 0.02; const q = this.pos + wait / R.st, s = Math.floor(q); return q - s < Math.max(0.02, this.dp * 1.5) && R[set].has(s % (R.n * 2)); }
  // seconds until the first drum at least this far off
  next(wait, set = 'blows') { const R = this.R; if (!R) return wait; const N = R.n * 2; for (let s = Math.ceil(this.pos + wait / R.st), q = 0; q <= N; s++, q++) if (R[set].has(s % N)) return (s - this.pos) * R.st; return wait; }
  // a master's blow. It takes the drum it likes best, if that is not too long to wait for, and nobody else may have it
  duel(f, wait, set = 'all', most = 1.5) { const p = f.tgt; let L = this.next(wait, set); if (L > wait * most) L = this.next(wait, 'all'); if (L > wait * 2) L = this.even(1, wait); if (p) p.landAt = this.now + L; return this.call(f, L); }
  times(f) { const g = this.g; return f.team === 1 && !!f.tgt?.isPlayer && !g.war && !g.big && !g.net?.client; }
  // a rest. Whatever was on its way is called off, and nobody begins until it is over
  rest(s) { const g = this.g; this.quiet = Math.max(this.quiet ?? 0, this.now + s); if (this.v && !this.v.gone) { for (const f of this.v.l) this.free(f, s); this.v = null; } this.t = Math.max(this.t, s); if (g.net?.client) { for (const f of g.fighters) if (f.team === 1 && !f.dead && f.pos.distanceToSquared(g.P.pos) < 400) g.net.parried(f, 0.1); return; } for (const f of g.fighters) { if (f.team !== 1 || f.dead || f.T.boss && !f.T.duel || f.fin) continue; if (f.atk) { f.atk = null; f.tele = 0; g.dropToken(f); } f.cool = Math.max(f.cool || 0, s); if (f.T.gun) f.rel = Math.max(f.rel || 0, s); if (f.T.gun === 'lance') { f.tele = 0; f.burst = 0; f.fireT = Math.max(f.fireT || 0, s + 1.4); this.inc = this.inc.filter(b => b.f !== f); } } }
  // who fights by the drums: the many. The few who can fight alone pick their own
  led(f, any) { const g = this.g; return f.team === 1 && (any || !!f.tgt?.isPlayer) && !g.war && !g.big && !f.T.duel && !f.T.boss && !f.isRival && !g.net?.client; }
  // seconds to the next of the even beats, m steps apart, for those who drum
  even(m, wait = 0.3) { const st = this.R?.st ?? 0.31; let s = Math.ceil((this.pos + wait / st) / m) * m; return (s - this.pos) * st; }
  // may this one begin a blow that takes `wait` to land? One drum, one blow
  may(f, wait, near) { const g = this.g, p = f.tgt; if (this.now < (this.quiet ?? 0) || !this.on(wait, near || this.owed ? 'all' : 'blows')) return false; if (near && p.swinging > 0 && this.now - (this.last ?? -9) < 1.6 && p.F && (f.pos.x - p.pos.x) * p.F.x + (f.pos.z - p.pos.z) * p.F.z > 0) return false; /* not from under your blade, while there is anybody else */ { const D = this.duo, at = this.now + wait; if (D && D.p === p && at > D.t1 - 0.45 && at < D.t2 + 0.45) return false; } if (!this.book(p, wait)) return false; g.tok.add(f); this.owe = -9; this.last = this.now; return true; }
  // time lost to a blow that stopped the world is made up again, so that it still lands on the drum
  keep(a, left, dt) { const r = a.land - this.now; return this.g.slow < 0.85 || this.g.stop > 0 || r > 3 || r < -1 ? dt : dt * clamp(left / Math.max(0.02, r), 0.72, 1.45); }
  // whose gun waits for the word. Great wars keep their own time
  leads(f) { return f.team === 1 && f.T.gun === 'needler' && !this.g.war && !this.g.big && !this.g.net?.client; }
  // is a volley about to land on this one?
  due(p) { const v = this.v; return !!v && v.p === p && v.at - this.g.time < 0.8; }
  update(dt) {
    const g = this.g; this.tick(dt); if (g.net?.client && this.v) { this.toll(this.v); if (g.time > this.v.at + 0.5) this.v = null; return; } if (g.war || g.big || g.net?.client) { this.v = null; return; } const v = this.v; if (v && !v.gone) v.at = g.time + Math.max(0, v.land - this.now);
    if (v) { v.l = v.l.filter(f => !f.dead && f.vol === v && !(f.stagT > 0) && !f.held); if (v.p.dead || v.p.away) { for (const f of v.l) this.free(f, 0.4); this.v = null; this.t = 2; return; }
      if (v.l.length || v.gone) this.toll(v);
      if (!v.l.length && !v.gone || g.time > v.at + (v.gone ? 0.1 : 0.5)) { this.v = null; const alone = !g.fighters.some(f => f.team === 1 && !f.dead && !f.T.gun && f.T.reach && f.pos.distanceToSquared(v.p.pos) < 300); this.t = (alone ? rnd(1.4, 2) : rnd(2, 3)) / Math.max(0.6, g.mod.aggr ?? 1); } return; }
    this.pair(dt); this.t -= dt; if (this.t > 0) return; if (this.duo) { this.t = 0.2; return; } this.t = 0.4; const by = new Map(); for (const f of g.fighters) { const p = f.tgt; if (f.dead || !p || p.dead || f.rel > 0 || f.noGun || f.stagT > 0 || f.held || f.rise > 0 || !(f.grounded || f.T.fly) || !this.leads(f)) continue; if (f.pos.distanceToSquared(p.pos) > (f.T.range + 3) ** 2) continue; let l = by.get(p); if (!l) by.set(p, l = []); l.push(f); }
    let p = null, best = 0; for (const [q, l] of by) { const k = l.length * (q.isPlayer ? 3 : 1) * rnd(0.6, 1); if (k > best) { best = k; p = q; } } if (!p) { this.w = 0; return; } if (by.get(p).length < 3 && (this.w = (this.w || 0) + 0.4) < 2.4) return; if (p.isPlayer && g.crossed(p)) { this.t = 0.12; return; } this.w = 0;
    // they fire from one side, whichever you are most likely to be looking at
    const F = p.F, away = (f) => { const x = f.pos.x - p.pos.x, z = f.pos.z - p.pos.z; return Math.atan2(x, z); }, off = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))); let l = by.get(p); const look = F ? Math.atan2(F.x, F.z) : rnd(0, 6.28), lead = l.slice().sort((a, b) => off(away(a), look) - off(away(b), look))[Math.random() < 0.75 ? 0 : Math.random() * l.length | 0], A = away(lead);
    l = l.filter(f => off(away(f), A) < 1.15).sort((a, b) => a.pos.distanceToSquared(p.pos) - b.pos.distanceToSquared(p.pos)).slice(0, Math.round((g.mod.guns ?? 3) * 1.4 + 1)); const far = Math.max(...l.map(f => f.pos.distanceTo(p.pos))); const w = this.next(AIM + far / FLY, 'big'); this.v = { p, l, at: g.time + w, land: this.now + w, t0: g.time, n: l.length, id: ++this.n, back: 0 };
    const c = v3(); for (const f of l) { f.vol = this.v; f.tele = 1; f.volJ = rnd(-0.02, 0.02); c.add(f.pos); } c.divideScalar(l.length); g.au.play('warn', c); if (p.isPlayer) { g.telegraph(lead); g.app?.input?.feel?.('warn'); } if (p.remote) g.net?.toPlayer(p.id, { k: 'vol', id: this.n, w: g.net.at(w), t: g.net.at(0), n: l.length, s: lead.id }); }
  free(f, load = rnd(1.9, 2.7)) { f.vol = null; f.tele = 0; f.rel = load / Math.max(0.7, this.g.mod.aggr ?? 1); }
  // one gun: wait, take aim with the others, fire so that every shot lands at once, load
  gun(f, dt, d) {
    const g = this.g, t = f.tgt; t.center ? t.center(_b) : _b.copy(t.pos); f.aimP.lerp(_b, 1 - Math.exp(-9 * dt)); f.fireT = 1; const v = f.vol; if (f.rel > 0) { f.rel -= dt; f.hold = !f.T.fly; f.tele = 0; if (Math.random() < dt * 5) g.fx.p(1, f.pos.x, f.pos.y + (f.T.fly ? -0.2 : 1), f.pos.z, rnd(-0.4, 0.4), 1.4, rnd(-0.4, 0.4), 0.1, 0.7, RED); return; }
    if (!v) { f.hold = false; f.tele = 0; return; } if (this.v !== v) { this.free(f, 0.5); return; } f.hold = true; const k = clamp((g.time - v.t0) / Math.max(0.1, v.at - d / FLY - v.t0)), m = f.muzzle(v3()); g.fx.glow(m, k > 0.75 ? HOT : RED, 0.12 + 0.34 * k * k, 0.05, 0.5 + k); if (k < 0.98) g.fx.line([m, _a.copy(m).lerp(f.aimP, smooth(0, 0.7, k) * 0.92).clone()], 0.006 + 0.01 * k, RED, 0.16 + 0.3 * k);
    if (g.time < v.at + f.volJ - d / FLY) return; v.gone = 1; _b.copy(f.aimP); if (t.vel) _b.addScaledVector(t.vel, d / FLY * 0.5); const sp = (g.mod.spread ?? 1) * g.w.murk() * d * 0.012; _b.x += rnd(-sp, sp); _b.y += rnd(-sp, sp) * 0.5; _b.z += rnd(-sp, sp); const b = g.fire(m, _b.sub(m).normalize(), { sp: FLY, dmg: f.dmg * 1.35, team: f.team, src: f, vol: v }); void b; f.fan(m, _b.clone().normalize()); f.recoil = 1; this.free(f); }
}
