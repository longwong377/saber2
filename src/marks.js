// What stays with you. Pieces of the great ones stand at the Camp, and some of what they were goes into the blade.
import { v3, Q4, M4, hex, rnd, lerp, UP, TAU, Rng } from './util.js';
import { palette } from './gfx.js';
import { M } from './models.js';
import { mastOf, learnt } from './mastery.js';
import { EDGE } from './look.js';
const _a = v3(), _b = v3(), _e = v3();
export const marksOf = (s) => (s.marks ||= {});
// k: [what stands at the Camp, what is said the first time you see it]
export const MARKS = {
  giant: ['The Carillon', 'It took eleven of them to drag the leg up the hill.'], bore: ['The Long Bore', 'One ring of it. Someone hung a lamp inside.'], king: ['The Buried King', 'His hand. Birds have already started on the fingers.'],
  organG: ['The Walking Organ', 'Four pipes. They play when the wind is from the lake.'], queen: ['The Moth Queen', 'A wing. It is warmer behind it.'],
  baton: ['The Conductor', 'The baton, stood in the ground where you can see it.'], pair: ['The Two Chairs', 'Its other baton. Nobody will sit near it.'], ride: ['The Procession', 'The one it held the reins with.'], choir: ['The Full Choir', 'It still hums if you put your ear to it.'], mirror: ['The Unsung', 'It looks like yours. Nobody says so.'],
};
// what can live on a blade. You only ever hear about the ones you have
export { EDGE };
const FROM = { toll: 'giant', grit: 'bore', soil: 'king', steam: 'organG', moths: 'queen' };
export const edges = (s) => { const m = marksOf(s), t = mastOf(s), w = s.winter?.max || 0; return Object.keys(EDGE).filter(k => k === 'none' || (k === 'frost' ? w > 3 : k === 'dawn' ? w > 7 : k === 'ember' ? Object.values(t).some(n => learnt(n) >= 3) : k === 'hush' ? ['baton', 'pair', 'ride', 'choir', 'mirror'].some(q => m[q]) : m[FROM[k]])); };
// a field was won: does anything come home with us
export function keepMark(s, node) { const k = node.gk || (node.o === 'duel' ? node.fin || 'baton' : null); if (!k || !MARKS[k]) return; const m = marksOf(s); if (!m[k]) (s.fresh ||= []).push(k); m[k] = (m[k] || 0) + 1; }

const GOLD = hex(0xffc860).multiplyScalar(2.2), STONE = hex(0xd8c4a4), SOIL = hex(0x5a3e34), WHITE = hex(0xf4f0ea), MOTH = hex(0xffe0a0).multiplyScalar(1.8), DARK = hex(0x120a16), ICE = hex(0xbfeaff).multiplyScalar(1.7), HOT = hex(0xff7a28).multiplyScalar(2.6), DAWN = hex(0xffb0c0).multiplyScalar(2);
// g, the two ends of the blade, what lives on it, how alive it is just now (0 at rest, 1 mid swing)
export function edgeFx(g, a, b, k, act = 0) {
  const n = act > 0.5 ? 2 : Math.random() < 0.4 ? 1 : 0; for (let i = 0; i < n; i++) { const p = _a.lerpVectors(a, b, 0.12 + Math.random() * 0.88), j = () => rnd(-0.4, 0.4), f = g.fx;
    if (k === 'toll') { if (Math.random() < 0.3 + act * 0.5) f.ring(p.clone(), _b.subVectors(b, a).normalize().clone(), 0.03, 0.16 + act * 0.35, 0.5, 0.4, GOLD, 0.8); }
    else if (k === 'grit') f.p(1, p.x, p.y, p.z, j(), rnd(0.2, 1), j(), rnd(0.03, 0.08), 0.6, STONE, { g: -9 });
    else if (k === 'soil') f.p(1, p.x, p.y, p.z, j() * 0.4, -0.4, j() * 0.4, rnd(0.04, 0.12), 0.8, SOIL, { g: -4 });
    else if (k === 'steam') f.p(2, p.x, p.y, p.z, j() * 0.6, rnd(0.5, 1.4), j() * 0.6, rnd(0.1, 0.26), 0.8, WHITE, { a: 0.3 });
    else if (k === 'moths') { const q = g.time * 5 + i * 9 + Math.random(); f.p(1, p.x + Math.cos(q) * 0.14, p.y + Math.sin(q * 1.3) * 0.14, p.z + Math.sin(q) * 0.14, Math.cos(q) * 0.9, rnd(-0.2, 0.7), Math.sin(q) * 0.9, 0.075, 0.9, MOTH); }
    else if (k === 'hush') f.p(1, p.x, p.y, p.z, j() * 0.3, rnd(0.7, 1.8), j() * 0.3, rnd(0.05, 0.12), 0.7, DARK, { a: 0.85 });
    else if (k === 'frost') f.p(1, p.x, p.y, p.z, j() * 0.4, -rnd(0.3, 0.8), j() * 0.4, rnd(0.03, 0.09), 1, ICE);
    else if (k === 'ember') f.p(1, p.x, p.y, p.z, j() * 0.5, rnd(0.6, 2), j() * 0.5, rnd(0.05, 0.16), 0.5, HOT);
    else if (k === 'dawn') f.p(1, p.x, p.y, p.z, j() * 0.2, rnd(-0.1, 0.5), j() * 0.2, rnd(0.04, 0.12), 1.3, Math.random() < 0.5 ? DAWN : GOLD); }
}

// ---------------------------------------------------------------- what stands there. P: the Place
const AT = { giant: [-33, -15], bore: [29.5, -22], king: [35, 45], organG: [-43, 27], queen: [31, -37] };
export function raise(P, s) {
  const m = marksOf(s), H = (x, z) => P.y(x, z); P.kept = []; const keep = (k, x, z, r, h) => P.kept.push({ k, x, z, r, h });
  palette('mkBrass', [[0x9a7a44, 0.3], [0xe0b050, 0.5], 0x4a3828, 0x5a9484]); palette('mkIron', [0x6a5e66, 0xc8a070, 0x3a3038, [0xff8a40, 0.6]]); palette('mkEarth', [0x9a8876, 0xc8b89a, 0x5a4a40, 0x7a9a6a]); palette('mkWing', [0xe8dcc8, [0xd89a5a, 0.4], 0x6a4a40, [0xffd890, 0.6]]); palette('mkBaton', [0x2a2028, [0xffe0b0, 0.7], 0x18121a, [0xff5a48, 0.9]]); palette('mkMask', [0xe8dcc8, 0x4a3038, 0xa89880, [0xffb060, 0.6]]);
  if (m.giant) { const [x, z] = AT.giant; P.put('carLeg', x, z, { row: 'mkBrass', yaw: 0.9, fr: 1.4, tilt: 0.16, y: 5.6, s: 1.05 }); P.put('carShin', x + 4.6, z + 3.4, { row: 'mkBrass', yaw: 2.3, fr: 1.4, tilt: -0.2, y: 4.4, s: 0.95 }); P.on('carHeart', x + 2.4, z + 1.8, { row: 'mkBrass', y: 6.2, s: 0.62, yaw: 0.4, r: 4, far: 200 }); P.strings(x, H(x, z) + 8.6, z, x + 4.6, H(x + 4.6, z + 3.4) + 7.6, z + 3.4, 2, 0.4); keep('giant', x + 2, z + 1.6, 8, 1); P.toll = v3(x + 2.4, H(x, z) + 6.2, z + 1.8); }
  if (m.bore) { const [x, z] = AT.bore; P.put('bRing', x, z, { row: 'mkIron', yaw: -0.9, fr: 1.2, y: 1.5, s: 1.0 }); P.lamp(x, H(x, z) + 3.2, z, 1.2, { sw: 1.3 }); keep('bore', x, z, 6, 1); }
  if (m.king) { const [x, z] = AT.king; const up = (l) => new Q4().setFromAxisAngle(v3(0, 1, 0), 3.8).multiply(new Q4().setFromAxisAngle(v3(1, 0, 0), Math.PI + l)); P.put('rockB', x, z, { row: 'mkEarth', s: 0.9, fr: 2.2, y: -1.4 }); P.on('kFore', x, z, { row: 'mkEarth', q: up(0.05), y: -0.6, s: 0.92, r: 9, far: 300 }); P.on('kHand', x, z, { row: 'mkEarth', q: up(-0.12), y: 6.3, s: 1.2, r: 6, far: 300 }); keep('king', x, z, 7, 1); }
  if (m.organG) { const [x, z] = AT.organG; for (let i = 0; i < 4; i++) P.put('oPipe', x + i * 1.75, z + i * 0.8, { row: 'mkIron', yaw: 0.4 * i, fr: 0.7, y: -0.4, s: 0.8 + i * 0.16, tilt: 0.04 * (i - 1.5) }); keep('organG', x + 2.6, z + 1.2, 7, 1); P.pipes = v3(x + 2.6, H(x, z) + 5, z + 1.2); }
  if (m.queen) { const [x, z] = AT.queen, q = new Q4().setFromAxisAngle(v3(0, 0, 1), 1.32); P.on('qWing', x, z, { row: 'mkWing', q, y: 0.4, s: 0.86, r: 14, far: 260 }); for (const d of [-3.4, 3.4]) P.on('cPole', x + 0.4, z + d, { row: 'cGoods', s: [1.3, 1.5, 1.3], r: 6, far: 200 }); P.lamp(x + 1.4, H(x, z) + 2.4, z + 2, 0.9); keep('queen', x, z, 7, 1); }
  ['baton', 'pair', 'ride', 'choir', 'mirror'].filter(k => m[k]).forEach((k, i) => { const x = -3.5 - i * 2.3, z = 60.5 - i * 1.1; P.put('cStoneBig', x, z, { row: 'cStoneR', s: 0.36, yaw: i, fr: 0.6, y: -0.5 }); (P.blades_ ||= []).push({ k: 'baton', p: v3(x, H(x, z) + 0.7, z), t: i * 1.3, len: 2.7, w: 0.05, c: BAT[i] }); keep(k, x, z, 2.6, 1); });
  // one lantern on the road out for every winter you have been through
  const w = Math.max(0, (s.winter?.max || 0) - 1); for (let i = 0; i < Math.min(10, w); i++) { const x = 25 + (i >> 1) * 6.2, d = i % 2 ? 1 : -1, z = 3 + d * 3.3; P.post(x, z, d > 0 ? Math.PI * 0.5 : -Math.PI * 0.5, 0.9); }
  // a blade in the ground for every one that has nothing left to teach you
  Object.entries(mastOf(s)).filter(([, n]) => learnt(n) >= 3).forEach(([k], i) => { const x = -13.5 - i * 2.1, z = 23.5 + i * 0.7; P.put('gRock', x, z, { row: 'cStoneR', s: 5.5, yaw: i * 2, fr: 0.5 }); (P.blades_ ||= []).push({ k, p: v3(x, H(x, z) + 0.25, z), t: i * 1.7 }); });
  // the faces of the Hollow who did not get up, on a line where the wind can turn them
  const l = Math.min(9, (s.hollowed || []).length); if (l) { const A = [18.6, 6.2], B = [25.4, 3.4], y = Math.max(H(...A), H(...B)) + 2.5; for (const [x, z] of [A, B]) P.on('cPole', x, z, { row: 'cGoods', s: [0.9, 0.53, 0.9], r: 3 }); P.strings(A[0], y, A[1], B[0], y, B[1], 1, 0.3); const R = new Rng(s.hollowed.join('').length * 31 + 7), K = ['rvNeedle', 'rvAnvil', 'rvGate', 'rvStorm', 'rvKestrel'].filter(q => M[q]); P.faces = []; for (let i = 0; i < l; i++) { const u = (i + 0.7) / (l + 0.4); P.faces.push({ n: R.pick(K), p: v3(lerp(A[0], B[0], u), y - 0.42 - Math.sin(u * Math.PI) * 0.3, lerp(A[1], B[1], u)), a: rnd(TAU) }); } }
}
const _m = new M4(), _q = new Q4(), _s = v3();
// the parts that move
const BAT = [hex(0xff3048), hex(0xff6a2a), hex(0xc050ff), hex(0xffd060), hex(0x60e0ff)].map(c => c.multiplyScalar(2.6));
export function live(P, dt, forms) { const g = P.g, t = g.time; for (const b of P.blades_ || []) { const F = b.len ? b : forms[b.k], col = b.c || HOT; if (!F || !g.gfx.cull(b.p.x, b.p.y + 1, b.p.z, 3)) continue; const D = _a.set(0.05, 1, 0.08).normalize().clone(), S = _b.set(1, -0.05, 0).normalize().clone(); g.fx.blade(b.p.clone().setY(b.p.y), D, S, F.len * 0.95, F.w * 1.4, col, { power: 0.7 + 0.2 * Math.sin(t * 1.3 + b.t) }); g.gfx.light(_e.copy(b.p).setY(b.p.y + 1), col, 6, 0.8); if (Math.random() < 0.08) g.fx.p(1, b.p.x, b.p.y + rnd(0.4, 1.4), b.p.z, 0, 0.6, 0, 0.06, 1, col); }
  for (const f of P.faces || []) { const a = f.a + Math.sin(t * 0.5 + f.a) * 1.1; _q.setFromAxisAngle(UP, a); _m.compose(f.p, _q, _s.set(1, 1, 1)); M[f.n].draw(_m.elements, 0, palette('mkMask', [0xe8dcc8, 0x4a3038, 0xa89880, [0xffb060, 0.6]]), 0, 0, 0); }
  // walk up to one and it is named, once a visit
  const p = P.camp.P; for (const k of P.kept || []) if (!k.said && Math.hypot(p.pos.x - k.x, p.pos.z - k.z) < k.r) { k.said = 1; P.camp.toast(`${MARKS[k.k][0]}. ${MARKS[k.k][1]}`); } }
