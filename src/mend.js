// A save that was damaged, or written by hand, must still open. Whoever has gaps gets them filled. Whoever is not a creature we know is left out.
import { ROLES, TRAITS, newMan, startPack } from './pack.js';
import { KINDS_K, TEMPER, newKin } from './kin.js';
import { STYLES, newRival } from './rivals.js';
import { Rng } from './util.js';
const thing = (o) => o && typeof o === 'object' && !Array.isArray(o), list = (o) => Array.isArray(o) ? o : [];
const like = (m, f) => { for (const k in f) { const a = f[k], b = m[k]; if (a === null || a === undefined) continue; if (b === undefined || b === null || typeof a !== typeof b || Array.isArray(a) !== Array.isArray(b) || typeof a === 'number' && !Number.isFinite(b)) m[k] = a; else if (thing(a)) like(b, a); } return m; };
export function mend(s) {
  if (!thing(s.pack) || !Array.isArray(s.pack.men)) s.pack = startPack(); const K = s.pack; if (!Number.isFinite(K.day)) K.day = 1; K.graves = list(K.graves).filter(q => thing(q) && typeof q.n === 'string');
  K.men = K.men.filter(m => thing(m) && ROLES[m.role]).map(m => { like(m, newMan(new Rng(7), m.role)); m.tr = m.tr.filter(t => TRAITS[t]); return m; });
  const k = s.kin; k.met = thing(k.met) ? k.met : {}; k.list = list(k.list).filter(m => thing(m) && KINDS_K.includes(m.k)).map(m => { like(m, newKin(m.k, new Rng(7))); if (!TEMPER[m.tmp]) m.tmp = 'bold'; return m; }); k.out = list(k.out).filter(id => k.list.some(m => m.id === id));
  s.rivals = list(s.rivals).filter(v => thing(v) && STYLES.includes(v.style)).map(v => like(v, newRival(new Rng(7), 0))); s.hollowed = list(s.hollowed).filter(n => typeof n === 'string'); s.outfits = list(s.outfits);
  for (const n of ['own', 'worn', 'fresh']) if (s[n] !== undefined && s[n] !== null) s[n] = list(s[n]).filter(q => typeof q === 'string'); return s; }
