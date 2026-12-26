// What your wolf can look like: every choice by name, every colour, and what was meant when nobody chose. No drawing in here. look.js takes it in.
// A coat is five colours: the hair, the bone of his face and marks, the dark along his back, the pale underneath, and the eye. The first five are as old as the game.
export const COATS = {
  ash: { name: 'Ash', c: ['#5d5564', '#e9dfcc', '#38323f', '#a59a9c', '#ffb040'] }, snow: { name: 'Snow', c: ['#dfe4ea', '#5a4a48', '#a3aebf', '#f6f1e6', '#6fe0ff'] }, rust: { name: 'Rust', c: ['#9a4a2c', '#efe0c4', '#4f2620', '#dcae7e', '#ffe070'] }, night: { name: 'Night', c: ['#2b2734', '#c9a13a', '#17151e', '#4b4558', '#ff3a4a'] }, moss: { name: 'Moss', c: ['#57663f', '#e9dfcc', '#2f3a28', '#a5a878', '#b8ff70'] },
  dune: { name: 'Dune', c: ['#b98a52', '#f3e6cc', '#5f4230', '#ecd9b4', '#ffd060'] }, storm: { name: 'Storm', c: ['#5b7187', '#eef0ea', '#26303f', '#bccbd2', '#9fe8ff'] }, magpie: { name: 'Magpie', c: ['#34323a', '#efe9dc', '#1b1a20', '#ebe5d8', '#7fc8ff'] } };
export const MARKS = { ring: 'Ring', plain: 'None', saddle: 'Saddle', socks: 'Socks', stripe: 'Stripes', fleck: 'Flecks', cowl: 'Cowl' };
export const FACE = { bone: 'Bone mask', fur: 'Furred' };
export const MANE = { sworn: 'Sworn', short: 'Short', great: 'Great', crest: 'Ridge' };
export const BRUSH = { sworn: 'Sworn', plume: 'Bushy', curl: 'Curled', thin: 'Lean', bob: 'Bobbed' };
export const EARS = { sworn: 'Sworn', tall: 'Tall', round: 'Round', torn: 'Torn', lop: 'Folded' };
export const NECK = { none: 'None', collar: 'Collar', bell: 'Bells', scarf: 'Scarf', rope: 'Rope', wreath: 'Wreath' };
export const BACK = { none: 'None', cloth: 'Saddle cloth', harness: 'Harness', bags: 'Bags' };
export const PAINT = { none: 'None', hand: 'Hand', sun: 'Sun', bars: 'Bar', moon: 'Broken moon', rays: 'Rays' };
export const SCARS = { none: 'None', eye: 'Eye', flank: 'Claws', lip: 'Lip' };
// the one that sleeps under the world is white
export const FIRST = { wolf: 'snow', wCoat: '#f4f6fa', wBone: '#cfd8e6', wDark: '#dfe6f0', wUnder: '#ffffff', wEye: '#fff0c0' };
// under these names in a look
export const TABLE = { wMark: MARKS, wFace: FACE, wMane: MANE, wTail: BRUSH, wEars: EARS, wNeck: NECK, wBack: BACK, wPaint: PAINT, wScar: SCARS };
export const PLAIN = { wMark: 'ring', wFace: 'bone', wMane: 'sworn', wTail: 'sworn', wEars: 'sworn', wNeck: 'none', wBack: 'none', wPaint: 'none', wScar: 'none', wSize: 0, wGirth: 0, wFur: 0 };
export const SHAPE = { wSize: ['Small', 'Large'], wGirth: ['Lean', 'Heavy'], wFur: ['Short fur', 'Long fur'] };
const HAIR = ['#17151b', '#34323a', '#5d5564', '#8a8686', '#5b7187', '#dfe4ea', '#ece0c8', '#b98a52', '#9a4a2c', '#6a3a26', '#4a3426', '#57663f'], CLOTH = ['#b8322c', '#d9622b', '#e3b84a', '#6f7a3a', '#2f5d50', '#5f8f86', '#3b3f78', '#54406a', '#c95a78', '#e9dfca', '#5a3a2a', '#1d1a22'], EYE = ['#ffb040', '#ffe070', '#b8ff70', '#6fe0ff', '#4a9dff', '#f0a0ff', '#ff3a4a', '#ffffff'], BONE = ['#e9dfcc', '#ffffff', '#c9a13a', '#5a4a48', '#1d1a22', '#b8493a', '#8fa8a0', '#e8b8a8'];
const of = (i) => (l) => (COATS[l.wolf] || COATS.ash).c[i];
export const DYE = { wCoat: ['Coat', HAIR, of(0)], wUnder: ['Underneath', HAIR, of(3)], wDark: ['Along the back', HAIR, of(2)], wBone: ['Mask and marks', BONE, of(1)], wEye: ['Eyes', EYE, of(4)], wNeckC: ['Cloth', CLOTH, () => '#b8322c'], wBackC: ['Cloth', CLOTH, () => '#7e1f24'], wBackT: ['Edge', ['#e0a83c', '#c9ccd4', '#b8653a', ...CLOTH], () => '#e0a83c'], wPaintC: ['Paint', ['#f1e9dc', '#b8322c', '#e0a83c', '#d9622b', '#5f8f86', '#54406a', '#17130f'], () => '#b8322c'] };
export const KEYS = ['wolf', ...Object.keys(PLAIN), ...Object.keys(DYE)];
// the colour he has, chosen or not
export const tint = (l, k) => typeof l[k] === 'string' && /^#[0-9a-f]{6}$/i.test(l[k]) ? l[k] : DYE[k][2](l);
// only what is his, each of it a thing there is: from an old save, from another player, from nothing
export function wolfOf(l) { l = l && typeof l === 'object' ? l : {}; const o = { wolf: Object.hasOwn(COATS, l.wolf) ? l.wolf : 'ash', ...PLAIN }; for (const k in TABLE) if (typeof l[k] === 'string' && Object.hasOwn(TABLE[k], l[k])) o[k] = l[k]; for (const k in SHAPE) if (Number.isFinite(l[k])) o[k] = Math.max(-1, Math.min(1, l[k])); for (const k in DYE) o[k] = tint({ ...l, wolf: o.wolf }, k); return o; }
// two looks have the same wolf when these are the same
export const same = (a, b) => JSON.stringify(wolfOf(a)) === JSON.stringify(wolfOf(b));
// a roll of the dice: most wolves are plain wolves
export function rollWolf(rng, c = []) { const p = (o, k) => rng.chance(k) ? rng.pick(Object.keys(o)) : null, o = { wolf: rng.pick(Object.keys(COATS)) }; for (const [k, q] of [['wMark', 0.7], ['wMane', 0.6], ['wTail', 0.6], ['wEars', 0.5], ['wNeck', 0.6], ['wBack', 0.4], ['wPaint', 0.35], ['wScar', 0.3]]) { const v = p(TABLE[k], q); if (v) o[k] = v; } if (rng.chance(0.12)) o.wFace = 'fur'; if (rng.chance(0.25)) o.wEye = rng.pick(EYE); if (c[0]) { o.wNeckC = o.wBackC = c[0]; o.wBackT = c[2]; o.wPaintC = c[8]; } for (const k in SHAPE) o[k] = Math.round((rng.f() + rng.f() - 1) * 80) / 100; return o; }
