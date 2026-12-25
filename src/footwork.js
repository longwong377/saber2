// Where the feet go in a blow. A cut is a step: one foot comes down as it lands, the weight goes over it, and the other follows, turns on its toe or is dragged.
import { smooth } from './util.js';

// m: 'front' sends the leg that is already ahead further out, 'swap' brings the one behind through. a: when, in parts of the cut: the lead foot leaves, lands, the other leaves, lands
// lf ls: how far ahead and aside the lead foot lands. rf rs: the same for the one behind. up: how high the lead foot comes, arc: how wide it swings round on the way
// out: how far the back foot is turned out until the hips go through it. heel: how high its heel comes after. dip, sh: how deep the hips go, how much weight goes over. rise: both legs under you, half way. drag: the back foot never leaves the ground
const st = (o) => ({ m: 'swap', a: [0.02, 0.32, 0.36, 0.66], lf: 0.46, ls: 0.13, rf: -0.34, rs: 0.17, up: 0.15, arc: 0, out: 0.75, heel: 0.5, dip: 1, sh: 1, rise: 0.03, drag: 0, hop: 0, ...o });
export const STEPS = {
  // lunges: out on the front leg, through on the other, then everything thrown over the front knee with the back foot trailing
  fang: [st({ m: 'front', a: [0.03, 0.34, 0.44, 0.74], lf: 0.56, dip: 0.4 }), st({ lf: 0.52, dip: 0.35, rise: 0.07 }), st({ m: 'front', a: [0.1, 0.42, 0.5, 0.9], lf: 0.74, up: 0.27, rf: -0.42, heel: 0.95, dip: 0.95, sh: 1.25, rise: 0.07, drag: 1 })],
  // never flat on the ground: short quick changes, then both feet at once
  twins: [st({ m: 'front', a: [0.0, 0.32, 0.2, 0.56], lf: 0.36, ls: 0.1, rf: -0.26, rs: 0.13, up: 0.1, heel: 0.8, dip: 0.2, rise: 0.05 }), ...[0, 1, 2].map(i => st({ a: [0.0, 0.34, 0.16, 0.54], lf: 0.34 + 0.05 * i, ls: 0.1, rf: -0.27, rs: 0.13, up: 0.13, heel: 0.85, dip: 0.2, rise: 0.08 })), st({ a: [0.1, 0.42, 0.13, 0.46], lf: 0.5, ls: 0.2, rf: -0.36, rs: 0.24, up: 0.2, heel: 0.5, dip: 1.15, sh: 1.1, rise: 0.12, hop: 0.16 })],
  // turns on the ball of one foot while the other is carried round it
  jaw: [st({ m: 'front', a: [0.04, 0.32, 0.4, 0.72], lf: 0.44, out: 1.15, heel: 0.7, dip: 0.4 }), st({ arc: 0.34, out: 1.1, heel: 0.75, up: 0.1, dip: 0.4, rise: 0.05 }), st({ arc: 0.34, out: 1.1, heel: 0.75, up: 0.1, lf: 0.5, dip: 0.5, rise: 0.05 }), st({ m: 'front', a: [0.03, 0.24, 0.6, 0.9], lf: 0.3, ls: 0.06, up: 0.12, rf: -0.42, rs: 0.2, dip: 0.7, sh: 0.8 })],
  // plants wide and stays: the ground has to hold it
  maul: [st({ a: [0.03, 0.34, 0.5, 0.84], lf: 0.52, ls: 0.25, rf: -0.38, rs: 0.3, up: 0.24, out: 0.9, heel: 0.45, dip: 0.85, sh: 1.25, rise: 0.06, drag: 1 }), st({ m: 'front', a: [0.06, 0.4, 0.52, 0.86], lf: 0.58, ls: 0.27, rf: -0.36, rs: 0.33, up: 0.38, out: 0.9, heel: 0.35, dip: 1.25, sh: 1.2, rise: 0.1, drag: 1 })],
  thrust: [st({ m: 'front', a: [0.02, 0.34, 0.6, 0.95], lf: 0.8, up: 0.13, rf: -0.42, heel: 0.95, dip: 0.9, sh: 1.2, drag: 1 })],
};
// anybody else with a blade: through on every cut, and out on the front leg for the big one
const FOE = { cut: st({ lf: 0.56, ls: 0.15, up: 0.2, heel: 0.7, dip: 0.5, rise: 0.05 }), big: st({ m: 'front', lf: 0.72, ls: 0.17, up: 0.3, rf: -0.4, heel: 0.95, dip: 0.95, sh: 1.2, drag: 1 }), blow: st({ m: 'front', lf: 0.62, rf: -0.36, rs: 0.2, up: 0.25, dip: 0.6 }) };
export const step = (form, n, last) => { const l = STEPS[form] || STEPS.fang; return last ? l[l.length - 1] : l[n % l.length] || l[0]; };
// which foot goes first. l, r: the two of them, F: which way the body looks
export const first = (S, l, r, F, go) => { const front = (l.x - r.x) * F.x + (l.z - r.z) * F.z > 0 ? 0 : 1; return S.m === 'swap' || go ? 1 - front : front; };
// the feet of a blow. a: { w, h } when it strikes, in parts of itself. big: the last of a run
const OUT = [0, 0, 0, 0];
export const stepIn = (a, q, blade) => { OUT[0] = a.w - 0.12; OUT[1] = a.w + 0.07; OUT[2] = a.h - 0.03; OUT[3] = Math.min(0.99, a.h + 0.17); return new Step(a.id ?? 1, q, a.dur, true, OUT, !blade ? FOE.blow : a.thr || a.dur > 0.95 ? FOE.big : FOE.cut, 0, 0, false); };

// a blow as the legs know it. Every number is there from birth, as a number that is not whole, or the machine has to learn each new sort of blow again
export class Step { constructor(id, q, dur, heavy, a, st, go, lt, spin) { this.id = ''; this.q = this.dur = this.lt = 0.5; this.id = id; this.q = q; this.dur = dur; this.heavy = heavy; this.a = a; this.st = st; this.go = go; this.lt = lt; this.spin = spin; } }

// one foot of the two, for one moment of a blow. Everything is worked out in the open: this runs for whoever is fighting
export function tread(rig, i, sg, f, o, W, F, Rt, PF, PR, v, piv, dt) { const sp = Math.sqrt(v.x * v.x + v.z * v.z), k = rig.k, S = W.st || FOE.blow, A = W.a || S.a, lead = rig.swL === i, q = W.q, P = f.p, x0 = o.pos.x, z0 = o.pos.z, lo = S.drag && !W.go; let a0 = lead ? A[0] : lo ? A[2] : W.go ? 0.42 : A[2], a1 = lead ? A[1] : lo ? A[3] : W.go ? 0.82 : A[3];
  // the body is leaving it behind: it goes now, not when it was meant to
  if (!piv && !lead && !f.mv && q < a0 && (P.x - x0) ** 2 + (P.z - z0) ** 2 > 0.8 * k * k) f.es = q + 1e-4; if (f.es && !lead) { a0 = f.es; a1 = Math.min(0.97, Math.max(a0 + 0.3, A[1] + 0.12)); } let t = (q - a0) / (a1 - a0); t = t < 0 ? 0 : t > 1 ? 1 : t; f.t = 1;
  // round on one foot: the lead one stays where it is and turns, the other is carried by the hips and put down when they stop
  if (piv && !lead) { const e = 1 - Math.exp(-30 * dt), fx = x0 + (PF.x * -0.36 + PR.x * sg * 0.17) * k, fz = z0 + (PF.z * -0.36 + PR.z * sg * 0.17) * k, w = Math.abs(rig.hw_ || 0), up = 0.085 * Math.min(1, w / 5) * k; P.x += (fx - P.x) * e; P.z += (fz - P.z) * e; const h = o.H(P.x, P.z); P.y += (h + up - P.y) * (1 - Math.exp(-22 * dt)); const was = f.down; f.down = up < 0.02 * k; if (f.down) { P.y = h; if (!was) rig.step = i + 1; } f.pl = 1; f.sk = 1; return; }
  const fw = (lead ? S.lf : S.rf) * k, sd = sg * (lead ? S.ls : S.rs) * k; let tx = x0 + F.x * fw + Rt.x * sd, tz = z0 + F.z * fw + Rt.z * sd;
  if (lead) { const K = Math.min(Math.max(0, Math.max(a1, W.lt || 0) - q) * W.dur * 0.75, 0.55 * k / (sp || 1)); tx += v.x * K; tz += v.z * K; }
  if (t > 0 && !f.mv) { f.mv = 1; f.from.copy(P); if (!lead) { const dx = P.x - x0, dz = P.z - z0, al = (dx * F.x + dz * F.z) / k, sl = (dx * Rt.x + dz * Rt.z) * sg / k; f.sk = al > S.rf - 0.16 && al < S.rf + 0.13 && sl > 0.03 && sl < S.rs + 0.2 ? 1 : 0; } } // already where it should be: it stays, and only turns
  if (t > 0 && t < 1 && !f.sk) { const e = t * t * (3 - 2 * t), b = Math.sin(t * Math.PI), dx = tx - f.from.x, dz = tz - f.from.z, far = Math.sqrt(dx * dx + dz * dz) / k, ar = lead ? S.arc * b * sg * k * Math.min(1, far * 1.5) : 0; P.x = f.from.x + dx * e + Rt.x * ar; P.z = f.from.z + dz * e + Rt.z * ar; const up = lead ? S.up * (0.45 + 0.55 * Math.min(1, far * 1.6)) : lo && !f.es ? 0.012 : Math.max(S.hop, Math.min(0.1, 0.03 + far * 0.1)); P.y = o.H(P.x, P.z) + b * up * k; f.down = false; f.pl = 0; }
  else { if (t >= 1 && !f.pl) { f.pl = 1; if (!f.sk) { P.x = tx; P.z = tz; if (lead || !lo) rig.step = i + 1; } } P.y += (o.H(P.x, P.z) - P.y) * (1 - Math.exp(-30 * dt)); f.down = true; if (t <= 0) f.pl = 0; else if (!piv) { // the body has gone past the foot that carried it: it catches up
      const al = ((P.x - x0) * F.x + (P.z - z0) * F.z) / k; if (!f.cs && al < (lead ? 0.06 : -0.84)) { f.cs = 0.001; f.from.copy(P); } if (f.cs) { f.cs = Math.min(1, f.cs + dt * 7); const e = f.cs * f.cs * (3 - 2 * f.cs), K = 0.05 * (1 - f.cs), u = lead ? 0.36 : -0.2; tx = x0 + (F.x * u + Rt.x * sg * 0.14) * k + v.x * K; tz = z0 + (F.z * u + Rt.z * sg * 0.14) * k + v.z * K; P.x = f.from.x + (tx - f.from.x) * e; P.z = f.from.z + (tz - f.from.z) * e; P.y = o.H(P.x, P.z) + Math.sin(f.cs * Math.PI) * 0.11 * k; if (f.cs >= 1) { f.cs = 0; rig.step = i + 1; } else f.down = false; } } }
  const dx = P.x - x0, dz = P.z - z0, far = Math.sqrt(dx * dx + dz * dz), mx = 1.05 * k; if (far > mx) { P.x = x0 + dx / far * mx; P.z = z0 + dz / far * mx; } }
// how far through the back foot the hips have turned
export const through = (W) => { const A = W.a || (W.st || FOE.blow).a; return smooth(A[1] - 0.1, A[1] + 0.16, W.q); };
