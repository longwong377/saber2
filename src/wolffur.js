// The wolf's long fur: some hundred and sixty tufts of seven locks each, that lie over one another like slates on its neck, breast, cheeks, flanks, haunches and tail.
// They are pieces of their own, so each has its own ink edge, and they lift, stream and shiver with how it moves. One shape (furTuft, campcloth.js), drawn many times.
import { M4, Q4, v3, clamp, lerp } from './util.js';
import { M } from './models.js';
import { sculpt } from './sdf.js';
import { palette, palTex } from './gfx.js';
import { skin } from './wolfkit.js';
import { hide, SPINE } from './hushkit.js';
const { sin, cos, min, max, hypot, PI } = Math;
// the forms the fur grows from, as plain as can be, in each bone's own place
const FORM = {
  13: () => sculpt().fn((x, y, z) => { const t = clamp(z / 0.42), rx = 0.178 - 0.055 * t, ry = 0.225 - 0.09 * t, cy = -0.03 + 0.03 * t; return (hypot(x / rx, (y - cy) / ry, max(0, -z, z - 0.4) / 0.06) - 1) * rx * 0.85; }, [-0.2, -0.27, -0.08, 0.2, 0.22, 0.48], {}),
  0: () => sculpt().ball(0, -0.025, -0.03, [0.188, 0.268, 0.375]).ball(0.075, 0.09, 0.03, [0.1, 0.155, 0.175], { k: 0.09 }).ball(-0.075, 0.09, 0.03, [0.1, 0.155, 0.175], { k: 0.09 }).ball(0, -0.05, 0.2, [0.15, 0.21, 0.18], { k: 0.09 }),
  12: () => sculpt().ball(0, 0.0, 0, [0.155, 0.195, 0.42]),
  1: () => sculpt().ball(0, 0, 0.02, [0.152, 0.204, 0.255]).ball(0.075, 0.03, -0.02, [0.093, 0.153, 0.173], { k: 0.08 }).ball(-0.075, 0.03, -0.02, [0.093, 0.153, 0.173], { k: 0.08 }),
  2: () => sculpt().ball(0, 0.02, -0.02, [0.12, 0.105, 0.13]),
  11: () => sculpt().cap(0, 0.02, 0, 0, -0.32, 0, 0.05, 0.062), 26: () => sculpt().cap(0, 0, 0, 0, -0.17, 0, 0.066, 0.055).cap(0, -0.17, 0, 0, -0.3, 0, 0.055, 0.02, { k: 0.02 }),
  5: () => sculpt().cap(0, 0.02, -0.01, 0, -0.3, 0.012, 0.094, 0.055).ball(0, -0.09, -0.02, [0.082, 0.194, 0.147], { k: 0.05 }), 3: () => sculpt().cap(0, 0, 0.01, 0, -0.31, -0.005, 0.085, 0.052).ball(0, -0.06, 0.005, [0.077, 0.173, 0.12], { k: 0.05 }),
};
// rows: bone, how far along, first angle (0 on top, 3.1 below), last, how many, long, wide, how far it stands off, colour 0..2, the way it runs [out, down, along]. Both sides at once
const ROWS = [
  [13, 0.06, 0.45, 2.95, 5, 0.27, 0.105, 0.34, 0, (a) => [0.1, -0.25 - 0.55 * sin(a), -1]], [13, 0.17, 0.2, 3.1, 5, 0.27, 0.1, 0.42, 1, (a) => [0.1, -0.3 - 0.55 * sin(a), -1]], [13, 0.28, 0.45, 2.95, 5, 0.25, 0.092, 0.44, 0, (a) => [0.15, -0.3 - 0.6 * sin(a), -1]], [13, 0.38, 0.3, 3.0, 4, 0.23, 0.085, 0.4, 2, (a) => [0.15, -0.3 - 0.5 * sin(a), -1]],
  [0, 0.3, 1.7, 3.05, 3, 0.28, 0.1, 0.36, 1, () => [0.12, -1, -0.5]], [0, 0.2, 2.0, 3.0, 2, 0.26, 0.1, 0.3, 0, () => [0.08, -1, -0.6]], [0, 0.13, 0.08, 0.5, 2, 0.24, 0.1, 0.2, 1, (a) => [0.1, -0.3 * a, -1]], [0, 0.0, 0.0, 0.78, 3, 0.24, 0.1, 0.18, 2, (a) => [0.1 + a * 0.2, -0.3 * a, -1]], [0, -0.13, 0.12, 1.0, 3, 0.22, 0.095, 0.16, 0, (a) => [0.08, -0.25 * a, -1]], [0, -0.26, 0.0, 0.9, 3, 0.21, 0.09, 0.16, 1, (a) => [0.06, -0.25 * a, -1]],
  // behind the mark on the shoulder: over the ribs, the flank and down to the belly, each row over the root of the one behind it
  [0, -0.2, 1.35, 2.7, 3, 0.2, 0.082, 0.2, 1, (a) => [0.05, -0.35 - 0.4 * sin(a), -1]],
  [12, 0.12, 0.3, 2.5, 5, 0.21, 0.084, 0.17, 0, (a) => [0.05, -0.15 - 0.45 * sin(a), -1]], [12, 0.0, 0.1, 2.7, 5, 0.21, 0.084, 0.19, 2, (a) => [0.05, -0.15 - 0.45 * sin(a), -1]], [12, -0.13, 0.3, 2.5, 4, 0.21, 0.084, 0.2, 1, (a) => [0.05, -0.15 - 0.5 * sin(a), -1]],
  [1, 0.06, 0.15, 1.1, 2, 0.25, 0.095, 0.2, 2, (a) => [0.05, -0.2 - 0.4 * a, -1]], [1, 0.16, 0.3, 1.7, 3, 0.22, 0.086, 0.18, 1, (a) => [0.05, -0.2 - 0.5 * sin(a), -1]], [1, -0.08, 0.35, 2.2, 4, 0.25, 0.095, 0.3, 0, (a) => [0.05, -0.4 - 0.6 * sin(a), -1]],
];
const TUFTS = []; const _p = v3(), _x = v3(), _y = v3(), _z = v3(), _m = new M4(), _n = new M4(), _q = new Q4();
let sd = 41; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
// one tuft on form B at p, running along d
const put = (B, bone, p, d, L, W, tip, col, f, to = TUFTS) => { const [a, g] = skin(B, p); _y.fromArray(g); _z.fromArray(d).addScaledVector(_y, -_z.dot(_y)).normalize(); _x.crossVectors(_y, _z); const m = new M4().makeBasis(_x, _y, _z).setPosition(a[0] - g[0] * 0.012, a[1] - g[1] * 0.012, a[2] - g[2] * 0.012); to.push({ b: bone, m, L: L * (0.86 + 0.34 * r()), W: W * (0.88 + 0.28 * r()), tip: tip * (0.75 + 0.5 * r()), yaw: (r() - 0.5) * 0.34, col, ph: r() * 6.28, f }); };
const grow = () => { const F = {}; const B = (b) => F[b] ||= FORM[b]();
  for (const [b, z, a0, a1, n, L, W, tip, col, dir] of ROWS) for (let i = 0; i < n; i++) for (const s of [1, -1]) { const a = a0 + (a1 - a0) * (n > 1 ? i / (n - 1) : 0.5) + (r() - 0.5) * 0.16, d = dir(a); put(B(b), b, [s * sin(a) * 0.22, cos(a) * 0.22, z + (r() - 0.5) * 0.04], [s * d[0], d[1], d[2]], L, W, tip, r() < 0.22 ? (col + 1) % 3 : col, z); }
  for (const s of [1, -1]) { for (const [y, z, L, w, dy, c] of [[-0.02, 0.035, 0.2, 0.078, -0.5, 2], [-0.065, 0.0, 0.21, 0.08, -0.85, 1], [0.03, -0.02, 0.2, 0.078, -0.25, 0]]) put(B(2), 2, [s * 0.13, y, z], [s * 0.35, dy, -1], L, w, 0.5, c, 0); // cheeks
    for (const [x, y, z, L, c] of [[0.08, 0.03, 0.1, 0.2, 0], [0.08, -0.07, 0.1, 0.18, 1], [0.1, 0.0, 0.04, 0.2, 2], [0.1, -0.05, -0.05, 0.2, 1], [0.1, -0.11, 0.03, 0.18, 0], [0.09, -0.17, -0.05, 0.16, 2]]) put(B(5), s > 0 ? 5 : 6, [s * x, y, z], [s * 0.02, -1, -0.45], L, 0.076, 0.15, c, 0); /* the thigh */ for (const [x, y, z, c] of [[0.09, 0.0, 0.03, 0], [0.09, -0.08, -0.03, 1]]) put(B(3), s > 0 ? 3 : 4, [s * x, y, z], [s * 0.02, -1, -0.35], 0.18, 0.072, 0.16, c, 0); /* the shoulder */
    for (const [y, z, c] of [[-0.04, -0.15, 0], [-0.13, -0.13, 2]]) put(B(5), s > 0 ? 5 : 6, [s * 0.03, y, z], [s * 0.05, -1, -0.45], 0.23, 0.088, 0.34, c, 0); // breeches
    put(B(3), s > 0 ? 3 : 4, [s * 0.02, -0.16, -0.12], [0, -1, -0.5], 0.17, 0.066, 0.36, 0, 0); }
  for (const [b, y, L, w, tip, n, o] of [[11, -0.02, 0.23, 0.086, 0.26, 3, 0], [11, -0.13, 0.25, 0.09, 0.34, 3, 1], [11, -0.24, 0.26, 0.094, 0.36, 4, 0], [26, -0.03, 0.25, 0.09, 0.34, 4, 1], [26, -0.14, 0.23, 0.08, 0.26, 3, 0]]) for (let i = 0; i < n; i++) { const a = (i + o * 0.5) / n * 6.283; put(B(b), b, [sin(a) * 0.08, y, cos(a) * 0.08], [0, -1, 0], L, w, tip, b === 26 && y < -0.1 ? 1 : (i + o) % 3, 1); } };
// three rows of colour out of one coat: as it is, darker, lighter. Slots: 0 the lock, 1 its lit end, 2 its root
const SHADES = new Map(); export const shades = (row, fresh) => { let q = SHADES.get(row); if (q && !fresh) return q; const d = palTex.image.data, c = (i) => [0, 1, 2].map(j => d[(row * 8 + i) * 4 + j]), A = c(0), P = c(1), D = c(2), w = (a, b, t) => a.map((v, j) => lerp(v, b[j], t)); q = [[A, w(A, P, 0.16), w(A, D, 0.7)], [w(A, D, 0.4), w(A, P, 0.05), D.map(v => v * 0.6)], [w(A, P, 0.1), w(A, P, 0.32), w(A, D, 0.55)]].map((C, n) => { const e = palette('wolfT' + row + '_' + n, [0, 0, 0, 0], 'lock lock lock lock'); C.push(A); C.forEach((v, i) => v.forEach((x, j) => { d[(e * 8 + i) * 4 + j] = x; })); return e; }); palTex.needsUpdate = true; SHADES.set(row, q); return q; };
// mt: the bones. S: how it feels, all 0 to 1: run, push (into the wind), up (hackles), sh (a shake), t: its clock, ph: its stride
export function fur(mt, row, S, fl, dz) { if (!TUFTS.length) grow(); const q = shades(row), D = M.wolfTuft; for (let A_ = TUFTS, I_ = 0; I_ < A_.length; I_++) { const T = A_[I_]; const w = sin(S.t * 1.9 + T.ph + T.f * 5) * 0.045 + sin(S.t * 3.7 + T.ph * 2) * 0.02, beat = sin(S.ph * 2 - T.f * 6 + T.ph * 0.35), lift = T.tip * (1 - 0.45 * S.run) + w + S.up * 0.34 + S.run * (0.13 * beat + 0.05 * sin(S.t * 23 + T.ph)) + S.pace * 0.07 * beat + S.sh * 0.5 * sin(S.t * 38 + T.ph), side = T.yaw + w * 1.4 + S.lean * 0.7 + S.run * 0.12 * sin(S.t * 17 + T.ph) + S.sh * 0.5 * sin(S.t * 38 + T.ph * 0.4);
    const cl = cos(lift), sl = sin(lift), cy = cos(side), sy = sin(side), e = _n.elements, W = T.W / 0.1, H = Math.abs(W), L = T.L / 0.25 * (1 + 0.06 * S.run); /* turned aside, then lifted off the skin */ e[0] = cy * W; e[1] = 0; e[2] = -sy * W; e[4] = -sy * sl * H; e[5] = cl * H; e[6] = -cy * sl * H; e[8] = sy * cl * L; e[9] = sl * L; e[10] = cy * cl * L; e[3] = e[7] = e[11] = e[12] = e[13] = e[14] = 0; e[15] = 1;
    _m.multiplyMatrices(mt[T.b], T.m).multiply(_n); D.draw(_m.elements, 0, q[T.col], 0, fl, dz); } }
export const count = () => { if (!TUFTS.length) grow(); return TUFTS.length; };
// ---------------- and the great one, whose locks are as long as a cart. Everything is thought out at a fortieth of its size, so the same hands can do it
const G = 40, BIG = [], big = (f) => ({ eval: (x, y, z) => f(x * G, y * G, z * G) / G });
const sowBig = () => { const nk = big((x, y, z) => { const t = clamp(y / 19), r_ = 15 - 3.7 * t, cz = -0.6 - 1.6 * sin(t * PI), Y = clamp(y, -1, 19); return hypot(x * 0.96, z - cz, y - Y) - r_; }), hd = big((x, y, z) => (hypot(x / 10.6, (y - 3) / 8.7, (z - 1.6) / 10) - 1) * 8.7), bd = big((x, y, z) => hide(x, y, z) - 0.9);
  const at = (B, bone, p, d, L, W, tip, col, f) => { put(B, bone, p.map(v => v / G), d, L, W, tip, col, f, BIG); };
  // the ruff: five rings, each over the one behind it, longest at the throat
  for (const [y, a0, a1, n, L, W, tip, c] of [[1, 0.7, 3.1, 5, 0.27, 0.13, 0.5, 0], [6, 0.35, 2.9, 6, 0.27, 0.125, 0.55, 1], [10.5, 0.55, 3.1, 6, 0.25, 0.118, 0.58, 0], [14.5, 0.35, 2.95, 5, 0.23, 0.11, 0.56, 2], [18, 0.6, 3.05, 5, 0.2, 0.1, 0.4, 0]]) for (let i = 0; i < n; i++) for (const s of [1, -1]) { const a = a0 + (a1 - a0) * i / (n - 1) + (r() - 0.5) * 0.12; at(nk, 'gwNeck', [s * sin(a) * 12, y + (r() - 0.5) * 1.6, -cos(a) * 12], [s * 0.22 * sin(a), -1, -0.22], L * (a > 2.2 ? 1.12 : 1), W, tip, r() < 0.2 ? (c + 1) % 3 : c, y / 20); }
  for (const s of [1, -1]) { for (const [y, z, dy, L, c] of [[1.5, 4, -0.55, 0.2, 2], [-2, 2, -0.9, 0.2, 1], [4.5, 0, -0.3, 0.2, 0], [1, -2, -0.6, 0.22, 1], [6.5, -3.5, -0.05, 0.18, 2]]) at(hd, 'gwHead', [s * 9, y, z], [s * 0.4, dy, -1], L, 0.092, 0.5, c, 0); // cheeks
    for (const [x, z, c] of [[1.6, 0.5, 0], [1.4, -3, 1]]) at(hd, 'gwHead', [s * x, 10, z], [s * 0.18, 0.1, -1], 0.17, 0.08, 0.22, c, 0); /* between the ears */ }
  // the flank you see from the fire, and the haunch: tufts that run toward the tail and down
  for (let i = 1; i < 8; i++) { const a = SPINE[i], b = SPINE[i + 1], l = hypot(b[0] - a[0], b[2] - a[2]), dx = (b[0] - a[0]) / l, dz = (b[2] - a[2]) / l; for (let j = 0; j < 3; j++) for (const [h, c] of [[0.62, 2], [1.02, 0], [1.42, 1]]) { const t = (j + (h > 1 ? 0.5 : 0)) / 3, R = a[3] + (b[3] - a[3]) * t, an = h + (r() - 0.5) * 0.16, X = -sin(an) * R; if (R < 7) continue; at(bd, 'gwBody', [a[0] + (b[0] - a[0]) * t + dz * X, a[1] + (b[1] - a[1]) * t + cos(an) * R, a[2] + (b[2] - a[2]) * t - dx * X], [dx, -0.5 - 0.4 * sin(an), dz], 0.25, 0.12, 0.2 + 0.1 * (i > 4), r() < 0.25 ? 0 : c, i); } }
};
// parts: what hushpose.js hands out. up: from its own ground to the Camp's
export function furBig(parts, up, rows, t, wake) { if (!BIG.length) sowBig(); const D = M.gwTuft, B = {}; for (const [n, m] of parts) B[n] ||= m; for (const T of BIG) { const p = B[T.b]; if (!p) continue; const w = sin(t * 0.9 + T.ph + T.f * 4) * 0.05 + sin(t * 1.7 + T.ph * 2) * 0.025, lift = T.tip * lerp(0.6, 1, wake) + w, side = T.yaw + w * 1.2, cl = cos(lift), sl = sin(lift), cy = cos(side), sy = sin(side), e = _n.elements, W = T.W / 0.1 * G, H = Math.abs(W), L = T.L / 0.25 * G; e[0] = cy * W; e[1] = 0; e[2] = -sy * W; e[4] = -sy * sl * H; e[5] = cl * H; e[6] = -cy * sl * H; e[8] = sy * cl * L; e[9] = sl * L; e[10] = cy * cl * L; e[3] = e[7] = e[11] = e[12] = e[13] = e[14] = 0; e[15] = 1; _m.multiplyMatrices(up, p).multiply(T.g ||= new M4().copy(T.m).setPosition(_p.setFromMatrixPosition(T.m).multiplyScalar(G))).multiply(_n); D.draw(_m.elements, 0, rows[T.col], 0, 0, 0); } }
export const bigCount = () => { if (!BIG.length) sowBig(); return BIG.length; };
void min; void _q;
