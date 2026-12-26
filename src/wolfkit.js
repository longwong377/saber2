// The wolf that comes with you, bare: skull, mask, jaw, ears, trunk, legs and tail. His hair is hung on this by wolfcoat.js, and what he wears by wolfwear.js.
// Trunk and head face +Z. Legs and tail hang from the origin down -Y and face +Z. Slots: 0 coat, 1 bone, 2 dark, 3 the paler coat underneath. On ears 1 is the inside, on the tongue 3 is the tongue, on the eye 3 is the eye.
import { sculpt, lock, dice, cl } from './bodykit.js';
import { noise3 } from './util.js';
const { sin, cos, abs, max, min, hypot: hyp } = Math, E = 0.004;
// the nearest place on a form, and which way it faces there
export const skin = (B, p) => { let [x, y, z] = p, g = [0, 1, 0]; for (let i = 0; i < 4; i++) { const d = B.eval(x, y, z); g = [B.eval(x + E, y, z) - B.eval(x - E, y, z), B.eval(x, y + E, z) - B.eval(x, y - E, z), B.eval(x, y, z + E) - B.eval(x, y, z - E)]; const l = hyp(...g) || 1; g = g.map(q => q / l); const m = cl(d, -0.06, 0.06); x -= g[0] * m; y -= g[1] * m; z -= g[2] * m; } return [[x, y, z], g]; };
// one lock of fur: it grows out of the form B at p, runs along d for L, and its end stands off it by tip
export const tuft = (s, B, p, d, L, w, h, o = {}) => { const n = o.n_ || 4, l0 = o.l0 ?? -0.006, P = []; let q = p, m = [0, 0, 0], N0; for (let i = 0; i <= n; i++) { const f = i / n, [a, g] = skin(B, q); N0 ||= g; const u = l0 + (o.up ?? 0.008) * sin(f * 3.1416) + (o.tip ?? 0.02) * f * f; m = m.map((v, j) => v + g[j]); P.push([max(o.x0 ?? 0.004, a[0] + g[0] * u), a[1] + g[1] * u - (o.fall || 0) * f * f, a[2] + g[2] * u]); const k = d[0] * g[0] + d[1] * g[1] + d[2] * g[2], t = d.map((v, j) => v - g[j] * k), l = hyp(...t) || 1; q = a.map((v, j) => v + t[j] / l * L / n); } const l = hyp(...m) || 1; return lock(s, P, w, h, { n: m.map(v => v / l), slot: 0, m: 1, g: 0.3, q: 1.2, r0: 0.3, k: 0.006, ...o }); };
// rows of locks round a trunk, laid like slates: z from back to front so each row covers the root of the one before it. row: [z, first angle, last angle, how many, length, width, thickness, more]
export const pelt = (s, B, rows, R, seed, dir) => { const r = dice(seed); for (let [z, a0, a1, n, L, w, h, o = {}] of rows) for (let i = 0; i < n; i++) { const a = a0 + (a1 - a0) * (i + 0.5 + (r() - 0.5) * 0.5) / n, sm = o.rough ? 0 : 1, zz = z + (r() - 0.5) * 0.05, d = dir(a, zz); tuft(s, B, [max(0.012, sin(a) * R), (o.y || 0) + cos(a) * R, zz], [d[0] + (r() - 0.5) * 0.25, d[1] + (r() - 0.5) * 0.25, d[2]], L * (0.8 + r() * 0.45) * (1 + 0.45 * sm), w * (0.8 + r() * 0.4) * (1 + 0.12 * sm), h * (1 - 0.38 * sm), { ...o, tip: (o.tip ?? 0.02) * (1 - 0.45 * sm), up: 0.008 - 0.003 * sm, k: 0.01 + 0.011 * sm, g: 0.3 - 0.06 * sm, slot: o.mix && r() < o.mix ? o.alt ?? 2 : o.slot ?? 0 }); } return s; };
// a muzzle drawn in: everything ahead of z0 is pressed back by f
const press = (s, z0, f) => { const e = s.eval.bind(s), q = s.paint.bind(s), Z = (z) => z > z0 ? z0 + (z - z0) / f : z; s.eval = (x, y, z) => e(x, y, Z(z)); s.paint = (x, y, z, w) => q(x, y, Z(z), w); return s; };
const brush = (f, a, n) => abs(noise3(...a, n)) * f; // the torn edge that colour has where fur carries it
// ---- the plain forms, one for each bone. The body is cut from them and the hair grows out of them (wolfcoat.js), so the two always fit. b: where they are hung
export const FORM = {
  13: () => sculpt().mirror().fn((x, y, z) => { const t = cl(z / 0.42), rx = 0.150 - 0.048 * t, ry = 0.205 - 0.088 * t, cy = -0.025 + 0.03 * t; return (hyp(x / rx, (y - cy) / ry, max(0, -z, z - 0.4) / 0.06) - 1) * rx * 0.85; }, [-0.16, -0.24, -0.07, 0.16, 0.19, 0.47], {}),
  0: () => sculpt().mirror().ball(0, -0.02, -0.03, [0.168, 0.248, 0.37]).ball(0.078, 0.06, 0.05, [0.09, 0.175, 0.16], { k: 0.09 }).ball(0, -0.05, 0.2, [0.128, 0.185, 0.165], { k: 0.09 }).cap(0, 0.165, 0.03, 0, 0.145, -0.3, 0.05, 0.058, { k: 0.08 }),
  12: () => sculpt().mirror().fn((x, y, z) => { const t = cl(z / 0.6 + 0.5), rx = 0.125 + 0.028 * t, top = 0.19, bot = -0.13 - 0.085 * t, cy = (top + bot) / 2, ry = (top - bot) / 2; return (hyp(x / rx, (y - cy) / ry, max(0, abs(z) - 0.24) / 0.08) - 1) * rx * 0.85; }, [-0.17, -0.24, -0.33, 0.17, 0.2, 0.33], {}),
  1: () => sculpt().mirror().ball(0, 0, 0.02, [0.142, 0.195, 0.25]).ball(0.078, 0.02, -0.02, [0.086, 0.155, 0.17], { k: 0.08 }).cap(0, 0.12, 0.1, 0, 0.1, -0.2, 0.07, 0.05, { k: 0.07 }),
  2: () => sculpt().mirror().ball(0, 0.03, -0.012, [0.108, 0.096, 0.126]).ball(0.045, 0.06, 0.07, [0.05, 0.036, 0.062], { k: 0.04 }).ball(0.07, -0.018, 0.045, [0.048, 0.052, 0.075], { k: 0.04 }).cap(0, -0.005, -0.05, 0, -0.02, -0.115, 0.1, 0.09, { k: 0.05 }),
  3: () => sculpt().mirror().cap(0, 0, 0.01, 0, -0.31, -0.005, 0.078, 0.047).ball(0, -0.07, 0.01, [0.07, 0.17, 0.112], { k: 0.05 }).ball(0, -0.31, -0.026, [0.034, 0.042, 0.046], { k: 0.03 }),
  7: () => sculpt().mirror().cap(0, 0, -0.006, 0, -0.2, 0, 0.047, 0.032).cap(0, -0.2, 0, 0, -0.33, 0.004, 0.032, 0.03, { k: 0.02 }).ball(0, -0.31, 0.008, [0.037, 0.034, 0.038], { k: 0.02 }).ball(0, 0.005, -0.034, [0.028, 0.042, 0.036], { k: 0.025 }).ball(0, -0.3, -0.028, [0.016, 0.02, 0.018], { k: 0.012 }),
  5: () => sculpt().mirror().cap(0, 0.02, -0.01, 0, -0.3, 0.012, 0.088, 0.05).ball(0, -0.09, -0.025, [0.076, 0.19, 0.142], { k: 0.05 }).ball(0, -0.27, 0.03, [0.045, 0.05, 0.042], { k: 0.03 }),
  9: () => sculpt().mirror().cap(0, 0, 0, 0, -0.17, -0.012, 0.053, 0.036).cap(0, -0.17, -0.012, 0, -0.33, 0, 0.036, 0.027, { k: 0.02 }).ball(0, -0.075, -0.03, [0.04, 0.1, 0.045], { k: 0.03 }).cap(0, -0.2, -0.03, 0, -0.325, -0.03, 0.011, 0.014, { k: 0.02 }),
  11: () => sculpt().mirror().cap(0, 0.02, 0, 0, -0.32, 0, 0.044, 0.056), 26: () => sculpt().mirror().cap(0, 0, 0, 0, -0.17, 0, 0.06, 0.05).cap(0, -0.17, 0, 0, -0.3, 0, 0.05, 0.02, { k: 0.02 }),
};
// the skull with its muzzle and no mask
export const skull = () => { const s = FORM[2]();
      s.fn((x, y, z) => { const t = cl((z - 0.1) / 0.265), w = 0.066 - 0.031 * t, top = 0.058 - 0.07 * t ** 0.62, bot = -0.088 + 0.026 * t, cy = (top + bot) / 2, h = (top - bot) / 2, X = abs(x) / (w * (1 - 0.28 * cl((y - cy) / h, -0.4, 1))), Y = abs(y - cy) / h, r = (X ** 2.5 + Y ** 2.5) ** (1 / 2.5) - 1; return max(r * min(w, h) * 0.85, abs(z - 0.235) - 0.14); }, [-0.075, -0.095, 0.09, 0.075, 0.066, 0.38], { k: 0.045 });
      s.cap(0.034, -0.05, 0.13, 0.026, -0.05, 0.335, 0.036, 0.021, { k: 0.02 }); s.ball(0.079, 0.036, 0.142, [0.03, 0.026, 0.034], { op: 's', k: 0.024 }).cap(0.03, 0.082, 0.122, 0.1, 0.082, 0.07, 0.016, 0.018, { k: 0.026 }); return s; };
// a torn seam between two colours of coat. d is inside when it is less than nothing
const torn = (d, x, y, z, n) => d + brush(0.05, [z * 9 + y * 4, y * 9, x * 9 + z * 3], n) - 0.012;
// a trunk piece: the form, dark along the spine and pale under the belly
const trunk = (b, spine, low) => FORM[b]().fn((x, y, z) => torn(max(x - spine, 0.03 - y), x, y, z, 3), 0, { op: 'paint', slot: 2 }).fn((x, y, z) => torn(y - low, x, y, z, 5), 0, { op: 'paint', slot: 3 });
// a limb: pale from here down, and pale behind
const limb = (b, y0) => FORM[b]().fn((x, y, z) => torn(y - y0 + 0.3 * z, x, y, z, 7), 0, { op: 'paint', slot: 3 });
// the long pale stroke down a shin
const stroke = (s, y0, y1, w) => s.fn((x, y, z) => { const t = (y - y0) / (y1 - y0); return t < 0 || t > 1 ? 0.02 : max(0.004 - z, x - w * sin(3.1416 * t ** 0.7)); }, 0, { op: 'paint', slot: 1 });
export const WOLFKIT = {
  // ------------ the head. Origin at the middle of the skull
  wolfHead: [() => { const B = skull(), s = skull();
    // under the mask the cheek and the lip are pale
    s.fn((x, y, z) => torn(y + 0.028 - 0.12 * z, x, y, z, 9), 0, { op: 'paint', slot: 3 });
    // the mask is a plate of bone that lies on the fur, with a rim: a brow, the bridge of the nose, and a long cheek that runs back under the eye
    const edge = (x, y, z) => { const up = max(x - 0.086 + max(0, 0.02 - z) * 0.55 + 0.004 * sin(z * 55), -0.07 - 0.03 * cos(x * 44) - z, 0.047 - y - max(0, z - 0.1) * 5, -0.038 - y), mz = max(-0.046 - y - 0.003 * sin(z * 38) + 0.03 * cl((0.17 - z) / 0.08), 0.105 - z, z - 0.343), ch = max(abs(y - 0.008 + (0.1 - z) * 0.2) - 0.02 * cl((z + 0.035) / 0.12) ** 0.7, -0.035 - z, z - 0.17, 0.05 - x); return min(up, mz, ch); };
    s.fn((x, y, z) => max(B.eval(x, y, z) - 0.0085, edge(x, y, z)) * 0.8, [-0.13, -0.08, -0.12, 0.13, 0.15, 0.37], { slot: 1, k: 0.003 });
    s.fn((x, y, z) => max(abs(x + 0.003 * sin(z * 70)) - 0.0014 * cl((0.27 - z) / 0.12), 0.05 - z, z - 0.27, 0.02 - y), [-0.01, 0, 0, 0.01, 0.14, 0.31], { op: 's', slot: 2, k: 0.004 }); // the seam down the middle
    // the socket is dark, the eye itself is wolfIris, and a brow of bone is pulled down over it
    s.ball(0.08, 0.037, 0.139, [0.027, 0.021, 0.03], { op: 's', slot: 2, k: 0.004 }).ball(0.064, 0.034, 0.128, [0.026, 0.025, 0.027], { slot: 2, k: 0.004 });
    s.cap(0.044, 0.053, 0.162, 0.083, 0.071, 0.126, 0.0105, 0.012, { slot: 1, k: 0.008 }).cap(0.083, 0.071, 0.126, 0.103, 0.064, 0.082, 0.012, 0.005, { slot: 1, k: 0.008 });
    // nose, lips, and what is behind them
    s.ball(0, -0.014, 0.362, [0.031, 0.025, 0.028], { slot: 2, k: 0.004 }).cap(0.0135, -0.016, 0.398, 0.029, -0.012, 0.378, 0.0072, 0.0045, { op: 's', slot: 2, k: 0.003 }).cap(0, -0.03, 0.396, 0, -0.058, 0.366, 0.0024, 0.0024, { op: 's', slot: 2, k: 0.004 });
    s.cap(0.017, -0.057, 0.352, 0.033, -0.06, 0.3, 0.0135, 0.0145, { slot: 2, k: 0.006 }).cap(0.033, -0.06, 0.3, 0.05, -0.068, 0.17, 0.0145, 0.0145, { slot: 2, k: 0.006 }).cap(0.05, -0.068, 0.17, 0.071, -0.05, 0.085, 0.0145, 0.008, { slot: 2, k: 0.006 }).ball(0, -0.09, 0.2, [0.024, 0.03, 0.13], { op: 's', slot: 2, k: 0.006 });
    s.cap(0.031, -0.05, 0.33, 0.035, -0.108, 0.336, 0.0108, 0.0016, { slot: 1 }).cap(0.011, -0.058, 0.348, 0.011, -0.078, 0.35, 0.0058, 0.003, { slot: 1 }); for (let i = 0; i < 5; i++) s.cap(0.031 + i * 0.0035, -0.062, 0.295 - i * 0.034, 0.034 + i * 0.0035, -0.082 - (i === 3 ? 0.008 : 0), 0.293 - i * 0.034, 0.0088, 0.0022, { slot: 1 });
    return press(s, 0.13, 0.74); }, 62, 22, -1],
  // one eye for the wolf: a dark lid, a rim of shadow round the iris, a slit, and the light in it. Faces +Z, the corners along X. It is pressed flat to blink. Slots: 1 the light, 2 lid and pupil, 3 iris
  wolfIris: [() => { const lid = (x, y, h, w) => max(abs(y) - h * (1 - (x / w) ** 2), abs(x) - w), R = (x, y) => hyp(x, y * 1.05); return sculpt().fn((x, y, z) => max(hyp(x, y, z + 0.031) - 0.037, lid(x, y, 0.0165, 0.031) * 0.75, -0.006 - z), [-0.032, -0.018, -0.007, 0.032, 0.018, 0.0065], { slot: 2 }).fn((x, y, z) => max(lid(x, y - (y < 0 ? -0.0014 : 0.0008), 0.0125, 0.0262) * 0.75, R(x, y) - 0.0148, -z), 0, { op: 'paint', slot: 3 }).fn((x, y, z) => max(hyp(x / 0.0044, y / 0.0092) - 1, -z) * 0.004, 0, { op: 'paint', slot: 2 }).fn((x, y, z) => max(hyp(x + 0.0052, y - 0.0052) - 0.0026, -z), 0, { op: 'paint', slot: 1 }); }, 44, 12, -1],
  // the same for the beasts, plainer: an almond with a dark lid line and a pupil. Faces +Z, the corners along X. It is pressed flat to blink
  wolfEye: [() => { const lid = (x, y, h, w) => max(abs(y) - h * (1 - (x / w) ** 2) ** 1, abs(x) - w); return sculpt().mirror().fn((x, y, z) => max(hyp(x, y, z + 0.031) - 0.037, lid(x, y, 0.0165, 0.031) * 0.75, -0.006 - z), [-0.032, -0.018, -0.007, 0.032, 0.018, 0.0065], { slot: 2 }).fn((x, y, z) => max(lid(x, y - (y < 0 ? -0.0014 : 0.0008), 0.0125, 0.0262) * 0.75, -z), 0, { op: 'paint', slot: 3 }).fn((x, y, z) => max(hyp(x / 0.0048, (y - 0.0006) / 0.0066) - 1, -z) * 0.005, 0, { op: 'paint', slot: 2 }); }, 34, 10, -1],
  // the jaw hangs from its hinge and points forward. Drawn at the hinge
  wolfJaw: [() => { const s = sculpt().mirror(), r = dice(31); s.cap(0.05, 0.004, -0.01, 0.036, -0.014, 0.12, 0.026, 0.0205).cap(0.036, -0.014, 0.12, 0.017, -0.019, 0.262, 0.0205, 0.0145, { k: 0.015 }).ball(0, -0.022, 0.264, [0.026, 0.0165, 0.022], { k: 0.012 }).ball(0, -0.022, 0.1, [0.042, 0.014, 0.17], { k: 0.012 }).cap(0, -0.02, 0.02, 0, -0.02, -0.07, 0.05, 0.07, { k: 0.04 });
    const B = sculpt().mirror(); B.ops = s.ops.slice(); s.fn((x, y, z) => y + 0.002, 0, { op: 'paint', slot: 3 }).ball(0, 0.012, 0.15, [0.026, 0.02, 0.115], { op: 's', slot: 2, k: 0.006 }).fn((x, y, z) => max(-0.006 - y, 0.03 - z), 0, { op: 'paint', slot: 2 });
    s.cap(0.021, -0.01, 0.268, 0.0265, 0.034, 0.271, 0.009, 0.0016, { slot: 1 }).cap(0.008, -0.01, 0.279, 0.0085, 0.014, 0.281, 0.005, 0.0028, { slot: 1 }); for (let i = 0; i < 5; i++) s.cap(0.027 + i * 0.0038, -0.008, 0.232 - i * 0.034, 0.027 + i * 0.0038, 0.014 + (i === 3 ? 0.006 : 0), 0.23 - i * 0.034, 0.0068, 0.002, { slot: 1 });
    for (let i = 0; i < 6; i++) { const z = 0.19 - (i >> 1) * 0.07; tuft(s, B, [i % 2 ? 0.045 : 0.012, -0.05, z], [0.1, -0.2, -1], 0.12 + r() * 0.04, 0.02, 0.008, { tip: 0.012 + 0.01 * r() + (0.2 - z) * 0.09, slot: 3 }); }
    return press(s, 0.075, 0.74); }, 33, 13, -1],
  wolfTongue: [() => sculpt().mirror().fn((x, y, z) => { const t = cl(z / 0.21), w = 0.026 * (0.72 + 0.5 * sin(t * 2.4)) * (t > 0.86 ? Math.sqrt(max(0, 1 - ((t - 0.86) / 0.15) ** 2)) + 0.05 : 1), yy = 0.012 * sin(t * 3) - 0.03 * t * t * t; return (hyp(x / w, (y - yy + 0.004 * (1 - min(1, x / 0.007))) / 0.0085, max(0, -z, z - 0.212) / 0.01) - 1) * 0.0075; }, [-0.034, -0.045, -0.01, 0.034, 0.026, 0.22], { slot: 3 }), 20, 8, -1],
  // an ear: a leaf rolled into a cup, thick at the root. Stands up +Y, opens to +Z. Three kinds
  wolfEar: [() => ear(0.158, 0.054, 1.9), 25, 12, -1], wolfEarTall: [() => ear(0.215, 0.05, 1.55), 28, 12, -1], wolfEarRound: [() => ear(0.112, 0.056, 4.2), 23, 12, -1],
  wolfEarTorn: [() => ear(0.158, 0.054, 1.9).cap(0.052, 0.118, 0, 0.012, 0.09, 0, 0.012, 0.004, { op: 's', slot: 2, k: 0.004 }).cap(0.06, 0.06, 0, 0.034, 0.052, 0, 0.007, 0.003, { op: 's', slot: 2, k: 0.004 }).fn((x, y, z) => 0.139 - y - 0.25 * x, [-0.06, 0.1, -0.05, 0.06, 0.16, 0.05], { op: 's', slot: 2, k: 0.003 }), 27, 12, -1],
  wolfEarLop: [() => { const s = ear(0.15, 0.056, 2.4), H = 0.092; s.fn((x, y, z) => H - y, [-0.07, H - 0.01, -0.06, 0.07, 0.17, 0.06], { op: 's', slot: 0, k: 0.012 }); s.fn((x, y, z) => { const t = cl((H + 0.008 - y) / 0.082), w = 0.047 * (1 - t ** 2.2) + 0.002, zc = -0.006 + 0.046 * sin(min(1, t * 1.7) * 1.57) + 0.004 * (x / 0.04) ** 2 * -1; return max(abs(x) - w, abs(z - zc) - 0.008, y - H - 0.008, H - 0.074 - y) * 0.8; }, [-0.055, 0.012, -0.018, 0.055, H + 0.012, 0.06], { slot: 2, k: 0.012 }); return s; }, 25, 12, -1],
  // the neck, from the shoulders (0) forward to the skull (0.42)
  wolfNeck: [() => trunk(13, 0.06, -0.07), 26, 11, -1],
  // the shoulders: a deep narrow barrel and a proud breast
  wolfChest: [() => trunk(0, 0.06, -0.1), 30, 12, -1],
  // the waist, tucked up. Laid between the shoulders and the hips so the back can bend over it
  wolfLoin: [() => trunk(12, 0.055, -0.07), 25, 10, -1],
  // the hips: a croup that slopes to the tail
  wolfHip: [() => trunk(1, 0.055, -0.08), 25, 11, -1],
  // the front leg: a shoulder, an elbow that points back, a straight shin
  wolfLegA: [() => limb(3, -0.34), 22, 9, -1], wolfLegB: [() => stroke(limb(7, -0.09), -0.05, -0.29, 0.017), 30, 10, -1],
  // the back leg: a heavy thigh, a lean shank, a hock that stands off the ground
  wolfLegC: [() => limb(5, -0.32), 23, 10, -1], wolfLegD: [() => limb(9, -0.12), 27, 10, -1],
  wolfHock: [() => stroke(sculpt().mirror().ball(0, 0.004, -0.018, [0.026, 0.034, 0.036]).cap(0, 0, -0.004, 0, -0.17, 0, 0.0285, 0.028, { k: 0.02 }).ball(0, -0.17, 0.004, [0.032, 0.03, 0.034], { k: 0.02 }).fn((x, y, z) => y - 0.5, 0, { op: 'paint', slot: 3 }), -0.02, -0.16, 0.013), 20, 8, -1],
  // a paw: four toes with a cleft between each, a pad under every one, and claws. Origin at the wrist, the ground 0.075 below
  wolfPaw: [() => { const s = sculpt().mirror(); s.cap(0, 0.006, -0.002, 0, -0.03, 0.026, 0.033, 0.036).ball(0, -0.04, 0.04, [0.055, 0.032, 0.054], { k: 0.022 }).ball(0.021, -0.043, 0.104, [0.0225, 0.029, 0.037], { k: 0.007 }).ball(0.057, -0.046, 0.073, [0.02, 0.026, 0.036], { k: 0.007 }).cap(0.021, -0.028, 0.06, 0.0215, -0.03, 0.1, 0.016, 0.017, { k: 0.012 }).cap(0.045, -0.034, 0.04, 0.056, -0.034, 0.07, 0.015, 0.015, { k: 0.012 });
    s.fn((x, y, z) => y - 0.5, 0, { op: 'paint', slot: 3 }); s.ball(0, -0.066, 0.036, [0.034, 0.011, 0.029], { slot: 2, k: 0.003 }).ball(0.021, -0.068, 0.106, [0.015, 0.009, 0.02], { slot: 2, k: 0.003 }).ball(0.056, -0.068, 0.076, [0.0135, 0.009, 0.02], { slot: 2, k: 0.003 }).cap(0.022, -0.046, 0.134, 0.024, -0.065, 0.162, 0.0085, 0.0018, { slot: 2, k: 0.003 }).cap(0.062, -0.05, 0.102, 0.069, -0.067, 0.128, 0.0075, 0.0018, { slot: 2, k: 0.003 }); return s; }, 27, 10, -1],
  // the tail in two lengths. What you see of it is hair
  wolfTail: [() => FORM[11]().fn((x, y, z) => torn(max(0.012 - z, x - 0.03), x, y, z, 3), 0, { op: 'paint', slot: 2 }).fn((x, y, z) => torn(z + 0.02, x, y, z, 5), 0, { op: 'paint', slot: 3 }), 18, 8, -1], wolfTailB: [() => FORM[26]().fn((x, y, z) => torn(y + 0.08, x, y, z, 3), 0, { op: 'paint', slot: 2 }), 17, 8, -1],
};
// H: how tall, W0: how wide, e: how blunt
function ear(H, W0, e) { const s = sculpt().mirror(), W = (y) => { const t = cl((y + 0.01) / H); return W0 * (1 - t ** e) * (0.88 + 0.32 * sin(t * 2.6)) + 0.002; }, cup = (x, y, z, w, d, zc) => (hyp(x / w, (z - zc) / d) - 1) * d * 0.8; s.fn((x, y, z) => { const w = W(y); return max(cup(x, y, z, w, 0.62 * w + 0.004, -0.012 * (y / H) ** 2), y - H, -0.03 - y); }, [-0.06, -0.03, -0.045, 0.06, H + 0.003, 0.045], { slot: 0 }).ball(0, -0.012, -0.004, [0.054, 0.034, 0.042], { k: 0.02 });
  s.fn((x, y, z) => { const w = W(y) * 0.76, zc = 0.03 - 0.012 * (y / H) ** 2; return max((hyp(x / max(w, 0.003), (z - zc) / (0.036 * w / 0.04 + 0.002)) - 1) * w * 0.7, 0.012 - y, y - H * 0.9); }, 0, { op: 's', slot: 1, k: 0.004 });
  s.fn((x, y, z) => torn(H * 0.72 - y + x * 0.4, x, y, z, 3) , 0, { op: 'paint', slot: 2 });
  return s; }
