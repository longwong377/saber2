// What he can be taught: seven tricks, how each is done with his body, and how he comes to know them. wolfplay.js is where you ask him, wolffetch.js is the stick.
// A trick writes what it wants into Q and beasts.js bends him to it. Friends are sent its name and see the same thing.
import { v3, M4, clamp, lerp, smooth, TAU } from './util.js';
import { M } from './models.js';
import { palette } from './gfx.js';
import { GLYPH } from './glyphs.js';
import { TOY, DYES, CLOTHS_ } from './wolftoy.js';
const _a = v3(), _m = new M4(), _r = new M4(), _s = v3(), { sin, cos, abs, max } = Math;
const hump = (t, a, b, c, d) => smooth(a, b, t) * (1 - smooth(c, d, t));

// ------------------------------------------------ what he knows
// g: its sign. sig: what your hand does when you ask for it. side: he stands across you, so that you see all of it
export const TRICKS = [{ id: 'sit', n: 'Sit', g: 'wSit', sig: 'sigD' }, { id: 'lie', n: 'Lie down', g: 'wLie', sig: 'sigD', side: 1 }, { id: 'roll', n: 'Roll over', g: 'wRoll', sig: 'sigT', side: 1 }, { id: 'speak', n: 'Speak', g: 'wSpeak', sig: 'sigU' }, { id: 'spin', n: 'Spin', g: 'wSpin', sig: 'sigT' }, { id: 'bow', n: 'Take a bow', g: 'wBow', sig: 'sigD', side: 0.5 }, { id: 'dead', n: 'Play dead', g: 'wDead', sig: 'sigB', side: 1 }];
export const TRICK = Object.fromEntries(TRICKS.map(q => [q.id, q])); export const FULL = 3;
// what the save says he knows, whatever shape the save is in
export function bookOf(s) { const o = s.wolf && typeof s.wolf === 'object' && !Array.isArray(s.wolf) ? s.wolf : {}, n = (x, m) => Number.isFinite(x) ? clamp(Math.floor(x), 0, m) : 0, b = { know: {}, day: {}, got: n(o.got, 1e6), air: n(o.air, 1e6), n: n(o.n, 1e6), duo: n(o.duo, 1e6) }; for (const q of TRICKS) { b.know[q.id] = n(o.know?.[q.id], FULL); if (Number.isFinite(o.day?.[q.id])) b.day[q.id] = o.day[q.id]; } return s.wolf = b; }
export const known = (s, id) => bookOf(s).know[id] || 0;
// well done, he is told. Once a visit a trick goes a little deeper. 1: it did. 2: now he has it for good. 0: he is only pleased
export function learnt(s, id) { const b = bookOf(s), d = s.pack?.day ?? 0; if (!TRICK[id] || b.know[id] >= FULL || b.day[id] === d) return 0; b.day[id] = d; b.know[id]++; return b.know[id] >= FULL ? 2 : 1; }
export const SAYS = ['He does not know this one.', 'He has the start of it.', 'He nearly has it.', 'He knows it.'];

// ------------------------------------------------ his body
const ZERO = { on: 0, sit: 0, lie: 0, up: 0, pitch: 0, roll: 0, hw: 0, hy: 0, hp: 0, nod: 0, tilt: 0, neck: 0, jaw: 0, loll: 0, shut: 0, peek: 0, flat: 0, lift: 0, wag: 0, shake: 0, sniff: 0, v: null }, Q = { ...ZERO };
// feet. fw: how much the foot leaves the ground for a place under its own hip: d down, f forward, o out. gz, gx: or how far it is set from where it stands
const fw = new Float64Array(4), fd = new Float64Array(4), ff = new Float64Array(4), fo = new Float64Array(4), gz = new Float64Array(4), gx = new Float64Array(4), V = v3();
const foot = (i, w, d, f, o = 0) => { fw[i] = w; fd[i] = d; ff[i] = f; fo[i] = o; };
export function paw(Q_, i, c, hip, BF, BU, F, L, s, k) { c.addScaledVector(F, gz[i] * k).addScaledVector(L, s * gx[i] * k); if (fw[i] > 0) { _a.copy(hip).addScaledVector(BU, -fd[i] * k).addScaledVector(BF, ff[i] * k).addScaledVector(L, s * fo[i] * k); c.lerp(_a, fw[i]); } }
// over he goes, all of him, as one thing
export function tumble(W, a, c, F) { _r.makeTranslation(-c.x, -c.y, -c.z).premultiply(_m.makeRotationAxis(F, a)).premultiply(_m.makeTranslation(c.x, c.y, c.z)); for (const m of W.mt) m.premultiply(_r); }
const bark = (W, T, n, t0, p = 1) => { if (T.t >= t0 && !(T.did & 1 << n)) { T.did |= 1 << n; W.g.au.voice('bark', W.pos, p / W.me.k); } };
// how high the middle of him lies when he has gone over by a
const lying = (a) => { const s = sin(a), c = cos(a); return -0.115 * s * s - (c < 0 ? 0.03 * c * c : 0); };
// t: since he began. o: 1 until he is let go, then down to 0. A: how much of it he manages. K: he knows it, and adds something of his own
const DO = {
  sit(W, T, t, o, A, K) { const w = smooth(0, 0.5, t) * o * A; Q.sit = w * (A < 1 ? 1 + 0.1 * sin(t * 7) : 1); Q.wag = 0.7 * w; Q.flat = -0.1 * w; if (A < 1) Q.tilt = 0.25 * w; if (K) { /* and a paw, in case somebody would like to shake it */ const u = hump(t, 1.0, 1.5, 3.4, 3.8) * o; foot(0, u, 0.17 + 0.045 * sin(t * 6.5), 0.36, 0.03); Q.nod = 0.1 * u; Q.jaw = 0.13 * w; Q.loll = 0.35 * w; } return 0.45; },
  lie(W, T, t, o, A, K) { const w = smooth(0, 0.7, t) * o; Q.lie = w * A; Q.pitch = 0.32 * hump(t, 0, 0.22, 0.4, 0.75) * o; Q.wag = 0.35 * w; if (A < 1) { Q.tilt = 0.3 * w; Q.wag = 0.8 * w; } if (K) { /* the chin goes down on the paws, and the eyes come up at you */ const u = smooth(1.5, 2.3, t) * o; Q.neck = -0.62 * u; Q.hw = u; Q.hp = -0.02; Q.hy = 0.1 * sin(t * 0.5) * u; Q.flat = 0.25 * u; Q.shut = 0.3 * u * (0.5 + 0.5 * sin(t * 0.8)); } return 0.6; },
  roll(W, T, t, o, A, K) { const d = T.s, u = smooth(0, 0.5, t) * (1 - smooth(2.35, 2.9, t)), a = A < 1 ? 2.2 * hump(t, 0.55, 1.15, 1.45, 2.2) : TAU * (0.36 * smooth(0.5, 1.05, t) + 0.28 * smooth(0.95, 1.65, t) + 0.36 * smooth(1.55, 2.15, t)), up = hump(t, 0.4, 0.8, 1.9, 2.3), back = max(0, -cos(a)); Q.lie = u; Q.roll = t > 2.4 && A === 1 ? 0 : a * d + 0.13 * back * sin(t * 15); Q.up = lying(a) * u; Q.neck = -0.62 * up; Q.hw = up; Q.hp = 0.12 * back; Q.hy = -0.42 * sin(a) * d * up; Q.jaw = 0.34 * back; Q.loll = 0.5 * back; Q.lift = 0.75 * up; Q.wag = 0.4 + 0.5 * back;
    for (let i = 0; i < 4; i++) { const h = sin(t * 13 + i * 1.9) * 0.05 * back; foot(i, up, (i < 2 ? 0.27 : 0.33) + h, (i < 2 ? 0.19 : 0.12) + h * 0.8, 0.02 + 0.05 * back); } if (!W.owner.remote && T.a !== undefined) { /* he rolls along the ground, and does not turn on the spot */ const m = -(a - T.a) * d * 0.15 * W.k; W.pos.x += cos(W.yaw) * m; W.pos.z -= sin(W.yaw) * m; } T.a = a; T.end = 2.95; void K; return 0.3; },
  speak(W, T, t, o, A, K) { const at = A < 1 ? [0.5] : K ? [0.15, 0.55, 0.95, 1.6] : [0.3, 0.95], y = A < 1 ? 0.35 : 1; let b = 0; at.forEach((q, i) => { b = max(b, hump(t, q - 0.08, q, q + 0.05, q + 0.24)); if (A < 1) return; bark(W, T, i, q - 0.03, i === 3 ? 0.9 : 1.08 - (i % 2) * 0.07); }); Q.hw = smooth(0, 0.25, t) * o; Q.hp = 0.28 + 0.2 * b * y; Q.nod = -0.12 * hump(t, 0, 0.12, 0.13, 0.25) + 0.12 * b * y; Q.neck = 0.22 * b * y; Q.jaw = b * (A < 1 ? 0.14 : 0.85); Q.pitch = -0.17 * b * y; Q.up = 0.035 * b * y; Q.flat = 0.4 * b; Q.wag = 0.85; for (let i = 0; i < 2; i++) gz[i] = -0.05 * b * y; if (A < 1) Q.tilt = 0.28 * smooth(0.7, 0.9, t) * o; T.end = at[at.length - 1] + 0.6; if (K) W.hup = t > 1.55 && t < 1.6 ? 2.4 : W.hup; if (K) T.end = 4.1; return 0.3; },
  spin(W, T, t, o, A, K) { const n = A < 1 ? 0.5 : K ? 3 : 1, D = A < 1 ? 1.1 : 0.45 + n * 0.82, u = clamp(t / D), e = u * u * (3 - 2 * u), a = e * n * TAU * T.s, w = hump(t, 0, 0.2, D - 0.25, D), R = 0.4 * W.k, da = 6 * u * (1 - u) / D * n * TAU; Q.hw = w; Q.hy = 1.15 * T.s; Q.hp = -0.12; Q.jaw = 0.28 * w; Q.flat = 0.3 * w; Q.wag = 0.5; if (!W.owner.remote) { W.yaw = T.y + a; W.lastA = a; const s = T.s, X = T.x + cos(T.y) * R * s, Z = T.z - sin(T.y) * R * s; W.pos.x = X - cos(W.yaw) * R * s; W.pos.z = Z + sin(W.yaw) * R * s; if (t < D) Q.v = V.set(sin(W.yaw), 0, cos(W.yaw)).multiplyScalar(da * R); } if (A < 1) Q.tilt = 0.35 * smooth(D, D + 0.25, t) * o; if (K) bark(W, T, 0, D + 0.1); T.end = D + (A < 1 ? 1.2 : 0.45); return 0.3; },
  bow(W, T, t, o, A, K) { const w = smooth(0, 0.55, t) * o * (A < 1 ? 0.42 : 1); Q.pitch = 0.62 * w; Q.up = -0.235 * w; gz[0] = gz[1] = 0.27 * w; gx[0] = gx[1] = 0.03 * w; gz[2] = gz[3] = -0.05 * w; Q.lift = 1.15 * w; Q.wag = 0.95 * w; Q.neck = 0.12 * w; Q.hw = w * 0.8; Q.hp = 0.12; if (K) { /* the way it is done at court: one leg back, and the nose to the ground */ const u = smooth(0.7, 1.2, t) * o; gz[1] = lerp(0.27 * w, -0.26, u); Q.hp = lerp(0.12, -0.62, u); Q.neck = lerp(0.12, -0.5, u); Q.lift = lerp(1.15 * w, 0.5, u); Q.wag = 0.95 * (1 - 0.8 * u); Q.flat = 0.35 * u; Q.shut = 0.8 * u; } return 0.5; },
  dead(W, T, t, o, A, K) { if (A < 1) { DO.lie(W, T, t, o, 1, 0); Q.wag = 1; Q.tilt = 0.3 * hump(t, 0.9, 1.1, 2, 2.2) * o; return 0.6; } const d = T.s, st = hump(t, 0, 0.15, 0.5, 0.75), f = smooth(0.5, 1.02, t), b = hump(t, 0.98, 1.06, 1.06, 1.2), gasp = K ? hump(t, 1.7, 2.0, 2.15, 2.4) : 0, a = 1.5 * f * o; Q.lie = smooth(0.4, 0.95, t) * o; Q.roll = d * (a - 0.1 * b) + 0.13 * st * sin(t * 13); Q.up = lying(a) * Q.lie + 0.05 * b; Q.pitch = 0.14 * st; const w = f * o; Q.hw = max(w, st * 0.8); Q.hp = lerp(-0.45, 0.05 + 0.32 * gasp, f); Q.hy = -(0.55 - 0.75 * gasp) * d * w; Q.neck = -0.6 * w + 0.25 * gasp; Q.nod = -0.15 * st * abs(sin(t * 9)); Q.jaw = 0.3 * w + 0.25 * st; Q.loll = 1.15 * w; Q.lift = 0.6 * w; const look = hump((t - 3) % 5, 0.4, 0.55, 1.5, 1.7) * (t > 3 ? 1 : 0) * w; Q.shut = w; Q.peek = look; Q.wag = K && t > 3 ? 0.5 * hump((t - 3) % 5, 1.0, 1.1, 1.7, 1.9) : 0;
    const j = hump(t, 1.3, 1.36, 1.38, 1.5) + hump(t, 2.36, 2.4, 2.42, 2.55); for (let i = 0; i < 4; i++) foot(i, w, 0.5 - 0.03 * (i & 1), (i < 2 ? 0.13 : -0.08) + (i & 1 ? 0.05 : -0.03) + (i === 2 ? 0.12 * j : 0), 0.02); if (t > 1 && !(T.did & 64)) { T.did |= 64; W.g.au.play('land', W.pos, 0.5); W.g.fx.puff(W.pos, 7, W.g.dust, 0.6, 2.4); } return 0.85; },
  // ---- and what nobody taught him. The head goes over: what was that you said
  what(W, T, t, o) { const s = t < 0.95 ? 1 : -1, w = hump(t, 0.05, 0.25, 0.8, 1.0) + hump(t, 1.0, 1.2, 2.0, 2.2); Q.tilt = 0.5 * s * w * o; Q.flat = -0.12; Q.neck = 0.12 * w; Q.jaw = 0; Q.wag = 0.3; T.end = 2.3; return 0.3; },
  // down in front, up behind, and off again to the other side: throw it
  beg(W, T, t, o) { const c = t % 1.7, b = hump(c, 0, 0.18, 0.95, 1.2), h = hump(c, 1.15, 1.3, 1.36, 1.6), s = Math.floor(t / 1.7) & 1 ? 1 : -1; Q.pitch = 0.42 * b * o - 0.1 * h; Q.up = -0.15 * b * o + 0.12 * h * o; gz[0] = gz[1] = 0.22 * b * o; gx[0] = 0.05 * s * h; for (let i = 0; i < 2; i++) foot(i, h * o, 0.42, 0.16, 0.02); Q.lift = 0.9 * b * o; Q.wag = 1; Q.jaw = W.mouth ? 0 : 0.2; Q.loll = W.mouth ? 0 : 0.4; if (!W.mouth) bark(W, T, Math.floor(t / 3.4) % 24, 1.25 + 3.4 * Math.floor(t / 3.4), 1.12); return 0.25; },
  // nose to the ground, and there it is
  pick(W, T, t, o) { const w = hump(t, 0, 0.22, 0.4, 0.66) * o; Q.sniff = w; Q.pitch = 0.3 * w; Q.up = -0.12 * w; gz[0] = gz[1] = 0.1 * w; Q.jaw = 0.5 * hump(t, 0.05, 0.2, 0.26, 0.36); T.end = 0.66; return 0.2; },
  // put down where you can reach it, and a step back
  give(W, T, t, o) { const w = hump(t, 0, 0.25, 0.4, 0.7) * o; Q.sniff = 0.85 * w; Q.pitch = 0.24 * w; Q.up = -0.09 * w; Q.jaw = 0.4 * hump(t, 0.2, 0.3, 0.4, 0.55); Q.wag = 0.9; T.end = 0.7; return 0.2; },
  // no. It is his
  shake(W, T, t, o) { const w = hump(t, 0, 0.12, 0.7, 0.95) * o; Q.shake = w; Q.pitch = 0.12 * w; Q.neck = -0.3 * w; Q.flat = 0.3 * w; Q.wag = 0.9; T.end = 1; return 0.2; },
  // over the edge, down into all that air, and then round at you
  gone(W, T, t, o) { const w = smooth(0, 0.4, t) * (1 - smooth(1.7, 2, t)) * o; Q.sniff = 0; Q.hw = w; Q.hp = -0.75; Q.hy = 0.25 * sin(t * 2.2); Q.neck = -0.55 * w; Q.pitch = 0.22 * w; Q.flat = -0.1; Q.lift = 0.6 * w; T.end = 3.6; if (t > 2) Q.tilt = 0.35 * hump(t, 2.3, 2.5, 3.3, 3.5) * o; return 0.3; },
};
export const ACTS = Object.keys(DO);
// begin. L: how well he knows it, 0 to 3. s: to which side
export function start(W, id, L = FULL, s = 1) { if (!DO[id] || !W.mt) return null; W.sitK = 0; W.stT = 0; return W.tr = { id, L, s, t: 0, rel: -1, did: 0, x: W.pos.x, z: W.pos.z, y: W.yaw }; }
export const release = (W) => { if (W.tr && W.tr.rel < 0) W.tr.rel = 0; };
export function trick(W, dt) { Object.assign(Q, ZERO); fw.fill(0); gz.fill(0); gx.fill(0); if (W.mouth) Q.jaw = 0.17; const T = W.tr; if (!T) return Q; if (W.dead || W.ridden || W.leap > 0 || W.tgt || W.owner.dead) { W.tr = null; return Q; }
  const slow = T.L === 0 ? 0.85 : T.L === 1 ? 0.8 : 1; T.t += dt * slow; if (T.free && T.rel < 0 && (Math.hypot(W.vel.x, W.vel.z) > 1.6 || T.t > 3 && !W.owner.em || T.t > 14)) T.rel = 0; if (T.rel >= 0) T.rel += dt; Q.on = 1; const D = T.D ??= 0.5, o = T.rel < 0 ? 1 : 1 - smooth(0, D, T.rel); T.D = DO[T.id](W, T, T.t, o, T.L === 0 ? 0.5 : 1, T.L >= FULL); if (W.mouth) { Q.jaw = max(0.17, Q.jaw * (T.id === 'give' ? 1 : 0.3)); Q.loll = 0; } if (T.end && T.t > T.end || T.rel > D) { W.tr = null; if (T.id === 'roll') Q.roll = 0; } return Q; }
// the ones that go on until he is told otherwise
export const HOLDS = new Set(['sit', 'lie', 'bow', 'dead', 'beg']);

// ------------------------------------------------ what is in his mouth, or anywhere else
const rows = {};
export function drawToy(n, m, l = 0) { M[n].draw(m.elements, l, rows[n] ??= palette('toy_' + n, DYES[n], CLOTHS_[n]), 0, 0, 0); }
export function toyAt(n, p, q, k = 1.15) { drawToy(n, _m.compose(p, q, _s.set(k, k, k))); }
export function carry(W) { const n = W.mouth; if (!n || !W.mt) return; const e = _m.copy(W.mt[2]).elements, k = 1.15 / W.k; for (let i = 0; i < 11; i++) e[i] *= k; /* a boot he has by the top of it */ if (n === 'toBoot') _a.set(0.01, -0.235, 0.2); else _a.set(0.015, -0.058, 0.185); _a.applyMatrix4(W.mt[2]); _m.setPosition(_a); drawToy(n, _m); }

// ------------------------------------------------ for friends: one more word beside where he stands
export const wordOf = (W) => W.tr || W.mouth || W.hup > 1 ? (W.tr ? W.tr.id + '.' + W.tr.L + (W.tr.s < 0 ? '-' : '+') + (W.tr.rel >= 0 ? '!' : '') : '') + '|' + (W.mouth || '') + (W.hup > 1 ? '|h' : '') : 0;
// the stick too, wherever it is
const r2 = (x) => Math.round(x * 100) / 100, ST = ['hand', 'fly', 'down'];
export function told(W) { const w = wordOf(W), T = W.out, i = T ? ST.indexOf(T.st) : -1; return i < 0 ? w ? [w] : [] : [w, [TOY.indexOf(T.n), i, ...(i ? [r2(T.p.x), r2(T.p.y), r2(T.p.z), r2(T.a || 0)] : [])]]; }
export function hear(W, w, q) { hearWord(W, w); if (!Array.isArray(q) || !TOY[q[0]] || !ST[q[1]] || q[1] && !q.slice(2, 6).every(Number.isFinite)) { W.out = null; return; } const T = W.out ||= { p: v3(), v: v3(0, 0, 1), a: 0 }; T.n = TOY[q[0]]; T.st = ST[q[1]]; if (q[1]) { _a.set(q[2], q[3], q[4]); if (T.p.distanceToSquared(_a) > 1e-4) T.v.subVectors(_a, T.p); T.p.copy(_a); T.a = q[5]; } }
export function hearWord(W, w) { const [a, m, h] = typeof w === 'string' ? w.split('|') : ['', '']; if (h && !W.hupN) W.hup = 2.4; W.hupN = h; W.mouth = TOY.includes(m) ? m : null; const r = /^([a-z]+)\.(\d)([+-])(!?)$/.exec(a || ''); if (!r || !DO[r[1]]) { if (W.tr && !W.tr.end) release(W); W.trN = ''; return; } if (W.trN !== r[1] + r[3]) { W.trN = r[1] + r[3]; start(W, r[1], +r[2], r[3] === '-' ? -1 : 1); } if (r[4]) release(W); }

// ------------------------------------------------ signs on the wheel
{ const ln = (c, r, ...p) => { for (const l of p) for (let i = 0; i < l.length; i += 2) c[i ? 'lineTo' : 'moveTo'](l[i] * r, l[i + 1] * r); }, arc = (c, r, x, y, q, a = 0, b = TAU) => { c.moveTo((x + cos(a) * q) * r, (y + sin(a) * q) * r); c.arc(x * r, y * r, q * r, a, b); }, head = [-0.05, -0.62, 0.02, -1.0, 0.28, -0.72, 0.5, -0.66, 0.92, -0.42, 0.86, -0.22, 0.42, -0.18];
  Object.assign(GLYPH, {
    wThrow: (c, r) => { ln(c, r, [-0.95, 0.75, 0.55, -0.45], [-0.8, 0.95, 0.7, -0.27], [-0.95, 0.75, -0.8, 0.95], [0.55, -0.45, 0.7, -0.27], [0.1, -0.09, 0.05, -0.5], [0.25, 0.1, 0.62, 0.14]); arc(c, r, 0.1, 0.5, 1.15, -1.25, -0.45); },
    wSit: (c, r) => ln(c, r, head, [-0.05, -0.62, -0.5, 0.2, -0.75, 0.62, -0.95, 0.5], [-0.72, 0.6, -0.6, 0.95, 0.05, 0.95, -0.1, 0.6], [0.42, -0.18, 0.3, 0.2, 0.38, 0.95, 0.62, 0.95], [0.08, 0.3, 0.14, 0.95]),
    wLie: (c, r) => ln(c, r, [0.18, 0.1, 0.24, -0.26, 0.48, 0.0, 0.98, 0.24, 0.92, 0.42, 0.55, 0.45], [0.18, 0.1, -0.35, 0.08, -0.8, 0.25, -0.95, 0.72, 0.98, 0.72], [-0.45, 0.72, -0.55, 0.4, -0.2, 0.34], [-0.95, 0.72, -1.08, 0.5]),
    wRoll: (c, r) => { ln(c, r, [-0.7, 0.35, -0.4, 0.62, 0.35, 0.62, 0.68, 0.3], [-0.42, 0.3, -0.52, -0.2, -0.3, -0.38], [-0.08, 0.3, -0.12, -0.25, 0.1, -0.4], [0.2, 0.3, 0.26, -0.12]); arc(c, r, 0, 0.1, 0.98, -2.5, -0.55); ln(c, r, [0.55, -0.62, 0.86, -0.4, 0.92, -0.78]); },
    wSpeak: (c, r) => { ln(c, r, [-0.95, 0.6, -0.72, -0.1, -0.7, -0.62, -0.42, -0.34, 0.2, -0.42, 0.24, -0.24, -0.1, -0.08, 0.18, 0.2, 0.05, 0.34, -0.3, 0.3, -0.35, 0.8]); arc(c, r, 0.2, 0, 0.42, -0.7, 0.7); arc(c, r, 0.2, 0, 0.74, -0.7, 0.7); },
    wSpin: (c, r) => { arc(c, r, 0, 0, 0.78, -0.6, 3.3); ln(c, r, [0.4, -0.72, 0.68, -0.4, 0.98, -0.66], [-0.98, -0.35, -0.77, -0.1, -0.48, -0.3]); arc(c, r, 0, 0, 0.78, 3.7, 5.2); arc(c, r, 0, 0, 0.16); },
    wBow: (c, r) => ln(c, r, [-0.85, -0.55, -0.7, -0.98, -0.6, -0.5, 0.2, 0.18, 0.3, -0.1, 0.52, 0.2, 0.95, 0.5, 0.85, 0.68, 0.4, 0.62], [-0.85, -0.55, -0.72, 0.1, -0.85, 0.5, -0.7, 0.95, -0.5, 0.95], [-0.5, 0.05, -0.1, 0.42, -0.05, 0.8, 0.75, 0.88], [0.15, 0.6, 0.4, 0.62]),
    wDead: (c, r) => ln(c, r, [-0.95, 0.42, -0.62, 0.72, 0.4, 0.72, 0.6, 0.5, 1, 0.55], [-0.95, 0.42, -0.4, 0.3, 0.4, 0.35, 0.6, 0.5], [-0.62, 0.32, -0.68, -0.35], [-0.38, 0.3, -0.34, -0.3], [0.12, 0.32, 0.1, -0.3], [0.34, 0.32, 0.42, -0.25], [0.62, -0.6, 0.82, -0.8], [0.62, -0.8, 0.82, -0.6]) }); }
