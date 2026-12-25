// The last field of a hunt. Five ways it can go.
import { v3 } from './util.js';
import { TYPES } from './fighters.js';
import { newRival, STYLES } from './rivals.js';
import { Duet } from './duet.js';
import { taleOf, whisper } from './tale.js';
import { heavy, wears } from './freed.js';
import { second, rider } from './mended.js';

export const FINALS = {
  baton: ['The Conductor', 'It learns your hand. Do not rush it'],
  pair: ['The Two Chairs', 'Two of your own stand in front of it. Set them both free'],
  ride: ['The Procession', 'It has climbed onto something great. Bring them both down'],
  choir: ['The Full Choir', 'Five bells hold it up. Break them all'],
  mirror: ['The Unsung', 'It has your blade and your hand'],
};
export const FIN_K = Object.keys(FINALS);
// two of the five to choose from, and one you have not seen while there is one
export function finalsFor(rng, seen = {}, act = 3) { const l = rng.shuffle(FIN_K.filter(k => act > 2 || k !== 'mirror')).sort((a, b) => (seen[a] || 0) - (seen[b] || 0)); return Object.keys(seen).length ? [l[0], l[1]] : ['baton', l.find(k => k !== 'baton')]; }

const ahead = (g, d) => { const p = g.P, a = p.ay; const q = v3(p.pos.x + Math.sin(a) * d, 0, p.pos.z + Math.cos(a) * d), r = Math.hypot(q.x, q.z); if (r > 135) q.multiplyScalar(135 / r); return q; };
const many = (g) => 1 + 0.6 * (g.players.length - 1);
function boss(m, at, k = 1) { const g = m.g, f = g.spawn('conductor', at.x, at.z); f.maxhp = f.hp = (1500 + m.stage * 110) * (g.mod.hp ?? 1) * many(g) * k; f.lastly = k < 1 ? 0.92 : 0.64; f.dmg *= 0.8; return f; }
// these are the end of it themselves, and he only looks on. The Unsung, not before the story has been told
export const own = (m) => !m.g.net && (['ride', 'pair'].includes(m.node.fin) || m.node.fin === 'mirror' && taleOf(m.g.app.save).act > 2) && !m.node.tale;
// two who fight alike are one fight twice
const other = (v, w) => { if (w && v.style === w.style) v.style = STYLES[(STYLES.indexOf(v.style) + 2) % STYLES.length]; return v; };
const KNOWS = { fang: 'needle', twins: 'storm', jaw: 'gate', maul: 'anvil' };

export function runFinal(m, dt) {
  const g = m.g, F = m.node.fin || 'baton'; m.need = 1;
  if (!m.set) { m.set = 1; m.step = 0; m.wait = 0; if (g.au.on) g.au.score?.warm(); g.au.play('toll', g.P.pos, 2);
    if (F === 'pair') { const c = ahead(g, 24); m.two = [0, 1].map(i => { const f = m.hollow(c.x + (i ? 5 : -5), c.z + (i ? 3 : -3), other(newRival(m.rng, 1, m.two_ ? [m.two_.n] : []), m.two_)); m.two_ = f.rv; f.noFlee = true; f.maxhp = f.hp = f.maxhp * 0.5; f.dmg *= 0.62; return f; }); m.tk0 = g.mod.tokens; g.mod.tokens = 1; m.duet = new Duet(g, m.two); m.bossF = m.two[0]; }
    else if (F === 'ride') { const k = m.rng.pick(['giant', 'king', 'organG']), at = ahead(g, k === 'king' ? 26 : 46); const f = g.spawn(k, at.x, at.z, { quiet: true }); f.maxhp = f.hp = (TYPES[k].hp + m.stage * 150) * (g.mod.hp ?? 1) * many(g) * (own(m) ? 0.95 : 0.55); m.bossF = f; m.gk = k; if (own(m)) { second(f); rider(f); f.bossName = 'The Procession'; f.sec.turn = ['HE STANDS UP ON ITS BACK', 'Now it plays what he plays']; } }
    else if (F === 'mirror') { const at = ahead(g, 22); const v = newRival(m.rng, 2, []); v.style = KNOWS[g.P.form] || 'needle'; v.cape = '#0e0c12'; v.wave = '#ffffff'; v.bone = '#17151c'; v.scar = null; const f = m.hollow(at.x, at.z, v); f.noFlee = true; f.maxhp = f.hp = f.maxhp * 0.85; f.dmg *= 0.62; f.bossName = 'The Unsung'; f.unsung = 1; m.bossF = f; if (own(m)) { f.knee = 1; f.maxhp = f.hp = f.maxhp * 1.45; } if (!g.net && heavy(taleOf(g.app.save))) { f.maxhp = f.hp = f.maxhp * 1.15; wears(g, f); g.after(9, () => whisper('', 'It is wearing the ones you kept.')); } }
    else { m.bossF = boss(m, ahead(g, 26), F === 'choir' ? 0.9 : 1); if (F === 'choir') m.bossF.lastly = 0.8; } }
  const b = m.bossF;
  if (F === 'choir' && !m.sung && m.shown && !g.P.away) { m.sung = 1; b.last(); }
  if (F === 'choir' && b.T.fly && !b.fin) m.flow(dt, 0.4);
  if (F === 'pair' && m.step === 0) { const l = m.two.filter(f => !f.dead); if (l.length) { m.duet.update(dt); if (b.dead) m.bossF = l[0]; if (l.length === 1 && !g.net?.client) { const h = l[0], d = m.two.find(f => f !== h); if (own(m) && !h.also) { h.knee = 2; h.pair = d.rv; h.maxhp *= 1.9; h.hp = Math.max(h.hp, h.maxhp * 0.55); h.dmg *= 1.2; g.mod.tokens = m.tk0; } Duet.heir(h, d); } } else if (own(m)) m.step = 2; else { m.wait += dt; if (m.wait > 1.4) { m.step = 1; m.shown = 0; m.card = FINALS.baton; g.mod.tokens = m.tk0; m.bossF = boss(m, ahead(g, 20), 0.72); } } }
  if (F === 'ride' && m.step === 0 && b.dead && own(m)) m.step = 2; else if (F === 'ride' && m.step === 0 && b.dead) { m.wait += dt; if (m.wait > 0.8 && !m.fare) { m.step = 1; m.shown = 0; m.card = FINALS.baton; const at = b.pos.clone(); m.bossF = boss(m, at, 0.72); } }
  if (F === 'mirror' && m.step === 0 && !b.dead) { if (!m.half && b.hp < b.maxhp * 0.5) { m.half = 1; g.mute = 1; g.net?.event('mute', 1); g.ground.snuff(1); g.hud?.banner('THE SILENCE', 'Your own cuts come back'); g.au.play('toll', b.pos, 2); g.slowT = 0.5; } if (m.half && !b.pled) m.echo(b, dt); }
  if (F === 'mirror' && b.dead && m.half === 1) { m.half = 2; g.mute = 0; g.net?.event('mute', 0); g.ground.snuff(0); }
  if (F === 'mirror' && m.step === 0 && own(m)) { if (b.pled && !m.hs) { m.hs = 1; g.mute = 0; g.ground.snuff(0); } if (b.dead) m.step = 2; } else if (F === 'mirror' && m.step === 0 && b.dead && !m.fare) { m.wait += dt; if (m.wait > 1.4) { m.step = 1; m.shown = 0; m.half = 3; m.card = FINALS.baton; m.bossF = boss(m, ahead(g, 20), 0.72); } }
  m.prog = m.bossF.dead && last(m) ? 1 : 0; m.line = F === 'pair' && m.step === 0 ? m.two.filter(f => !f.dead).length + ' BEFORE IT' : m.half === 1 ? 'YOUR CUTS COME BACK' : m.bossF.line?.() ?? '';
  m.marks = m.bossF.dead ? [] : [{ p: m.bossF.pos, n: (m.bossF.bossName || m.bossF.T.name).toUpperCase(), k: 'foe', f: m.bossF }];
}
export const last = (m) => { const F = m.node.fin || 'baton'; return !(['pair', 'ride', 'mirror'].includes(F) && m.step === 0 && !(own(m) && (F !== 'pair' || m.two?.every(f => f.dead)))); };
