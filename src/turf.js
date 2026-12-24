// Grass and flowers. The same square of blades is laid round the camera over and over, a wide one of 88 metres and a tight one of 30.
// It is cut into small beds of equally many blades, and only the beds the eye can see are sent to be drawn: about a third of them.
import * as THREE from 'three';
import { Rng } from './util.js';

const SETS = [[88, 11, 43, 1], [30, 5, 14.6, 5]]; // how wide a square, beds to a side, how far off its last blade is drawn, how many helpings to a bed
const BEDS = SETS.reduce((a, [, n, , k]) => a + n * n * k, 0), MOST = 64, box = new THREE.Box3();
// what the painter of a blade needs to find it: which bed is the so-and-so-manieth in sight, and which blade in it
export const BLADE = `uniform highp sampler2D uBl; uniform vec4 uBed[${MOST}]; uniform ivec2 uIn; void blade(out vec2 aO,out vec4 aR,out float nr){ int e=gl_InstanceID/uIn.y,j=gl_InstanceID-e*uIn.y,k=(int(uBed[e>>2][e&3]+.5)*uIn.x+j)*2; vec4 a=texelFetch(uBl,ivec2(k&1023,k>>10),0); aO=a.xy; nr=a.z; aR=texelFetch(uBl,ivec2((k+1)&1023,k>>10),0); } `;

export class Turf {
  // cnt: blades in all; hs, n, size: the heights of the land
  constructor(cnt, hs, n, size) { const K = this.K = Math.max(8, Math.round(cnt / BEDS)), r = new Rng(5), rows = Math.ceil(BEDS * K * 2 / 1024), D = new Float32Array(1024 * rows * 4); let o = 0; this.beds = [];
    SETS.forEach(([S, m, far, k], z) => { for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) { this.beds.push([i / m * S, j / m * S, S / m, S, far, this.beds.length ? this.beds.at(-1)[5] + this.beds.at(-1)[6] : 0, k]); for (let b = 0; b < K * k; b++, o += 8) { D[o] = (i + r.f()) / m; D[o + 1] = (j + r.f()) / m; D[o + 2] = z; for (let q = 4; q < 8; q++) D[o + q] = r.f(); } } });
    this.tex = new THREE.DataTexture(D, 1024, rows, THREE.RGBAFormat, THREE.FloatType); this.tex.needsUpdate = true; this.list = new Float32Array(MOST * 4); this.n = 0; this.fr = null; this.all = [];
    // how low and how high the land goes in every 8 metres
    const st = 4, w = this.w = n / st, L = this.lo = new Float32Array(w * w), H = this.hi = new Float32Array(w * w); this.k = w / size; for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) { let a = 1e9, b = -1e9; for (let y = 0; y <= st; y++) for (let x = 0; x <= st; x++) { const h = hs[(i * st + x) + (j * st + y) * (n + 1)]; if (h < a) a = h; if (h > b) b = h; } L[i + j * w] = a; H[i + j * w] = b; } }
  // one more thing that grows in these beds. part: how many of the blades it takes
  mesh(geo, mat, part = 1) { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', geo.p); g.setIndex(geo.i); g.instanceCount = 0; const q = { value: new THREE.Vector2(this.K, 1) }; mat.uniforms.uBl = { value: this.tex }; mat.uniforms.uBed = { value: this.list }; mat.uniforms.uIn = q; const m = new THREE.Mesh(g, mat); m.turf = { thin: 1 }; m.batch = { look: (fr, cam) => { this.see(fr, cam); const k = m.turf.thin * part, a = k > 0 ? Math.max(1, Math.round(this.K * k)) : 0; q.value.y = a || 1; g.instanceCount = this.n * a; m.visible = this.n * a > 0; } }; return m; }
  // the beds in sight from here
  see(fr, cam) { const e = fr.planes, s = e[0].constant + e[1].constant * 3 + e[2].constant * 7 + e[4].constant * 11 + cam.x * 13 + cam.z * 17; if (s === this.was) return; this.was = s; const L = this.list; let n = 0; for (const [bx, bz, w, S, far, id, k] of this.beds) { const x = bx + Math.floor((cam.x - bx) / S + 0.5) * S, z = bz + Math.floor((cam.z - bz) / S + 0.5) * S; let on = this.in(fr, cam, x, z, w, far); /* a bed on the seam lies partly at the other side */ const cx = x + w > cam.x + S / 2, cz = z + w > cam.z + S / 2; if (!on && cx) on = this.in(fr, cam, x - S, z, w, far); if (!on && cz) on = this.in(fr, cam, x, z - S, w, far); if (!on && cx && cz) on = this.in(fr, cam, x - S, z - S, w, far); if (on) for (let i = 0; i < k && n < MOST * 4; i++) L[n++] = id + i; } this.n = n; }
  in(fr, cam, x, z, w, far) { const dx = Math.max(x - cam.x, 0, cam.x - x - w), dz = Math.max(z - cam.z, 0, cam.z - z - w); if (dx * dx + dz * dz > (far + 1) * (far + 1)) return false; const W = this.w, c = (v) => Math.max(0, Math.min(W - 1, Math.floor(v * this.k + W / 2))), i1 = c(x + w + 1), j1 = c(z + w + 1); let lo = 1e9, hi = -1e9; for (let j = c(z - 1); j <= j1; j++) for (let i = c(x - 1); i <= i1; i++) { const o = i + j * W; if (this.lo[o] < lo) lo = this.lo[o]; if (this.hi[o] > hi) hi = this.hi[o]; } box.min.set(x - 1.4, lo - 4, z - 1.4); box.max.set(x + w + 1.4, hi + 3, z + w + 1.4); return fr.intersectsBox(box); }
  dispose() { this.tex.dispose(); }
}
