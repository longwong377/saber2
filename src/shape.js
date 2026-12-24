// The shape of a hunt. Ten fields and then him, but what stands on the way, and where, is different from one hunt to the next.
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
export const fireAt = (r, s) => of(r).fire(giantAt(r.seed, ten(s))).includes(s % 10) && s % 10 > 0;
// the first hunt is the plain one. The second is the one with somebody in it. After that, never the same twice running
export function shapeFor(save, seed) { const n = save.best?.hunts || 0; if (!n) return 'climb'; if (n === 1) return save.shp = 'after'; const l = Object.keys(SHAPES).filter(k => k !== save.shp); return save.shp = l[hashStr(seed + 'shape') % l.length]; }
// how many times they will have met you when you get to this field
export const meetings = (r, s) => { let n = 0; for (let i = s - s % 10; i <= s; i++) if (kindAt(r, i) === 'hunter') n++; return n; };
