// In the lands where bells were hung there is one that is older than the place. Howl near it, and it answers.
import { v3, UP, hex, clamp } from './util.js';
import { palette } from './gfx.js';
import { whisper } from './tale.js';
const GOLD = hex(0xffd070).multiplyScalar(1.8), GREEN = hex(0x8fe0c0).multiplyScalar(1.3), _a = v3();
// where they are, and which note each one has. Together they are a tune
export const NOTE = { saffron: 0, firs: 2, nave: 4, tide: 3, canyon: 5, bells: 7, wheat: 6, coast: 9 };
export const ANSWER = Object.keys(NOTE);
// one stroke of a bell of any size. n: a step of the scale the music is in
export function stroke(au, p, n, g = 0.5, o = {}) { if (!au.on || !au.note) return; const out = au._out(p, g); if (!out) return; const t = au.c.currentTime + (o.at || 0) + 0.02, f = au.note(n, o.oct ?? 0), T = o.T ?? 3; for (const [m, k, d] of [[0.5, 0.42, 1.1], [1, 0.62, 1], [1.2, 0.3, 0.75], [1.5, 0.2, 0.6], [2, 0.3, 0.55], [2.67, 0.13, 0.35], [4.1, 0.07, 0.2]]) { au.osc(out, 'sine', f * m, f * m * 0.999, t, 0.004, k * 0.62, T * d); au.osc(out, 'sine', f * m * 1.004, f * m * 1.003, t, 0.004, k * 0.2, T * d * 0.9); } au.noise(out, 'bandpass', Math.min(5200, f * 6), f * 3, 2, t, 0.001, 0.14, 0.05); }
export class LandBell {
  constructor(g, land, r, keeps) { this.g = g; this.k = land; this.K = keeps; this.n = NOTE[land]; const l = g.w.statics.filter(s => s.n === 'bBell' && !s.gone && Math.hypot(s.x, s.z) < g.w.rim - 14).sort((a, b) => a.id - b.id); this.s = l.length ? l[Math.floor(r.f() * l.length)] : null; this.t = this.hT = 0; this.busy = -99; if (!this.s) return; this.s.row = palette('kpOld', [[0x6a8f84, 0.3], [0xd8a848, 0.5], 0x241c1c, 0x9ccab0], 'metal metal metal stone'); this.s.old = 1; g.w.dirty = true; g.actors.push(this); }
  blow() {}
  get at() { return _a.set(this.s.c.x, this.s.c.y, this.s.c.z); }
  update(dt) { const g = this.g, P = g.P; if (g.dead || this.s.gone) return false; this.t += dt; const d = Math.hypot(P.pos.x - this.s.x, P.pos.z - this.s.z); if (P.away || d > 13 || g.time - this.busy < 9) return true; /* it hums when somebody is near. You feel it before you hear it */
    if ((this.hT -= dt) <= 0) { this.hT = 3.4; const k = clamp((15 - d) / 9); g.au.osc && stroke(g.au, this.at.clone(), this.n, 0.13 * k, { oct: -2, T: 2.4 }); const y = g.w.surf(this.s.x, this.s.z) + 0.15; g.fx.ring(v3(this.s.x, y, this.s.z), UP, 1.6, 3.1, 0.35, 1.5, GREEN, 0.3 * k); if (!this.said && d < 10 && !this.K.bell[this.k] && g.combat < 0.25) { this.said = 1; whisper('', 'This bell is older than the rest of the place. It hums a little when you breathe out.', 1); } } return true; }
  heard(p) { const g = this.g, s = this.s; if (!s || s.gone || Math.hypot(p.x - s.x, p.z - s.z) > 17 || g.time - this.busy < 5) return; this.busy = g.time; g.after(1.1, () => { if (!g.dead && !s.gone) this.answer(); }); }
  answer() { const g = this.g, s = this.s, c = this.at.clone(), new_ = !this.K.bell[this.k], n = this.n; if (s.play) s.play(c, UP, v3(Math.sin(this.t), 0, Math.cos(this.t))); else g.ground.ring?.(s, c); [[0, n], [0.55, n + 2], [1.1, n + 4], [2.1, n]].forEach(([t, k], i) => g.after(t, () => { if (g.dead) return; stroke(g.au, c, k, 0.62, { oct: -1, T: 4 }); g.fx.ring(c.clone().setY(c.y + i * 0.7), UP, 0.8, 5 + i * 2.4, 0.9, 1.3, GOLD, 0.9); g.fx.glow(c, GOLD, 3.4 + i, 0.8, 0.8); }));
    const y = g.w.surf(s.x, s.z); let t = 0; g.actors.push({ blow() {}, draw: () => { g.gfx.light(c, GOLD, 13, 1.7 * Math.sin(Math.min(1, t / 4.2) * Math.PI)); }, update: (dt) => { t += dt; for (let i = 0; i < 2; i++) { const a = t * 5 + i * 3.1, r = 1.5 + 0.5 * Math.sin(t * 7 + i); g.fx.p(1, s.x + Math.sin(a) * r, y + 0.2 + ((t * 2.3 + i * 0.7) % 3), s.z + Math.cos(a) * r, Math.cos(a) * 0.4, 1.7, -Math.sin(a) * 0.4, 0.07, 1.6, GOLD); } return t < 4.2 && !g.dead; } }); g.shake(0.3, c);
    if (!new_) return; const had = Object.keys(this.K.bell).length; this.K.bell[this.k] = 1; g.app.saveNow(); const q = g.combat > 0.25 ? 0 : 1; g.after(1.6, () => { if (!g.dead) whisper('', 'It answered.', q); }); if (!had || had === ANSWER.length - 1) g.after(5.2, () => { if (!g.dead) whisper('', had ? 'A long way off, at home, something rolled over in its sleep.' : 'Something at home has heard it too.', q); }); }
  draw() {}
}
