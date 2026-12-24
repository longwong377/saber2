// After the first win the road can be made harder, one winter at a time. Each adds its own line and keeps the ones before.
import { clamp } from './util.js';
export const WINTERS = [
  ['First winter', 'More of them wear gold.'], ['Second winter', 'Rest between fields mends you half as well.'], ['Third winter', 'They wait less before they strike.'], ['Fourth winter', 'One of the Hollow may walk into any field.'], ['Fifth winter', 'Every road carries an omen.'],
  ['Sixth winter', 'No second wind.'], ['Seventh winter', 'The great ones do not come alone.'], ['Eighth winter', 'Your voice costs half again.'], ['Ninth winter', 'One road fewer to choose from.'], ['Last winter', 'The final field begins and ends in silence.'],
];
export const winOf = (s) => (s.winter ||= { max: 0, set: 0 });
// what it does to the numbers of a field
export function chill(m, n) { if (!n) return m; m.gold = n > 0 ? 0.1 : 0; if (n > 2) { m.aggr *= 1.2; m.tokens += 1; } m.hp *= 1 + n * 0.025; m.dmg *= 1 + n * 0.02; return m; }
export const pays = (n) => 1 + (n || 0) * 0.15;
export function wonWinter(s, n) { const w = winOf(s); if (n >= w.max && w.max < WINTERS.length) { w.max = n + 1; w.set = w.max; return WINTERS[w.max - 1]; } return null; }

// ------------------------------------------------ how well a field was fought
export const GRADES = ['Whisper', 'Murmur', 'Voice', 'Chorus', 'Howl'];
const PAR = { cull: 70, hold: 75, hunt: 150, fires: 120, spires: 150, front: 260, rival: 60, giant: 130, duel: 120 };
export function watch(p) { const q = p.gr = { hurt: 0, kinds: new Set(), last: '', mix: 0, kills: 0, ghost: 0 }; p.on('hurt', (_, d) => { q.hurt += d; }); p.on('ghost', () => { q.ghost++; }); p.on('kill', (_, f, o) => { const k = o.kind || 'blade'; q.kinds.add(k); q.kills++; if (k !== q.last) q.mix++; q.last = k; }); }
const WHOLE = new Set(['l_cart', 'l_boat', 'l_lamp', 'l_sleep', 'l_stack', 'l_oil', 'l_land']);
export function grade(f, p, run) {
  const q = p.gr; if (!q) return null; const s = p.stats, par = (PAR[f.obj] || f.par || 120) * (1 + (f.stage || 0) * 0.03);
  const clean = 1 - clamp(q.hurt / (p.maxhp * 1.1)), flow = clamp(s.best / (9 + (f.stage || 0) * 0.8)), mix = clamp(q.kinds.size / 5) * 0.5 + clamp(q.mix / Math.max(4, q.kills) * 2.2) * 0.5, reply = clamp((s.parries * 1.5 + s.returns * 0.5 + q.ghost * 1.5) / (6 + (f.stage || 0) * 0.5)), pace = clamp(1.7 - f.t / par);
  const boss = ['giant', 'duel', 'rival'].includes(f.obj), v = boss ? clean * 0.42 + reply * 0.33 + pace * 0.25 : clean * 0.3 + flow * 0.2 + mix * 0.2 + reply * 0.14 + pace * 0.16;
  const i = v < 0.3 ? 0 : v < 0.47 ? 1 : v < 0.64 ? 2 : v < 0.82 ? 3 : 4; const pts = Math.round((v * 1000 * (1 + (f.stage || 0) * 0.16) + q.kills * 9) * ({ pup: 0.6, borz: 1, howl: 1.5, quiet: 2.1 }[run.diff] || 1) * (1 + (run.winter || 0) * 0.12) / 10) * 10;
  // a task that can be scraped through is worth more done whole
  const whole = WHOLE.has(f.obj) && !f.scar;
  // the one thing worth saying about it
  const l = [[clean, 'Hardly touched', 'You were hit too often'], [reply, 'You answered everything', 'Parry more, return more'], [pace, 'Quick work', 'It took a long time'], ...(boss ? [] : [[flow, 'You never let up', 'Keep the chain alive'], [mix, 'Never the same way twice', 'Kill them in more ways']])].sort((a, b) => a[0] - b[0]);
  return { i, n: GRADES[i], pts: whole ? Math.round(pts * 0.125) * 10 : pts, v, say: whole ? 'And nothing was lost' : i > 2 ? l[l.length - 1][1] : l[0][2] }; }
export const bestKey = (n) => (n.land || n.gk || n.fin || n.o) + ':' + n.t;
