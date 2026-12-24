// One of the Hollow goes down on a knee and waits. What you took out of them is in your hand: you can give it back, or you can keep it.
import { v3, UP, rnd, TAU, damp } from './util.js';
import { C } from './battle.js';
import { css, keyPic, node } from './lessons.js';
import { whisper, taleOf } from './tale.js';
import { cue } from './input.js';
const LEN = 9;
export const asks = (f) => { const a = f.g.app, r = a.run; return !f.g.net && r && f.knee && !f.pled && !f.g.P.dead && !f.g.P.away || !f.g.net && r && !r.single && !r.daily && !f.pled && f.team === 1 && (!f.noFlee || f.hunt) && !f.unsung && !!a.save.rivals?.some(q => q.id === f.rv.id) && !f.g.P.dead && !f.g.P.away && !(f.g.P.pos.distanceTo(f.pos) > 40); };
const ENDS = { 1: { say: '...', a: ['Give it a name', 'It is the only thing it never had'], b: ['Take your hand back', 'A rare verse, to start the next hunt with'], ban: ['IT HAS A NAME NOW', 'It will come when it matters'], note: 'YOUR HAND IS YOUR OWN', he: ['I made that out of your worst night. And you named it.', 'Yes. Put it back where it was. That is what I would have done.'] },
  2: { say: 'We only ever had the one tune between us. Please.', a: ['Give them both back', 'They will not forget it'], b: ['Keep the tune', 'A rare verse, to start the next hunt with'], ban: ['THEY ARE BOTH SINGING', 'They will come when it matters'], note: 'IT IS YOURS NOW', he: ['Two chairs, empty. I had them in tune. Do you know how long that takes?', 'Now you know how a choir begins.'] } };
const WORDS = { needle: 'I had it all worked out. Go on.', anvil: 'Well. That was heavier than I am.', gate: 'You got in. Nobody gets in.', storm: 'Wait. Wait. Let me get my breath.', kestrel: 'I should have stayed up there.' };
const BACK = ['Oh. Oh, that is mine. I had forgotten that it was so low.', 'Say something. No, let me. Let me.', 'It is still warm. You kept it warm.', 'I am going to go and shout at somebody I love.'], KEPT = ['', '', ''];
export function plead(f) {
  const g = f.g, P = g.P, I = g.input; f.pled = 1; f.hp = 1; f.free = g.time + 1e6; f.atk = f.pw = null; f.seq = null; f.tele = 0; f.flee = 0; f.go = null; f.dodge = 0; f.vel.set(0, 0, 0); g.dropToken(f); f.held = false;
  const at = f.pos.clone(); g.slowT = Math.max(g.slowT, 0.9); g.au.play('still', at); g.fx.ring(v3(at.x, at.y + 0.2, at.z), UP, 1, 17, 1.6, 0.8, C.white, 0.7);
  for (const q of g.fighters) if (q !== f && q.team === 1 && !q.dead && !q.T.boss && q.pos.distanceTo(at) < 17) { q.atk = null; q.stagT = Math.max(q.stagT || 0, 2.4); g.dropToken(q); }
  P.inv = Math.max(P.inv, 1.2); css(); const d = node('div', 'les mercy on'); const row = (k, a, b) => { const e = node('div', 'mrow'), ks = node('div', 'ks'); for (const q of k) ks.append(keyPic(g.app, q, g.app.save.slots)); const t = node('div', 'mt'); t.append(node('b', '', a), node('i', '', b)); e.append(ks, t); return e; };
  const E = ENDS[f.knee]; d.append(row(['howl'], ...(E?.a || ['Give the voice back', 'They will not forget it'])), row(['hold', 'attack'], ...(E?.b || ['Keep it for yourself', 'A rare verse, tonight']))); document.body.append(d); d.setAttribute('aria-live', 'polite');
  whisper(f.unsung ? '' : f.rv.n, E ? f.unsung ? 'It kneels the way you kneel.' : E.say : WORDS[f.rv.style] || WORDS.gate); if (g.hud) g.hud.ban = null;
  let t = 0, h = 0, over = 0; g.asking = 1; const drop = () => { g.asking = 0; d.remove(); }, old = g.dispose.bind(g); g.dispose = () => { drop(); old(); };
  g.actors.push({ blow() {}, update(dt) {
    if (over || f.dead) { drop(); return false; } t += dt; d.style.visibility = g.scene ? 'hidden' : ''; f.kneel = damp(f.kneel, 1, 6, dt); f.vel.set(0, 0, 0); if (P.dead || P.away) { drop(); over = 1; f.pled = 0; f.free = 0; f.kneel = 0; f.hp = f.maxhp * 0.2; return false; }
    /* down in front of you, and you look at them */ { const x = f.pos.x - P.pos.x, z = f.pos.z - P.pos.z, l = Math.hypot(x, z) || 1; if (t < 0.9 && l > 3.4) { const n = Math.min(l - 3.4, dt * 44); f.pos.x -= x / l * n; f.pos.z -= z / l * n; g.w.push(f.pos.x, f.pos.z, f.r); f.pos.x = g.w._px; f.pos.z = g.w._pz; f.pos.y = g.w.H(f.pos.x, f.pos.z); } f.yaw = Math.atan2(-x, -z); f.dir.set(Math.sin(f.yaw), 0, Math.cos(f.yaw)); if (t < 1.1) { const e = Math.atan2(x, z) - P.ay; P.ay += Math.atan2(Math.sin(e), Math.cos(e)) * Math.min(1, dt * 7); P.ap += (-0.12 - P.ap) * Math.min(1, dt * 5); } } const c = f.center(v3()); if (Math.random() < dt * 26) { const a = rnd(TAU); g.fx.p(1, c.x + Math.sin(a) * 0.5, c.y + rnd(-0.5, 0.6), c.z + Math.cos(a) * 0.5, (P.pos.x - c.x) * 0.5, 1.4, (P.pos.z - c.z) * 0.5, 0.07, 1, C.white); } g.gfx.light(c, C.gold, 7, 1.2 + Math.sin(t * 4) * 0.4);
    const near = P.pos.distanceTo(f.pos) < 9; h = t > 0.9 && near && I.held('attack') ? h + dt : 0; d.style.setProperty('--h', Math.min(1, h / 0.7)); if (t > 0.7 && I.pressed('howl') || t > LEN) { over = 1; drop(); give(f); return false; } if (h > 0.7) { over = 1; drop(); keep(f); return false; } return true; } });
}
const done = (f) => { f.free = 0; f.rv.dead = true; };
// it goes back where it came from. They get up, and one day you will be glad that they did
export function give(f) {
  const g = f.g, r = g.app.run, T = taleOf(g.app.save), c = f.center(v3()); done(f); T.given = (T.given || 0) + 1; const E = ENDS[f.knee], me = { ...f.rv, scar: f.rv.scar }; if (E) { const N = T.next ||= {}; if (f.unsung) { me.n = 'The Named'; T.named = 1; } (N.pals ||= []).push(me); if (f.pair) N.pals.push({ ...f.pair }); g.after(2.6, () => whisper('The Conductor', E.he[0])); } else (r.pals ||= []).push(me); r.mercy = 'given'; f.gone_ = 1;
  g.au.play('perfect', c); g.au.voice?.('howl', c, 1.1); g.fx.ring(c, UP, 0.4, 13, 2.4, 0.9, C.gold, 1.3); g.fx.glow(c, C.gold, 3, 0.4, 1); g.P.gain?.(20); if (!E) whisper(f.rv.n, BACK[Math.random() * BACK.length | 0]); if (E) { for (let i = 0; i < 3; i++) g.after(i * 0.35, () => { g.fx.ring(c, UP, 1, 40 + i * 18, 6, 1.3, C.gold, 1.4); for (const w of g.wolves) w.howl?.(); }); g.au.sting?.('win'); } g.freed_ = E ? E.ban[0] : f.rv.n.toUpperCase() + ' IS FREE'; g.hud?.banner(g.freed_, 'They will come when it matters'); f.pal = 1; f.team = 0; f.kneel = 0; f.hp = f.maxhp * 0.6; f.stagT = 0;
  // to whoever was counting, they are down. They walk off by themselves
  f.dead = true; g.app.rivalDone?.(f.rv, 'dead', f, 1); g.onFreed?.(f); walkOff(g, f);
}
// and if you keep it, it is yours. It fits, too. That is the trouble with it
export function keep(f) {
  const g = f.g, r = g.app.run, T = taleOf(g.app.save), c = f.center(v3()); done(f); T.kept = (T.kept || 0) + 1; const E = ENDS[f.knee]; if (E) { (T.next ||= {}).gift = 'rare'; g.after(2.6, () => whisper('The Conductor', E.he[1])); } else r.gift = 'rare'; r.mercy = 'kept'; g.fx.line([c, g.P.center(v3())], 0.2, C.violet, 1); g.au.play('struck', c); f.kneel = 0; f.noAsk = 1; f.hp = 0; f.die({ dir: g.P.FF.clone(), src: g.P, kind: 'blade' }); g.hud?.note(E ? E.note : 'IT IS YOURS NOW'); void KEPT;
}
// the body gets up and goes, and is nobody's business any more
function walkOff(g, f) { const at = f.pos.clone(), a = Math.atan2(at.x - g.P.pos.x, at.z - g.P.pos.z), b = f; let t = 0; g.actors.push({ blow() {}, update(dt) { t += dt; b.age_ = t; if (t > 1.1) { b.pos.x += Math.sin(a) * dt * 4.6; b.pos.z += Math.cos(a) * dt * 4.6; b.pos.y = g.w.H(b.pos.x, b.pos.z); b.vel.set(Math.sin(a) * 4.6, 0, Math.cos(a) * 4.6); b.yaw = a; b.dir.set(Math.sin(a), 0, Math.cos(a)); } else b.vel.set(0, 0, 0); b.armedR = false; b.pose(dt); if (t > 6) { b.dispose(); return false; } return true; }, draw() { b.draw?.(); } }); }
// where it matters: somebody you let go is standing on the ridge
export function palIn(m) {
  const g = m.g, r = g.app.run; if (g.net || !r?.pals?.length || r.single) return; const v = r.pals[0]; let t = -13, f = null;
  g.actors.push({ blow() {}, update(dt) { if (m.done || m.over) { if (f && !f.dead) { f.gone_ = 1; } return false; } if (g.scene || g.P.away || g.P.dead) return true; t += dt; if (t < 0) return true;
    if (!f) { r.pals.shift(); const P = g.P, a = P.ay + 2.4, x = P.pos.x + Math.sin(a) * 9, z = P.pos.z + Math.cos(a) * 9; g.w.push(x, z, 1); f = g.spawn('rival', g.w._px, g.w._pz, { rv: { ...v, id: 'pal' + v.id }, team: 0, quiet: true }); f.noFlee = 1; f.pal = 1; f.maxhp = f.hp = f.maxhp * 2.4; f.dmg *= 2.6; f.star = false; g.fx.puff(f.pos, 18, g.dust, 1.2, 8); g.au.play('horn', f.pos, 1); g.hud?.banner(v.n.toUpperCase() + ' CAME BACK', 'You gave them their voice. This is them using it'); g.app.keepRun?.(); return true; }
    return !f.dead; } });
}
void cue;
