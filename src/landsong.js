// Every land hears the song. What a note does to the task in hand, and what a howl does.
//   HEAR[task](field, who sang, bar 0 to 3, howl?, how far it carries) -> the places that answered
import { v3, angDiff, rnd } from './util.js';
import { C } from './battle.js';
import { FIRE } from './things.js';
const at = (p, q) => Math.hypot(q.x - p.pos.x, q.z - p.pos.z);
const close = (p, l, r) => l.filter(t => t && !t.dead && at(p, t.pos) < r).sort((a, b) => at(p, a.pos) - at(p, b.pos));
const hurry = (f, p, l, b, h, r) => { const q = close(p, l, r); for (const t of q) t.sw = Math.max(t.sw || 0, f.g.time) + (h ? 5 + b * 2 : 1.6 + b * 0.4); return q; };
const break_ = (p, l, b, h, r, n, w) => { const q = close(p, l, r).slice(0, h ? 9 : 1); for (const t of q) t.hurt(t.maxhp * (h ? w[b] : n + 0.02 * b), { src: p, kind: 'song', dir: v3(0, 1, 0) }); return q; };
export const HEAR = {
  l_cart(f, p, b, h, r) { const c = f.cart; if (!c || at(p, c.pos) > r) return; if (f.down_) f.fix = (f.fix || 0) + (h ? 1 : 0.22 + 0.06 * b); else hurry(f, p, [c], b, h, r); return [c]; },
  l_kite: (f, p, b, h, r) => break_(p, f.kl || [], b, h, r + 8, 0.34, [1, 1, 1, 1]),
  l_beam(f, p, b, h, r) { const l = f.ml || [], n = f.lit_ || 1, m = l[n - 1], q = l[n]; if (!m || !q || at(p, m.pos) > r + 4) return; m.yaw += angDiff(m.yaw, Math.atan2(q.pos.x - m.pos.x, q.pos.z - m.pos.z)) * (h ? 1 : 0.4 + 0.1 * b); return [m]; },
  l_glass(f, p, b, h, r) { const q = close(p, f.sl || [], r + 6); for (const s of q) s.wake += h ? 9 + b * 4 : 2.5 + b; return q; },
  l_vent(f, p, b, h, r) { const q = close(p, f.pl || [], r).slice(0, h ? 9 : 1); for (const t of q) if (h) t.hurt(1, { src: p, kind: 'boom', dir: v3(0, 1, 0) }); else t.hp = Math.max(1, t.hp - t.maxhp * (0.07 + 0.02 * b)); return q; },
  l_ember(f, p, b, h, r) { const e = f.em; if (!e || e.dead || at(p, e.pos) > r) return; e.heat = h ? 100 : Math.min(100, e.heat + 15 + b * 4); f.g.au.play('ignite', e.pos); return [e]; },
  // whoever went this way can hear you too. For a while you know where
  l_track(f, p, b, h) { if (!(f.leg < 3)) return; f.ask = Math.max(f.ask || 0, f.g.time) + (h ? 12 : 3.5 + b); return []; },
  l_tree(f, p, b, h, r) { const q = close(p, f.dl || [], r + 4); for (const t of q) { t.bt = Math.max(t.bt ?? 0, h ? 10 : 6); if (h) { const e = (f.trees || []).filter(e => e.poise === 0 && e.pos.distanceTo(t.pos) < 11)[0]; if (e) { e.cuts = 1; if (b > 0) { e.cuts = 2; e.yaw = Math.atan2(t.pos.x - e.pos.x, t.pos.z - e.pos.z); e.poise = 1; e.fl = 0.05; f.g.au.play('shard', e.pos); } } } } return q; },
  l_shaft(f, p, b, h) { const s = f.sh_; if (!s) return; if (at(p, s.pos) < 7.5) { f.prog = Math.min(100, f.prog + (h ? [6, 10, 15, 24][b] : 1.6 + b * 0.5)); return [s]; } if (h) { f.to = p.pos.clone(); f.rest_ = 0; return [p]; } },
  l_plate(f, p, b, h, r) { const l = f.pl || [], q = h ? close(p, l, r) : l.filter(t => t.on > 0); for (const t of q) t.on = h ? 15 : Math.min(20, t.on + 2 + b * 0.5); return q; },
  l_boat: (f, p, b, h, r) => hurry(f, p, f.bl || [], b, h, r + 6),
  l_lamps(f, p, b, h, r) { const q = close(p, f.lm || [], h ? r + 4 : 13).slice(0, h ? 9 : 1); for (const t of q) t.on = 58; return q; },
  l_feather(f, p, b, h, r) { const q = close(p, f.fl || [], h ? r : 14).slice(0, h ? 1 + b : 1); for (const t of q) if (h) t.pos.set(p.pos.x, p.pos.y + 1.4, p.pos.z); else t.pos.y = Math.max(f.g.w.surf(t.pos.x, t.pos.z) + 1.8, t.pos.y - 1.6 - b * 0.4); return q; },
  // sing, and it comes sooner. Howl, and it takes them where they stand
  l_gale(f, p, b, h, r) { const G = f.gl; if (!G) return; if (!(G.on > 0)) G.w = Math.max(4.05, G.w - (h ? 9 : 0.9 + b * 0.3)); if (h) for (const e of f.g.fighters) if (e.team === 1 && !e.dead && !e.T.boss && !e.T.thing && e.launch && at(p, e.pos) < r) e.launch(v3(Math.sin(G.yaw) * 14, 8, Math.cos(G.yaw) * 14), rnd(-4, 4)); return h ? [p] : []; },
  l_lamp(f, p, b, h, r) { const m = f.moth; if (!m || at(p, m.pos) > r) return; m.hp = Math.min(m.maxhp, m.hp + m.maxhp * (h ? 0.6 : 0.08)); if (f.dim > 0) f.dim -= h ? 9 : 1.2; const s = (f.sr || []).find(s => !(s.k_ >= 1) && Math.hypot(m.pos.x - s.pos.x, m.pos.z - s.pos.z) < 9); if (s) s.k_ = Math.min(0.999, (s.k_ || 0) + (h ? 0.45 + 0.15 * b : 0.09 + 0.02 * b)); return [s || m]; },
  // sung softly, it keeps them asleep
  l_sleep(f, p, b, h, r) { const q = (f.zz || []).filter(e => e.sleep && !e.dead && at(p, e.pos) < r); for (const e of q) e.stir = h ? -1.5 : 0; return h ? [p] : []; },
  l_song(f, p, b, h) { if (!f.sc || Math.hypot(f.sc.x - p.pos.x, f.sc.z - p.pos.z) > 15 || f.st_ !== 'you') return; const n = f.ph; do f.played(f.seq[f.ix]); while (h && f.st_ === 'you' && f.ph === n); return h ? [{ pos: f.sc }] : []; },
  l_worm(f, p, b, h, r) { const m = f.wm; if (!m) return; if (!h) { if (f.wst === 'swim') f.wT = Math.min(f.wT, 0); return [p]; } const t = close(p, f.al || [], r)[0]; if (!t || f.wst !== 'swim') return; m.pos.set(t.pos.x, m.pos.y, t.pos.z); m.last_?.copy(m.pos); f.wst = 'under'; f.wT = 1; f.g.au.play('warn', m.pos); f.g.hazards.push({ p: m.pos.clone(), r: 5.2, t: 1, team: 9 }); return [t]; },
  l_roll(f, p, b, h, r) { const m = f.bell; if (!m || f.in_ || at(p, m.pos) > r + 6) return; const dx = f.hole.pos.x - m.pos.x, dz = f.hole.pos.z - m.pos.z, L = Math.hypot(dx, dz) || 1, k = h ? 9 + 2 * b : 2.6 + 0.5 * b; m.v.x += dx / L * k; m.v.z += dz / L * k; f.g.au.play('toll', m.pos, 0.6); return [m]; },
  l_peal(f, p, b, h, r) { const n = f.pe?.[f.ix]; if (f.ix > 0) f.left = h ? f.T_ : Math.min(f.T_, f.left + 1.4 + 0.4 * b); if (h && n && at(p, n.pos) < r) { n.struck(20, { src: p }); return [n]; } return []; },
  l_stack(f, p, b, h, r) { const q = close(p, f.sk || [], r); for (const s of q) if (s.down) s.up = (s.up || 0) + (h ? 6 : 1); else s.hp = Math.min(s.maxhp, s.hp + s.maxhp * (h ? 0.5 : 0.07)); if (h) for (const e of f.g.fighters) if (e.torch && !e.dead && at(p, e.pos) < r) { e.torch = null; e.mind = null; f.g.fx.puff(e.pos, 6, C.smoke, 0.5, 2); } return q; },
  l_blaze(f, p, b, h, r) { const q = close(p, f.g.fighters.filter(e => e.team === 1 && !e.T.thing && !e.T.fly), h ? r : 9).slice(0, h ? 40 : 1); for (const e of q) { e.hotT = f.g.time + 5; if (e.status) e.status.burn = Math.max(e.status.burn, 3); f.g.fx.sparks(e.center(v3()), v3(0, 1, 0), 8, FIRE, 6); } return h ? [p] : q; },
  l_oil(f, p, b, h) { const c = (f.cl || []).find(c => !c.dead && c.by_ === p); if (!c) return; c.calm = Math.max(c.calm || 0, f.g.time) + (h ? 9 : 2.5 + b * 0.5); return [p]; },
  l_land: (f, p, b, h, r) => break_(p, (f.th || []).filter(t => t.kind === 'lander'), b, h, r + 22, 0.1, [0.3, 0.5, 0.75, 1]),
};
