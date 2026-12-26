// What you have kept, and where it goes: moths, bells that answered, an old man's arm, pictures. The rest is in the files beside this one.
import { Rng } from './util.js';
import { T_KEYS } from './theatres.js';
import { marksOf } from './marks.js';
import { LandMoth, homeMoths } from './keepmoths.js';
import { LandBell, ANSWER } from './oldbells.js';
import { Tarry, tarryAt } from './tarry.js';
import { armTales } from './armtales.js';
import { wallAt, photoWall } from './photowall.js';
const thing = (o) => o && typeof o === 'object' && !Array.isArray(o), GREAT = ['giant', 'bore', 'king', 'organG', 'queen'];
// whatever is in the save, what comes out of here can be used
export function keepsOf(s) { const k = thing(s.keeps) ? s.keeps : s.keeps = {}; for (const [n, l] of [['moth', T_KEYS], ['bell', ANSWER]]) { if (!thing(k[n])) k[n] = {}; for (const q in k[n]) if (!l.includes(q)) delete k[n][q]; } if (!Number.isFinite(k.arm) || k.arm < 0) k.arm = 0; return k; }
// the great ones you beat before anybody thought of keeping a piece
export function oldWins(s) { const m = marksOf(s); for (const k of GREAT) if (!m[k] && (s.tale?.big?.[k] || s.foes?.[k]?.n > 0)) m[k] = 1; }
// ---- out in a land
export function landKeeps(g, node) { if (node.menu || ['sandbox', 'pvp', 'ladder'].includes(node.o)) return; const k = keepsOf(g.app.save), r = new Rng((node.seed ?? 1) * 7 + 31), hear = []; if (T_KEYS.includes(node.t) && !k.moth[node.t]) new LandMoth(g, node.t, r, k); if (ANSWER.includes(node.t)) hear.push(new LandBell(g, node.t, r, k)); if (hear.length) listen(g, (p) => hear.forEach(q => q.heard(p))); }
// whoever wants to know when you howl: the one from the wheel, and the one at the end of a song
export function listen(g, f) { let last = null; g.actors.push({ blow() {}, draw() {}, update: () => { const e = g.P?.em; if (e && e.k === 'howl' && e.t > 0.62 && e !== last) { last = e; f(g.P.pos); } return !g.camp?.dead; } }); const G = g.ground, h = G?.howl; if (h) G.howl = function (p, ...a) { h.call(this, p, ...a); if (g.P && p.distanceTo(g.P.pos) < 0.5) f(g.P.pos); }; }
// ---- at home
export function keepPlace(P, s) { const k = keepsOf(s); P.keeps_ = k; tarryAt(P); wallAt(P, s); }
export function campKeeps(camp) { const k = keepsOf(camp.save); homeMoths(camp, k); camp.tarry = new Tarry(camp, k); listen(camp.g, (p) => camp.tarry.heard(p)); photoWall(camp); armTales(camp, k); hints(camp, k); }
// now and then somebody has noticed something. They do not know what it means either
const HINT = { moth: ['Something flew round my head all through the fight. It was not one of theirs.', 'I had a moth on my spear this morning. It looked at me as if I was late.'], bell: ['I howled at a bell once. I am sure that it was about to say something.', 'Some of those bells out there are listening. I can tell. I was a bell ringer. For a week.'], hill: ['I sat on that little hill by the ring. It was warm.', 'Has that hill always had a tree on it?'], woke: ['I had been drying my socks on her for a year.', 'I said sorry to her. She thought about it until supper.'] };
function hints(camp, k) { const B = camp.bouts; if (!B) return; const was = B.remark.bind(B); let n = 0; const day = camp.save.pack?.day ?? 1; B.remark = () => { const t = was(); if (t || camp.app.net) return t; n++; if ((day * 3 + n) % 7) return null; const l = []; if (Object.keys(k.moth).length < T_KEYS.length) l.push(...HINT.moth); if (k.woke) l.push(...HINT.woke); else { l.push(...HINT.hill); if (Object.keys(k.bell).length < ANSWER.length) l.push(...HINT.bell); } return l[(day + n) % l.length]; }; }
