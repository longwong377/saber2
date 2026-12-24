// Haro at the fire. He tells it when he has seen you go out often enough, and whether or not you have won anything.
// First how he knew the one in the crown. Later, up on the lookout, what the two of them heard. He keeps the name back until you have seen the face.
import { v3, M4, Q4, lerp, damp, smooth, rnd, hex, UP } from './util.js';
import { M } from './models.js';
import { pal, palette } from './gfx.js';
import { taleOf, whisper, hush } from './tale.js';
import { tell, campOf } from './camplife.js';
const _a = v3(), _b = v3(), _f = v3(), _r = v3(), _m = new M4(), _q = new Q4(), _s = v3(), KEY = hex(0xffc890), WARM = hex(0xffd890).multiplyScalar(1.5), ZF = v3(0, 0, 1);
/** 1: how he knew him. 2: what called. 0: nothing yet */
export const due = (s) => { const T = taleOf(s), n = T.hunts || 0, k = T.tries || 0, f = T.fire || 0; if (T.act === 0 && !f) return n >= 8 || k >= 2 ? 1 : 0; if (f < 2 && T.fireN !== n && (T.act === 0 ? n >= 14 || k >= 5 : T.act === 1 && (T.heard.old || 0) >= 5)) return 2; return 0; };

// ---- what is in his hand
function pipeAt(H) { const J = H.rig.J; if (!H.pipe_ || !M.reedpipe) return; const k = H.toMouth || 0; _f.set(Math.sin(H.yaw), 0, Math.cos(H.yaw)); _r.set(-_f.z, 0, _f.x); _a.copy(J.wR).addScaledVector(_f, 0.05).addScaledVector(UP, lerp(0.05, 0.03, k)); _b.copy(UP).multiplyScalar(lerp(1, -1, k)).addScaledVector(_f, lerp(0.35, 0.75, k)).normalize(); _q.setFromUnitVectors(ZF, _b); _m.compose(_a, _q, _s.setScalar(0.52)); M.reedpipe.draw(_m.elements, 0, palette('oldpipe', [0xb98a52, 0xe0c08a, 0x3a2418, 0x8e2f38], 'wood wood hide cloth'), 0, 0, 0); }
// sitting on a log with one arm: on the knee, held out for you to see, or up to the mouth
function sitter(H) { H.hands_ = (o) => { const k = H.rig.k, show = H.show_ = damp(H.show_ || 0, H.pipe_ && !H.blow_ ? 1 : 0, 5, 1 / 60), blow = H.toMouth = damp(H.toMouth || 0, H.blow_ ? 1 : 0, 6, 1 / 60), t = H.g.time, s = Math.sin(t * 2.7) * (H.talk_ > 0 ? 1 : 0); H.talk_ = Math.max(0, (H.talk_ || 0) - 1 / 60); _f.set(Math.sin(H.yaw), 0, Math.cos(H.yaw)); _r.set(-_f.z, 0, _f.x); _a.copy(H.pos).addScaledVector(UP, 1.28 * k); const h = (H.hr_ ||= v3()); h.copy(_a).addScaledVector(_r, lerp(0.2 + 0.05 * s, 0.13, show)).addScaledVector(UP, lerp(-0.34 + 0.09 * Math.max(0, s), -0.19 + 0.02 * s, show)).addScaledVector(_f, lerp(0.34, 0.37, show)); _b.copy(_a).addScaledVector(_r, 0.03).addScaledVector(UP, 0.13).addScaledVector(_f, 0.25); h.lerp(_b, blow); o.handR = h; o.gripR.copy(_f); o.chestPitch = 0.16 + 0.03 * s - 0.05 * blow + (H.sigh_ || 0); o.chestRoll = 0.03 * s; o.crouch = 0; if (H.fit) { H.fit.openR = !(H.pipe_) && H.talk_ > 0; H.fit.openL = false; } }; }
const mount = (g, H, s) => { const y = g.w.H(s.x, s.z), yaw = Math.atan2(s.look.x - s.x, s.look.z - s.z); H.goal = null; H.em = null; H.mount = { seat: v3(s.x, y + s.h - 0.86, s.z), pos: v3(s.x, y, s.z), vel: v3(), yaw, log: 1, grounded: true, jump() {} }; H.pos.copy(H.mount.seat); H.yaw = yaw; H.armed = false; H.mantle.reset(); H.rig.first = true; };

// ---- the words. Eyes are where the camera goes: his face, his hand, the two of you, you, the fire with everyone round it, the wolf above
const ONE = (S) => [
  { T: 1.5, eye: 'all' },
  { say: 'You keep going out there, and you keep coming home. I knew somebody who only did the first half.', eye: 'face' },
  { say: 'This was his. It wants two hands. I have been managing.', eye: 'hand', do: () => { S.H.pipe_ = 1; } },
  { say: 'Nine of us up on the pass, and a goat, and him with this every night. The goat used to leave.', eye: 'two' },
  { say: 'He had the best hands I ever taught. I told him so once. It should have been twice, or never.', eye: 'near' },
  { say: 'Then one winter he put it down and asked us all to hush. He asked very nicely. He is still asking.', eye: 'wolf' },
  { by: '', say: 'You ask what he was called.', eye: 'you' },
  { say: 'No. You go and take the crown off him, and tell me who is under it. I would like to be wrong.', eye: 'face' },
  { T: 3.4, eye: 'wolf', do: () => { S.H.blow_ = 1; S.g.after(0.7, () => S.note()); } },
  { say: 'There. The goat would have left.', eye: 'two', do: () => { S.H.blow_ = 0; } },
  { T: 1.2, eye: 'all' }];
const TWO = (S, seen) => [
  { T: 1.5, eye: 'all' },
  { say: seen ? 'You have seen his face now. So you had better have the rest of it.' : 'I told you half of it, last time. I usually do.', eye: 'face' },
  { say: 'It was up there. Him and me, one wolf between us, and snow to the knee. And something called. From under it.', eye: 'two' },
  { say: 'I have told that to a lot of people with a bear in it. There was no bear.', eye: 'near' },
  { say: 'It was not angry. It sounded like somebody who has been left outside, and does not like to knock.', eye: 'wolf' },
  { say: 'So we held our breath. The wolf wanted to answer it. I had my hand over its mouth. I had both of them, then.', eye: 'two' },
  { say: 'I went home. He went back up to sit with it. Only until it settled, he said.', eye: 'face' },
  { T: 3.6, eye: 'wolf', do: () => S.call() },
  { by: '', say: 'Your wolf looks north. So does everybody.', eye: 'you' },
  { say: 'If you ever hear it, do not hold your breath. That is all I have. Go to bed.', eye: 'near' },
  { T: 1.2, eye: 'all' }];

class Told {
  constructor(camp, H, n, a, b) { camp.told_ = this; const g = this.g = camp.g, T = taleOf(camp.save); this.camp = camp; this.H = H; this.n = n; this.t = 0; this.i = -1; this.T = 0; this.h0 = camp.hr; this.all = 0; T.fire = n; T.more = 0; T.fireN = T.hunts || 0; (T.day ||= {}).old = camp.save.pack.day; camp.app.saveNow();
    if (camp.sat !== b) { if (b.by && b.by !== camp.P) b.by.free?.(); if (camp.sat?.by === camp.P) camp.sat.by = null; camp.sitDown(b); } const P = this.P = camp.P; P.lock = true; if (g.hud) g.hud.ban = null; camp.bub?.d.remove(); camp.bub = null; camp.cu = null; const F = this.F = v3(Math.sin(H.mount.yaw), 0, Math.cos(H.mount.yaw)); this.X = v3(b.x - a.x, 0, b.z - a.z).normalize(); this.hp = v3(a.x, g.w.H(a.x, a.z), a.z); this.pp = v3(b.x, g.w.H(b.x, b.z), b.z); this.y = Math.max(this.hp.y, this.pp.y); void F;
    this.cp = g.gfx.cam.position.clone(); this.cl = this.cp.clone(); this.fov = 44; this.l = n === 1 ? ONE(this) : TWO(this, T.act > 0); H.at = () => P.center(v3());
    P.camOverride = (cam, dt) => this.shoot(cam, dt); camp.busyScene = { lock: 1, skip: () => this.close(), tap: () => { if (this.t > 0.35) this.next(); }, end() {}, update: (dt) => this.tick(dt), draw: () => pipeAt(H) }; this.next(); }
  next() { const b = this.l[++this.i]; if (!b) return this.close(); this.t = 0; b.do?.(); if (b.say) { const who = b.by ?? 'Haro'; this.T = whisper(who, b.say, 1) + 0.6; if (who) { this.H.say(0.75, b.say.length); this.H.talk_ = this.T - 1; } } else { hush(); this.T = b.T; } this.frame(b.eye); }
  frame(e) { const { F, X, hp, pp } = this, mid = v3().lerpVectors(hp, pp, 0.5), at = (p, f, x, y) => v3(p.x + F.x * f + X.x * x, this.y + y, p.z + F.z * f + X.z * x), w = v3(-18, 13, -60), back = F.z > 0 ? 1 : 0; let p, l, v; // X runs from him to you, F out in front of you both
    if (e === 'face') { p = at(hp, 1.5, 0.75, 1.16); l = at(hp, 0, 0.1, 1.1); v = 34; } else if (e === 'near') { p = at(hp, 1.15, 0.35, 1.1); l = at(hp, 0, 0.04, 1.13); v = 32; } else if (e === 'hand') { p = at(hp, 1.35, -0.55, 1.12); l = at(hp, 0.3, -0.02, 0.93); v = 31; } else if (e === 'two') { p = at(mid, 2.5, -0.35, 1.2); l = at(mid, 0, 0, 0.98); v = 40; } else if (e === 'you') { p = at(hp, 1.05, -1.2, 1.36); l = at(pp, 0.05, -0.05, 1.08); v = 29; /* a cloak thins out under two metres from the eye */ } else if (e === 'wolf') { const d = v3(w.x - mid.x, 0, w.z - mid.z).normalize(); p = back ? mid.clone().addScaledVector(d, -3.9).setY(this.y + 0.95) : mid.clone().addScaledVector(d, -4).setY(this.y + 0.95); l = mid.clone().addScaledVector(d, 9).setY(this.y + 2.7); v = 50; } else { p = at(mid, 4.7, 1.1, 1.55); l = at(mid, 0, -0.2, 1.25); v = 44; }
    this.want = [p, l, v]; this.snap = 1; }
  shoot(cam, dt) { if (!this.want) return; const g = this.g; g.gfx.still = 0.15; const [p, l, v] = this.want, k = this.snap ? 1 : 1 - Math.exp(-1.5 * dt); if (this.snap) { this.snap = 0; this.push = 0; } this.push += dt; this.cp.lerp(p, k); this.cl.lerp(l, k); _a.subVectors(this.cl, this.cp).normalize(); cam.position.copy(this.cp).addScaledVector(_a, Math.min(0.35, this.push * 0.035)); const y = g.w.H(cam.position.x, cam.position.z) + 0.3; if (cam.position.y < y) cam.position.y = y; cam.up.copy(UP); cam.lookAt(this.cl); cam.fov = v * (innerHeight > innerWidth ? 1.35 : 1); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); for (const q of [this.hp, this.pp]) { _b.copy(q).addScaledVector(this.F, 1.3); _b.y = this.y + 1.5; g.gfx.light(_b, KEY, 3.4, 0.5); } }
  // everybody within reach of it looks round, and so does what they live in
  turn() { const c = this.camp, W = c.place.wolf; for (const f of c.folk) if (f.pos.distanceTo(this.hp) < 26 && !f.lying) { f.lookT = 4; f.ack = 0; } W.ear = 1; W.bT = 6; W.blink = 0.1; for (const w of this.g.wolves) if (w.pos.distanceTo(this.hp) < 12) { w.ear = 1; } }
  note() { const c = this.camp, p = this.H.pos.clone(); p.y += 1.3; c.snd.hum(p, [[69, 1], [67, 5]], 1.25); this.turn(); for (let i = 0; i < 7; i++) this.g.fx.p(1, p.x + rnd(-0.1, 0.1), p.y, p.z + rnd(-0.1, 0.1), rnd(-0.25, 0.25), rnd(0.3, 0.7), rnd(-0.25, 0.25), 0.07, rnd(1, 1.8), WARM); }
  call() { const c = this.camp; c.snd.quiet = 5; this.g.after(0.5, () => { if (c.dead) return; c.snd.play('lull', v3(-9, 6, -30), 0.5); this.turn(); }); }
  tick(dt) { this.t += dt; this.all += dt; const c = this.camp; if (this.all > 1) c.skip ??= 0; if (this.h0 < 3) c.setHour(this.h0, 3, smooth(0, 9, this.all)); if (this.t > this.T) this.next(); }
  close() { if (this.over) return; this.over = 1; hush(); const c = this.camp, H = this.H, P = this.P, s = c.save; H.pipe_ = this.n === 1 ? 1 : 0; H.blow_ = 0; H.talk_ = 0; if (this.h0 < 3) { c.setHour(3); campOf(s).hr = 3; } P.lock = false; P.camOverride = null; c.busyScene = null; c.skip = undefined; c.satT = 0; tell(s, this.n === 1 ? 'Haro sat with me. He taught the one in the crown. He has kept his pipe, and he cannot play it.' : 'Haro told me the rest. Something called to the two of them out of the snow, and they held their breath.', 'won'); c.app.saveNow(); }
}

// he comes over and sits, and waits for you to come by
export function stories(camp) {
  const s = camp.save, n = camp.app.net ? 0 : due(s); if (!n) return; const g = camp.g, P = camp.P; let H = null, a = null, b = null, called = 0, t = 0, left = 0, S = null, spot = null;
  const busy = () => camp.st !== 'home' || camp.busyScene || camp.stage || camp.app.hold || camp.toBury?.length || camp.shown?.length || camp.tour && !camp.tour.off;
  const sit = () => { const l = camp.place.seats.filter(q => (n === 1 ? q.fire : q.view) && q.h > 0.3); let pair = null, w = 1e9; for (const p of l) for (const q of l) { if (p === q || Math.hypot(p.x - q.x, p.z - q.z) > 1.5) continue; const v = (camp.sat === q ? -50 : 0) + (camp.sat === p ? 90 : 0) + Math.hypot(p.x + 3, p.z + 3) + (p.x > q.x ? 0.5 : 0); if (v < w) { w = v; pair = [p, q]; } } if (!pair) return 0; [a, b] = pair; for (const q of pair) { if (q.by && q.by !== P) q.by.free?.(); } a.by = H; if (!b.by) b.by = H; mount(g, H, a); sitter(H); return 1; };
  const start = () => { if (busy() || S) return; if (b.by === H) b.by = null; S = new Told(camp, H, n, a, b); };
  camp.fire_ = () => {}; // the yard leaves him alone
  g.actors.push({ update: (dt) => { if (camp.dead) return false; H ||= camp.master; if (!H) return true; if (!a) { if (!sit()) { camp.fire_ = null; return false; } const q = camp.spots.find(q => q.id === 'teach'); if (q) q.show = () => !camp.fire_; const p = v3(a.x, H.pos.y + 2.0, a.z); spot = { id: 'told', p, r: 2.6, word: 'Sit with him', use: start, show: () => !S }; camp.spots.push(spot); H.at = () => (P.pos.distanceTo(H.pos) < 16 ? P.center(v3()) : v3(a.look.x, H.pos.y + 1.2, a.look.z)); }
      if (S) { if (!S.over) return true; left += dt; if (left > 25 || P.pos.distanceTo(H.pos) > 7) { H.mount = null; H.hands_ = null; H.pipe_ = 0; const y = g.w.H(a.x, a.z); H.pos.set(a.x + S.F.x * 0.7, y + 0.05, a.z + S.F.z * 0.7); H.vel.set(0, 0, 0); H.lvl = H.pos.y; H.grounded = true; H.body.setTranslation({ x: H.pos.x, y: H.pos.y + 0.9, z: H.pos.z }, false); H.rig.first = true; if (a.by === H) a.by = null; camp.fire_ = null; return false; } return true; }
      if (busy() || camp.bub || camp.cu) return true; const d = P.pos.distanceTo(H.pos), on = camp.sat && d < 2.5; t += dt; if (t > (on ? 2.2 : 0.4) && !called && d < 13) { called = 1; t = 0; camp.bubble({ man: { n: 'Haro', pitch: 0.7 }, pos: H.pos, m: H }, n === 1 ? 'Wolf. Sit down a minute. It is not about your shoulder.' : 'Wolf. There is room on this log.'); H.say(0.9, 40); } if (called && on && t > 0.6) start(); return true; }, draw: () => { if (H?.pipe_ && !(S && !S.over)) pipeAt(H); } });
}

// ------------------------------------------------ people hold the thing they are talking about
const HOLD = [[/^I kept one back/, ['wBottle', 'wB1', 0.75], 1, ['The jar', 'Goodnight. Leave the door open a bit.']], [/^This bottle\?/, ['wBottle', 'wB5', 1.15]], [/^It was mine, that one/, ['wBottle', 'wB5', 1.15]], [/^I set out a bowl for her/, ['cBowl', 'cStew', 0.95]], [/^She was here!/, ['cBowl', 'cPotR', 0.95]], [/^Two bowls again/, ['cBowl', 'cStew', 0.95]], [/^The bowl was still full/, ['cBowl', 'cStew', 0.95]]];
/** for a line said aloud: what should be in the hand, if anything */
export function holds(camp, f, t) { const q = HOLD.find(q => q[0].test(t)); if (!q || !M[q[1][0]]) return null; const h = { k: [q[1][0], pal(q[1][1]), q[1][2]], glow: q[2] ? 1 : 0, t: 0 }; if (q[3]) camp.g.after(2.4 + t.length * 0.052, () => { if (camp.dead || camp.bub && camp.bub.h !== h && camp.bub.f !== f) return; h.glow = 2.2; camp.snd.hum(_a.copy(f.pos).setY(f.pos.y + 1.2).clone(), [[72, 1], [76, 1], [74, 3]], 1.5); whisper(q[3][0], q[3][1], 1); if (camp.bub?.h === h) { camp.bub.T += 2.6; camp.bub.d.style.visibility = 'hidden'; /* the jar talks now */ } }); return h; }

