// Puts the small things down: a few great clusters with bare ground between them, thick in the middle and thin at the edge. Nothing here is drawn unless you are near it.
import { v3, M4, Q4, Rng, hashStr, UP } from './util.js';
import { M } from './models.js';
import { palette } from './gfx.js';
const _p = v3(), _s = v3(), _n = v3(), _q = new Q4(), _t = new Q4();
const BONE = [0xeadcc4, 0xb8948a, 0x5a3a44, 0xffffff], ICE = 'plain plain plain plain';
const LOOK = {
  dBones: [BONE], dCage: [BONE], dHead: [[0xeee0c8, 0x9a7468, 0x4a2c38, 0xffffff]], dWort: [[0xb83a48, 0xe8705a, 0x7a2438, 0xe8705a], 'leaf leaf leaf leaf'], dCrust: [[0xfaf4f0, 0xe0a8a0, 0x5a3a44, 0xffffff], 'stone stone stone stone'], dCairn: [[0xd8c4b8, 0xf0b060, 0x6a4a40, 0xc8443c], 'stone leaf wood leaf'],
  dRidge: [[0x9adfe4, 0xf4fcff, 0x4a78a0, 0xf4fcff], ICE], dChips: [[0xa8e4ea, 0xf0b0d8, 0x4a78a0, 0xf4fcff], ICE], dKelp: [[0x2f8a86, 0xc8608c, 0x24506a, 0xf0a0b0], 'leaf leaf leaf leaf'], dShoal: [[0xffae6a, 0xffe2a8, 0x20182c, 0xc8f0f4], ICE], dBow: [[0x7a4a3c, 0xb07a54, 0x2c2030, 0xc8f0f4], 'wood wood wood plain'], dMast: [[0x6a4438, 0xe8d4c4, 0x3a2830, 0xd8f4f8], 'wood leaf wood plain'],
};
// each cluster: one thing you see from far off, some of the middling, and the crumbs. [model, how many at least, at most, how far out, size, size, sunk]
const PLAN = {
  ribs: { n: 13, big: [['dCage', 1, 1.5], ['dCairn', 1, 1.25], ['dCage', 0.75, 1.05], ['dHead', 1.9, 2.5]], mid: [['dHead', 0, 2, 3.4, 0.8, 1.25, 0.08], ['dBones', 2, 4, 4.2, 0.8, 1.4, 0.03], ['dCrust', 2, 4, 5.5, 0.8, 1.5, 0.04]], low: [['dWort', 7, 13, 6.5, 0.7, 1.5, 0.02], ['dBones', 1, 2, 7, 0.5, 0.8, 0.02]], edge: ['dWort', 'dWort', 'dCrust', 'dBones'] },
  glass: { n: 13, big: [['dBow', 1, 1.35], ['dMast', 0.95, 1.2], ['dRidge', 1.1, 1.7], ['dShoal', 1.1, 1.5]], mid: [['dRidge', 1, 2, 5.2, 0.5, 0.95, 0.1], ['dChips', 2, 5, 4.6, 0.9, 1.7, 0.03]], low: [['dKelp', 5, 9, 6, 0.7, 1.35, 0.02], ['dChips', 3, 6, 7, 0.5, 0.9, 0.02]], edge: ['dChips', 'dKelp', 'dChips'] },
};
export function dressLand(w) { const P = PLAN[w.key]; if (!P || w.t.camp) return null; return new Dress(w, P); }
class Dress {
  constructor(w, P) { this.w = w; this.at = []; this.cl = []; this.count = 0; this.row = {}; const r = new Rng(hashStr('dress' + w.key + w.seed)); this.names = new Set();
    const clear = (x, z, R) => w.spots.every(s => Math.hypot(s[0] - x, s[1] - z) > s[2] * 0.8 + R) && w.wet(x, z) <= 0.05 && w.Nrm(x, z, _n).y > 0.93; const old = w.statics.filter(s => s.fr > 0.45 && s.r < 16);
    // the clusters stand well apart, the first of them where you start
    for (let i = 0, tries = 0; i < P.n && tries < 700; tries++) { const near = i < 5, a = r.r(0, 6.283), d = near ? r.r(13, 36) : r.r(34, 104), x = Math.cos(a) * d, z = Math.sin(a) * d; if (d > w.rim - 12 || !clear(x, z, 2.6) || this.at.some(q => Math.hypot(q[0] - x, q[1] - z) < (near ? 17 : 25))) continue; const [n, s0, s1] = P.big[i % P.big.length], s = r.r(s0, s1), yaw = r.r(0, 6.28), c = this._open(x, z); this.at.push([x, z]); this._row(n); const y = w.H(x, z); if (DEEP[n]) { w.row[n] = this.row[n]; w.addStatic(n, x, y - DEEP[n] * s, z, yaw, s, r.r(-0.05, 0.05)); w.spots.push([x, z, 2.6 * s]); } else this._lay(c, r, n, x, z, s, 0.12);
      // it all drifted up against the big one from the same side
      const wind = r.r(0, 6.283); for (const [n, lo, hi, R, a0, a1, sink] of [...P.mid, ...P.low]) for (let k = lo + r.i(hi - lo + 1); k > 0; k--) { const b = wind + r.r(-1, 1) * r.r(0.4, 3.1), q = 1.5 * s + (R - 1) * r.f() ** 1.35; this._lay(c, r, n, x + Math.cos(b) * q, z + Math.sin(b) * q, r.r(a0, a1), sink); } i++; }
    // and a little at the feet of what was here already
    for (const st of old) { if (r.chance(0.4)) continue; const c = this._open(st.x, st.z), n0 = 2 + r.i(4), b0 = r.r(0, 6.283); for (let i = 0; i < n0; i++) { const f = r.pick(st.feet), b = b0 + r.r(-0.9, 0.9), d = f[2] + r.r(0.1, 1.5); this._lay(c, r, r.pick(P.edge), f[0] + Math.cos(b) * d, f[1] + Math.sin(b) * d, r.r(0.6, 1.15), 0.03); } } }
  _open(x, z) { const c = { x, z, y: this.w.H(x, z), l: [], r: 2 }; this.cl.push(c); return c; }
  _row(n) { return this.row[n] ??= palette('t_' + n, LOOK[n][0], LOOK[n][1] || 'stone stone stone stone'); }
  // lie along the ground, not through it
  _lay(c, r, n, x, z, s, sink) { const w = this.w; const yaw = r.r(0, 6.28); if (w.wet(x, z) > 0.04 || Math.hypot(x, z) > w.rim - 3 || Math.hypot(x, z) < 5) return; w.Nrm(x, z, _n); if (_n.y < 0.86) return; for (const f of w.grid.get(Math.floor(x / 8) * 1000 + Math.floor(z / 8)) || []) if (Math.hypot(f[0] - x, f[1] - z) < f[2] * 0.85) return; _t.setFromUnitVectors(UP, _n); _q.setFromAxisAngle(UP, yaw).premultiply(_t); const e = new M4().compose(_p.set(x, w.H(x, z) - sink * s, z), _q, _s.set(s, s, s)).elements.slice(); c.l.push({ n, e, x, z, s, fine: SMALL[n] ? 6 : 8.5, far: (SMALL[n] ? 17 : 26) + 20 * s, row: this._row(n) }); c.r = Math.max(c.r, Math.hypot(x - c.x, z - c.z) + 1.5 * s); this.count++; }
  draw(cam) { if (this.off) return; const g = this.w.gfx, low = g.bare ? 0.36 : g.quality === 'low' ? 0.55 : g.quality === 'medium' ? 0.8 : 1; for (const c of this.cl) { const D = Math.hypot(c.x - cam.x, c.z - cam.z) - c.r; if (D > 78 * low || !c.l.length || !g.cull(c.x, c.y + 0.5, c.z, c.r + 1.5)) continue; for (const o of c.l) { const d = Math.hypot(o.x - cam.x, o.z - cam.z); if (d > o.far * low) continue; const e = o.e, k = (o.far * low - d) / 5; if (k < 1) { _m.fromArray(e); const f = Math.max(0.05, k); for (let i = 0; i < 11; i++) _m.elements[i] *= f; M[o.n].draw(_m.elements, 1, o.row, 0, 0, 0); } else M[o.n].draw(e, d > o.fine ? 1 : 0, o.row, 0, 0, 0); } } }
}
const _m = new M4(), DEEP = { dCage: 0.1, dCairn: 0.06, dRidge: 0.14, dShoal: 0.04, dBow: 0.14, dMast: 0.1 }, SMALL = { dWort: 1, dChips: 1, dBones: 1, dKelp: 1 };
