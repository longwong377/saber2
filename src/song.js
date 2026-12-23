// The wolf's tune. Every blow you answer on time is its next note, in the key and on the beat of whatever is playing.
// Get hit and you lose the bar you were in. Twelve notes make a line, and at the end of a line you are not singing alone.
import { v3, UP, rnd } from './util.js';
import { C } from './battle.js';
export const LINE = 12, BARS = [0, 4, 7, 11];
const _a = v3();
export class Song {
  constructor(p) { this.p = p; this.n = 0; this.tot = 0; this.at = -9; this.lit = 0; this.fell = 0; this.full = -9; p.on('parry', () => this.note()); p.on('ghost', () => this.note()); p.on('volley', () => this.note()); p.on('hurt', (_, d, o) => { if (d > 3 && o?.src?.team === 1) this.miss(); }); }
  // an answer: a blow turned, a volley sent home, a blade let past at the last moment
  note() { const p = this.p, g = p.g; if (p.remote || g.time - this.at < 0.12) return; this.at = g.time; if (p === g.P) g.au.sing?.(this.tot); this.tot++; this.n++; this.lit = 1; if (this.n >= LINE) this.line(); }
  miss() { const b = BARS.filter(q => q <= this.n).pop(), l = this.n - b; if (!l) return; this.n = b; this.tot -= l; this.fell = l; this.fallT = this.p.g.time; }
  // the end of a line. Whoever runs with you takes it up, and nobody who heard it can hold a blade straight
  line() { const p = this.p, g = p.g; this.n = 0; this.full = g.time; p.br = p.maxbr; p.hp = Math.min(p.maxhp, p.hp + p.maxhp * 0.12); for (const w of g.wolves) if (w.owner === p) w.howl(); if (p === g.P) { g.hud?.banner('YOUR WOLF ANSWERS'); g.au.voice('howl', p.pos, 1); g.slowT = Math.max(g.slowT, 0.5); } p.center(_a); g.fx.ring(_a.clone(), UP, 0.6, 17, 1.6, 0.8, C.gold, 1.1); g.fx.ring(_a.clone(), UP, 0.4, 11, 0.8, 0.55, C.hot, 0.8); g.shake(0.4); p.critT = Math.max(p.critT || 0, 2.2);
    if (g.net?.client) { for (const f of g.fighters) if (f.team === 1 && !f.dead && f.pos.distanceToSquared(p.pos) < 289) g.net.parried(f, 0.6); return; } for (const f of g.fighters) { if (f.team !== 1 || f.dead || f.pos.distanceToSquared(p.pos) > 17 * 17) continue; const big = f.T.boss || f.isRival; f.atk = null; f.tele = 0; f.vol = null; g.dropToken(f); f.stagT = Math.max(f.stagT || 0, big ? 0.9 : rnd(1.6, 2.2)); f.stagDir.subVectors(f.pos, p.pos).setY(0).normalize(); if (f.T.gun) f.rel = Math.max(f.rel || 0, 3); } if (g.crowd_) g.crowd_.v = null; p.hook('line'); }
}
