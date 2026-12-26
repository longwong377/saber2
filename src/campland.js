// The Camp: a green shelf under the hills, with the whole world laid out below it. Its light, its ground and where things stand.
import { clamp, lerp, smooth, noise2, fbm2 } from './util.js';
import { THEATRES } from './theatres.js';
import { farH } from './farshape.js';

// kept out of T_KEYS: nobody is ever sent here to fight
export const CAMP_T = { name: 'The Camp', line: 'Home', camp: true, sun: [0.62, 0.36, 0.7], sunC: 0xffd49a, sunP: 2.75, skyC: 0x93b6dc, gndC: 0x86905a, ambP: 0.66, fogC: 0xd8cfc0, fogS: 0xffb868, fogSP: 0.55, fog: [0.0009, 0.0115, -66, 0.3], zen: 0x3f86b4, hor: 0xffe0ae, cA: 0xfff4e0, cB: 0xe3b79a, moon: 0xf6e6d4, moonD: [-0.55, 0.42, 0.8], moonS: 0.2, cover: 0.5, stars: 0, haze: 0.62, ink: 0x2c1c1c, wind: [0.9, 0.35, 0.8, 0], rays: 0.42, sat: 1.06,
  ground: [0x64804a, 0x7c6a74, 0x7d9a4e, 0x54693a], grass: { a: 0x37622f, b: 0xb2be58, d: 1, h: 0.5 }, relief: 'hills', amp: 0, water: -104, waterC: [0x2f7f9a, 0x9fe0d8], stone: [0x8c7f90, 0x7f925a, 0x5a4e60, 0x5a4e60], leaf: [0x4f8a3c, 0xb8cc58, 0, 0], wood: [0x6a4a36, 0x8c6848, 0, 0], props: {}, tree: 'fir', motes: ['pollen', 0xffe8a8], hf: campHeight };
THEATRES.camp = CAMP_T;

// other hours of the same day. Only what changes.
export const HOURS = {
  dawn: { sun: [0.9, 0.2, 0.42], sunC: 0xffc2a0, sunP: 2.2, skyC: 0xa8aee0, gndC: 0x8a8a6a, ambP: 0.66, fogC: 0xe6cfcf, fogS: 0xffb0a0, zen: 0x5a86c0, hor: 0xffd8c0, cA: 0xffe6dc, cB: 0xd0a0b0, stars: 0.15 },
  day: { sun: [0.35, 0.72, 0.5], sunC: 0xfff0d0, sunP: 2.7, skyC: 0x9cc4ea, gndC: 0x8a9a60, ambP: 0.72, fogC: 0xd2dee0, fogS: 0xfff0c8, zen: 0x2f7cc0, hor: 0xe2f0ec, cA: 0xffffff, cB: 0xc0d0dc, stars: 0 },
  gold: {},
  dusk: { sun: [0.86, 0.1, 0.55], sunC: 0xff8a4a, sunP: 2.3, skyC: 0x8a86c8, gndC: 0x6a5a50, ambP: 0.6, fogC: 0xd8968a, fogS: 0xff7a48, zen: 0x35407e, hor: 0xff9e6a, cA: 0xffb890, cB: 0x8a5a86, stars: 0.5 },
  night: { sun: [-0.45, 0.55, 0.6], sunC: 0x9fb4f0, sunP: 0.62, skyC: 0x4a5a9c, gndC: 0x2c3448, ambP: 0.5, fogC: 0x3c4874, fogS: 0x8aa0e0, zen: 0x101a40, hor: 0x46568e, cA: 0x6a78a8, cB: 0x2c3460, stars: 1.7, moonS: 0.24 },
};
export const HOUR_K = ['dawn', 'day', 'gold', 'dusk', 'night'];
const mixHex = (a, b, t) => { const f = (s) => Math.round(lerp((a >> s) & 255, (b >> s) & 255, t)) << s; return f(16) | f(8) | f(0); };
export function hour(a, b = a, t = 0) { const A = { ...CAMP_T, ...HOURS[a] }, B = { ...CAMP_T, ...HOURS[b] }, o = { ...A }; for (const k of ['sunC', 'skyC', 'gndC', 'fogC', 'fogS', 'zen', 'hor', 'cA', 'cB']) o[k] = mixHex(A[k], B[k], t); for (const k of ['sunP', 'ambP', 'stars', 'moonS']) o[k] = lerp(A[k] ?? 0, B[k] ?? 0, t); o.sun = A.sun.map((v, i) => lerp(v, B.sun[i], t)); return o; }

// where the grass stops, going out from the fire at angle a (0 looks straight out over the drop)
export const lip = (a, s = 7) => 66 + 5 * noise2(a * 2.3, 5, s) + 3 * noise2(a * 6.1, 9, s) + 13 * smooth(0.2, 0.03, Math.abs(a - 0.16)) - 6 * smooth(0.5, 0.2, Math.abs(a + 0.55));
// The ground climbs in steps towards the wolf: the hearth lowest, then the shelf where the tents are, then the shelf under its chin. Towards the drop it falls away, and rises once more for the map
export const bank1 = (x) => 24.5 + 1.1 * smooth(1, 12, x) + 0.35 * Math.sin(x * 0.55 + 1), bank2 = (x) => 32.7 + 0.3 * Math.sin(x * 0.6);
export const WOLF_Y = 3; // the height of the grass it lies on
// how far out the shelf goes at angle a. behind the wolf it goes on a little way, and then there is sky on that side too
export const brink = (a, s = 7) => lerp(lip(a), 150 + 12 * noise2(a * 2.1, 3, s) + 6 * noise2(a * 7, 5, s), smooth(1.5, 1.78, Math.abs(a)));
// far: from here on the land under the shelf is farland.js. Until that is built nobody needs to know how high it is
export function campHeight(seed) { const s = 7; void seed; const f = (x, z) => { const r = Math.hypot(x, z), a = Math.atan2(x, z), aa = Math.abs(a);
  let h = 0.42 * fbm2(x * 0.03, z * 0.03, 3, s) + 0.1 * noise2(x * 0.16, z * 0.16, s); h *= smooth(6, 22, r) * 0.9 + 0.1;
  { const d = Math.hypot(x, z - 14), up = smooth(1.5, -4.5, z), in_ = smooth(20, 17.5, Math.abs(x)); h += 1.5 * up * smooth(-0.85, 0.85, d - bank1(x)) + 1.5 * up * Math.max(in_ * smooth(-0.8, 0.8, d - bank2(x)), smooth(36, 49, d)); }
  h -= 0.28 * smooth(5.2, 4.0, r) + 1.7 * smooth(25, 43, z); h += 1.9 * Math.exp(-(((((x - 10) ** 2 + (z - 62) ** 2) / 62) ** 1.6)));
  for (const [bx, bz, bh, bw] of HILLS) { const d = ((x - bx) ** 2 + (z - bz) ** 2) / (bw * bw); if (d < 6) h += bh * Math.exp(-d * 1.2); }
  const back = smooth(1.5, 1.78, aa), R = brink(a); if (r > 440 && !f.far) return -96; h += back * (smooth(66, 120, r) * (3 + 7 * fbm2(x * 0.02, z * 0.02, 3, s + 3)));
  const ledge = 5 * noise2(a * 9, r * 0.09, s) + 2.4 * noise2(x * 0.11, z * 0.11, s + 4), t = smooth(R - 1.5, R + 24 + ledge, r + ledge * 0.6); if (t <= 0) return h;
  return lerp(h, farH(x, z), t * 0.86 + 0.14 * smooth(R + 20, R + 95, r)); }; return f; }
const HILLS = [[-47, -30, 7.5, 13], [-60, 6, 2.6, 14], [29, 47, 1.6, 11]];

// what stands where. x, z, yaw (0 faces out over the drop)
export const SPOT = { fire: [0, 0], table: [7.9, 4.4, 0.35], pot: [-6.6, 4.8, 0], smith: [-13.6, -4, 0.6], trader: [14.6, -3.6, -0.7], medic: [11, -14, -0.35], stone: [-0.6, -17.5, 0], hill: [-47, -30], yard: [-24, 12], ring: [23, 16], tent: [-9.4, -13.4, 0.35], look: [11, 68], map: [9.6, 60], road: [56, 2], land: [-27, 46], pen: [45, -16], slate: [5.4, 51.5] };
// a lap of the shelf, for the runners
export const LAP = Array.from({ length: 64 }, (_, i) => { const a = i / 64 * Math.PI * 2; const R = 45 + 4 * Math.sin(a * 2 + 0.6) + 2.5 * Math.sin(a * 3) - 9 * Math.exp(-(((a > Math.PI ? a - Math.PI * 2 : a) + 0.53) ** 2) / 0.2); return [Math.sin(a) * R * 1.04, Math.cos(a) * R * 0.86 + 1]; });
export const onShelf = (x, z, m = 4) => { const a = Math.atan2(x, z), r = Math.hypot(x, z); return r < (Math.abs(a) < 1.7 ? lip(a) : 62) - m; };
void clamp;
