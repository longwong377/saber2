// What each land sounds like when nobody is fighting: its wind, its small lives, the things that creak and ring far off
import { rnd } from './util.js';
const TAU = Math.PI * 2;
// the ground we are standing on, so that a sound can be asked whether there is a wall in the way
export const WALLS = { w: null };
// wind: [colour Hz, loudness, gusts]. Then who speaks, and how many seconds between
const LAND = {
  saffron: { wind: [420, 0.05, 0.3], bed: 'grass', day: { lark: 7, cric: 5, farbell: 26 }, night: { cric: 1.6, owl: 14, farbell: 34 } },
  glass: { wind: [950, 0.045, 0.5], bed: 'hiss', day: { chime: 3.5, creakg: 9 }, night: { chime: 2.6, creakg: 8, hum: 17 } },
  ashen: { wind: [230, 0.07, 0.4], bed: 'rumble', day: { crow: 9, ember: 1.2, hum: 14 }, night: { ember: 1, hum: 11, crow: 22 } },
  firs: { wind: [330, 0.075, 0.6], bed: 'hush', day: { crow: 14, creak: 7, drop: 8 }, night: { owl: 9, creak: 6, wolf: 32 } },
  nave: { wind: [380, 0.035, 0.2], bed: 'sea', day: { gull: 8, drip: 1.7, farbell: 22 }, night: { drip: 1.3, farbell: 20, frog: 5 } },
  tide: { wind: [450, 0.04, 0.3], bed: 'sea', day: { gull: 6, creak: 9, farbell: 24 }, night: { gull: 28, creak: 8, farbell: 18 } },
  canyon: { wind: [300, 0.1, 0.9], bed: 'moan', day: { hawk: 12, pebble: 6 }, night: { cric: 3, pebble: 7, wolf: 38 } },
  marsh: { wind: [260, 0.03, 0.2], bed: 'water', day: { frog: 2.2, fly: 5, drip: 3 }, night: { frog: 1.2, cric: 1.8, owl: 13, fly: 6 } },
  ribs: { wind: [520, 0.08, 0.7], bed: 'moan', day: { crow: 13, hum: 16, pebble: 9 }, night: { hum: 12, pebble: 8 } },
  bells: { wind: [560, 0.06, 0.5], bed: 'grass', day: { farbell: 6, lark: 8, chime: 6 }, night: { farbell: 8, cric: 3, chime: 7 } },
  wheat: { wind: [480, 0.06, 0.4], bed: 'grass', day: { cric: 2, crow: 10, ember: 2.6 }, night: { cric: 1.2, ember: 2, owl: 16 } },
  coast: { wind: [500, 0.08, 0.6], bed: 'sea', day: { gull: 4.5, creak: 14 }, night: { gull: 24, farbell: 22 } },
};
const BED = { grass: ['bandpass', 2600, 0.5, 0.014, 0.21], hiss: ['highpass', 5200, 0.4, 0.01, 0.13], rumble: ['lowpass', 90, 0.9, 0.16, 0.05], hush: ['lowpass', 420, 0.3, 0.05, 0.08], sea: ['bandpass', 520, 0.35, 0.075, 0.105], moan: ['bandpass', 240, 7, 0.09, 0.07], water: ['bandpass', 1300, 1.2, 0.012, 0.3] };
const SAY = {
  lark: (a, o, t) => { const f = rnd(2300, 3100), n = 3 + (rnd(5) | 0); for (let i = 0; i < n; i++) a.osc(o, 'sine', f * rnd(0.85, 1.25), f * rnd(0.85, 1.25), t + i * rnd(0.08, 0.13), 0.012, 0.16, 0.06); },
  cric: (a, o, t) => { const f = rnd(4100, 4900); for (let k = 0; k < 3; k++) for (let i = 0; i < 4; i++) a.osc(o, 'sine', f, f, t + k * 0.34 + i * 0.036, 0.004, 0.06, 0.022); },
  owl: (a, o, t) => { const f = rnd(320, 380); for (const [d, l] of [[0, 0.16], [0.42, 0.1], [0.62, 0.42]]) a.osc(o, 'sine', f, f * 0.93, t + d, 0.05, 0.3, l); },
  crow: (a, o, t) => { const n = 2 + (rnd(2) | 0), f = rnd(480, 600); for (let i = 0; i < n; i++) { a.osc(o, 'sawtooth', f * 1.15, f * 0.8, t + i * 0.36, 0.02, 0.11, 0.17); a.noise(o, 'bandpass', 1500, 1000, 3, t + i * 0.36, 0.02, 0.2, 0.16); } },
  gull: (a, o, t) => { const f = rnd(900, 1150), n = 2 + (rnd(3) | 0); for (let i = 0; i < n; i++) { a.osc(o, 'triangle', f * 0.8, f * 1.35, t + i * 0.33, 0.07, 0.2, 0.04); a.osc(o, 'triangle', f * 1.35, f * 0.72, t + i * 0.33 + 0.1, 0.01, 0.2, 0.15); } },
  hawk: (a, o, t) => { a.osc(o, 'triangle', 2600, 1750, t, 0.05, 0.2, 0.75); a.noise(o, 'bandpass', 2500, 1700, 9, t, 0.05, 0.25, 0.7); },
  frog: (a, o, t) => { const f = rnd(110, 190), n = 1 + (rnd(3) | 0); for (let k = 0; k < n; k++) for (let i = 0; i < 6; i++) a.osc(o, 'square', f * 2.2, f, t + k * 0.4 + i * 0.026, 0.004, 0.12, 0.015); },
  fly: (a, o, t) => { const f = rnd(170, 230); a.osc(o, 'sawtooth', f, f * 1.12, t, 0.5, 0.05, 0.6); },
  drip: (a, o, t) => { const f = rnd(800, 1700); a.osc(o, 'sine', f * 0.6, f * 1.5, t, 0.002, 0.3, 0.05); a.osc(o, 'sine', f, f * 1.9, t + 0.06, 0.002, 0.12, 0.04); },
  drop: (a, o, t) => { a.noise(o, 'lowpass', 500, 120, 0.6, t, 0.02, 0.7, 0.35); a.noise(o, 'highpass', 5000, 3000, 0.5, t + 0.05, 0.05, 0.05, 0.4); },
  creak: (a, o, t) => { const f = rnd(120, 210), n = 5 + (rnd(6) | 0); let d = 0; for (let i = 0; i < n; i++) { a.noise(o, 'bandpass', f * (4 + i * 0.12), f * 4, 14, t + d, 0.004, 0.8, 0.03); d += rnd(0.04, 0.09); } },
  creakg: (a, o, t) => { const f = rnd(700, 1200); a.osc(o, 'sine', f, f * rnd(0.6, 1.5), t, 0.02, 0.14, 0.5); a.osc(o, 'sine', f * 2.7, f * 1.9, t, 0.01, 0.05, 0.3); },
  chime: (a, o, t) => { for (let i = 0; i < 2 + (rnd(3) | 0); i++) { const f = a.note([0, 2, 4, 7, 9][rnd(5) | 0], 2); a.osc(o, 'sine', f, f, t + i * rnd(0.12, 0.4), 0.003, 0.13, 1.6); } },
  farbell: (a, o, t) => { const f = a.note([0, 4, 0, 2][rnd(4) | 0], -1); for (const [m, g, d] of [[1, 0.3, 4.5], [2.01, 0.2, 3], [2.98, 0.13, 2], [5.1, 0.05, 1]]) a.osc(o, 'sine', f * m, f * m * 0.998, t, 0.01, g, d); },
  hum: (a, o, t) => { const f = a.note(0, -2); for (const m of [1, 1.498, 2.004]) a.osc(o, 'triangle', f * m * 0.98, f * m, t, 1.6, 0.18 / m, 3); },
  ember: (a, o, t) => { for (let i = 0; i < 1 + (rnd(4) | 0); i++) a.noise(o, 'bandpass', rnd(1500, 4200), 900, 3, t + rnd(0.3), 0.001, 0.4, 0.02); },
  pebble: (a, o, t) => { let d = 0; for (let i = 0; i < 4 + (rnd(4) | 0); i++) { a.noise(o, 'bandpass', rnd(1100, 2400), 700, 6, t + d, 0.001, 0.5 / (1 + i * 0.3), 0.03); d += rnd(0.05, 0.16); } },
  wolf: (a, o, t) => { const f = rnd(300, 360); a.osc(o, 'triangle', f, f * 1.7, t, 0.7, 0.2, 0.05); a.osc(o, 'triangle', f * 1.7, f * 1.35, t + 0.7, 0.05, 0.2, 1.9); },
};
const VOL = { lark: 0.5, cric: 0.4, owl: 0.7, crow: 0.7, gull: 0.6, hawk: 0.6, frog: 0.55, fly: 0.4, drip: 0.5, drop: 0.6, creak: 0.6, creakg: 0.5, chime: 0.45, farbell: 0.8, hum: 0.5, ember: 0.6, pebble: 0.5, wolf: 0.5 };
export class Airs {
  constructor(a) { this.a = a; this.k = null; this.n = {}; this.t = 0; this.v = 0; }
  bed(k) { const a = this.a, c = a.c, L = LAND[k], B = BED[L.bed], s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), l = c.createOscillator(), lg = c.createGain(); s.buffer = a.nb; s.loop = true; s.playbackRate.value = 0.9; f.type = B[0]; f.frequency.value = B[1]; f.Q.value = B[2]; g.gain.value = B[3]; l.frequency.value = B[4]; lg.gain.value = B[3] * 0.7; l.connect(lg); lg.connect(g.gain); s.connect(f); f.connect(g); g.connect(this.out); s.start(0, rnd(1.5)); l.start(); return () => { s.stop(); l.stop(); g.disconnect(); }; }
  // k: which land, dark: is it night, busy: how hard the fight is
  update(dt, k, dark, busy) { const a = this.a, c = a.c, L = LAND[k]; if (k !== this.k) { this.k = k; this.stop?.(); this.stop = null; this.n = {}; if (!L) { a.windTo?.(420, 0.035); return; } this.out ||= (() => { const g = c.createGain(); g.gain.value = 0; g.connect(a.air); return g; })(); this.stop = this.bed(k); a.windTo?.(L.wind[0], L.wind[1]); const l = L[dark ? 'night' : 'day']; for (const s in l) this.n[s] = rnd(0.3, 1) * l[s]; } if (!L) return;
    this.v += ((1 - Math.min(1, busy) * 0.55) - this.v) * Math.min(1, dt * 0.8); this.out.gain.setTargetAtTime(this.v * 1.9, c.currentTime, 0.4); this.t += dt; const l = L[dark ? 'night' : 'day']; for (const s in l) { this.n[s] = (this.n[s] ?? rnd(l[s])) - dt * (busy > 0.5 ? 0.35 : 1); if (this.n[s] > 0) continue; this.n[s] = l[s] * rnd(0.55, 1.6); if (a.count > 16) continue; const an = rnd(TAU), d = rnd(9, 34), e = a.ear, o = a._out({ x: e.x + Math.sin(an) * d, y: e.y + 3, z: e.z + Math.cos(an) * d }, VOL[s] * 2.4 * (1 - 0.6 * Math.min(1, busy)), a.air); if (o) SAY[s](a, o, c.currentTime + 0.02); } }
}
