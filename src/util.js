// Small maths kit shared by everything.
import * as THREE from '../vendor/three/three.module.js'; // by path, so a helper thread can load it too
export const V3 = THREE.Vector3, Q4 = THREE.Quaternion, M4 = THREE.Matrix4;
// the built-in one makes a list out of its arguments every time it is asked
Math.hypot = (a, b = 0, c = 0, d = 0) => Math.sqrt(a * a + b * b + c * c + d * d);
export const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const TAU = Math.PI * 2;
export const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
export const dampV = (v, t, k, dt) => v.lerp(t, 1 - Math.exp(-k * dt));
export const angDiff = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
export const dampA = (a, b, k, dt) => a + angDiff(a, b) * (1 - Math.exp(-k * dt));
export const easeOut = (t) => 1 - (1 - t) * (1 - t) * (1 - t);
export const UP = Object.freeze(new THREE.Vector3(0, 1, 0));

export class Rng {
  constructor(seed = 1) { this.s = (typeof seed === 'string' ? hashStr(seed) : seed) >>> 0 || 1; }
  f() { let t = (this.s += 0x6d2b79f5); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
  r(a, b) { return a + (b - a) * this.f(); }
  i(n) { return Math.floor(this.f() * n); }
  pick(a) { return a[this.i(a.length)]; }
  chance(p) { return this.f() < p; }
  shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = this.i(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
}
export function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
export const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + (b - a) * Math.random();

// Value noise, 2D and 3D. Deterministic by integer lattice hash.
const h2 = (x, y, s) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export function noise2(x, y, s = 0) {
  const xi = Math.floor(x), yi = Math.floor(y); let u = x - xi, v = y - yi;
  u = u * u * u * (u * (u * 6 - 15) + 10); v = v * v * v * (v * (v * 6 - 15) + 10);
  const a = h2(xi, yi, s), b = h2(xi + 1, yi, s), c = h2(xi, yi + 1, s), d = h2(xi + 1, yi + 1, s);
  return (a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v) * 2 - 1;
}
export function fbm2(x, y, oct = 4, s = 0) { let a = 0.5, r = 0; for (let i = 0; i < oct; i++) { r += a * noise2(x, y, s + i * 17); x = x * 2.03 + 7.1; y = y * 2.03 - 3.7; a *= 0.5; } return r; }
export function ridge2(x, y, oct = 4, s = 0) { let a = 0.5, r = 0; for (let i = 0; i < oct; i++) { const n = 1 - Math.abs(noise2(x, y, s + i * 31)); r += a * n * n; x = x * 2.1 + 3.3; y = y * 2.1 + 9.2; a *= 0.5; } return r; }
export function noise3(x, y, z, s = 0) { const zi = Math.floor(z); let w = z - zi; w = w * w * (3 - 2 * w); return lerp(noise2(x, y, s + zi * 57), noise2(x, y, s + (zi + 1) * 57), w); }

// Closest points between segments p1q1 and p2q2. Returns distance; sets out.s / out.t.
export const segOut = { s: 0.5, t: 0.5 };
const _d1 = v3(), _d2 = v3(), _r = v3();
export function segSeg(p1, q1, p2, q2) {
  _d1.subVectors(q1, p1); _d2.subVectors(q2, p2); _r.subVectors(p1, p2);
  const a = _d1.dot(_d1), e = _d2.dot(_d2), f = _d2.dot(_r); let s, t;
  if (a < 1e-9) { s = 0; t = clamp(f / (e || 1)); }
  else {
    const c = _d1.dot(_r);
    if (e < 1e-9) { t = 0; s = clamp(-c / a); }
    else { const b = _d1.dot(_d2), den = a * e - b * b; s = den > 1e-9 ? clamp((b * f - c * e) / den) : 0; t = (b * s + f) / e; if (t < 0) { t = 0; s = clamp(-c / a); } else if (t > 1) { t = 1; s = clamp((b - c) / a); } }
  }
  segOut.s = s; segOut.t = t;
  const dx = _r.x + _d1.x * s - _d2.x * t, dy = _r.y + _d1.y * s - _d2.y * t, dz = _r.z + _d1.z * s - _d2.z * t;
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}
export function segPoint(a, b, p) { _d1.subVectors(b, a); const l = _d1.lengthSq(); const t = l > 1e-9 ? clamp(_r.subVectors(p, a).dot(_d1) / l) : 0; segOut.s = t; return Math.hypot(a.x + _d1.x * t - p.x, a.y + _d1.y * t - p.y, a.z + _d1.z * t - p.z); }

// Critically-tuned vector spring.
export class Spring3 {
  constructor(k = 120, z = 0.8) { this.k = k; this.z = z; this.p = v3(); this.v = v3(); }
  step(t, dt) { const c = 2 * this.z * Math.sqrt(this.k); const n = Math.max(1, Math.ceil(dt / 0.008)); const h = dt / n;
    for (let i = 0; i < n; i++) { this.v.x += ((t.x - this.p.x) * this.k - this.v.x * c) * h; this.v.y += ((t.y - this.p.y) * this.k - this.v.y * c) * h; this.v.z += ((t.z - this.p.z) * this.k - this.v.z * c) * h; this.p.addScaledVector(this.v, h); } return this.p; }
}
export const hex = (h) => { const c = new THREE.Color(h); return c; }; // sRGB hex -> linear working colour

// actors a scene may ask for, handed over by the file that makes them
export const troupe = {};
