// The first time out. The old one said he would not come. He comes anyway, shows you each thing on something real, and goes home.
import { v3, rnd, UP } from './util.js';
import { Master, keyPic, node, css } from './lessons.js';
import { troupe } from './util.js';
import { Pod } from './calls.js';
import { C } from './battle.js';
import { whisper } from './tale.js';
import { startEmote } from './emotes.js';
export const firstTime = (a, n) => !a.net && !a.save.taught && !(a.save.best.hunts && a.save.best.hunt) && !a.save.run?.stage && (n ? !n.menu && a.run && !a.run.single && !n.stage && n.o !== 'rest' : true);

// what the hands should learn, in the order they need it. on: which of your own deeds counts
const STEPS = [
  { line: 'It cuts the way your hand moves', k: ['stir', 'attack'], on: ['kill'], need: 3, say: 'Watch my hand, not my face.' },
  { line: 'Raise it as the blow lands', k: ['guard'], on: ['parry', 'volley'], need: 2, must: 1, say: 'Wait. Wait. Now.' },
  { line: 'Every blow you answer is a note', k: ['guard'], on: ['sung'], need: 2, say: 'Hear it? You are singing. The third note cuts.' },
  { line: 'Or step out of the way as it lands', k: ['dash'], on: ['ghost'], need: 1, say: 'Or do not be there. That is a note too.', do: (M) => M.I.press('dash') },
  { line: 'Sing it to the end, then howl', k: ['howl'], on: ['howl'], need: 1, say: 'Now all of it. Then howl, and they will hear it twice.', long: 1 },
  { line: 'Shout them off you', k: ['shout'], on: ['shout'], need: 1, say: 'You have a voice. Use it. They cannot.', do: (M) => M.I.press('shout') },
  { line: 'Look at one. The wolf goes', k: ['wolf'], on: ['bite'], need: 1, say: 'And you are not alone. Tell the wolf who.' },
];
const CLOSE_ = (q) => q.T.melee && !q.T.gun;
const chime = (g, P) => { g.au.play('perfect', P.pos); g.fx.ring(P.center(v3()), UP, 0.3, 4, 0.7, 0.5, C.gold, 1); };
class Card { constructor(app) { css(); this.app = app; this.dom = node('div', 'les'); this.ln = node('b'); this.ks = node('div', 'ks'); this.pp = node('div', 'pips'); this.dom.append(this.ks, this.ln, this.pp); this.dom.setAttribute('aria-live', 'polite'); document.body.append(this.dom); }
  show(s) { this.dom.classList.toggle('on', !!s); if (!s) return; this.ln.textContent = s.line; this.ks.replaceChildren(...s.k.map(k => keyPic(this.app, k, this.app.save.slots))); this.pp.replaceChildren(...Array.from({ length: s.need }, () => node('i'))); }
  pips(n) { [...this.pp.children].forEach((c, i) => c.classList.toggle('y', i < n)); } hide(h) { this.dom.style.visibility = h ? 'hidden' : ''; } drop() { this.dom.remove(); } }
const until = (g, f) => { const d = g.dispose.bind(g); g.dispose = () => { f(); d(); }; };

export class FirstHunt {
  constructor(app, g) { this.app = app; this.g = g; const P = this.P = g.P; this.i = -1; this.n = 0; this.t = 0; this.idle = 0; this.hit = 0; this.card = new Card(app); g.mode.node.heat = 0.55; this.only = g.only = new Set(); g.lesson = -1; P.wsong.soft = 1; if (g.band) g.band.O && (g.band.far = 1); const h = P.hurt.bind(P); P.hurt = (d, o) => h(this.st === 'gone' ? d * 0.75 : d * 0.4, o); for (const s of STEPS) for (const k of s.on) P.on(k, () => this.did(k)); g.actors.push({ blow() {}, update: (dt) => this.tick(dt), draw: (dt) => this.M?.draw(dt) }); until(g, () => { this.card.drop(); this.M?.dispose(); this.dead = 1; }); g.after(3.2, () => whisper('', 'One winter the sound went out of the world. They came to keep it out.')); troupe.dress().then(() => { this.ok = 1; }); }
  arrive() { const g = this.g, P = this.P, a = P.ay + 0.35, p = v3(P.pos.x + Math.sin(a) * 6.5, 0, P.pos.z + Math.cos(a) * 6.5); this.st = 'come'; g.w.push(p.x, p.z, 2); p.x = g.w._px; p.z = g.w._pz; g.actors.push(new Pod(g, p, { time: 1.7, dmg: 40, r: 6, silent: true, life: 1.2, onLand: () => g.after(0.5, () => { if (this.dead) return; const M = this.M = new Master(g, p.x, p.z, P.yaw); M.armed = true; M.mantle.reset(); M.m.dmg *= 0.3; M.vel.set(0, 6, 0); M.pos.y += 0.8; M.grounded = false; M.auto = 'late'; M.at = () => P.center(v3()); let tk = 0; const y1 = Math.atan2(p.x - P.pos.x, p.z - P.pos.z); g.actors.push({ blow() {}, update: (d) => { tk += d; if (this.dead || P.dead) return false; const e = Math.atan2(Math.sin(y1 - P.ay), Math.cos(y1 - P.ay)); P.ay += e * Math.min(1, d * 3.5); return tk < 1.3; } }); g.after(0.8, () => { whisper('Haro', 'I said I would not come. I am not staying.'); M.say(1); }); g.after(4.6, () => this.next()); }) })); }
  // the one thing nobody may leave without: shown again, slower, with one man to try it on
  again() { const s = STEPS[this.i], g = this.g, P = this.P; if (g.mode.done || !s?.must || this.n > 0 || (this.tries = (this.tries || 0) + 1) > 2) { if (s?.must && !this.n) (this.app.save.tips ||= {}).parry = 0; this.tries = 0; g.slack = 0; return this.next(); } this.idle = 0; g.slack = this.tries * 0.07; whisper('Haro', this.tries < 2 ? 'Again. Do not swing. Watch the ring close, then raise it.' : 'Hold it up when he moves. Only that.'); this.M?.say(1); if (!g.fighters.some(q => q.team === 1 && !q.dead && CLOSE_(q) && q.pos.distanceTo(P.pos) < 8)) { const a = P.ay + rnd(-0.3, 0.3); g.spawn('pike', P.pos.x + Math.sin(a) * 6, P.pos.z + Math.cos(a) * 6, {}); } }
  next() { if (this.dead || this.st === 'gone') return; this.g.slack = 0; this.g.lesson = ++this.i; this.n = 0; this.idle = 0; const s = STEPS[this.i]; if (!s || this.g.mode.done) return this.leave(); this.st = 'on'; this.shown = 0; this.card.show(s); this.g.after(0.3, () => { if (!this.dead && this.M) { whisper('Haro', s.say); this.M.say(0.8); } }); if (s.k.includes('shout')) this.only.add('shout'); }
  did(k) { const s = STEPS[this.i]; if (this.st !== 'on' || !s?.on.includes(k) || this.n >= s.need) return; this.n++; this.idle = 0; this.card.pips(this.n); this.g.au.play('ui'); if (this.n >= s.need) { this.st = 'ok'; chime(this.g, this.P); this.g.after(1.1, () => { this.card.show(null); }); this.g.after(2.0, () => this.next()); } }
  leave() { if (this.st === 'gone') return; const g = this.g, M = this.M, P = this.P; this.st = 'gone'; P.wsong.soft = 0; g.mode.need = Math.max(g.mode.need, g.mode.kills + 16); g.only = null; if (this.held_) g.band?.order('follow'); g.only = null; if (g.band) g.band.far = 0; this.card.show(null); g.mode.node.heat = 0.8; this.app.save.taught = 1; this.app.saveNow(); if (!M) return; whisper('Haro', 'You will do. Do not tell them I came.'); M.say(1); M.at = () => P.center(v3()); startEmote(M, 'bow', 1); g.after(3, () => { const d = v3().subVectors(M.pos, P.pos).setY(0).normalize(); M.em = null; this.away = d; }); }
  tick(dt) { if (this.dead) return false; const g = this.g, M = this.M, P = this.P, md = g.mode; this.t += dt; if (this.i < 0 && this.t < 24) md.waveT = Math.max(md.waveT, 0.7); if (!this.held_ && md.started && this.t > 2.6 && g.band?.up.length) { this.held_ = 1; g.band.order('hold', 'all', P.pos.clone().addScaledVector(P.FF, -9)); } if (this.i < 0 && this.t < 24) md.waveT = Math.max(md.waveT, 0.7); if (this.st !== 'gone' && md.need - md.kills < 5) md.need = md.kills + 5; this.card.hide(!!g.scene || g.hud?.pw || g.hud?.wheel); if (!this.st && this.ok && g.mode.started && this.t > 3.5 && !P.away) this.arrive(); if (!this.st && !this.ok && this.t > 14 && !P.away) this.next(); if (!M) { if (this.st === 'on' && !P.dead && ((this.idle += dt) > 22 || md.done)) this.again(); return true; }
    if (this.st === 'on' && !P.dead) { this.idle += dt; if (this.idle > (STEPS[this.i]?.long ? 40 : 22) || g.mode.done) this.again(); }
    if (this.away) { if (!M.goal) M.go(M.pos.clone().addScaledVector(this.away, 30), 1.2); if (M.pos.distanceTo(P.pos) > 62 || (this.gone = (this.gone || 0) + dt) > 16) { g.fx.puff(M.pos, 10, g.dust, 1, 3); M.dispose(); this.M = null; return true; } M.update(dt); return true; }
    if (this.st !== 'gone') { this.hit -= dt; let f = null, b = 30; for (const q of g.fighters) if (q.team === 1 && !q.dead && !q.T.still) { const d = q.pos.distanceTo(M.pos) + q.pos.distanceTo(P.pos) * 0.4; if (d < b) { b = d; f = q; } } const s = STEPS[this.i], dP = M.pos.distanceTo(P.pos);
      if (s?.do && this.st === 'on' && !this.shown && f && f.pos.distanceTo(M.pos) < 6) { this.shown = 1; s.do(M); }
      if (dP > 15) M.go(v3(P.pos.x + P.Rt.x * 3, 0, P.pos.z + P.Rt.z * 3), 1.2); else if (f) { M.at = () => f.dead ? null : f.center(v3()); if (f.pos.distanceTo(M.pos) > 2.7) { if (!M.goal || this.hit < -0.5) { M.go(f.pos, 1); this.hit = 0; } } else { M.goal = null; if (this.hit <= 0) { this.hit = rnd(0.9, 1.5); M.cut(Math.random() < 0.5 ? 1 : -1, rnd(-0.6, 0.6)); } } } else { if (dP > 5 && !M.goal) M.go(v3(P.pos.x + P.Rt.x * 3, 0, P.pos.z + P.Rt.z * 3), 0.9); M.at = () => P.center(v3()); } }
    M.update(dt); return true; }
}

// after that, one new thing to a field, and only until you have done it once
const near = (g, P, r, f = () => 1) => g.fighters.some(q => q.team === 1 && !q.dead && f(q) && q.pos.distanceTo(P.pos) < r);
// in the very first hunt the voice comes back to you a piece at a time, one to a field
const ORDER = ['draw', 'drill', 'thunder', 'still', 'shell'];
const TIPS = [
  { id: 'parry', line: 'Raise it as the ring closes. That is the whole game', k: ['guard'], now: (g, P) => P.stats.parries < 2 && near(g, P, 7, CLOSE_), when: () => 0, on: 'parry' },
  { id: 'thunder', line: 'Hold it. It jumps between them', k: ['hold', 'thunder'], now: (g, P) => near(g, P, 12), tick: (g, P) => P.zu > 0.4 },
  { id: 'still', line: 'The world slows. You do not', k: ['still'], now: (g, P) => near(g, P, 8), on: 'still' },
  { id: 'shell', line: 'Nothing gets in', k: ['shell'], now: (g, P) => near(g, P, 8), on: 'shell' },
  { id: 'lock', line: 'Keep your eyes on one of them', k: ['lock'], now: (g) => ['rival', 'giant', 'duel'].includes(g.mode.obj), tick: (g, P) => !!P.lk },
  { id: 'howl', line: 'That is a whole bar. Howl now, or sing on', k: ['howl'], now: (g, P) => P.wsong.ready, when: () => 0, on: 'howl' },
  { id: 'calls', line: 'Hold, choose, then strike where you look', k: ['hold', 'calls', 'attack'], now: (g) => g.mode.oath > 55, when: (g) => g.mode.oath > 45, tick: (g, P, o) => g.mode.oath < o - 14 },
  { id: 'exact', line: 'Later still. At the last instant it sings twice', k: ['guard'], now: (g, P) => P.stats.parries > 7 && near(g, P, 7), on: 'exact' },
  { id: 'ghost', line: 'Dash as the blow lands. That sings too', k: ['dash'], now: (g, P) => P.hp < P.maxhp * 0.55 && near(g, P, 9), on: 'ghost' },
  { id: 'free', line: 'Hold the cut, and stir', k: ['hold', 'attack', 'stir'], now: (g, P) => g.fighters.filter(q => q.team === 1 && !q.dead && q.pos.distanceTo(P.pos) < 8).length > 3, tick: (g, P) => P.free && P.act?.t > 0.5 || P.free },
  { id: 'throw', line: 'Let it go', k: ['throw'], now: (g, P) => near(g, P, 26, q => q.T.gun || q.T.fly) && !near(g, P, 9), on: 'throwhit' },
  { id: 'draw', line: 'Hold to lift. Strike to throw', k: ['hold', 'draw', 'attack'], on: 'hurl' },
  { id: 'mount', line: 'Hold, and climb on', k: ['hold', 'wolf'], now: (g, P) => !near(g, P, 40), tick: (g, P) => P.mount?.isWolf },
  { id: 'pack', line: 'Look at an enemy. They charge', k: ['pack'], when: (g) => g.band?.up.length, now: (g, P) => g.band?.up.length > 1 && near(g, P, 30), tick: (g) => g.band.O?.k !== 'follow' },
  { id: 'drill', line: 'Become the point', k: ['drill'], on: 'drill' },
];
export function Tips(app, g, n) { const s = app.save, P = g.P; if (app.net || n.menu || n.o === 'rest' || app.run.single || s.best.hunts > 3 || !(n.stage > 0)) return; const T = s.tips || (s.tips = {}), l = TIPS.filter(q => (T[q.id] || 0) < 3); if (!l.length) return; const nw = s.best.hunts < 1 ? ORDER[n.stage - 1] : ''; if (s.best.hunts < 1 && n.stage < 6) g.few = new Set(['throw', 'hand', 'shout', ...ORDER.slice(0, n.stage)]); const had = new Set(); let card = null, cur = null, t = 0, shut = 0, o0 = 0, dead = 0; const again = () => { card.drop(); card = cur = null; shut = 0; t = -6; return had.size < 2; };
  const ok = () => { if (!cur || shut) return; shut = 1.6; T[cur.id] = 9; card.pips(1); chime(g, P); app.saveNow(); };
  for (const q of l) if (q.on) P.on(q.on, () => { if (cur === q) ok(); else T[q.id] = 9; });
  until(g, () => { dead = 1; card?.drop(); });
  g.actors.push({ blow() {}, update: (dt) => { if (dead) return false; if (!g.mode.started || P.away || P.dead) return true; t += dt; if (!cur) { if (t < 9 || g.mode.done) return !g.mode.done; const ql = l.filter(q => (T[q.id] || 0) < 3 && !had.has(q.id)); cur = ql.find(q => q.id === nw) || ql.find(q => q.now?.(g, P)) || (t > 26 ? ql.find(q => !q.when || q.when(g, P)) : null); if (!cur) return true; had.add(cur.id); T[cur.id] = (T[cur.id] || 0) + 1; o0 = g.mode.oath; card = new Card(app); card.show({ ...cur, need: 1 }); t = 0; return true; } card.hide(!!g.scene || g.hud?.pw || g.hud?.wheel); if (shut) { shut -= dt; if (shut <= 0) return again(); return true; } o0 = Math.max(o0, g.mode.oath); if (cur.tick?.(g, P, o0)) ok(); if (t > 16) { card.show(null); if (t > 17) return again(); } return true; } }); }
