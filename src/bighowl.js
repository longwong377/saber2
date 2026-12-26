// The howl, when it comes: the day goes out, everybody stops, and whoever was already failing goes down as it reaches them.
// Then your song plays itself, and on the last of it everybody still near you is thrown.
import { v3, UP, rnd, clamp, damp } from './util.js';
import { C } from './battle.js';
import { G } from './gfx.js';
import { shaken } from './nerve.js';

// by bar, one to four: how far, how hurt you must be to go down, how hard the end of it lands
const FAR = [10, 13, 16, 20], WEAK = [0.4, 0.55, 0.75, 1], END = [16, 30, 48, 80];
const plain = (f) => !(f.T.boss || f.isRival || f.T.duel || f.T.thing || f.type === 'giant' || f.great || f.held);
const foes = (g, p, R) => g.fighters.filter(f => f.team !== (p.team || 0) && !f.dead && f.pos.distanceTo(p.pos) < R + (f.r ?? 0.4));

export function howlOut(p, b) { const g = p.g, R = FAR[b]; if (p.wsong.mine) { g.night_ = { b, t: 0 }; g.freeze((g.net ? 0.08 : 0.16) + 0.05 * b); g.au.play('knell', p.pos, 0.7 + 0.15 * b); g.au.c && g.au.dip?.(g.au.c.currentTime + 0.02, 0.35, 0.5 + 0.2 * b); }
  if (p.remote) return; shaken(g, p.pos, R * 1.25, 0.5 + 0.25 * b, p.team ? 0 : 1); for (const f of foes(g, p, R)) { if (!plain(f) || f.hp > f.maxhp * WEAK[b]) continue; const d = f.pos.distanceTo(p.pos); g.after(0.06 + d * 0.032, () => { if (f.dead || p.dead) return; const dir = v3().subVectors(f.pos, p.pos).setY(0).normalize(), at = f.center(v3()); g.fx.sparks(at, UP, 14, C.gold, 7); g.fx.glow(at, C.gold, 1.4, 0.25, 1); f.hurt(f.hp + (f.bub > 0 ? f.bub : 0) + 1, { dir, src: p, kind: 'howl', heavy: true, at, imp: dir.clone().multiplyScalar(7).setY(4) }); }); } }

export function howlEnd(p, b) { const g = p.g, R = FAR[b] * 0.8, o = p.center(v3()); if (p.wsong.mine) g.freeze(0.05 + 0.03 * b); g.shake(0.4 + 0.2 * b, o); g.au.play('boom', p.pos, 0.6 + 0.2 * b); g.fx.ring(o, UP, 0.8, R, 2.4, 0.55, C.gold, 1); g.fx.puff(p.pos, 8 + 6 * b, g.dust, 1.2, 8);
  if (p.remote) return; for (const f of foes(g, p, R)) { if (f.held) continue; const dir = v3().subVectors(f.pos, p.pos).setY(0).normalize(), k = 1 - 0.5 * clamp(f.pos.distanceTo(p.pos) / R); f.hurt(END[b] * k * p.m.slam, { dir, src: p, kind: 'howl', heavy: true, at: f.center(v3()), poise: 30 + 20 * b }); if (!f.dead && plain(f)) f.launch(dir.multiplyScalar((9 + 3 * b) * k).setY(5 + b), rnd(-4, 4)); } }

// The light. Whatever anybody else sets it to is what it goes back to: only what was written here is ever undone
const DAY = new Map(); let dark = 0;
const tint = (c, r, g, b) => { let m = DAY.get(c); if (!m) DAY.set(c, m = { was: c.clone(), out: c.clone() }); else if (!m.out.equals(c)) m.was.copy(c); c.setRGB(m.was.r * r, m.was.g * g, m.was.b * b); m.out.copy(c); };
let aur = null;
export function howlSky(gfx, g, dt) { const n = g?.night_, u = gfx.pComp?.u; if (!u) return; let want = 0; if (n) { n.t += dt; if ((g.P?.wsong?.hw || n.t < 1.1) && !g.P?.dead) want = [0.45, 0.65, 0.85, 1][n.b]; else if (dark < 0.004) g.night_ = null; } dark = g ? damp(dark, want, want > dark ? 11 : 1.7, dt) : 0; if (dark < 0.004) dark = 0; if (!dark && !DAY.size) return;
  const k = dark * (gfx.calm ?? 1), m = (a) => 1 + (a - 1) * k; for (const c of [u.uZen.value, u.uHor.value, u.uCloudA.value, u.uCloudB.value]) tint(c, m(0.13), m(0.15), m(0.3)); tint(G.uFogC.value, m(0.16), m(0.18), m(0.36)); tint(G.uFogS.value, m(0.3), m(0.22), m(0.25)); tint(G.uSunC.value, m(0.3), m(0.3), m(0.46)); tint(G.uSkyC.value, m(0.42), m(0.46), m(0.8));
  /* a pale land throws its own light about, and stays day however dark the sky is: there the whole picture goes down with it */ { const f = DAY.get(G.uFogC.value).was, F = gfx.pFin.u, pale = clamp((f.r * 0.3 + f.g * 0.6 + f.b * 0.1 - 0.1) / 0.3), q = F.uGain.value; let e = DAY.get('e'); if (!e) DAY.set('e', e = { was: F.uExp.value, out: NaN, g: q.clone(), go: q.clone() }); else { if (e.out !== F.uExp.value) e.was = F.uExp.value; if (!e.go.equals(q)) e.g.copy(q); } F.uExp.value = e.out = e.was * m(1 - 0.5 * pale); q.set(e.g.x * m(1 - 0.34 * pale), e.g.y * m(1 - 0.16 * pale), e.g.z * m(1 + 0.12 * pale)); e.go.copy(q); }
  if (!aur) aur = { was: G.uAur.value, out: G.uAur.value }; else if (aur.out !== G.uAur.value) aur.was = G.uAur.value; G.uAur.value = aur.out = aur.was + Math.max(0, 0.9 - aur.was) * k; if (!dark) { DAY.clear(); aur = null; } }
