// The pack in real clothes: the same clay, cloth and faces you wear, cut for who each of them is.
import { Outfit, warm, needs } from './fit.js';
import { shapeA } from './shapes.js';
import { Mantle } from './rig.js';
import { whole, BOD } from './look.js';
import { hashStr } from './util.js';

const ROLE = { fang: { top: ['tunic', 'bind', 'harness'], arm: ['ribs', 'lam', 'none'], legs: ['wraps', 'loose'], boots: ['wraps', 'fur'], belt: ['rope', 'wide'], br: 0, mu: 0.4, be: -0.2 }, thorn: { top: ['coat', 'vest'], arm: ['quill', 'none', 'none'], legs: ['hide', 'loose'], boots: ['tall', 'fur'], belt: ['wide', 'chain'], br: -0.3, mu: -0.2, be: -0.3 }, wall: { top: ['mail', 'quilt'], arm: ['bell', 'bark', 'scale'], legs: ['hide', 'wraps'], boots: ['plate', 'fur'], belt: ['buckle'], br: 0.8, mu: 0.7, be: 0.45 }, mender: { top: ['quilt', 'tunic'], arm: ['none'], legs: ['loose'], boots: ['wraps', 'tall'], belt: ['rope', 'wide'], br: -0.2, mu: -0.3, be: 0.2 }, horn: { top: ['quilt', 'vest', 'coat'], arm: ['antler', 'lam'], legs: ['hide'], boots: ['tall'], belt: ['bones', 'buckle'], br: 0.4, mu: 0.2, be: 0.5 } };
const HEAD = { headHound: 'wolf', headHelm: 'iron', headFace: 'none', headWrap: 'half' };
// the ones with names stand out from across the camp
const KEEP = {
  // as wide as his own pot, sleeves up, an apron nobody has washed
  cook: { skin: '#d29a6c', face: 3, hair: 'curl', hairC: '#eadcb8', beard: 'great', top: 'tunic', cloth: '#8a5a34', wrap: '#e9dfca', legs: 'loose', legC: '#5a3a2a', boots: 'wraps', belt: 'rope', waist: 'tab', waistC: '#e9dfca', waistT: '#b8322c', sash: 'none', be: 1, br: 0.5, mu: 0.3, ht: 0, age: 0.6, cheek: 0.9, nose: 0.6, ears: 0.6, brow: 0.2, eyes: '#6a3a20', bod: { k: 1.02, arm: 0.94, leg: 0.8, wide: 1.1, gut: 1, head: 1.13, limb: 1.14 } },
  // the tallest thing in the Camp after the bell
  smith: { skin: '#8f5a3a', face: 1, hair: 'ridge', hairC: '#17130f', top: 'vest', under: '#3a2c28', cloth: '#5a3a2a', legs: 'hide', legC: '#3a3038', boots: 'plate', belt: 'buckle', waist: 'twin', waistC: '#5a3a2a', waistT: '#d9622b', sash: 'none', bracer: 'bell', mu: 1, br: 0.9, fe: 0.35, ht: 0, age: 0.35, jaw: 0.4, scar: 'brow', lips: 0.5, eyes: '#c8762e', bootC: '#3a3038', bod: { k: 1.1, arm: 1.08, leg: 1.04, wide: 1.12, head: 0.98, limb: 1.12 } },
  // all elbows and feathers
  trader: { skin: '#f3cfae', face: 2, hair: 'tail', hairC: '#a0522a', beard: 'fork', top: 'coat', cloth: '#7a2f5a', trim: '#e0a83c', legs: 'sworn', legC: '#34324a', boots: 'tall', belt: 'chain', capeK: 'quill', cape: '#d98a2b', capeP: '#7a2f5a', capeT: '#e3b84a', waist: 'back', waistC: '#7a2f5a', waistT: '#e3b84a', shoulder: 'quill', trophy: 'bells', hoodK: 'scarf', hood: true, hoodC: '#d98a2b', br: -0.8, be: -0.7, mu: -0.7, ht: 0, age: 0.35, nose: 1, brow: 0.3, mark: 'bar', paint: '#7a2f5a', eyes: '#2f5d50', bod: { k: 1.07, arm: 1.14, leg: 1.16, wide: 0.84, hunch: 0.1, head: 1.08, limb: 0.88 } },
  // bent nearly double and quicker than you
  medic: { skin: '#b57a52', face: 7, hair: 'knot', hairC: '#d8d4cc', top: 'quilt', cloth: '#54406a', legs: 'loose', legC: '#34324a', boots: 'wraps', belt: 'wide', hoodK: 'wide', hood: 'down', hoodC: '#e9dfca', hoodT: '#b8322c', capeK: 'short', cape: '#e9dfca', capeT: '#b8322c', waist: 'twin', waistC: '#5f8f86', waistT: '#e9dfca', sash: 'cross', sashC: '#b8322c', be: 0.6, fe: 0.7, br: -0.4, ht: 0, age: 1, cheek: 0.3, eyes: '#3b3f78', bod: { k: 0.8, arm: 1.02, leg: 0.84, wide: 0.98, hunch: 0.3, hump: 0.9, head: 1.26 } },
};
const keeper = (key, base) => { const l = whole({ ...base, mask: 'none', hoodK: 'none', capeK: 'none', hood: false, ...KEEP[key] }); l[BOD] = KEEP[key].bod; return l; };
export const keepLook = (key) => keeper(key, {});
export function lookOf(m, key) {
  const c = m.c, h = hashStr((m.id || '') + m.n), p = (l, k) => l[(h >>> (k * 3)) % l.length], f = (k) => ((h >>> (k * 2)) % 101) / 50 - 1, R = ROLE[m.role] || ROLE.fang, w = m.sex === 1, a = p(R.arm, 1);
  const base = { cape: c.cape, cloth: c.cloth, trim: c.trim, bone: c.bone, skin: c.skin, hairC: c.hair, under: '#3a2c28', wrap: p(['#d8c39a', '#b7a88e', '#8a5a34', '#c8b898'], 3), hood: false, hoodK: 'none', capeK: 'none' };
  if (key && KEEP[key]) return keeper(key, base);
  return whole({ ...base, kin: h % 100 < 74 ? 'hearth' : p(['toll', 'hart', 'mend', 'knot'], 2), feat: h % 3, face: h % 10, hair: p(w ? ['braid', 'long', 'bob', 'tail', 'twin', 'knot', 'side', 'locks'] : ['crop', 'sweep', 'locks', 'none', 'curl', 'side', 'knot', 'mane'], 4), beard: w ? 'none' : p(['none', 'stub', 'short', 'full', 'tache', 'none', 'chin', 'braid'], 5), mask: HEAD[c.mask] || 'sworn', top: p(R.top, 6), legs: p(R.legs, 2), boots: p(R.boots, 3), belt: p(R.belt, 1), sash: p(['none', 'cross', 'none', 'none'], 5), chest: a, shoulder: a, bracer: p([a, 'none'], 2), greave: 'none', trophy: (m.kills || 0) > 30 ? p(['masks', 'teeth', 'skull'], 2) : 'none', mark: p(['none', 'bar', 'none', 'stripe', 'tears', 'none', 'half', 'spots'], 6), paint: c.cape, scar: p(['none', 'cheek', 'none', 'eye', 'brow', 'none'], 4), eyes: p(['#6a3a20', '#2f5d50', '#3b3f78', '#8a5a34', '#5f8f86'], 3), br: R.br + 0.3 * f(1), mu: R.mu + 0.3 * f(2), be: R.be + 0.35 * f(3), fe: w ? 0.55 + 0.2 * f(4) : 0, age: Math.max(0, 0.35 + 0.5 * f(5)), jaw: (w ? -0.3 : 0.2) + 0.4 * f(6), cheek: 0.6 * f(2), nose: 0.7 * f(3), brow: 0.6 * f(4), lips: 0.6 * f(5), ears: 0.6 * f(6) });
}
// nothing hangs off these: the pack keep the light cape they always had
const bare = { hood: null, cape: null, skirt: null, set() {}, paint() {}, show() {}, reset() {} };
const free = []; let next = 0; const MAX = 34;
// the four at the Camp are made while the front page is up, so nobody changes clothes in front of you
export function readyCamp() { let p = Promise.resolve(); for (const k in KEEP) { const l = keeper(k, {}); p = p.then(() => Promise.all([warm(l), far(l)])).catch(() => {}); } return p; }
const far = (l) => Promise.all(needs(l).map(n => shapeA(n, 1)));
export function wear(f, key) {
  const g = f.g; if (g.gfx.quality === 'low' || g.war || f.team || f.dead) return; const l = lookOf(f.man, key), sig = JSON.stringify(l); if (f.wsig === sig) return; f.wsig = sig;
  const go = () => Promise.all([warm(l), far(l)]), hold = !g.app?.save?.taught; // the one who teaches is dressed first
  (hold || !key ? new Promise(ok => setTimeout(ok, hold ? 4000 : 500)).then(go) : go()).then(() => { if (f.dead || f.gone_ || f.wsig !== sig || !f.rig) return; let o = f.fit; if (!o) { const s = free.pop() ?? (next < MAX ? next++ : -1); if (s < 0) return; const mt = key ? new Mantle(g.gfx, f.rows.c) : bare; o = new Outfit(g.gfx, 'w' + s, f.rig, mt); o.slot_ = s; f.fit = o; f.shed = () => { if (!f.fit) return; f.fit.dispose(); if (mt !== bare) for (const k of ['hood', 'cape', 'skirt']) mt[k]?.dispose(); free.push(s); f.fit = null; f.wsig = null; }; if (key && f.cape) { f.cape.dispose(); f.cape = null; f.nocape = 1; } }
    o.set(l, key ? {} : { noHood: true }); f.rig.k = f.k * (l[BOD]?.k || 1); f.rig.first = true; }).catch(e => console.warn('wear', e.message)); }
