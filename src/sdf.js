// Sculptor. Models are signed distance fields, meshed at load with surface nets.
// Every vertex gets baked occlusion, an edge-wear term, and paint weights for 4 slots.
import * as THREE from '../vendor/three/three.module.js'; // by path, so a helper thread can load it too
import { noise3 } from './util.js';

const len3 = (x, y, z) => Math.sqrt(x * x + y * y + z * z);
export class Sculpt {
  constructor() { this.ops = []; this.lo = [1e9, 1e9, 1e9]; this.hi = [-1e9, -1e9, -1e9]; this.sym = false; this.disp = null; }
  _grow(x0, y0, z0, x1, y1, z1) { const l = this.lo, h = this.hi; l[0] = Math.min(l[0], x0); l[1] = Math.min(l[1], y0); l[2] = Math.min(l[2], z0); h[0] = Math.max(h[0], x1); h[1] = Math.max(h[1], y1); h[2] = Math.max(h[2], z1); if (this.sym) { const m = Math.max(Math.abs(l[0]), Math.abs(h[0])); l[0] = -m; h[0] = m; } }
  _add(f, o, b) { this.ops.push({ f, k: o.k ?? 0.02, slot: o.slot ?? 0, op: o.op ?? 'u' }); if ((o.op ?? 'u') === 'u') this._grow(...b); return this; }
  mirror() { this.sym = true; return this; }              // mirror x for everything added
  noise(amp, freq, seed = 0) { this.disp = [amp, freq, seed]; return this; }
  ball(x, y, z, r, o = {}) { const rx = Array.isArray(r) ? r[0] : r, ry = Array.isArray(r) ? r[1] : r, rz = Array.isArray(r) ? r[2] : r; const rm = Math.min(rx, ry, rz);
    const f = rx === ry && ry === rz ? (px, py, pz) => len3(px - x, py - y, pz - z) - rx : (px, py, pz) => { const a = (px - x) / rx, b = (py - y) / ry, c = (pz - z) / rz; const k0 = len3(a, b, c), k1 = len3(a / rx, b / ry, c / rz); return k1 < 1e-6 ? -rm : k0 * (k0 - 1) / k1; };
    return this._add(f, o, [x - rx, y - ry, z - rz, x + rx, y + ry, z + rz]); }
  cap(ax, ay, az, bx, by, bz, r1, r2 = r1, o = {}) { const dx = bx - ax, dy = by - ay, dz = bz - az, L = dx * dx + dy * dy + dz * dz || 1e-9; const R = Math.max(r1, r2);
    return this._add((x, y, z) => { let t = ((x - ax) * dx + (y - ay) * dy + (z - az) * dz) / L; t = t < 0 ? 0 : t > 1 ? 1 : t; return len3(x - ax - dx * t, y - ay - dy * t, z - az - dz * t) - (r1 + (r2 - r1) * t); }, o, [Math.min(ax, bx) - R, Math.min(ay, by) - R, Math.min(az, bz) - R, Math.max(ax, bx) + R, Math.max(ay, by) + R, Math.max(az, bz) + R]); }
  // rotated rounded box. rot = [rx,ry,rz] euler
  box(x, y, z, hx, hy, hz, r = 0.01, o = {}) { const m = o.rot ? new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...o.rot)).transpose().elements : null; const R = o.rot ? len3(hx, hy, hz) : 0; hx -= r; hy -= r; hz -= r;
    const f = (px, py, pz) => { px -= x; py -= y; pz -= z; if (m) { const a = m[0] * px + m[4] * py + m[8] * pz, b = m[1] * px + m[5] * py + m[9] * pz, c = m[2] * px + m[6] * py + m[10] * pz; px = a; py = b; pz = c; }
      const qx = Math.abs(px) - hx, qy = Math.abs(py) - hy, qz = Math.abs(pz) - hz; return len3(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - r; };
    const ex = R || hx + r, ey = R || hy + r, ez = R || hz + r; return this._add(f, o, [x - ex, y - ey, z - ez, x + ex, y + ey, z + ez]); }
  // y-axis cone/cylinder with radii at bottom/top, optionally hollow, optionally n-sided
  cyl(x, y, z, h, r0, r1 = r0, o = {}) { const n = o.sides || 0, wall = o.wall || 0, rr = o.round ?? 0.01; const R = Math.max(r0, r1);
    const f = (px, py, pz) => { px -= x; py -= y; pz -= z; let rad = Math.hypot(px, pz); if (n) { const a = Math.atan2(pz, px), s = Math.PI * 2 / n; const q = a - s * Math.round(a / s); rad *= Math.cos(q) / Math.cos(Math.PI / n) * Math.cos(Math.PI / n); }
      const t = Math.min(1, Math.max(0, py / h + 0.5)); const rt = r0 + (r1 - r0) * t; let dr = rad - rt; if (wall) dr = Math.abs(dr) - wall; const dy = Math.abs(py) - h / 2; dr += rr; const d2 = dy + rr; return (Math.min(Math.max(dr, d2), 0) + Math.hypot(Math.max(dr, 0), Math.max(d2, 0)) - rr) * 0.9; };
    return this._add(f, o, [x - R - wall, y - h / 2, z - R - wall, x + R + wall, y + h / 2, z + R + wall]); }
  ring(x, y, z, R, r, o = {}) { const ax = o.axis || 'y'; const f = (px, py, pz) => { px -= x; py -= y; pz -= z; const [a, b, c] = ax === 'y' ? [px, pz, py] : ax === 'z' ? [px, py, pz] : [py, pz, px]; return Math.hypot(Math.hypot(a, b) - R, c * (o.flat ?? 1)) - r; }; const e = R + r; return this._add(f, o, [x - (ax === 'x' ? r : e), y - (ax === 'y' ? r : e), z - (ax === 'z' ? r : e), x + (ax === 'x' ? r : e), y + (ax === 'y' ? r : e), z + (ax === 'z' ? r : e)]); }
  // surface of revolution from [y, radius] profile
  lathe(x, y, z, prof, o = {}) { let R = 0; for (const p of prof) R = Math.max(R, p[1]); const y0 = prof[0][0], y1 = prof[prof.length - 1][0], wall = o.wall || 0;
    const at = (py) => { if (py <= y0) return prof[0][1]; for (let i = 1; i < prof.length; i++) if (py <= prof[i][0]) { let t = (py - prof[i - 1][0]) / (prof[i][0] - prof[i - 1][0]); t = t * t * (3 - 2 * t); return prof[i - 1][1] + (prof[i][1] - prof[i - 1][1]) * t; } return prof[prof.length - 1][1]; };
    const f = (px, py, pz) => { px -= x; py -= y; pz -= z; let dr = Math.hypot(px, pz) - at(py); if (wall) dr = Math.abs(dr) - wall; const dy = Math.max(y0 - py, py - y1); return (Math.min(Math.max(dr, dy), 0) + Math.hypot(Math.max(dr, 0), Math.max(dy, 0))) * 0.75; };
    R += wall; return this._add(f, o, [x - R, y + y0, z - R, x + R, y + y1, z + R]); }
  fn(f, b, o = {}) { return this._add(f, o, b); }
  eval(x, y, z) {
    if (this.sym) x = Math.abs(x); let d = 1e9, slot = 0; const ops = this.ops;
    for (let i = 0; i < ops.length; i++) { const o = ops[i], e = o.f(x, y, z);
      if (o.op === 'u') { if (e < d) slot = o.slot; const k = o.k; const h = k - Math.abs(d - e); d = Math.min(d, e) - (h > 0 ? h * h * 0.25 / k : 0); }
      else if (o.op === 's') { const k = o.k, m = -e; if (m > d - k * 0.4 && o.slot) slot = o.slot; const h = k - Math.abs(d - m); d = Math.max(d, m) + (h > 0 ? h * h * 0.25 / k : 0); }
      else if (o.op === 'i') { d = Math.max(d, e); }
      else if (o.op === 'paint') { if (e < 0) slot = o.slot; } }
    if (this.disp) d += this.disp[0] * noise3(x * this.disp[1], y * this.disp[1], z * this.disp[1], this.disp[2]);
    this.slot = slot; return d;
  }
  // which parts matter near one spot: a part so far from everything that no point within `r` can feel it is left out. Same answer, a fraction of the sums. The sums are generous (2.4 times the reach), and every shape in the game was checked to come out bit for bit as it did without
  close(x, y, z, r, out) { if (this.sym) x = Math.abs(x); const ops = this.ops, m = r * 2.4; let d = 1e9, n = 0; for (let i = 0; i < ops.length; i++) { const o = ops[i], op = o.op; if (op === 'paint') continue; const e = o.f(x, y, z), k = o.k; if (op === 'u') { if (e - d > k + m) continue; const h = k - Math.abs(d - e); d = Math.min(d, e) - (h > 0 ? h * h * 0.25 / k : 0); } else if (op === 's') { if (d + e > k + m) continue; const h = k - Math.abs(d + e); d = Math.max(d, -e) + (h > 0 ? h * h * 0.25 / k : 0); } else { if (d - e > m) continue; d = Math.max(d, e); } out[n++] = o; } out.length = n; return d; }
  at(ops, x, y, z) { if (this.sym) x = Math.abs(x); let d = 1e9; for (let i = 0; i < ops.length; i++) { const o = ops[i], e = o.f(x, y, z), op = o.op; if (op === 'u') { const k = o.k, h = k - Math.abs(d - e); d = Math.min(d, e) - (h > 0 ? h * h * 0.25 / k : 0); } else if (op === 's') { const k = o.k, m = -e, h = k - Math.abs(d - m); d = Math.max(d, m) + (h > 0 ? h * h * 0.25 / k : 0); } else d = Math.max(d, e); } if (this.disp) d += this.disp[0] * noise3(x * this.disp[1], y * this.disp[1], z * this.disp[1], this.disp[2]); return d; }
  // how far this spot is inside each colour, in metres. The biggest wins, and where two are level the paint changes
  paint(x, y, z, w) { if (this.sym) x = Math.abs(x); w[0] = 9; w[1] = w[2] = w[3] = -9; let d = 1e9; for (const o of this.ops) { const e = o.f(x, y, z), k = o.k; let g;
    if (o.op === 'u') { g = (d - e) * 0.5; const h = k - Math.abs(d - e); d = Math.min(d, e) - (h > 0 ? h * h * 0.25 / k : 0); } else if (o.op === 's') { g = (k * 0.4 - e - d) * 0.5; const h = k - Math.abs(d + e); d = Math.max(d, -e) + (h > 0 ? h * h * 0.25 / k : 0); if (!o.slot) continue; } else if (o.op === 'i') { d = Math.max(d, e); continue; } else g = -e;
    for (let q = 0; q < 4; q++) if (q === o.slot) { if (g > w[q]) w[q] = g; } else if (-g < w[q]) w[q] = -g; } return w; }
  // res = cells along the longest side. fat = how far (in cells) to swell the shape while finding its skin: thin parts stay whole in a coarse mesh, and the skin still settles on the true surface
  mesh(res = 40, fat = 0) {
    const own = this.eval !== Sculpt.prototype.eval; if (own) this.at = (q, x, y, z) => this.eval(x, y, z); // clay with its own way of measuring keeps it
    const pad = 0.03 + (this.disp ? this.disp[0] : 0), lo = this.lo.map(v => v - pad), hi = this.hi.map(v => v + pad); const L = Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]); const s = L / res;
    for (let i = 0; i < 3; i++) { lo[i] -= s * 1.5; }
    const nx = Math.ceil((hi[0] - lo[0]) / s) + 3, ny = Math.ceil((hi[1] - lo[1]) / s) + 3, nz = Math.ceil((hi[2] - lo[2]) / s) + 3;
    const F = new Float32Array(nx * ny * nz).fill(1), B = 4, all = this.ops.filter(o => o.op !== 'paint'), many = !own && all.length > 3;
    for (let bz = 0; bz < nz; bz += B) for (let by = 0; by < ny; by += B) for (let bx = 0; bx < nx; bx += B) {
      const c = this.eval(lo[0] + (bx + 1.5) * s, lo[1] + (by + 1.5) * s, lo[2] + (bz + 1.5) * s); const skip = Math.abs(c) > s * 6; let L_ = all; if (!skip && many) { this.close(lo[0] + (bx + 1.5) * s, lo[1] + (by + 1.5) * s, lo[2] + (bz + 1.5) * s, s * 2.65, L_ = []); }
      for (let z = bz; z < Math.min(nz, bz + B); z++) for (let y = by; y < Math.min(ny, by + B); y++) for (let x = bx; x < Math.min(nx, bx + B); x++) F[x + nx * (y + ny * z)] = skip ? c : this.at(L_, lo[0] + x * s, lo[1] + y * s, lo[2] + z * s) - fat * s;
    }
    const idx = new Int32Array(nx * ny * nz).fill(-1), P = [], N = [], W = [], A = [], I = []; const pw = [0, 0, 0, 0], dyi = nx, dzi = nx * ny; const e = s * 0.35, e2 = s * 0.9, c = new Float64Array(8), nr = [], fr = [];
    for (let z = 0; z < nz - 1; z++) for (let y = 0; y < ny - 1; y++) for (let x = 0; x < nx - 1; x++) {
      const o = x + nx * (y + ny * z), n0 = F[o] < 0; if (n0 === F[o + 1] < 0 && n0 === F[o + dyi] < 0 && n0 === F[o + dyi + 1] < 0 && n0 === F[o + dzi] < 0 && n0 === F[o + dzi + 1] < 0 && n0 === F[o + dzi + dyi] < 0 && n0 === F[o + dzi + dyi + 1] < 0) continue; c[0] = F[o]; c[1] = F[o + 1]; c[2] = F[o + dyi]; c[3] = F[o + dyi + 1]; c[4] = F[o + dzi]; c[5] = F[o + dzi + 1]; c[6] = F[o + dzi + dyi]; c[7] = F[o + dzi + dyi + 1];
      let px = 0, py = 0, pz = 0, n = 0;
      for (let i = 0; i < 8; i++) for (let b = 1; b < 5; b *= 2) { const j = i | b; if (j === i) continue; if ((c[i] < 0) === (c[j] < 0)) continue; const t = c[i] / (c[i] - c[j]); px += (i & 1) + (b === 1 ? t : 0); py += ((i >> 1) & 1) + (b === 2 ? t : 0); pz += ((i >> 2) & 1) + (b === 4 ? t : 0); n++; }
      let wx = lo[0] + (x + px / n) * s, wy = lo[1] + (y + py / n) * s, wz = lo[2] + (z + pz / n) * s;
      if (many) { this.close(wx, wy, wz, s * 2.2, nr); this.close(wx, wy, wz, L * 0.14 + s * 1.2, fr); } const Q = many ? nr : all, Q2 = many ? fr : all; let gx = 0, gy = 0, gz = 0, gl = 0, d0 = 0; for (let it = 0; it < 2; it++) { d0 = this.at(Q, wx, wy, wz); gx = this.at(Q, wx + e, wy, wz) - this.at(Q, wx - e, wy, wz); gy = this.at(Q, wx, wy + e, wz) - this.at(Q, wx, wy - e, wz); gz = this.at(Q, wx, wy, wz + e) - this.at(Q, wx, wy, wz - e); gl = len3(gx, gy, gz) || 1; gx /= gl; gy /= gl; gz /= gl; if (it === 0) { const mv = Math.max(-s * 0.5, Math.min(s * 0.5, d0)); wx -= gx * mv; wy -= gy * mv; wz -= gz * mv; } }
      this.paint(wx - gx * e * 0.5, wy - gy * e * 0.5, wz - gz * e * 0.5, pw); const top = Math.max(pw[0], pw[1], pw[2], pw[3]), pk = 0.25 / s;
      let ao = 0; const u = L * 0.035; for (let i = 1; i <= 4; i++) { const r = u * i; ao += Math.max(0, r - this.at(Q2, wx + gx * r, wy + gy * r, wz + gz * r)) / r * (1.1 - i * 0.2); }
      const lap = (this.at(Q, wx + e2, wy, wz) + this.at(Q, wx - e2, wy, wz) + this.at(Q, wx, wy + e2, wz) + this.at(Q, wx, wy - e2, wz) + this.at(Q, wx, wy, wz + e2) + this.at(Q, wx, wy, wz - e2) - 6 * d0) / e2;
      idx[o] = P.length / 3; P.push(wx, wy, wz); N.push(gx, gy, gz); for (let i = 0; i < 4; i++) W.push(Math.max(0, 1 + (pw[i] - top) * pk)); A.push(Math.max(0, 1 - ao * 0.55), Math.max(0, Math.min(1, (lap - 0.15) * 1.1)));
    }
    const q = (a, b, c, d, f) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (f) I.push(a, b, c, a, c, d); else I.push(a, c, b, a, d, c); };
    for (let z = 1; z < nz - 1; z++) for (let y = 1; y < ny - 1; y++) for (let x = 1; x < nx - 1; x++) { const o = x + nx * (y + ny * z), a = F[o] < 0;
      if (a !== F[o + 1] < 0) q(idx[o - dyi - dzi], idx[o - dzi], idx[o], idx[o - dyi], a);
      if (a !== F[o + dyi] < 0) q(idx[o - 1 - dzi], idx[o - 1], idx[o], idx[o - dzi], a);
      if (a !== F[o + dzi] < 0) q(idx[o - 1 - dyi], idx[o - dyi], idx[o], idx[o - 1], a); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(N), 3)); g.setAttribute('slotW', new THREE.BufferAttribute(new Float32Array(W), 4)); g.setAttribute('ao', new THREE.BufferAttribute(new Float32Array(A), 2)); g.setIndex(I); g.computeBoundingBox(); g.computeBoundingSphere(); return g;
  }
}
export const sculpt = () => new Sculpt();
