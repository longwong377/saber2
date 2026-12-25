// The voice. Every power is a sound made on purpose. Six live under your keys, one more under the quick key,
// and any of them can sit in any place. Each grows with one school of verse: write storm, and Thunder is a better Thunder.
import { v3, M4, clamp, lerp, smooth, rnd, UP, TAU } from './util.js';
import { palette, pal } from './gfx.js';
import { C } from './battle.js';
import { shatter } from './fighters.js';
const _a = v3(), _b = v3(), _c = v3(), _m = new M4(), _m2 = new M4();

// id, name, what it does, breath, wait. `old` ones live in player.js
export const VOICES = {
  shout: { n: 'Shout', s: 'Throws back everything in front of you.', c: 16, cd: 0.7, old: 1, up: 'It rolls on, twice as far.' },
  draw: { n: 'Draw', s: 'Tap to pull. Hold to lift a thing, then strike to throw it.', c: 12, cd: 1.1, old: 1, up: 'What you throw bursts where it lands.' },
  thunder: { n: 'Thunder', s: 'Hold it. It jumps between them.', c: 6, cd: 0, old: 1, hold: 1, up: 'It jumps to two more.' },
  still: { n: 'Stillness', s: 'The world slows. You do not.', c: 38, cd: 9, old: 1, up: 'It lasts half as long again.' },
  shell: { n: 'Shell', s: 'Nothing gets in. Shots turn round.', c: 32, cd: 11, old: 1, up: 'It bursts outward when it ends.' },
  drill: { n: 'Corkscrew', s: 'You become the point.', c: 26, cd: 3.4, old: 1, up: 'A wave breaks where it ends.' },
  mend: { n: 'Mend', s: 'Hold it to close wounds. Look at a friend to close theirs.', c: 10, cd: 0, hold: 1, up: 'You can walk at full speed while you do it.' },
  listen: { n: 'Listen', s: 'Hear their bones through stone. What you hear is easier to break.', c: 10, cd: 10, up: 'You hear for twice as long.' },
  bind: { n: 'Held Breath', s: 'Everything in it stops, shots too. Say it again and the shots go home.', c: 34, cd: 12, up: 'It is half as wide again.' },
  compel: { n: 'Old Word', s: 'One of theirs is one of yours, for a while.', c: 42, cd: 13, up: 'You can keep three.' },
  rend: { n: 'Unmake', s: 'Takes a shaken one apart in the air.', c: 38, cd: 8, up: 'The pieces fly at whoever is near.' },
  outcry: { n: 'Outcry', s: 'Hold it in. Let it out in every direction.', c: 30, cd: 7, hold: 1, up: 'It ignites the ground.' },
  lend: { n: 'Lent Shell', s: 'Everyone beside you gets a shell of their own.', c: 26, cd: 12, up: 'It mends them as it holds.' },
  choir: { n: 'Choir', s: 'All of yours heal and stand up. The fallen too.', c: 48, cd: 24, up: 'They fight harder afterwards.' },
  echo: { n: 'Echo', s: 'Leaves your shape behind. It makes every stroke you make.', c: 34, cd: 14, up: 'It walks after them.' },
  raise: { n: 'Raise', s: 'Stone comes up. It throws them, and then it is cover.', c: 22, cd: 4, up: 'Three stones, in a row.' },
  spark: { n: 'Live Wire', s: 'Thunder runs down the blade and into whatever it touches.', c: 30, cd: 15, up: 'It lasts twice as long.' },
};
// Three keys. Your shout, your mending, and one other that you choose; there are two more to choose from after every hunt
export const SLOTS = ['shout', 'draw', 'voice'];
export const DEF_SLOTS = { shout: 'shout', draw: 'draw', voice: 'mend' };
const CHOICE = ['draw', 'bind', 'echo', 'drill', 'still', 'thunder', 'raise', 'shell', 'listen', 'spark', 'lend', 'outcry', 'choir', 'compel', 'rend'];
export const opened = (s) => CHOICE.slice(0, 5 + 2 * (s?.best?.hunts || 0));
export const okSlots = (s) => ({ ...DEF_SLOTS, draw: CHOICE.includes(s?.draw) ? s.draw : 'draw' });
// which verses feed which voice, and how well they feed it: 0 to 3
export const FED = { shout: 'voice', draw: 'wind', thunder: 'storm', still: 'sign', shell: 'stone', drill: 'edge', mend: 'voice', listen: 'voice', bind: 'sign', compel: 'dark', rend: 'edge', outcry: 'wolf', lend: 'stone', choir: 'wolf', echo: 'sign', raise: 'stone', spark: 'storm' };
export const STEP = [0, 1, 2, 4];
export const fed = (n) => (n >= STEP[3] ? 3 : n >= STEP[2] ? 2 : n >= STEP[1] ? 1 : 0);
export const GROWN = ['', 'It costs less.', 'It comes back sooner.'];
// what one more verse of a school does for the voices you carry
export const grows = (slots, k, a, b) => { const x = fed(a), y = fed(b); if (y <= x) return ''; const id = SLOTS.map(s => slots[s] || DEF_SLOTS[s]).find(v => FED[v] === k); return id ? `${VOICES[id].n} grows. ${y === 3 ? VOICES[id].up : GROWN[y]}` : ''; };

const mine = (p) => !p.remote, host = (g) => !g.net?.client;
const row = () => { palette('ghost', [[0xffc070, 0.55], [0xffe0a0, 0.95], [0xff9a50, 0.4], [0xffd890, 0.6]]); return pal('ghost'); };

export class Voice {
  constructor(p, slots) { this.p = p; this.g = p.g; this.slots = okSlots(slots); this.map(); this.ec = null; this.k = {}; }
  map() { this.at = {}; for (const s of SLOTS) this.at[this.slots[s]] = s; }
  has(id) { return this.at[id]; }
  // has the key under this voice been pressed, or is it held?
  tap(id, I) { const s = this.at[id]; return s && s !== 'voice' ? I.pressed(s) : s ? this.quick : false; }
  held(id, I) { const s = this.at[id]; return s ? s === 'voice' ? this.quickH : I.held(s) : false; }
  rk(id) { const S = this.p.wsong; return S ? fed(S.of(FED[id])) : 0; }
  cost(id) { return VOICES[id].c * (this.rk(id) >= 1 ? 0.85 : 1); }
  cd(id) { return VOICES[id].cd * (this.rk(id) >= 2 ? 0.8 : 1) * this.p.m.cd; }
  top(id) { return this.rk(id) >= 3; }
  used(id) { this.last = id; }

  update(dt, I, ok) {
    const p = this.p, g = this.g;
    if (!ok) { this.end(); }
    for (let A_ = SLOTS.map(s => this.slots[s]), I_ = 0; I_ < A_.length; I_++) { const id = A_[I_]; const V = VOICES[id]; if (V.old) continue;
      if (V.hold) continue;
      if (ok && this.tap(id, I)) { if (id === 'bind' && this.field && !this.field.dead) { this.field.t = this.field.T; this.say('bind2', this.field.p); continue; } if ((p.cd[id] || 0) > 0) { g.hud?.low(); continue; } const t = this.aim(id); if (t === null) { g.hud?.note('NO ONE THERE'); g.hud?.low(); continue; } if (!p.spend(this.cost(id))) continue; p.cd[id] = this.cd(id); this.used(id); const at = id === 'raise' || id === 'bind' ? this.ground(id === 'raise' ? 16 : 26) : p.pos.clone(); this.say(id, at, t || undefined); } }
    if (ok && this.held('mend', I) && !p.held) this.mend(dt); else if (this.mendT) { this.mendT = 0; }
    if (this.at.outcry) { if (ok && this.held('outcry', I) && (p.cd.outcry || 0) <= 0 && !this.oc && p.spend(this.cost('outcry'))) this.oc = 0.001; if (this.oc) { this.oc = Math.min(1.3, this.oc + dt); p.setCast('still', 0.1); const c = p.center(_a); g.fx.dome(c, 1.1 + 0.5 * Math.sin(this.oc * 30) * 0.1 + (1.3 - this.oc) * 0.9, p.bcHot, 0.35 + this.oc * 0.6); if (Math.random() < 0.6) { const a = rnd(TAU), r = 2.6; g.fx.p(1, c.x + Math.cos(a) * r, c.y + rnd(-1, 1), c.z + Math.sin(a) * r, -Math.cos(a) * 7, 0, -Math.sin(a) * 7, 0.09, 0.34, p.bcHot); } g.shake(0.08 * this.oc); if (!this.held('outcry', I) || !ok) { const k = this.oc / 1.3; this.oc = 0; p.cd.outcry = this.cd('outcry'); this.used('outcry'); this.say('outcry', p.pos.clone(), undefined, k); } } }
  }
  end() { this.oc = 0; }
  // where on the ground the crosshair falls, no farther than r
  ground(r) { const p = this.p, g = this.g, q = p.aimP.clone(); _a.subVectors(q, p.pos).setY(0); const d = _a.length(); if (d > r) q.copy(p.pos).addScaledVector(_a.multiplyScalar(1 / d), r); if (d < 2.4) q.copy(p.pos).addScaledVector(p.FF, 2.4); q.y = g.w.H(q.x, q.z); return q; }
  aim(id) { if (id !== 'compel' && id !== 'rend') return undefined; const p = this.p, g = this.g; let b = null, bs = 0.86; for (const f of g.fighters) { if (f.dead || f.team === 1 - g.hs || f.held) continue; if (id === 'compel' && (f.T.boss || f.isRival || f.great)) continue; f.center(_a).sub(p.camP); const d = f.pos.distanceTo(p.pos); if (d > (id === 'rend' ? 18 : 24)) continue; const c = _a.normalize().dot(p.F) + (f.stagT > 0 ? 0.03 : 0); if (c > bs) { bs = c; b = f; } } return b; }
  // everyone in the field hears it: the caster hurts, the host changes minds, the rest only see
  say(id, at, f, k = 1) { const g = this.g; g.net?.voice?.(this.p, id, at, f, k); voiceAt(this.p, id, at, f, k, this); }

  mend(dt) { const p = this.p, g = this.g; const c = this.cost('mend') * p.m.cost; if (p.br < 2) return; let t = null, bs = 0.93; for (const f of [...g.fighters, ...g.players]) { if (f === p || f.team !== 0 || f.dead || f.held) continue; f.center(_a).sub(p.camP); const d = _a.length(); if (d < 16 && _a.normalize().dot(p.F) > bs) { bs = _a.dot(p.F); t = f; } } if (!t && p.hp >= p.maxhp) return; p.br -= c * dt * 1.5; if (p.debt) p.hp = Math.max(1, p.hp - dt * 2.2); p.setCast(t ? 'zap' : 'still', 0.12); this.mendT = (this.mendT || 0) + dt; this.useT = (this.useT || 0) + dt; if (this.useT > 1.2) { this.useT = 0; this.used('mend'); }
    const T = t || p, k = 17 * dt; this.mp = (this.mp || 0) - dt; const c0 = T.isPlayer ? T.center(v3()) : T.center(v3()); if (t) { const o = p.rig.J.wL; for (let i = 0; i < 2; i++) { const pts = []; for (let j = 0; j <= 14; j++) { const q = j / 14; pts.push(v3().lerpVectors(o, c0, q).addScaledVector(UP, Math.sin(q * Math.PI) * 0.5 + Math.sin(q * 16 - p.t * 14 + i * 3.1) * 0.12 * Math.sin(q * Math.PI)).addScaledVector(p.Rt, Math.cos(q * 16 - p.t * 14 + i * 3.1) * 0.12 * Math.sin(q * Math.PI))); } g.fx.line(pts, 0.02, C.gold, 0.9); } }
    if (Math.random() < 0.7) { const a = rnd(TAU); g.fx.p(1, T.pos.x + Math.cos(a) * 0.6, T.pos.y + rnd(0, 0.6), T.pos.z + Math.sin(a) * 0.6, -Math.sin(a) * 1.4, 2.1, Math.cos(a) * 1.4, 0.07, 0.8, C.gold); } g.gfx.light(c0, C.gold, 5, 0.9); if (this.mp <= 0) { this.mp = 0.45; g.au.play('mend', T.pos); g.fx.ring(_c.copy(T.pos).setY(T.pos.y + 0.1), UP, 0.9, 0.35, 0.3, 0.7, C.gold, 0.8); }
    if (!t) p.hp = Math.min(p.maxhp, p.hp + k); else if (t.isPlayer) { this.owe = (this.owe || 0) + k; if (this.owe > 4) { g.net?.toPlayer(t.id, { k: 'mended', h: this.owe }); this.owe = 0; } } else if (t.down) { t.bleed = Math.min(99, (t.bleed ?? 20) + dt * 12); this.lift = (this.lift || 0) + dt; if (this.lift > 1.6) { this.lift = 0; t.rise_?.(0.5, p); } } else t.hp = Math.min(t.maxhp, t.hp + k * 1.5); }
}

const DO = {
  listen(p, at, f, k, V) { const g = p.g; g.au.play('listen', p.pos); p.setCast('still', 0.5); const c = p.center(v3()); for (let i = 0; i < 4; i++) g.after(i * 0.13, () => g.fx.ring(c, UP, 0.5, 60, 5, 1.6, C.white, 0.5)); if (mine(p)) p.hearT = V.top('listen') ? 16 : 8; for (const e of g.fighters) if (e.team === g.hs && !e.dead && e.pos.distanceTo(p.pos) < 60) g.after(e.pos.distanceTo(p.pos) / 45, () => { e.status.mark = Math.max(e.status.mark || 0, p.hearT || 8); if (g.net?.client && mine(p)) e.hurt(0.1, { src: p, kind: 'still', poise: 0 }); }); },
  bind(p, at, f, k, V) { const g = p.g, r = V?.top('bind') ? 9.5 : 6.4; g.au.play('bind', at); g.au.voice('still', p.pos); p.setCast('push', 0.4); if (V?.field) V.field.t = V.field.T; const o = new Field(g, p, at, r); if (V) V.field = o; g.actors.push(o); (g.fields || (g.fields = [])).push(o); },
  bind2(p) { const o = p.g.fields?.find(q => q.p_ === p); if (o) o.t = o.T; },
  compel(p, at, f, k, V) { const g = p.g; if (!f) return; g.au.play('compel', f.pos); g.au.voice('still', p.pos, 0.8); p.setCast('zap', 0.6); const c = f.center(v3()); for (let i = 0; i < 3; i++) g.after(i * 0.12, () => g.fx.ring(f.center(v3()), UP, 2.6 - i * 0.5, 0.2, 0.5, 0.5, C.gold, 1.2)); g.fx.zap(p.rig.J.wL, c, C.gold, 0.02, 0.2, 0); if (host(g)) turn(g, f, p, V?.top('compel') ? 3 : p.remote ? 2 : 1); },
  rend(p, at, f, k, V) { const g = p.g; if (!f) return; p.setCast('zap', 0.9); g.au.play('rend', f.pos); g.au.voice('thunder', p.pos, 0.7); g.actors.push(new Rend(g, p, f, V?.top('rend'))); },
  outcry(p, at, f, k, V) { const g = p.g, r = lerp(6, 15, k); const c = p.center(v3()); p.setCast('still', 0.35); g.au.play('shout', p.pos); g.au.play('boom', p.pos, 0.6 + k * 0.7); g.au.voice('howl', p.pos, 1.1); g.shake(0.6 + k * 0.7); for (let i = 0; i < 3; i++) g.fx.ring(c, _a.set(rnd(-0.5, 0.5), 1, rnd(-0.5, 0.5)).normalize().clone(), 0.4, r * (1 + i * 0.15), r * 0.4, 0.5 + i * 0.1, p.bcHot, 1.3); for (let i = 1; i < 8; i++) g.after(i * 0.03, () => g.fx.dome(c, r * i / 8, p.bcHot, 1 - i / 9)); g.fx.puff(p.pos, 34, g.dust, 1.4, 15, { up: 3 }); if (mine(p)) { g.wash(p, c, null, r, 0, lerp(12, 34, k), 9 + 8 * k); g.impulse(p.pos, r, 11 + 9 * k, null); for (const e of g.fighters) if (!e.dead && e.team === g.hs && e.pos.distanceTo(p.pos) < r + e.r) { const d = _a.subVectors(e.pos, p.pos).setY(0).normalize().clone(); e.hurt(lerp(20, 70, k) * p.m.shout, { dir: d, src: p, kind: 'shout', heavy: true, poise: 80 }); if (V?.top('outcry')) e.status.burn = 4; if (!e.dead) e.launch(d.multiplyScalar(9 + 8 * k).setY(5 + 5 * k), rnd(3, 6)); } for (const b of g.bolts) if (b.team === g.hs && b.p.distanceTo(c) < r) { b.v.subVectors(b.p, c).normalize().multiplyScalar(40); b.team = 0; b.src = p; b.ret = 1; } if (!p.grounded) p.vel.y = Math.max(p.vel.y, 7); } if (V?.top('outcry')) for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; g.w.mark(p.pos.x + Math.cos(a) * r * 0.6, p.pos.z + Math.sin(a) * r * 0.6, p.pos.x + Math.cos(a) * r * 0.7, p.pos.z + Math.sin(a) * r * 0.7, 1.2, 1, 0.8, 0.4); } },
  lend(p, at, f, k, V) { const g = p.g; g.au.play('shell', p.pos); g.au.voice('shell', p.pos); p.setCast('still', 0.5); g.fx.ring(p.center(v3()), UP, 0.5, 14, 3, 0.7, p.bcHot, 1); const near = (q) => q.pos.distanceTo(p.pos) < 14; for (const e of g.fighters) if (e.team === 1 - g.hs && !e.dead && near(e)) { e.bub = Math.max(e.bub || 0, 90); if (V?.top('lend')) e.hp = Math.min(e.maxhp, e.hp + e.maxhp * 0.4); g.fx.zap(p.center(_a), e.center(_b), p.bcHot, 0.012, 0.2, 0); } const L = g.P; if (L && !L.dead && near(L) && host_or(L)) L.shell = Math.max(L.shell || 0, L === p ? 1.8 : 3.4); for (const w of g.wolves) if (!w.dead && near(w)) w.hp = w.maxhp; },
  choir(p, at, f, k, V) { const g = p.g; g.au.play('choir', p.pos); g.au.voice('howl', p.pos, 1.25); g.after(0.3, () => g.au.voice('howl', p.pos, 1.5)); p.setCast('still', 0.9); const o = { t: 0, p: p.pos.clone(), n: 0, update(dt) { this.t += dt; const r = 11 * smooth(0, 0.6, this.t); this.r = r; for (const e of g.fighters) if (e.team === 1 - g.hs && !e.dead && e.pos.distanceTo(this.p) < r) { if (host(g)) { if (e.down && this.t > 1 && !e.lifted) { e.lifted = 1; e.rise_?.(0.6, p); g.after(3, () => { e.lifted = 0; }); } else e.hp = Math.min(e.maxhp, e.hp + e.maxhp * 0.22 * dt); if (V?.top('choir')) { e.song = 8; } } } const L = g.P; if (!L.dead && L.pos.distanceTo(this.p) < r) { L.hp = Math.min(L.maxhp, L.hp + 11 * dt); L.br = Math.min(L.maxbr, L.br + 5 * dt); } for (const w of g.wolves) if (!w.dead && w.pos.distanceTo(this.p) < r) w.hp = Math.min(w.maxhp, w.hp + 30 * dt); this.n -= dt; if (this.n <= 0) { this.n = 0.5; g.fx.ring(_a.copy(this.p).setY(this.p.y + 0.15), UP, 0.5, r, 1.6, 1.3, C.gold, 0.8); } for (let i = 0; i < 3; i++) { const a = rnd(TAU), q = Math.sqrt(Math.random()) * r, x = this.p.x + Math.cos(a) * q, z = this.p.z + Math.sin(a) * q; g.fx.p(1, x, g.w.H(x, z) + 0.1, z, 0, rnd(0.8, 2.4), 0, rnd(0.05, 0.12), 1.4, C.gold); } g.gfx.light(_a.copy(this.p).setY(this.p.y + 2), C.gold, 14, 1.6 * smooth(6, 5, this.t)); return this.t < 6; }, draw() {} }; g.actors.push(o); for (const q of g.players) if (q.dead && q.pos.distanceTo(p.pos) < 12 && q === g.P && !q.solo) q.revive?.(0.4); },
  echo(p, at, f, k, V) { const g = p.g; g.au.play('ignite', p.pos); g.au.voice('draw', p.pos, 1.2); if (p.shd) p.shd.t = 99; p.shd = new Echo(g, p, V?.top('echo')); g.actors.push(p.shd); g.fx.ring(p.center(v3()), p.FF, 0.3, 2.2, 0.6, 0.4, p.bcHot, 1.2); },
  raise(p, at, f, k, V) { const g = p.g; p.setCast('push', 0.4); g.au.play('raise', at); g.au.voice('shout', p.pos, 0.8); const d = _a.subVectors(at, p.pos).setY(0).normalize().clone(); const n = V?.top('raise') ? 3 : 1; for (let i = 0; i < n; i++) g.after(i * 0.14, () => { const q = at.clone().addScaledVector(d, i * 2.7); g.actors.push(new Stone(g, p, q, d, i)); }); },
  spark(p, at, f, k, V) { const g = p.g; p.live = V?.top('spark') ? 22 : 11; g.au.play('zap', p.pos); g.au.play('ignite', p.pos); g.au.voice('thunder', p.pos); g.fx.ring(p.bl[0].hand.p, p.F, 0.2, 1.6, 0.4, 0.3, C.pack, 1.2); for (let i = 0; i < 4; i++) g.fx.zap(p.bl[0].base, p.bl[0].tip, C.pack, 0.03, 0.4, 2); },
};
const host_or = (L) => !L.remote;
export function voiceAt(p, id, at, f, k, V) { const g = p.g, h = g.hs; g.hs = p.team ? 0 : 1; try { DO[id]?.(p, at, f, k, V); } finally { g.hs = h; } p.hook('voice', id, at, f); }

// a word in the ear of the Mute. It stands with you until the word runs out, and then it comes apart
export function turn(g, f, p, max) { const l = g.fighters.filter(e => e.comp && e.comp.p === p && !e.dead); while (l.length >= max) l.shift().comp.t = 0; const was = f.team; f.team = 1 - was; f.atk = null; f.tgt = null; f.think = 0; f.stagT = 0.5; f.hp = Math.max(f.hp, f.maxhp * 0.7); g.dropToken(f); f.comp = { p, t: 26 }; const die = f.die; f.die = function (o = {}) { this.team = was; this.comp = null; die.call(this, o); }; g.actors.push({ update(dt) { if (f.dead || !f.comp) return false; f.comp.t -= dt; if (f.comp.t <= 0) { f.lastSrc = p; f.die({ src: p, dir: v3(), kind: 'word' }); return false; } return true; }, draw() {} }); }
export function crowns(g) { for (let A_ = g.fighters, I_ = 0; I_ < A_.length; I_++) { const f = A_[I_]; if ((f.comp || (f.net && f.team === 0 && f.T.thr && !f.isMate)) && !f.dead) { const y = f.pos.y + (f.h || 1.8) + 0.35; const t = g.time * 2.2 + f.pos.x; const pts = []; for (let i = 0; i <= 16; i++) { const a = i / 16 * TAU + t; pts.push(v3(f.pos.x + Math.cos(a) * 0.3, y + Math.sin(a * 3) * 0.05, f.pos.z + Math.sin(a) * 0.3)); } g.fx.line(pts, 0.022, C.gold, 1); } } }

// a held breath: nothing inside it moves
class Field {
  constructor(g, p, at, r) { this.g = g; this.p_ = p; this.p = at.clone(); this.p.y += 1; this.r = r; this.t = 0; this.T = 5.2; this.got = new Set(); this.b = []; }
  holds(b) { if (this.dead || b.p.distanceTo(this.p) > this.r) return false; if (!b.hung) { b.hung = this; this.b.push(b); this.g.fx.ring(b.p, UP, 0.05, 0.5, 0.2, 0.3, C.white, 0.7); } return true; }
  update(dt) { this.t += dt; const g = this.g; if (this.t >= this.T || (this.p_.dead && !this.p_.remote)) { this.release(); return false; } if (host(g)) for (const f of g.fighters) { if (f.team !== g.hs || f.dead || f.pos.distanceTo(this.p) > this.r + f.r) continue; if (f.T.boss || f.great) { f.status.chill = 0.4; continue; } f.froz = Math.max(f.froz || 0, 0.15); f.atk = null; g.dropToken(f); this.got.add(f); } return true; }
  release() { const g = this.g; this.dead = 1; g.fields.splice(g.fields.indexOf(this), 1); g.au.play('bind2', this.p); g.fx.ring(this.p, UP, this.r, this.r * 1.5, 2, 0.5, C.white, 1); const l = g.fighters.filter(f => f.team === g.hs && !f.dead && f.pos.distanceTo(this.p) < 45); this.b.forEach((b, i) => { b.hung = null; if (b.dead) return; const t = b.src && !b.src.dead && b.src.team === g.hs ? b.src : l[i % (l.length || 1)]; const s = Math.max(30, b.v.length() * 1.5); if (t) { t.center(_a); b.v.copy(_a).sub(b.p).setLength(s); b.home = t; } b.team = 0; b.src = this.p_; b.ret = 2; b.dmg *= this.p_.m.ret; b.life = 3; b.col = this.p_.bcHot; g.fx.glow(b.p, this.p_.bcHot, 0.8, 0.15, 1.4); }); if (this.b.length) g.shake(0.2); }
  draw() { const g = this.g, a = smooth(0, 0.25, this.t) * smooth(this.T, this.T - 0.3, this.t); g.fx.dome(this.p, this.r * (1 + 0.012 * Math.sin(this.t * 5)) * smooth(0, 0.22, this.t), C.white, 0.42 * a); for (let i = 0; i < 2; i++) { const q = rnd(TAU), u = rnd(-0.9, 0.9), s = Math.sqrt(1 - u * u) * this.r * 0.95 * Math.cbrt(Math.random()); g.fx.p(1, this.p.x + Math.cos(q) * s, this.p.y + u * this.r * 0.6, this.p.z + Math.sin(q) * s, 0, 0, 0, 0.05, 1.2, C.white, { a: 0.8 }); } }
}
// lifted, pulled in every direction at once, and let go
class Rend {
  constructor(g, p, f, top) { this.g = g; this.p = p; this.f = f; this.t = 0; this.top = top; this.n = 0; this.y = f.pos.y; this.weak = !f.T.boss && !f.great && !f.isRival && (f.stagT > 0 || f.hp < f.maxhp * 0.45 || f.T.thr <= 2); if (this.weak && host(g)) { f.held = true; f.atk = null; g.dropToken(f); } }
  update(dt) { this.t += dt; const g = this.g, f = this.f, t = this.t, own = host(g); if (f.dead) return false; const c = f.center(v3()); for (let i = 0; i < 2; i++) { const a = rnd(TAU); g.fx.zap(c, _a.set(c.x + Math.cos(a) * 1.6, c.y + rnd(-1, 1.2), c.z + Math.sin(a) * 1.6), this.p.bcHot, 0.014, 0.25, 0); } g.fx.ring(c, UP, 1.7, 0.3, 0.3, 0.22, this.p.bcHot, 0.6); g.shake(0.1, c);
    if (!this.weak) { if (t > 0.4) { if (mine(this.p)) { f.hurt((f.T.boss || f.great ? 120 : 80) * this.p.m.dmg, { dir: this.p.FF.clone(), src: this.p, kind: 'rend', heavy: true, poise: 160, at: c }); } g.fx.ring(c, UP, 0.2, 4, 1.2, 0.4, this.p.bcHot, 1.3); g.fx.sparks(c, UP, 40, C.gold, 12); g.au.play('shard', c); return false; } return true; }
    if (own) { f.pos.y = this.y + 1.5 * smooth(0, 0.5, t); f.vel.set(0, 0, 0); f.yaw += dt * 5 * t; if (f.rig) { const want = Math.floor((t - 0.35) / 0.13); const L = [6, 12, 4, 10, 2]; while (this.n < want && this.n < 4) { const i = L[this.n++]; if (f.rig.gone[i]) continue; const at = v3().setFromMatrixPosition(f.rig.mats[i]); f.sever(i, at, UP.clone().lerp(_a.set(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)), 0.7).normalize(), _b.subVectors(at, c).setY(0.4).normalize().multiplyScalar(11).clone()); g.au.play('cut', at); } } }
    if (t > 0.95) { if (own) { f.held = false; f.grounded = false; f.die({ src: this.p, kind: 'rend', dir: this.p.FF.clone(), at: c, imp: v3(0, 9, 0) }); } shatter(g, c, v3(0, 3, 0), 16); g.fx.ring(c, UP, 0.2, 6, 1.6, 0.45, this.p.bcHot, 1.5); g.fx.glow(c, C.hot, 2.4, 0.2, 1.6); g.shake(0.5, c); if (mine(this.p)) { g.impulse(c, 6, 9); const r = this.top ? 9 : 4.5; for (const e of g.fighters) if (e !== f && !e.dead && e.team === g.hs && e.pos.distanceTo(f.pos) < r) { if (this.top) { const d = _a.subVectors(e.center(_b), c).normalize().clone(); g.fire(c, d, { dmg: 45, team: 0, src: this.p, sp: 48, col: C.gold }); } else e.hurt(24, { dir: _a.subVectors(e.pos, f.pos).setY(0).normalize().clone(), src: this.p, kind: 'rend', poise: 40 }); } this.p.gain?.(8); } return false; } return true; }
  draw() {}
}
// a shape of you made of held sound. It copies the blade, turned to face whoever is nearest
export class Echo {
  constructor(g, p, walk) { this.g = g; this.p = p; this.walk = walk; this.t = 0; this.T = 10; this.pos = p.pos.clone(); this.yaw = p.ay; this.b = p.bl.map(() => ({ base: v3(), tip: v3(), pb: v3(), pt: v3(), init: 0 })); this.m = new M4(); this.row = row(); this.n = 0; }
  xf(q, o) { const p = this.p; return o.copy(q).sub(p.pos).applyAxisAngle(UP, this.yaw - p.ay).add(this.pos); }
  update(dt) { this.t += dt; const g = this.g, p = this.p; if (this.t > this.T || p.dead) { g.fx.ring(_a.copy(this.pos).setY(this.pos.y + 1), UP, 1.4, 0.1, 0.4, 0.4, p.bcHot, 1); g.fx.puff(this.pos, 6, C.gold, 0.4, 2, { a: 0.4 }); if (p.shd === this) p.shd = null; return false; } let b = null, bd = this.walk ? 16 : 7; for (const f of g.fighters) if (f.team === g.hs && !f.dead) { const d = f.pos.distanceTo(this.pos); if (d < bd) { bd = d; b = f; } } const want = b ? Math.atan2(b.pos.x - this.pos.x, b.pos.z - this.pos.z) : p.ay; let d = want - this.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); this.yaw += clamp(d, -7 * dt, 7 * dt); if (this.walk && b && bd > 1.9) { this.pos.x += Math.sin(this.yaw) * 4.6 * dt; this.pos.z += Math.cos(this.yaw) * 4.6 * dt; } this.pos.y = g.w.H(this.pos.x, this.pos.z);
    if (p.armed) p.bl.forEach((s, i) => { if (!s.on) return; const q = this.b[i]; q.pb.copy(q.base); q.pt.copy(q.tip); this.xf(s.base, q.base); this.xf(s.tip, q.tip); if (!q.init) { q.init = 1; q.pb.copy(q.base); q.pt.copy(q.tip); } if (mine(p) && p.swinging > 0 && p.act) g.sweep(q, { dmg: p.F0.dmg * 0.75 * p.m.dmg, id: 'gh' + p.act.id + i, src: p, w: 0.12, kind: 'echo' }, dt); }); return true; }
  draw() { const p = this.p, g = this.g; const a = smooth(0, 0.3, this.t) * smooth(this.T, this.T - 0.6, this.t); _m.makeTranslation(-p.pos.x, -p.pos.y, -p.pos.z); this.m.makeRotationY(this.yaw - p.ay).setPosition(this.pos).multiply(_m); const rg = p.rig, was = rg.mats; this.ms = this.ms || was.map(() => new M4()); this.ms.forEach((m, i) => m.multiplyMatrices(this.m, was[i])); rg.mats = this.ms; const gone = rg.gone; rg.draw(0, this.row, 0, clamp(0.42 + 0.06 * Math.sin(this.t * 9) + (1 - a) * 0.6), 0); rg.mats = was; void gone; g.gfx.light(_a.copy(this.pos).setY(this.pos.y + 1.2), p.bc, 5, 0.9 * a); if (p.armed) p.bl.forEach((s, i) => { if (!s.on) return; const q = this.b[i]; const D = _b.subVectors(q.tip, q.base); const L = D.length(); if (L < 0.1) return; D.divideScalar(L); _c.copy(s.side).applyAxisAngle(UP, this.yaw - p.ay); g.fx.blade(q.base.clone(), D.clone(), _c.clone(), L, p.F0.w, p.bc, { power: clamp(s.sp / 26) + 0.3, ring: s.rg, a: a * 0.8 }); }); }
}
// stone shouldered up out of the ground
const SH = 3.5;
export class Stone {
  constructor(g, p, at, d, i, k = 1) { this.g = g; this.at = at; this.t = 0; at.y = g.w.H(at.x, at.z); const st = this.st = g.w.addStatic('stoneUp', at.x, at.y - 0.3, at.z, rnd(TAU), rnd(0.92, 1.08), 0.09 * (i % 2 ? 1 : -1)); st.noCut = true; this.y1 = st.m.elements[13]; st.m.elements[13] = this.y1 - SH; g.fx.puff(at, 26, g.dust, 1.1, 7, { up: 4 }); g.shake(0.5, at); g.w.mark(at.x, at.z, at.x, at.z, 1.9, 0.5, 0.6, 0.8); if (mine(p)) { for (const f of g.fighters) if (!f.dead && f.team === g.hs && Math.hypot(f.pos.x - at.x, f.pos.z - at.z) < 2 + f.r) { f.hurt(46 * k * p.m.slam, { dir: d.clone(), src: p, kind: 'slam', heavy: true, poise: 90 }); if (!f.dead) f.launch(d.clone().multiplyScalar(4).setY(13), rnd(4, 7)); } g.impulse(at, 3.2, 12); const o = Math.hypot(p.pos.x - at.x, p.pos.z - at.z); if (o < 1.7) p.vel.y = 13; } }
  update(dt) { this.t += dt; const st = this.st, g = this.g; const up = smooth(0, 0.16, this.t), dn = smooth(13, 14.2, this.t); if (up < 1 || dn > 0) { st.m.elements[13] = this.y1 - SH * (1 - up + dn); g.w.dirty = true; } if (dn > 0 && Math.random() < 0.5) g.fx.puff(this.at, 2, g.dust, 0.8, 3); if (this.t < 14.2) return true; if (st.body) g.w.phys.w.removeRigidBody(st.body); st.body = null; st.gone = 1; for (const l of g.w.grid.values()) { const j = l.indexOf(st); if (j >= 0) l.splice(j, 1); } g.w.dirty = true; return false; }
  draw() {}
}
