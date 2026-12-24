// The sounds of things, made once when the sound is switched on and kept.
// Nothing here is a recording. A thing is struck, and what it is made of answers: a bar of steel rings at the pitches
// that a bar rings at, clay lets go in pieces, and air is torn at a pitch that follows the speed of the blade.
// Every sound is made several times over with different hands, so that you never hear one twice running.
// the whole workshop is one function, so that a second thread can be handed a copy of it
export function shop() {
const TAU = Math.PI * 2;
let seed = 1; const R = (a = 1, b) => { seed = Math.imul(seed ^ (seed >>> 15), 0x2c1b3c6d) + 0x9e3779b9 | 0; const u = ((seed ^ (seed >>> 12)) >>> 0) / 4294967296; return b === undefined ? u * a : a + u * (b - a); };
const N = () => R(-1, 1);
class Take {
  constructor(sr, T) { this.sr = sr; this.T = T; this.n = Math.ceil(T * sr); this.b = new Float32Array(this.n); }
  // one body ringing. Struck by something soft, the top of it never starts
  ring(t, f, d, g, soft = 0) { const { sr, b } = this, i0 = t * sr | 0, w = TAU * f / sr; if (w > 2.9) return; const r = Math.exp(-6.9 / (d * sr)), k = 2 * r * Math.cos(w), q = r * r, n = Math.min(this.n, i0 + (d * 1.1 * sr | 0)), a = soft * sr; let y1 = -Math.sin(w) * g / r, y2 = -Math.sin(2 * w) * g / q; y1 = 0; y2 = -Math.sin(w) * g; for (let i = i0; i < n; i++) { const y = k * y1 - q * y2; y2 = y1; y1 = y; b[i] += a && i - i0 < a ? y * (i - i0) / a : y; } }
  // many at once: ratios, how long the lowest lasts, how fast the high ones die
  body(t, f, ratios, d, g, dull = 1, soft = 0, wide = 0.012) { ratios.forEach((m, i) => { const F = f * m * (1 + N() * wide); this.ring(t, F, d / Math.pow(m, dull), g * R(0.6, 1.1) / Math.pow(i + 1, 0.55), soft); }); }
  // air or grit. f, q and a are given 0 to 1 along the way
  air(t, d, f, q, a, g = 1) { const { sr, b } = this, i0 = t * sr | 0, n = Math.min(this.n - i0, d * sr | 0); let lo = 0, bp = 0; const fx = typeof f === 'function', ax = typeof a === 'function', dq = 1 / q; let c = 0, e = 0; for (let i = 0; i < n; i++) { if (!(i & 15)) { const u = i / n; c = 2 * Math.sin(Math.PI * Math.min(0.16, (fx ? f(u) : f) / sr)); e = (ax ? a(u) : Math.pow(1 - u, a)) * g; } const hi = N() - lo - dq * bp; bp += c * hi; lo += c * bp; b[i0 + i] += bp * dq * e; } }
  low(t, d, f, a, g = 1) { const { sr, b } = this, i0 = t * sr | 0, n = Math.min(this.n - i0, d * sr | 0); let y = 0, z = 0; for (let i = 0; i < n; i++) { const u = i / n, c = 1 - Math.exp(-TAU * (typeof f === 'function' ? f(u) : f) / sr); y += c * (N() - y); z += c * (y - z); b[i0 + i] += z * Math.pow(1 - u, a) * g * 3; } }
  // the push of it: a note that falls as it dies
  push(t, f0, f1, d, g) { const { sr, b } = this, i0 = t * sr | 0, n = Math.min(this.n - i0, d * sr | 0); let p = 0; for (let i = 0; i < n; i++) { const u = i / n; p += TAU * (f1 + (f0 - f1) * Math.exp(-u * 6)) / sr; b[i0 + i] += Math.sin(p) * g * Math.pow(1 - u, 2.2) * Math.min(1, i / (0.0012 * sr)); } }
  // bits of it, landing. More at first, and smaller as they go
  bits(t, d, n, f, len, g, ratios = [1, 2.3, 3.9]) { for (let i = 0; i < n; i++) { const u = Math.pow(R(), 1.8), s = R(0.5, 1.6), F = R(f[0], f[1]) / Math.sqrt(s); for (const m of ratios) this.ring(t + u * d, F * m, len * s * R(0.6, 1.4) / Math.sqrt(m), g * s * (1 - u * 0.75) * R(0.4, 1) / m); } }
  tick(t, g, w = 0.0008) { const { sr, b } = this, i0 = t * sr | 0, n = Math.min(this.n - i0, w * 5 * sr | 0); for (let i = 0; i < n; i++) b[i0 + i] += N() * g * Math.exp(-i / (w * sr)); }
  // the knock of it, where a small speaker can still say it
  knock(t, f, g, d = 0.06) { [1, 1.63, 2.44, 3.7].forEach((m, i) => this.ring(t, f * m * (1 + N() * 0.03), d / Math.sqrt(m), g * R(0.75, 1.1) / Math.pow(i + 1, 0.45))); this.air(t, 0.035, f * 2.6, 0.9, 1.8, g * 1.5); }
  // steel dragged on steel: it sticks and slips, and the blade sings with it
  scrape(t, d, f, g, rough = 90) { const { sr, b } = this, i0 = t * sr | 0, n = Math.min(this.n - i0, d * sr | 0), m = [1, 1.41, 2.13, 2.9].map(q => ({ q, x: 0, y: 0 })); let h = 0, nx = 0; for (let i = 0; i < n; i++) { const u = i / n; if (i >= nx) { h = R(0.4, 1); nx = i + sr / (rough * R(0.6, 1.7) * (1 + u)); } h *= 0.9985; const e = N() * h * Math.sin(Math.PI * Math.pow(u, 0.6)); let s = 0; for (const o of m) { const w = TAU * Math.min(0.42 * sr, f * o.q * (1 + u * 0.22)) / sr, r = 0.992, y = 2 * r * Math.cos(w) * o.x - r * r * o.y + e * (1 - r) * 2; o.y = o.x; o.x = y; s += y; } b[i0 + i] += s * g; } }
  hot(k) { const b = this.b; for (let i = 0; i < this.n; i++) b[i] = Math.tanh(b[i] * k); return this; }
  // take off what is under the ground, end quietly, and stand at a given height
  done(top = 0.9) { const b = this.b, sr = this.sr, c = Math.exp(-TAU * 24 / sr); let x1 = 0, y1 = 0, pk = 0; for (let i = 0; i < this.n; i++) { const y = c * (y1 + b[i] - x1); x1 = b[i]; y1 = y; b[i] = y; } const f = Math.min(this.n, 0.02 * sr | 0); for (let i = 0; i < f; i++) b[this.n - 1 - i] *= i / f; for (let i = 0; i < this.n; i++) pk = Math.max(pk, Math.abs(b[i])); if (pk > 0) for (let i = 0; i < this.n; i++) b[i] *= top / pk; return b; }
}
const BAR = [1, 2.756, 5.404, 8.933, 13.34], CLAY = [1, 1.58, 2.24, 2.92, 3.7, 4.9], LOG = [1, 2.1, 3.6, 5.3], ROCK = [1, 1.72, 2.41, 3.38, 4.6];
const BELL = [[0.5, 1, 0.5], [1, 0.72, 0.55], [1.183, 0.6, 0.5], [1.506, 0.3, 0.26], [2, 0.5, 0.75], [2.514, 0.2, 0.3], [2.662, 0.2, 0.24], [3.011, 0.26, 0.34], [4.166, 0.16, 0.26], [5.433, 0.1, 0.18], [6.796, 0.07, 0.13], [8.215, 0.05, 0.1]];
const bump = (c, w) => (u) => Math.exp(-(((u - c) / w) ** 2));
// a blade going by. The pitch is the speed of it, and the speed is a swing
const swing = (s, T, f, q, heavy) => { const x = new Take(s, T), c = R(0.42, 0.55), w = R(0.17, 0.23), v = bump(c, w); x.air(0, T, (u) => 160 + f * v(u), q, (u) => v(u) ** 1.5, 1.1); x.air(0, T, (u) => 300 + f * 2.1 * v(u), q * 1.6, (u) => v(u) ** 2.4, 0.55); x.air(0, T, (u) => 90 + 170 * v(u), 0.9, (u) => v(u), heavy); return x.done(); };
const steel = (s, T, long, drag) => { const x = new Take(s, T), a = R(620, 980), b = a * R(1.18, 1.5); let t = 0.002; for (let i = 0, n = 2 + R(3) | 0; i <= n; i++) { const g = i ? 0.5 / i : 1; x.tick(t, 1.3 * g, 0.0005); x.body(t, a, BAR, long, 0.3 * g, 0.75, 0, 0.02); x.body(t, b, BAR, long * 0.8, 0.26 * g, 0.75, 0, 0.02); x.body(t, a * 1.011, BAR.slice(0, 3), long * 0.7, 0.14 * g, 0.7); t += R(0.006, 0.019) * (1 + i * 0.4); } if (drag) x.scrape(0.02, drag, R(2300, 3300), 1.5, R(80, 150)); x.push(0, R(190, 240), 62, 0.13, 0.75); x.air(0, 0.05, 3400, 0.8, 2.5, 0.9); return x.hot(1.25).done(); };
const crack = (x, t, g, f) => { x.tick(t, g, 0.0011); x.body(t, f, CLAY, 0.1, 0.3 * g, 0.5, 0, 0.05); };
const TAKES = {
  // name: [how many, how they are made (sample rate, which one)]
  whoosh: [6, (s) => swing(s, R(0.26, 0.34), R(1000, 1500), 2.2, 0.9)],
  heavy: [3, (s) => swing(s, R(0.42, 0.52), R(520, 760), 1.7, 1.8)],
  dash: [4, (s) => { const T = 0.36, x = new Take(s, T); x.air(0, T, (u) => 1500 * Math.exp(-u * 2.4) + 220, 0.9, (u) => Math.min(1, u * 16) * (1 - u) ** 2, 1.2); for (let i = 0; i < 4; i++) x.low(0.01 + i * R(0.03, 0.05), 0.05, R(500, 900), 1.4, 0.6 / (i + 1)); x.push(0, 120, 52, 0.12, 0.55); return x.done(); }],
  jump: [3, (s) => { const x = new Take(s, 0.3); x.low(0, 0.06, 900, 2, 0.8); x.air(0.01, 0.27, (u) => 340 + 900 * u, 1.1, (u) => Math.sin(Math.PI * Math.sqrt(u)) * (1 - u), 0.9); return x.done(); }],
  clash: [6, (s) => steel(s, 0.75, R(0.34, 0.5), R(0.06, 0.16))],
  parry: [4, (s) => steel(s, 1.3, R(0.9, 1.2), 0.2)],
  deflect: [6, (s) => { const x = new Take(s, 0.6), f = R(1300, 2100); x.tick(0, 1, 0.0004); x.body(0, f, BAR.slice(0, 4), 0.42, 0.42, 0.7); x.air(0.01, 0.34, (u) => 4200 * Math.exp(-u * 1.7) + 500, 7, (u) => Math.min(1, u * 12) * (1 - u) ** 1.6, 1.5); x.push(0, 260, 90, 0.07, 0.4); return x.done(); }],
  // one of the Mute. Clay over nothing, with ink in it
  cut: [7, (s) => { const x = new Take(s, 0.62), f = R(520, 860); crack(x, 0, 1, f); crack(x, R(0.008, 0.02), 0.6, f * R(1.2, 1.5)); x.air(0, 0.12, (u) => 3600 * Math.exp(-u * 2) + 500, 1.1, 1.6, 1.1); x.knock(0, R(430, 620), 0.62, 0.07); x.push(0, R(160, 200), 62, 0.12, 0.62); x.bits(0.03, 0.42, 12, [1500, 4200], 0.022, 0.13); for (let i = 0; i < 9; i++) x.air(0.03 + R(0.17), R(0.012, 0.03), (u) => R(420, 760) + 900 * u, 6, 0.7, R(0.25, 0.6)); return x.hot(1.3).done(); }],
  s_wood: [5, (s) => { const x = new Take(s, 0.55), f = R(230, 380); x.tick(0, 1.1, 0.0009); x.body(0, f, LOG, 0.12, 0.55, 0.45, 0, 0.05); let t = R(0.012, 0.03); for (let i = 0; i < 5 + R(4); i++) { x.tick(t, R(0.4, 0.9) / (1 + i * 0.22), 0.0007); x.body(t, f * R(1.6, 4), LOG.slice(0, 3), 0.035, 0.24, 0.4, 0, 0.08); t += R(0.012, 0.05); } x.air(0, 0.2, 1500, 0.9, 2.2, 0.4); x.push(0, 170, 70, 0.1, 0.6); return x.hot(1.2).done(); }],
  s_stone: [5, (s) => { const x = new Take(s, 1), f = R(300, 520); x.tick(0, 1.2, 0.0014); x.body(0, f, ROCK, 0.09, 0.5, 0.4, 0, 0.06); x.push(0, R(130, 170), 40, 0.2, 1.1); x.low(0, 0.34, (u) => 2400 * (1 - u) + 260, 2, 1); x.bits(0.04, 0.85, 26, [700, 3000], 0.016, 0.2, [1, 1.72, 2.41]); return x.hot(1.25).done(); }],
  s_metal: [5, (s) => { const x = new Take(s, 1.5), f = R(260, 460); x.tick(0, 1.1, 0.0005); x.body(0, f, [1, 1.47, 2.09, 2.56, 3.39, 4.1, 5.2, 6.8], 1.15, 0.32, 0.6, 0, 0.03); x.scrape(0, 0.11, R(2600, 3800), 2, 170); x.push(0, 180, 60, 0.12, 0.7); return x.hot(1.2).done(); }],
  s_cloth: [4, (s) => { const T = R(0.18, 0.28), x = new Take(s, T + 0.1), n = 22; x.air(0, T, (u) => 1500 + 1700 * u, 0.8, (u) => Math.min(1, u * 20) * (1 - u * 0.7), 0.8); for (let i = 0; i < n; i++) x.tick(T * (i + R()) / n, R(0.3, 0.8), 0.0006); x.low(0, 0.1, 420, 2, 0.6); return x.done(); }],
  s_reed: [4, (s) => { const x = new Take(s, 0.3); for (let i = 0; i < 9; i++) { const t = R(0.055); x.tick(t, R(0.4, 0.9), 0.0004); x.body(t, R(1300, 3000), [1, 2.4], 0.02, 0.25, 0.4); } x.air(0, 0.26, (u) => 5200 - 2400 * u, 0.8, 1.8, 0.7); return x.done(); }],
  s_heavy: [5, (s) => { const x = new Take(s, 0.95), f = R(210, 330); crack(x, 0, 1.2, f); x.body(0, f * 0.7, CLAY, 0.42, 0.34, 0.6); crack(x, R(0.015, 0.04), 0.8, f * 1.4); x.knock(0, R(330, 440), 0.75, 0.1); x.push(0, 140, 48, 0.2, 0.6); x.low(0, 0.25, 1500, 2, 0.6); x.bits(0.05, 0.75, 16, [600, 1900], 0.045, 0.22); return x.hot(1.3).done(); }],
  hit: [5, (s) => { const x = new Take(s, 0.3); x.push(0, R(170, 210), 60, 0.13, 0.62); x.low(0, 0.09, 2200, 1.6, 0.8); x.tick(0, 0.7, 0.0016); x.knock(0, R(380, 520), 0.62, 0.075); x.body(0.002, R(320, 460), LOG, 0.05, 0.2, 0.4); return x.hot(1.4).done(); }],
  thud: [4, (s) => { const x = new Take(s, 0.45); x.push(0, 130, 42, 0.22, 0.6); x.low(0, 0.16, 1300, 1.8, 0.7); x.knock(0, R(310, 410), 0.8, 0.09); x.bits(0.02, 0.24, 9, [600, 1800], 0.022, 0.16); return x.hot(1.3).done(); }],
  land: [4, (s) => { const x = new Take(s, 0.32); x.push(0, 110, 48, 0.13, 0.42); x.knock(0, R(340, 460), 0.4, 0.045); x.low(0, 0.1, 1300, 1.6, 0.6); x.low(R(0.025, 0.045), 0.1, 1100, 1.6, 0.45); x.bits(0.02, 0.2, 7, [900, 2600], 0.012, 0.1); return x.done(); }],
  shard: [6, (s) => { const x = new Take(s, 0.65); x.tick(0, 0.7, 0.0005); x.bits(0, 0.5, 20, [1500, 4600], 0.05, 0.2, [1, 1.58, 2.24, 2.92]); return x.done(); }],
  // a front of pressure, then the air it left behind, then everything it picked up coming down again
  boom: [4, (s) => { const T = 2.5, x = new Take(s, T); x.tick(0, 2, 0.003); x.knock(0, R(300, 380), 1.1, 0.16); x.push(0, 150, 30, 0.6, 1.5); x.low(0, 0.5, (u) => 3800 * Math.exp(-u * 5) + 130, 1.4, 2.2); x.low(0.03, T - 0.05, (u) => 420 * Math.exp(-u * 3) + 60, 2.2, 2.4); x.hot(1.5); x.bits(0.12, 1.7, 30, [420, 2400], 0.02, 0.09, [1, 1.72, 2.41]); return x.done(); }],
  shoot: [5, (s) => { const x = new Take(s, 0.32), f = R(900, 1300); x.tick(0, 0.8, 0.0006); x.body(0, f, [1, 1.52, 2.7], 0.05, 0.4, 0.4); x.air(0, 0.28, (u) => 3400 * Math.exp(-u * 1.8) + 700, 3.4, 1.6, 1.2); x.push(0, 210, 80, 0.07, 0.7); return x.done(); }],
  // it has let go. A breath of nothing, and then all of it on the floor
  fall: [4, (s) => { const x = new Take(s, 1.1), f = R(300, 420); crack(x, 0, 1.4, f); x.knock(0, R(310, 400), 0.95, 0.13); x.push(0, 130, 40, 0.3, 0.72); x.low(0, 0.16, 2600, 1.6, 0.8); x.hot(1.4); for (let i = 0; i < 5; i++) { const t = R(0.16, 0.5); x.body(t, R(420, 900), CLAY, 0.09, 0.16, 0.5, 0, 0.05); x.low(t, 0.05, 700, 1.5, 0.25); } x.bits(0.14, 0.85, 22, [900, 3000], 0.03, 0.12); return x.done(); }],
  shout: [3, (s) => { const T = 0.95, x = new Take(s, T); x.push(0, 170, 30, 0.6, 1.8); x.low(0, 0.7, (u) => 3600 * Math.exp(-u * 4) + 150, 1.5, 1.6); for (const [f, g] of [[640, 1], [1080, 0.7], [2500, 0.35]]) x.air(0, 0.42, (u) => f * (1.12 - 0.3 * u), 6, (u) => Math.min(1, u * 30) * (1 - u) ** 1.5, g); x.hot(1.3); return x.done(); }],
  zap: [6, (s) => { const T = 0.2, x = new Take(s, T); let t = 0; while (t < T * 0.8) { x.tick(t, R(0.3, 1.2) * (1 - t / T), R(0.0002, 0.0012)); t += R(0.001, 0.011); } x.air(0, T, (u) => 5200 - 3000 * u, 1.2, 1.4, 0.5); x.push(0, 110, 70, 0.1, 0.4); return x.hot(1.6).done(); }],
  bite: [4, (s) => { const x = new Take(s, 0.46), f = R(62, 84); for (let i = 0; i < 15; i++) x.low(i / f * 0.72 * R(0.92, 1.08), 0.022, 620, 0.8, 0.75 * Math.sin(Math.PI * (i + 1) / 17)); x.tick(0.17, 1, 0.0012); x.body(0.17, R(900, 1300), LOG, 0.03, 0.4, 0.3); x.knock(0.17, R(420, 560), 0.4, 0.04); x.push(0.17, 160, 70, 0.1, 0.5); return x.hot(1.5).done(); }],
  ignite: [3, (s) => { const T = 0.85, x = new Take(s, T); x.low(0, T, (u) => 260 + 2300 * bump(0.2, 0.16)(u), 1.5, 1.6); for (let i = 0; i < 16; i++) x.tick(0.05 + R(0.7), R(0.15, 0.5), R(0.0003, 0.001)); x.push(0.02, 70, 110, 0.2, 0.6); return x.done(); }],
  raise: [3, (s) => { const T = 1.1, x = new Take(s, T); x.low(0, T, (u) => 180 + 700 * bump(0.25, 0.25)(u), 1.3, 2); for (let i = 0; i < 9; i++) { const t = R(0.55); x.tick(t, R(0.4, 0.9), 0.0015); x.body(t, R(180, 420), ROCK, 0.07, 0.3, 0.4, 0, 0.06); } x.push(0, 60, 44, 0.7, 1); x.bits(0.35, 0.7, 18, [700, 2300], 0.016, 0.13); return x.hot(1.2).done(); }],
  // a bell as bells are: the hum under it, and the third that is always a little low. Written at 74, and played at any height
  toll: [2, (s) => { const T = 5.5, x = new Take(s, T); x.tick(0, 0.8, 0.002); x.low(0, 0.06, 1500, 1.5, 0.6); for (const [m, d, g] of BELL) for (const k of [0.9988, 1.0011]) x.ring(0, 148 * m * k * R(0.9995, 1.0005), T * 0.95 * d, g * 0.5, 0.003); return x.done(); }],
  // your guard, giving way: a dry low crack, the note of it sliding down, and what is left of it running out on the floor
  broken: [3, (s) => { const T = 1.05, x = new Take(s, T), f = R(270, 320); crack(x, 0, 1.5, f); crack(x, 0.018, 1, f * 0.8); crack(x, R(0.05, 0.07), 0.9, f * 0.62); for (const [m, g] of [[1, 0.8], [1.51, 0.4], [2.76, 0.24]]) x.push(0.012, 940 * m, 118 * m, 0.72, g); x.low(0, 0.3, (u) => 2600 * Math.exp(-u * 4) + 260, 1.8, 1); x.push(0, 150, 52, 0.24, 0.55); x.hot(1.35); x.bits(0.12, 0.8, 16, [500, 1700], 0.03, 0.13); return x.done(); }],
  // you are hit. It is inside your own head: close and dull, a blow and the heart after it, with nothing bright anywhere
  hurtMe: [4, (s) => { const x = new Take(s, 0.5), f = R(300, 350); for (const [t, g] of [[0, 1], [R(0.1, 0.12), 0.42]]) { x.ring(t, f * (t ? 0.86 : 1), 0.13, 0.8 * g, 0.0015); x.ring(t, f * 1.58, 0.09, 0.5 * g, 0.0015); x.ring(t, f * 2.3, 0.05, 0.26 * g, 0.001); x.low(t, 0.15, (u) => 1100 - 700 * u, 1.7, 1.1 * g); x.push(t, 128, 54, 0.17, 0.62 * g); } return x.hot(1.5).done(); }],
  // feet
  f_snow: [6, (s) => { const x = new Take(s, 0.2); for (let i = 0; i < 26; i++) x.air(R(0.1), R(0.004, 0.012), R(1100, 3200), 5, 0.6, R(0.4, 1)); x.low(0, 0.12, 380, 1.4, 0.8); return x.done(); }],
  f_stone: [6, (s) => { const x = new Take(s, 0.16); x.tick(0, 0.8, 0.0009); x.body(0, R(420, 640), ROCK, 0.03, 0.3, 0.4, 0, 0.05); x.push(0, 190, 95, 0.04, 0.4); x.air(R(0.03, 0.05), 0.07, 3400, 0.9, 1.4, 0.35); return x.done(); }],
  f_wet: [6, (s) => { const x = new Take(s, 0.26); x.low(0, 0.07, 1300, 1.4, 0.8); for (let i = 0; i < 7; i++) { const t = 0.02 + R(0.14), f = R(500, 1300); x.push(t, f, f * R(1.4, 2), 0.03, R(0.1, 0.32)); } x.air(0.01, 0.2, (u) => 2600 - 900 * u, 0.9, 1.6, 0.6); return x.done(); }],
  f_grass: [6, (s) => { const x = new Take(s, 0.2); x.low(0, 0.09, 560, 1.6, 1); x.air(0, 0.19, (u) => 3000 + 1800 * u, 0.8, (u) => bump(0.35, 0.25)(u), 0.4); for (let i = 0; i < 4; i++) x.tick(R(0.12), R(0.1, 0.3), 0.0005); return x.done(); }],
  f_sand: [6, (s) => { const x = new Take(s, 0.2); x.low(0, 0.1, 700, 1.7, 1); x.air(0.01, 0.17, (u) => 2300 + 900 * u, 0.7, (u) => bump(0.3, 0.22)(u) * (0.7 + 0.3 * R()), 0.65); return x.done(); }],
};
return { TAKES, make: (k, i, sr) => { seed = Math.imul(i + 7, 2654435761) ^ [...k].reduce((a, q) => Math.imul(a, 31) + q.charCodeAt(0) | 0, 7) | 1; return TAKES[k][1](sr, i); } };
}
const here = shop(); export const TAKES = here.TAKES;
// how loud each one stands beside the rest, and how far its height may wander
export const STAND = { whoosh: 0.61, heavy: 0.66, dash: 0.34, jump: 0.5, clash: 0.8, parry: 0.62, deflect: 0.72, cut: 0.7, hit: 0.78, thud: 0.74, land: 0.9, shard: 0.7, boom: 0.72, shoot: 0.5, fall: 0.7, shout: 0.64, broken: 0.8, hurtMe: 0.85, zap: 0.63, bite: 0.47, ignite: 0.6, raise: 0.95, toll: 2.25, s_wood: 0.81, s_stone: 0.52, s_metal: 0.6, s_cloth: 0.7, s_reed: 0.6, s_heavy: 0.52, f_snow: 0.34, f_stone: 0.34, f_wet: 0.36, f_grass: 0.32, f_sand: 0.34 };
// the long low ones have nothing up top, and cost half as much
const HALF = new Set(['boom', 'toll', 'raise', 'fall', 'shout', 'parry']);
// made by a second thread. Where there is none, a few at a time, so that no frame waits long for them
export class Foley {
  constructor(c) { this.c = c; this.b = new Map(); this.last = {}; this.q = this.all(); this._work(); }
  rate(k) { const sr = this.c.sampleRate; return sr / (HALF.has(k) && sr > 40000 ? 2 : 1); }
  _work() { try { this.w = new Worker(URL.createObjectURL(new Blob([`const b=(${shop.toString()})();onmessage=(e)=>{for(const [k,i,sr] of e.data){const d=b.make(k,i,sr);postMessage([k,i,d],[d.buffer]);}}`], { type: 'text/javascript' }))); const q = this.q; this.q = []; this.out = new Set(q.map(j => j.join())); this.w.onmessage = (e) => { const [k, i, d] = e.data; if (!this.out.delete(k + ',' + i)) return; this._got(k, d); if (!this.out.size) { this.w.terminate(); this.w = null; } }; this.w.onerror = () => { this.w = null; this.q = q.filter(j => this.out.has(j.join())); this.out.clear(); }; this.w.postMessage(q.map(([k, i]) => [k, i, this.rate(k)])); } catch { this.w = null; if (!this.q.length) this.q = this.all(); } }
  _got(k, d) { const b = this.c.createBuffer(1, d.length, this.rate(k)); b.copyToChannel(d, 0); if (!this.b.has(k)) this.b.set(k, []); this.b.get(k).push(b); }
  // the first of everything comes before the second of anything
  all() { const q = [], most = Math.max(...Object.values(TAKES).map(l => l[0])); for (let i = 0; i < most; i++) for (const k in TAKES) if (i < TAKES[k][0]) q.push([k, i]); return q; }
  make(ms = 3) { if (!this.q.length) return false; const t = performance.now(); do { const [k, i] = this.q.shift(); this._got(k, here.make(k, i, this.rate(k))); } while (this.q.length && performance.now() - t < ms); return true; }
  has(k) { return this.b.has(k); }
  play(k, o, t, g = 1, rate = 1, wide = 0.05) { const l = this.b.get(k); if (!l) return false; let i = Math.random() * l.length | 0; if (l.length > 1 && i === this.last[k]) i = (i + 1) % l.length; this.last[k] = i; const s = this.c.createBufferSource(), a = this.c.createGain(); s.buffer = l[i]; s.playbackRate.value = rate * (1 + (Math.random() * 2 - 1) * wide); a.gain.value = g * (STAND[k] ?? 0.8); s.connect(a); a.connect(o); s.start(t); return true; }
}
