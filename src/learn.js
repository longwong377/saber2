// Verses nobody knows at first. Somebody has to teach you each of them, and most of those who can would rather not.
import { V } from './verses.js';
// id: [what it takes, whose it was]
const G = (k) => (s) => !!(s.known?.[k] || s.tale?.big?.[k]), A = (n) => (s) => (s.tale?.act || 0) >= n;
export const LEARN = {
  gong: [G('giant'), 'the Carillon'], repeat: [G('giant'), 'the Carillon'],
  bombs: [G('bore'), 'the Long Bore'], meteor: [G('bore'), 'the Long Bore'],
  execute: [G('king'), 'the Buried King'], refuse: [G('king'), 'the Buried King'],
  rain: [G('organG'), 'the Walking Organ'], splinter: [G('organG'), 'the Walking Organ'],
  shade: [G('queen'), 'the Moth Queen'], moon: [G('queen'), 'the Moth Queen'],
  last: [G('rival'), 'one of the Hollow'], skyret: [G('rival'), 'one of the Hollow'],
  word: [A(1), 'the Conductor'], dacapo: [A(1), 'the Conductor'],
  tempest: [A(2), 'Oren'], skyfall: [A(2), 'Oren'],
  paper: [A(3), 'Oren'],
};
export const unknown = (s) => new Set(Object.keys(LEARN).filter(k => !LEARN[k][0](s)));
export const teacher = (id) => LEARN[id]?.[1] || '';
// what putting one of them down will teach you
export const taughtBy = (k) => { const l = { giant: 'the Carillon', bore: 'the Long Bore', king: 'the Buried King', organG: 'the Walking Organ', queen: 'the Moth Queen', rival: 'one of the Hollow' }[k]; return l ? Object.keys(LEARN).filter(id => LEARN[id][1] === l).map(id => V[id]) : []; };
