// The Camp is full of things that never move: tents, poles, ropes, sacks, bowls, stepping stones. Each kind was drawn on its own, near and far and once more for every shadow map.
// Here the ground is cut in squares and everything standing in one square is sewn into one. It still picks the full or the plain shape for every single thing,
// just as before, and only writes the list of triangles anew when somebody has come near enough for one to change.
import * as THREE from 'three';
import { v3 } from './util.js';
import { solidMat, NEAR } from './gfx.js';
import { M, has } from './models.js';

const SIDE = 26, NAMES = ['position', 'normal', 'slotW', 'ao'], ball = new THREE.Sphere();
const made = (n) => { const d = Object.getOwnPropertyDescriptor(M, n); return d && !d.get ? d.value : null; };

class Square {
  constructor(own, k) { this.own = own; this.kiln = k; this.list = []; this.vis = false; this.wait = 0; this.p = v3(); this.rad = 0; }
  // sizes first: the shadow list can then stop where the small things begin
  sew() { const L = this.list, gfx = this.own.gfx; let nv = 0, ni = 0, nl = 0; const box = new THREE.Box3(), geos = new Map(); L.sort((a, b) => b.big - a.big);
    for (const q of L) { const m = made(q.n), one = (g) => { const o = nv, I = g.index.array, ix = new Uint32Array(I.length); for (let i = 0; i < I.length; i++) ix[i] = I[i] + o; nv += g.attributes.position.count; geos.set(o, [g, q.id]); return ix; }; q.lo = one(m.lo); q.hi = m.lo === m.geo ? q.lo : one(m.geo); ni += q.hi.length > q.lo.length ? q.hi.length : q.lo.length; nl += q.lo.length; ball.copy(m.geo.boundingSphere).applyMatrix4(q.m); q.x = ball.center.x; q.y = ball.center.y; q.z = ball.center.z; box.expandByPoint(v3(ball.center.x - ball.radius, ball.center.y - ball.radius, ball.center.z - ball.radius)); box.expandByPoint(v3(ball.center.x + ball.radius, ball.center.y + ball.radius, ball.center.z + ball.radius)); q.now = -1; }
    box.getCenter(this.p); this.rad = box.max.distanceTo(this.p); const g = this.geo = new THREE.BufferGeometry(), s = this.sg = new THREE.BufferGeometry(), B = new Uint16Array(nv);
    for (const k of NAMES) { const z = L[0] && made(L[0].n).geo.attributes[k].itemSize, A = new Float32Array(nv * z); for (const [o, [src, id]] of geos) { const a = src.attributes[k]; if (a.itemSize === z) A.set(a.array.length === a.count * z ? a.array : a.array.subarray(0, a.count * z), o * z); if (k === 'ao') B.fill(id, o, o + a.count); } const at = new THREE.BufferAttribute(A, z); g.setAttribute(k, at); s.setAttribute(k, at); }
    const b = new THREE.BufferAttribute(B, 1); g.setAttribute('aB', b); s.setAttribute('aB', b); g.setIndex(new THREE.BufferAttribute(new Uint32Array(ni), 1)); s.setIndex(new THREE.BufferAttribute(new Uint32Array(nl), 1)); for (const x of [g, s]) { x.index.setUsage(THREE.DynamicDrawUsage); x.boundingSphere = new THREE.Sphere(this.p, this.rad); }
    const m = this.own.mat(this.kiln); this.mesh = new THREE.Mesh(g, m); this.sh = new THREE.Mesh(s, m.depth); for (const o of [this.mesh, this.sh]) { o.frustumCulled = o.matrixAutoUpdate = o.matrixWorldAutoUpdate = false; } this.mesh.batch = { look: (fr) => { this.mesh.visible = this.n > 0 && fr.intersectsSphere(ball.set(this.p, this.rad)); } }; this.sh.batch = this; this.cuts = new Uint32Array(L.length); gfx.scene.add(this.mesh); gfx.shadowScene.add(this.sh); this.up = true; }
  // which shape for each thing from here: 0 none, 1 the full one, 2 the plain one, 3 it is behind your back and only throws a shadow. Things well outside the picture
  // are taken in already, so that turning round does not write the list anew at every step.
  // Says 2 when something has to change now, 1 when it can wait
  pick(cx, cy, cz) { let ch = 0; const L = this.list, G = this.own.gfx; for (let i = 0; i < L.length; i++) { const q = L[i], l = q.gone ? 0 : q.pick(cx, cy, cz), now = q.now; q.want = l && !G.cull(q.x, q.y, q.z, q.big + 4) ? 3 : l; if (q.want === now) continue; if (q.gone || l && l !== now && (now !== 1) && G.cull(q.x, q.y, q.z, q.big + 1.5)) ch = 2; else if (!ch) ch = 1; } return ch; }
  write() { const I = this.geo.index, S = this.sg.index; let n = 0, k = 0; for (let i = 0; i < this.list.length; i++) { const q = this.list[i]; q.now = q.want; if (q.now) { if (q.now < 3) { const a = q.now === 1 ? q.hi : q.lo; I.array.set(a, n); n += a.length; } S.array.set(q.lo, k); k += q.lo.length; } this.cuts[i] = k; } for (const [x, c] of [[I, n], [S, k]]) { x.clearUpdateRanges(); x.addUpdateRange(0, c); x.needsUpdate = true; } this.n = n; this.geo.setDrawRange(0, n); this.wait = 40; }
  cast(m, ext, cut) { const p = this.p, R = this.rad + ext + 1, N = ext > 30 && NEAR.on ? NEAR.m : null; let k = 0; if (ext > 30) cut *= 2; /* a bowl thirty metres off throws a shadow of three dots */ /* wholly inside the near map: the far one does without */ if (N && Math.abs(N[0] * p.x + N[4] * p.y + N[8] * p.z + N[12]) < NEAR.r - this.rad && Math.abs(N[1] * p.x + N[5] * p.y + N[9] * p.z + N[13]) < NEAR.r - this.rad) k = 0; else if (Math.abs(m[0] * p.x + m[4] * p.y + m[8] * p.z + m[12]) < R && Math.abs(m[1] * p.x + m[5] * p.y + m[9] * p.z + m[13]) < R) { const L = this.list; let i = L.length; while (i > 0 && L[i - 1].big < cut) i--; k = i ? this.cuts[i - 1] : 0; } this.sg.setDrawRange(0, k); this.sh.visible = k > 0; }
  dispose() { if (!this.up) return; this.up = false; this.own.gfx.scene.remove(this.mesh); this.own.gfx.shadowScene.remove(this.sh); this.geo.dispose(); this.sg.dispose(); }
}

export class Standstill {
  constructor(gfx) { this.gfx = gfx; this.all = []; this.sq = new Map(); this.m = {}; this.i = 0; this.ok = gfx.quality !== 'low'; }
  // m: where it stands, pick(cx, cy, cz): which shape from here. The thing is told `sewn` once it is drawn here
  add(e, n, m, row, pick) { if (!this.ok) return; this.all.push({ e, n, m, row, pick, x: 0.5, y: 0.5, z: 0.5, id: 0, big: 0, want: 0, now: -1, gone: 0, at: m.elements.slice() }); }
  mat(k) { return this.m[k] ||= (() => { const m = solidMat({ inst: false, kiln: k, still: true }); m.uniforms.tB = { value: this.tex }; return m; })(); }
  sort() { const n = this.all.length, D = new Float32Array(Math.max(1, n) * 16); this.all.forEach((q, i) => { q.id = i; const e = q.at, o = i * 16; D[o] = e[0]; D[o + 1] = e[4]; D[o + 2] = e[8]; D[o + 3] = e[12]; D[o + 4] = e[1]; D[o + 5] = e[5]; D[o + 6] = e[9]; D[o + 7] = e[13]; D[o + 8] = e[2]; D[o + 9] = e[6]; D[o + 10] = e[10]; D[o + 11] = e[14]; D[o + 12] = q.row; const k = Math.floor(e[12] / SIDE) * 1000 + Math.floor(e[14] / SIDE); (this.sq.get(k) || this.sq.set(k, []).get(k)).push(q); }); this.tex = new THREE.DataTexture(D, 4, Math.max(1, n), THREE.RGBAFormat, THREE.FloatType); this.tex.needsUpdate = true; this.todo = [...this.sq.values()]; this.sq = []; }
  // one square is sewn a frame, and only when every shape in it has been cut already
  update(cam) { if (!this.ok || !this.all.length) return; if (!this.todo) this.sort(); const cx = cam.x, cy = cam.y, cz = cam.z;
    if (this.todo.length) { const j = this.i++ % this.todo.length, l = this.todo[j]; let all = true, busy = false; for (const q of l) if (!made(q.n)) { all = false; if (!busy && has(q.n)) { busy = true; void M[q.n]; } } if (all) { this.todo.splice(j, 1); const by = {}; for (const q of l) { const m = made(q.n), a = q.at, g = Math.max(Math.abs(a[0]) + Math.abs(a[1]) + Math.abs(a[2]), Math.abs(a[4]) + Math.abs(a[5]) + Math.abs(a[6]), Math.abs(a[8]) + Math.abs(a[9]) + Math.abs(a[10])); q.big = m.r * g; (by[m.kiln] ||= new Square(this, m.kiln)).list.push(q); } for (const k in by) { const s = by[k]; s.sew(); s.pick(cx, cy, cz); s.write(); for (const q of s.list) q.e.sewn = q; this.sq.push(s); } } }
    let left = 1; for (const s of this.sq) { if (s.wait > 0) s.wait--; const c = s.pick(cx, cy, cz); if (c === 2) s.write(); else if (c && left && s.wait < 1) { s.write(); left--; } }
    // should one of them be moved after all, it goes back to being drawn alone
    const q = this.all[this.i++ % this.all.length], a = q.at, b = q.m.elements; if (!q.gone) for (let i = 0; i < 16; i++) if (a[i] !== b[i]) { q.gone = 1; q.e.sewn = null; q.e.loose = 1; break; } }
  dispose() { for (const s of this.sq) s.dispose?.(); this.sq = []; this.todo = []; this.all = []; this.tex?.dispose(); for (const k in this.m) { this.m[k].dispose(); this.m[k].depth.dispose(); } }
}

// every flag and awning of the place in one go: each is still worked out on its own, then all are written into one list
export class Sails {
  constructor(gfx, list) { this.gfx = gfx; this.l = list; if (!list.length) return; let nv = 0, ni = 0; for (const c of list) { nv += c.n; ni += c.g.index.count; } const g = this.geo = new THREE.BufferGeometry(), P = this.P = new Float32Array(nv * 3), N = this.N = new Float32Array(nv * 3), W = new Float32Array(nv * 4), A = new Float32Array(nv * 2), B = new Uint8Array(nv), I = new Uint16Array(ni), D = new Float32Array(list.length * 16); let v = 0, i = 0;
    list.forEach((c, k) => { W.set(c.g.attributes.slotW.array, v * 4); A.set(c.g.attributes.ao.array, v * 2); B.fill(k, v, v + c.n); for (const x of c.g.index.array) I[i++] = x + v; v += c.n; D[k * 16] = D[k * 16 + 5] = D[k * 16 + 10] = 1; D[k * 16 + 12] = c.mat.uniforms.uP.value.x; gfx.scene.remove(c.mesh); gfx.shadowScene.remove(c.sh); });
    for (const [k, a, z] of [['position', P, 3], ['normal', N, 3], ['slotW', W, 4], ['ao', A, 2], ['aB', B, 1]]) g.setAttribute(k, new THREE.BufferAttribute(a, z)); g.setIndex(new THREE.BufferAttribute(I, 1)); g.attributes.position.setUsage(THREE.DynamicDrawUsage); g.attributes.normal.setUsage(THREE.DynamicDrawUsage); g.boundingSphere = new THREE.Sphere(undefined, 1e4);
    this.tex = new THREE.DataTexture(D, 4, list.length, THREE.RGBAFormat, THREE.FloatType); this.tex.needsUpdate = true; const m = this.mat = solidMat({ inst: false, cloth: true, still: true }); m.uniforms.tB = { value: this.tex }; this.mesh = new THREE.Mesh(g, m); this.sh = new THREE.Mesh(g, m.depth); this.mesh.frustumCulled = this.sh.frustumCulled = false; gfx.scene.add(this.mesh); gfx.shadowScene.add(this.sh); }
  fill() { if (!this.geo) return; let o = 0; for (const c of this.l) { this.P.set(c.pos.array, o); this.N.set(c.nor.array, o); o += c.n * 3; } this.geo.attributes.position.needsUpdate = this.geo.attributes.normal.needsUpdate = true; }
  dispose() { if (!this.geo) return; this.gfx.scene.remove(this.mesh); this.gfx.shadowScene.remove(this.sh); this.geo.dispose(); this.tex.dispose(); this.mat.dispose(); this.mat.depth.dispose(); this.geo = null; }
}
