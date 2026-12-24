// The Moth Queen: four broad wings with eyes on them, long tails, a collar of down, combed feelers and a lamp in her belly
import { sculpt } from './sdf.js';
const cl = (x, a, b) => x < a ? a : x > b ? b : x, sm = (a, b, x) => { const t = cl((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const R = 15.2, OUT = 11.2;
const lead = (x) => { const t = x / R; return 2.3 + 2.6 * Math.sin(t * 2.3) - 1.9 * t ** 5; };
const trail = (x) => { const w = 0.28 * Math.abs(Math.sin(x * 1.05 + 0.4)); return x < OUT ? -1.3 - 5.3 * Math.sin(x / OUT * Math.PI / 2) + w : -6.6 + w + (lead(R) + 6.6) * ((x - OUT) / (R - OUT)) ** 1.5; };
const veins = (x, z, list, z0) => { const r = Math.hypot(x, z - z0), a = Math.atan2(z - z0, x); let d = 9; for (const v of list) { const e = Math.abs(a - v - 0.05 * Math.sin(r * 0.5)); if (e < 1) d = Math.min(d, r * e); } return d; };
const FV = [0.17, 0.02, -0.14, -0.3, -0.47, -0.68], HV = [-0.42, -0.68, -0.94, -1.2, -1.45];
const eye = (s, k, ex, ez, r) => { const q = (x, z) => Math.hypot(k * x - ex, (z - ez) * 1.18); s.fn((x, y, z) => q(x, z) - r, 0, { op: 'paint', slot: 2 }); s.fn((x, y, z) => Math.abs(q(x, z) - r * 0.78) - r * 0.1, 0, { op: 'paint', slot: 1 }); s.fn((x, y, z) => q(x, z) - r * 0.5, 0, { op: 'paint', slot: 3 }); return s.fn((x, y, z) => Math.hypot((k * x - ex) * 1.9, z - ez) - r * 0.24, 0, { op: 'paint', slot: 2 }); };
const fore = (k) => () => { const cam = (x, z) => 1.1 * Math.sin(x / R * 2.5) - 0.012 * (z + 1) ** 2, s = sculpt(); const b = [0, -1.2, -7, R + 0.1, 2, 5.4];
  s.fn((x, y, z) => { x *= k; const u = cl(x, 0, R); const e = Math.max(z - lead(u), trail(u) - z, -x, x - R) * 0.62; const v = veins(x, z, FV, 0.7); return Math.max(e, (Math.abs(y - cam(x, z) - 0.1 * sm(0.5, 0, v)) - 0.13 - 0.16 * (1 - u / R) - 0.05 * sm(0.4, 0, v)) * 0.85); }, k > 0 ? b : [-b[3], b[1], b[2], 0, b[4], b[5]], { slot: 0 });
  // the front edge: a gold bone
  for (let i = 0; i < 7; i++) { const a = i / 7 * R * 0.985, c = (i + 1) / 7 * R * 0.985; s.cap(k * a, cam(a, lead(a)) + 0.02, lead(a) - 0.12, k * c, cam(c, lead(c)) + 0.02, lead(c) - 0.12, 0.42 - i * 0.045, 0.375 - i * 0.045, { slot: 1, k: 0.05 }); }
  s.fn((x, y, z) => { x *= k; return Math.abs(x + z * 0.35 - 4.3 - 0.45 * Math.sin(z * 1.7)) - 0.34; }, 0, { op: 'paint', slot: 2 });
  s.fn((x, y, z) => { x *= k; const u = cl(x, 0, R), m = Math.min(z - trail(u), (R - x) * 0.9); return m - (1.6 + 0.35 * Math.sin(x * 2.1 + z)) * sm(3, 8, x); }, 0, { op: 'paint', slot: 2 });
  s.fn((x, y, z) => { x *= k; const v = veins(x, z, FV, 0.7); return v - 0.085 - 0.004 * x; }, 0, { op: 'paint', slot: 1 });
  return eye(s, k, 8.9, 0.1, 1.95); };
const hind = (k) => () => { const s = sculpt(), cam = (x, z) => -0.25 + 0.35 * Math.sin(x * 0.35) - 0.0035 * z * z; const b = [0, -2.2, -17.5, 10.6, 1.2, 1.3];
  const T = [[5.4, -6.2, 1.5], [6.9, -9.4, 0.72], [7.6, -12.4, 0.5], [8.9, -15.6, 0.95], [9.4, -16.4, 0.5]];
  const tail = (x, z) => { let d = 9; for (let i = 0; i < 4; i++) { const [ax, az, r1] = T[i], [bx, bz, r2] = T[i + 1], dx = bx - ax, dz = bz - az, h = cl(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1); d = Math.min(d, Math.hypot(x - ax - dx * h, z - az - dz * h) - r1 - (r2 - r1) * h); } return d; };
  const lobe = (x, z) => { const c = Math.cos(0.72), q = Math.sin(0.72), u = (x - 3.9) * c - (z + 3.2) * q, v = (x - 3.9) * q + (z + 3.2) * c; return (Math.hypot(u / 5.5, v / 3.7) - 1) * 3.7 + 0.16 * Math.sin(Math.atan2(v, u) * 13); };
  const sh = (x, z) => { const a = lobe(x, z), c = tail(x, z), h = Math.max(0, 1.2 - Math.abs(a - c)); return Math.min(a, c) - h * h * 0.25 / 1.2; };
  s.fn((x, y, z) => { x *= k; const v = veins(x, z, HV, 0.2); return Math.max(sh(x, z) * 0.8, -x, (Math.abs(y - cam(x, z) - 0.08 * sm(0.5, 0, v)) - 0.17 - 0.05 * sm(0.4, 0, v)) * 0.85); }, k > 0 ? b : [-b[3], b[1], b[2], 0, b[4], b[5]], { slot: 0 });
  s.fn((x, y, z) => { x *= k; return -sh(x, z) - 0.62 - 0.14 * Math.sin(x * 2.3 + z * 1.4); }, 0, { op: 'paint', slot: 2 });
  s.fn((x, y, z) => { x *= k; return z > -8.5 ? 0.3 : Math.abs(tail(x, z) + 0.05) - 0.14; }, 0, { op: 'paint', slot: 1 });
  s.fn((x, y, z) => { x *= k; return z < -9 ? 1 : veins(x, z, HV, 0.2) - 0.08; }, 0, { op: 'paint', slot: 1 });
  return eye(s, k, 5.1, -4.3, 1.45); };
const body = () => { const s = sculpt().mirror(); s.ball(0, 0.15, 1.2, [1.75, 1.6, 2.5]).ball(0, -0.35, -4.4, [1.35, 1.3, 4.9], { k: 0.8 }).cap(0, -0.4, -8, 0, 0.1, -11.6, 0.55, 0.12, { k: 0.7 });
  s.fn((x, y, z) => { const v = ((z * 0.62) % 1 + 1) % 1; return Math.max(Math.abs(v - 0.5) * 1.6 - 0.24, z + 1.4, -y - 0.5); }, 0, { op: 'paint', slot: 2 });
  // the down round her neck: two rows of tufts, laid back
  for (let q = 0; q < 2; q++) for (let i = 0; i < 9; i++) { const a = -1.35 + (i + q * 0.5) / 8.5 * 2.75, c = Math.cos(a), y = Math.sin(a), l = 1 + 0.18 * Math.sin(i * 5.1 + q); if (c < -0.05) continue; s.cap(c * 1.15, 0.2 + y * 1.1, 3.3 - q * 0.7, c * (2.0 + q * 0.35) * l, 0.25 + y * (1.9 + q * 0.3) * l, 1.9 - q * 1.1, 0.42, 0.1, { slot: q ? 0 : 1, k: 0.12 }); }
  s.ball(0, 0.3, 4.35, [0.95, 0.95, 1.0], { slot: 2, k: 0.1 }).ball(0, 0.12, 4.95, [0.6, 0.86, 0.62], { slot: 0, k: 0.04 }).ball(0.72, 0.42, 4.72, [0.44, 0.52, 0.5], { slot: 3 }).cap(0, -0.55, 5.2, 0, -1.25, 5.0, 0.14, 0.05, { slot: 2, k: 0.1 });
  s.ball(0.25, 0.2, 5.5, [0.15, 0.06, 0.12], { op: 's', slot: 2 });
  s.cap(0, 1.1, 4.5, 0, 2.5, 4.1, 0.16, 0.03, { slot: 1, k: 0.05 }).cap(0.35, 1.05, 4.4, 0.75, 2.05, 4.0, 0.14, 0.03, { slot: 1, k: 0.05 }).cap(0.62, 0.95, 4.2, 1.25, 1.55, 3.8, 0.12, 0.03, { slot: 1, k: 0.05 });
  // the lamp she keeps lit
  s.ball(0, -1.35, -3.2, [0.85, 0.85, 2.5], { slot: 3, k: 0.1 }); for (const z of [-5.2, -4.2, -3.2, -2.2, -1.2]) s.ring(0, -0.95, z, 1.18 - Math.abs(z + 3.2) * 0.08, 0.1, { slot: 1, axis: 'z' });
  for (const [z, x] of [[2.6, 1.7], [1.4, 2.1], [0.1, 1.9]]) s.cap(1.0, -1.0, z, x, -1.9, z - 0.3, 0.17, 0.13, { slot: 2, k: 0.1 }).cap(x, -1.9, z - 0.3, x * 0.7, -2.7, z - 1.5, 0.13, 0.06, { slot: 2 });
  return s; };
const feel = () => { const s = sculpt().mirror(); const P = (t) => [0.4 + 3.4 * t + 0.5 * Math.sin(t * 3), 0.9 * Math.sin(t * 2.4) + 0.5 * t, 2.8 * t - 1.5 * t * t]; for (let i = 0; i < 12; i++) { const a = P(i / 12), b = P((i + 1) / 12); s.cap(...a, ...b, 0.11 - i * 0.005, 0.105 - i * 0.005, { slot: 1, k: 0.02 }); const l = 1.15 * Math.sin((i + 1.6) / 13.6 * Math.PI) ** 0.7; for (const d of [1, -1]) s.cap(...b, b[0] + 0.45 * l, b[1] - 0.12 * l, b[2] + d * l, 0.065, 0.03, { slot: 0, k: 0.02 }); } return s; };
export const MOTH = { qBody: [body, 100, 40, 1], qWing: [fore(1), 104, 40, 1], qWingL: [fore(-1), 104, 40, 1], qHind: [hind(1), 104, 40, 1], qHindL: [hind(-1), 104, 40, 1], qFeel: [feel, 100, 34, 1] };
