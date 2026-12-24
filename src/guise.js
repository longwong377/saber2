// What the Mute wear. You should know which one it is from across the field, by its outline and its one colour.
import { sculpt } from './sdf.js';
import { noise3 } from './util.js';
const TAU = Math.PI * 2, sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;
const G = [50, 18, 1], T = [40, 15, 1];
// feathers or leaves, down the back
const pelt = (len, seed) => { const f = (x, y, z) => { const t = Math.min(1, Math.max(0, (0.34 - y) / len)), a = Math.atan2(x, -z), r = Math.hypot(x, z), rows = t * 9, i = Math.floor(rows), fr = rows - i, sc = Math.abs((((a * (6 + i * 0.5) + (i & 1) * 0.5) % 1) + 1) % 1 - 0.5) * 2, R = mix(0.12, 0.31, t ** 0.7) + 0.035 * fr - 0.02 * sc, hem = 0.34 - len + 0.09 * sc; return Math.max(Math.abs(r - R) - 0.026, Math.abs(a) - mix(1.9, 1.35, t), y - 0.35, hem - y) * 0.55; }; return sculpt().fn(f, [-0.42, 0.24 - len, -0.42, 0.42, 0.38, 0.22], { slot: 0 }).fn((x, y, z) => { const t = (0.34 - y) / len * 9; return (t - Math.floor(t)) - 0.24; }, 0, { op: 'paint', slot: 1 }).ring(0, 0.32, 0, 0.11, 0.05, { slot: 3 }); };
const flag = (h, w, l) => sculpt().cap(0, -0.02, -0.15, 0, h, -0.2, 0.014, 0.01, { slot: 2 }).cap(0, h - 0.02, -0.2, w + 0.02, h - 0.02, -0.2, 0.01, 0.008, { slot: 2 }).fn((x, y, z) => { const u = x / w, v = (h - y) / l; return Math.max(Math.abs(z + 0.2 - 0.022 * Math.sin(v * 9 + u * 2)) - 0.022, -x + 0.012, x - w + 0.05 * Math.max(0, v - 0.75) * 4 * Math.abs(Math.sin(u * 9)), y - h + 0.03, h - l + 0.07 * Math.abs(Math.sin(x * 26)) - y) * 0.8; }, [0, h - l - 0.05, -0.26, w + 0.02, h, -0.14], { slot: 0 }).fn((x, y) => Math.abs(Math.hypot(x - w / 2, y - h + l * 0.36) - w * 0.27) - 0.017, 0, { op: 'paint', slot: 1 }).box(0, 0.12, -0.13, 0.1, 0.05, 0.03, 0.01, { slot: 2 }).ball(0, h + 0.02, -0.2, 0.03, { slot: 1 });
export const GUISE = {
  gFeather: [() => pelt(0.86, 1), 50, 18, 1], gRuff: [() => { const s = sculpt(); for (let i = 0; i < 17; i++) { const a = i / 17 * TAU, r = 0.13 + 0.03 * Math.sin(i * 5.1); s.cap(Math.cos(a) * 0.09, 0.3, Math.sin(a) * 0.08, Math.cos(a) * (r + 0.13), 0.22 + 0.05 * Math.sin(i * 3.3), Math.sin(a) * (r + 0.07), 0.05, 0.008, { slot: i % 3 ? 0 : 1, k: 0.015 }); } return s; }, ...T],
  gPennant: [() => flag(1.42, 0.2, 0.86), 84, 32, 1], gBanner: [() => flag(1.12, 0.36, 0.5), 70, 28, 1],
  // a drum of needles and the belt that feeds from it
  gDrum: [() => { const s = sculpt().cyl(0, 0.16, -0.2, 0.001, 0.001); s.fn((x, y, z) => { const r = Math.hypot(y - 0.15, z + 0.21); return Math.max(r - 0.125, Math.abs(x) - 0.13) - 0.008; }, [-0.16, 0, -0.36, 0.16, 0.3, -0.06], { slot: 0 }).fn((x, y, z) => Math.abs(Math.abs(x) - 0.08) - 0.016, 0, { op: 'paint', slot: 1 }); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; for (const d of [1, -1]) s.cap(d * 0.13, 0.15 + Math.sin(a) * 0.08, -0.21 + Math.cos(a) * 0.08, d * 0.165, 0.15 + Math.sin(a) * 0.08, -0.21 + Math.cos(a) * 0.08, 0.016, 0.006, { slot: 3 }); } for (let i = 0; i < 9; i++) { const t = i / 8; s.box(mix(0.16, -0.12, t), mix(0.3, 0.02, t), 0.125 + 0.025 * Math.sin(t * Math.PI), 0.02, 0.028, 0.014, 0.006, { slot: i & 1 ? 1 : 2, rot: [0, 0, -0.75] }); } return s; }, ...G],
  // what the potter carries home
  gPots: [() => { const s = sculpt().ball(0, 0.16, -0.16, [0.17, 0.2, 0.13], { slot: 2 }); for (const [x, y, z, r, c] of [[0, 0.34, -0.25, 0.13, 0], [0.13, 0.13, -0.27, 0.105, 1], [-0.13, 0.12, -0.28, 0.115, 0], [0.02, 0.56, -0.22, 0.09, 1], [-0.12, 0.44, -0.18, 0.07, 3]]) s.ball(x, y, z, [r, r * 1.05, r], { slot: c }).cyl(x, y + r * 0.95, z, r * 0.5, r * 0.42, r * 0.5, { slot: c, k: 0.01 }).ring(x, y + r * 1.25, z, r * 0.5, 0.014, { slot: 2 }); return s.ring(0, 0.2, -0.05, 0.19, 0.016, { slot: 2 }); }, ...G],
  gPlume: [() => { const s = sculpt(); for (let i = 0; i < 9; i++) { const t = i / 8, a = mix(0.95, -1.15, t), L = 0.17 + 0.09 * Math.sin(t * 3.14); s.cap(0, 0.17 + Math.cos(a) * 0.1, Math.sin(a) * 0.11, 0, 0.17 + Math.cos(a) * (0.1 + L), Math.sin(a) * (0.11 + L) - 0.03, 0.03, 0.014, { slot: i & 1 ? 0 : 3, k: 0.008 }); } return s; }, ...T],
  gHorns: [() => { const s = sculpt(); for (const d of [1, -1]) s.cap(d * 0.08, 0.2, 0, d * 0.24, 0.27, 0.02, 0.042, 0.03, { slot: 1, k: 0.02 }).cap(d * 0.24, 0.27, 0.02, d * 0.31, 0.45, 0.07, 0.03, 0.007, { slot: 1, k: 0.02 }); return s; }, ...T],
  // bound shins and forearms, a rag at the neck with a loose end, one hard shoulder, and a painted mark with a gold crack
};
void noise3;
// one of each: [what they wear: [sculpt, body part]], cloth, and how they are built
export const WEAR = {
  pike: [[['gTabard', 0], ['gPlume', 2]], 'mute'],
  gunner: [[['gDrum', 1], ['gKilt', 0]], 'teal', { arm: 1.05 }],
  lancer: [[['gPennant', 1], ['gTabard', 0]], 'ice', { leg: 1.12, arm: 1.08 }],
  reed: [[['gRuff', 1], ['gTabard', 0]], 'reed', { arm: 1.2, leg: 1.1, hunch: 0.38 }],
  cens: [[['gRobe', 0], ['gCape', 1]], 'ash'],
  prec: [[['gRobe', 0], ['gCape', 1], ['gSleeve', 5], ['gSleeve', 6]], 'white'],
  potter: [[['gPots', 1], ['gApron', 0]], 'clay', { leg: 0.86, hunch: 0.55 }],
  fisher: [[['gKasa', 2], ['gPoncho', 1], ['gTabard', 0]], 'straw', { arm: 1.12 }],
  drummer: [[['gTier', 0], ['gPads', 1]], 'orange', { leg: 0.88, wide: 1.28 }],
  delver: [[['gRuff', 1], ['gRags', 0]], 'soot', { arm: 1.42, leg: 0.82, hunch: 0.62, wide: 1.12 }],
  hush: [[['gFeather', 1]], 'leaf', { leg: 1.1, hunch: 0.2 }],
  magpie: [[['gFeather', 1]], 'crow', { leg: 1.16, arm: 0.95 }],
  choir: [[['gRobe', 0], ['gSleeve', 5], ['gSleeve', 6]], 'wine'],
  pavise: [[['gBanner', 1], ['gCoat', 0]], 'blue', { wide: 1.12 }],
  piper: [[['gPoncho', 1], ['gTier', 0], ['gSleeve', 5], ['gSleeve', 6]], 'patch', { leg: 1.05 }],
  heads: [[['gHood', 2], ['gTabard', 0], ['gPads', 1]], 'black', { arm: 1.16, wide: 1.3 }],
  weaver: [[['gRobe', 0], ['gSleeve', 5], ['gSleeve', 6]], 'violet'],
  courser: [[['gBanner', 1], ['gPlume', 2]], 'mute'],
  bul: [[['gLames', 0], ['gHorns', 2]], 'red'], kiln: [[['gLames', 0]], 'orange'], organ: [[['gLames', 0]], 'violet'], toll: [[['gLames', 0]], 'black'],
};
// the second layer: nobody goes out in bare porcelain
{ const add = (ks, ...q) => { for (const k of ks.split(' ')) WEAR[k][0].push(...q); }, S2 = [['gWrapS', 11], ['gWrapS', 12]], A2 = [['gWrapA', 5], ['gWrapA', 6]];
  add('pike gunner drummer magpie delver', ...S2, ...A2); add('lancer reed hush fisher pavise heads potter piper', ...S2); add('fisher potter pavise lancer', ...A2);
  add('pike lancer drummer gunner potter hush', ['gRag', 1]); add('pike gunner lancer heads', ['gSpaul', 1]); }
// red is yours. The plain ones wear soot with a bone edge, and a bone plume you can find against any ground
export const CLOTH = { mutep: [0xece2c8, 0x2b2832, 0x3a2a30, 0xf4ead0], mute: [0x2b2832, 0xe8dcc0, 0x15131b, 0xefe4c8], red: [0xb3342c, [0xe0a848, 0.5], 0x3a1f24, 0xe06a3a], teal: [0x2f7f84, [0xe0a848, 0.5], 0x22303a, [0xff7a48, 0.85]], ice: [0x3f7fc0, 0xf2f4f2, 0x26304a, 0x9fdcff], reed: [0x7f9a3c, 0xd8c878, 0x33401f, 0xb8d060], ash: [0x6d6078, 0xc9b8c8, 0x2c2534, 0xa890b0], white: [0xe9e2d2, [0xd9a441, 0.5], 0x7a2f3a, 0xffffff], clay: [0xb8623a, 0xe0b878, 0x4a2e22, 0x5a8a84], straw: [0xd8b25a, 0x8a5a2a, 0x5a3c20, 0xf0d890], orange: [0xd9722a, 0xf2d8a0, 0x4a2a1c, 0xffb050], soot: [0x4d4540, 0x8a7a68, 0x221e1e, 0x9a5a38], leaf: [0x3c6a44, 0x7f9a4c, 0x1f3428, 0x8a5a34], crow: [0x23242e, 0xeef0f4, 0x14151c, 0x4a6a8a], wine: [0x7f2440, 0xf0d8c0, 0x32121e, 0xc04a6a], blue: [0x34508a, 0xf0e2c0, 0x1c2440, 0x7fa0d8], patch: [0xd8a030, 0xb8443a, 0x3a5a6a, 0x5a9a7a], black: [0x26222a, 0xb3342c, 0x121016, 0x5a4a50], violet: [0x6a4a9a, 0xd8c0f0, 0x2a1c40, 0xb080ff] };
