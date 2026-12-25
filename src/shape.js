// The shape of a hunt. Six fields and then him, but what stands on the way, and where, is different from one hunt to the next.
import { hashStr } from './util.js';
export const giantAt = (seed, ten) => 3 + hashStr(seed + 'big' + ten) % 3;
export const SHAPES = {
  climb: { n: 'The long climb', d: 'Something very large in the middle, and something worse near the top', at: (g) => ({ [g]: 'giant', 7: 'peak', 8: 'low' }), fire: (g) => [g < 7 ? g + 1 : 0, 9] },
  door: { n: 'The hard door', d: 'The worst of it is early. After that they come in crowds', at: () => ({ 2: 'giant', 5: 'peak', 6: 'low', 8: 'war' }), fire: () => [3, 6, 9] },
  two: { n: 'Two of them', d: 'Two great ones, one straight after the other, and no fire between', at: () => ({ 4: 'giant', 5: 'giant', 6: 'low', 8: 'peak' }), fire: () => [6, 9] },
  after: { n: 'Somebody is behind you', d: 'One of the Hollow has your scent. You will meet three times', at: () => ({ 2: 'hunter', 4: 'giant', 6: 'hunter', 7: 'low', 8: 'hunter' }), fire: () => [5, 9] },
};
const of = (r) => SHAPES[r?.shp] || SHAPES.climb, ten = (s) => s / 10 | 0;
export const shapeOf = of;
// what has to stand on this field, if anything has to
export const kindAt = (r, s) => of(r).at(giantAt(r.seed, ten(s)))[s % 10] || '';
// is there a fire before this field
export const fireAt = (r, s) => { if (!(s % 10) || skips(r, s)) return false; const f = of(r).fire(giantAt(r.seed, ten(s))); for (let q = s; q % 10 > 0 && (q === s || skips(r, q)); q--) if (f.includes(q % 10)) return true; return false; }; /* one that fell on a field nobody walks is lit at the next */
// The numbers still run in tens, and three of the nine are not walked: never one with something standing on it, and in a different place for each shape
const CUT = { climb: (g) => ({ 3: [1, 4, 6], 4: [1, 3, 5], 5: [1, 3, 6] })[g], door: () => [1, 4, 7], two: () => [1, 3, 7], after: () => [1, 3, 5] };
export const skips = (r, s) => !!r && !r.single && (CUT[r.shp] || CUT.climb)(giantAt(r.seed, ten(s))).includes(s % 10);
export const nextField = (r, s) => { do s++; while (skips(r, s)); return s; };
// which field this is as you would count them, from one
export const fieldNo = (r, s) => { let n = 1; for (let i = 0; i < s; i++) if (!skips(r, i)) n++; return n; };
// every hunt you set out on, however it ended
export const hunts = (save) => Math.max(save.best?.hunts || 0, save.tale?.hunts || 0);
// the first hunt is the plain one. The second is the one with somebody in it. After that they are dealt like cards: all four before any of them comes round again
export function shapeFor(save, seed) { const T = save.tale || {}, n = hunts(save); if (!n) return T.shp = 'climb'; const cut = (l) => l.map((k, i) => [hashStr(seed + k + i), k]).sort((a, b) => a[0] - b[0]).map(q => q[1]); let B = T.bag?.filter(k => SHAPES[k]); if (!B) B = ['after', ...cut(['door', 'two'])]; else if (!B.length) { B = cut(Object.keys(SHAPES)); if (B[0] === T.shp) B.push(B.shift()); } T.shp = B.shift(); T.bag = B; return T.shp; }
// which way each of them goes: 0 the warm lands, 1 the broken ones, 2 the cold
const WAY = { climb: [0, 1, 2], door: [2, 1, 0], two: [1, 2, 0], after: [0, 2, 1] };
export const legAt = (r, s) => { const q = s % 10; return q > 8 ? 3 : (WAY[r?.daily ? 'climb' : r?.shp] || WAY.climb)[q / 3 | 0]; };
// fields that do not run like the rest: `short` is a minute and no more, `flood` is all of them at once and then what is left, `spill` begins on the ground you are still standing on
const BEAT = { climb: { 1: 'spill', 2: 'short', 6: 'flood' }, door: { 1: 'flood', 3: 'short', 7: 'spill' }, two: { 1: 'short', 3: 'flood', 7: 'spill' }, after: { 1: 'short', 3: 'spill', 5: 'flood' } };
export const beatAt = (r, s) => { if (!r || !r.shp || r.daily || r.single || s % 10 === 9 || kindAt(r, s)) return ''; const b = BEAT[r.shp]?.[s % 10] || ''; return b === 'spill' && (r.first || fireAt(r, s)) ? '' : b; };
// where each of the last ones stands
export const LASTLAND = { baton: 'firs', pair: 'nave', ride: 'coast', choir: 'bells', mirror: 'glass' };
// how many times they will have met you when you get to this field
export const meetings = (r, s) => { let n = 0; for (let i = s - s % 10; i <= s; i++) if (kindAt(r, i) === 'hunter') n++; return n; };
// and which it is within its own third of the hunt, from one
export const nth = (r, s) => fieldNo(r, s) - fieldNo(r, s - s % 10) + 1;
