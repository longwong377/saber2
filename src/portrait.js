// A picture of anything that walks, taken of the thing itself: it is stood up out of sight, posed by its own hand, drawn into the studio and taken away again.
import * as THREE from 'three';
import { v3 } from './util.js';
import { TAP, M } from './models.js';
import { palTex, pal } from './gfx.js';
import { studio } from './studio.js';
import { TYPES } from './fighters.js';
import { Kin, newKin } from './kin.js';
import { showRig } from './machines.js';
const kept = new Map(), q = []; let busy = 0;
const quiet = new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : quiet, apply: () => quiet, set: () => true });
// everything this thing is made of, in the pose it stands in
function still(app, make, turn, steps = 26) {
  const g = app.g, out = [], keep = { fx: g.fx, au: g.au, foesOf: g.foesOf, net: g.net, shake: g.shake }, n = { f: g.fighters.length, a: g.actors.length, k: g.kin.length }, li = app.gfx.lights.length, cam = app.gfx.cull; let f = null;
  g.fx = quiet; g.au = quiet; g.net = null; g.foesOf = () => []; app.gfx.cull = () => true; const rnd = Math.random; let s = 7; Math.random = () => (s = (s * 16807) % 2147483647) / 2147483647;
  try { f = make(g); f.yaw = turn; f.cd = 0; if (f.dir) f.dir.set(Math.sin(turn), 0, Math.cos(turn)); for (let i = 0; i < steps && f.update; i++) { f.yaw = turn; f.cd = 0; f.update(1 / 40); } f.flash = 0; f.fl = 0; f.fz = 0; f.dz = 0; TAP.on = (m, e, row) => { if (m.geo?.attributes.slotW) out.push({ g: m.geo, m: new THREE.Matrix4().fromArray(e), row }); }; f.draw(); if (f.cloak?.mesh) { const c = f.cloak.mesh.geometry; out.push({ g: c.clone(), row: f.row, cloth: 1, own: 1 }); } if (f.sail?.mesh) out.push({ g: f.sail.mesh.geometry.clone(), row: f.sail.mat.uniforms.uP.value.x, cloth: 1, own: 1 }); } finally {
    TAP.on = null; Math.random = rnd; Object.assign(g, keep); delete app.gfx.cull; if (app.gfx.cull !== cam) app.gfx.cull = cam; app.gfx.lights.length = li; g.fighters.length = n.f; g.actors.length = n.a; g.kin.length = n.k; try { if (f) { f.dead = true; f.dispose?.(); f.clear?.(); } } catch { /* it was never whole */ } g.actors.length = n.a; }
  return out; }
// how wide and tall it looks from this side, measured on its own points
function frame(items, F, R, U) { const p = v3(); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9; for (const it of items) { const A = it.g.attributes.position, st = Math.max(1, A.count / 260 | 0); for (let i = 0; i < A.count; i += st) { p.fromBufferAttribute(A, i); if (it.m) p.applyMatrix4(it.m); const x = p.dot(R), y = p.dot(U), z = p.dot(F); if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; } } return { x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: (z0 + z1) / 2, r: Math.max(x1 - x0, y1 - y0) / 2, h: y1 - y0, top: y1, d: (z1 - z0) / 2 }; }
// kind: a name in TYPES, 'kin:slab' for a beast, or { rv } for one of the Hollow. face: closer in, for a small round picture
export function portrait(app, kind, { size = 132, a = 0.55, up = 0.12, face = 0, elite = 0 } = {}) {
  const id = (typeof kind === 'string' ? kind : 'rv' + (kind.rv.id ?? kind.rv.n)) + size + face + '.' + elite; const had = kept.get(id); if (had) return had; const g = app.g; const X = 0, Z = 0; let l;
  if (typeof kind === 'string' && kind.startsWith('kin:')) l = still(app, (g) => new Kin(g, g.P, newKin(kind.slice(4)), { x: X, z: Z, yaw: 0 }), 0, 12);
  else if (typeof kind === 'string' && kind.startsWith('rig:')) l = still(app, (g) => showRig(g, kind.slice(4)), 0, 30);
  else { const k = kind.rv ? 'rival' : kind; l = still(app, () => g.spawn(k, X, Z, { quiet: true, yaw: 0, team: 1, elite, rv: kind.rv }), 0, TYPES[k].giant || TYPES[k].boss ? 40 : 26); }
  if (!l.length) return null; palTex.needsUpdate = true; const F = v3(-Math.sin(a), -up, -Math.cos(a)).normalize(), Rt = v3().crossVectors(F, v3(0, 1, 0)).normalize(), U = v3().crossVectors(Rt, F), b = frame(l, F, Rt, U); let R = b.r; if (face) { R = Math.min(R, 0.42); b.y = b.top - R * 0.92; } const c = v3().addScaledVector(Rt, b.x).addScaledVector(U, b.y).addScaledVector(F, b.z), D = R * 1.08 / Math.tan(24 * 0.00873) + b.d; const cv = studio(app.gfx).shot(l, c.clone().addScaledVector(F, -D), c, { fov: 24, size }); for (const it of l) if (it.own) it.g.dispose(); kept.set(id, cv); return cv; }
// put a picture in an element when there is time for it, one a frame, so a page of forty opens at once
export function hang(app, box, kind, o) { const w = () => { if (!box.isConnected) return; let c = null; try { c = typeof kind === 'function' ? kind() : portrait(app, kind, o); } catch (e) { console.warn('no portrait of', kind, e); } if (!c) return; const i = new Image(); i.alt = ''; i.src = c.toDataURL(); box.prepend(i); }; q.push(w); if (!busy) { busy = 1; const go = () => { const f = q.shift(); if (!f) { busy = 0; return; } f(); requestAnimationFrame(go); }; requestAnimationFrame(go); } }

// a small thing on its own: a relic, turned a little so that it has a side
export function trinket(app, id, size = 200) { const k = 'rel_' + id; if (kept.has(k)) return kept.get(k); const m = M['r' + id[0].toUpperCase() + id.slice(1)], g = m.g || m.geo; if (!g.boundingBox) g.computeBoundingBox(); const b = g.boundingBox, c = b.getCenter(v3()), R = b.getSize(v3()).length() / 2; const e = v3(Math.sin(0.55), 0.42, Math.cos(0.55)).normalize().multiplyScalar(R * 0.87 / Math.sin(24 * 0.00873)).add(c); const cv = studio(app.gfx).shot([{ g, row: pal('rl_' + id) }], e, c, { fov: 24, size }); kept.set(k, cv); return cv; }
