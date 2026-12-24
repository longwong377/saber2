// What the Hollow keep back until half of them is gone. Each of these takes the one thing you had learned about them
// and turns it round, and each has an answer of its own.
import { v3, clamp, smooth, rnd, UP } from './util.js';
import { C } from './battle.js';
const _a = v3(), _b = v3(), _c = v3();
// how a blow is held and swung, over and above which way it goes. A guest is told the number and nothing else
export const LOW = 20, SPIN = 21, RIP = 22, CROSS = 23, FALL = 24, COIL = 25, HOLD = 26, BULL = 27, SKIM = 28;
// [angle, length, windup end, cut end, lunge, flags, more]
// flags, besides those in rivals.js:  u: it goes on though you turned it  o: turned, it is wide open  l: your feet clear it if you jump
// more: { min: seconds at the least, on: the drums it waits for, mv: how it is held, go: how the body travels, open: [seconds, word] when the last of it is answered }
export const LATE = {
  // it waited, and the first move was a lie. Now it comes through you, and pulls the thread behind it
  needle: [
    { n: 'stitch', tip: 'TURN WITH IT', far: 5.5, l: [[0, 0.8, 0.44, 0.6, 8, 'tu', { min: 0.8 }], [0, 1.05, 0.6, 0.72, 7, 'tu', { min: 0.85, go: 'past' }], [0, 1.05, 0.6, 0.72, 7, 'tu', { min: 0.85, go: 'past', open: [2.3, 'THE THREAD SNAPS'] }]] },
    { n: 'breath', tip: 'WAIT FOR THE RING', far: 4.5, l: [[0, 2.1, 0.78, 0.86, 12, 'to', { min: 1.7, on: 'big', mv: HOLD, open: [1.9, 'YOU WAITED'] }]] },
    { n: 'eye', tip: 'A POINT MEETS A POINT', l: [[2.4, 0.6, 0.42, 0.62, 8, 'u'], [0, 1.2, 0.62, 0.74, 13, 'tr', { min: 0.95 }]] },
  ],
  // step out, then in. Now out is where the hammer's head goes round, and in is where it is not
  anvil: [
    { n: 'mill', tip: 'JUMP IT, OR GET INSIDE', far: 5, l: [[0, 1.3, 0.56, 0.74, 4, 'url', { min: 1, mv: SPIN }], [0, 1.0, 0.44, 0.74, 4, 'url', { min: 0.72, mv: SPIN }], [0, 1.0, 0.44, 0.74, 4, 'rl', { min: 0.72, mv: SPIN, end: [2.4, 'DIZZY'], open: [2.6, 'THROWN OFF ITS FEET'] }]] },
    { n: 'rip', tip: 'IT WAS NOT STUCK', l: [[1.57, 1.3, 0.58, 0.72, 8, 'rs'], [-1.57, 1.3, 0.7, 0.82, 5, 'o', { min: 1, on: 'blows', mv: RIP, open: [2.9, 'TORN OUT OF ITS HANDS'] }]] },
    { n: 'bull', tip: 'LET IT RUN PAST', near: 4.2, far: 10, l: [[0, 1.7, 0.62, 0.72, 0, 'o', { min: 1.1, on: 'blows', mv: BULL, go: 'run', end: [1.7, 'OVERRUN'], open: [2.7, 'STOPPED DEAD'] }]] },
  ],
  // it gave nothing and one good answer opened it. Now there is another end to it
  gate: [
    { n: 'ends', tip: 'IT HAS TWO ENDS', l: [[0, 0.9, 0.48, 0.68, 6, 'u', { min: 0.75 }], [3.14, 0.66, 0.42, 0.64, 5, 'u', { min: 0.5 }], [0, 0.66, 0.42, 0.64, 5, 'u', { min: 0.5 }], [1.57, 0.9, 0.5, 0.68, 6, 'u', { min: 0.7, open: [2.7, 'FLUNG OPEN'] }]] },
    { n: 'sill', tip: 'JUMP', l: [[3.14, 1.15, 0.56, 0.72, 5, 'rl', { min: 0.95, on: 'blows', mv: LOW, open: [1.6, 'ANSWERED'], over: [2, 'OVER THE SILL'] }], [1.57, 0.8, 0.5, 0.68, 7, '', { min: 0.6 }]] },
    { n: 'wall', tip: 'BEHIND YOU', far: 5, l: [[3.14, 1.5, 0.7, 0.82, 5, 'o', { min: 1.15, on: 'blows', go: 'over', open: [2.2, 'ANSWERED'] }]] },
  ],
  // it never stopped. Now it does, and that is the worst of it
  storm: [
    { n: 'eye', tip: 'IT WAS NOT RESTING', l: [[0.3, 0.46, 0.34, 0.62, 7, 'u'], [2.8, 0.4, 0.3, 0.6, 6, 'u'], [1.57, 2, 0.8, 0.88, 11, 'o', { min: 1.5, on: 'big', mv: CROSS, all: 1, open: [2.8, 'THE EYE IS OPEN'] }]] },
    { n: 'round', tip: 'TURN WITH IT', far: 4.5, l: [[0, 0.8, 0.52, 0.7, 5, 'u', { min: 0.62, go: 'round' }], [3.14, 0.8, 0.52, 0.7, 5, 'u', { min: 0.55, go: 'round' }], [0, 0.8, 0.52, 0.7, 5, 'u', { min: 0.55, go: 'round' }], [3.14, 0.8, 0.52, 0.7, 5, 'u', { min: 0.55, go: 'round' }]] },
    { n: 'first', tip: 'THE RED ONE COMES FIRST NOW', far: 4.5, l: [[1.57, 1.15, 0.6, 0.74, 11, 'r', { min: 0.95 }], [0.3, 1, 0.6, 0.76, 13, 'u', { min: 0.9 }], [2.8, 0.42, 0.3, 0.6, 7, 'u'], [0.3, 0.42, 0.3, 0.6, 7, 'u'], [2.8, 0.42, 0.3, 0.6, 7, 'u']] },
  ],
  // you had learned to cut where it lands
  kestrel: [
    { n: 'stoop', tip: 'GET OFF ITS SHADOW', far: 11, l: [[1.57, 2.1, 0.8, 0.86, 0, 'r', { min: 1.6, on: 'big', mv: FALL, go: 'up', end: [2.1, 'STUCK FAST'] }]] },
    { n: 'skim', tip: 'TURN IT AS IT PASSES', far: 9, l: [0, 3.14, 0].map((a, i) => [a, 1.25, 0.56, 0.68, 0, 'o', { min: i ? 0.8 : 0.95, mv: SKIM, go: 'by', open: [2, 'BROUGHT DOWN'], ...(i > 1 ? { end: [1, 'OFF BALANCE'] } : {}) }]) },
    { n: 'perch', tip: 'IT LANDED SHORT', far: 11, l: [[0, 1.5, 0.7, 0.8, 15, 'to', { min: 1.05, on: 'blows', mv: COIL, go: 'short', open: [2, 'OFF BALANCE'] }]] },
  ],
};
for (const l of Object.values(LATE)) for (const s of l) for (const b of s.l) b.s = s;
// what it plays next: all of it once before anything comes again, never the same twice running, and once it has breathed in, the new ones come first
const mix = (l) => { l = [...l]; for (let i = l.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [l[i], l[j]] = [l[j], l[i]]; } return l; };
export function deal(f, base) { if (f.dkP !== f.ph2) { f.dkP = f.ph2; f.dk = null; } if (!f.dk?.length) { const a = f.ph2 ? mix([...LATE[f.rv.style], ...(f.also && f.also !== f.rv.style ? LATE[f.also] : [])]) : [], b = mix(base), l = []; l.push(...a, ...b); if (l[0] === f.dkL && l.length > 1) l.push(l.shift()); f.dk = l; } return f.dk; }
// the next one that can be begun from here. Some of them want room
export function draw(f, base, d) { const l = deal(f, base), ok = (s) => s !== f.dkL && (!s.near || d >= s.near), i = Math.max(0, l.findIndex(ok)), s = l.splice(i, 1)[0]; f.dkL = s; if (s.n) f.lateN = (f.lateN || 0) + 1; return s; }
// how far off it can start what it has in mind
export const from = (f, base, d) => { if (!f.ph2) return 0; const s = deal(f, base)[0]; return s.near > d || s === f.dkL ? 0 : s.far || 0; };

// ---------------------------------------------- where the body goes
const flat = (o, a, b) => { o.subVectors(b, a).setY(0); const l = o.length() || 1; return o.divideScalar(l); };
export function depart(f, a, k) { const t = f.tgt; if (!t) return; const G = f.go = { k, a, A: f.pos.clone(), h: 0, s: f.strafe, r: Math.max(1, f.pos.distanceTo(t.pos)) }, g = f.g; if (k === 'up') { G.at = { p: t.pos.clone(), r: 2.6, t: 9, team: 1, T: a.land ? a.land - g.crowd_.now : 1.6 }; } if (k === 'up' || k === 'over' || k === 'short') g.au.play('jump', f.pos); else g.au.play('dash', f.pos); if (k === 'by' || k === 'run') f.strafe *= -1; g.fx.puff(f.pos, 6, g.dust, 0.5, 3); }
// called every time the body is about to be drawn: here is where it stands by now
export function travel(f, dt) { const G = f.go, g = f.g, t = f.tgt, w = g.w; if (!G) return; const a = G.a, P = f.pos; if (f.atk !== a || !t || f.dead || f.held || f.stagT > 0) return fall(f); const q = a.t / a.dur, mid = (a.w + a.h) / 2, x0 = P.x, z0 = P.z; let lift = 0, face = 1;
  if (G.k === 'past' || G.k === 'over') { const T = a.w * (G.k === 'over' ? 0.72 : 0.5), e = clamp(q / T); if (!G.B) { const F = flat(_a, G.A, t.pos); G.B = t.pos.clone().addScaledVector(F, G.k === 'over' ? 2.2 : 2.5); G.B.x += -F.z * G.s * 0.5; G.B.z += F.x * G.s * 0.5; } if (q > T) { G.k = ''; f.yaw = f.wayTo(t); G.end = 1; } else { const u = G.k === 'over' ? e : e * e * (3 - 2 * e), sd = G.k === 'past' ? Math.sin(e * Math.PI) * 0.75 * G.s : 0, F = flat(_a, G.A, G.B); P.x = G.A.x + (G.B.x - G.A.x) * u - F.z * sd; P.z = G.A.z + (G.B.z - G.A.z) * u + F.x * sd; if (G.k === 'over') { lift = Math.sin(e * Math.PI) * 2.7; G.flip = e * Math.PI * 2; } face = e > 0.55 ? 2 : 1; if (G.k === 'past') { _b.copy(P); _b.y += 1.1; _c.copy(G.A); _c.y += 1.1; g.fx.line([_c.clone(), _b.clone()], 0.02, f.hot, 0.5); } } }
  else if (G.k === 'round') { const T = a.w * 0.8, e = smooth(0, T, q); G.an ??= Math.atan2(G.A.x - t.pos.x, G.A.z - t.pos.z); const A = G.an + e * 1.35 * G.s, r = G.r + (2 - G.r) * e; if (q < T + 0.02) { P.x = t.pos.x + Math.sin(A) * r; P.z = t.pos.z + Math.cos(A) * r; face = 2; } }
  else if (G.k === 'by' || G.k === 'run') { const run = G.k === 'run', s = a.w - (run ? 0.3 : 0.16); if (q < s) { if (G.r > 4.6 || G.r < 3.4) { const F = flat(_a, t.pos, P), r = Math.hypot(P.x - t.pos.x, P.z - t.pos.z), n = r + ((run ? 5 : 4) - r) * (1 - Math.exp(-6 * dt)); P.x = t.pos.x + F.x * n; P.z = t.pos.z + F.z * n; } G.A.copy(P); face = 2; if (run && q > s * 0.35 && (G.st = (G.st || 0) + dt) > 0.24) { G.st = 0; g.fx.puff(P, 5, g.dust, 0.5, 3); g.au.play('land', P, 0.5); } } else { if (!G.B) { const F = flat(_a, G.A, t.pos), o = run ? 0.15 : 0.75; G.M = t.pos.clone().addScaledVector(F, run ? -1 : -0.2); G.M.x += -F.z * o * G.s; G.M.z += F.x * o * G.s; G.B = t.pos.clone().addScaledVector(F, run ? 5 : 4.4); f.yaw = f.wayTo(t); g.au.play('dash', P); } const e = q < mid ? (q - s) / (mid - s) : (q - mid) / (1 - mid), p = q < mid ? G.A : G.M, r = q < mid ? G.M : G.B, u = q < mid ? e * e * 0.5 + e * 0.5 : 1 - (1 - e) * (1 - e); P.x = p.x + (r.x - p.x) * u; P.z = p.z + (r.z - p.z) * u; face = 0; if (Math.random() < 0.6) g.fx.puff(P, 1, g.dust, 0.4, 1.4); } }
  else if (G.k === 'short') { const T = a.w * 0.42, e = clamp(q / T); if (!G.B) { const F = flat(_a, t.pos, G.A); G.B = t.pos.clone().addScaledVector(F, 4); } if (q > T) { G.k = ''; g.fx.puff(P, 6, g.dust, 0.5, 3); g.au.play('land', P, 0.5); } else { P.x = G.A.x + (G.B.x - G.A.x) * e; P.z = G.A.z + (G.B.z - G.A.z) * e; lift = Math.sin(e * Math.PI) * 1.6; face = 2; } }
  else if (G.k === 'up') { const D = (mid - q) * a.dur, up = smooth(0.1 * a.w, 0.42 * a.w, q); if (q > 0.1 * a.w && !G.on) { G.on = 1; G.at.t = D; g.hazards.push(G.at); g.au.play('warn', P); } if (G.on) { G.at.t = Math.max(D, 0.01); if (D < 0) G.at.t = -1; } if (D > 0.52) G.at.p.lerp(t.pos, 1 - Math.exp(-7 * dt)); const e = smooth(0.14, 0, D); P.x += (G.at.p.x - P.x) * (up > 0.9 ? 1 - Math.exp(-14 * dt) : up * 0.2); P.z += (G.at.p.z - P.z) * (up > 0.9 ? 1 - Math.exp(-14 * dt) : up * 0.2); lift = 6.5 * up * (1 - e); face = 2; if (D <= 0 && !G.hit) { G.hit = 1; G.k = ''; f.crashed(G.at.p, 2.6); } }
  if (Math.abs(mid - q) * a.dur < 0.1 && G.k !== 'up' && P.distanceTo(t.pos) < f.T.reach + 0.4) a['s' + t.id] = 1; // it goes by too fast for the blade to be asked
  w.push(P.x, P.z, f.r); P.x = w._px; P.z = w._pz; const y = w.H(P.x, P.z); P.y = y + lift; G.h = lift; if (dt > 0) f.vel.set((P.x - x0) / dt, 0, (P.z - z0) / dt).clampLength(0, 11); if (face === 2) f.yaw = f.wayTo(t); if (face) f.dir.set(Math.sin(f.yaw), 0, Math.cos(f.yaw)); if (!G.k) f.go = null; }
// stopped half way, it comes down where it is
export function fall(f) { const G = f.go; if (!G) return; f.go = null; if (G.at) G.at.t = -1; if (G.h > 0.3) { f.grounded = false; f.vel.set(0, -2, 0); f.leaping = 0; } }

// ---------------------------------------------- how it is held
// a: the blow, s: -1 drawn back, 1 swung. Over what the arms would do by themselves
export function hold(f, a, o, hl, hr, ch, F, R) { const W = f.weapon, k = f.k, q = a.t / a.dur, w = smooth(0, a.w * 0.5, q), e = smooth(a.w, a.h, q), end = smooth(a.h, 1, q), put = (v, x, y, z) => v.copy(ch).addScaledVector(R, x * k).addScaledVector(F, z * k).setY(ch.y + y * k), g = f.g; const m = a.mv;
  if (m === LOW) { W.dir.y -= 0.42 * w; W.dir.normalize(); hr.y -= 0.5 * k * w; hl.copy(hr).addScaledVector(W.dir, -0.3 * k); o.crouch = Math.max(o.crouch, 0.75 * w); o.chestPitch += 0.3 * w; scrape(f, W, q < a.h); }
  else if (m === SPIN) { W.dir.copy(R).addScaledVector(F, 0.35).addScaledVector(UP, -0.26).normalize(); W.side.copy(F).negate(); put(hr, 0.3, -0.5, 0.3); hl.copy(hr).addScaledVector(W.dir, -0.32 * k); o.crouch = Math.max(o.crouch, 0.55 * w); o.stance = 1.3; o.chestPitch += 0.14 * w; o.chestRoll += 0.18 * w; o.chestYaw = 0; o.hipYaw = 0; scrape(f, W, q < 0.95); }
  else if (m === RIP) { const up = e, sh = Math.sin(f.age * 50) * 0.02 * w * (1 - e); W.dir.copy(F).multiplyScalar(0.72 + 0.1 * up).addScaledVector(UP, -0.78 + 1.75 * up).normalize(); W.side.copy(UP); put(hr, 0.08, -0.5 + sh + 0.95 * up, 0.42 + 0.1 * up); hl.copy(hr).addScaledVector(W.dir, -0.32 * k); o.crouch = Math.max(o.crouch, 0.8 * (1 - up)); o.chestPitch += 0.62 * (1 - up) - 0.3 * up; o.chestYaw = 0; if (q < a.w && Math.random() < 0.5) g.fx.sparks(_a.copy(W.tip), UP, 2, C.gold, 4); }
  else if (m === CROSS) { const c = smooth(0, a.w * 0.22, q) * (1 - smooth(a.w * 0.86, a.w, q)); if (c > 0) { _a.copy(UP).multiplyScalar(0.8).addScaledVector(R, -0.62).addScaledVector(F, 0.12).normalize(); W.dir.lerp(_a, c).normalize(); put(_b, 0.16, -0.1, 0.42); hr.lerp(_b, c); f.crs = c; o.crouch = Math.max(o.crouch, 0.35 * c); o.chestPitch += 0.12 * c; o.chestYaw *= 1 - c; } else f.crs = 0; }
  else if (m === FALL) { W.dir.copy(UP).multiplyScalar(-1).addScaledVector(F, 0.18).normalize(); W.side.copy(R); put(hr, 0.06, 0.32 - 0.75 * e, 0.3); hl.copy(hr).addScaledVector(UP, 0.16 * k); o.crouch = Math.max(o.crouch, 0.9 * Math.max(1 - smooth(0, 0.12, q), e)); o.chestPitch += 0.35; }
  else if (m === COIL) { const c = w * (1 - e); W.dir.copy(F).addScaledVector(UP, -0.12 * c).normalize(); put(_b, 0.36, -0.42, -0.5); hr.lerp(_b, c); put(_b, -0.1, -0.7, 0.62); hl.lerp(_b, c); o.crouch = Math.max(o.crouch, 1.05 * c); o.chestPitch += 0.5 * c; }
  else if (m === HOLD) { const c = w * (1 - e), sh = q > a.w * 0.45 ? Math.sin(f.age * 38) * 0.014 * c : 0; put(_b, 0.24, 0.3 + sh, -0.42); hr.lerp(_b, c); W.dir.copy(F).addScaledVector(UP, -0.16 * c).normalize(); put(_b, -0.16, 0.1, 0.62); hl.lerp(_b, c); o.crouch = Math.max(o.crouch, 0.45 * c); o.chestYaw -= 0.4 * c; o.tall = 0; if (c > 0.9 && Math.random() < 0.35) g.fx.p(1, W.tip.x + rnd(-0.1, 0.1), W.tip.y, W.tip.z + rnd(-0.1, 0.1), 0, 0.5, 0, 0.05, 0.5, f.hot); }
  else if (m === BULL) { const c = w * (1 - end); W.dir.copy(F).multiplyScalar(-0.75).addScaledVector(R, 0.5).addScaledVector(UP, -0.3).normalize(); W.side.copy(R); put(hr, 0.42, -0.5, -0.32); hl.copy(hr).addScaledVector(W.dir, -0.1 * k); put(_b, -0.3, -0.1, 0.36); hl.lerp(_b, c); o.chestYaw = 0.95 * c; o.chestPitch += 0.5 * c; o.crouch = Math.max(o.crouch, 0.6 * c); scrape(f, W, true); }
  else if (m === SKIM) { const c = w * (1 - e); o.crouch = Math.max(o.crouch, 0.85 * Math.max(c, e * (1 - end))); o.chestPitch += 0.4 * w * (1 - end); if (c > 0) { W.dir.addScaledVector(F, -0.6 * c).normalize(); } }
  o.gripR.copy(W.dir); if (m !== COIL && m !== HOLD && m !== BULL) o.gripL.copy(W.dir); }
// steel along the ground: you hear that it is coming low, and you see it
function scrape(f, W, on) { const g = f.g; if (!on || f.cd > 30 || (f.scT = (f.scT || 0) + (g.dt || 0.016)) < 0.03) return; f.scT = 0; const y = g.w.H(W.tip.x, W.tip.z); if (W.tip.y > y + 0.75) return; g.fx.sparks(_c.set(W.tip.x, y + 0.05, W.tip.z), UP, 3, C.gold, 5); }
// how far round it has turned, for the ones that go round with it
export const spin = (a) => { if (a?.mv !== SPIN) return 0; const q = a.t / a.dur, m = (a.w + a.h) / 2; return -1.2 * smooth(0, a.w, q) * (q < a.w ? 1 : 1) + (Math.PI * 2) * smooth(a.w * 0.9, a.h + 0.12, q) + 1.2 * smooth(m, 1, q); };
// it went under you, or round behind you
export function missed(f, a, p) { const g = f.g, m = a.mv; if (m !== LOW && m !== SPIN) return false; const d = Math.hypot(p.pos.x - f.pos.x, p.pos.z - f.pos.z); if (!p.grounded && p.pos.y > Math.min(f.pos.y, g.w.H(p.pos.x, p.pos.z)) + 0.34) { p.over?.(f); return 'over'; } if (m === SPIN && d < 1.6) { if (!(p.inT > g.time)) { p.inT = g.time + 0.5; p.gain?.(5); p.critT = Math.max(p.critT || 0, 1.2); g.au.play('still', p.pos, 0.8); g.hud?.note('INSIDE IT'); } return 'in'; } return false; }
