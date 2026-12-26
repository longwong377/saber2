// A bout with Haro, in the ring at home. Practice blades: a touch is a touch and nobody bleeds.
// He is one of the duellists of rivals.js, with moves, a stance and manners of his own, and it is his own body that fights.
// Four stones, one for each time he has more to show. Only for one: he does not stand in a Camp that is shared.
import { v3, M4, Q4, clamp, damp, smooth, rnd, UP, Rng, hashStr } from './util.js';
import { Rival } from './rivals.js';
import { Fighter } from './fighters.js';
import { FORMS } from './player.js';
import { M } from './models.js';
import { pal } from './gfx.js';
import { C } from './battle.js';
import { single, amid } from './duel.js';
import { draw as pick, LOW, HOLD, SPIN } from './turns.js';
import { startEmote } from './emotes.js';
import { heavy } from './freed.js';
import { newHere } from './lessons.js';
import { taleOf } from './tale.js';
import { tell } from './camplife.js';
import { cue } from './input.js';
const _a = v3(), _b = v3(), _c = v3(), _d = v3(), _m = new M4(), _q = new Q4(), _s = v3(1, 1, 1);
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };

// ---------------------------------------------------------------- what he does
// as in rivals.js: [angle, length, windup end, cut end, lunge, flags, more]. l is the lesson in it: r1 may be met any way you like, r2 walks and lies, r3 goes low, r4 waits for the deep drum
const ONE = [
  { n: 'count', tip: 'TURN IT LATE', l: [[0.4, 1.0, 0.52, 0.7, 6]] },
  { n: 'pair', tip: 'THERE ARE TWO', l: [[0, 0.95, 0.5, 0.68, 6], [3.14, 0.85, 0.48, 0.66, 5]] },
  { n: 'lid', tip: 'TURN IT LATE', l: [[1.57, 1.1, 0.56, 0.72, 6]] }];
const TWO = [
  { n: 'lie', tip: 'A CUT WITH NO DRUM IS A LIE', l: [[1.57, 0.7, 0.7, 0.8, 0, 'f'], [0, 0.85, 0.46, 0.66, 8]] },
  { n: 'walk', tip: 'TURN WITH HIM', far: 5, l: [[3.14, 0.9, 0.5, 0.68, 6, 'u'], [0, 1.05, 0.6, 0.74, 6, '', { min: 0.85, go: 'round', open: [1.9, 'HE WALKED INTO IT'] }]] },
  { n: 'point', tip: 'TURN IT LATE', l: [[0, 0.85, 0.5, 0.66, 9, 't']] }];
const THREE = [
  { n: 'sill', tip: 'JUMP', l: [[3.14, 1.15, 0.56, 0.72, 5, 'rl', { min: 0.95, on: 'blows', mv: LOW, open: [1.6, 'ANSWERED'], over: [2, 'OVER IT'] }], [1.57, 0.85, 0.5, 0.68, 7, '', { min: 0.65 }]] },
  { n: 'behind', tip: 'BEHIND YOU', far: 5, l: [[0, 0.8, 0.46, 0.66, 6, 'u'], [0, 1.1, 0.6, 0.72, 6, '', { min: 0.9, go: 'past', open: [2.1, 'HE SAW THAT TOO LATE'] }]] },
  { n: 'step', tip: 'STEP ASIDE', l: [[1.57, 1.25, 0.58, 0.72, 9, 'r', { min: 1 }]] }];
const FOUR = [
  { n: 'held', tip: 'WAIT FOR THE DEEP DRUM', far: 4.5, l: [[0, 2.1, 0.78, 0.86, 12, 'to', { min: 1.7, on: 'big', mv: HOLD, open: [2.2, 'YOU WAITED'] }]] },
  { n: 'mill', tip: 'JUMP IT, OR GET INSIDE', far: 4.6, l: [[0, 1.2, 0.56, 0.74, 4, 'url', { min: 0.95, mv: SPIN }], [0, 1.0, 0.44, 0.74, 4, 'rl', { min: 0.75, mv: SPIN, end: [1.6, 'OUT OF BREATH'], open: [2.2, 'OFF HIS FEET'] }]] },
  { n: 'count4', tip: 'COUNT THEM', l: [[0, 0.75, 0.44, 0.64, 6, 'u'], [3.14, 0.6, 0.4, 0.62, 6, 'u'], [0.8, 0.6, 0.4, 0.62, 6, 'u'], [1.57, 1.0, 0.54, 0.7, 8, '', { min: 0.85, open: [2.3, 'THAT WAS ALL FOUR'] }]] }];
for (const l of [ONE, TWO, THREE, FOUR]) for (const s of l) for (const b of s.l) b.s = s;
const MOVES = [ONE, [...TWO, ...ONE.slice(0, 2)], [...THREE, ...TWO], [...FOUR, ...THREE, TWO[0], TWO[1]]];
// n: how many touches, hp: how long his bar is, rest: how long he looks at you in between, pay: once, for the first time
export const RANKS = [
  { n: 'The Count', line: 'He counts. So can you.', to: 4, hp: 800, rest: [1.7, 2.6], dodge: 0, pay: 20 },
  { n: 'Half a Step', line: 'He walks, and he lies.', to: 4, hp: 950, rest: [1.2, 2.1], dodge: 0.25, pay: 35 },
  { n: 'Low Water', line: 'Mind your feet.', to: 5, hp: 1200, rest: [0.9, 1.6], dodge: 0.4, pay: 50 },
  { n: 'The Last Lesson', line: 'He taught this to one other.', to: 5, hp: 1450, rest: [0.75, 1.3], dodge: 0.5, pay: 80 }];
const ROWS = ['cStoneR', 'cStoneR', 'cHide', 'cStoneR'];

// ---------------------------------------------------------------- what he says
const SAY = {
  dare: ['You have been walking round that ring for days. Get in it.', 'My arm is stiff. Come and be useful.', 'Somebody told me you were good. I said I would look.'],
  yes: ['Good. I have turned the edges off.', 'The ring, then. Bring your feet.'],
  no: ['Good. Tired people break things.', 'Another day. I have a few.', 'It will still be round tomorrow.'],
  first: ['I will count for you. After that you are on your own.', 'You have stopped watching the blade. Now stop watching me.', 'Mind your feet. I always minded his.', 'This is the last thing I taught him. It comes on the deep drum. Listen for it.'],
  again: ['Again, then. I was hoping you would ask.', 'You know all of it now. So do I.'],
  up: ['That was the easy one. Put a stone up. Your first.', 'I was going to be there. You were there already. Another stone.', 'I knew a boy who took a whole winter to jump that. Three stones.', 'That is all of it. There is no more. Come back anyway.'],
  won: ['Still there. Good. So am I.', 'Yours. I will say I slipped.'],
  clean: 'You did not let me near you. I would like to be annoyed.', turned: 'You let me come to you. That is most of it.', feet: 'You are never where I put it. Keep those feet.', close: 'One more, and that was mine.', fists: 'No blade. I have one arm, and I still thought that was rude.', mash: 'You swing as if I might leave. I was not going anywhere.',
  red: 'When it goes red, do not argue with it. Step.', none: 'You never turned one. Put the blade in the way, late. Later than that.', near: 'One touch in it. I will not sleep either.', lost: ['You were waiting for me to stop. I do not stop. I rest.', 'Mine. Eat something, and ask me again.'],
  left: ['That is the edge of it. Come back when you like.', 'We will call that a draw. I will not, but we will.'],
};
const FOLK = {
  won: ['Did you see? He was smiling. I have never seen that.', 'I had echoes on you. Not many.', 'He went quiet after. The good kind.'],
  lost: ['He did that to me with a broom.', 'You lasted longer than I did.', 'He always bows lower when he wins. It is awful.'],
  all: ['Four stones. He goes and looks at them when you are out.', 'Nobody had four before you. One had three, he says, and then he stops talking.'] };
const WROTE = ['I got the better of Haro in the ring. One stone.', 'Two stones by the ring. Haro lies with his feet.', 'Three stones. I jumped what he has been waiting for somebody to jump.', 'Four stones. Haro says that there is no more. He looked at them for a long time.'];
export const boutsOf = (s) => { const T = taleOf(s); return T.bout ||= { r: 0, w: 0, l: 0, at: 0, day: 0, how: '' }; };

// ---------------------------------------------------------------- him, while it lasts
class Old extends Rival {
  constructor(g, type, x, z, team, o) { super(g, type, x, z, team, { ...o, rv: { id: 'haro', n: 'Haro', style: 'needle', rk: Math.min(3, o.r), cape: '#8a5a34', wave: '#ffd9a0', bone: '#efe4cf', pow: [] } }); const K = this.K = RANKS[o.r], H = this.H_ = o.H; this.r_ = o.r; this.B = o.B; this.cloak?.dispose(); this.cloak = null; this.pws = []; this.wr = undefined; this.rig = H.rig; this.rowsA = H.rows; this.S = { ...this.S, rest: K.rest, dodge: K.dodge, on: 'blows', dist: 3.4, spd: 5.2, len: FORMS.fang.len, w: 0.04, wep: 'fang' }; this.T = { ...this.T, wear: undefined, spd: 5.2, reach: 1.15 + FORMS.fang.len, tough: 1e9, thr: 99, name: 'Haro' }; this.maxhp = this.hp = K.hp; this.dmg = 20; this.poise = this.poiseMax = [80, 110, 140, 160][o.r]; this.noFlee = 1; this.known = 1; this.yaw = H.yaw; this.cool = 1.1; this.bc = this.bc.clone().multiplyScalar(0.5); this.hot = this.bc.clone().multiplyScalar(1.5); }
  update(dt) { const B = this.B; if (B.still()) { this.atk = null; this.seq = this.cur = null; this.go = null; this.stagT = 0; this.cool = Math.max(this.cool, 1); this.vel.set(0, 0, 0); this.g.dropToken(this); this.pose(dt); return; } this.br = 100; this.firm = 0; const P = this.pos, R = B.C; super.update(dt); /* he does not leave the ring, whatever you do */ const x = P.x - R.x, z = P.z - R.z, d = Math.hypot(x, z); if (d > 4.8 && !this.go) { P.x = R.x + x / d * 4.8; P.z = R.z + z / d * 4.8; } }
  begin(set) { if (!set) { const l = pick(this, MOVES[this.r_], this.tgt ? this.pos.distanceTo(this.tgt.pos) : 3); set = l.l; } super.begin(set); }
  // one arm. What he gives you to hit is always on the other side of it
  tune(o, hl, hr, dt) { super.tune(o, hl, hr, dt); const k = this.k, F = this.dir; if (!this.atk && !(this.stagT > 0)) { _d.set(-F.z, 0, F.x); const br = Math.sin(this.g.time * 1.4) * 0.012, W = this.weapon; _b.set(this.pos.x, this.pos.y + 1.28 * k, this.pos.z); W.dir.copy(F).multiplyScalar(0.72).addScaledVector(_d, -0.34).addScaledVector(UP, -0.52).normalize(); W.side.copy(_d); hr.copy(_b).addScaledVector(_d, 0.24 * k).addScaledVector(F, 0.3 * k); hr.y -= (0.3 + br) * k; o.gripR.copy(W.dir); o.chestYaw = 0.42; o.stance = 0.7; o.crouch = 0; o.chestPitch = 0.03; } }
  // he watches better every time. Early on, one clean cut gets by him, and then not for a while
  // a cut into the middle of his own works once. Try it again too soon and he has been waiting for it
  guards(o) { const t = this.g.time, one = single(o); if (amid(this)) { if (!one) return true; if (this.r_ && t - (this.inT ?? -99) < 5 + 2 * this.r_) { this.inT = t; this.B.met++; this.B.word('SEEN THAT'); return true; } this.inT = t; return false; } if (this.spent) return false; if (this.r_ < 1 ? one && t - (this.byT ?? -9) > 6 : one && o.heavy && t - (this.byT ?? -9) > 5) { this.byT = t; return false; } this.B.met++; this.nb = (this.nb || 0) + 1; if (this.nb >= (this.r_ > 1 ? 2 : 3)) { this.nb = 0; this.rip = 0.12; } return true; }
  hurt(d, o = {}) { const B = this.B, by = o.src; if (this.dead || !B.live || B.still() || by !== B.P || !(d > 0)) return 0; if (o.kind && !['blade', 'fist', 'throw'].includes(o.kind)) { if (['shout', 'thunder', 'shock', 'still', 'push'].includes(o.kind) && this.g.time - (this.noT ?? -9) > 2.5) { this.noT = this.g.time; B.word('WITH YOUR HANDS'); } return 0; } if (this.free > this.g.time) return 0; const open = this.stagT > 0 && this.open > 0; if (!(B.left_ > 0) && !B.fresh()) return 0; d = Math.min(d, this.K.hp * 0.08, B.fresh() ? 1e9 : B.left_); this.poise = Math.max(this.poise, 60); const full = this.hp; const r = Fighter.prototype.hurt.call(this, Math.min(d, full - 1), { ...o, heavy: false, launch: false }); if (full - d <= 1) this.hp = 0.001; B.hit(d, open, o); return r; }
  breaksOff(k = 9) { this.go = null; this.atk = null; this.seq = this.cur = null; this.g.dropToken(this); this.stagT = 0; this.open = 0; this.rip = 0; this.free = this.g.time + 0.6; this.cool = 1.15; const t = this.tgt || this.B.P; _a.subVectors(this.pos, t.pos).setY(0).normalize(); const R = this.B.C, away = _b.set(R.x - this.pos.x, 0, R.z - this.pos.z); if (away.length() > 3.4) _a.addScaledVector(away.normalize(), 0.9).normalize(); this.vel.copy(_a).multiplyScalar(k).setY(2.6); this.grounded = false; this.leaping = 0; this.pos.y += 0.03; }
  launch() { } sever() { return false; } second() { } run() { } breakOut() { }
  die() { } // not here
  // a blade with its edge turned off: thin, and half as bright
  blade(b, d, s, p) { const g = this.g; _c.crossVectors(d, s).normalize(); _m.makeBasis(s, _c, d).setPosition(_d.copy(b).addScaledVector(d, -0.17)); if (!this.H_.fit.hilt('fang', _m.elements)) M.fang.draw(_m.elements, 0, this.H_.rowW, 0, 0, 0); g.fx.blade(b, d, s, this.S.len, 0.038, this.bc, { power: p * 0.7, ring: this.rg || 0, curve: 0.075, dark: 0.35 }); }
}

// ---------------------------------------------------------------- one bout
class Bout {
  constructor(camp, r) { this.camp = camp; this.g = camp.g; this.P = camp.P; this.H = camp.master; this.r = r; this.K = RANKS[r]; this.C = v3(camp.place.ring.x, camp.place.ringH, camp.place.ring.z); this.lock = 1; this.st = 'dark'; this.t = 0; this.you = this.him = 0; this.mine = 100; this.met = this.reds = this.turned = this.gone = 0; this.wT = 0; this.crowd = []; camp.bub?.d.remove(); camp.bub = null; this.P.lock = true; camp.busyScene = this; camp.bout = this; camp.app.curtain(() => { if (this.over || camp.dead) return; if (camp.busyScene !== this || camp.st !== 'home' || camp.stage) return this.end('off'); this.set(); }); }
  get live() { return this.st === 'fight'; }
  still() { const c = this.camp; return !this.live || !!c.menu || c.app.hold || c.app.paused; }
  put(p, x, z, yaw) { const g = this.g; p.vel.set(0, 0, 0); p.pos.set(x, g.w.H(x, z), z); p.lvl = p.pos.y; p.yaw = p.ay = yaw; p.ap = -0.08; p.grounded = true; p.act = null; p.stag = 0; p.body?.setTranslation({ x, y: p.pos.y + 0.9, z }, false); p.mantle.reset(); p.rig.first = true; }
  set() { const { camp, g, P, H, C: O } = this, c = camp; this.st = 'bow'; this.t = 0; if (c.sat) c.stand(); if (P.held) P.release(1); c.cu = null; P.heel = null; H.goal = H.then = null; H.em = null; this.put(P, O.x, O.z + 1.9, Math.PI); this.put(H, O.x, O.z - 1.9, 0); P.hidden = false; P.armed = false; H.armed = true; H.at = () => P.center(v3());
    if (c.spar) { for (const f of c.spar.f) { f.fs = null; f.free(); } c.spar = null; } // everybody who can get up comes to look
    const seats = c.place.seats.filter(s => s.ring && !s.by), all = c.mine.filter(q => !q.lying && !q.ride && !q.leap && q.man.hurt < 2).slice(0, 14); all.forEach((q, i) => { q.fs = null; q.still = null; q.free(); const s = seats[i], a = -2.0 - (i - seats.length) * 0.34, p = s ? v3(s.x, 0, s.z) : v3(O.x + Math.sin(a) * 7.1, 0, O.z + Math.cos(a) * 7.1); q.pos.set(p.x, g.w.H(p.x, p.z), p.z); q.cape?.reset?.(); if (q.rig) q.rig.first = true; q.go(s ? { k: 'sit', at: p, look: O, h: s.h, spot: s, T: 1e9, must: 1 } : { k: 'look', at: p, look: O, T: 1e9, must: 1 }); }); this.crowd = all;
    const W = g.wolves[0]; if (W && !W.hidden) { const x = O.x - 5.4, z = O.z + 5.0; W.pos.set(x, g.w.H(x, z), z); W.vel.set(0, 0, 0); W.yaw = Math.atan2(O.x - x, O.z - z); W.tgt = W.ord = null; W.lieT = 1e9; this.W = W; }
    this.dark = 0; this.cam0(); }
  // when there is light to see it by
  bows() { const { camp: c, g, P, H } = this; this.lit = 1; this.t = this.cT = 0; startEmote(H, 'bow', 1); g.after(0.35, () => { if (this.st === 'bow' && !this.over) startEmote(P, 'bow', 1); }); const B = boutsOf(c.save); this.say(B.r > this.r ? SAY.again[(B.w + B.l) % 2] : SAY.first[this.r]); }
  // from the side, both of you in it
  cam0() { const { P, C: O } = this; this.cT = 0; P.camOverride = (cam, dt) => { this.cT += dt; this.g.gfx.still = 0.15; const k = smooth(0, 4, this.cT); cam.position.set(O.x + 4.7 - 0.5 * k, O.y + 1.5, O.z + 0.9 - 0.7 * k); cam.up.copy(UP); cam.lookAt(_a.set(O.x, O.y + 0.95, O.z)); cam.fov = innerHeight > innerWidth ? 66 : 46; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); }; }
  say(t) { const M_ = this.H; this.camp.bubble({ man: { n: 'Haro', pitch: 0.7 }, pos: M_.pos, m: M_ }, t); }
  // ---- the strip at the top: a bar and the touches for each
  face() { if (this.d) return; const d = this.d = el('div', 'bout'), side = (n, c) => { const s = el('div', c), b = el('i'), u = el('u'); b.append(el('s')); for (let i = 0; i < this.K.to; i++) u.append(el('b')); s.append(el('em', '', n), b, u); d.append(s); return { b: b.firstChild, u: [...u.children] }; }; this.a = side('You', 'l'); const m = el('div', 'm'); m.append(el('strong', '', this.K.n), el('small', '', `First to ${this.K.to}`)); d.append(m); this.z = side('Haro', 'r'); this.w = el('div', 'boutw'); this.camp.dom.append(d, this.w); }
  show() { this.a.b.style.transform = `scaleX(${clamp(this.mine / 100)})`; this.z.b.style.transform = `scaleX(${clamp(this.f.hp / this.f.maxhp)})`; }
  word(t, big, sub) { if (!this.w) return; this.w.textContent = t; if (sub) this.w.append(el('small', '', sub)); this.w.className = 'boutw on' + (big ? ' big' : ''); this.wT = sub ? 2.4 : big ? 1.5 : 1.1; }
  skip() { if (this.st === 'bow') this.fight(); else if (this.st === 'after') this.done(); else if (this.st === 'dark') this.end('off'); }
  tap() { if (this.st === 'bow' && this.lit && this.t > 0.6) this.fight(); else if (this.st === 'after' && this.t > 1.6) this.done(); }
  // ---- and from here on it is yours
  fight() { if (this.st !== 'bow') return; const { camp: c, g, P, H } = this; this.st = 'fight'; this.t = 0; this.lock = 0; c.skip = undefined; P.camOverride = null; P.lock = false; P.em = null; H.em = null; P.ay = Math.PI; P.ap = -0.1; c.bub?.d.remove(); c.bub = null; this.face(); if (!P.bare) { P.armed = true; g.au.play('swap', P.pos); } c.drawnT = 0; this.gl0 = [P.bc.clone(), P.bcHot.clone()]; P.bc.multiplyScalar(0.55); P.bcHot.multiplyScalar(0.6);
    const f = this.f = g.spawn('rival', H.pos.x, H.pos.z, { cls: Old, quiet: true, team: 1, r: this.r, H, B: this }); f.tgt = P; P.tgt = f; c.bossF = f;
    // his body follows the blade, and his cloak follows him
    H.update = (dt) => { H.pos.copy(f.pos); H.vel.copy(f.vel); H.yaw = H.ay = f.yaw; H.F?.copy(f.dir); H.grounded = f.grounded; H.body?.setTranslation({ x: H.pos.x, y: H.pos.y + 0.9, z: H.pos.z }, false); H.fit.sim(dt); H.mantle.update(Math.max(dt, 0.001), H.rig, (x, z) => g.w.H(x, z)); }; H.draw = () => { H.mantle.show(true, true); };
    // only his blade touches you here, and it takes nothing with it
    const own = P.hurt; P.hurt = (d, o = {}) => { if (!this.live || this.still() || o.src !== f) return 0; P.god = false; const h = P.maxhp * 50; P.hp = h; try { return own.call(P, Math.min(d, 24), o); } finally { const lost = h - P.hp; P.hp = P.maxhp; P.dead = false; P.god = true; if (lost > 0.5) this.took(o); } }; this.unhurt = () => { delete P.hurt; if (P.hurt !== own) P.hurt = own; };
    const hud = g.hud; if (hud) { hud.note = (t) => { if (t === 'GONE' || t === 'GHOSTED') this.gone++; this.word(t); }; this.unnote = () => { delete hud.note; }; } this.h0 = P.stats.parries; c.snd.play('horn', this.C); c.snd.wild = 1e9; this.word(this.K.n, 1, this.K.line); const ti = c.app.touch?.on; if (!ti && !boutsOf(c.save).w) c.toast('Walk out of the ring to stop'); }
  // ---- touches
  part(his) { const { P, f } = this; f.breaksOff(his ? 6.5 : 9); f.cool = 1.7; if (his) { f.cool = 2.3 - 0.2 * this.r; f.free = this.g.time + 0.9; } /* a touch, and both of you stand off for a breath */ P.inv = Math.max(P.inv, 0.7); }
  // one opening is worth so much and no more, however fast your hands are. Use all of every one, and his bar is empty a touch early
  fresh() { return this.g.time - (this.hT ?? -9) > (this.f.stagT > 0 && this.f.open > 0 ? 2.2 : 0.9); }
  hit(d, open, o) { const g = this.g, fresh = this.fresh(); if (fresh) this.left_ = this.K.hp * 1.36 / this.K.to; this.left_ -= d; if (!fresh) { if (this.f.hp <= 0.01) this.close(1); return; } this.hT = g.time; this.you++; this.a.u[this.you - 1]?.classList.add('on'); this.cheer(1); this.camp.clack(o.at || this.f.center(v3())); g.fx.ring(this.f.center(v3()), UP, 0.3, 1.8, 0.4, 0.3, C.gold, 0.9); if (this.you >= this.K.to || this.f.hp <= 0.01) return this.close(1); g.after(0.02, () => { if (this.live) this.word(this.you === this.K.to - 1 ? 'ONE MORE' : 'YOUR TOUCH', 1); }); if (!open) this.part(); else g.after(1.5, () => { if (this.live && !this.f.atk) this.part(); }); }
  took(o) { const g = this.g; if (g.time - (this.tT ?? -9) < 0.7) return; this.tT = g.time; this.him++; if (o.red) this.reds++; this.mine -= o.red ? 26 : 18; this.z.u[this.him - 1]?.classList.add('on'); this.camp.clack(o.at || this.P.center(v3())); this.cheer(-1); if (this.him >= this.K.to || this.mine <= 0) return this.close(0); g.after(0.02, () => { if (this.live) { this.word('HIS TOUCH', 1); this.part(1); } }); }
  cheer(k) { const c = this.camp, g = this.g; if (k > 0) c.snd.play('cheer', this.C); for (const q of this.crowd) { if (rnd(1) < (k > 0 ? 0.7 : 0.25)) g.after(rnd(0, 0.35), () => { if (this.over || !q.act?.must) return; q.still = 'cheer'; g.after(rnd(1, 1.7), () => { q.still = null; }); }); else if (k < 0 && rnd(1) < 0.3) c.snd.murmur(q.pos, q.man.pitch, 0.6, q.man); q.lookT = 2; } }
  // ---- decided
  close(won) { if (this.st !== 'fight') return; const { camp: c, g, P, H } = this; this.won = won; this.turned = P.stats.parries - this.h0; this.unfight(); this.st = 'after'; this.t = 0; this.lock = 1; P.lock = true; P.act = null; P.armed = false; g.slowT = Math.max(g.slowT || 0, 0.5); this.word(won ? 'YOURS' : 'HIS', 1); c.snd.wild = 0; c.snd.play(won ? 'cheer' : 'horn', this.C); this.cheer(1); this.settle(won); this.cT = 0; this.show(); g.after(1.4, () => this.d?.classList.add('out'));
    // two steps apart, and then the bow
    const from = g.gfx.cam.position.clone(), l0 = v3(); g.gfx.cam.getWorldDirection(l0).multiplyScalar(4).add(from); const n = _a.subVectors(H.pos, P.pos).setY(0); if (n.length() < 0.2) n.set(0, 0, -1); n.normalize(); const X = v3(-n.z, 0, n.x), D = n.clone(); if (X.dot(_b.subVectors(from, P.pos)) < 0) X.negate(); H.at = () => P.center(v3()); H.goal = null; P.ay = Math.atan2(n.x, n.z); if (P.pos.distanceTo(H.pos) < 2.6) H.go(v3(P.pos.x + n.x * 3, 0, P.pos.z + n.z * 3), 0.4); g.after(1.0, () => { if (this.over) return; H.armed = false; startEmote(H, 'bow', 1); startEmote(P, 'bow', 1); }); g.after(1.9, () => { if (!this.over) this.say(this.line); });
    P.camOverride = (cam, dt) => { this.cT += dt; g.gfx.still = 0.15; const k = smooth(0.1, 1.3, this.cT), e = smooth(2, 3.4, this.cT), hp = H.pos, m = _c.lerpVectors(P.pos, hp, 0.5 + 0.38 * e); _a.copy(m).addScaledVector(X, 3.9 - 1.5 * e).addScaledVector(D, -2.3 * e); _a.y = m.y + 1.45 + 0.1 * e; const y = g.w.H(_a.x, _a.z) + 0.4; if (_a.y < y) _a.y = y; cam.position.lerpVectors(from, _a, k); cam.up.copy(UP); cam.lookAt(_b.lerpVectors(l0, _d.copy(m).setY(m.y + 1.0 + 0.35 * e), k)); cam.fov = innerHeight > innerWidth ? 62 : 46; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); }; }
  // what it was worth, and what he has to say about it
  settle(won) { const c = this.camp, s = c.save, B = boutsOf(s), up = won && B.r === this.r && !B.done; B.day = s.pack?.day ?? 1; B.how = won ? 'won' : 'lost'; B.at = taleOf(s).hunts || 0; B[won ? 'w' : 'l']++; const near = Math.abs(this.you - this.him) < 2, L = SAY, n = B.w + B.l; let t; if (won) t = this.P.bare ? L.fists : !this.him ? L.clean : this.turned >= this.K.to ? L.turned : near ? L.close : this.met > 8 ? L.mash : this.gone > 2 ? L.feet : L.won[n % 2]; else t = this.reds > 1 ? L.red : !this.turned ? L.none : near ? L.near : L.lost[n % 2]; if (up) { t = L.up[this.r]; s.echo += this.K.pay; this.up = this.K.pay; if (this.r === 3) B.done = 1; else B.r++; B.stones = Math.max(B.stones || 0, this.r + 1); tell(s, WROTE[this.r], 'won'); } this.line = t; c.app.saveNow(); }
  // ---- every frame
  update(dt) { const { camp: c, g, P, H } = this; if (this.over) return; this.t += dt; this.wT -= dt; if (this.wT <= 0 && this.w) this.w.classList.remove('on'); if (c.app.net || c.st !== 'home' || c.stage || c.busyScene !== this) return this.end('off'); if (this.st === 'dark') { if (this.t > 6) this.end('off'); return; }
    if (this.st === 'bow') { if (!this.lit) { this.dark += dt; if (c.app.fade < 0.5 || this.dark > 6) this.bows(); return; } if (this.t > 4.6) this.fight(); return; }
    if (this.st === 'after') { if (this.up && this.t > 3) { c.snd.play('coin', P.pos); c.snd.play('stone', c.place.ring); c.toast(`${this.up} echoes, and a stone by the ring`); this.up = 0; } if (this.t > 6.4) this.done(); return; }
    c.drawnT = 0; const f = this.f; this.show(); if (P.br < P.maxbr) P.br = Math.max(0, P.br - 30 * dt); /* the wind at home is free. In here it is not */ if (!P.bare && !P.armed && !P.thrown) P.armed = true;
    const d = Math.hypot(P.pos.x - this.C.x, P.pos.z - this.C.z); if (c.sat || P.mount || !g.fighters.includes(f) && !f.fresh_) return this.end('off'); this.d.classList.toggle('edge', d > 5.4); if (d > 7.2 || P.pos.y > this.C.y + 9) return this.end('left'); if (c.menu || c.app.hold) P.act = null; /* the page looks you in the face, and that is where he was standing */ if (c.menu && !this.was) { this.was = f.pos.clone(); const x = P.pos.x - P.F.x * 3.4, z = P.pos.z - P.F.z * 3.4; f.pos.set(x, g.w.H(x, z), z); H.mantle.reset(); } else if (this.was && !c.menu) { f.pos.copy(this.was); this.was = null; H.mantle.reset(); } }
  // his body is his own again
  unfight() { const { P, H, f, g } = this; if (!f || f.off_) return; f.off_ = 1; f.dead = true; g.dropToken(f); f.hitBy?.clear?.(); H.pos.copy(f.pos); H.pos.y = g.w.H(H.pos.x, H.pos.z); H.yaw = H.ay = f.yaw; H.vel.set(0, 0, 0); H.grounded = true; H.act = null; H.stag = 0; H.lvl = H.pos.y; delete H.update; delete H.draw; H.body?.setTranslation({ x: H.pos.x, y: H.pos.y + 0.9, z: H.pos.z }, false); if (P.tgt === f) P.tgt = null; if (P.lk === f) P.lk = null; if (P.held === f) P.held = null; this.camp.bossF = null; P.duelF = null; this.unhurt?.(); this.unnote?.(); if (this.gl0) { P.bc.copy(this.gl0[0]); P.bcHot.copy(this.gl0[1]); } P.god = true; P.hp = P.maxhp; P.dead = false; P.stag = 0; g.app.gfx.fin.uHurt.value = 0; g.hazards = g.hazards.filter(h => h !== f.go?.at); this.camp.snd.wild = 0; }
  done() { if (this.st === 'after') this.end(this.won ? 'won' : 'lost'); }
  end(how) { if (this.over) return; this.over = 1; const { camp: c, P, H, g } = this; this.unfight(); this.d?.remove(); this.w?.remove(); P.lock = false; if (this.st !== 'dark') { P.camOverride = null; P.armed = false; } if (c.busyScene === this) c.busyScene = null; c.skip = undefined; if (this.W && this.W.lieT > 1e6) this.W.lieT = 1.5; const l = this.crowd; const free = () => { for (const q of l) { q.still = null; if (q.act?.must && (q.act.k === 'look' || q.act.spot?.ring)) q.free(); } }; if (c.dead) return free(); if (how === 'left' || how === 'off') free(); else g.after(3, free); if (how === 'left') { const B = boutsOf(c.save); this.say(SAY.left[(B.w + B.l + (B.out = (B.out || 0) + 1)) % 2]); H.at = () => P.center(v3()); } c.bout = this.st === 'dark' ? null : new Home(c); }
}

// ---------------------------------------------------------------- and back to his husks. He walks, and he is never lost on the way
class Home { constructor(camp) { this.c = camp; this.t = 0; this.w = 0; const s = camp.spots.find(q => q.id === 'teach'); this.s = s; const Y = camp.yard_; this.way = [v3(8, 0, 19), v3(-12, 0, 17), Y.clone()]; }
  tick(dt) { const c = this.c, H = c.master, Y = c.yard_; if (c.fire_) { c.bout = null; return; } if (this.t > 3) H.armed = true; this.t += dt; this.s?.p.copy(H.pos).setY(H.pos.y + 2.15); if (c.asked && c.askEl?.haro) { H.goal = null; return; } if (this.t < 3.5) return; const P = c.P; if (P.pos.distanceTo(H.pos) < 2.6 && !H.goal && this.t < 12) { H.at = () => P.center(v3()); return; }
    const w = this.way[0]; if (!w || Math.hypot(H.pos.x - Y.x, H.pos.z - Y.z) < 1.3) { c.bout = null; H.goal = null; return; } if (Math.hypot(H.pos.x - w.x, H.pos.z - w.z) < 1.3) { this.way.shift(); return; } if (!H.goal) H.go(w, 0.55); this.st = (this.st || 0) + dt; if (this.st > 1.5) { this.st = 0; const m = this.o ? this.o.distanceTo(H.pos) : 9; (this.o ||= v3()).copy(H.pos); if (m < 0.5) this.w++; }
    if ((this.w > 1 || this.t > 50) && (!c.g.gfx.cull(H.pos.x, H.pos.y + 1, H.pos.z, 2) || this.t > 70)) { H.goal = null; H.pos.set(Y.x, c.g.w.H(Y.x, Y.z), Y.z); H.lvl = H.pos.y; H.vel.set(0, 0, 0); H.body?.setTranslation({ x: Y.x, y: H.pos.y + 0.9, z: Y.z }, false); H.mantle.reset(); H.rig.first = true; c.bout = null; } } }

// ---------------------------------------------------------------- asking
const CSS = `#camp .bout{position:absolute;left:50%;top:max(16px,env(safe-area-inset-top));transform:translateX(-50%);display:flex;gap:18px;align-items:flex-start;font:600 16px 'Alegreya Sans',sans-serif;color:#fff6e4;text-shadow:0 0 2px #1b1114,0 1px 5px #000c;pointer-events:none;transition:opacity .3s}#camp .bout>div{display:flex;flex-direction:column;gap:5px}#camp .bout .m{align-items:center;min-width:96px;line-height:1.1;white-space:nowrap}#camp .bout .m strong{font:600 17px 'Alegreya Sans',sans-serif}#camp .bout .m small{font-size:14px;font-weight:500}#camp .bout .r{align-items:flex-end}#camp .bout em{font-style:normal;line-height:1}#camp .bout i{display:block;width:min(24vw,210px);height:7px;background:#1b1114b8;clip-path:polygon(3px 0,100% 0,calc(100% - 3px) 100%,0 100%)}#camp .bout i s{display:block;height:100%;background:#ffd890;transform-origin:0 0}#camp .bout .r i s{background:#ff9a5a;transform-origin:100% 0}#camp .bout u{display:flex;gap:6px;text-decoration:none}#camp .bout u b{width:9px;height:9px;rotate:45deg;border:1.5px solid #fff6e4;box-sizing:border-box;background:#1b1114a0}#camp .bout u b.on{background:#ffd890;border-color:#ffd890;box-shadow:0 0 8px #ffd890}#camp .bout .r u b.on{background:#ff9a5a;border-color:#ff9a5a;box-shadow:0 0 8px #ff9a5a}#camp .bout.edge{opacity:.45}#camp .bout.out{opacity:0}#camp .boutw{position:absolute;left:0;right:0;top:25%;text-align:center;font:600 22px 'Alegreya Sans',sans-serif;letter-spacing:.06em;color:#fff3da;text-shadow:0 1px 8px #000c;opacity:0;transition:opacity .18s;pointer-events:none}#camp .boutw small{display:block;font-size:18px;font-weight:500;letter-spacing:0;margin-top:2px}#camp .boutw.on{opacity:1}#camp .boutw.big{font-size:32px}@media(max-height:480px){#camp .bout{left:46%}#camp .bout i{width:min(18vw,210px)}}@media(max-width:760px){#camp .bout{gap:10px}#camp .bout .m{min-width:74px}#camp .bout .m strong{font-size:15px}#camp .boutw.big{font-size:26px}}`;
export class Bouts {
  constructor(camp, yard) { this.c = camp; this.t = 0; if (!document.getElementById('boutcss')) { const s = el('style'); s.id = 'boutcss'; s.textContent = CSS; document.head.append(s); } const [x, z] = yard; camp.yard_ = v3(x + 1.2, 0, z + 1.6); camp.g.actors.push({ update: (dt) => { if (camp.dead) return false; this.tick(dt); return true; }, draw: () => this.stones() }); }
  can() { const c = this.c, P = c.P; return !!c.master && !c.app.net && c.st === 'home' && !c.stage && !c.sat && !c.busyScene && !c.fire_ && !c.toBury.length && !P.mount && !P.dead && !(c.bout instanceof Bout) && !heavy(c.save.tale); }
  get r() { return Math.min(3, boutsOf(this.c.save).r); }
  // two words over his head: what the two buttons do
  ask(q, a, b) { const c = this.c, I = c.app.input.keys, d = el('div', 'askr two'); d.haro = 1; c.askEl?.remove(); if (q) d.append(el('i', '', q)); const end = (f) => { c.asked = c.askAt = null; d.remove(); if (c.askEl === d) c.askEl = null; f(); }; for (const [k, t, s] of [[I.use, ...a], [I.shell, ...b]]) { const o = el('span'), u = el('u'); u.append(t, el('small', '', s)); o.append(el('b', '', cue(k)), u); d.append(o); } c.dom.append(d); c.askEl = d; c.asked = [() => end(a[2]), () => end(b[2])]; c.askAt = c.P.pos.clone(); c.to?.classList.remove('on'); }
  get what() { const B = boutsOf(this.c.save), K = RANKS[this.r]; return `${K.n}. First to ${K.to}`; }
  // you walk up to him. true: he has asked which it is to be
  get both() { const s = this.c.save; return this.can() && (!newHere(s) || (s.best?.kills || 0) > 40); }
  offer(learn) { const c = this.c; if (!this.both) return false; this.ask('Haro', ['Learn', 'Ten lessons', learn], ['Duel', this.what, () => this.start()]); c.master.at = () => c.P.center(v3()); return true; }
  start() { const c = this.c; if (!this.can()) return; this.say(SAY.yes[boutsOf(c.save).w % 2]); c.bout = null; new Bout(c, this.r); }
  say(t) { const H = this.c.master; H.say?.(1, t); this.c.bubble({ man: { n: 'Haro', pitch: 0.7 }, pos: H.pos, m: H }, t); }
  // now and then it is he who asks. Once in a visit, and not the same day twice
  tick(dt) { const c = this.c; this.t += dt; if (c.bout instanceof Home) c.bout.tick(dt); if (this.dared || this.t < 12 || !c.master || c.bout || (this.chk = (this.chk || 0) - dt) > 0) return; this.chk = 0.4; const s = c.save, B = boutsOf(s), day = s.pack?.day ?? 1; if (B.dare === day || c.asked || c.cu || c.app.hold || c.menu || newHere(s) && !((s.best?.kills || 0) > 40) || !this.can()) return; const d = c.P.pos.distanceTo(c.master.pos); if (d > 5.5 || d < 1.5 || c.bub && c.bub.t < c.bub.T) return; if (new Rng(hashStr('dare' + day)).f() > (B.done ? 0.3 : 0.55) || B.w + B.l > 0 && B.at === (s.tale?.hunts || 0)) { this.dared = 1; return; } this.dared = 1; B.dare = day; startEmote(c.master, 'beckon', 1); this.say(SAY.dare[(B.w + B.l + day) % 3]); this.ask('', ['Into the ring', this.what, () => this.start()], ['Not today', 'He will not mind', () => { this.say(SAY.no[(day + B.w) % 3]); startEmote(c.master, 'nod', 1); }]); }
  // the others talk about it, the day it happened
  remark() { const c = this.c, B = c.save.tale?.bout; if (!B?.how || B.day !== (c.save.pack?.day ?? 1) || rnd(1) > 0.5) return null; const l = B.done && B.how === 'won' ? [...FOLK.all, ...FOLK.won] : FOLK[B.how]; this.i = (this.i ?? (rnd(l.length) | 0)) + 1; return l[this.i % l.length]; }
  // one stone on top of the other, by the way in
  stones() { const c = this.c, n = Math.min(4, c.save.tale?.bout?.stones || 0), g = c.g; if (!n || !M.gRock) return; const x = c.place.ring.x + 4.9, z = c.place.ring.z + 4.3; if (Math.hypot(g.gfx.cam.position.x - x, g.gfx.cam.position.z - z) > 70) return; let y = g.w.H(x, z) - 0.02; for (let i = 0; i < n; i++) { const s = [3.7, 3.0, 2.35, 1.7][i], h = s * 0.098; _q.setFromAxisAngle(UP, i * 1.9 + 0.4); _m.compose(_a.set(x + Math.sin(i * 2.3) * 0.03, y + h / 2, z + Math.cos(i * 2.3) * 0.03), _q, _s.set(s, s * 1.15, s)); M.gRock.draw(_m.elements, 0, pal(ROWS[i]), 0, 0, 0); y += h * 1.05; } }
}
