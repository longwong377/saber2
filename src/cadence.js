// Each blade likes to be played its own way. Keep to it and it fills, five cuts deep: faster, harder, brighter.
// The next heavy cut after that lets all of it go at once. Drop the beat and it runs out again.
//   Fang     cut as the last cut lands, not before and not long after
//   Twins    never the same one twice running
//   Longjaw  keep it turning. A blow you parry keeps it turning
//   Maul     every swing that lands makes the next one lighter
import { v3, UP } from './util.js';
import { crescent } from './deeds.js';
import { C } from './battle.js';
export const CADENCE = {
  fang: ['In time', 'Cut again just as the last one lands'], twins: ['Never the same one twice', 'Change who you cut. Against one, change the cut'],
  jaw: ['Keep it turning', 'Cut on, or parry, and it does not stop'], maul: ['Momentum', 'Each swing that lands makes the next one quicker'],
};
const FULL = 5, DMG = { fang: 0.07, twins: 0.03, jaw: 0.05, maul: 0.035 }, FAST = { fang: 0.01, twins: 0.045, jaw: 0.025, maul: 0.055 }, LAST = { fang: 1.6, twins: 1.7, jaw: 1.3, maul: 2.4 };
const up = (p, n = 1) => { const was = p.flow || 0; p.flow = Math.min(FULL, was + n); p.lit = 1; if (p === p.g.P && p.flow > was) p.g.au.rung?.(p.flow - 1, p.flow === FULL); p.flowT = LAST[p.form] || 1.6; if (p.flow === FULL && was < FULL) { const g = p.g, b = p.bl?.[0]; if (b) { g.fx.sparks(b.tip, UP, 22, p.bcHot, 8); g.fx.ring(b.tip, p.F, 0.1, 1.5, 0.5, 0.26, p.bcHot, 1.6); g.fx.glow(b.tip, C.white, 1.1, 0.2, 1.8); } if (p === g.P && (p.fullT = (p.fullT || 0) + 1) < 4) { g.hud?.note('THE BLADE IS FULL'); } } };
export const flowK = (p) => 1 + (p.flow || 0) * (DMG[p.form] || 0);
export function flowing(p, dt) { if (!p.flow) return; if (p.bare || p.dead) { p.flow = 0; return; } p.flowT -= dt; if (p.flowT <= 0) { if (p.flow > 1 && !p.fell_ && p === p.g.P) p.g.au.rung?.(-1); p.fell_ = 1; p.flow = Math.max(0, p.flow - 1); p.flowT = 0.3; } else if (p.flowT > 0.4) p.fell_ = 0; p.lit = Math.max(0, (p.lit || 0) - dt * 5); }
// five strokes across the steel, one for every cut that kept the time, like marks on a stave. They blink before they go out
const _n = v3(), _s = v3(), _l = [v3(), v3()]; export function notches(p) { const g = p.g, b = p.bl?.[0]; if (!p.flow || p.bare || !b || p.remote || g.scene) return; const full = p.flow >= FULL, low = p.flowT < 0.45 ? (Math.sin(p.flowT * 40) > 0 ? 1 : 0.25) : 1, cam = g.gfx.cam.position; const T = p.form === 'twins' && p.bl[1] ? [b, p.bl[1]] : [b]; for (const w of T) { _s.subVectors(w.tip, w.base); const L = _s.length(); _s.cross(_n.subVectors(cam, w.tip)).normalize(); for (let i = 0; i < p.flow; i++) { const k = 0.2 + i * 0.17, last = i === p.flow - 1, h = (0.085 + (last ? (p.lit || 0) * 0.3 : 0) + (full ? 0.045 : 0)) * Math.max(0.8, Math.min(1.3, L)); _n.lerpVectors(w.base, w.tip, k); _l[0].copy(_n).addScaledVector(_s, -h); _l[1].copy(_n).addScaledVector(_s, h); g.fx.line(_l, 0.05, C.dark, 0.9 * low); g.fx.line(_l, 0.024, full ? C.gold : C.white, low); } } }
// everything it held, in the shape of the blade
function loose(p, a) { const g = p.g, d = p.F0.dmg * p.m.dmg, y = v3(p.pos.x, p.pos.y, p.pos.z); p.flow = 0; g.shake(0.35, p.pos); g.au.play('whoosh', p.pos, 1); g.fx.ring(p.center(v3()), p.FF, 0.4, 3, 0.7, 0.35, p.bcHot, 1.5);
  if (p.form === 'fang') crescent(p, p.FF.clone(), d * 1.3, 1.25);
  else if (p.form === 'twins') for (const s of [-1, 1]) crescent(p, p.FF.clone().addScaledVector(p.Rt, s * 0.32).normalize(), d * 0.95, 0.9);
  else g.wave(y, 0, d * (p.form === 'maul' ? 0.75 : 0.9), 17, p.form === 'maul' ? 11 : 7.5, { src: p, col: p.bcHot }); void a; }
export function cadence(p) { p.flow = 0; p.flowT = 0; const tell = () => { const g = p.g, s = g.app?.save, c = CADENCE[p.form]; if (!s || p !== g.P || !c || p.bare) return; const m = s.known ||= {}; if (m['c_' + p.form] || !(s.best?.kills > 20)) return; g.after(12, () => { if (g.finale || g.only || p.dead || m['c_' + p.form]) return; m['c_' + p.form] = 1; g.hud?.hint(c[0], c[1]); }); };
  p.on('form', () => { p.flow = 0; tell(); }); tell();
  p.on('begin', (q, a) => { if (a.k !== 'slash' || q.remote) return; const k = q.form; if (k === 'fang') { if (a.gap > 0.14 && a.gap < 0.36 && (q.lastA?.hit_ || q.t - (q.ansT_ ?? -9) < 1)) up(q); if (a.mv) q.flowT = Math.max(q.flowT, LAST.fang); } else if (k === 'maul' && q.lastA && !q.lastA.hit_ && q.t - q.lastA.t0_ < 2 && !(q.t - (q.ansT_ ?? -9) < 1)) q.flow = Math.max(0, q.flow - 2); a.dur *= 1 - q.flow * (FAST[k] || 0); a.t0_ = q.t; q.lastA = a; if (q.flow >= FULL && (a.third || a.mv || q.F0.heavy)) { a.flow_ = 1; q.g.after(a.dur * 0.4, () => { if (!q.dead && q.act === a) loose(q, a); }); } });
  p.on('hit', (q, f) => { const a = q.act; if (!a || a.k !== 'slash' || q.bare) return; const k = q.form, first = !a.hit_; a.hit_ = 1; if (k === 'twins') { /* one alone: a new cut each time does as well as a new face */ const w = a.mv ? 9 : a.air ? 7 : a.run ? 6 : a.crit ? 5 : a.hand; if (first && (f !== q.flowF || (f.isRival || f.T?.boss || f.mighty) && w !== q.flowW)) up(q); q.flowF = f; q.flowW = w; } else if (first && (k === 'jaw' || k === 'maul')) up(q); else if (first) q.flowT = LAST[k]; });
  /* it was caught, or it struck steel. That is not a miss */
  p.on('steel', (q) => { const a = q.act || q.lastA; if (a?.k === 'slash' && !a.hit_) { a.hit_ = 2; if (q.flow) q.flowT = Math.max(q.flowT, LAST[q.form]); } });
  p.on('parry', (q) => { if (q.bare) return; q.ansT_ = q.t; if (q.form === 'jaw') { up(q, 2); q.combo = Math.max(q.combo, 1); q.comboT = 1; } else if (q.form === 'twins' || q.form === 'maul') up(q, 2); else q.flowT = LAST[q.form]; }); }
