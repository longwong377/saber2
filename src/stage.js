// How the great ones come on, and how they go. Short, and any button cuts it.
import { v3, clamp, smooth, lerp, rnd, hex, UP, TAU } from './util.js';
import { C } from './battle.js';

const _a = v3(), _b = v3();
// how far off, how low, where the look starts and ends, seconds
const SHOT = { giant: [27, 1.4, 5, 13, 3.4], bore: [19, 1.2, 0.5, 5, 3], king: [21, 1.2, 1, 11, 3.4], organG: [29, 1.6, 3, 12, 3.4], queen: [23, 1.6, 4, 10, 3.2], conductor: [8.6, 0.9, 1, 3.5, 3], rival: [3.6, 1.0, 0.5, 1.5, 2.4] };
const local = (g) => g.players.filter(p => !p.remote && !p.dead);
const skip = (g) => { const h = g.app?.input?.hit; return h && (h.has('attack') || h.has('jump') || h.has('dash')); };

// one camera move that owns the players it takes, and always gives them back
function take(g, T, shot, end) {
  const l = local(g); if (!l.length) return end?.(); const t0 = g.app.now; let over = false; const done = () => { if (over) return; over = true; for (const p of l) { p.camOverride = null; p.away = p.away0 ?? false; p.camIn = { p: g.gfx.cam.position.clone(), q: g.gfx.cam.quaternion.clone(), t: 0 }; p.inv = Math.max(p.inv, 0.8); } end?.(); };
  for (const p of l) { p.release(); p.act = null; p.away0 = false; p.away = true; p.vel.set(0, 0, 0); p.camOverride = (cam) => { const t = g.app.now - t0; if (t >= T || (t > 0.35 && skip(g))) { shot(cam, 1); done(); return; } shot(cam, t / T); const k = g.shk * g.shk; cam.rotateX(Math.sin(t * 40) * 0.025 * k); cam.updateMatrixWorld(); }; }
  g.after(T * 3 + 1, done); return done;
}

export function reveal(g, f, type, name, sub) {
  const S = SHOT[type] || SHOT.giant, P = g.P, w = g.w; f.cool = Math.max(f.cool || 0, S[4]); if (f.spec !== undefined) f.spec = Math.max(f.spec, S[4] + 2);
  const dust = (r, n) => { for (let i = 0; i < n; i++) { const a = i / n * TAU, x = f.pos.x + Math.cos(a) * r, z = f.pos.z + Math.sin(a) * r; g.fx.puff(_a.set(x, w.surf(x, z) + 0.4, z), 4, g.dust, 1.8, 6); } };
  if (type === 'giant') { f.hgt = 46; g.after(1.5, () => { g.shake(1.2); g.au.play('boom', f.pos, 1.4); dust(9, 14); g.w.mark(f.pos.x, f.pos.z, f.pos.x, f.pos.z, 7, 0, 0.25, 1); }); }
  else if (type === 'rival') { f.armedR = false; f.lostT = 1.05; }
  else if (type === 'conductor') g.after(0.9, () => { g.fx.ring(f.center(v3()), UP, 1, 16, 3, 0.9, C.red, 1.2); g.au.play('ignite', f.pos); });
  else { dust(type === 'king' ? 6 : 4, 12); g.shake(0.9); g.after(0.8, () => { dust(5, 12); g.shake(0.7); }); }
  g.au.play('toll', f.pos, 2); g.after(S[4] * 0.45, () => { if (!f.dead) { g.hud?.banner(name.toUpperCase(), sub); g.au.play('horn', f.pos); } });
  const to = v3().subVectors(P.pos, f.pos).setY(0).normalize(), a0 = Math.atan2(to.x, to.z), side = Math.random() < 0.5 ? 1 : -1; const look = v3();
  return take(g, S[4], (cam, k) => { const e = smooth(0, 1, k), a = a0 + side * lerp(0.75, 0.22, e), D = S[0] * lerp(1, 0.86, e); const c = _a.set(f.pos.x + Math.sin(a) * D, 0, f.pos.z + Math.cos(a) * D); w.push(c.x, c.z, 0.8); c.x = w._px; c.z = w._pz; c.y = w.surf(c.x, c.z) + S[1]; cam.position.copy(c); const gy = w.surf(f.pos.x, f.pos.z); look.set(f.pos.x, gy + lerp(S[2], S[3], e), f.pos.z); cam.up.set(0, 1, 0); cam.lookAt(look); cam.updateMatrixWorld(); });
}

// light comes out of it before it goes
export function farewell(g, f, type, end) {
  const c = f.center(v3()).clone(), S = SHOT[type] || SHOT.giant, big = S[0] > 15, col = f.hot || (type === 'conductor' ? hex(0xfff0d0).multiplyScalar(3) : C.gold), T = big ? 3.2 : 2.6; const rays = Array.from({ length: big ? 14 : 9 }, () => ({ d: v3(rnd(-1, 1), rnd(-0.15, 1), rnd(-1, 1)).normalize(), t: rnd(0, 0.5), w: rnd(0.6, 1.4) })); const t0 = g.app.now; let burst = 0;
  g.slowT = Math.max(g.slowT, big ? 1.5 : 1.2); for (const q of g.fighters) if (q.team === 1 && !q.dead && q !== f) { q.stagT = Math.max(q.stagT, 2.5); q.atk = null; }
  g.actors.push({ blow() {}, update() { const t = g.app.now - t0; if (t > 1.15 && !burst) { burst = 1; g.fx.ring(c, UP, 1, big ? 60 : 26, big ? 12 : 5, 1.6, col, 2); g.fx.glow(c, C.white, big ? 14 : 2.6, 0.5, big ? 2.2 : 1.4); g.au.play('choir', c); g.au.play('boom', c, 1.3); g.shake(1); g.impulse(c, big ? 26 : 14, big ? 12 : 8, UP); for (let i = 0; i < 40; i++) g.fx.p(3, c.x + rnd(-2, 2), c.y + rnd(-2, 2), c.z + rnd(-2, 2), rnd(-9, 9), rnd(2, 13), rnd(-9, 9), 0.06, rnd(1.5, 3), col); } return t < T + 0.6; },
    draw() { const t = g.app.now - t0, L = big ? 34 : 13; const fade = clamp(1.6 - t) ; if (fade > 0) for (const r of rays) { const k = clamp((t - r.t) * 1.8); if (k <= 0) continue; g.fx.line([c, _b.copy(c).addScaledVector(r.d, L * k).clone()], (big ? 0.5 : 0.16) * r.w * fade, col, 0.75 * fade); } g.gfx.light(c, col, big ? 40 : 18, 3 * clamp(2.2 - t)); g.fx.glow(c, col, (big ? 7 : 1.1) * clamp(t * 2) * clamp(2 - t), 0.05, 1.2); } });
  const P = g.P, cam0 = g.gfx.cam.position.clone(), to = v3().subVectors(cam0, c).setY(0).normalize(), a0 = Math.atan2(to.x, to.z), look0 = cam0.clone().addScaledVector(P.F || to, 12), look = v3(), w = g.w;
  return take(g, T, (cam, k) => { const e = smooth(0, 0.45, k), a = a0 + k * 0.8, D = big ? S[0] * 1.05 : S[0] * 1.7; const x = c.x + Math.sin(a) * D, z = c.z + Math.cos(a) * D; _a.set(x, w.surf(x, z) + (big ? 3 : 1.5), z); cam.position.lerpVectors(cam0, _a, e); const h = w.surf(cam.position.x, cam.position.z) + 0.4; if (cam.position.y < h) cam.position.y = h; look.lerpVectors(look0, c, smooth(0, 0.3, k)); cam.up.set(0, 1, 0); cam.lookAt(look); cam.updateMatrixWorld(); }, end);
}
