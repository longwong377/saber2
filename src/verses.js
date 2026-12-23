// What you learn on a hunt. Small rules that change how you fight, and what they make together.
import { v3, clamp, rnd, UP } from './util.js';
import { C } from './battle.js';
import { MORE, FUSE2, RELICS2 } from './verses2.js';
import { VOWS } from './vows.js';
const _a = v3();
export const SCHOOLS = { edge: ['Edge', '#ff9a3c'], voice: ['Voice', '#ffd98a'], wind: ['Wind', '#e9efe2'], stone: ['Stone', '#c98f6a'], wolf: ['Wolf', '#e4574a'], storm: ['Storm', '#c79bff'], dark: ['Oath', '#a02a3a'], vow: ['Vow', '#fff0cf'] };
// a cut that leaves the blade
export function crescent(p, dir, dmg, k = 1) { const g = p.g, o = p.center(v3()).addScaledVector(dir, 0.9); const b = g.fire(o, dir, { sp: 36, dmg, team: 0, src: p, pierce: 5 + (p.vc?.longbell ? 9 : 0), col: p.bcHot }); b.cres = k * (p.vc?.longbell ? 2 : 1); b.side = v3().copy(p.bl[0].side).addScaledVector(dir, -p.bl[0].side.dot(dir)); if (b.side.lengthSq() < 0.05) b.side.set(-dir.z, 0, dir.x); b.side.normalize(); b.life = 0.75; b.ret = 1; b.wide = 0.7 * b.cres; return b; }
export function bolt(g, f, dmg, src) { const c = f.center(v3()), top = v3(c.x + rnd(-6, 6), c.y + 34, c.z + rnd(-6, 6)); for (let i = 0; i < 3; i++) g.fx.zap(top, c, i ? C.white : C.pack, 0.12 - i * 0.03, 1.6, 4); g.after(0.05, () => g.fx.zap(top, c, C.pack, 0.09, 1.6, 4)); g.explode(c, 2.6, dmg, 0, { src, col: C.pack }); g.au.play('zap', c); if (!f.dead) f.status.shock = 2; }
const near = (p, r) => p.g.fighters.filter(f => f.team === 1 && !f.dead && f.pos.distanceTo(p.pos) < r + f.r);
const ice = (p, f) => { if (p.vc.shatter && f.status.burn > 0 && f.status.chill > 0 && !f.dead) { f.status.burn = f.status.chill = 0; p.g.explode(f.center(v3()), 4, 55 * p.m.dmg, 0, { src: p, col: C.ice }); } };

// id, name, one line, school, max copies, rarity 0-2, per-copy change, hooks
export const VERSES = [...[
  ['honed', 'Honed', 'Strikes hit 15% harder.', 'edge', 5, 0, p => { p.m.dmg *= 1.15; }],
  ['quick', 'Quick Hand', 'Swing 11% faster.', 'edge', 4, 0, p => { p.m.speed *= 1.11; }],
  ['long', 'Long Wave', 'The blade reaches further.', 'edge', 3, 0, p => { p.m.reach *= 1.15; }],
  ['harvest', 'Red Harvest', 'Every cut gives back a little life.', 'edge', 3, 1, p => { p.m.steal += 0.9; }],
  ['third', 'Third Bell', 'Every third strike looses a flying cut.', 'edge', 3, 1, null, { swing: (p, a) => { if (a.third) crescent(p, p.F.clone(), 34 * p.m.dmg * p.vc.third, 1.2); } }],
  ['kindle', 'Kindle', 'Cuts set things alight.', 'edge', 2, 1, null, { hit: (p, f) => { f.status.burn = Math.max(f.status.burn, 2 + 2 * p.vc.kindle); ice(p, f); } }],
  ['rime', 'Rime', 'Cuts slow what they touch.', 'edge', 2, 1, null, { hit: (p, f) => { f.status.chill = 1.5 + 1.5 * p.vc.rime; ice(p, f); } }],
  ['execute', 'Last Word', 'Cuts finish anything below a quarter life.', 'edge', 1, 2, null, { hit: (p, f, at, d) => { if (!f.T.boss && f.hp - d < f.maxhp * 0.25 && f.hp - d > 0) p.g.after(0, () => f.hurt(999, { src: p, dir: p.F.clone(), kind: 'blade' })); } }],
  ['open', 'Open Wound', 'Staggered foes take 40% more.', 'edge', 3, 1, null, { hit: (p, f, at, d) => { if (f.stagT > 0) f.hp -= d * 0.4 * p.vc.open; } }],
  ['mirror', 'Mirror', 'Returned shots hit far harder.', 'stone', 3, 0, p => { p.m.ret *= 1.55; }],
  ['splinter', 'Splinter', 'A perfect return splits in three.', 'stone', 1, 2, null, { deflect: (p, b, perfect) => { if (!perfect || b.split) return; b.split = 1; for (const s of [-0.16, 0.16]) { const d = b.v.clone().normalize().applyAxisAngle(UP, s); const n = p.g.fire(b.p, d, { sp: b.v.length(), dmg: b.dmg * 0.7, team: 0, src: p, col: p.bcHot }); n.ret = 2; n.split = 1; } } }],
  ['wide', 'Wide Ear', 'Longer window to parry.', 'stone', 2, 0, p => { p.m.parry += 0.07; }],
  ['tollparry', 'Answering Bell', 'A parry rings out and knocks them down.', 'stone', 2, 1, null, { parry: (p) => p.shock(3.5 + p.vc.tollparry * 1.5, 22 * p.vc.tollparry) }],
  ['riposte', 'Riposte', 'Strikes after a dodge or parry hit twice as hard.', 'stone', 2, 1, p => { p.m.crit += 0.6; }],
  ['hide', 'Thick Hide', '25 more life.', 'stone', 5, 0, p => { p.m.hp += 25; }],
  ['nerve', 'Iron Nerve', 'Take 10% less harm.', 'stone', 3, 0, p => { p.m.armor *= 0.9; }],
  ['breaker', 'Breaker', 'Shields and stances break sooner.', 'stone', 3, 0, p => { p.m.break *= 1.4; }],
  ['lungs', 'Deep Lungs', '25 more breath.', 'voice', 4, 0, p => { p.m.breath += 25; }],
  ['steady', 'Steady Breath', 'Breath returns 25% faster.', 'voice', 3, 0, p => { p.m.regen *= 1.25; }],
  ['choir', 'Under Breath', 'The voice costs 15% less.', 'voice', 3, 0, p => { p.m.cost *= 0.85; }],
  ['ringing', 'Ringing', 'The voice is ready 18% sooner.', 'voice', 3, 0, p => { p.m.cd *= 0.82; }],
  ['big', 'Big Voice', 'Shouts throw them much further.', 'voice', 3, 0, p => { p.m.shout *= 1.32; }],
  ['echo', 'Echo', 'Every shout comes back a moment later.', 'voice', 1, 2, null, { shout: (p, n, F, o) => { if (p.echoing) return; p.g.after(0.45, () => { if (p.dead) return; p.echoing = 1; const cd = p.cd.shout, v = p.vel.clone(); p.shout(); p.vel.copy(v); p.cd.shout = cd; p.echoing = 0; }); } }],
  ['under', 'Undertow', 'Drawn foes arrive hurt and open.', 'voice', 2, 1, null, { draw: (p, l) => { for (const f of l) { f.hurt(20 * p.vc.under, { src: p, dir: p.F.clone(), kind: 'draw' }); f.status.mark = 5; } } }],
  ['stillness', 'Long Stillness', 'Stillness lasts 45% longer.', 'voice', 2, 1, p => { p.m.still *= 1.45; }],
  ['shellburst', 'Loud Shell', 'The shell ends in a blast.', 'voice', 2, 1, null, { shell: (p) => p.g.after(3.55, () => { if (!p.dead) { p.shock(6 + p.vc.shellburst, 40 * p.vc.shellburst, 9); } }) }],
  ['thunderhead', 'Thunderhead', 'Thunder is stronger and leaps once more.', 'storm', 4, 0, p => { p.m.thunder *= 1.3; p.m.arc = (p.m.arc || 0) + 1; }],
  ['ground', 'Bad Weather', 'Shocked foes burst when they fall.', 'storm', 2, 1, null, { kill: (p, f) => { if (f.status.shock > 0) { const c = f.center(v3()); p.g.after(0.06, () => p.g.explode(c, 3.4, 26 * p.vc.ground * p.m.thunder, 0, { src: p, col: C.pack })); } } }],
  ['rod', 'Lightning Rod', 'Lightning finds someone every few seconds.', 'storm', 3, 1, null, { tick: (p, dt) => { p.rodT = (p.rodT ?? 4) - dt; if (p.rodT <= 0) { p.rodT = 6.5 / p.vc.rod; const l = near(p, 28); if (l.length) bolt(p.g, l[Math.random() * l.length | 0], 38 * p.m.thunder, p); } } }],
  ['conduct', 'Conductor of Storms', 'Parries call lightning on the attacker.', 'storm', 1, 2, null, { parry: (p, s) => { if (s && s.T) bolt(p.g, s, 80 * p.m.thunder, p); } }],
  ['step3', 'Third Step', 'One more jump in the air.', 'wind', 2, 0, p => { p.m.jumps++; }],
  ['fleet', 'Fleet', 'Move 10% faster.', 'wind', 3, 0, p => { p.m.move *= 1.1; }],
  ['razor', 'Razor Step', 'Dashing cuts everything you pass.', 'wind', 2, 1, null, { dash: (p) => { const hit = new Set(); for (let i = 0; i < 6; i++) p.g.after(i * 0.035, () => { for (const f of p.g.near(p.pos.x, p.pos.z, 2)) if (f.team === 1 && !f.dead && !hit.has(f) && f.pos.distanceTo(p.pos) < 1.7 + f.r) { hit.add(f); const at = f.center(v3()); p.g.fx.sparks(at, UP, 12, C.gold, 8); p.g.au.play('cut', at); f.hurt(30 * p.vc.razor * p.m.dmg, { src: p, dir: p.dashD.clone(), kind: 'blade', at, cut: f.rig ? [1, at, v3(rnd(-1, 1), 1, rnd(-1, 1)).normalize()] : null }); } }); } }],
  ['ghostw', 'Ghostwalk', 'Slip a blow to heal and answer with a flying cut.', 'wind', 2, 1, null, { ghost: (p, s) => { p.hp = Math.min(p.maxhp, p.hp + 6 * p.vc.ghostw); const d = s?.pos ? v3().subVectors(s.center ? s.center(_a) : s.pos, p.center(v3())).normalize() : p.F.clone(); p.g.after(0.12, () => crescent(p, d, 50 * p.m.dmg * p.vc.ghostw, 1.4)); } }],
  ['tail', 'Tailwind', 'A kill gives your dash back.', 'wind', 1, 1, null, { kill: (p) => { p.dashes = 2; } }],
  ['meteor', 'Meteor', 'Plunges land with a rolling shock.', 'wind', 2, 1, null, { plunge: (p, h) => p.g.wave(p.pos.clone(), 0, 34 * p.vc.meteor * p.m.dmg, 20, 14, { src: p, col: p.bcHot }) }],
  ['screw', 'Corkscrew', 'A kill while spinning readies the spin again.', 'wind', 1, 1, null, { kill: (p) => { if (p.act?.k === 'drill') { p.cd.drill = 0; p.br = Math.min(p.maxbr, p.br + 14); } } }],
  ['hang', 'Hanging Blade', 'Hold the throw and the blade stays out, sawing.', 'edge', 2, 1, p => { p.m.hang = (p.m.hang || 0) + 1.5; p.m.throwRe = 0.28; }],
  ['fan', 'Fan of Knives', 'A throw also looses flying cuts.', 'edge', 2, 1, null, { throw: (p) => { const n = p.vc.fan; for (let i = -n; i <= n; i++) if (i) crescent(p, p.F.clone().applyAxisAngle(UP, i * 0.17), 24 * p.m.dmg, 0.9); } }],
  ['quake', 'Heavy Stone', 'Slams, falls and hurled things hit 45% harder.', 'stone', 3, 0, p => { p.m.slam *= 1.45; }],
  ['bombs', 'Live Stone', 'Things you hurl burst where they land.', 'stone', 1, 2, null, { hurl: (p, h) => { const g = p.g; const chk = (n) => g.after(0.05, () => { const v = h.b ? h.b.linvel() : h.vel; const s = v ? Math.hypot(v.x, v.y, v.z) : 0; if (n <= 0 || s < 15 || h.dead) { const c = h.b ? h.pos : h.center(v3()); g.explode(c, 5, 60 * p.m.slam, 0, { src: p }); } else chk(n - 1); }); chk(40); } }],
  ['alpha', 'Alpha', 'Your wolf bites 45% harder.', 'wolf', 3, 0, p => { p.m.wolf *= 1.45; }],
  ['share', 'Shared Kill', 'Your wolf feeds you when it bites.', 'wolf', 2, 1, null, { bite: (p) => { p.hp = Math.min(p.maxhp, p.hp + 3 * p.vc.share); p.br = Math.min(p.maxbr, p.br + 6); } }],
  ['kin', 'Kin', 'Two wolf-sworn fight beside you on every field.', 'wolf', 2, 1, null, { start: (p) => { for (let i = 0; i < 2 * p.vc.kin; i++) p.g.spawn(i % 2 ? 'packGun' : 'pack', p.pos.x + rnd(-3, 3), p.pos.z + rnd(-3, 3)); } }],
  ['howler', 'Long Howl', 'The Howl lasts longer and Harmony builds faster.', 'wolf', 2, 1, p => { p.m.rageT = (p.m.rageT || 0) + 4; p.m.harm *= 1.2; }],
  ['blood', 'Loud Blood', 'The closer to death, the harder you hit.', 'wolf', 1, 1, null, { tick: (p) => { const k = 1 + 0.6 * (1 - p.hp / p.maxhp); if (p._lb) p.m.dmg /= p._lb; p._lb = k; p.m.dmg *= k; } }],
  ['refuse', 'Refusal', 'Once on each field, death does not take.', 'wolf', 1, 2, null, { death: (p) => { if (p.refused) return false; p.refused = true; p.hp = p.maxhp * 0.4; p.inv = 2; p.shock(7, 60, 9); p.g.au.voice('howl', p.pos); p.g.hud?.banner('NOT YET'); return true; } }],
  // bargains
  ['glass', 'Glass Fang', 'Hit 60% harder. Be hit 50% harder.', 'dark', 1, 1, p => { p.m.dmg *= 1.6; p.m.armor *= 1.5; }],
  ['debt', 'Red Debt', 'The voice is free. It costs you blood.', 'dark', 1, 1, p => { p.m.cost *= 0.02; p.debt = 1; }],
  ['heavy', 'Millstone', 'Twice the blow. Slower hands and feet.', 'dark', 1, 1, p => { p.m.dmg *= 2; p.m.speed *= 0.75; p.m.move *= 0.88; }],
].map(([id, n, s, k, max, r, ap, on]) => ({ id, n, s, k, max, r, ap, on })), ...MORE];
// two verses that become a third
export const FUSED = [...[
  ['shatter', 'Shatterpoint', 'Fire meets frost: they burst.', ['kindle', 'rime'], null, {}],
  ['longbell', 'Bell and Rope', 'Flying cuts double in size and pass through crowds.', ['third', 'long'], null, {}],
  ['skyfall', 'Open Sky', 'Killing with thunder calls the sky down.', ['thunderhead', 'ground'], null, { kill: (p, f, o) => { if (o.kind === 'thunder') { const l = near(p, 24); if (l.length) p.g.after(0.15, () => bolt(p.g, l[Math.random() * l.length | 0], 60 * p.m.thunder, p)); } } }],
  ['stampede', 'Slaughterwind', 'Every dash looses a ring of cuts.', ['razor', 'tail'], null, { dash: (p) => { for (let i = 0; i < 6; i++) crescent(p, v3(Math.sin(i * 1.047 + p.ay), 0, Math.cos(i * 1.047 + p.ay)), 26 * p.m.dmg, 0.9); } }],
  ['avalanche', 'Avalanche', 'Shouts tear the ground open ahead of you.', ['big', 'quake'], null, { shout: (p, n, F, o) => { for (let i = 1; i < 5; i++) p.g.after(i * 0.09, () => { const q = v3(p.pos.x + F.x * i * 3.2, 0, p.pos.z + F.z * i * 3.2); q.y = p.g.w.surf(q.x, q.z); p.g.explode(q, 2.4 + i * 0.3, 30 * p.m.slam, 0, { src: p, col: p.bcHot }); }); } }],
  ['moon', 'Moon Pack', 'A second wolf answers.', ['alpha', 'kin'], null, { start: (p) => p.secondWolf?.() }],
  ['hall', 'Hall of Mirrors', 'Perfect returns seek out new targets.', ['mirror', 'splinter'], null, { deflect: (p, b, perfect) => { if (perfect) { const l = near(p, 40); if (l.length) b.home = l[Math.random() * l.length | 0]; } } }],
].map(([id, n, s, needs, ap, on]) => ({ id, n, s, k: 'dark', max: 1, r: 3, needs, ap, on })), ...FUSE2];
export const V = Object.fromEntries([...VERSES, ...FUSED, ...VOWS].map(v => [v.id, v]));

export function learn(p, id) { const v = V[id]; if (!v) return; const c = p.vc || (p.vc = {}); if ((c[id] || 0) >= v.max) return; const first = !c[id]; c[id] = (c[id] || 0) + 1; p.verses.push(id); const lb = p._lb; if (lb) { p.m.dmg /= lb; p._lb = 0; } v.ap?.(p); if (first && v.on) for (const k in v.on) p.on(k, v.on[k]); refit(p); }
export function refit(p) { const mh = 100 + p.m.hp + (p.baseHp || 0), mb = 100 + p.m.breath + (p.baseBr || 0); p.hp += Math.max(0, mh - p.maxhp); p.maxhp = mh; p.br += Math.max(0, mb - p.maxbr); p.maxbr = mb; p.hp = Math.min(p.hp, mh); }
// three to choose from, weighted to what you already hold
// who there is to teach: no use learning to lead a pack you did not bring
export const WITH = { men: true, kin: true };
export const known = (l) => (l || []).filter(k => V[k]);
export function offer(rng, held, { n = 3, luck = 0, rare = false, school = '' } = {}) { const c = {}; for (const h of held) c[h] = (c[h] || 0) + 1; const out = []; const f = FUSED.filter(v => !c[v.id] && v.needs.every(q => c[q])); if (f.length) out.push(rng.pick(f)); const sch = {}; for (const h of held) sch[V[h].k] = (sch[V[h].k] || 0) + 1; const pool = VERSES.filter(v => (c[v.id] || 0) < v.max && (!v.need || WITH[v.need])); while (out.length < n && pool.length) { let tot = 0; const W = pool.map(v => { const w = (rare ? [0.15, 1, 1.4] : [1, 0.55 + luck * 0.15, 0.16 + luck * 0.08])[v.r] * (1 + 0.25 * (sch[v.k] || 0)) * (v.k === 'dark' ? 0.45 : 1) * (v.k === school ? 7 : 1); tot += w; return w; }); let x = rng.f() * tot, i = 0; while (i < W.length - 1 && (x -= W[i]) > 0) i++; out.push(pool[i]); pool.splice(i, 1); } return out; }

// kept between hunts, two worn at a time
export const RELICS = [...[
  ['soil', 'Grave Soil', '20 more life.', 60, p => { p.baseHp = 20; }], ['lung', 'Old Lung', '20 more breath.', 60, p => { p.baseBr = 20; }],
  ['tooth', 'Milk Tooth', 'Your wolf bites harder.', 90, p => { p.m.wolf *= 1.3; }], ['feather', 'Kite Feather', 'One more jump.', 120, p => { p.m.jumps++; }],
  ['tongue', 'Iron Tongue', 'Longer window to parry.', 120, p => { p.m.parry += 0.05; }], ['bell', 'Cracked Bell', 'Start each hunt with a verse.', 160, null],
  ['candle', 'Black Candle', 'Harmony never fades.', 160, p => { p.on('tick', q => { q.harmT = 0; }); }], ['dice', 'Knucklebones', 'Two more chances to redraw.', 180, null],
  ['horn', 'Hollow Horn', 'Calls fill faster.', 200, null], ['heart', 'Second Heart', 'Rise once more on each hunt.', 260, null],
  ['ember', 'Ember Jar', 'Every tenth cut sets fire to a crowd.', 260, p => { let n = 0; p.on('hit', (q, f, at) => { if (++n % 10 === 0) { q.g.explode(at.clone(), 3, 20, 0, { src: q }); for (const e of q.g.near(at.x, at.z, 4)) if (e.team === 1) e.status.burn = 4; } }); }],
  ['string', 'Broken String', 'Start with a third step and less life.', 90, p => { p.m.jumps++; p.m.dmg *= 1.15; p.baseHp = (p.baseHp || 0) - 25; }],
].map(([id, n, s, cost, ap]) => ({ id, n, s, cost, ap })), ...RELICS2];
export const REL = Object.fromEntries(RELICS.map(r => [r.id, r]));
