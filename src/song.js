// The wolf's tune. Every blow you answer on time is its next note, in the key and on the beat of whatever is playing.
// Get hit and you lose the bar you were in. Twelve notes make a line, and at the end of a line you are not singing alone.
import { v3, UP, rnd, clamp, damp, smooth } from './util.js';
import { C } from './battle.js';
export const LINE = 12, BARS = [0, 4, 7, 11];
const _a = v3();
let yaw = 0, vis = 0, el = 0.27, hush = 0;
export class Song {
  constructor(p) { this.p = p; this.n = 0; this.tot = 0; this.at = -9; this.lit = 0; this.fell = 0; this.full = -9; p.on('parry', () => this.note()); p.on('ghost', () => this.note()); p.on('volley', () => this.note()); p.on('leap', () => this.note()); p.on('hurt', (_, d, o) => { if (d > 3 && o?.src?.team === 1) this.miss(); }); }
  // an answer: a blow turned, a volley sent home, a blade let past at the last moment
  note() { const p = this.p, g = p.g; if (p.remote || g.time - this.at < 0.12) return; this.at = g.time; if (p === g.P) g.au.sing?.(this.tot); this.tot++; this.n++; this.lit = 1; if (this.n >= LINE) { if (g.finale) this.n = LINE; else this.line(); } }
  miss() { const b = BARS.filter(q => q <= this.n).pop(), l = this.n - b; if (!l) return; this.n = b; this.tot -= l; this.fell = l; this.fallT = this.p.g.time; }
  // the end of a line. Whoever runs with you takes it up, and nobody who heard it can hold a blade straight
  line() { const p = this.p, g = p.g; this.n = 0; this.full = g.time; p.br = p.maxbr; p.hp = Math.min(p.maxhp, p.hp + p.maxhp * 0.12); for (const w of g.wolves) if (w.owner === p) w.howl(); if (p === g.P) { g.hud?.note('YOUR WOLF ANSWERS'); g.au.voice('howl', p.pos, 1); g.slowT = Math.max(g.slowT, 0.5); } p.center(_a); g.fx.ring(_a.clone(), UP, 0.6, 17, 1.6, 0.8, C.gold, 1.1); g.fx.ring(_a.clone(), UP, 0.4, 11, 0.8, 0.55, C.hot, 0.8); g.shake(0.4); p.critT = Math.max(p.critT || 0, 2.2);
    if (g.net?.client) { for (const f of g.fighters) if (f.team === 1 && !f.dead && f.pos.distanceToSquared(p.pos) < 289) g.net.parried(f, 0.6); return; } for (const f of g.fighters) { if (f.team !== 1 || f.dead || f.pos.distanceToSquared(p.pos) > 17 * 17) continue; const big = f.T.boss || f.isRival; f.atk = null; f.tele = 0; f.vol = null; g.dropToken(f); f.stagT = Math.max(f.stagT || 0, big ? 0.9 : rnd(1.6, 2.2)); f.stagDir.subVectors(f.pos, p.pos).setY(0).normalize(); if (f.T.gun) f.rel = Math.max(f.rel || 0, 3); } if (g.crowd_) g.crowd_.v = null; p.hook('line'); }
}

// the wolf in the sky. It keeps to the left of where you are looking, and is never in a hurry to get there
export function skywolf(g, dt) { const P = g.P, S = P?.wsong, u = g.gfx.pComp?.u; if (!u || !S) return; const t = g.time - S.full, on = t < 3.4; S.lit = Math.max(0, S.lit - dt * 2.4); const want = g.finale?.end ? 1 : P.away || g.scene || P.dead ? 0 : on || S.n || g.combat > 0.2 ? 1 : 0.4; vis = damp(vis, want, 4, dt);
  let o = P.ay + 0.42 - yaw; o = Math.atan2(Math.sin(o), Math.cos(o)); if (Math.abs(o) > 1.4 && !S.n && !on) yaw += o; else if (Math.abs(o) > 0.12) yaw += (o - Math.sign(o) * 0.12) * (1 - Math.exp(-3 * dt)); el = damp(el, clamp(0.265 + (P.ap || 0) * 0.45, 0.19, 0.75), 2, dt);
  const F = on ? smooth(0, 0.25, t) * smooth(3.3, 2.3, t) : 0, big = 1 + 0.42 * (on ? smooth(0, 0.7, t) * smooth(3.4, 2.6, t) : 0), e = Math.max(0.12, el - (big - 1) * 0.11), s = Math.sin(yaw), c = Math.cos(yaw); u.uWfC.value.set(s * Math.cos(e), Math.sin(e), c * Math.cos(e)); u.uWfR.value.set(-c, 0, s); u.uWf.value.set(on ? 12 : S.n, S.lit, F, vis); u.uWg.value.set(on ? 0 : S.fell, clamp((g.time - (S.fallT ?? -9)) / 0.9), on ? t : 0, big); }
export const nowolf = (gfx) => { const u = gfx.pComp?.u; if (u) { u.uWf.value.w = 0; u.uSk.value.set(0, 9, 0, 0); } vis = hush = 0; };
// The sky hears the music too: every big drum goes out across it from the sun. When nothing sounds it lies flat
export function skybeat(g, dt) { const u = g.gfx.pComp?.u, c = g.crowd_, R = c?.R; if (!u || !R) return; const want = g.still_ ?? (g.mute ? 1 : 0); hush = damp(hush, want, want > hush ? 1.1 : 1.8, dt); const N = R.n * 2; let s = Math.floor(c.pos), q = 0; while (q < N && !R.big.has(((s % N) + N) % N)) { s--; q++; } u.uSk.value.set(hush, (c.pos - s) * R.st, (c.src ? 1 : 0.5) * (0.4 + 0.6 * clamp(g.combat || 0)) * (1 - hush), 0); }
