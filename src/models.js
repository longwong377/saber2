// Every shape in the game, sculpted from distance fields: by helper threads while the title is up, and kept in the browser.
import { FOE_PALS } from './foekit.js';
import { CAMP_PALS } from './campkit.js';
import { REL_PALS } from './relickit.js';
import { RIG_PALS } from './rigkit.js';
import * as THREE from 'three';
import { Rng, v3, hashStr } from './util.js';
import { Batch, solidMat, palette } from './gfx.js';
import { S, SPEC, fat, lazy } from './sculpts.js';
import { bench, benchUp } from './bench.js';
export { SPEC };

function canopy(seed, blobs, card, up = 0.35) { // leaf cards around blobs, shaded as one soft mass
  const r = new Rng(seed), P = [], N = [], W = [], A = [], U = [], I = []; for (const [bx, by, bz, br, n] of blobs) for (let i = 0; i < n; i++) { const u = r.r(-0.75, 1), a = r.r(0, 6.283), q = Math.sqrt(Math.max(0, 1 - u * u)); const d = v3(Math.cos(a) * q, u, Math.sin(a) * q); const c = v3(bx, by, bz).addScaledVector(d, br * r.r(0.6, 1)); const t = v3(r.r(-1, 1), r.r(-0.5, 0.5), r.r(-1, 1)).cross(d).normalize(), b = v3().crossVectors(d, t).addScaledVector(d, r.r(-0.6, 0.6)).normalize(); const nn = d.clone().addScaledVector(v3(0, 1, 0), up).normalize(), s = card * r.r(0.7, 1.25), o = P.length / 3; const slot = d.y > 0.35 && r.chance(0.6) ? 1 : 0; for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { P.push(c.x + (t.x * x + b.x * y) * s, c.y + (t.y * x + b.y * y) * s, c.z + (t.z * x + b.z * y) * s); N.push(nn.x, nn.y, nn.z); W.push(slot ? 0 : 1, slot, 0, 0); A.push(0.45 + 0.55 * Math.max(0, d.y * 0.5 + 0.5), 0); U.push(x * 0.5 + 0.5, y * 0.5 + 0.5); } I.push(o, o + 1, o + 2, o, o + 2, o + 3); }
  const g = new THREE.BufferGeometry(); const at = (k, a, n) => g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(a), n)); at('position', P, 3); at('normal', N, 3); at('slotW', W, 4); at('ao', A, 2); at('luv', U, 2); g.setIndex(I); g.computeBoundingSphere(); return g; }

export const TAP = { on: null }; // while a portrait is being taken, shapes go to it instead of the screen
export const M = {}; // name -> { hi, lo, r, box, batch(lod) }
class Model { constructor(gfx, name, hi, lo, mat, cap) { this.name = name; this.geo = hi; this.lo = lo; this.r = hi.boundingSphere.radius; this.c = hi.boundingSphere.center; this.box = hi.boundingBox; this.b = [new Batch(gfx, hi, cap, mat), lo === hi ? null : new Batch(gfx, lo, cap, mat)]; this.fixed = [new Batch(gfx, hi, 8, mat), lo === hi ? null : new Batch(gfx, lo, 8, mat)]; }
  draw(e, lod, row, heat, flash, dis, c0, c1) { if (TAP.row !== undefined) row = TAP.row; if (TAP.on) { TAP.on(this, e, row); return; } (lod && this.b[1] ? this.b[1] : this.b[0]).push(e, row, heat, flash, dis, c0, c1); }
  begin() { this.b[0].begin(); this.b[1]?.begin(); } end() { this.b[0].end(); this.b[1]?.end(); } }
// Sculpting is slow the first time, so finished shapes are kept in the browser. SHAPES goes up when a helper used by many sculpts changes.
const SHAPES = 2; let known = () => false; export const has = (n) => { const d = Object.getOwnPropertyDescriptor(M, n); return !!d && (!d.get || known(n)); };
async function shelf() { const key = (n, f, h, l) => (fat(n) ? 'h' : '') + SHAPES + ':' + hashStr(f.toString()) + ':' + h + ':' + l; let had = null, db = null; const now = {}; let fresh = 0;
  try { db = await new Promise((ok, no) => { const r = indexedDB.open('wolfnote-shapes', 1); r.onupgradeneeded = () => r.result.createObjectStore('s'); r.onsuccess = () => ok(r.result); r.onerror = no; r.onblocked = no; setTimeout(no, 1500); }); had = await new Promise((ok, no) => { const q = db.transaction('s').objectStore('s').get('all'); q.onsuccess = () => ok(q.result); q.onerror = no; }); } catch { had = null; } had = had || {};
  const pack = (g) => { const o = { i: g.index.array }; for (const k in g.attributes) o[k] = [g.attributes[k].array, g.attributes[k].itemSize]; return o; }; const open = (o) => { const g = new THREE.BufferGeometry(); for (const k in o) if (k !== 'i') g.setAttribute(k, new THREE.BufferAttribute(o[k][0], o[k][1])); g.setIndex(new THREE.BufferAttribute(o.i, 1)); g.computeBoundingBox(); g.computeBoundingSphere(); return g; };
  return { has(n, f, h, l) { return had[n]?.k === key(n, f, h, l); }, put(n, f, h, l, a, b) { had[n] = now[n] = { k: key(n, f, h, l), a, b }; fresh++; }, mark(n) { if (had[n]) now[n] = had[n]; }, get(n, f, h, l) { const k = key(n, f, h, l), c = had[n]; if (c && c.k === k) { now[n] = c; return [open(c.a), open(c.b)]; } fresh++; const s = f(), a = s.mesh(h, fat(n) * 0.7), b = s.mesh(l, fat(n)); try { now[n] = { k, a: pack(a), b: pack(b) }; } catch { /* no shelf, no matter */ } return [a, b]; }, keep() { if (!db || !fresh) return; fresh = 0; try { db.transaction('s', 'readwrite').objectStore('s').put(now, 'all'); } catch { /* full or private */ } } }; }
export async function buildModels(gfx, progress = () => {}) {
  const F = globalThis.WOLF_FAST ? 0.6 : 1;
  const shapes = await shelf(); const mats = { 1: solidMat({ kiln: 1 }), 0: solidMat({ kiln: 0 }), '-1': solidMat({ kiln: -1 }) }; const names = Object.keys(SPEC), res = (n) => [n, S[n], Math.max(8, Math.round(SPEC[n][0] * F)), SPEC[n][1]], had = (n) => shapes.has(...res(n)), send = (n, slow) => { const [, f, h, l] = res(n); return bench({ n, h, l, f: fat(n) }, slow).then(d => shapes.put(n, f, h, l, d.a, d.b)); };
  // the heavy ones first, so nobody is left waiting for one last great bell
  const todo = names.filter(n => !lazy(n) && !had(n)).sort((a, b) => SPEC[b][0] - SPEC[a][0]); let done = 0; if (todo.length > 3 && benchUp()) await Promise.allSettled(todo.map(n => send(n).then(() => progress(++done / todo.length * 0.95)))); let t = performance.now();
  const make = (n) => { const [h, l, k] = SPEC[n]; const [hi, lo] = shapes.get(n, S[n], Math.max(8, Math.round(h * F)), l); if (!hi.index.count) throw new Error('empty sculpt ' + n); if (!lo.index.count) console.warn('empty lod', n); const m = new Model(gfx, n, hi, lo.index.count ? lo : hi, mats[k], 16); m.kiln = k; Object.defineProperty(M, n, { value: m, enumerable: true, configurable: true, writable: true }); return m; }; let kt = 0;
  for (let i = 0; i < names.length; i++) { const n = names[i]; if (lazy(n) && !had(n)) { Object.defineProperty(M, n, { get: () => { clearTimeout(kt); kt = setTimeout(() => shapes.keep(), 1500); return make(n); }, enumerable: false, configurable: true }); continue; } make(n); if (performance.now() - t > 40) { progress(done ? 0.95 + 0.05 * i / names.length : (i + 1) / names.length); await new Promise(r => setTimeout(r)); t = performance.now(); } }
  known = had; shapes.keep(); // what the other grounds are made of, while you are looking at the title
  { const rest = names.filter(n => lazy(n) && !had(n)); { const F = /^(lm[A-Z]|tHouse|tBoat|cHoodoo|cVane|mHut|mShroom|lTusk|lSkull|bBeast|bLant|wCrow|wCart|oWreck|oAnchor)/; rest.sort((a, b) => F.test(b) - F.test(a)); } if (rest.length && benchUp()) setTimeout(() => { let left = rest.length; for (const n of rest) send(n, true).catch(() => {}).finally(() => { if (--left % 30 === 0) shapes.keep(); }); }, 2500); }
  const leaf = solidMat({ leaf: true, kiln: 0 }); const lf = (n, g) => { M[n] = new Model(gfx, n, g, g, leaf, 16); M[n].kiln = 0; };
  { const b = []; for (let i = 0; i < 7; i++) b.push([0, 3.6 + i * 1.25, 0, 2.5 - i * 0.33, 52 - i * 4]); const g = canopy(4, b.map(([x, y, z, r, n]) => [x, y, z, r, n]), 0.52, 0.7); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) - Math.hypot(p.getX(i), p.getZ(i)) * 0.42); lf('fir', g); }
  lf('crown', canopy(8, [[0, 11, 0, 2.6, 90], [1.7, 9.8, 0.8, 1.9, 60], [-1.8, 10, -0.7, 2, 60], [0.3, 10.2, -1.9, 1.7, 46], [-0.4, 9.7, 1.9, 1.7, 46]], 0.62));
  lf('bush', canopy(6, [[0, 0.35, 0, 0.7, 40], [0.5, 0.25, 0.3, 0.45, 18]], 0.26)); progress(1); return M;
}
export function makePalettes() { FOE_PALS(palette); RIG_PALS(palette); CAMP_PALS(palette); REL_PALS(palette);
  palette('husk', [0xf3ece0, [0xd9a441, 0.45], 0x2b2430, 0x8e3b46]); palette('huskElite', [0x2a2733, [0xe0b050, 0.45], 0x14101a, 0xc9a13a]); palette('gunner', [0xe8e4e6, [0xd9a441, 0.45], 0x2b2430, 0x3f6f78]); palette('lancer', [0xdfe6ea, [0xc8ccd6, 0.45], 0x22263a, [0x66e0ff, 0.72]]);
  palette('bul', [0xe9dcc8, [0xb87a34, 0.45], 0x2a2024, [0xff8a2a, 0.9]]); palette('cantor', [0xf6f1ea, [0xe6b64c, 0.48], 0x120d18, 0x5a1f33]); palette('cantorB', [0x17141d, [0xe6b64c, 0.48], 0x050408, 0x7a1626]); palette('kite', [0xf0e6da, [0xd9a441, 0.45], 0x20161e, 0xc4503c]); palette('kiteEye', [0xf0e6da, [0xd9a441, 0.45], 0x20161e, [0xff5a30, 0.95]]);
  palette('podP', [0x3a3440, [0xe0a83c, 0.45], 0x1a1620, [0xff8a30, 0.9]]); palette('urn', [0xd8c8b4, [0xb87a34, 0.4], 0x2a2024, [0xff6a20, 0.92]]); palette('bell', [0xbfb4a8, [0xe6b64c, 0.48], 0x1a1620, [0xb060ff, 0.8]]); palette('car', [0xece2d2, [0xd9a441, 0.45], 0x2c2530, [0xff9a3a, 0.95]]); palette('white', [0xf3ece0, 0xf3ece0, 0xe8dccb, 0xf3ece0]); palette('pod', [0x4a4048, [0xc98f45, 0.45], 0x1c181e, 0x90443a]); palette('ally', [0xc8a878, [0x8a6a48, 0.3], 0x2f2a30, 0x3c5f66]);
}
