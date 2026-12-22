// Battlefield Borz. Everything starts here.
import * as THREE from 'three';
import { v3, clamp, damp, lerp, smooth, Rng, hashStr, rnd, UP } from './util.js';
import { Gfx, G } from './gfx.js';
import { M, buildModels, makePalettes } from './models.js';
import { Phys } from './physics.js';
import { Fx } from './fx.js';
import { Audio } from './audio.js';
import { Input } from './input.js';
import { Hud } from './hud.js';
import { UI, el } from './ui.js';
import { Battle } from './battle.js';
import { Player, FORM_KEYS } from './player.js';
import { Wolf, Giant } from './beasts.js';
import { Field, paths, scale, OMENS, DIFFS } from './modes.js';
import { CALLS } from './calls.js';
import { learn, offer, refit, REL, V } from './verses.js';
import { T_KEYS, THEATRES } from './theatres.js';
import { load, store } from './save.js';
import { Net } from './net.js';

const Q = new URLSearchParams(location.search); const TEST = Q.has('test'); const $ = (s) => document.querySelector(s);
class App {
  constructor() { this.now = 0; this.fps = 60; this.save = load(); this.set = this.save.set; this.logo = $('#logo').src; this.g = null; this.run = null; this.net = null; this.paused = false; this.state = 'boot'; this.fade = 1; this.fadeT = 0; }
  sound(n) { this.au.start(); this.au.play(n); }
  saveNow() { store(this.save); }
  today() { return new Date().toISOString().slice(0, 10); }
  async boot() {
    const bar = $('#load i'); this.gfx = new Gfx($('#view')); if (TEST) this.gfx.auto = false; makePalettes(); this.au = new Audio(); this.fx = new Fx(this.gfx); this.input = new Input($('#view'), this.save.keys); this.hud = new Hud(this, $('#hud')); this.ui = new UI(this, $('#ui')); for (const k of ['quality', 'sens', 'invert', 'master', 'sfx', 'music']) this.applySet(k); addEventListener('resize', () => this.size()); this.size();
    for (const f of ["600 20px 'Reem Kufi'", "700 20px 'Reem Kufi'", "700 20px 'Alegreya Sans'"]) document.fonts.load(f).catch(() => {});
    await Promise.all([Phys.load(), buildModels(this.gfx, (p) => { bar.style.transform = `scaleX(${p})`; })]);
    // sound may only begin after a touch; begin it on the first one, wherever it lands
    const go = () => this.au.start(); addEventListener('pointerdown', go); addEventListener('keydown', go);
    document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement && this.state === 'field' && !this.paused && !this.hold && !TEST) this.pause(); });
    document.addEventListener('visibilitychange', () => { if (document.hidden && this.state === 'field' && !this.paused && !this.net) this.pause(); });
    addEventListener('beforeunload', () => this.net?.close());
    this.toMenu(true); $('#load').classList.add('gone'); setTimeout(() => $('#load').remove(), 900); this.last = performance.now(); const f = (t) => { requestAnimationFrame(f); const dt = Math.min((t - this.last) / 1000, 0.1); this.last = t; if (!window.BORZ_HALT) this.frame(Math.max(dt, 0.001)); }; requestAnimationFrame(f); window.READY = 1; }
  size() { this.gfx.resize(); this.hud.resize(innerWidth, innerHeight, Math.min(devicePixelRatio || 1, 2)); }
  applySet(k) { const s = this.set; if (k === 'quality') { this.gfx.auto = s.quality === 'auto' && !TEST; this.gfx.setQuality(s.quality === 'auto' ? 'high' : s.quality); } if (k === 'sens') this.input.sens = 0.0022 * s.sens; if (k === 'invert') this.input.invert = s.invert; if (['master', 'sfx', 'music'].includes(k)) this.au.setVol(k, s[k]); if (k === 'hud') this.size(); }
  dress() { const p = this.g?.P; if (p) { p.dress(this.save.look); if (p.form !== this.save.look.form && this.state === 'menu') p.setForm(this.save.look.form); const w = this.g.wolves[0]; if (w) { const n = new Wolf(this.g, p); n.pos.copy(w.pos); n.yaw = w.yaw; this.g.wolves[0] = n; } } }

  // ------------------------------------------------ the clock
  frame(dt) {
    this.now += dt; this.fps = damp(this.fps, 1 / dt, 2, dt); const I = this.input, g = this.g; I.on = this.state === 'field' && !this.paused && !this.hold; I.frame(dt);
    if (this.state === 'field' && g) { if (I.pressed('pause')) this.pause(); else this.hands(dt); }
    if (this.gfx.auto) { if (this.gfx.scale <= 0.52 && this.gfx.ms > 23) { this.slowN = (this.slowN || 0) + dt; if (this.slowN > 4) { this.slowN = 0; const o = ['high', 'medium', 'low'], q = o[o.indexOf(this.gfx.quality) + 1]; if (q) this.gfx.setQuality(q); } } else this.slowN = 0; }
    if (g) { this.gfx.beginFrame(); const run = !this.paused || (this.net && this.state === 'field'); if (run) { if (this.state === 'menu') this.idle(dt); g.update(dt); } for (const k in M) M[k].begin(); g.draw(run ? dt : 0); this.fx.update(run ? dt * (g.stop > 0 ? 0.06 : g.slow) : 0, (x, z) => g.w.surf(x, z)); for (const k in M) M[k].end(); const F = this.gfx.fin; F.uHurt.value = Math.max(g.P && g.P.hp < g.P.maxhp * 0.28 && !g.P.dead && this.state === 'field' ? 0.25 + 0.1 * Math.sin(this.now * 5) : 0, F.uHurt.value - dt * 1.6); F.uKick.value = Math.max(0, F.uKick.value - dt * 1.4); F.uSlow.value = damp(F.uSlow.value, g.slow < 0.8 ? 1 : 0, 7, dt); F.uBars.value = damp(F.uBars.value, g.P?.away ? 1 : 0, 4, dt); this.fade = this.fade < this.fadeT ? Math.min(this.fadeT, this.fade + dt * 3.2) : Math.max(this.fadeT, this.fade - dt * 1.6); F.uFade.value = this.fade; this.gfx.render(run ? dt : 0.0001); const c = this.gfx.cam, e = c.matrixWorld.elements; Object.assign(this.au.ear, { x: c.position.x, y: c.position.y, z: c.position.z, rx: e[0], rz: e[2] }); this.au.update(dt, this.state === 'menu' ? 0.18 : this.paused ? 0.05 : Math.max(0.1, g.combat ?? 0.2), run ? g.slow : 1); this.hud.show = this.state === 'field' && !this.uiUp(); this.hud.draw(g, dt); }
    I.end(); }
  uiUp() { return !!this.ui.cur; }
  hands(dt) { const g = this.g, I = this.input, P = g.P, m = g.mode; if (!P || !m) return; const W = this.hud.wheel; if (P.freeB) P.br = P.maxbr; if (I.pressed('calls') && !g.pvp) { if (m.obj === 'sandbox') { this.paused = true; I.unlock(); this.ui.toybox(); return; } if (!P.dead && !P.away) { this.hud.wheel = { items: CALLS, sel: -1, x: 0, y: 0 }; this.au.play('ui'); } } if (W) { W.x = clamp(W.x + I.dx, -90, 90); W.y = clamp(W.y + I.dy, -90, 90); I.dx = I.dy = 0; g.slowT = Math.max(g.slowT, 0.05); if (Math.hypot(W.x, W.y) > 22) { const n = W.items.length; const s = ((Math.round((Math.atan2(W.y, W.x) + Math.PI / 2) / (Math.PI * 2) * n) % n) + n) % n; if (s !== W.sel) { W.sel = s; this.au.play('ui'); } } if (!I.held('calls') || I.pressed('attack')) { this.hud.wheel = null; if (W.sel >= 0) m.cast(P, W.items[W.sel].id); I.hit.delete('attack'); } else { I.hit.clear(); } }
    const wf = g.wolves.find(w => w.owner === P); if (wf && !P.mount && !P.away) { if (I.pressed('wolf')) this.wolfT = 0; if (this.wolfT !== undefined) { if (I.held('wolf')) { this.wolfT += dt; if (this.wolfT > 0.24) { if (wf.tryMount()) this.wolfT = undefined; else wf.come = 1; } } else { if (this.wolfT < 0.24) wf.order(); this.wolfT = undefined; } } } }
  curtain(f) { this.fadeT = 1; this.busy = true; const w = () => { if (this.fade >= 0.98) { f(); this.busy = false; setTimeout(() => { this.fadeT = 0; }, 120); } else setTimeout(w, 30); }; w(); }

  // ------------------------------------------------ the front page scene
  toMenu(first) { this.net?.client || void 0; this.paused = false; this.hold = false; this.input.unlock(); this.curtain(() => { this.run = null; this.state = 'menu'; this.build({ t: Q.get('t') || T_KEYS[Math.random() * T_KEYS.length | 0], seed: Q.has('seed') ? +Q.get('seed') : Math.random() * 1e9 | 0, menu: true }); if (this.net) { this.net.unbind(); this.ui.lobby(); } else this.ui.main(); }); if (first) this.fade = 1; }
  view(v) { this.vw = v; }
  idle(dt) { const g = this.g; void g; void dt; }
  menuScene(g) { const p = g.P, w = g.w; const rng = new Rng(w.seed + 5); let best = null; for (let i = 0; i < 60; i++) { const a = rng.r(0, 6.28), d = rng.r(0, 60), x = Math.cos(a) * d, z = Math.sin(a) * d; if (w.wet(x, z) > 0) continue; w.push(x, z, 4); const off = Math.hypot(w._px - x, w._pz - z); const h = w.H(x, z) - (w.H(x + 14, z) + w.H(x - 14, z) + w.H(x, z + 14) + w.H(x, z - 14)) / 4; const s = h - off * 3; if (!best || s > best[0]) best = [s, x, z]; } p.pos.set(best[1], w.H(best[1], best[2]), best[2]); const sun = G.uSun.value; p.ay = Math.atan2(sun.x, sun.z) + 0.95; p.yaw = p.ay; p.lvl = p.pos.y; p.body.setTranslation({ x: p.pos.x, y: p.pos.y + 0.9, z: p.pos.z }, false); p.lock = true; p.mantle.reset(); p.rig.first = true; const wf = g.wolves[0]; wf.pos.copy(p.pos).addScaledVector(v3(-Math.cos(p.ay), 0, Math.sin(p.ay)), 1.7).addScaledVector(v3(Math.sin(p.ay), 0, Math.cos(p.ay)), -0.5); wf.pos.y = w.H(wf.pos.x, wf.pos.z); wf.yaw = p.ay + 0.25; wf.update = function (dt) { this.vel.set(0, 0, 0); this.pos.y = w.H(this.pos.x, this.pos.z); this.pose(dt); };
    let T = 0, cur = null; this.orbit = 0; this.spin = 0; p.camOverride = (cam, dt) => { T += dt; this.spin = damp(this.spin, 0, 2, dt); this.orbit += this.spin * dt; const V_ = { main: [-0.62, 4.7, 0.95, 1.25, 1.5, 44], borz: [0.35 + this.orbit, 3.5, 1.35, 1.02, 1.05, 38], den: [-0.35, 5.2, 1.0, 1.05, 2.1, 40] }[this.vw] || [-0.6, 5, 1, 1.2, 1.4, 44]; const wide = clamp(innerWidth / innerHeight / 1.6, 0.35, 1.2); if (!cur) cur = [...V_]; for (let i = 0; i < 6; i++) cur[i] = damp(cur[i], V_[i], 3.2, dt); const a = p.ay + cur[0] + Math.sin(T * 0.11) * 0.05; const d = cur[1] * (wide < 0.7 ? 1.4 : 1); cam.position.set(p.pos.x + Math.sin(a) * d, p.pos.y + cur[2] + Math.sin(T * 0.17) * 0.05, p.pos.z + Math.cos(a) * d); const gy = w.surf(cam.position.x, cam.position.z) + 0.35; if (cam.position.y < gy) cam.position.y = gy; const rx = Math.cos(a), rz = -Math.sin(a); const off = cur[4] * wide; cam.up.set(0, 1, 0); cam.lookAt(p.pos.x - rx * off, p.pos.y + cur[3], p.pos.z - rz * off); if (cam.fov !== cur[5]) { cam.fov = cur[5]; cam.updateProjectionMatrix(); } cam.updateMatrixWorld(); }; }

  // ------------------------------------------------ making a field
  build(node) { const old = this.g; old?.dispose(); this.gfx.fin.uHurt.value = 0; const run = this.run; const om = node.omen ? OMENS[node.omen][2] : {}; const g = this.g = new Battle(this, node.t, node.seed, node.menu ? {} : scale(run.diff, node.stage ?? 0, om)); this.hud.reset(); if (this.net && !node.menu) this.net.bind(g); const mates = this.net && !node.menu ? [...this.net.mates.values()] : [{ id: 0, n: this.save.name || 'Borz', look: this.save.look }]; const me = this.net ? this.net.me : 0; const yaw = new Rng(node.seed).r(0, 6.28); mates.sort((a, b) => (b.id === me) - (a.id === me)); for (const m of mates) { const i = m.id; const a = i * 1.57 + 0.4, r = mates.length > 1 ? 5.5 : 0; const p = new Player(g, { ...this.save.look, ...m.look }, { id: m.id, remote: m.id !== me, name: m.n, x: Math.cos(a) * r, z: Math.sin(a) * r, yaw }); g.players.push(p); if (!p.remote) g.wolves.push(new Wolf(g, p)); } const P = g.P; if (node.menu) { this.menuScene(g); return g; }
    if (om.pdmg) P.m.dmg *= om.pdmg; for (const id of this.save.worn) REL[id]?.ap?.(P); P.secondWolf = () => { const w = new Wolf(g, P); w.pos.x -= 4; w.order = () => {}; g.wolves.push(w); }; for (const id of run.verses) learn(P, id); refit(P); P.hp = P.maxhp * (run.hpF ?? 1); P.br = P.maxbr; if (run.form) P.form = run.form; P.harm = run.harm || 0; run.oathK = this.save.worn.includes('horn') ? 1.4 : 1; new Field(g, node, run); return g; }
  enter(node) { this.lockNow(); this.curtain(() => { this.ui.clear(); this.paused = false; this.hold = false; this.state = 'field'; this.build(node); }); }
  lockNow() { if (!TEST) this.input.lock(); }

  // ------------------------------------------------ runs
  newRun(o) { const rel = this.save.worn; return { seed: Math.random() * 1e9 | 0, stage: 0, diff: this.set.diff, verses: [], wind: (this.set.diff === 'quiet' ? 0 : 1) + (rel.includes('heart') ? 1 : 0), rerolls: 1 + (rel.includes('dice') ? 2 : 0), echo: 0, kills: 0, chain: 0, returns: 0, parries: 0, time: 0, hpF: 1, harm: 0, form: null, single: false, ...o }; }
  bindRun(r) { this.run = r; r.fieldDone = (f) => this.fieldDone(f); r.lost = (f) => this.lost(f); r.waveDone = (n) => this.waveDone(n); r.killed = (f) => { r.echoF = (r.echoF || 0) + f.T.thr * (f.elite ? 0.5 : 0.12); }; return r; }
  startRun(daily) { const r = this.bindRun(this.newRun({ daily: daily ? this.today() : null })); if (daily) r.seed = hashStr('borz' + this.today()); const next = () => this.road(); if (this.save.worn.includes('bell')) this.pickVerses([{}], next); else next(); }
  resumeRun() { const s = this.save.run; this.bindRun({ ...this.newRun({}), ...s }); this.road(); }
  keepRun() { const r = this.run; if (r.single || this.net) return; const { seed, stage, diff, verses, wind, rerolls, echo, kills, chain, returns, parries, time, hpF, harm, form, daily, lastT, lastO } = r; this.save.run = { seed, stage, diff, verses, wind, rerolls, echo, kills, chain, returns, parries, time, hpF, harm, form, daily, lastT, lastO }; this.saveNow(); }
  road() { const r = this.run; this.keepRun(); if (this.net?.client) { this.net.send({ k: 'ready' }); this.ui.wait('Waiting for the others'); return; } this.ui.paths(paths(r), r.stage, (n) => { r.lastT = n.t; r.lastO = n.o; this.launch(n); }); }
  launch(node) { if (this.net && !this.net.client) this.net.go({ node, diff: this.run.diff, single: this.run.single, stage: this.run.stage }); this.enter(node); }
  startMode(o, th) { const r = this.bindRun(this.newRun({ single: true, mode: o, wind: o === 'endless' ? 1 : 0 })); const seed = r.seed; const node = { o, t: th || (o === 'ladder' ? ['glass', 'saffron', 'firs'][seed % 3] : T_KEYS[seed % 5]), seed, stage: o === 'front' ? 4 : 0, noPod: o === 'sandbox' && !!th, noExit: o === 'front', army: 1.2, oath: o === 'front' ? 50 : 20 }; this.launch(node); }
  tally(f) { const P = this.g.P, r = this.run, s = P.stats; r.kills += s.kills; r.chain = Math.max(r.chain, s.best); r.returns += s.returns; r.parries += s.parries; r.time += f.t; r.hpF = clamp(P.hp / P.maxhp, 0.25, 1); r.harm = P.harm; r.form = P.form; this.save.best.kills += s.kills; this.save.best.chain = Math.max(this.save.best.chain, s.best); }
  fieldDone(f) { const r = this.run; this.tally(f); this.hold = true; this.input.unlock(); if (this.net && !this.net.client) this.net.send({ k: 'end', e: 'done', rw: f.node.rw }); if (r.single) { const won = f.obj === 'front'; if (won) r.echoF = (r.echoF || 0) + 45; this.finish(won ? 'The front is ours' : 'It is settled', null); return; } this.curtain(() => { this.afterField(f.node); }); }
  afterField(node) { const r = this.run; const rw = node.rw; r.stage++; r.echo += Math.round((9 + r.stage * 3 + (r.echoF || 0) + (rw === 'echo' ? 40 : 0)) * DIFFS[r.diff].pay); r.echoF = 0; r.hpF = Math.min(1, r.hpF + 0.35); if (rw === 'heal') r.hpF = 1; if (rw === 'wind') r.wind++; this.save.best.hunt = Math.max(this.save.best.hunt, r.stage); if (r.daily) this.save.best.daily = { [r.daily]: Math.max(this.save.best.daily[r.daily] || 0, r.stage) }; const n = rw === 'verse2' || rw === 'rare2' ? 2 : 1, rare = rw === 'rare' || rw === 'rare2'; this.keepRun(); if (r.stage % 10 === 0 && !this.net?.client) { this.save.best.won++; const L = r.echo; this.save.echo += L; r.echo = 0; this.saveNow(); this.ui.end({ title: 'The Quiet is broken', sub: 'For now. The road goes on, and it gets worse.', stats: this.stats(), echo: L, again: () => this.pickVerses([{ rare: true }], () => this.road()) }); return; } this.pickVerses(Array.from({ length: n }, () => ({ rare })), () => this.road()); }
  pickVerses(list, done) { const r = this.run; if (!list.length) return done(); let salt = 0; const o = list[0]; const show = () => { const rng = new Rng(hashStr(r.seed + ':v' + r.stage + ':' + r.verses.length + ':' + salt)); this.ui.verses(offer(rng, r.verses, { rare: o.rare }), { title: o.rare ? 'A rarer verse' : 'Learn a verse', rerolls: r.rerolls, again: () => { r.rerolls--; salt++; show(); }, pick: (v) => { r.verses.push(v.id); this.pickVerses(list.slice(1), done); }, skip: () => { r.hpF = Math.min(1, r.hpF + 0.4); this.pickVerses(list.slice(1), done); } }); }; show(); }
  waveDone(n) { const r = this.run, P = this.g.P; const k = r.mode === 'endless' ? 'wave' : 'bout'; this.save.best[k] = Math.max(this.save.best[k], n); r.echoF = (r.echoF || 0) + 5 + n; this.saveNow(); this.net?.event('verse'); if (n % 2 === 0) this.midVerse(); void P; }
  midVerse() { const r = this.run, g = this.g; this.hold = true; this.paused = !this.net; this.input.unlock(); const rng = new Rng(Math.random() * 1e9); this.ui.verses(offer(rng, r.verses), { rerolls: 0, pick: (v) => { r.verses.push(v.id); if (this.g === g) learn(g.P, v.id); this.resume(); } }); }
  lost(f) { this.tally(f); this.hold = true; this.input.unlock(); if (this.net && !this.net.client) this.net.send({ k: 'end', e: 'lost' }); const r = this.run; const t = r.single ? (r.mode === 'endless' ? `Wave ${f.wv}` : r.mode === 'ladder' ? `Bout ${f.wv}` : 'The line broke') : 'You fell'; this.finish(t, r.single ? null : `Field ${r.stage + 1}`); }
  finish(title, sub) { const r = this.run; const pay = r.echo + Math.round((r.echoF || 0) * DIFFS[r.diff].pay); r.echoF = 0; r.echo = 0; this.save.echo += pay; if (!r.single) { this.save.run = null; this.save.best.hunts++; } this.saveNow(); setTimeout(() => this.curtain(() => { this.ui.end({ title, sub, stats: this.stats(), echo: pay, again: this.net?.client ? null : () => { if (r.single) this.startMode(r.mode); else this.startRun(false); } }); }), 600); }
  stats() { const r = this.run; const m = Math.floor(r.time / 60), s = Math.floor(r.time % 60); return [['silenced', r.kills], ['best chain', r.chain], ['shots returned', r.returns], ['parries', r.parries], ['time', `${m}:${String(s).padStart(2, '0')}`]]; }

  // ------------------------------------------------ stopping
  pause() { if (this.state !== 'field' || this.hold) return; this.paused = true; this.hud.wheel = null; this.input.unlock(); this.input.down.clear(); this.ui.pause(); }
  resume() { this.ui.clear(); this.hold = false; this.paused = false; this.lockNow(); setTimeout(() => { if (!document.pointerLockElement && this.state === 'field' && !this.paused && !this.hold && !TEST) this.ask(); }, 350); }
  // the browser refuses the mouse for a second after Escape: ask for one more click
  ask() { if (this.asking) return; this.asking = true; const d = el('button', 'ask', 'Click to go on'); document.body.append(d); d.addEventListener('click', () => { d.remove(); this.asking = false; this.lockNow(); }); const c = () => { if (document.pointerLockElement || this.paused || this.state !== 'field') { d.remove(); this.asking = false; document.removeEventListener('pointerlockchange', c); } }; document.addEventListener('pointerlockchange', c); }
  quitRun() { const r = this.run; if (!r.single) { this.save.echo += Math.round((r.echoF || 0) * 0.5); r.echoF = 0; this.saveNow(); } if (this.net && !this.net.client) this.net.send({ k: 'end', e: 'home' }); else if (this.net) this.netClose(); this.toMenu(); }
  toyGiant() { const g = this.g, P = g.P; g.spawn('giant', P.pos.x + P.FF.x * 42, P.pos.z + P.FF.z * 42, { cls: Giant }); }
  toyVerse(k) { this.run.verses.push(k); learn(this.g.P, k); }

  // ------------------------------------------------ together
  async netHost() { this.net = new Net(this, Q.get('net') === 'local'); try { await this.net.host(); } catch (e) { this.netClose(); throw e; } }
  async netJoin(c) { this.net = new Net(this, Q.get('net') === 'local'); try { await this.net.join(c); } catch (e) { this.netClose(); throw e; } }
  netClose() { this.net?.close(); this.net = null; if (this.g) this.g.net = null; }
  netLost(t) { this.netClose(); this.toMenu(); setTimeout(() => this.ui.root.querySelector('.menu')?.before(el('p', 'note', t || 'The pack scattered')), 700); }
  netGo(d) { if (!this.run || this.run.stage !== d.stage || this.run.single !== d.single || d.stage === 0) this.bindRun(this.newRun({ single: d.single, mode: d.node.o })); this.run.diff = d.diff; this.run.stage = d.stage; this.enter(d.node); }
  netEnd(d) { const f = this.g?.mode; if (!f || !this.run) return; if (d.e === 'home') { this.toMenu(); return; } this.tally(f); this.hold = true; this.input.unlock(); if (d.e === 'lost' || this.run.single) this.finish(d.e === 'lost' ? 'The pack fell' : 'It is settled', null); else this.curtain(() => this.afterField({ rw: d.rw })); }
}
const app = window.app = new App();
$('#view').addEventListener('pointerdown', (e) => { if (app.state === 'menu') app.drag = e.clientX; else if (app.state === 'field' && !app.paused && !app.hold && !document.pointerLockElement) app.lockNow(); });
$('#ui').addEventListener('pointerdown', (e) => { if (app.vw === 'borz' && e.target === $('#ui')) app.drag = e.clientX; });
addEventListener('pointermove', (e) => { if (app.drag !== undefined && app.state === 'menu') { app.spin = -(e.clientX - app.drag) * 0.4; app.drag = e.clientX; } }); addEventListener('pointerup', () => { app.drag = undefined; });
app.boot().catch((e) => { console.error(e); const l = $('#load'); if (l) l.querySelector('p').textContent = /webgl/i.test(String(e)) ? 'This browser has no WebGL 2, which the game needs.' : 'It would not start: ' + e.message; });
void THREE; void lerp; void smooth; void rnd; void UP; void FORM_KEYS; void V;
