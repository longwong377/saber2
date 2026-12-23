// More of what a hunt can teach: for the bare hand, the pack, the beasts, the storm and those who stand still. Same shape as verses.js.
import { v3, rnd, UP, clamp } from './util.js';
import { C } from './battle.js';
import { crescent, bolt } from './verses.js';
const near = (p, r) => p.g.fighters.filter(f => f.team === 1 && !f.dead && f.pos.distanceTo(p.pos) < r + f.r);
const at = (p, q, r) => p.g.fighters.filter(f => f.team === 1 && !f.dead && f.pos.distanceTo(q) < r + f.r);
const heal = (p, n) => { p.hp = Math.min(p.maxhp, p.hp + n); }, breathe = (p, n) => { p.br = Math.min(p.maxbr, p.br + n); };
// a multiplier that comes and goes: what it was is taken out before what it is goes in
const lean = (p, id, key, k) => { const m = p._mu || (p._mu = {}); if (m[id] === k) return; p.m[key] = p.m[key] / (m[id] || 1) * k; m[id] = k; };
const mine = (p) => p.g.band?.men.filter(m => !m.dead && !m.man?.str) || [];
const rage = (p, t) => { for (const m of mine(p)) if (!m.down) m.rageB = Math.max(m.rageB || 0, t); for (const k of p.g.kin) if (k.owner === p) k.rage = Math.max(k.rage || 0, t); };
const cut = (o) => o?.kind === 'blade' || o?.kind === 'slash' || !!o?.cut;
export const MORE = [
  // edge
  ['cleave', 'Wide Cut', 'A killing cut carries on into the next one.', 'edge', 3, 1, null, { kill: (p, f, o) => { if (p.clv || (o.kind && !cut(o))) return; const l = at(p, f.pos, 4.5).filter(q => q !== f)[0]; if (!l) return; p.clv = 1; const c = l.center(v3()); p.g.fx.sparks(c, UP, 10, C.gold, 8); l.hurt(30 * p.vc.cleave * p.m.dmg, { src: p, dir: v3().subVectors(l.pos, f.pos).normalize(), kind: 'blade' }); p.clv = 0; } }],
  ['first', 'First Note', 'The first cut on anyone lands half again as hard.', 'edge', 3, 0, null, { hit: (p, f, a, d) => { if (!f._note) { f._note = 1; f.hp -= d * 0.5 * p.vc.first; } } }],
  ['tally', 'Tally', 'Every link in your chain sharpens the blade.', 'edge', 2, 1, null, { tick: (p) => lean(p, 'tally', 'dmg', 1 + Math.min(25, p.chainT > 0 ? p.chain : 0) * 0.015 * p.vc.tally) }],
  ['severer', 'Severer', 'Taking a limb staggers everyone who saw.', 'edge', 2, 1, null, { sever: (p, f) => { for (const q of at(p, f.pos, 4 + p.vc.severer * 1.5)) if (q !== f) q.hurt(6, { src: p, poise: 90, kind: 'shock' }); p.g.fx.ring(f.center(v3()), UP, 0.3, 5, 0.6, 0.35, C.red, 1); breathe(p, 8); } }],
  ['bright', 'Bright Edge', 'Unhurt, every swing looses a flying cut.', 'edge', 2, 1, null, { swing: (p) => { if (p.hp >= p.maxhp * 0.97) crescent(p, p.F.clone(), 15 * p.vc.bright * p.m.dmg, 0.8); } }],
  ['throwback', 'Homesick Blade', 'Everyone the thrown blade cuts gives back breath.', 'edge', 2, 0, null, { throwhit: (p) => { breathe(p, 6 * p.vc.throwback); heal(p, p.vc.throwback); } }],
  // stone
  ['standing', 'Standing Stone', 'Hold your ground and take a third less.', 'stone', 2, 0, null, { tick: (p) => lean(p, 'stand', 'armor', p.grounded && Math.hypot(p.vel.x, p.vel.z) < 1.5 ? 1 - 0.3 * p.vc.standing / (1 + 0.25 * (p.vc.standing - 1)) : 1) }],
  ['thorns', 'Thorned Mantle', 'Whoever strikes you is struck.', 'stone', 3, 0, null, { hurt: (p, d, o) => { const s = o.src; if (s?.hurt && s.team === 1 && !s.dead && s.pos.distanceTo(p.pos) < 6) { s.hurt(14 * p.vc.thorns + d * 0.5, { src: p, dir: v3().subVectors(s.pos, p.pos).setY(0).normalize(), kind: 'thorn', poise: 24 }); p.g.fx.sparks(s.center(v3()), UP, 8, C.red, 7); } } }],
  ['bank', 'Held Breath', 'A parry gives back a third of your breath.', 'stone', 2, 0, null, { parry: (p) => breathe(p, p.maxbr * 0.33 * p.vc.bank) }],
  ['gong', 'Gong', 'Break one guard and the ones beside it crack.', 'stone', 2, 1, null, { break: (p, f) => { const c = f.center(v3()); p.g.fx.ring(c, UP, 0.4, 6, 0.9, 0.45, C.gold, 1); p.g.au.play('toll', c, 0.6); for (const q of at(p, f.pos, 6)) if (q !== f) q.hurt(26 * p.vc.gong, { src: p, poise: 60, kind: 'shock', dir: v3().subVectors(q.pos, f.pos).setY(0).normalize() }); } }],
  ['mason', 'Mason', 'Bare hands hit 40% harder.', 'stone', 3, 0, p => { p.m.fist *= 1.4; }],
  ['knuckle', 'Broken Ground', 'Every fourth bare blow splits the ground.', 'stone', 2, 1, null, { fist: (p, f) => { p.knN = (p.knN || 0) + 1; if (p.knN % 4 === 0) { const c = f.pos.clone(); c.y = p.g.w.surf(c.x, c.z); p.g.explode(c, 3.4, 32 * p.vc.knuckle * p.m.slam, 0, { src: p, col: p.bcHot }); } } }],
  ['catcher', 'Full Hands', 'Catch a shot and it feeds you.', 'stone', 2, 0, null, { catch: (p) => { breathe(p, 7 * p.vc.catcher); heal(p, 2 * p.vc.catcher); } }],
  // voice
  ['chorus', 'Chorus', 'After any voice, your next swing flies.', 'voice', 2, 1, null, { voice: (p) => { p.chr = 1; }, swing: (p) => { if (p.chr) { p.chr = 0; crescent(p, p.F.clone(), 44 * p.vc.chorus * p.m.dmg, 1.5); } } }],
  ['return', 'Quick Return', 'Every kill brings your voices back sooner.', 'voice', 3, 0, null, { kill: (p) => { for (const k in p.cd) p.cd[k] = Math.max(0, p.cd[k] - 0.5 * p.vc.return); } }],
  ['reson', 'Resonance', 'The fuller your Harmony, the faster you breathe.', 'voice', 2, 0, null, { tick: (p, dt) => breathe(p, p.harm * 0.05 * p.vc.reson * dt) }],
  ['lull', 'Lullaby', 'Every voice slows whoever is close enough to hear.', 'voice', 2, 1, null, { voice: (p) => { for (const f of near(p, 8)) f.status.chill = Math.max(f.status.chill, 1.5 * p.vc.lull); } }],
  ['hymn', 'Hymn', 'Every voice closes a wound.', 'voice', 3, 0, null, { voice: (p) => heal(p, 3 * p.vc.hymn) }],
  // storm
  ['static', 'Static', 'Run far enough and the next cut calls lightning.', 'storm', 2, 1, null, { tick: (p, dt) => { p.stD = Math.min(30, (p.stD || 0) + Math.hypot(p.vel.x, p.vel.z) * dt); if (p.stD >= 30 && Math.random() < 0.25) p.g.fx.zap(p.center(v3()).add(v3(rnd(-0.5, 0.5), rnd(-0.7, 0.7), rnd(-0.5, 0.5))), p.center(v3()), C.pack, 0.03, 0.4, 2); }, hit: (p, f) => { if ((p.stD || 0) >= 30) { p.stD = 0; bolt(p.g, f, 55 * p.vc.static * p.m.thunder, p); } } }],
  ['coil', 'Coil', 'The shocked take a quarter more.', 'storm', 3, 0, null, { hit: (p, f, a, d) => { if (f.status.shock > 0) f.hp -= d * 0.25 * p.vc.coil; } }],
  ['crown', 'Storm Crown', 'Near full Harmony, sparks leap from you on their own.', 'storm', 2, 1, null, { tick: (p, dt) => { if (p.harm < 75) return; p.crT = (p.crT || 0) - dt; if (p.crT > 0) return; p.crT = 0.9 / p.vc.crown; const l = near(p, 9); if (!l.length) return; const f = l[Math.random() * l.length | 0], c = f.center(v3()); p.g.fx.zap(p.center(v3()).add(v3(0, 0.8, 0)), c, C.pack, 0.07, 0.8, 3); p.g.au.play('zap', c, 0.4); f.hurt(12 * p.m.thunder, { src: p, kind: 'thunder' }); f.status.shock = 1.5; } }],
  ['skyret', 'Answered Prayer', 'A perfect return is followed by lightning.', 'storm', 2, 1, null, { deflect: (p, b, perfect) => { if (!perfect) return; const l = near(p, 36).sort((a, c) => a.pos.distanceTo(p.pos) - c.pos.distanceTo(p.pos)); if (l.length) p.g.after(0.12, () => { if (!l[0].dead) bolt(p.g, l[0], 45 * p.vc.skyret * p.m.thunder, p); }); } }],
  // wind
  ['updraft', 'Updraft', 'A kill in the air gives back your jumps and your dash.', 'wind', 1, 1, null, { kill: (p) => { if (!p.grounded) { p.jumps = 0; p.dashes = 2; } } }],
  ['gale', 'Gale', 'A dash throws aside whoever stands in it.', 'wind', 2, 0, null, { dash: (p) => { for (let i = 0; i < 4; i++) p.g.after(i * 0.05, () => { for (const f of near(p, 2.4)) if (!f._gl || p.g.time - f._gl > 0.6) { f._gl = p.g.time; f.hurt(8 * p.vc.gale, { src: p, kind: 'shock', poise: 40 }); f.launch(v3().subVectors(f.pos, p.pos).setY(0).normalize().multiplyScalar(7 + 3 * p.vc.gale).setY(5), 5); } }); } }],
  ['headlong', 'Headlong', 'The faster you go, the harder you hit.', 'wind', 3, 0, null, { hit: (p, f, a, d) => { f.hp -= d * 0.3 * p.vc.headlong * clamp(Math.hypot(p.vel.x, p.vel.z) / 10 - 0.35, 0, 1.2); } }],
  ['slip', 'Slow Water', 'Slip a blow and the world waits longer.', 'wind', 2, 1, null, { ghost: (p) => { p.g.slowT = Math.max(p.g.slowT, 0.6 + 0.7 * p.vc.slip); p.critT = Math.max(p.critT || 0, 1.2); } }],
  // wolf: the ones beside you
  ['drilled', 'Drilled', 'Your pack hits 30% harder.', 'wolf', 3, 0, p => { p.m.men *= 1.3; }, null, 'men'],
  ['coats', 'Thick Coats', 'Your pack takes a fifth less.', 'wolf', 3, 0, p => { p.m.menA *= 0.8; }, null, 'men'],
  ['song', 'Blood Song', 'When one of yours kills, you heal.', 'wolf', 3, 0, null, { matekill: (p) => heal(p, 2 * p.vc.song) }, 'men'],
  ['vow', 'Blood Debt', 'When one of yours falls, the rest see red.', 'wolf', 1, 1, null, { matedown: (p) => { rage(p, 8); p.g.au.voice('howl', p.pos, 0.8); } }, 'men'],
  ['grief', 'Grief', 'For each of yours on the ground, you hit harder.', 'wolf', 2, 1, null, { tick: (p) => lean(p, 'grief', 'dmg', 1 + 0.15 * p.vc.grief * Math.min(5, mine(p).filter(m => m.down).length)) }, 'men'],
  ['whistle', 'Good Whistle', 'Your beasts hit 35% harder.', 'wolf', 3, 0, p => { p.m.beast *= 1.35; }, null, 'kin'],
  ['mother', 'Den Mother', 'Your beasts take a third less, and mend as you do.', 'wolf', 2, 0, p => { p.m.beastA *= 0.67; }, { tick: (p, dt) => { for (const k of p.g.kin) if (k.owner === p) k.heal(dt * 1.5 * p.vc.mother); } }, 'kin'],
  ['wardrum', 'War Drum', 'Every call sends the whole pack into a fury.', 'wolf', 1, 1, null, { call: (p) => { rage(p, 9); breathe(p, 20); } }],
  ['loved', 'Well Loved', 'Calls fill a quarter faster.', 'wolf', 3, 0, p => { const r = p.g.app.run; if (r) r.oathK = (r.oathK || 1) * 1.25; }],
  ['shepherd', 'Shepherd', 'Every call lands with a blast of its own.', 'wolf', 2, 1, null, { call: (p, id, q) => { if (!q) return; const c = q.clone(); p.g.after(1.2, () => { c.y = p.g.w.surf(c.x, c.z); p.g.explode(c, 6, 60 * p.vc.shepherd, 0, { src: p, col: p.bcHot, cool: 1 }); }); } }],
  ['last', 'Last Wolf', 'Alone, you hit 35% harder.', 'wolf', 2, 1, null, { tick: (p) => lean(p, 'last', 'dmg', mine(p).some(m => !m.down) || p.g.kin.some(k => k.owner === p && k.alive) ? 1 : 1 + 0.35 * p.vc.last) }],
  // bargains
  ['hollowed', 'Hollowed', 'Faster and higher. Your voice costs half again.', 'dark', 1, 1, p => { p.m.jumps++; p.m.move *= 1.22; p.m.cost *= 1.5; }],
  ['both', 'Both Ends', 'Breathe twice as fast. In a fight, it burns you.', 'dark', 1, 1, p => { p.m.regen *= 2; }, { tick: (p, dt) => { if (p.hp > 12 && near(p, 26).length) p.hp -= 0.9 * dt; } }],
  ['paper', 'Paper Crown', 'Hit 70% harder until the first time you are hit.', 'dark', 1, 1, null, { tick: (p) => lean(p, 'paper', 'dmg', p.torn ? 1 : 1.7), hurt: (p) => { if (!p.torn) { p.torn = 1; p.g.hud?.note('TORN'); p.g.au.play('shard', p.pos); } } }],
].map(([id, n, s, k, max, r, ap, on, need]) => ({ id, n, s, k, max, r, ap, on, need }));
export const FUSE2 = [
  ['pyre', 'Pyre', 'What burns, bursts.', ['kindle', 'cleave'], null, { kill: (p, f) => { if (f.status.burn > 0) { const c = f.center(v3()); p.g.after(0.05, () => p.g.explode(c, 4, 42 * p.m.dmg, 0, { src: p, col: C.ember })); } } }],
  ['glacier', 'Glacier', 'You leave winter where you dash.', ['rime', 'gale'], null, { dash: (p) => { const c = p.pos.clone(); p.g.fx.ring(p.center(v3()), UP, 0.4, 6, 1, 0.5, C.ice, 1); for (const f of at(p, c, 6)) { f.status.chill = 5; f.hurt(18 * p.m.dmg, { src: p, kind: 'frost', poise: 30 }); } } }],
  ['tempest', 'Tempest', 'Lightning walks behind you while you run.', ['static', 'headlong'], null, { tick: (p, dt) => { p.tmT = (p.tmT || 0) - dt; if (p.tmT <= 0 && Math.hypot(p.vel.x, p.vel.z) > 7) { p.tmT = 0.5; const l = near(p, 14); if (l.length) bolt(p.g, l[Math.random() * l.length | 0], 34 * p.m.thunder, p); } } }],
  ['host', 'The Whole Pack', 'Every call brings two more to fight beside you.', ['drilled', 'wardrum'], null, { call: (p, id, q) => { for (let i = 0; i < 2; i++) p.g.after(0.8 + i * 0.3, () => { if (p.g.fighters.filter(f => f.team === 0 && !f.dead).length < 30) p.g.spawn(i ? 'packGun' : 'pack', (q || p.pos).x + rnd(-3, 3), (q || p.pos).z + rnd(-3, 3)); }); } }],
  ['titan', 'Titan', 'Bare blows roll through the ground.', ['mason', 'quake'], null, { fist: (p, f) => { p.ttT = p.ttT ?? -9; if (p.g.time - p.ttT < 0.8) return; p.ttT = p.g.time; p.g.wave(p.pos.clone(), 0, 30 * p.m.slam, 19, 11, { src: p, col: p.bcHot }); } }],
  ['wildhunt', 'Wild Hunt', 'When a beast or your wolf kills, the sky joins in.', ['whistle', 'alpha'], null, { kinkill: (p, f) => { const l = at(p, f.pos, 12); if (l.length) p.g.after(0.15, () => { if (!l[0].dead) bolt(p.g, l[0], 60, p); }); } }],
  ['shrine', 'Shrine', 'A parry raises your shell, for a breath.', ['standing', 'bank'], null, { parry: (p) => { p.shell = Math.max(p.shell, 1.3); } }],
  ['aria', 'Aria', 'A voice gives back most of what it costs.', ['hymn', 'chorus'], null, { voice: (p) => p.g.after(0.25, () => breathe(p, 15)) }],
].map(([id, n, s, needs, ap, on]) => ({ id, n, s, k: 'dark', max: 1, r: 3, needs, ap, on }));
export const RELICS2 = [
  ['mask', 'Cracked Mask', 'Your pack hits harder.', 90, p => { p.m.men *= 1.2; }], ['collar', 'Spiked Collar', 'Your beasts hit harder.', 90, p => { p.m.beast *= 1.25; }],
  ['wraps', 'Red Wraps', 'Bare hands hit harder.', 90, p => { p.m.fist *= 1.35; }], ['knot', 'Wind Knot', 'Move a little faster.', 120, p => { p.m.move *= 1.08; }],
  ['flint', 'Flint', 'A parry strikes fire.', 160, p => { p.on('parry', q => { q.g.fx.ring(q.center(v3()), UP, 0.3, 4.5, 0.7, 0.4, C.ember, 1); for (const f of near(q, 4.5)) f.status.burn = Math.max(f.status.burn, 3); }); }], ['thread', 'Gold Thread', 'Take a little less from everything.', 160, p => { p.m.armor *= 0.9; }],
  ['eye', 'Glass Eye', 'Returned shots hit harder.', 120, p => { p.m.ret *= 1.4; }], ['seed', 'Drum Seed', 'Begin every field with a call nearly ready.', 180, p => { p.on('start', q => { const m = q.g.mode; if (m && !q.g.war) m.oath = Math.min(100, (m.oath || 0) + 30); }); }],
  ['moth', 'Moth in Amber', 'Wounds close when nothing is near.', 200, p => { p.on('tick', (q, dt) => { if (q.hp < q.maxhp && !near(q, 15).length) heal(q, 1.6 * dt); }); }], ['nails', 'Nail Crown', 'Hit harder, with less life.', 120, p => { p.m.dmg *= 1.25; p.baseHp = (p.baseHp || 0) - 30; }],
].map(([id, n, s, cost, ap]) => ({ id, n, s, cost, ap }));
