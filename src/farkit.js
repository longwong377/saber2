// The great things that lie about in the country under the Camp: a bell in the lake, a sleeping face, a hand, a broken arch, a horn. Sculpted here, painted in farland.js.
// Slots: 0 old stone, 1 stone broken or cut not long ago, 2 inside, where people live and lamps burn, 3 bronze
import { sculpt } from './sdf.js';
import { noise3 } from './util.js';
const { sin, cos, abs, max, min, hypot: hyp, atan2: at2, PI } = Math, TAU = PI * 2;
const CUT = { op: 's', k: 0.12 }, NEW = { op: 's', slot: 1, k: 0.05 };
// it fell into the lake with its mouth down, and lost a piece of its lip
const PROF = [[0, 3.5], [0.28, 3.32], [0.62, 2.95], [1.5, 2.45], [2.8, 2.14], [4.1, 1.98], [4.9, 1.66], [5.4, 1.05], [5.62, 0.3]];
export const prof = (y) => { for (let i = 1; i < PROF.length; i++) if (y <= PROF[i][0]) { const t = (y - PROF[i - 1][0]) / (PROF[i][0] - PROF[i - 1][0]); return PROF[i - 1][1] + (PROF[i][1] - PROF[i - 1][1]) * t; } return 0.3; };
const bell = () => { const B = { slot: 3, k: 0.05 }, s = sculpt().lathe(0, 0, 0, PROF, { ...B, wall: 0.2 }); for (const [y, r] of [[0.16, 0.16], [0.95, 0.09], [1.2, 0.07], [3.02, 0.08], [3.72, 0.08], [4.62, 0.1]]) s.ring(0, y, 0, prof(y) + 0.06, r, B);
  s.fn((x, y, z) => { const a = at2(x, z), w = TAU / 22, q = a - w * Math.round(a / w), r = hyp(x, z), R = prof(3.37) + 0.12; return hyp(r * sin(q), y - 3.37, r * cos(q) - R) - 0.15; }, [-2.6, 3.1, -2.6, 2.6, 3.6, 2.6], B); // a row of studs, each as big as a house
  for (const [ax, x] of [['z', 0], ['x', 0]]) s.ring(x, 6.05, 0, 0.5, 0.17, { ...B, axis: ax }); s.cyl(0, 5.72, 0, 0.3, 0.62, 0.5, B);
  s.fn((x, y, z) => hyp(x, y - 1.05, z) - 0.62, [-0.7, 0.4, -0.7, 0.7, 1.7, 0.7], { slot: 3 }).cap(0, 1.4, 0, 0, 5.2, 0, 0.12, 0.12, { slot: 3 });
  s.fn((x, y, z) => hyp((x - 3.35) / 1.15, (y - 0.5) / 2.05, (z - 0.5) / 1.12) + 0.16 * noise3(x * 1.7, y * 1.7, z * 1.7, 4) - 1, [2, 0, -1, 5, 3, 2], { op: 's', slot: 3, k: 0.06 });
  s.fn((x, y, z) => { const u = z - 0.62 - 0.22 * sin(y * 2.9) - 0.1 * sin(y * 7.1); return x < 0 ? 9 : max(abs(u) - 0.075 * (4.6 - y), y - 4.6, 1.6 - y); }, [0, 1, 0, 3, 5, 2], { op: 's', slot: 3, k: 0.02 });
  return s.fn((x, y, z) => hyp(x, z) - prof(y) + 0.1 + (y > 5.3 ? 9 : 0), 0, { op: 'paint', slot: 2 }).noise(0.035, 1.3, 2); };
// It sleeps on its back. Somebody has been here with a chisel and taken its mouth
const face = () => { const s = sculpt().mirror().ball(0, 0.5, -0.1, [1.72, 2.25, 1.55]).ball(0, -1.05, 0.32, [1.22, 1.25, 1.1], { k: 0.5 }).ball(0, -1.95, 0.95, [0.52, 0.42, 0.42], { k: 0.4 });
  s.ball(0.92, -0.35, 0.92, [0.52, 0.42, 0.42], { k: 0.45 }).cap(0.22, 0.86, 1.52, 1.18, 0.72, 0.98, 0.2, 0.17, { k: 0.3 }); // cheek, brow
  s.ball(0.66, 0.36, 1.5, [0.42, 0.26, 0.34], { op: 's', k: 0.3 }).ball(0.66, 0.34, 1.08, [0.36, 0.3, 0.33], { k: 0.05 }); // the eye, and the lid that is down
  s.fn((x, y, z) => max(abs(y - 0.23 + 0.32 * (x - 0.66) ** 2) - 0.035, 1.1 - z, abs(x - 0.66) - 0.36), [0.2, 0, 1, 1.1, 0.5, 1.6], { op: 's', k: 0.04 });
  s.cap(0, 0.75, 1.42, 0, -0.42, 1.98, 0.17, 0.27, { k: 0.22 }).ball(0.22, -0.5, 1.72, [0.2, 0.17, 0.24], { k: 0.12 }).ball(0.12, -0.63, 1.9, [0.07, 0.05, 0.1], { op: 's', k: 0.04 });
  s.fn((x, y, z) => hyp((x - 1.7) / 0.26, (y - 0.1) / 0.62, (z + 0.12) / 0.42) * 0.26 - 0.26, [1.4, -0.6, -0.6, 2, 0.8, 0.4], { k: 0.12 }).ball(1.88, 0.14, 0.02, [0.12, 0.36, 0.2], { op: 's', k: 0.05 });
  // hair, combed back in ropes, and the band that holds it
  s.fn((x, y, z) => { const a = at2(x, z + 0.1), r = hyp(x / 1.84, (y - 0.62) / 2.32, (z + 0.12) / 1.66); return max((r - 1.02 - 0.045 * abs(sin(a * 7 + y * 1.1))) * 1.5, 1.42 - y + 0.28 * abs(x) + (z < 0 ? z * 0.9 : 0)); }, [-1.95, 0, -1.9, 1.95, 3.1, 1.75], { k: 0.04 });
  s.fn((x, y, z) => { const r = hyp(x / 1.82, (y - 0.5) / 2.33, (z + 0.1) / 1.66), h = y - 1.5 - 0.1 * abs(x); return max(abs(h) - 0.15, abs((r - 1.05) * 1.6) - 0.085); }, [-2, 1.2, -1.9, 2, 1.9, 1.8], { slot: 3, k: 0.02 }).ball(0, 1.52, 1.62, [0.24, 0.24, 0.14], { slot: 3, k: 0.02 });
  // where the mouth was: a square hole, hacked, deeper on one side
  s.fn((x, y, z) => max(abs(x) - 0.64 - 0.09 * noise3(x * 5, y * 5, z * 3, 8), abs(y + 1.18) - 0.3 - 0.07 * noise3(x * 4, y * 6, z * 4, 3), 1.06 - z + 0.12 * sin(x * 9) * sin(y * 13)), [-0.8, -1.6, 0.8, 0.8, -0.8, 1.8], NEW);
  return s.fn((x, y, z) => z + 0.35, 0, { op: 's', k: 0.02 }).noise(0.04, 1.25, 14); };
// and later, when there is something to say again, people carve it a new one. They are not very good at it
const mouth = () => sculpt().ball(0.03, -1.05, 1.2, [0.62, 0.15, 0.24], { slot: 1 }).ball(-0.04, -1.31, 1.22, [0.5, 0.17, 0.25], { slot: 1, k: 0.05 }).cap(-0.58, -1.18, 1.16, -0.72, -1.02, 1.05, 0.11, 0.08, { slot: 1 }).cap(0.58, -1.17, 1.16, 0.74, -1.1, 1.05, 0.11, 0.07, { slot: 1 }).fn((x, y, z) => max(abs(y + 1.17 + 0.05 * x - 0.1 * x * x) - 0.03, 1.2 - z, abs(x) - 0.55), [-0.6, -1.4, 1, 0.6, -1, 1.6], { op: 's', slot: 1, k: 0.03 }).noise(0.03, 3.1, 5);
// one hand, held up, as if to say: here
const hand = () => { const s = sculpt().ball(0, 2.35, -0.02, [1.22, 1.45, 0.52]).cap(0, 1.4, 0, 0, -0.6, 0.05, 0.72, 0.86, { k: 0.5 }).ball(1.0, 1.75, 0.22, [0.5, 0.75, 0.46], { k: 0.35 }).ball(-0.92, 1.95, 0.16, [0.42, 0.9, 0.4], { k: 0.3 }).ball(0, 3.3, 0.14, [1.1, 0.3, 0.38], { k: 0.25 });
  const F = [[[-0.96, 3.3, 0], [-1.2, 4.0, 0.16], [-1.32, 4.55, 0.5], [-1.34, 4.9, 0.86], 0.27], [[-0.38, 3.5, 0], [-0.47, 4.5, 0.1], [-0.5, 5.2, 0.4], [-0.5, 5.65, 0.82], 0.3], [[0.27, 3.5, 0], [0.34, 4.55, 0.06], [0.38, 5.35, 0.24], [0.4, 5.95, 0.56], 0.31], [[0.88, 3.35, 0], [1.08, 4.35, 0.04], [1.2, 5.0, 0.16], null, 0.3]];
  for (const [a, b, c, d, r] of F) { s.cap(...a, ...b, r, r * 0.94, { k: 0.14 }).cap(...b, ...c, r * 0.95, r * 0.86, { k: 0.09 }).ball(b[0], b[1], b[2] - 0.05, r * 1.06, { k: 0.08 }); if (d) s.cap(...c, ...d, r * 0.87, r * 0.68, { k: 0.08 }).ball(c[0], c[1], c[2] - 0.05, r * 0.96, { k: 0.06 }).ball(d[0], d[1] + 0.06, d[2] - 0.2, [r * 0.42, r * 0.5, r * 0.3], { k: 0.04 }); }
  s.fn((x, y, z) => 4.62 - y + 0.35 * (x - 1.1) + 0.1 * noise3(x * 4, y * 4, z * 4, 6) + (x < 0.72 ? 9 : 0), [0, 0, 0, 0, 0, 0], { op: 's', slot: 1, k: 0.03 }); // one finger is gone
  s.cap(1.15, 1.75, 0.2, 1.86, 2.75, 0.62, 0.42, 0.31, { k: 0.3 }).cap(1.86, 2.75, 0.62, 2.02, 3.55, 0.98, 0.31, 0.24, { k: 0.1 }).ball(1.9, 2.75, 0.58, 0.34, { k: 0.06 });
  s.ball(0.05, 2.2, 0.72, [0.62, 0.72, 0.36], { ...CUT, k: 0.3 }); for (const [a, b, c, d] of [[-0.85, 2.95, 0.1, 2.75], [0.1, 2.75, 0.8, 3.1], [-0.8, 2.45, 0.55, 2.2]]) s.cap(a, b, 0.56, c, d, 0.56, 0.05, 0.05, { op: 's', k: 0.07 });  // the lines in it
  return s.ring(0.3, 4.02, 0.05, 0.35, 0.09, { slot: 3, k: 0.01 }).ring(0, 0.62, 0.02, 0.84, 0.1, { slot: 3, k: 0.02 }).noise(0.035, 1.5, 21); };
// what is left of a bridge that went from one side of the country to the other
const arch = () => { const s = sculpt().fn((x, y, z) => { const r = hyp(x, max(0, y - 4)), ring = abs((y > 4 ? r : abs(x)) - 3) - 0.62; return max(ring, abs(z) - 0.75, -y) * 0.85; }, [-3.7, 0, -0.8, 3.7, 7.7, 0.8]);
  s.fn((x, y, z) => { const r = hyp(x, y - 4); return y < 4 ? 9 : max(abs(r - 3.62) - 0.14, abs(z) - 0.92) * 0.85; }, [-3.9, 4, -0.95, 3.9, 7.9, 0.95], { k: 0.01 }).fn((x, y, z) => { const r = hyp(x, y - 4); return y < 4 ? 9 : max(abs(r - 2.42) - 0.09, abs(z) - 0.84) * 0.85; }, [-2.6, 4, -0.9, 2.6, 6.6, 0.9], { k: 0.01 });
  for (const q of [-1, 1]) { s.box(q * 3, 3.95, 0, 0.84, 0.13, 0.98, 0.03).box(q * 3, 3.7, 0, 0.74, 0.08, 0.88, 0.03).box(q * 3, 0.28, 0, 0.98, 0.42, 1.14, 0.05).box(q * 3, 0.85, 0, 0.82, 0.2, 0.96, 0.05); s.fn((x, y, z) => { const u = q * x - 6, r = hyp(u, y - 4); return u > -0.4 - (q > 0 ? 1.35 : 0.5) || y < 4 ? 9 : max(abs(r - 3) - 0.5, abs(z) - 0.7) * 0.85; }, [q > 0 ? 3 : -5.6, 4, -0.8, q > 0 ? 5.6 : -3, 7.4, 0.8], { k: 0.02 }); }
  s.fn((x, y, z) => hyp((x - 2.45) / 1.35, (y - 6.75) / 1.25, z / 3) * 1.25 - 1.25 + 0.3 * noise3(x * 1.9, y * 1.9, z * 1.9, 11), [1, 5, -1, 4, 8, 1], { op: 's', slot: 1, k: 0.05 });
  for (const [x, y, z, r] of [[-3.75, 2.2, 0.75, 0.36], [3.7, 3.1, 0.7, 0.3], [-1.3, 7.5, -0.95, 0.42], [-2.4, 1.3, -0.8, 0.3], [3.4, 1.8, -0.85, 0.34]]) s.ball(x, y, z, r, { op: 's', slot: 1, k: 0.04 });
  return s.noise(0.06, 1.3, 11); };
// a hunting horn. Whoever blew it was not one of us
const horn = () => { const P = [[-3.9, 5.5, -0.75, 0.2], [-3.3, 5.2, -0.7, 0.14], [-1.9, 4.95, -0.62, 0.17]]; for (let i = 0; i <= 30; i++) { const a = PI / 2 - i / 30 * (TAU + PI / 2 + 0.35); P.push([cos(a) * 2.2, 2.7 + sin(a) * 2.2, -0.55 + i * 0.0425, 0.19 + i * 0.012]); } P.push([1.88, 0.9, 1.1, 0.62]);
  const s = sculpt(); for (let i = 0; i < P.length - 1; i++) s.cap(P[i][0], P[i][1], P[i][2], P[i + 1][0], P[i + 1][1], P[i + 1][2], P[i][3], P[i + 1][3], { slot: 3, k: 0.05 });
  s.ball(-4.0, 5.55, -0.76, 0.26, { slot: 3, k: 0.05 }); for (const i of [7, 15, 23, 31]) { const [x, y, z, r] = P[i], q = P[i + 1], X = q[0] - x, Y = q[1] - y, L = hyp(X, Y); s.cap(x, y, z, x + X / L * 0.16, y + Y / L * 0.16, z, r + 0.11, r + 0.11, { slot: 3, k: 0.01 }); }
  // the mouth of it opens like a flower
  const O = [1.8, 0.95, 1.3], V = [-0.33, 0.12, 0.936], N = 2.3, rad = (t) => 0.62 + 0.3 * t / N + 1.15 * (t / N) ** 3, to = (x, y, z) => { const a = x - O[0], b = y - O[1], c = z - O[2], t = a * V[0] + b * V[1] + c * V[2]; return [t, hyp(a - V[0] * t, b - V[1] * t, c - V[2] * t)]; };
  s.fn((x, y, z) => { const [t, r] = to(x, y, z); return max(abs(r - rad(t < 0 ? 0 : t > N ? N : t)) * 0.75 - 0.15, -t, t - N); }, [-1.4, -1.6, 0.8, 3.4, 3.4, 4], { slot: 3, k: 0.05 }).fn((x, y, z) => { const [t, r] = to(x, y, z); return t < 0.4 || t > N ? 9 : r - rad(t); }, 0, { op: 'paint', slot: 2 });
  return s.noise(0.03, 1.4, 31); };
export const FARKIT = { ffBell: [bell, 58, 42, 0], ffFace: [face, 66, 28, 0], ffMouth: [mouth, 26, 12, 0], ffHand: [hand, 70, 30, 0], ffArch: [arch, 68, 28, 0], ffHorn: [horn, 70, 32, 0] };
