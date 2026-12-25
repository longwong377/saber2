// The gates. Twice in a hunt there is a road that only opens to a song it knows. Which kind of verse it listens for is there to be seen from the first fire,
// so what you write is also where you may go. Behind it the land sings with you: every verse of that kind sounds twice.
import { hashStr } from './util.js';
import { kindAt, beatAt, hunts, skips } from './shape.js';
import { V, SCHOOLS } from './verses.js';
const KIND = ['edge', 'voice', 'wind', 'stone', 'wolf', 'storm'];
export const gatesOf = (r, save) => { if (!r || !r.shp || r.daily || r.single || r.first || (save && hunts(save) < 1)) return []; const T = r.stage - r.stage % 10, a = hashStr(r.seed + 'gate' + T), o = [], take = (l, sc) => { const s = l.map(q => T + q).find(q => !skips(r, q) && !kindAt(r, q) && beatAt(r, q) !== 'spill' && !o.some(x => x.s === q)); if (s !== undefined) { const f = s % 10; o.push({ s, sc, need: f < 3 ? 1 : f < 5 ? 2 : 3 }); } }; const i = a % 6, j = (i + 1 + (a >>> 8) % 5) % 6; take([2, 1, 3], KIND[i]); take([6, 5, 4, 3, 7], KIND[j]); return o; };
export const gateAt = (r, save, s = r.stage) => gatesOf(r, save).find(q => q.s === s) || null;
// the next one ahead of you, this field's own included
export const gateNext = (r, save) => gatesOf(r, save).filter(q => q.s >= r.stage).sort((a, b) => a.s - b.s)[0] || null;
export const known = (r, sc) => (r?.song || []).filter(q => q && V[q.id]?.k === sc).length;
export const opens = (r, q) => known(r, q.sc) >= q.need;
export const school = (sc) => SCHOOLS[sc];
// put on the road page in place of the last plain road, or beside the two there are
export function gated(l, run, save, other) { const q = gateAt(run, save); if (!q || !l.length) return l; const n = { ...l[0], omen: null, rw: 'rare2', sc: q.sc, ear: q }; delete n.nw; delete n.beat; if (l.length > 2) { let i = l.length - 1; while (i > 0 && (l[i].rv || l[i].gk)) i--; n.t = l[i].t; n.o = l[i].o; n.seed = l[i].seed; l[i] = n; } else { n.t = other; n.seed = (l[0].seed ^ 0x5bd1e9) >>> 0; if (n.rv || n.gk || n.o === 'rival') { delete n.rv; delete n.gk; n.o = 'hunt'; } l.push(n); } return l; }
