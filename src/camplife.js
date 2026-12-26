// What the Camp remembers: what has been built, what is for sale, what is cooking, who asked for what. No drawing here.
import { Rng, hashStr, clamp } from './util.js';
import { RELICS } from './verses.js';
import { ENDS } from './song.js';
import { newMan, RANKS, ROLES } from './pack.js';
export const campDef = () => ({ spent: 0, own: [], hunt: [], meal: null, story: [], jobs: [], jday: 0, sold: {}, seen: 0, treats: 0, temper: {}, wins: {}, count: {}, heal: [] });
export const campOf = (s) => { const d = campDef(); if (!s.camp || typeof s.camp !== 'object') s.camp = d; for (const k in d) if (s.camp[k] === undefined || s.camp[k] === null) s.camp[k] = d[k]; return s.camp; };

// ---------------------------------------------------------------- how it grows
// [id, how much life it takes, name, what it is good for]. Each time there is enough, you say which of the next two goes up
export const GROWS = [['table', 4, 'A long table', 'Supper costs a third less'], ['tents', 8, 'More tents', 'Wounds close twice as fast'], ['forge', 12, 'The clay wolf', 'The smith asks a fifth less'], ['lamps', 16, 'Lanterns', 'Once a hunt, you can ask for other roads'], ['wagon', 21, "The trader's wagon", 'Everything on it is a fifth cheaper'], ['awning', 26, 'Shade', 'Someone hums under it. Your second verse can be tied to your first'], ['drums', 32, 'Drums', 'Hunts begin with a call half paid'], ['banners', 38, 'Banners', 'You keep a tenth more echoes'], ['yurt', 46, 'A round house for the sick', 'One of them gets well for nothing'], ['strings', 55, 'Lights on strings', 'They dance to the ties you have found. Those hit a quarter harder'], ['gate', 66, 'A gate of tusks', 'Every hunt, one of the dead walks with you'], ['more', 80, 'A second row of tents', 'Ten walk with you, not eight']];
// what stands. Old saves keep what they had
const stands = (s) => { const c = campOf(s); return c.got ||= GROWS.filter(q => q[1] <= (c.seen || 0)).map(q => q[0]); };
export const owed = (s) => Math.min(GROWS.length, GROWS.filter(q => q[1] <= growth(s)).length) - stands(s).length;
export const nextTwo = (s) => { const g = stands(s); return GROWS.filter(q => !g.includes(q[0])).slice(0, 2); };
export const raise = (s, id) => { const g = stands(s), q = GROWS.find(x => x[0] === id); if (!g.includes(id)) { g.push(id); tell(s, LINES.built(q[2]), 'built'); } };
export function growth(s) { const c = campOf(s), b = s.best || {}; let rel = 0; for (const id of s.own || []) rel += RELICS.find(r => r.id === id)?.cost || 0; return Math.floor(c.spent / 15 + rel / 15 + (b.hunts || 0) * 2 + (b.hunt || 0) * 1.5 + (b.won || 0) * 10 + (b.kills || 0) / 400); }
export const has = (s, id) => stands(s).includes(id);
// the other ways to fight, one at a time: each hunt you come home from opens the next
const OPENS = { sandbox: 0, ladder: 1, endless: 2, front: 3, war: 4, rush: 5 };
export const isOpen = (s, k) => (s.best?.hunts || 0) + (s.best?.won ? 9 : 0) >= (OPENS[k] ?? 0);
export const opened = (s) => Object.keys(OPENS).find(k => OPENS[k] && OPENS[k] === (s.best?.hunts || 0) && !s.best?.won);
export const nextGrow = (s) => nextTwo(s)[0] || null;

// ---------------------------------------------------------------- the trader
// kind, id, name, one line, price, model, more
export const WARES = [
  ...[['cape', 'Storm plum', '#4a2a4e'], ['cape', 'Marigold', '#f0a818'], ['cape', 'Bone white', '#f4eee2'], ['cape', 'Oxblood', '#6a1420'], ['cape', 'River jade', '#3fa088'], ['cape', 'Fox', '#c8581e'], ['cloth', 'Rust', '#8a3e22'], ['cloth', 'Moss', '#56683a'], ['cloth', 'Dusk rose', '#a85a6a'], ['trim', 'Old gold', '#f6cf62'], ['trim', 'Black iron', '#2a262c'], ['trim', 'Copper', '#d87840'], ['bone', 'Coal', '#17141a'], ['bone', 'Coral', '#f08a6a'], ['bone', 'Honey', '#f0c060'], ['wrap', 'Poppy', '#d8402e'], ['wrap', 'Saffron', '#e8a020']].map(([slot, n, c]) => ({ k: 'dye', id: 'dye_' + slot + c.slice(1), n, s: 'Yours for good.', cost: slot === 'cape' ? 35 : 25, m: 'wDye', slot, c })),
  ...[['First light', '#ff9e8a'], ['Marsh fire', '#7dffb0'], ['Deep water', '#2f7dff'], ['Blood moon', '#ff2f2a'], ['White hot', '#ffffff'], ['Violet hour', '#a05aff']].map(([n, c]) => ({ k: 'glow', id: 'glow' + c.slice(1), n, s: 'A new colour for the wave.', cost: 60, m: 'wGlow', slot: 'blade', c })),
  { k: 'decor', id: 'kites', n: 'Kites', s: 'They will fly over home.', cost: 40, m: 'cKite' }, { k: 'decor', id: 'garden', n: 'Seeds', s: 'Something will grow by your tent.', cost: 30, m: 'cGarden' }, { k: 'decor', id: 'harp', n: 'Wind harp', s: 'The wind plays it.', cost: 90, m: 'cHarp' }, { k: 'decor', id: 'statue', n: 'Stone wolf', s: 'Someone carved it from memory.', cost: 120, m: 'cHeadS' }, { k: 'decor', id: 'bales', n: 'Hay', s: 'The runners will thank you.', cost: 20, m: 'cHay' },
  { k: 'hunt', id: 'oil', n: 'Whetstone', s: 'The verse your blade knows starts deeper.', cost: 22, m: 'wWhet' }, { k: 'hunt', id: 'bark', n: 'Bark shirt', s: 'In every field, the first blow to land does nothing.', cost: 24, m: 'wBark' }, { k: 'hunt', id: 'boots', n: 'Hare boots', s: 'One more dash before you must catch your breath.', cost: 18, m: 'wBoots' }, { k: 'hunt', id: 'root', n: 'Breath root', s: 'Every field begins with one more bar sung.', cost: 18, m: 'cRoot' }, { k: 'hunt', id: 'luck', n: 'Luck drop', s: 'One more redraw for one hunt.', cost: 20, m: 'wDrop' }, { k: 'hunt', id: 'gust', n: 'Bottled gust', s: 'Rise once more this hunt.', cost: 55, m: 'wBottle' }, { k: 'hunt', id: 'marrow', n: 'Marrow', s: 'The wolf goes for whoever you answer.', cost: 20, m: 'cMeat' },
];
export const WARE = Object.fromEntries(WARES.map(w => [w.id, w]));
// six things a day: two colours, one for the camp, three for the road
export function stock(s) { const c = campOf(s), day = s.pack?.day ?? 1, r = new Rng(hashStr('stock' + day + (s.pack?.men?.[0]?.id || ''))); const sold = c.sold.day === day ? c.sold.ids : []; const pick = (l, n) => r.shuffle([...l]).slice(0, n); const free = WARES.filter(w => w.k !== 'hunt' && (!c.own.includes(w.id) || sold.includes(w.id))); return [...pick(free.filter(w => w.k === 'dye' || w.k === 'glow'), 2), ...pick(free.filter(w => w.k === 'decor'), 1), ...pick(WARES.filter(w => w.k === 'hunt'), 3)].map(w => ({ ...w, cost: Math.round(w.cost * r.r(0.8, 1.2) * (has(s, 'wagon') ? 0.8 : 1)), sold: sold.includes(w.id) })); }
export function buy(s, w) { const c = campOf(s), day = s.pack?.day ?? 1; if (w.sold || s.echo < w.cost) return false; s.echo -= w.cost; c.spent += w.cost; if (c.sold.day !== day) c.sold = { day, ids: [] }; c.sold.ids.push(w.id); if (w.k === 'hunt') c.hunt.push(w.id); else c.own.push(w.id); if (w.slot) s.look[w.slot] = w.c; return true; }

// ---------------------------------------------------------------- the pot. Nobody was ever worse for eating.
export const MEALS = [
  { id: 'stew', n: 'Marrow stew', sc: 'stone', s: 'You will think of Stone. The first three choices lean to it.', cost: 0, m: ['cMeat', 'cRoot'], col: 0xb8602c }, { id: 'fish', n: 'Lake fish', sc: 'wind', s: 'You will think of Wind. The first three choices lean to it.', cost: 8, m: ['cFish', 'cHerb'], col: 0xe0c890 },
  { id: 'fire', n: 'Red pepper pot', sc: 'edge', s: 'You will think of the Edge. The first three choices lean to it.', cost: 14, m: ['cRoot', 'cRoot', 'cMeat'], col: 0xc8321c }, { id: 'honey', n: 'Honey bread', sc: 'voice', s: 'You will think of the Voice. The first three choices lean to it.', cost: 20, m: ['cHoney', 'cLoaf'], col: 0xf0b040 }, { id: 'herb', n: 'Green broth', sc: 'wolf', s: 'You will think of the Wolf. The first three choices lean to it.', cost: 12, m: ['cHerb', 'cHerb', 'cFish'], col: 0x7a9a3c },
];
export const MEAL = Object.fromEntries(MEALS.map(m => [m.id, m]));
export const supper = (s, m) => Math.round(m.cost * (has(s, 'table') ? 0.67 : 1));
export function cook(s, m) { const c = campOf(s), k = supper(s, m); if (c.meal || s.echo < k) return false; s.echo -= k; c.spent += k; c.meal = m.id; return true; }

// ---------------------------------------------------------------- the smith: each blade can be put back in the fire five times
export const TEMPER_MAX = 5;
// what each time in the fire leaves in the blade, in order
export const TEMPERS = ['Longer by a hand.', 'A perfect answer gives back breath.', 'It bites whoever is reeling.', 'Killing one who is reeling closes a wound.', 'After a howl it burns for a while.'];
function tempered(P, n) { if (n > 0) P.m.reach *= 1.08; if (n > 1) P.on('parry', (p) => { if (p.exact) p.br = Math.min(p.maxbr, p.br + 25); }); if (n > 2) P.m.crit *= 1.18; if (n > 3) P.on('kill', (p, f) => { if (f.open > 0 || f.stagT > 0) p.hp = Math.min(p.maxhp, p.hp + p.maxhp * 0.04); }); if (n > 4) { P.on('howl', (p) => { p.alight = p.g.time + 6; }); P.on('hit', (p, f) => { if (p.alight > p.g.time && f.status && !f.dead) f.status.burn = Math.max(f.status.burn || 0, 2.5); }); } }
export const temperCost = (n, s) => Math.round(([20, 35, 55, 80, 120][n] ?? 0) * (s && has(s, 'forge') ? 0.8 : 1));
export function temper(s, form) { const c = campOf(s), n = c.temper[form] || 0; if (n >= TEMPER_MAX || s.echo < temperCost(n, s)) return false; s.echo -= temperCost(n, s); c.spent += temperCost(n); c.temper[form] = n + 1; return true; }

// what all of it does once you are out there. run.camp is written when the hunt begins and lasts until it ends
// one of the names in the ground, in the clothes they are remembered in
function shade(s) { const l = (s.pack?.graves || []).filter(q => !q.kin && ROLES[q.role]); if (!l.length) return null; const q = l[Math.random() * l.length | 0], m = newMan(new Rng(hashStr('' + q.id)), q.role); return { ...m, id: 'g' + q.id, n: q.n, xp: RANKS[Math.max(1, q.rk || 0)][1], ghost: 1, c: { ...q.c, cape: '#e9e4d6', cloth: '#cfcabd', trim: '#f4efe2', bone: '#ffffff' } }; }
export function packUp(s, run) { const c = campOf(s); if (run.single) { run.camp = { hunt: [], meal: null }; return run; } run.camp = { hunt: c.hunt.splice(0), meal: c.meal, drum: has(s, 'drums') ? 1 : 0, ban: has(s, 'banners') ? 1 : 0, lamp: has(s, 'lamps') ? 1 : 0, awn: has(s, 'awning') ? 1 : 0, str: has(s, 'strings') ? 1 : 0, more: has(s, 'more') ? 1 : 0, ghost: has(s, 'gate') ? shade(s) : null }; c.meal = null; if (run.camp.hunt.includes('gust')) run.wind++; if (run.camp.hunt.includes('luck')) run.rerolls++; { const q = run.song?.find(Boolean), n = run.camp.hunt.filter(x => x === 'oil').length; if (q && n) q.lv = Math.min(3, q.lv + n); } return run; }
// what supper put in your head, while it is still there
export const taste = (run) => run.stage < 3 && !run.single ? MEAL[run.camp?.meal]?.sc || '' : '';
export function boons(P, run, save) { const b = run.camp || {}, h = b.hunt || [], n = (id) => h.filter(x => x === id).length; const c = campOf(save); P.bark = n('bark'); P.dashN = 2 + n('boots'); P.dashes = P.dashN; if (n('root')) run.sung = ENDS.filter(e => e <= run.open)[n('root') - 1 + (run.sung ? ENDS.indexOf(run.sung) + 1 : 0)] ?? run.sung; if (n('marrow')) P.on('parry', (p, f) => { const w = p.g.wolves.find(q => q.owner === p && !q.dead && !q.down && !q.ridden); if (w && f && !f.dead && f.team === 1) { w.tgt = w.ord = f; w.cool = 0; } }); P.temper = c.temper; tempered(P, c.temper[run.form || save.look.form] || 0); }

// ---------------------------------------------------------------- the sick
export const HEAL = 12;
export function treat(s, m) { const c = campOf(s); if (!(m.hurt > 0) || s.echo < HEAL) return false; s.echo -= HEAL; c.spent += HEAL; m.hurt = 0; c.treats++; return true; }

// ---------------------------------------------------------------- the story, a line at a time
// sg: a song, if this is the day one was sung: how many notes were open, then the verses
export function tell(s, t, k = '', sg) { const c = campOf(s); c.story.push({ d: s.pack?.day ?? 1, t, k, ...(sg ? { sg } : {}) }); if (c.story.length > 90) c.story.splice(0, c.story.length - 90); }
export const pickOf = (l, seed) => l[hashStr(String(seed)) % l.length];
export const LINES = {
  dead: (n, how, where) => pickOf([`${n} did not come back from ${where}.`, `We lost ${n} at ${where}.`, `${n}. ${how}. ${where}.`], n + where), buried: (n) => pickOf([`We carried ${n} up the hill.`, `${n} is on the hill now, facing the lakes.`, `The ground was soft for ${n}.`], n),
  word: (n) => pickOf([`You spoke for ${n}. Nobody moved.`, `You said what ${n} was. It was enough.`], n), quiet: (n) => pickOf([`Nobody spoke for ${n}. The wind did.`, `We stood with ${n} and said nothing.`], n), join: (n) => pickOf([`${n} came up the road and sat down.`, `${n} followed the smoke and stayed.`, `Someone new. ${n}.`], n),
  rank: (n, r) => `${n} is called ${r} now.`, save: (n) => pickOf([`${n} brought someone back.`, `Ask who dragged whom. It was ${n}.`], n), won: () => 'The Quiet broke. We heard birds.', field: (k) => `We came home after ${k} field${k > 1 ? 's' : ''}.`, none: () => 'We came home with nothing but dust.', built: (t) => `${t}. It looks more like home.`, night: (t) => t,
};

// ---------------------------------------------------------------- small favours
// each counts something the save already counts, from the day it was asked
export const JOBS = [
  { id: 'kills', t: (n) => `Free ${n} of them for me.`, need: [60, 150], pay: 20, of: s => s.best.kills }, { id: 'fields', t: (n) => `Walk ${n} fields and tell me what you saw.`, need: [2, 5], pay: 18, of: s => campOf(s).count.fields || 0 }, { id: 'race', t: () => 'Back a winner. I want to see your face.', need: [1, 1], pay: 12, of: s => campOf(s).count.race || 0 },
  { id: 'rope', t: () => 'Beat me at the Rope.', need: [1, 1], pay: 15, of: s => campOf(s).wins.rope || 0 }, { id: 'stones', t: () => 'Beat me at Stones.', need: [1, 1], pay: 15, of: s => campOf(s).wins.stones || 0 }, { id: 'eat', t: () => 'Eat with us. Twice.', need: [2, 2], pay: 14, of: s => campOf(s).count.meals || 0 }, { id: 'heal', t: () => 'Get someone patched up.', need: [1, 1], pay: 12, of: s => campOf(s).treats }, { id: 'hollow', t: () => 'End one of the Hollow.', need: [1, 1], pay: 40, of: s => (s.hollowed || []).length }, { id: 'husk', t: (n) => `Hit the husks ${n} times. Loosen up.`, need: [20, 40], pay: 10, of: s => campOf(s).count.husk || 0 },
];
export const JOB = Object.fromEntries(JOBS.map(j => [j.id, j]));
export function newJobs(s) { const c = campOf(s), P = s.pack, day = P?.day ?? 1; if (!P?.men?.length) return c.jobs; c.jobs = c.jobs.filter(j => P.men.some(m => m.id === j.who) && day - j.day < 6); if (c.jday === day && c.jobs.length) return c.jobs; c.jday = day; const r = new Rng(hashStr('job' + day)); while (c.jobs.length < Math.min(3, P.men.length)) { const m = r.pick(P.men.filter(q => !c.jobs.some(j => j.who === q.id))), J = r.pick(JOBS.filter(q => !c.jobs.some(j => j.id === q.id))); if (!m || !J) break; const n = J.need[0] + r.i(J.need[1] - J.need[0] + 1); c.jobs.push({ id: J.id, who: m.id, n, from: J.of(s), pay: Math.round(J.pay * r.r(0.9, 1.3)), day }); } return c.jobs; }
export const jobAt = (s, j) => Math.min(j.n, Math.max(0, JOB[j.id].of(s) - j.from));
export function jobPay(s, j) { const c = campOf(s); if (jobAt(s, j) < j.n) return 0; c.jobs = c.jobs.filter(q => q !== j); s.echo += j.pay; const m = s.pack.men.find(q => q.id === j.who); if (m) m.xp += 1; return j.pay; }
export const count = (s, k, n = 1) => { const c = campOf(s); c.count[k] = (c.count[k] || 0) + n; };

// ---------------------------------------------------------------- the night
export function sleep(s, rng = new Rng(Math.random() * 1e9 | 0), stray = null) { const c = campOf(s), P = s.pack, out = []; P.day++; for (const m of P.men) if (m.hurt > 0) { m.hurt = Math.max(0, m.hurt - (has(s, 'tents') ? 2 : 1)); if (!m.hurt) out.push(`${m.n} is back on their feet.`); } const x = rng.f(); const any = P.men.length ? rng.pick(P.men) : null;
  if (P.men.length < 4 && stray) { const m = stray(); if (m) out.push(LINES.join(m.n)); } else if (any && x < 0.2) { any.xp += 2; out.push(`${any.n} trained until dawn.`); } else if (any && x < 0.36) { const e = 6 + rng.i(10); s.echo += e; out.push(`${any.n} came back with ${e} echoes and would not say where from.`); } else if (any && x < 0.5) out.push(`${any.n} talked in their sleep. Names, mostly.`); else if (x < 0.62) out.push('It rained, and stopped before anyone woke.'); else if (x < 0.74) out.push('Something huge went over in the dark, singing.'); else if (any && x < 0.86) out.push(`${any.n} kept the fire.`); else if (c.own.includes('garden')) out.push('Something flowered.'); else out.push('Nothing came up the road.'); for (const t of out) tell(s, t, 'night'); newJobs(s); return out; }
void clamp;
