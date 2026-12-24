// Two armies. Each side has a commander, a strength that runs out, and three standards to stand under.
// Everyone sees themselves as side 0 and the others as side 1. The host keeps the true count; its own view is the shared one.
import { v3, clamp, rnd, Rng, UP, TAU } from './util.js';
import { C } from './battle.js';
import { Band, newMan, stranger } from './pack.js';
import { Rival, newRival } from './rivals.js';
import { CALL, EXTRA, Pod, call } from './calls.js';
import { GLYPH } from './glyphs.js';
import { TYPES } from './fighters.js';
const _a = v3(), _b = v3();
const D = "'Reem Kufi',sans-serif";
const HOME = 74, STEP = 37, R = 11, MAXM = 28;

// ---------------------------------------------------------------- what a commander can send for
export const LEVY = [
  { id: 'w_wall', n: 'Shields', s: 'Four who do not move', c: 20, a: ['spot', 3], men: ['wall', 'wall', 'wall', 'wall'] },
  { id: 'w_fang', n: 'Spears', s: 'Four who run at them', c: 16, a: ['spot', 3], men: ['fang', 'fang', 'fang', 'fang'] },
  { id: 'w_thorn', n: 'Needles', s: 'Four who shoot', c: 22, a: ['spot', 3], men: ['thorn', 'thorn', 'thorn', 'thorn'] },
  { id: 'w_mend', n: 'Menders', s: 'Two to mend, one to blow the horn', c: 16, a: ['spot', 3], men: ['mender', 'mender', 'horn'] },
  { id: 'w_great', n: 'The Carillon', s: 'It walks for you now', c: 100, a: ['spot', 12] },
];
for (const l of LEVY) CALL[l.id] = l;
Object.assign(GLYPH, {
  w_wall: (c, r) => { c.moveTo(-0.7 * r, -0.8 * r); c.lineTo(0.7 * r, -0.8 * r); c.lineTo(0.7 * r, 0.1 * r); c.quadraticCurveTo(0.6 * r, 0.7 * r, 0, r); c.quadraticCurveTo(-0.6 * r, 0.7 * r, -0.7 * r, 0.1 * r); c.closePath(); c.moveTo(0, -0.8 * r); c.lineTo(0, r); },
  w_fang: (c, r) => { for (const x of [-0.55, 0, 0.55]) { c.moveTo(x * r, r); c.lineTo(x * r, -0.5 * r); c.moveTo((x - 0.18) * r, -0.45 * r); c.lineTo(x * r, -r); c.lineTo((x + 0.18) * r, -0.45 * r); } },
  w_thorn: (c, r) => { for (const y of [-0.55, 0, 0.55]) { c.moveTo(-r, y * r); c.lineTo(0.5 * r, y * r); c.moveTo(0.4 * r, (y - 0.2) * r); c.lineTo(r, y * r); c.lineTo(0.4 * r, (y + 0.2) * r); } },
  w_mend: (c, r) => { c.moveTo(0, -r); c.lineTo(0, 0.5 * r); c.moveTo(-0.7 * r, -0.25 * r); c.lineTo(0.7 * r, -0.25 * r); c.moveTo(-0.8 * r, 0.6 * r); c.quadraticCurveTo(0, 1.2 * r, 0.8 * r, 0.6 * r); },
  w_great: (c, r) => { c.moveTo(-0.45 * r, 0); c.quadraticCurveTo(-0.4 * r, -r, 0, -r); c.quadraticCurveTo(0.4 * r, -r, 0.45 * r, 0); c.closePath(); c.moveTo(-0.35 * r, 0); c.lineTo(-r, 0.2 * r); c.lineTo(-0.8 * r, r); c.moveTo(0.35 * r, 0); c.lineTo(r, 0.2 * r); c.lineTo(0.8 * r, r); c.moveTo(-0.1 * r, 0); c.lineTo(-0.3 * r, r); c.moveTo(0.1 * r, 0); c.lineTo(0.3 * r, r); },
});
// nobody can lead more than this many
const full = (g, s) => g.fighters.filter(f => f.team === s && f.isMate && !f.dead).length + 3 > MAXM;
const levy = (men) => (g, p, at, F, mark) => { const side = 1 - g.hs; mark(3, 1.5); g.actors.push(new Pod(g, at, { silent: true, enemy: !!side, onLand: () => { g.au.voice('pack', at); if (g.net?.client) return; const b = g.bandOf(side); men.forEach((r, i) => { const a = i / men.length * TAU; g.after(0.25 + i * 0.12, () => { const f = b.add(recruit(r, side), at.x + Math.cos(a) * 2.6, at.z + Math.sin(a) * 2.6); f.launch(v3(Math.cos(a) * 5, 5, Math.sin(a) * 5)); }); }); } })); };
for (const l of LEVY) if (l.men) EXTRA[l.id] = levy(l.men);
EXTRA.w_great = (g, p, at, F, mark) => { const side = 1 - g.hs; mark(12, 2.6); g.au.play('knell', at, 2); act2(g, { t: 0, update(dt) { this.t += dt; if (Math.random() < 0.7) { const a = rnd(TAU), r = rnd(3, 11); g.fx.puff(_a.set(at.x + Math.cos(a) * r, g.w.surf(at.x, at.z), at.z + Math.sin(a) * r), 4, g.dust, 1.5, 7); } g.shake(0.12, at); if (this.t > 2.4) { if (!g.net?.client) { const f = g.spawn('giant', at.x, at.z, { team: side, quiet: true }); f.maxhp = f.hp = 900; g.mode.great = g.mode.great || [null, null]; g.mode.great[side] = f; } g.explode(at.clone(), 9, 40, 0, { src: p }); return false; } return true; } }); };
const act2 = (g, o) => { g.actors.push(o); return o; };

// a soldier nobody has to bury twice
let N = 0;
function recruit(role, side) { if (!side) { const m = { ...stranger(role) }; m.id += 'w' + N++; m.sq = N % 3; return m; } const m = newMan(new Rng(Math.random() * 1e9 | 0), role); m.str = 1; m.sq = N++ % 3; m.xp = Math.random() * 30 | 0; m.st.nerve = Math.max(m.st.nerve, 0.4); return m; }
const START = ['wall', 'wall', 'thorn', 'fang', 'fang', 'thorn', 'wall', 'fang', 'thorn', 'mender', 'fang', 'thorn', 'horn', 'fang', 'wall', 'thorn'];

// ---------------------------------------------------------------- the one who leads them, when no one else will
export class General extends Rival {
  constructor(...a) { super(...a); this.T = { ...this.T, boss: 0 }; this.noFlee = 1; this.isGeneral = 1; this.post = v3(); this.aimP = v3(); this.Rt = v3(); this.m = { slam: 1, dmg: 1, shout: 1, men: 1, menA: 1, beast: 1, beastA: 1, break: 1 }; this.bcHot = this.hot; this.F = this.dir; }
  get ay() { return this.yaw; } get FF() { return this.dir; }
  // stays with the army. Comes for you when you come close
  findTarget() { super.findTarget(); if (this.tgt && this.tgt.pos.distanceTo(this.pos) > (this.tgt.isPlayer ? 13 : 7)) this.tgt = null; }
  march(wish) { const dx = this.post.x - this.pos.x, dz = this.post.z - this.pos.z, d = Math.hypot(dx, dz); if (d < 2) return this.faceA ?? this.yaw; wish.set(dx / d, 0, dz / d).multiplyScalar(this.S.spd * clamp(d / 4, 0.4, 1.15)); return Math.atan2(dx, dz); }
  update(dt) { this.Rt.set(-this.dir.z, 0, this.dir.x); super.update(dt); }
}
TYPES.general = { ...TYPES.rival, cls: General, name: 'The General' };

// ---------------------------------------------------------------- the field
export const WAR = {
  i_war() {
    const g = this.g, node = this.node, net = g.net; g.war = true; g.big = true; this.need = 1; this.line = ''; const sd = (id) => node.sides?.[id] || 0; const me = sd(net?.me ?? 0); this.flip = me === 1; if (net) net.side = me;
    const yaw = new Rng(node.seed + 5).r(0, TAU), A = v3(Math.sin(yaw), 0, Math.cos(yaw)), Q = v3(A.z, 0, -A.x); const at = (d, q) => { const p = v3(A.x * d + Q.x * q, 0, A.z * d + Q.z * q); g.w.push(p.x, p.z, 3); p.x = g.w._px; p.z = g.w._pz; p.y = g.w.surf(p.x, p.z); return p; };
    const homes = [at(-HOME, 0), at(HOME, 0)]; this.homes = this.flip ? [homes[1], homes[0]] : homes; const dirs = [yaw, yaw + Math.PI];
    for (const p of g.players) { const s = sd(p.id); p.team = s === me ? 0 : 1; const same = g.players.filter(q => sd(q.id) === s).sort((a, b) => a.id - b.id); const o = (same.indexOf(p) - (same.length - 1) / 2) * 6; p.pos.copy(homes[s]).addScaledVector(Q, o); p.pos.y = g.w.H(p.pos.x, p.pos.z); p.ay = dirs[s]; p.home = p.pos.clone(); for (const w of g.wolves) if (w.owner === p) w.pos.copy(p.pos).addScaledVector(Q, 3); g.kin.filter(b => b.owner === p).forEach((b, i) => b.pos.copy(p.pos).addScaledVector(Q, -5 - i * 4).addScaledVector(A, s ? 8 : -8)); }
    this.flags = [-STEP, 0, STEP].map((d, i) => { const q = at(d, (i % 2 ? 1 : -1) * 12); const st = g.w.addStatic('banner', q.x, q.y - 0.2, q.z, yaw + Math.PI / 2, 1.8); st.noCut = true; return { p: q, own: -1, c: 0, n: 'ABC'[i], k: 'zone', st }; }); if (this.flip) this.flags.reverse(); this.flags.forEach((f, i) => { f.n = 'ABC'[i]; });
    this.str = [100, 100]; this.ot = [35, 35]; Object.defineProperty(this, 'oath', { configurable: true, get: () => this.ot[0], set: (v) => { this.ot[0] = v; } }); this.lv = [18, 18]; this.win = -1; this.marks = [];
    if (net?.client) return;
    const vs = g.players.some(p => p.team), sides = [g.players.filter(p => !p.team), g.players.filter(p => p.team)];
    for (const s of [0, 1]) { const l = []; for (const p of sides[s]) { const k = Math.floor(16 / sides[s].length); const own = p === g.P ? g.app.goers(k) : (net?.mates.get(p.id)?.men || []).slice(0, k); for (const m of own) l.push(vs || p !== g.P ? { ...m, id: m.id + '-' + p.id, str: 1 } : m); } for (let i = 0; l.length < 16; i++) l.push(recruit(START[l.length], s)); if (s && !vs) continue; const b = new Band(g, l, g.app, { team: s, lead: sides[s][0] }); if (s) b.waits = homes[1]; }
    if (!vs) { this.foe = new Band(g, Array.from({ length: 16 }, (_, i) => recruit(START[i], 1)), g.app, { team: 1, lead: null }); this.brain = { t: 0, n: 0 }; this.hire(this.homes[1], true); }
  },
  // a new general takes the empty place
  hire(at, first) { const g = this.g, save = g.app.save; const lv = clamp(1 + (save.best.war || 0), 1, 4); const rv = first || !this.gen ? newRival(this.rng, Math.min(3, lv - 1 + (first ? 0 : 1))) : { ...this.gen.rv }; const f = new General(g, 'general', at.x, at.z, 1, { rv, quiet: true }); f.maxhp = f.hp = f.maxhp * (2.2 + 0.4 * g.players.length); f.yaw = Math.atan2(-at.x, -at.z); f.post.copy(at); g.fighters.push(f); this.gen = f; this.foe.lead = f; return f; },
  // once the first bell is down
  open() { const g = this.g; this.opened = 1; g.hud?.banner('TWO ARMIES', 'Hold their ground longer than they hold yours'); if (g.net?.client) return; const b = g.band2; if (b) { const h = this.homes[1], y = Math.atan2(this.homes[0].x - h.x, this.homes[0].z - h.z); b.bring(h, y, this.brain ? 0 : 1.4); } },

  war(dt) {
    const g = this.g; if (!this.opened) this.open(); if (this.win >= 0) return; const cnt = [0, 0]; for (const f of g.fighters) if (!f.dead && f.isMate && !f.down) cnt[f.team]++; this.cnt = cnt;
    // standards
    for (const f of this.flags) { const n = [0, 0]; for (const s of [0, 1]) for (const q of g.foesOf(1 - s)) { if (q.down || q.T?.fly) continue; const d = Math.hypot(q.pos.x - f.p.x, q.pos.z - f.p.z); if (d < R) n[s] += q.isPlayer || q.isGeneral ? 3 : q.type === 'giant' ? 4 : 1; } f.n0 = n[0]; f.n1 = n[1]; const v = clamp(n[0] - n[1], -5, 5); const was = f.c; f.c = clamp(f.c + v * dt * 0.05, -1, 1); if (!v) f.c = f.own === 0 ? Math.min(1, f.c + dt * 0.03) : f.own === 1 ? Math.max(-1, f.c - dt * 0.03) : f.c; if (f.own === 0 && f.c <= 0 || f.own === 1 && f.c >= 0) { f.own = -1; void was; } if (f.c >= 1 && f.own !== 0) this.take(f, 0); if (f.c <= -1 && f.own !== 1) this.take(f, 1); }
    const h = [0, 1].map(s => this.flags.filter(f => f.own === s).length); const lead = h[0] - h[1]; if (lead > 0) this.str[1] -= lead * 0.26 * dt; if (lead < 0) this.str[0] += lead * 0.26 * dt; this.turn();
    for (const s of [0, 1]) { this.ot[s] = Math.min(100, this.ot[s] + dt * (0.8 + 0.45 * h[s])); this.lv[s] -= dt; if (this.lv[s] <= 0) { const ai = s && this.brain; this.lv[s] = ai ? 16 : 17; const n = cnt[s] < 8 ? (ai ? 9 : 5) : cnt[s] < 14 ? (ai ? 6 : 3) : cnt[s] < 20 ? 2 : 0; for (let i = 0; i < n; i++) { const a = rnd(TAU), at = this.homes[s]; const back = v3(at.x * 1.16, 0, at.z * 1.16); g.bandOf(s).add(recruit(START[Math.random() * 16 | 0], s), back.x + Math.cos(a) * 4, back.z + Math.sin(a) * 4); } } }
    // commanders who fall cost the most
    for (const p of g.players) { if (p.dead && !p._cost) { p._cost = 1; this.str[p.team] -= 5; if (p.team) this.tell(0, 'THEIR COMMANDER IS DOWN'); } if (!p.dead) p._cost = 0; }
    if (this.gen?.dead && !this.gen._cost) { this.gen._cost = 1; this.str[1] -= 7; this.gT = 22; this.tell(0, 'THEIR GENERAL IS DOWN'); this.foe.lead = this.foe.up[0] || null; for (const m of this.foe.men) m.steady?.(-0.35); } if (this.gT > 0 && (this.gT -= dt) <= 0 && this.win < 0) { const h1 = this.homes[1]; this.hire(v3(h1.x * 1.14, 0, h1.z * 1.14)); }
    if (this.brain) this.plot(dt);
    if (this.win < 0 && (this.str[0] <= 0 || this.str[1] <= 0)) this.settle(this.str[0] > 0 ? 0 : 1);
    this.prog = 0;
  },
  // a side that is losing gets one answer at half strength and one near the end
  turn() { const g = this.g; if (this.win >= 0) return; this.up_ = this.up_ || [0, 0]; for (const s of [0, 1]) { const k = this.up_[s], v = this.str[s]; if (k === 0 && v < 55 || k === 1 && v < 24) { this.up_[s]++; const h = this.homes[s], n = k ? 9 : 6; if (s && this.brain && !g.fighters.some(f => f.type === 'giant' && !f.dead) && k === 0) { const G = this.gen && !this.gen.dead ? this.gen : null; if (G) { G.aimP.copy(this.flags[1].p); call(G, 'w_great', G.pos.clone().addScaledVector(G.dir, 14)); } else { const f = g.spawn('giant', h.x * 0.8, h.z * 0.8, { team: 1, quiet: true }); f.maxhp = f.hp = 900; } this.shout_(s ? 'THEIR CARILLON WALKS' : 'IT WALKS', s); } else { this.shout_(s ? 'THE LAST OF THEM' : 'THE HILLS ANSWER', s); } for (let i = 0; i < n; i++) { const a = rnd(TAU); g.bandOf(s).add(recruit(START[(i * 3) % 16], s), h.x * 1.1 + Math.cos(a) * 5, h.z * 1.1 + Math.sin(a) * 5); } if (!s) this.ot[0] = 100; } } },
  shout_(t, s) { const g = this.g; g.au.voice('howl', this.homes[s], s ? 0.7 : 1); g.hud?.banner(t); },
  take(f, s) { const g = this.g; f.own = s; f.c = s ? -1 : 1; this.ot[s] = Math.min(100, this.ot[s] + 12); for (const m of g.fighters) if (m.isMate && m.pos.distanceTo(f.p) < 40) m.steady(m.team === s ? 0.25 : -0.12); this.cheer(f, s); g.net?.event('wflag', this.flags.indexOf(f), s); },
  cheer(f, s) { const g = this.g; g.au.play('peal', f.p, 2); g.fx.ring(f.p, UP, 1, 24, 6, 1.2, s ? C.red : C.gold, 1.2); g.hud?.note((s ? 'THEY HOLD ' : 'YOU HOLD ') + f.n); },
  tell(s, t) { const g = this.g; if (s === 0) g.hud?.note(t); },
  settle(s) { if (this.win >= 0) return; this.win = s; this.endT = 0; const g = this.g; g.hud?.banner(s ? 'THE LINE BREAKS' : 'THEY RUN', s ? 'They have the field' : 'The field is yours'); g.au.play('toll', g.P.pos, 2); g.slowT = 1.6; for (const m of g.fighters) if (m.isMate) { if (m.team === s) { m.nerve = 1; g.after(rnd(0.1, 2.5), () => { m.ack = 0.9; g.au.voice('pack', m.pos, m.man.pitch); }); } else { m.shaken = true; m.nerve = 0; m.atk = null; } } if (!s) { g.wolves.forEach(w => w.owner === g.P && w.howl?.()); } if (g.net?.client) return; if (!s && this.brain) g.app.save.best.war = (g.app.save.best.war || 0) + 1; g.after(6, () => { this.over = true; this.run.fieldDone(this); }); },

  // no more than the ground can hold
  mayCall(id, s = 0) { const g = this.g; if (id.startsWith('w_') && id !== 'w_great' && full(g, s)) { if (!s) g.hud?.note('NO MORE CAN COME'); return false; } if (id === 'w_great' && g.fighters.some(f => f.type === 'giant' && f.team === s && !f.dead)) { if (!s) g.hud?.note('IT ALREADY WALKS'); return false; } return true; },
  // ------------------------------------------------ how the general thinks
  plot(dt) {
    const g = this.g, B = this.brain, b = this.foe, G = this.gen; B.t -= dt; if (B.t > 0 || !b || this.win >= 0) return; B.t = 1.4; const fl = this.flags; const mid = v3(); const sq = [0, 1, 2].map(i => b.men.filter(m => m.sq === i && !m.down && !m.dead && !m.shaken));
    // which standard is worth the walk: theirs if close and thin, ours if threatened
    const gather = this.cnt[1] < 9 && fl.some(f => f.own !== 1); const worth = (f) => { let w = f.own === 1 ? (f.n0 > 0 ? 30 + 6 * f.n0 : 0) : f.own === 0 ? 34 : 40; w -= Math.max(0, f.n0 - f.n1) * 2.2; w -= f.p.distanceTo(this.homes[1]) * 0.16; if (f === B.last) w += 9; return w; }; const l = [...fl].sort((a, c) => worth(c) - worth(a)); const main = l[0], alt = worth(l[1]) > 12 && this.cnt[1] > 11 ? l[1] : main; B.last = main;
    sq.forEach((men, i) => { if (!men.length) return; const f = i === 1 ? alt : main; mid.set(0, 0, 0); for (const m of men) mid.addScaledVector(m.pos, 1 / men.length); let foe = null, near = 0, bd = 26; for (const e of g.foesOf(1)) { const d = e.pos.distanceTo(mid); if (d < 20) near += e.isPlayer ? 3 : 1; if (d < bd) { bd = d; foe = e; } } const D = Math.hypot(mid.x - f.p.x, mid.z - f.p.z); const yaw = foe ? Math.atan2(foe.pos.x - mid.x, foe.pos.z - mid.z) : Math.atan2(this.homes[0].x - f.p.x, this.homes[0].z - f.p.z); const guns = men.filter(m => m.T.gun).length > men.length * 0.5;
      let k = 'push', p = gather ? _b.copy(this.homes[1]).multiplyScalar(0.9).clone() : f.p; if (foe && guns && bd < 24) { k = 'volley'; p = mid.clone(); } else if (foe && near > men.length * 3.2 && men.length > 2 && men.length < 6) { k = 'ring'; p = D < 14 ? f.p : mid.clone(); } else if (foe && bd < 19 && D < 34) k = 'charge'; else if (D < 9) k = f.own === 1 && !foe ? 'hold' : 'line'; const o = men[0].o; if (o && o.k === k && o.tp === f && o.t < 9 && men.every(m => m.o === o)) return; const O = { k, p: k === 'charge' ? null : p.clone().setY(g.w.surf(p.x, p.z)), yaw, t: 0, tgt: k === 'charge' ? foe : null, tp: f }; b.sqO = b.sqO || {}; b.sqO[i] = O; for (const m of men) { m.endJob(); m.dug = null; m.kn = false; m.o = O; m.think = rnd(0.3); } if (k === 'charge' && Math.random() < 0.5) g.au.voice('pack', mid, 0.7); });
    // where the general stands: behind the heaviest squad, or at the player's throat
    if (G && !G.dead) { mid.set(0, 0, 0); const men = b.up; for (const m of men) mid.addScaledVector(m.pos, 1 / (men.length || 1)); if (!men.length) mid.copy(this.homes[1]); const u = _a.subVectors(this.homes[1], main.p).setY(0).normalize(); G.post.copy(mid).addScaledVector(u, 10); const P = this.near(G.pos); if (P && P.hp < P.maxhp * 0.45 && P.pos.distanceTo(G.pos) < 40) G.post.copy(P.pos); G.aimP.copy(main.p); G.faceA = Math.atan2(main.p.x - G.pos.x, main.p.z - G.pos.z); b.fy = G.faceA;
      // spending
      const n = this.cnt[1]; const T = b.men.filter(m => m.T.role === 'mender').length; let buy = null; if (this.ot[1] >= 100 && !(this.great?.[1] && !this.great[1].dead)) buy = 'w_great'; else if (this.str[1] < 45 && !(this.great?.[1] && !this.great[1].dead) && this.ot[1] > 45) buy = null; else if (n < MAXM && this.ot[1] > 26) buy = !T ? 'w_mend' : ['w_wall', 'w_fang', 'w_thorn', 'w_fang'][B.n++ % 4]; else if (n >= MAXM && this.ot[1] > 62) buy = 'bell';
      if (this.ot[1] > 58 && Math.random() < 0.12) { let best = null, bn = 5; for (const e of g.foesOf(1)) { const k = g.near(e.pos.x, e.pos.z, 7).filter(q => q.team === 0 && !q.dead).length; if (k > bn && e.pos.distanceTo(G.pos) < 58) { bn = k; best = e; } } if (best) { this.sendFor(G, ['bell', 'drums', 'hail'][Math.random() * 3 | 0], best.pos); buy = null; } }
      if (buy) this.sendFor(G, buy, buy.startsWith('w_') ? _b.copy(G.pos).addScaledVector(G.dir, 5).clone() : main.p); }
  },
  near(p) { let b = null, bd = 1e9; for (const q of this.g.players) if (!q.dead && !q.team) { const d = q.pos.distanceTo(p); if (d < bd) { bd = d; b = q; } } return b; },
  sendFor(G, id, at) { const c = CALL[id]; if (!c || this.ot[1] < c.c) return; this.ot[1] -= c.c; call(G, id, at.clone()); if (!id.startsWith('w_')) this.g.hud?.note('LOOK UP'); },

  // ------------------------------------------------ dying and coming back
  warDeath(f, o) { const s = f.team; if (f.isMate) { this.str[s] -= 0.6; this.ot[1 - s] = Math.min(100, this.ot[1 - s] + 1.6); } else if (f.type === 'giant') { this.str[s] -= 7; this.ot[1 - s] = Math.min(100, this.ot[1 - s] + 20); } if (s === 1 && !o.kind?.startsWith('end')) { this.kills++; this.run.killed?.(f, o); } },
  back(p) { const g = this.g, at = p.home.clone(); at.y = g.w.surf(at.x, at.z); p.revive(1); p.dead = false; p.away = true; p.hidden = true; p.pos.copy(at); p.vel.set(0, 0, 0); p.ay = Math.atan2(this.flags[1].p.x - at.x, this.flags[1].p.z - at.z); const c0 = v3(at.x + Math.sin(p.ay + 0.7) * 12, 0, at.z + Math.cos(p.ay + 0.7) * 12); c0.y = g.w.surf(c0.x, c0.z) + 1.7; const pod = new Pod(g, at, { time: 1.5, h: 260, dmg: 30, r: 6, silent: true, yaw: p.ay, onLand: () => g.after(0.4, () => { p.camOverride = null; p.away = false; p.hidden = false; p.mantle.reset(); p.rig.first = true; p.pos.addScaledVector(p.FF, 1.7); p.pos.y += 0.7; p.vel.set(p.FF.x * 13, 7.5, p.FF.z * 13); p.grounded = false; pod.life = 0.3; g.fx.puff(p.pos, 16, g.dust, 1, 6); }) }); g.actors.push(pod); p.camOverride = (cam) => { cam.position.copy(c0); cam.up.set(0, 1, 0); cam.lookAt(_a.set(at.x, Math.min(pod.y + 1, at.y + 60), at.z)); cam.updateMatrixWorld(); }; },

  // ------------------------------------------------ on the wire
  wire() { return { s: this.str.map(v => Math.round(v * 10) / 10), o: this.ot.map(v => Math.round(v)), f: this.flags.map(f => [f.own, Math.round(f.c * 100) / 100]), w: this.win }; },
  unwire(d) { const F = this.flip, r = (a) => F ? [a[1], a[0]] : a; this.str = r(d.s); this.ot = r(d.o).slice(); const l = F ? [...d.f].reverse() : d.f; l.forEach(([o, c], i) => { this.flags[i].own = F && o >= 0 ? 1 - o : o; this.flags[i].c = F ? -c : c; }); if (d.w >= 0 && this.win < 0) this.settle(F ? 1 - d.w : d.w); },
  flagTaken(i, s) { const F = this.flip; this.cheer(this.flags[F ? 2 - i : i], F ? 1 - s : s); },

  // ------------------------------------------------ what it looks like
  d_war() { const g = this.g; for (const f of this.flags) { const col = f.own === 0 ? C.gold : f.own === 1 ? C.red : C.white; g.fx.line([f.p, _a.copy(f.p).setY(f.p.y + 60).clone()], 0.4, col, f.own < 0 ? 0.1 : 0.25); const k = Math.abs(f.c), cc = f.c >= 0 ? C.gold : C.red; for (let i = 0; i < 40; i++) { const u = i / 40; if (u > k && i % 2) continue; const a = u * TAU, b = (i + 1) / 40 * TAU, x = f.p.x + Math.cos(a) * R, z = f.p.z + Math.sin(a) * R, x2 = f.p.x + Math.cos(b) * R, z2 = f.p.z + Math.sin(b) * R; g.fx.line([v3(x, g.w.surf(x, z) + 0.12, z), v3(x2, g.w.surf(x2, z2) + 0.12, z2)], u <= k ? 0.08 : 0.04, u <= k ? cc : col, u <= k ? 0.9 : 0.45); } if (f.own >= 0) g.gfx.light(_a.set(f.p.x, f.p.y + 5, f.p.z), col, 14, 0.7); } if (this.win < 0 && this.opened) this.marks = this.flags.map(f => ({ p: f.p, n: f.n, k: f.own === 1 ? 'foe' : 'zone' })); else this.marks = []; },
  hudWar(H, k, dt) { const cx = H.w / 2, c = H.x, y = 34 * k, W = 230 * k, g = this.g; this.show = this.show || [100, 100]; const col = ['#e0a83c', '#d8452e']; for (const s of [0, 1]) { const v = clamp(this.str[s] / 100); this.show[s] += (this.str[s] - this.show[s]) * Math.min(1, dt * 2.5); const x = s ? cx + 74 * k : cx - 74 * k - W; if (s) H.bar(x, y, W, 11 * k, v, col[1], '#f3d9a0', clamp(this.show[1] / 100)); else { c.save(); c.translate(2 * x + W, 0); c.scale(-1, 1); H.bar(x, y, W, 11 * k, v, col[0], '#f3d9a0', clamp(this.show[0] / 100)); c.restore(); } H.txt(Math.max(0, Math.ceil(this.str[s])) + '', s ? x + W + 32 * k : x - 30 * k, y + 6 * k, 24 * k, D, col[s]); }
    this.flags.forEach((f, i) => { const x = cx + (i - 1) * 42 * k, yy = y + 5 * k, r = 15 * k; c.save(); c.translate(x, yy); c.rotate(Math.PI / 4); c.fillStyle = 'rgba(27,17,20,.72)'; c.strokeStyle = '#1b1114'; c.lineWidth = 5 * k; c.strokeRect(-r / 2 - 2, -r / 2 - 2, r + 4, r + 4); c.fillRect(-r / 2 - 2, -r / 2 - 2, r + 4, r + 4); const q = Math.abs(f.c); c.fillStyle = f.c >= 0 ? col[0] : col[1]; if (q > 0.02) c.fillRect(-r / 2 * q, -r / 2 * q, r * q, r * q); if (f.own >= 0 && f.c && Math.abs(f.c) < 0.98 && (g.app.now * 4 | 0) % 2) { c.strokeStyle = '#efe4cf'; c.lineWidth = 2 * k; c.strokeRect(-r / 2 - 3, -r / 2 - 3, r + 6, r + 6); } c.restore(); });
    const p = g.P; if (p.dead) H.txt('BACK IN ' + Math.max(1, Math.ceil(6 - p.downT)), cx, H.h * 0.62, 30 * k, D, '#efe4cf'); },
};
