// The Two Chairs. They sat side by side for years, and they still play that way: one asks, the other finishes the sentence.
// Leave one alone and it takes up the other's blade, and the other's part with it.
import { v3, rnd, UP } from './util.js';
import { C } from './battle.js';
const _a = v3(), _b = v3();
// who goes and how it is swung: over the head, from the left, from the right. Four in a row, then both in the same breath
const TUNES = [
  [[0, 1.57], [1, 0], [0, 3.14], [1, 1.57]],
  [[0, 0], [1, 0], [1, 3.14], [0, 1.57]],
  [[1, 3.14], [0, 1.57], [0, 0], [1, 1.57]],
];
export class Duet {
  constructor(g, two) { this.g = g; this.two = two; this.t = 4.5; this.n = 0; this.on = null; }
  get free() { return this.two.every(f => !f.dead && !f.flee && !f.atk && !f.pw && !f.go && !f.held && !(f.stagT > 0) && f.grounded && f.armedR && !(f.free > this.g.time)); }
  stop(t = 7) { for (const f of this.two) f.flank = null; this.on = null; this.t = t; }
  update(dt) { const g = this.g, [a, b] = this.two, D = this.on, p = a.tgt; if (!p || p.dead || p.away || a.dead || b.dead || b.tgt !== p) { if (D) this.stop(3); return; }
    if (!D) { if ((this.t -= dt) > 0) return; for (const f of this.two) { f.pwT = Math.max(f.pwT, 0.6); if (!f.atk) f.cool = Math.max(f.cool, 0.4); } /* they wait for each other */ if (!this.free || a.pos.distanceTo(p.pos) > 11 || b.pos.distanceTo(p.pos) > 11) return; const an = Math.atan2(a.pos.x - p.pos.x, a.pos.z - p.pos.z), bn = Math.atan2(b.pos.x - p.pos.x, b.pos.z - p.pos.z); let d = Math.atan2(Math.sin(bn - an), Math.cos(bn - an)); const s = d < 0 ? -1 : 1, m = an + d / 2; a.flank = { a: m - s * 0.9 }; b.flank = { a: m + s * 0.9 }; this.on = { t: 0, i: -1, l: TUNES[this.n++ % TUNES.length], p, ok: 0, at: 0 }; g.au.play('clash', a.pos, 0.6); g.au.play('clash', b.pos, 0.6); g.hud?.note('TOGETHER NOW'); g.net?.event('note', 'TOGETHER NOW'); for (const f of this.two) f.cool = 9; return; }
    D.t += dt; for (const f of this.two) f.cool = Math.max(f.cool, 0.6); // a line between them for as long as it lasts
    if ((this.ln = (this.ln || 0) + dt) > 0.05) { this.ln = 0; const q = _a.copy(a.weapon.tip).lerp(b.weapon.tip, 0.5); q.y += 0.7; g.fx.line([a.weapon.tip.clone(), q.clone(), b.weapon.tip.clone()], 0.014, C.gold, 0.09); }
    for (const f of this.two) if (f.stagT > 0.3 && !f.atk && f.cur?.x?.duo && !(f.stagT > 1)) f.parried(); // stepped out of counts as well
    if (this.two.some(f => f.flee || f.pw || f.stagT > 0.7 || f.held)) return this.stop(4);
    if (D.i < 0) { const near = this.two.every(f => Math.hypot(f.pos.x - p.pos.x - Math.sin(f.flank.a) * 2.7, f.pos.z - p.pos.z - Math.cos(f.flank.a) * 2.7) < 1.1); if (D.t < 0.5 || !near && D.t < 2) return; if (!near) return this.stop(3); D.i = 0; D.next = 0; }
    // each begins while the other's is still in the air, so that they land one after another
    const now = g.crowd_.now; if (D.i < D.l.length && now >= D.next) { const [w, ang] = D.l[D.i], f = this.two[w]; if (f.atk || f.stagT > 0) { if (now > D.next + 0.6) this.stop(4); return; } const lead = D.i ? Math.max(0.42, D.at + 0.5 - now) : 0.95; g.tok.add(f); f.begin([[ang, 1, 0.5, 0.68, 6, '', { min: lead, duo: this }]]); D.at = f.atk?.land ?? now + lead; D.i++; const nx = D.l[D.i]; D.next = !nx ? 9e9 : nx[0] === w ? D.at + 0.12 : Math.max(now + 0.12, D.at - 0.3); D.t = 0; return; }
    if (D.i >= D.l.length && now > D.at + 0.25) { const all = D.ok >= D.l.length; this.stop(all ? 10 : rnd(6, 8)); if (all) { for (const f of this.two) if (!f.dead) f.opened(2.8); g.hud?.note('BOTH OF THEM'); g.net?.event('note', 'BOTH OF THEM'); g.slowT = Math.max(g.slowT, 0.5); g.au.play('peal', p.pos, 1.2); p.gain?.(10); } else for (const f of this.two) f.cool = rnd(0.4, 1.2); } }
  // one of the four was turned
  met() { if (this.on) this.on.ok++; }
  // one of them is left. It has heard the other's part a thousand times
  static heir(f, dead) { const g = f.g; if (f.also) return; f.also = dead.rv.style; f.bc2 = dead.bc.clone(); f.dk = null; const go = () => { if (f.dead) return; if (!f.ph2) f.second(1); f.hp = Math.min(f.maxhp, f.hp + f.maxhp * 0.3); f.S = { ...f.S, dual: true }; const N = f.rv.n.toUpperCase(); g.hud?.banner(N + ' PLAYS BOTH PARTS', 'It has ' + dead.rv.n + "'s blade, and knows " + dead.rv.n + "'s hand"); g.net?.event('banner', N + ' PLAYS BOTH PARTS', ''); g.au.play('toll', f.pos, 1.6); for (let i = 0; i < 14; i++) { _b.copy(dead.pos).lerp(f.pos, i / 14); g.fx.p(1, _b.x + rnd(-0.3, 0.3), _b.y + 1 + rnd(-0.3, 0.3), _b.z + rnd(-0.3, 0.3), 0, 1, 0, 0.09, 0.9, f.bc2); } g.fx.ring(f.center(v3()), UP, 0.4, 6, 1, 0.6, f.bc2, 1.3); }; g.after(1.1, go); }
}
