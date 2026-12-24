// The last piece. Everything a hunt was for comes to this.
// He takes the colour and the sound out of the world and plays the wolf's tune at you, a bar at a time, and every note of it is a blow. You answer it.
//  the blade: four bars from his own hand. Each one you answer brings back a land you won: its player joins in, its colours open in the sky, and it comes down on him.
//  the bells: he goes up behind four of them, and the notes come at you through the air. Send them home and the bell breaks.
//  the hand:  the same four bars, and now he does not stand still for them.
//  (the full choir starts with the bells, five of them, and each is worth a land)
//  the song:  all of it, without stopping. When you have answered the last note, so does everything else.
import { v3, hex, clamp, damp, smooth, lerp, rnd, UP, TAU, Rng } from './util.js';
import { read } from './duel.js';
import { C } from './battle.js';
import { THEATRES, T_KEYS } from './theatres.js';
import { PLAYER } from './pieces.js';
import { whisper, actOf } from './tale.js';
import { take } from './stage.js';

const _a = v3();
// a bar is eight steps. Which of them the tune falls on, and which note of the twelve each bar begins with
const N = 8, STEPS = [[0, 2, 6, 7], [0, 3, 4], [0, 2, 6, 7], [0]], FIRST = [0, 4, 7, 11];
// how he cuts each of them. The number is where the edge comes from. b: straight back the way it came.  t: a thrust.  R: red, a guard is nothing to it, step aside or meet it with your point.  B: both hands
const CUTS = {
  1: [['0.2 2.9 0.5 b', '-1.45 2.9 b', '2.9 0.2 2.6 b', '-1.57B'], ['2.9 b 0.5 2.6', '0.2 -1.45 0.2', '0.5 2.6 b 2.9', '-1.57B'], ['-1.45 0.2 2.9 b', '2.6 0.5 b', '0.2 b 2.9 0.5', '-1.57B']],
  2: [['0 0 0 0', '0 0 0', '0 0 0 0', '0B']],
  3: [['0.2 tR 2.6 b', 'tR -0.7 b', '2.9 0.2 0.5 tR', '-1.57B'], ['tR 2.9 b 0.5', '2.6 0.2 tR', 'tR 2.6 tR b', '-1.57B'], ['2.9 b tR 0.2', '0.5 tR b', '0.2 tR 2.9 tR', '-1.57B']],
  4: [['0.2 2.9 2.6 b', '-1.45 0.2 b', '2.9 tR 2.6 b', '-1.57B'], ['2.9 tR 0.5 b', '0.2 2.9 b', 'tR 0.5 2.9 b', '-1.57B'], ['0.5 b 2.9 tR', '2.6 0.2 b', '0.2 2.9 tR b', '-1.57B']],
};
// and where he stands to do it, once he will not stand still: how far round you, from straight ahead
const SPOT = [[-0.6, 0.65, -0.2, -0.2], [0.7, -0.5, -0.5], [0.6, -0.7, 0.25, 0.25], [0]];
// two colours to a land: the light one and the dark
const INK = { saffron: [0xffb43a, 0xc0431a], glass: [0x86ece2, 0x1b749c], ashen: [0xff5a2a, 0x471018], firs: [0x9fe0b0, 0x1c5646], nave: [0xf6dca0, 0x553684], tide: [0x4ec4f8, 0x18389a], canyon: [0xff8350, 0x9a2636], marsh: [0xc4dc52, 0x366426], ribs: [0xf4f4ff, 0x86a8dc], bells: [0xc896ff, 0x5426b8], wheat: [0xffd95c, 0xd87c16], coast: [0xff98ba, 0x26828f] };
export const COLS = {}; for (const k in INK) COLS[k] = INK[k].map(h => hex(h));
const RAY = [3, 4, 2, 5, 1, 6, 0, 7]; // which ray of the sky opens next: the middle first
const COLD = hex(0xe8ecff).multiplyScalar(1.6), RED = hex(0xff4a2a).multiplyScalar(2.6), WARM = hex(0xffc46a).multiplyScalar(2.4), SOOT = hex(0x120d14);
const SAY = [
  { in: 'It only knows the one song. Go on. Answer it.', 2: 'Very well. All of them, then.', 3: 'I had forgotten that one. I had forgotten it was yellow.', 4: 'Once through. Do not stop.', end: 'Oh. It is so loud.' },
  { in: 'It sang this to us. Nobody sang back.', 2: 'You carried all that up here on your back.', 3: 'I was born there. Put it down.', 4: 'All of it. From where I ran.', end: 'You did not run.' },
  { in: 'I have played it this every night. It has never once been answered.', 2: 'Louder. It is a very old wolf.', 3: 'Haro would have laughed by now.', 4: 'With me, this time. The whole of it.', end: 'There. That is how it ends.' },
  { in: 'You know this one.', 2: 'This is the part with the bells.', 3: 'I used to fall over here. For the children.', 4: 'And everybody joins in.', end: 'And then it was loud.' },
];
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), off = (b, P) => wrap(Math.atan2(b.pos.x - P.pos.x, b.pos.z - P.pos.z) - P.ay);

// the eight lands that will stand behind you: the ones you won on the way, and if you have not been to eight, some you have not
export function eight(m) { const r = new Rng((m.node?.seed ?? 7) + 77), won = [...new Set(m.run?.lands || [])].filter(k => T_KEYS.includes(k)), rest = r.shuffle(T_KEYS.filter(k => !won.includes(k))); return r.shuffle([...won.slice(-8), ...rest].slice(0, 8)); }

export class Finale {
  // o: what the one who leads has already settled, for a guest
  constructor(f, m, o) { this.f = f; this.m = m; const g = this.g = f.g; this.lands = o?.lands || eight(m); this.tal = {}; this.said = {}; this.uid = 0; this.q = []; this.on = []; this.ray = this.lands.map(() => ({ o: 0, n: 0 })); this.top = o?.top || f.hp; this.mk = [0.7, 0.45, 0.12].map(k => k * this.top); this.L = 0; this.b = 0; this.fails = 0; this.miss = 0; this.bl = []; this.taps = []; this.nx = null; this.cur = null; this.now = 0; this.R = 0; this.r = 160; this.grey = 0; this.gT = 0; this.cx = f.pos.x; this.cz = f.pos.z; this.t = 0; this.end = 0; this.told = {}; this.vis = 0;
    this.choir = m.node?.fin === 'choir'; this.bells = !['choir', 'mirror'].includes(m.node?.fin); this.dmg = f.dmg / 0.8; this.tb = o?.tb ?? (m.node?.seed ?? 0) % 3; this.pf = {}; this.say_ = SAY[g.app.save ? actOf(g.app.save) : 0] || SAY[0]; this.sc = g.au.on ? g.au.score : null; const d = m.run?.diff; this.hurtK = { pup: 0.7, borz: 1, howl: 1.15, quiet: 1.25 }[d] ?? 1; this.kind = { pup: 0, howl: 2, quiet: 2 }[d] ?? 1; if (o) { this.choir = o.choir; this.bells = o.bells; this.dmg = o.dmg; this.hurtK = o.hurtK; this.kind = o.kind; this.say_ = SAY[o.act] || SAY[0]; } this.act = o?.act ?? Math.max(0, SAY.indexOf(this.say_)); }
  // ------------------------------------------------ when there are more of you
  // He stands in front of each of you at once, and everyone answers the same bar. If half of you have it, all of you have it.
  // Whoever leads says which bar comes next. Everyone else plays it to their own music and says how it went.
  get fol() { return !!this.g.net?.client; }
  get P() { const g = this.g; return g.net && g.P.dead ? g.players.find(p => !p.dead && !p.away) || g.P : g.P; }
  opts() { return { lands: this.lands, choir: this.choir, bells: this.bells, dmg: this.dmg, hurtK: this.hurtK, kind: this.kind, act: this.act, tb: this.tb, top: this.top, on: this.on.length }; }
  tell(n, x) { if (!this.g.net || this.fol) return; this.g.net.event('fin', { x, k: n.k, i: n.i, bb: n.b, len: n.len, ag: n.again ? 1 : 0, u: n.u, w: Math.round((n.T - this.now) * 1000) / 1000, L: this.L, b: this.b, f: this.fails }); }
  heard(d) { d.T = this.g.crowd_.now + d.w; this.q.push(d); }
  // a guest's own music is moved to where the bar begins, once. After that every bar falls on its lines
  fit(T, n) { const c = this.g.crowd_, st = this.st, q = c.pos + (T - this.now) / st, e = Math.round(q / N) * N - q; if (this.lined && Math.abs(e * st) < 0.3) return T + e * st; this.lined = 1; if (c.src) { if (n.k !== 'song' && this.part) { this.part.cue = { t: T, i: 0 }; this.sec = 0; } } else c.sh = (c.sh || 0) + e + N; return T; }
  obey() { while (this.q.length) { const d = this.q.shift(); this.L = d.L; this.b = d.b; this.fails = d.f; if (d.x === 'halt') { this.halt(d.bb); continue; } const n = { k: d.k, i: d.i, b: d.bb, len: d.len, again: d.ag, u: d.u }; n.T = this.fit(d.T, n); if (d.x === 'win') { this.win(n.T); continue; } if (this.nx) { this.cur = this.nx; this.nx = null; this.start(this.cur); } this.nx = n; this.ready(n); } }
  // where all of you are, on the whole, and how far that is across
  mid() { const l = this.g.players.filter(p => !p.dead && !p.away), c = v3(); for (const p of l) c.addScaledVector(p.pos, 1 / l.length); let r = 0; for (const p of l) r = Math.max(r, Math.hypot(p.pos.x - c.x, p.pos.z - c.z)); c.r = r; return c; }
  // how my own bar went, once it is over for me
  poll() { if (this.g.P.dead || this.end) return; for (const b of [...this.bl]) { const k = b.u * 10 + b.b; if (this.said[k] !== undefined) continue; const l = this.bl.filter(q => q.u === b.u && q.b === b.b), no = l.some(q => q.r === 'no'); if (!no && !l.every(q => q.done)) continue; this.said[k] = !no && this.good(l); this.last_ = this.said[k]; this.fol ? this.g.net.finVote(k, this.said[k]) : this.vote(this.g.P, k, this.said[k]); } }
  vote(p, k, ok) { if (!p) return; (this.tal[k] ||= {})[p.id] = ok ? 1 : 0; if (ok && p.remote) this.cheer(p); }
  cheer(p) { const g = this.g, q = COLS[this.lands[Math.min(7, this.on.length)]][0]; g.fx.ring(_a.set(p.pos.x, p.pos.y + 1.2, p.pos.z), UP, 0.3, 3.2, 0.4, 0.5, q.clone().multiplyScalar(1.6), 0.9); }
  // 1: enough of you have it. -1: too few can. 0: not known yet
  verdict(k, late) { const l = this.g.players.filter(p => !p.dead && !p.away), t = this.tal[k] || {}, need = Math.ceil(l.length / 2), y = l.filter(p => t[p.id] === 1).length, n = l.filter(p => t[p.id] === 0).length; return l.length && y >= need ? 1 : late || l.length && n > l.length - need ? -1 : 0; }
  due(u, b, T) { return this.verdict(u * 10 + b, this.now > T + STEPS[b][STEPS[b].length - 1] * this.st + 1); }
  halt(j) { const P = this.part; this.cut(); if (this.end) return; this.b = j; this.cur = { k: 'rest', again: 1, T: this.now, len: 99 }; this.nx = null; if (P) { P.duck = 1; P.tune = 0; } this.note(this.fails > 2 ? 'WATCH HIS HAND' : 'AGAIN'); }
  // it hit me, but not all of us
  slip(b) { if (!this.g.net) return this.fail(b.b); this.cut(b); this.g.au.play('struck', this.g.P.pos, 0.6); }
  // the one that stands in front of somebody else is only ink from here
  doubles(dt) { const g = this.g; this.dT = (this.dT || 0) - dt; if (this.f.dead || this.end || this.f.T.fly) return; const go = this.dT < 0; if (go) this.dT = 0.04; for (const p of g.players) { if (p === this.P || p.dead || p.away) continue; const a = p.ay, x = p.pos.x + Math.sin(a) * 2.7, z = p.pos.z + Math.cos(a) * 2.7, y = g.w.surf(x, z); const rx0 = Math.cos(a), rz0 = -Math.sin(a), sw = Math.sin(this.now * 1.7 + p.id) * 0.12; if (go) for (let i = 0; i < 14; i++) { const h = i / 13 * 3.3 + rnd(-0.08, 0.08), w = h > 2.95 ? 0.1 : h > 2.3 ? 0.46 - (h - 2.3) * 0.35 : h > 1.5 ? 0.16 + (h - 1.5) * 0.36 : 0.42 - h * 0.17, o = rnd(-w, w) + sw * h * 0.4; g.fx.p(2, x + rx0 * o, y + h, z + rz0 * o, rnd(-0.1, 0.1), rnd(0, 0.2), rnd(-0.1, 0.1), rnd(0.17, 0.26), 0.22, SOOT, { drag: 2, a: 0.95 }); }
      { const n = this.bl.find(b => !b.done && b.land > this.now), l = n ? clamp(1 - (n.land - this.now) / 0.6) : 0, an = n ? n.ang : 0.5, s = Math.sin(an) * (0.35 + 0.65 * l), c = 0.55 + 0.45 * Math.cos(an) * l, X = x + rx0 * 0.5, Y = y + 2.0, Z = z + rz0 * 0.5; g.fx.line([v3(X, Y, Z), v3(X + rx0 * s * 2.3, Y + c * 2.3, Z + rz0 * s * 2.3)], 0.035, RED, 0.85); } for (const b of this.bl) if (this.now >= b.land && !(b.dbl ||= {})[p.id] && this.now < b.land + 0.3) { b.dbl[p.id] = 1; const s = Math.sin(b.ang), c = Math.cos(b.ang), rx = Math.cos(a), rz = -Math.sin(a), l = []; for (let i = -6; i <= 6; i++) { const u = i / 6, w = 1.7 * u, f = 1 - u * u; l.push(v3(p.pos.x + Math.sin(a) * (1.5 - 0.7 * f) + rx * s * w, p.pos.y + 1.4 + c * w, p.pos.z + Math.cos(a) * (1.5 - 0.7 * f) + rz * s * w)); } g.fx.line(l, 0.05, b.red ? RED : COLD, 0.9); } } }
  get part() { return this.sc?.part; }

  // ------------------------------------------------ he stops the world
  begin() { const g = this.g, f = this.f, c = f.center(v3()); g.finale = this; g.combat = 1; f.phase = 4; f.atk = null; f.seq = null; f.stagT = 0; f.T.fly = false; f.vel.set(0, Math.min(0, f.vel.y), 0); g.dropToken(f); this.sc?.lead(1); g.au.play('still', f.pos, 1.4); g.freeze(0.22); g.slowT = Math.max(g.slowT, 0.7); g.fx.ring(c, UP, 60, 1, 6, 0.9, C.white, 1); g.shake(0.8, f.pos); g.bolts.length = g.waves.length = g.hazards.length = 0; g.ground.snuff?.(1); this.clearing(f.pos.x, f.pos.z, 27); this.hx = f.pos.x; this.hz = f.pos.z; { const a = Math.atan2(f.pos.x - g.P.pos.x, f.pos.z - g.P.pos.z), l = [...g.wolves, ...g.kin, ...g.fighters.filter(q => q.isMate)]; l.forEach((q, i) => { q.fseat = a + (i % 2 ? -1 : 1) * (0.75 + 0.42 * (i >> 1)); }); }
    for (const q of g.fighters) if (q.team === f.team && q !== f && !q.dead && !q.T.boss) g.after(rnd(0.1, 0.8), () => { if (!q.dead && !this.fol) q.hurt(1e6, { dir: v3(0, 1, 0), kind: 'end', src: null }); });
    for (const p of g.players) { if (p.mount && !p.remote) p.dismount?.(); if (!p.dead) { p.hp = Math.max(p.hp, p.maxhp * 0.7); p.br = p.maxbr; } if (!p.fin_) { p.fin_ = 1; for (const n of ['parry', 'ghost', 'leap', 'volley']) p.on(n, () => { p.ansT = g.time; }); } }
    g.after(0.7, () => { this.card('THE LAST PIECE', 'Answer every note'); g.au.play('toll', f.pos, 2); }); this.talk('in', 2.6); }
  note(t) { this.g.hud?.note(t, 1); } card(a, b, y) { this.g.hud?.banner(a, b, 1, y); }
  talk(k, w = 0.3) { const t = this.say_[k]; if (t) this.g.after(w, () => { if (!this.f.dead || k === 'end') whisper('The Conductor', t); }); }
  // seconds in one step and in one bar
  get st() { return this.g.crowd_.R?.st ?? 0.395; } get B() { return this.st * N; }
  // which bars this line is made of, and the one we are on
  get Q() { return this.choir ? this.L === 2 ? [0, 1, 2, 0, 3] : [1, 2, 3] : [0, 1, 2, 3]; } get bar() { return this.Q[this.b] ?? 0; }
  // the next first beat, at least `w` from now
  line(w = 0) { const c = this.g.crowd_, q = ((c.pos % N) + N) % N; let d = (N - q) * this.st; while (d < w) d += this.B; return this.now + d; }

  // ------------------------------------------------ the shape of it
  // what comes after the bar that is ending
  after(c) {
    if (this.end) return { k: 'rest' }; const again = { k: 'rest', again: 1, len: c.len < 1 ? 1 - c.len : 1 };
    if (c.k === 'in') return c.i ? { k: 'in', i: c.i - 1 } : this.choir ? (this.L = 2, this.b = 0, { k: 'rise' }) : (this.L = 1, this.b = 0, this.ask(1));
    if (c.k === 'call') return this.ask(0);
    if (c.k === 'blow') return c.ok ? { k: 'open', pf: c.pf, len: c.len < 1 ? 2 - c.len : 1 } : again;
    if (c.k === 'song') return again;
    if (c.k === 'open') { this.fails = 0; this.b++; if (this.L === 2 && !this.up().length || this.L === 3 && this.f.hp <= this.mk[2] + 1) this.b = 9; return this.b < this.Q.length ? this.ask(0) : this.turn(); }
    if (c.k === 'rise') return this.ask(1);
    if (c.k === 'fall') { this.L = 3; this.b = 0; this.talk(3); return this.ask(0); }
    if (c.k === 'hush') return this.ask(0);
    return this.ask(this.L < 4 && this.fails > 1 && this.fails % 2 === 0); }
  // put the question. He plays it to you first if you have not heard it yet, or if you keep getting it wrong
  ask(call) { if (this.L === 4) return { k: 'song', b: this.b, len: 4 - this.b }; const b = this.bar, n = this.L < 3 && b < 2 && !this.told[b]; if (n) this.told[b] = 1; return call || n ? { k: 'call', b } : { k: 'blow', b, len: b === 3 ? 0.25 : 1 }; }
  // a line is over
  turn() { this.b = 0; if (this.L === 1 && this.bells) { this.L = 2; return { k: 'rise' }; } if (this.L === 1) { this.L = 3; this.talk(3); return this.ask(0); } if (this.L === 2) return { k: 'fall' }; this.L = 4; return { k: 'hush' }; }
  // was it answered? Most of it is enough. After three tries, half is. Only a pup may just stand there
  good(l) { const n = l.length, y = l.filter(b => b.r === 'yes').length, h = l.filter(b => b.r === 'held').length, k = this.fails > 2 ? Math.min(1, this.kind) : this.kind; return n > 0 && y + (k ? 0 : h) >= (k > 1 ? Math.max(1, n - 1) : Math.ceil(n / 2)); }

  // ------------------------------------------------ the clock
  tick(dt) { const g = this.g, f = this.f, cr = g.crowd_, was = this.now, sm = cr.now + dt; this.t += dt; this.paint(dt); if (f.dead) { if (this.end === 1) this.over(); if (!this.freed) { this.freed = 1; this.free_(); } return; } if (!this.P.dead) f.tgt = this.P; f.poise = f.poiseMax; if (!this.end && !this.fol) f.hp = Math.max(f.hp, this.floor); if (g.net) this.doubles(dt); f.firm = f.froz = 0; f.held = null; f.status.chill = f.status.shock = 0; this.keep(dt);
    // wait for his music, if there is any
    if (!this.cur) { this.now = sm; const pl = g.au?.place?.(); if (g.au?.on && pl?.k !== 'last' && this.t < 6 || this.t < 1.2) return; if (this.fol) { if (!this.q.length) return; this.obey(); if (this.nx) { this.cur = this.nx; this.nx = null; this.start(this.cur); } return; } this.cur = { k: 'in', i: 1, T: this.line(0.2) - this.B, len: 1 }; this.tell(this.cur); return; }
    this.now = sm; if (Math.abs(sm - was - dt) > 0.3) this.lost();
    const now = this.now, c = this.cur; for (const b of [...this.bl]) if (!b.done) this.fly(b, dt);
    if (g.net) { this.poll(); if (this.fol) { this.obey(); const n = this.nx; if (n && now >= n.T) { this.nx = null; this.cur = n; this.start(n); } this.play(dt); return this.tail(dt); } }
    if (c.k === 'song' && !this.end && g.net) { const j = c.j ?? c.b, v = this.due(c.u, j, c.T + (j - c.b) * this.B); if (v > 0) { if (j < 3) this.b = c.j = j + 1; else this.win(); } else if (v < 0) this.fail(j); }
    if (c.k === 'song' && !this.end && !g.net) { const j = c.j ?? c.b, l = this.bl.filter(b => b.b === j); if (j < 3 && l.length && l.every(b => b.done)) { if (this.good(l)) this.b = c.j = j + 1; else this.fail(j, 'TOO EARLY'); } }
    // decide what comes next as late as the music allows
    const end = c.T + c.len * this.B, lead = c.k === 'blow' || c.k === 'song' ? 0.33 : 1.45; if (!this.nx && now > end - lead && !(c.k === 'blow' && (g.net ? !this.due(c.u, c.b, c.T) : this.bl.some(b => !b.done)))) { if (c.k === 'blow') this.judge(c); this.nx = this.after(c); this.nx.T = end; this.nx.len ??= 1; if (this.nx.k === 'blow' || this.nx.k === 'song') this.nx.u = ++this.uid; this.ready(this.nx); this.tell(this.nx); }
    if (this.nx && now >= end) { const n = this.nx; this.nx = null; this.cur = n; this.start(n); }
    this.play(dt); this.tail(dt); }
  tail(dt) { const now = this.now; for (const t of this.taps) if (!t.hit && now >= t.at) this.tapped(t); this.vis = damp(this.vis, this.taps.length || this.bl.some(b => b.land > now - 0.5 && b.land < now + 2.2) ? 1 : 0, 9, dt); }
  // the music jumped: somebody stopped the game, or the machine choked. Take the bar again from the top
  lost() { const g = this.g; for (const b of this.bl) { b.inc.off = 1; if (b.bolt) b.bolt.dead = 1; } this.bl.length = this.taps.length = 0; this.nx = null; if (this.f.atk?.fin) this.f.atk = null; if (this.end) { this.boom = this.now + 0.5; return; } this.cur = { k: 'rest', T: this.line(1.5) - this.B, len: this.fol ? 99 : 1 }; if (g.net && !this.fol) this.tell({ k: 'rest', b: this.b, T: this.now }, 'halt'); }
  // where the music goes at the next bar line. h: the song itself, from bar b of it
  cue(t, h, b = 0) { const P = this.part; if (P && (h || this.sec)) P.cue = { t, i: h ? (4 + b) * N : 0 }; this.sec = h; }

  // the bar that is coming has been chosen: everything that must be on its way before it starts
  ready(n) { const P = this.part; if (n.k === 'song') { this.cue(n.T, 1, n.b); if (P) P.tune = 1; } else if (this.sec && n.k !== 'rest') this.cue(n.T, 0);
    if (n.k === 'blow') this.bl = [...this.bl.filter(b => b.done), ...this.make(n.b, n.T, this.L, n.u)]; if (n.k === 'song') for (let b = n.b; b < 4; b++) this.bl.push(...this.make(b, n.T + (b - n.b) * this.B, 4, n.u));
    if (n.k === 'call') this.taps = STEPS[n.b].map((s, i) => { const at = n.T + s * this.st, big = n.b === 3; this.sc?.tap(FIRST[n.b] + i, at, big ? 1.3 : 1); return { at, s, i, big }; });
    if (n.k === 'open' && (this.L !== 2 || this.choir)) { const k = this.lands[this.on.length]; if (k) { P?.on.add(k); this.sc?.enter(PLAYER[k], n.T); } } }
  start(n) { const g = this.g, f = this.f, S = g.P.wsong, P = this.part; if (P) P.duck = n.k === 'rest' && n.again ? 1 : 0; if (n.k !== 'call') this.taps = [];
    if (n.k === 'blow' || n.k === 'song') { S?.to(FIRST[n.b]); if (!this.told.a) { this.told.a = 1; this.note('ANSWER'); } this.bl = this.bl.filter(b => b.land > this.now - 1); }
    if (n.k === 'song') { this.b = n.b; if (P) P.on = new Set(this.on);  }
    if (n.k === 'call') this.note('LISTEN'); if (n.k === 'open') { this.wake(); if (g.net && this.last_ === false) this.note('THEY SANG IT FOR YOU'); this.last_ = undefined; } if (n.k === 'rise') this.rise(); if (n.k === 'fall') this.fall();
    if (n.k === 'hush') { this.talk(4); this.card('ALL OF IT', 'Twelve notes. Do not stop'); if (P) P.on = new Set(); g.au.play('still', f.pos, 1.2); } }

  // ------------------------------------------------ the notes
  make(b, T, L, u) { const f = this.f, g = this.g, P = this.P, w = CUTS[L][this.tb % CUTS[L].length][b].split(' '), out = []; let pa = 0, pl = -9; STEPS[b].forEach((s, i) => { const q = w[i], land = T + s * this.st, gap = land - pl, back = q === 'b', big = q.includes('B'), thr = q[0] === 't', ang = back ? pa + Math.PI : thr ? 0 : parseFloat(q); pa = ang; pl = land; out.push({ land, s, i, b, ang, back, big, thr, red: q.includes('R'), lead: big ? 1.3 : i ? Math.min(0.62, gap - 0.17) : 0.72, fol: big ? 0.55 : 0.17, first: !i, L, u, spot: L === 3 ? SPOT[b][i] : 0, id: this.nid = (this.nid || 0) + 1, prev: back ? out[i - 1] : null }); });
    if (L === 2) { const bell = this.up().sort((x, y) => Math.abs(off(x, P)) - Math.abs(off(y, P)))[0]; for (const o of out) { o.shot = 1; o.bell = bell; } }
    // written down where the glint, the ring and everyone who has to read them can find them
    for (const o of out) { o.inc = { f: o.bell || f, p: P, a: null, t0: this.now, land: o.land, gl: 0, fin: 1, red: o.red, thr: o.thr }; g.crowd_.inc.push(o.inc); } return out; }
  cut(o) { const x = (b) => !b.done && (!o || b.u === o.u && b.b === o.b); for (const b of this.bl) if (x(b)) { b.inc.off = 1; if (b.bolt && b.bolt.team === 1) b.bolt.dead = 1; } this.bl = this.bl.filter(b => !x(b)); if (this.f.atk?.fin) this.f.atk = null; }
  // a note on its way to you, whichever way it comes
  fly(b, dt) { const g = this.g, f = this.f, p = this.P, now = this.now, left = b.land - now; if (left > 1.4) return;
    if (!b.tele && left < Math.max(0.5, b.lead)) { b.tele = 1; g.telegraph(b.bell || f, Math.min(1.2, left)); if (b.red) g.au.play('warn', f.pos); else if (b.big) g.au.play('horn', f.pos, 0.5); }
    if (b.shot) return this.shoot(b, dt); if (b.red && left < b.lead && left > 0) g.fx.glow(f.weapon.tip, RED, (b.big ? 1.1 : 0.55) * (1 - left / b.lead * 0.6), 0.05, 1.2);
    if (left < 0.1 && !b.wh) { b.wh = 1; g.au.play('whoosh', f.pos, b.big ? 1.4 : 1); } if (left > 0) return;
    // it is here. If you were ready for it, it is over at once; if not, there is a moment yet
    if (!(p.guard && p.guardT < p.parW || p.inv > 0 || p.act?.k === 'thrust' && b.thr || p.act?.k === 'slash' && !b.red && p.act.solo && p.act.t < p.act.dur * 0.62) && left > -0.055) return; this.land(b, p); }
  land(b, p) { const g = this.g, f = this.f, dx = p.pos.x - f.pos.x, dz = p.pos.z - f.pos.z, d = Math.hypot(dx, dz) || 1; b.done = 1; b.at = this.now; b.r = 'air'; if (p.dead || p.remote || p.away || d > (b.thr ? 7 : 5.8) || Math.abs(p.pos.y - f.pos.y) > 2.7) return;
    const dmg = this.dmg * (b.big ? 0.86 : b.red ? 0.56 : 0.38) * this.hurtK, h0 = p.hp, dir = v3(dx / d, 0, dz / d), at = p.center(v3()).addScaledVector(dir, -0.55); at.y += 0.25; p.ansT = -9; const rd = p.guard ? read(p, f) : 0; this.sing(b); const st = g.stop, sl = g.slowT, r = p.hurt(dmg, { dir, src: f, heavy: b.red || b.big, red: b.red, kind: 'melee', at });
    f.stagT = f.open = 0; if (p.ansT === g.time) this.yes(b, p, st, sl, at); else if (p.hp < h0 - dmg * 0.4) { b.r = 'no'; this.miss++; this.slip(b); } else if (rd > 0) this.yes(b, p, st, sl, at); else if (r > 0 || p.guard) { b.r = 'held'; if (!g.net && b.L === 4 && b.b === 3 && (!this.kind || this.fails > 2)) this.win(); } }
  sing(b) { const S = this.g.P.wsong; if (S) S.n = FIRST[b.b] + b.i; }
  yes(b, p, st = 0, sl = 0, at) { const g = this.g; b.r = 'yes'; b.at = this.now; g.stop = Math.max(st, b.big ? 0.1 : 0.045); g.slowT = b.big ? Math.max(sl, 0.25) : sl; p.inv = Math.min(p.inv, 0.2); b.bounce = 1; const k = this.lands[Math.min(7, this.on.length)], q = COLS[k][0]; if (at) { g.fx.sparks(at, UP, b.big ? 34 : 14, q, 11); if (b.big || b.shot) g.fx.ring(at, _a.subVectors(g.gfx.cam.position, at).normalize(), 0.2, b.big ? 5 : 2.6, 0.4, 0.35, q.clone().multiplyScalar(1.6), 0.8); for (let i = 0; i < (b.big ? 26 : 10); i++) { const c = COLS[k][i & 1]; g.fx.p(2, at.x, at.y, at.z, rnd(-5, 5), rnd(-2, 5), rnd(-5, 5), rnd(0.1, 0.32), rnd(0.35, 0.8), c, { drag: 5, a: 1, grow: 0.5 }); } } if (!g.net && b.L === 4 && b.b === 3) this.win(); }
  // it got through: the orchestra falls away and he takes the bar again
  fail(j, why) { const g = this.g, c = this.cur, P = this.part; this.cut(); if (!c || this.end) return; if (c.k === 'song') this.b = j; c.k = 'rest'; c.again = 1; c.len = Math.ceil((this.now - c.T + 1.5) / this.B); this.nx = null; this.fails++; if (P) { P.duck = 1; P.tune = 0; } if (!why) g.au.play('struck', g.P.pos, 0.6); this.note(this.fails > 2 ? 'WATCH HIS HAND' : why || 'AGAIN'); this.tell({ k: 'rest', b: j, T: this.now }, 'halt'); }
  judge(c) { if (this.g.net) { c.ok = this.due(c.u, c.b, c.T) > 0; if (!c.ok) { this.fails++; this.note(this.fails > 2 ? 'WATCH HIS HAND' : 'AGAIN'); } return; } const l = this.bl.filter(b => b.b === c.b); c.ok = this.good(l); c.pf = c.ok && !this.fails && l.every(b => b.r === 'yes'); if (c.ok) return; if (l.some(b => b.r === 'held')) { this.fails++; this.note(this.fails > 2 ? 'WATCH HIS HAND' : 'TOO EARLY'); } }

  // ------------------------------------------------ a bar answered
  wake() { const g = this.g, f = this.f, p = g.P; p.hp = Math.min(p.maxhp, p.hp + p.maxhp * 0.08); if (this.L === 2) { const l = this.up(), b = l.find(q => this.bl.some(o => o.bell === q)) || l[0]; if (b) { g.fx.ring(b.center(v3()), UP, 1, 16, 3, 0.7, WARM, 1.2); if (!this.fol) b.hurt(1e6, { kind: 'end', src: p, dir: v3(0, 1, 0) }); g.au.play('toll', b.pos, 2); g.shake(0.5, b.pos); } if (!this.choir) { this.r += 6; return; } }
    const k = this.lands[this.on.length]; f.atk = null; if (!f.T.fly) f.stagT = f.open = this.cur.len * this.B - 0.95; f.stagDir.subVectors(f.pos, p.pos).setY(0).normalize(); { const S = p.wsong, i = FIRST[this.bar] + STEPS[this.bar].length - 1, w = S && i < S.len && S.s[i] ? 0.85 + 0.07 * Math.min(8, S.k[i]) : 0.85; this.cap = f.hp - this.top * (this.cur.pf ? 0.17 : 0.1) * w; } if (this.cur.pf) { this.note('NOT ONE WRONG'); p.critT = Math.max(p.critT || 0, this.B); } if (!k) return; const i = this.on.length, last = this.L !== 2 && this.b === this.Q.length - 1 ? Math.max(0, f.hp - this.mk[this.L === 1 ? 0 : 2]) : 0; this.colour(k, [14, 20, 27, 36, 48, 66, 100, 240][i]); this.card(THEATRES[k].name.toUpperCase(), 'answers', 0.77); this.strike(k, i, Math.max(last, this.top * (this.L === 2 ? 0.09 : 0.06))); }
  // its colours open in the sky, and run out over the ground from where he stands
  colour(k, r) { const g = this.g, f = this.f, i = this.on.length; this.on.push(k); this.ray[i].n = 1; this.r = Math.max(this.on.length > 1 ? this.r : 0, r); this.cx = f.pos.x; this.cz = f.pos.z; g.gfx.envNew = true; g.after(0.8, () => { g.gfx.envNew = true; }); }
  // one land comes down on him: a single stroke of the brush, from the top of the sky, through him and into the ground
  strike(k, i = 0, d = 0, big = 1) { const g = this.g, f = this.f; if (this.fol) d = 0; g.actors.push(new Stroke(g, k, f, (i % 2 ? 1 : -1) * (0.45 + 0.55 * ((i * 0.618) % 1)), big)); g.after(0.13, () => { if (f.dead) return; const c = f.center(v3()), L = COLS[k][0].clone().multiplyScalar(2.2), h = v3(f.pos.x, g.w.surf(f.pos.x, f.pos.z) + 0.15, f.pos.z); if (d) { this.free = 1; f.hurt(d, { dir: v3(0, -1, 0), src: g.P, kind: 'land', at: c, heavy: true }); this.free = 0; } f.rig?.jolt?.(v3(rnd(-1, 1), 0, rnd(-1, 1)).normalize(), 0.8, c); g.shake(0.7 * big, f.pos); g.freeze(0.07); g.fx.ring(h, UP, 0.6, 15 * big, 3, 0.8, L, 1.1); for (let q = 0; q < 34; q++) { const a = rnd(TAU), s = rnd(4, 15) * big; g.fx.p(2, h.x, h.y + rnd(0.2, 1), h.z, Math.cos(a) * s, rnd(0.5, 7), Math.sin(a) * s, rnd(0.4, 1.3), rnd(0.7, 1.5), COLS[k][q % 3 ? 0 : 1], { drag: 3, a: 1, grow: 1, g: -5 }); } g.fx.sparks(c, UP, 30, L, 13); g.flash(c, L, 26, 4, 0.6); g.impulse(f.pos, 13, 8, UP); g.au.play('boom', f.pos, 1.1); }); }
  get floor() { return Math.max(1, this.mk[Math.min(2, Math.max(0, this.L - 1))]); }
  // what your own hand does to him. In the openings all of it, up to a point. At any other time he is only half there
  take(d, o) { if (o.kind === 'end' || this.free === 2) return d; const f = this.f, op = f.stagT > 0 && (this.cur?.k === 'open' || this.cur?.k === 'fall'), fl = Math.max(this.floor, op && !this.free ? this.cap ?? 0 : 0); return Math.max(0, Math.min(this.free || op ? d : d * 0.2, (f.hp - fl) / (this.free ? 1 : 1.36))); }

  // ------------------------------------------------ the bells
  up() { return (this.fol ? this.f.T.fly ? this.g.fighters.filter(q => q.type === 'spire' && q.team === this.f.team) : [] : this.bs || []).filter(b => !b.dead); }
  rise() { const g = this.g, f = this.f, p = this.P; this.talk(2); this.card('THE BELLS', 'Send every note home'); g.au.play('toll', f.pos, 2); f.T.fly = true; f.alt = 6.5; f.grounded = false; f.stagT = f.open = 0; f.atk = null; const a = Math.atan2(f.pos.x - p.pos.x, f.pos.z - p.pos.z); this.home = f.pos.clone().add(v3(Math.sin(a) * 8, 0, Math.cos(a) * 8)); if (this.fol) return; this.bs = (this.choir ? [-1.24, -0.62, 0, 0.62, 1.24] : [-0.95, -0.32, 0.32, 0.95]).map(o => { const M = g.net ? this.mid() : null, D = M && M.r > 6 ? Math.min(28, 13 + M.r) : 12, C = M && M.r > 6 ? M : f.pos; let x = C.x + Math.sin(a + o) * D, z = C.z + Math.cos(a + o) * D; const r = Math.hypot(x, z); if (r > 140) { x *= 140 / r; z *= 140 / r; } g.w.push(x, z, 2.5); x = g.w._px; z = g.w._pz; const b = f.bell(x, z), y = g.w.surf(x, z); b.maxhp = b.hp = 620 * (g.mod.hp ?? 1) * g.players.length; b.pos.y = y - 6; g.fx.puff(v3(x, y, z), 20, g.dust, 1.4, 8); return b; }); }
  shoot(b, dt) { const g = this.g, f = this.f, p = this.P, now = this.now; void dt; if (p.remote) { if (now > b.land) { b.done = 1; b.r = 'air'; b.at = now; } return; } if (!b.bolt && (!b.bell || b.bell.dead)) { b.bell = this.up()[0]; if (!b.bell) { b.done = 1; b.r = 'yes'; b.at = now; return; } }
    const s = b.bell.center(v3()); s.y += 0.8; const to = p.center(v3()), D = s.distanceTo(to), fl = clamp(D / 30, 0.42, 0.85), col = b.red ? RED : WARM; if (!b.bolt) { const k = clamp(1 - (b.land - fl - now) / 0.5); if (k > 0) { b.bell.sw = Math.max(b.bell.sw || 0, k); g.fx.glow(s, col, (b.big ? 1.6 : 0.8) * k, 0.05, 1.4); g.fx.line([s, _a.copy(s).lerp(to, 0.25 + 0.7 * k).clone()], 0.02, col, 0.4 * k); } if (now < b.land - fl || p.dead || p.away) { if (now > b.land) { b.done = 1; b.r = 'air'; b.at = now; } return; } let v; const go = (h) => { v = g.fire(s, to.sub(s).normalize(), h); }, how = { sp: D / Math.max(0.1, b.land - now), dmg: this.dmg * (b.big ? 0.72 : 0.33) * this.hurtK, team: f.team, src: b.bell, big: b.big, col }; if (g.net) g.net.rep(() => go(how)); else go(how); v.fin = 1; v.vol = { p, at: 0, back: 0, id: b.id, l: [] }; b.vol = v.vol; b.bolt = v; b.h0 = p.hp; g.au.play('struck', s, 0.9); return; }
    // it keeps time to the last, wherever you go
    const v = b.bolt, left = b.land - now; if (v.team === 1 && !v.dead) { b.vol.at = g.time + Math.max(0.02, left); if (left < 0.3 && !b.sung) { b.sung = 1; this.sing(b); } if (left > 0.05) { p.center(_a).sub(v.p); const l = _a.length(); v.v.copy(_a.divideScalar(l || 1)).multiplyScalar(clamp(l / left, 12, 160)); } else if (left < -0.3) v.dead = 1; }
    if (b.vol.back > 0) { b.done = 1; this.yes(b, p, g.stop, g.slowT, v.p.clone()); } else if (v.team !== 1) { b.done = 1; b.at = now; b.r = 'held'; } else if (v.dead) { b.done = 1; b.at = now; if (p.hp < b.h0 - 1) { b.r = 'no'; this.miss++; this.slip(b); } else b.r = 'air'; } }
  fall() { const g = this.g, f = this.f; f.T.fly = false; f.grounded = false; f.vel.set(0, -18, 0); f.stagT = f.open = this.B - 0.9; this.cap = Math.max(this.mk[1], f.hp - this.top * 0.25); this.card('HE FALLS', 'Now', 0.77); g.freeze(0.12); if (!this.fol) for (const b of this.up()) b.hurt(1e6, { kind: 'end' }); }

  // ------------------------------------------------ the end of the song
  win(T0) { const g = this.g, f = this.f, P = this.part; if (this.end) return; this.end = 1; this.cut(); g.stop = 0.16; f.atk = null; f.stagT = f.open = 9; this.fails = 0; const c = this.cur, T = T0 ?? c.T + (4 - c.b) * this.B, all = this.lands; this.nx = { k: 'rest', T, len: 9 }; this.tell(this.nx, 'win'); if (P) P.on = new Set(all);
    // every one of them, faster and faster, and the last of them just before the bar
    const n = all.length, span = Math.max(1.2, T - this.now - 1.05); all.forEach((k, i) => g.after(0.5 + span * (1 - (1 - i / n) ** 1.6), () => { const j = this.on.indexOf(k); if (j < 0) this.colour(k, 60 + i * 26); else this.ray[j].n = 0.8; this.sc?.enter(PLAYER[k], 0); this.strike(k, i, 0, 0.8 + i * 0.05); })); this.boom = T; }
  // and on the first beat of the second half, with everybody in
  over() { const g = this.g, f = this.f, P = this.part; this.end = 2; if (P) P.all = P.tune = 1; this.r = 400; g.finT = this.now + this.B * 4 - 0.4; g.gfx.envNew = true; this.talk('end', 0.8); g.shake(1.2); g.freeze(0.12); g.fx.ring(f.center(v3()), UP, 1, 60, 9, 1.6, C.white, 1.6); f.stagT = 0; if (g.P.wsong) g.P.wsong.full = g.time; for (const w of g.wolves) w.howl?.(); g.au.voice?.('howl', g.P.pos, 1); this.free = 2; if (!this.fol && !f.dead) f.hurt(1e7, { kind: 'land', src: g.P, dir: v3(), imp: v3(0, 3, 0) }); }

  // ------------------------------------------------ his hand
  // where he is in a blow, read off the clock: it lands when it is due whatever else has happened
  play(dt) { const f = this.f, now = this.now; if (this.end === 1 && now >= this.boom - 0.02) return this.over(); if (f.dead || this.end) return; let b = null; for (const q of this.bl) if (!q.shot && now > q.land - q.lead && now < q.land + q.fol) b = q;
    // with nobody in reach of it, it only keeps time
    if (!b) { const t = this.taps.find(q => !q.off && now > q.at - 0.3 && now < q.at + 0.2) || f.T.fly && this.bl.find(q => q.shot && now > q.land - 1 && now < q.land - 0.5); if (t && !(f.stagT > 0)) { const a = f.atk?.tp === t ? f.atk : f.atk = { fin: 1, tp: t, amp: t.big ? 0.85 : 0.45, ang: -1.57, dur: 0.5, w: 0.5, h: 0.7, id: this.nid = (this.nid || 0) + 1, lunge: 0, track: 8 }; a.t = clamp(0.3 - ((t.at ?? t.land - 0.7) - now), 0, 0.5); } else if (f.atk?.fin) { f.atk.t += dt; if (f.atk.t > f.atk.dur) f.atk = null; } return; }
    f.stagT = 0; let a = f.atk; if (!a || a.fb !== b) { f.swing++; if (b.prev) b.ang = b.prev.bounce ? b.prev.ang : b.prev.ang + Math.PI; const dur = b.lead + b.fol; a = f.atk = { fin: 1, fb: b, ang: b.ang, thr: b.thr, red: b.red, back: b.back, dur, w: (b.lead - 0.1) / dur, h: (b.lead + 0.08) / dur, id: b.id, lunge: 0, track: 12, big: b.big }; } a.t = clamp(b.lead - (b.land - now), 0, a.dur); a.bounce = b.bounce ? clamp((now - b.at) / 0.1) : 0; }
  // and his feet
  mind(dt, d, wish, dx, dz) { const f = this.f, g = this.g, p = this.P, now = this.now, k = f.atk ? (f.atk.move = 1) : 1 / f.T.spd; if (f.T.fly) { const w = Math.sin(this.t * 0.7) * 1.6; wish.subVectors(this.home, f.pos).setY(0).multiplyScalar(0.8).clampLength(0, 7).multiplyScalar(k); wish.x += dz / d * w * k; wish.z -= dx / d * w * k; return true; }
    const b = this.bl.find(q => !q.done && !q.shot); if (b && (b.land - now < 1.25 || this.cur?.k !== 'open')) { const left = Math.max(0.05, b.land - now - 0.05), want = b.thr ? 3.8 : 3.05, A = Math.atan2(-dx, -dz), v0 = wrap(p.ay - A), o = b.spot ? wrap(v0 + b.spot) : Math.sign(v0) * Math.max(0, Math.abs(v0) - 0.35), a = A + clamp(o, -1.3, 1.3), qx = p.pos.x + Math.sin(a) * want - f.pos.x, qz = p.pos.z + Math.cos(a) * want - f.pos.z, L = Math.hypot(qx, qz), v = Math.min(L / left * 1.15, b.first || b.spot ? 30 : 13) * smooth(0.02, 0.3, L) * (left > 0.7 && L < 3 ? 0.6 : 1); if (L > 0.02) wish.set(qx / L * v * k, 0, qz / L * v * k); if (v > 9) { if (Math.random() < 0.6) g.fx.puff(f.pos, 1, g.dust, 0.6, 2); this.ghost(dt); } return true; }
    // between bars he walks round you, just out of reach, and lets you look at him
    const s = f.strafe, D = this.cur?.k === 'call' ? 5.2 : 6.4; if (Math.random() < dt * 0.2) f.strafe *= -1; wish.set(dx / d, 0, dz / d).multiplyScalar(clamp((d - D) * 1.4, -4, 9) * k); if (this.cur?.k !== 'call') { wish.x += dz / d * s * 1.5 * k; wish.z -= dx / d * s * 1.5 * k; } if (g.net && g.players.length > 1) { const M = this.mid(), mx = M.x - p.pos.x, mz = M.z - p.pos.z, l = Math.hypot(mx, mz); if (l > 6) wish.set(p.pos.x + mx / l * D - f.pos.x, 0, p.pos.z + mz / l * D - f.pos.z).multiplyScalar(1.4).clampLength(0, 8).multiplyScalar(k); } return true; }
  // too quick to see: he leaves ink where he was
  ghost(dt) { const f = this.f, g = this.g; this.gT -= dt; if (this.gT > 0) return; this.gT = 0.03; for (let i = 0; i < 5; i++) g.fx.p(2, f.pos.x + rnd(-0.4, 0.4), f.pos.y + rnd(0.3, 3.7), f.pos.z + rnd(-0.4, 0.4), 0, rnd(-0.2, 0.2), 0, rnd(0.3, 0.7), 0.4, SOOT, { drag: 2, a: 0.6 }); }
  tapped(t) { t.hit = 1; const g = this.g, f = this.f, s = t.big ? 2 : 1; for (const q of [f, g.P]) g.fx.ring(_a.set(q.pos.x, g.w.surf(q.pos.x, q.pos.z) + 0.12, q.pos.z), UP, 0.4, 3.4 * s, 0.5, 0.42, COLD, 0.9); if (!this.sc) g.au.play('glint', f.pos); }
  // whatever stands too close to it turns to ink and is not there any more
  clearing(x, z, r) { const g = this.g, w = g.w; for (const s of [...w.statics]) { if (s.gone || s.lm || s.ink || s.r < 0.5) continue; const d = Math.hypot(s.c.x - x, s.c.z - z); if (d > r + Math.min(3, s.r * 0.5)) continue; s.ink = 1; g.after(0.12 + d / 38, () => { if (s.gone) return; for (let i = 0, n = s.r > 2 ? 16 : 7; i < n; i++) g.fx.p(2, s.c.x + rnd(-0.7, 0.7) * s.r, s.c.y + rnd(-0.8, 0.8) * s.r, s.c.z + rnd(-0.7, 0.7) * s.r, (s.c.x - x) / (d || 1) * 3, rnd(-1, 2.5), (s.c.z - z) / (d || 1) * 3, rnd(0.25, 0.45) * Math.min(3.4, s.r), rnd(0.6, 1.3), SOOT, { drag: 2, a: 0.9, grow: 0.3 }); w.drop(s); }); } for (const p of w.pieces || []) if (!p.dead && !p.rag && p.r > 0.8 && Math.hypot(p.pos.x - x, p.pos.z - z) < r) w.remove(p); }
  // where someone who came with you stands to watch
  seat(q, o = v3()) { const x = this.hx + Math.sin(q.fseat ?? 0) * 14.5, z = this.hz + Math.cos(q.fseat ?? 0) * 14.5; return o.set(x, this.g.w.H(x, z), z); }
  // this one is yours. Everybody who came with you stands back and holds their breath
  keep(dt) { const g = this.g, f = this.f; if ((this.kT = (this.kT || 0) - dt) < 0) { this.kT = 0.4; this.clearing((f.pos.x + g.P.pos.x) / 2, (f.pos.z + g.P.pos.z) / 2, 15); if (!f.T.fly && Math.hypot(f.pos.x - this.hx, f.pos.z - this.hz) > 9) { this.hx = f.pos.x; this.hz = f.pos.z; } for (const q of g.kin) if (!q.dead) { q.ford ??= q.ord; q.ord = { k: 'hold', p: this.seat(q), age: 9 }; } for (const q of g.fighters) if (q.isMate && !q.dead && !q.down) { if (q.job?.k !== 'watch') { q.endJob?.(); q.job = { k: 'watch', at: v3(), r: 1.1, look: f.pos }; } q.job.age = 0; this.seat(q, q.job.at); } }
    if (f.T.fly) return; for (const l of [g.fighters, g.kin, g.wolves]) for (const q of l) { if (q.dead || q.ridden || q.T && q.team !== 0) continue; const x = q.pos.x - f.pos.x, z = q.pos.z - f.pos.z, r = Math.hypot(x, z); if (r > 8) continue; const s = 9 * dt * (1 - r / 9); q.pos.x += x / (r || 1) * s; q.pos.z += z / (r || 1) * s; } }

  // ------------------------------------------------ colour
  paint(dt) { const g = this.g, u = g.gfx.pComp?.u, P = g.P; if (!u?.uHue) return; const f = this.f, live = !f.dead; if (this.yaw === undefined) this.yaw = Math.atan2(f.pos.x - P.pos.x, f.pos.z - P.pos.z);
    this.grey = damp(this.grey, live ? 1 : 0, live ? 5 : 0.25, dt); const want = live ? this.on.length ? this.r : 0 : 420; this.R = this.t < 1.5 && !this.on.length ? 160 * (1 - smooth(0.1, 1.2, this.t)) : damp(this.R, want, want > this.R ? 1.7 : 3, dt); u.uHue.value.set(this.cx, this.cz, this.R, this.grey > 0.01 ? this.grey : 0);
    if (live) { const o = wrap(Math.atan2(f.pos.x - g.gfx.cam.position.x, f.pos.z - g.gfx.cam.position.z) - this.yaw); this.yaw += Math.sign(o) * Math.max(0, Math.abs(o) - 0.3) * (1 - Math.exp(-1.6 * dt)); this.fan = 1; } else { this.away = (this.away || 0) + dt; this.fan = 1 - smooth(11, 19, this.away); }
    u.uFan.value.set(Math.sin(this.yaw), Math.cos(this.yaw), 0, this.on.length ? this.fan : 0); for (let i = 0; i < 8; i++) { const r = this.ray[i], k = this.on[i], j = RAY[i]; if (k) { r.o = damp(r.o, 1, 1.1, dt); r.n = damp(r.n, 0, 0.9, dt); const [A, B] = COLS[k]; u.uFA.value[j].set(A.r, A.g, A.b, r.o); u.uFB.value[j].set(B.r, B.g, B.b, r.n); } else u.uFA.value[j].w = 0; } g.still_ = live ? 1 - this.on.length / 8 : 0; }
  // the bar as a ring of eight, for the glass: where the hand is, the notes in front of it, and what became of the ones behind it
  wheel() { if (!this.cur || this.vis < 0.02 || this.f.dead || this.end) return null; const now = this.now, st = this.st, u = (((this.g.crowd_.pos % N) + N) % N) / N, l = []; for (const t of this.taps) l.push({ s: t.s / N, k: 'tap', left: t.at - now, since: now - t.at, r: t.hit ? 'tap' : '', big: t.big }); for (const b of this.bl) if (b.land - now < 6.4 * st && b.land - now > -1.6 * st) l.push({ s: b.s / N, k: 'blow', left: b.land - now, since: now - (b.at ?? b.land), r: b.r || '', big: b.big, red: b.red }); return { u, a: this.vis, l, at: this.L === 2 ? this.bl.find(b => b.bell && !b.bell.dead && !b.done)?.bell || this.up()[0] || this.f : this.f, call: this.taps.length > 0 }; }
  // and may move again
  free_() { const g = this.g; g.ground.snuff?.(0); for (const q of g.kin) if (q.ford) { q.ord = q.ford; q.ford = null; } for (const q of g.fighters) if (q.job?.k === 'watch') q.job = null; }
  dispose() { const g = this.g; if (g.finale === this) g.finale = null; this.sc?.lead(0); const u = g.gfx.pComp?.u; if (u?.uHue) { u.uHue.value.w = 0; u.uFan.value.w = 0; } }
}

// a brush as wide as a house, once across the world
class Stroke {
  constructor(g, k, f, side, big) { this.g = g; this.t0 = g.app.now; this.c = COLS[k]; this.s = rnd(9); const p = f.center(v3()), F = v3().subVectors(p, g.gfx.cam.position).setY(0).normalize(), R = v3(-F.z, 0, F.x), y = g.w.surf(p.x, p.z); this.a = p.clone().addScaledVector(F, 16).addScaledVector(R, side * 19).setY(y + 28); this.b = p.clone().addScaledVector(F, 3).addScaledVector(R, side * 2.5).addScaledVector(UP, 6); this.z = p.clone().addScaledVector(F, -1).addScaledVector(R, -side * 7).setY(y - 0.4); this.R = v3().crossVectors(_a.subVectors(this.z, this.a), F).normalize(); this.w = 2.3 * big; this.len = this.a.distanceTo(this.b) + this.b.distanceTo(this.z); }
  blow() {}
  at(u, o) { return o.copy(this.a).multiplyScalar((1 - u) ** 2).addScaledVector(this.b, 2 * u * (1 - u)).addScaledVector(this.z, u * u); }
  update() { return this.g.app.now - this.t0 < 1.7; }
  draw() { const t = this.g.app.now - this.t0, h = 1 - (1 - clamp(t / 0.16)) ** 1.5, a = smooth(1.65, 0.5, t), fx = this.g.fx, n = 26, o = _a; for (const [q, wd, sh] of [[1, 1, 0], [0, 0.6, 0.42]]) { const col = this.c[q]; let A = null, B = null, y0 = 0, e0 = 0; for (let i = 0; i <= n; i++) { const u = i / n * h, e = a * (0.3 + 0.7 * smooth(0, 0.14, u)) * (0.35 + 0.65 * smooth(1, 0.86, u)); this.at(u, o); const w = this.w * wd * (0.28 + 0.72 * Math.sin(Math.PI * Math.min(1, u * 0.84 + 0.16)) ** 0.7), m = sh * this.w + Math.sin(u * 5 + this.s + q) * 0.22, y1 = this.s + q * 3 + u * this.len / this.w, P0 = v3().copy(o).addScaledVector(this.R, m - w), P1 = v3().copy(o).addScaledVector(this.R, m + w); if (A) { fx.tri(A, B, P1, col, [e0, e0, e], [5, y0], [6, y0], [6, y1]); fx.tri(A, P1, P0, col, [e0, e, e], [5, y0], [6, y1], [5, y1]); } A = P0; B = P1; y0 = y1; e0 = e; } } }
}

// he goes, and it is loud. The eye drops behind you and looks up at all of it
export function goodbye(g, f, type, end) {
  const F = g.finale, P = g.P, c = f.center(v3()).clone(), t0 = g.app.now, all = F.lands; let n = 0; g.slowT = Math.max(g.slowT, 0.9); g.au.play('choir', c); g.au.play('boom', c, 1.3); g.impulse(c, 18, 10, UP); { const K = g.gfx.fin.uInkF.value; K.set(1, 1, 1, 1); setTimeout(() => { K.w = -1; }, 80); setTimeout(() => { K.w = 0; }, 170); }
  // what he was made of was everybody's
  g.actors.push({ blow() {}, update() { const t = g.app.now - t0; while (n < Math.min(1, t / 0.7) * 260) { const k = all[n++ % 8], a = rnd(TAU), s = rnd(2, 13), q = COLS[k][n % 3 ? 0 : 1]; g.fx.p(n % 2 ? 4 : 2, c.x + rnd(-0.7, 0.7), c.y + rnd(-1.6, 1.6), c.z + rnd(-0.7, 0.7), Math.cos(a) * s, rnd(2, 15), Math.sin(a) * s, n % 2 ? rnd(0.06, 0.15) : rnd(0.3, 0.9), rnd(2.5, 6), q, { drag: 1.1, g: n % 2 ? -1.6 : -0.4, a: 1, grow: n % 2 ? 0 : 0.5, spin: rnd(-6, 6) }); } return t < 8; } });
  const D = v3().subVectors(c, P.pos).setY(0); if (D.length() < 0.5) D.set(Math.sin(F.yaw), 0, Math.cos(F.yaw)); D.normalize(); const a0 = Math.atan2(D.x, D.z), p0 = g.gfx.cam.position.clone(), l0 = p0.clone().addScaledVector(P.F || D, 12), look = v3(), w = g.w;
  return take(g, 9, (cam, k) => { const e = smooth(0, 0.3, k), q = smooth(0.12, 1, k), a = a0 + lerp(0.16, -0.14, q), r = lerp(4.6, 11, q), x = P.pos.x - Math.sin(a) * r, z = P.pos.z - Math.cos(a) * r; _a.set(x, w.surf(x, z) + lerp(0.9, 0.7, q), z); cam.position.lerpVectors(p0, _a, e); const h = w.surf(cam.position.x, cam.position.z) + 0.5; if (cam.position.y < h) cam.position.y = h; { const c0 = cam.position; let up = 0; for (let i = 1; i < 9; i++) { const u = i / 9, qx = lerp(c0.x, P.pos.x, u), qz = lerp(c0.z, P.pos.z, u), y = lerp(c0.y, P.pos.y + 0.9, u); up = Math.max(up, (w.surf(qx, qz) + 0.3 - y) / (1 - u)); } c0.y += Math.min(up, 6); } look.copy(P.pos).addScaledVector(D, 14); look.y = P.pos.y + lerp(3, 7.5, q); look.lerpVectors(l0, look, e); cam.up.set(0, 1, 0); cam.lookAt(look); cam.updateMatrixWorld(); }, end); }
