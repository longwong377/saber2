// The end of something enormous. When the last blow on a giant is yours, you go up, and each blade has its own way of coming down.
// Only alone: with friends the field cannot stop for one of you. Everything here is short, and at the end of it the giant dies as it always did.
import { v3, UP, rnd, clamp, lerp, smooth } from './util.js';
import { C } from './battle.js';

const _a = v3(), _b = v3(), _l = v3();
const size = (f) => clamp(f.r ?? 4, 3, 7);
// how far out you must be to have all of it in front of you
const OUT_ = { giant: 9, king: 9, queen: 9, bore: 9.5, organG: 10 };
// one long bright line through it, along the way the blade went
const line = (g, c, d, R, w = 1.6) => { for (let i = -7; i <= 7; i++) { const p = c.clone().addScaledVector(d, i / 7 * R); g.fx.glow(p, C.hot, w * (1.15 - Math.abs(i) / 9), 0.4, 1.5); if (i % 2) g.fx.sparks(p, UP, 7, C.gold, 9); } };

// what each one does: [when, where, how the way there bows upward, what happens on arriving]
const WAYS = {
  fang: (o) => [[0.55, o.top, 5], [0.95, o.top, 0], [1.2, o.far, 0, (q) => q.cut(1)]],
  twins: (o) => { const l = [[0.45, o.ring(0), 3]]; for (let i = 1; i < 8; i++) l.push([0.45 + i * 0.15, o.ring(i), 0, (q) => q.cut(0.35)]); l.push([1.85, o.far, 2, (q) => q.cut(0.8)]); return l; },
  jaw: (o) => [[0.45, o.top, 4], [0.7, o.top, 0, (q) => q.spin()], [0.95, o.low, 0, (q) => q.cut(0.7)], [1.3, o.top, 1, (q) => q.spin()], [1.55, o.far, 0, (q) => q.cut(1)]],
  maul: (o) => [[0.7, o.high, 5], [1.15, o.high, 0], [1.38, o.far, 0, (q) => q.slam()]],
  bare: (o) => { const l = [[0.45, o.face, 3]]; for (let i = 0; i < 9; i++) l.push([0.6 + i * 0.1, o.face.clone().add(_a.set(rnd(-0.4, 0.4), rnd(-0.5, 0.5), rnd(-0.4, 0.4))), 0, (q) => q.fist(i)]); l.push([1.85, o.face, 0], [2.0, o.back, 1, (q) => q.palm()]); return l; },
};

export function coup(f, o = {}) {
  const g = f.g, P = g.P; if (f.coup_) return f.coup_ === 1; if (g.net || g.players.length > 1 || !P || o.src !== P || P.dead || P.away || P.mount || P.camOverride || P.lock || g.scene || g.finale || g.pvp || f.team === (P.team || 0) || P.pos.distanceTo(f.pos) > 45) return false;
  { const m = f.center(_a); if (m.y < g.w.surf(m.x, m.z) + 0.3) return false; } /* nothing to jump on while it is under the ground */
  f.coup_ = 1; f.hp = 1; const w = g.w, S = size(f), c = f.center(v3()), from = P.pos.clone(), F = v3().subVectors(c, from).setY(0); if (F.lengthSq() < 0.1) F.copy(P.FF).setY(0); F.normalize(); const R = v3(F.z, 0, -F.x);
  { const y = w.surf(c.x, c.z); c.y = clamp(c.y, y + 1.6, y + 16); } const on = (d, h = 0) => { const p = c.clone().addScaledVector(F, d); const m = w.rim ? Math.hypot(p.x, p.z) / (w.rim - 2) : 0; if (m > 1) { p.x /= m; p.z /= m; } p.y = w.surf(p.x, p.z) + h; return p; };
  const E = OUT_[f.type] ?? S + 3, up = (d, h, x = 0) => { const p = on(-d); p.addScaledVector(R, x); p.y = Math.max(w.surf(p.x, p.z) + 1.5, c.y + h); return p; };
  const at = { top: up(E + 1, 3), high: up(E, 9), low: on(S * 0.9, 1.2), far: on(E + 3), back: on(-E - 4), face: up(E * 0.72, -1), ring: (n) => up(E * 0.8, 4 - n * 0.7, n % 2 ? 3.6 : -3.6) };
  const form = P.bare ? 'bare' : WAYS[P.form] ? P.form : 'fang', way = WAYS[form](at), last = way[way.length - 1][0], FALL = last + 0.62, OUT = FALL + 0.8; let t = 0, i = 0, a = from, dead = 0, over = 0, t0 = 0;
  const hit = (k) => { f.flash = 0.8; g.freeze(0.03 + 0.05 * k); g.shake(0.25 + 0.55 * k); g.app.gfx.fin.uKick.value = Math.max(g.app.gfx.fin.uKick.value, 0.2 + 0.3 * k); };
  const q = {
    cut(k) { const d = v3().subVectors(P.pos, a).normalize(); if (d.lengthSq() < 0.1) d.copy(F); P.act = null; P.startSlash(g.input); P.strike?.(k); line(g, c, k < 0.5 ? _b.crossVectors(d, UP).addScaledVector(UP, rnd(-0.8, 0.8)).normalize().clone() : d, S * (0.7 + 0.5 * k), 1 + k); g.au.play('cut', c, 1); if (k > 0.6) g.au.play('rend', c, 1); hit(k); },
    spin() { P.act = { k: 'drill', t: 0, dur: 0.5, id: P.nid++ }; g.au.play('whoosh', P.pos, 1); },
    slam() { P.act = null; P.startSlash(g.input); g.au.play('boom', c, 1.3); g.fx.ring(c, UP, 1, S + 10, 3, 0.6, C.gold, 1.2); g.fx.puff(P.pos, 30, g.dust, 2, 12); g.impulse?.(P.pos.clone(), 10, 9); line(g, c, UP, S, 2); hit(1); },
    fist(n) { P.act = null; P.fi?.start(n % 2 ? 'cross' : 'jab'); g.au.play('hit', c, 0.9); g.fx.sparks(P.center(v3()).addScaledVector(F, 0.9), F, 9, C.gold, 8); g.fx.ring(P.center(v3()).addScaledVector(F, 0.9), F, 0.2, 1.6, 0.5, 0.2, C.hot, 1); hit(0.1); },
    palm() { P.act = null; P.fi?.start('palm'); const p = P.center(v3()).addScaledVector(F, 1); for (let n = 0; n < 4; n++) g.after(n * 0.05, () => g.fx.ring(p.clone().addScaledVector(F, n * S * 0.5), F, 0.5, 3 + n * 1.6, 1.3, 0.45, C.gold, 1)); g.au.play('boom', c, 1.2); hit(1); },
  };
  const clean = () => { if (over) return; over = 1; P.lock = false; if (P.camOverride === cam) P.camOverride = null; };
  const fall = () => { if (dead) return; dead = 1; f.coup_ = 2; delete f.update; delete f.hurt; f.hp = 0; if (f.type === 'bore') f.h?.copy(F); /* the length of it falls away from the eye */ f.die(o); };
  const eye = v3(), look = v3(), held = P.pos.clone().addScaledVector(F, -5).setY(P.pos.y + 2), side = rnd(-1, 1) < 0 ? -1 : 1; let set = 0;
  const cam = (cm, dt) => { const end = smooth(last - 0.1, last + 0.35, t); /* close to you while you are in the air, then from the ground in front of you, with it behind your back */
    /* over your shoulder, so that you are always between it and the eye. It hangs back on the way through */
    const through = v3().subVectors(P.pos, c).setY(0).dot(F) > -E * 0.6 && t < last; if (!through) held.copy(P.pos).addScaledVector(F, -4.6).addScaledVector(R, side * 2.2).setY(P.pos.y + 0.9); _a.copy(held); _a.y = Math.max(_a.y, w.surf(_a.x, _a.z) + 0.8); _l.lerpVectors(P.pos, c, through ? 0.15 : 0.1); _l.y += 1.1;
    if (end > 0) { const D = P.FF.clone().setY(0).normalize(), X = _b.set(D.z, 0, -D.x); const e = P.pos.clone().addScaledVector(D, 4.2 + 0.5 * Math.max(0, t - last)).addScaledVector(X, 1.5 * side); e.y = Math.max(w.surf(e.x, e.z) + 0.5, P.pos.y + 0.75); _a.lerp(e, end); _l.lerp(e.copy(P.pos).lerp(c, 0.22).setY(lerp(P.pos.y + 1.5, c.y, 0.3)), end); }
    if (!set) { set = 1; eye.copy(cm.position); look.copy(_l); } const k = 1 - Math.exp(-(end > 0.05 ? 13 : 10) * dt); eye.lerp(_a, k); look.lerp(_l, k); eye.y = Math.max(eye.y, w.surf(eye.x, eye.z) + 0.4); cm.position.copy(eye); cm.up.set(0, 1, 0); cm.lookAt(look); cm.updateMatrixWorld(); };
  f.atk = null; f.tele = 0; g.dropToken?.(f); f.hurt = () => 0; f.update = (dt) => { f.age = (f.age || 0) + dt * 0.25; f.flash = Math.max(0, (f.flash || 0) - dt * 6); };
  g.bolts.length = 0; g.hazards.length = 0; g.waves.length = 0; P.lock = true; P.act = null; P.guard = false; P.camOverride = cam; P.inv = Math.max(P.inv, OUT + 1); g.freeze(0.14); g.au.play('jump', P.pos); g.au.play('knell', c, 0.9); g.fx.ring(P.pos.clone().setY(P.pos.y + 0.2), UP, 0.4, 5, 1, 0.4, C.gold, 1);
  g.actors.push({ blow() {}, update(dt) { if (over) return false; if (P.dead || g.dead || f.dead && !dead) { fall(); clean(); return false; } t += dt; for (const e of g.fighters) if (e !== f && e.team !== (P.team || 0)) e.froz = Math.max(e.froz || 0, 0.1);
    while (i < way.length && t >= way[i][0]) { P.pos.copy(way[i][1]); way[i][3]?.(q); a = way[i][1]; t0 = way[i][0]; i++; }
    if (i < way.length) { const [T, b, bow] = way[i], k = clamp((t - t0) / (T - t0)), e = bow ? 1 - (1 - k) ** 2 : k * k; P.pos.lerpVectors(a, b, e); P.pos.y = Math.max(P.pos.y, w.surf(P.pos.x, P.pos.z)); P.pos.y += bow * Math.sin(k * Math.PI) * 0.35; P.grounded = false; if (bow) P.flipT = Math.max(P.flipT, 0.42 * (1 - k)); } else if (t < FALL) { P.pos.copy(way[way.length - 1][1]); P.grounded = true; }
    if (t < FALL) { P.vel.set(0, 0, 0); P.body?.setTranslation({ x: P.pos.x, y: P.pos.y + 0.9, z: P.pos.z }, false); } const to = t > last + 0.08 ? Math.atan2(P.pos.x - c.x, P.pos.z - c.z) : Math.atan2(c.x - P.pos.x, c.z - P.pos.z); P.ay = P.yaw = i >= way.length ? P.ay + Math.atan2(Math.sin(to - P.ay), Math.cos(to - P.ay)) * (1 - Math.exp(-14 * dt)) : to; P.ap = 0;
    if (t > FALL) fall(); if (t > OUT) { clean(); return false; } return true; } });
  return true; }

