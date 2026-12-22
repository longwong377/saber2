// Up to four Borz on one field. The host owns the Mute; everyone owns their own hands.
import { v3, clamp, rnd, UP } from './util.js';
import { TYPES, Fighter } from './fighters.js';
import { Giant, Wolf } from './beasts.js';
import { Spire } from './modes.js';
import { Pod, call } from './calls.js';
import { FORM_KEYS } from './player.js';
const r2 = (n) => Math.round(n * 100) / 100, A3 = (v) => [r2(v.x), r2(v.y), r2(v.z)], V = (a) => v3(a[0], a[1], a[2]);
const TK = Object.keys(TYPES);
const CLS = { giant: Giant, spire: Spire };
const PRE = 'battlefield-borz-2-';

// ---- pipes: a real one over WebRTC, and one between tabs for testing
class PeerPipe {
  constructor(on) { this.on = on; this.cons = new Map(); }
  async lib() { if (!window.Peer) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = window.BORZ_PEER || './vendor/peerjs/peerjs.min.js'; s.onload = ok; s.onerror = () => no(new Error('no peer library')); document.head.appendChild(s); }); return window.Peer; }
  async host(code) { const P = await this.lib(); return new Promise((ok, no) => { const p = this.peer = new P(PRE + code, window.BORZ_PEER_OPTS || {}); const t = setTimeout(() => no(new Error('No answer from the meeting place')), 15000); p.on('open', () => { clearTimeout(t); ok(); }); p.on('error', e => { clearTimeout(t); if (e.type === 'unavailable-id') no(new Error('taken')); else if (e.type !== 'peer-unavailable') { no(e); } }); p.on('disconnected', () => { try { p.reconnect(); } catch { /* gone */ } }); p.on('connection', c => { c.on('open', () => { this.cons.set(c.peer, c); this.on.join(c.peer); }); c.on('data', d => this.on.data(d, c.peer)); const bye = () => { if (this.cons.delete(c.peer)) this.on.leave(c.peer); }; c.on('close', bye); c.on('error', bye); }); }); }
  async join(code) { const P = await this.lib(); return new Promise((ok, no) => { const p = this.peer = new P(window.BORZ_PEER_OPTS || {}); const t = setTimeout(() => no(new Error('Nobody answered')), 15000); p.on('error', e => { clearTimeout(t); no(new Error(e.type === 'peer-unavailable' ? 'No pack with that call' : 'Could not connect')); }); p.on('open', () => { const c = p.connect(PRE + code, { reliable: true, serialization: 'json' }); c.on('open', () => { clearTimeout(t); this.cons.set('host', c); ok(); }); c.on('data', d => this.on.data(d, 'host')); const bye = () => { if (this.cons.delete('host')) this.on.leave('host'); }; c.on('close', bye); c.on('error', bye); }); }); }
  send(d, to) { if (to) { const c = this.cons.get(to); if (c?.open) c.send(d); } else for (const c of this.cons.values()) if (c.open) c.send(d); }
  close() { for (const c of this.cons.values()) c.close(); this.cons.clear(); this.peer?.destroy(); }
}
class TabPipe {
  constructor(on) { this.on = on; this.me = Math.random().toString(36).slice(2); this.set = new Set(); }
  _open(code) { this.bc = new BroadcastChannel(PRE + code); this.bc.onmessage = ({ data: [from, to, d] }) => { if (to !== this.me && !(this.isHost && to === 'host')) return; if (d === '~join') { this.set.add(from); this.bc.postMessage([this.me, from, '~ok']); this.on.join(from); } else if (d === '~ok') { this.set.add('host'); this.hid = from; this.ok?.(); } else if (d === '~bye') { const k = this.isHost ? from : 'host'; this.set.delete(k); this.on.leave(k); } else this.on.data(JSON.parse(d), this.isHost ? from : 'host'); }; }
  async host(code) { this.isHost = true; this._open(code); } join(code) { this._open(code); return new Promise((ok, no) => { this.ok = ok; this.bc.postMessage([this.me, 'host', '~join']); setTimeout(() => no(new Error('No pack with that call')), 4000); }); }
  send(d, to) { const s = JSON.stringify(d); for (const k of to ? [to] : this.set) this.bc.postMessage([this.me, k, s]); } close() { for (const k of this.set) this.bc.postMessage([this.me, k, '~bye']); this.bc.close(); }
}

export class Net {
  constructor(app, local) { this.app = app; this.pipe = new (local ? TabPipe : PeerPipe)({ join: (id) => this.joined(id), leave: (id) => this.left(id), data: (d, id) => this.data(d, id) }); this.mates = new Map(); this.me = 0; this.nextId = 1; this.g = null; this.client = false; this.tS = 0; this.tE = 0; this.evs = []; this.cb = {}; this.batch = 0; }
  static code() { const a = 'BCDFGHKLMNPRSTVWZ', e = 'AEIOU'; const p = (s) => s[Math.random() * s.length | 0]; return p(a) + p(e) + p(a) + p(e) + p(a); }
  hello() { return { n: this.app.save.name || 'Borz', look: this.app.save.look }; }
  async host() { for (let i = 0; i < 4; i++) { this.code = Net.code(); try { await this.pipe.host(this.code); break; } catch (e) { if (e.message !== 'taken' || i === 3) throw e; } } this.host_ = true; this.mates.set(0, { id: 0, ...this.hello() }); return this.code; }
  async join(code) { this.code = code; this.client = true; await this.pipe.join(code); this.pipe.send({ k: 'hi', ...this.hello() }); }
  joined() {} // they introduce themselves with 'hi'
  left(id) { if (id === 'host') { this.app.netLost?.(); return; } for (const [k, m] of this.mates) if (m.pipe === id) { this.mates.delete(k); this.drop(k); this.pipe.send({ k: 'bye', id: k }); this.roster(); } }
  drop(k) { const g = this.g; if (!g) return; const p = g.players.find(q => q.id === k); if (p) { p.dispose(); g.players.splice(g.players.indexOf(p), 1); g.wolves = g.wolves.filter(w => w.owner !== p); } }
  roster() { const l = [...this.mates.values()].map(m => ({ id: m.id, n: m.n, look: m.look, ready: m.ready })); this.pipe.send({ k: 'who', l }); this.cb.roster?.(); }
  close() { this.pipe.close(); this.g = null; }

  data(d, from) { if (d.batch) { for (const x of d.batch) this.data(x, from); return; } const f = this['r_' + d.k]; if (f) try { f.call(this, d, from); } catch (e) { console.warn('net', d.k, e); } }
  send(d, to) { this.pipe.send(d, to); }
  toPlayer(id, d) { const m = this.mates.get(id); if (this.client) this.pipe.send({ k: 'to', id, d }); else if (m?.pipe) this.pipe.send(d, m.pipe); }
  r_to(d) { if (d.id === 0) this.data(d.d, null); else this.toPlayer(d.id, d.d); }
  r_hi(d, from) { if (this.mates.size >= 4) { this.pipe.send({ k: 'full' }, from); return; } const id = this.nextId++; const n = String(d.n || 'Borz').slice(0, 14); this.mates.set(id, { id, n, look: d.look, pipe: from }); this.pipe.send({ k: 'you', id, busy: !!this.g }, from); this.roster(); this.app.au.play('uiGo'); }
  r_you(d) { this.me = d.id; this.busy = d.busy; this.cb.roster?.(); } r_full() { this.app.netLost?.('That pack is full'); }
  r_who(d) { this.mates.clear(); for (const m of d.l) this.mates.set(m.id, m); this.cb.roster?.(); }
  r_bye(d) { this.mates.delete(d.id); this.drop(d.id); }
  r_ready(d, from) { for (const m of this.mates.values()) if (m.pipe === from) m.ready = true; this.roster(); }
  r_go(d) { this.app.netGo(d); } r_end(d) { this.app.netEnd(d); }
  go(d) { for (const m of this.mates.values()) m.ready = false; this.pipe.send({ k: 'go', ...d }); }

  // ------------------------------------------------ in a field
  bind(g) { this.g = g; g.net = this; this.tS = this.tE = 0; this.evs.length = 0; this.seen = new Map(); this.byId = new Map(); }
  unbind() { this.g = null; }
  owns(src) { return src?.isPlayer ? !src.remote : !this.client; }
  sid(s) { return s ? (s.isPlayer ? 'p' + s.id : s.isWolf ? 'p' + s.owner.id : s.id) : null; }
  src(s) { if (s === null || s === undefined) return null; if (typeof s === 'string') return this.g.players.find(p => 'p' + p.id === s) || null; return this.byId.get(s) || this.g.fighters.find(f => f.id === s) || null; }
  ev(k, d) { if (this.g?._rep) return; this.evs.push({ k: 'x' + k, ...d }); }
  onFire(b, d, o) { if (this.g._rep || !this.owns(b.src)) return; this.ev('fi', { p: A3(b.p), d: [Math.round(d.x * 1e3) / 1e3, Math.round(d.y * 1e3) / 1e3, Math.round(d.z * 1e3) / 1e3], sp: r2(o.sp ?? 34), dm: r2(o.dmg), tm: o.team, s: this.sid(b.src), bg: b.big ? 1 : 0 }); }
  r_xfi(d, from) { this.relay(d, from); const g = this.g; if (!g) return; const s = this.src(d.s); this.rep(() => g.fire(V(d.p), V(d.d), { sp: d.sp, dmg: d.dm, team: d.tm, src: s, big: !!d.bg, col: s?.isPlayer ? s.bcHot : undefined })); }
  onExplode(p, r, dmg, team, o) { if (this.g._rep || !this.owns(o.src)) return; this.ev('ex', { p: A3(p), r: r2(r), d: r2(dmg || 0), tm: team, s: this.sid(o.src), c: o.col ? A3(o.col) : 0 }); }
  r_xex(d, from) { this.relay(d, from); const g = this.g; if (!g) return; const c = d.c ? new (g.dust.constructor)(d.c[0], d.c[1], d.c[2]) : undefined; this.rep(() => g.explode(V(d.p), d.r, d.d, d.tm, { src: this.src(d.s), col: c })); }
  onWave(p, team, dmg, sp, rg, o) { if (this.g._rep || !this.owns(o.src)) return; this.ev('wv', { p: A3(p), tm: team, d: r2(dmg), sp, rg, s: this.sid(o.src) }); }
  r_xwv(d, from) { this.relay(d, from); const g = this.g; if (g) this.rep(() => g.wave(V(d.p), d.tm, d.d, d.sp, d.rg, { src: this.src(d.s) })); }
  rep(f) { const g = this.g, o = g._rep; g._rep = true; try { f(); } finally { g._rep = o; } }
  relay(d, from) { if (this.client || !from) return; for (const m of this.mates.values()) if (m.pipe && m.pipe !== from) this.pipe.send(d, m.pipe); }
  onCut(i, at, n, v) { if (!this.g._rep) this.ev('cs', { i, p: A3(at), n: [n.x, n.y, n.z], v: A3(v) }); }
  r_xcs(d, from) { this.relay(d, from); const g = this.g, st = g?.w.statics[d.i]; if (st) { g.w.cutStatic(st, V(d.p), V(d.n), V(d.v)); g.fx.sparks(V(d.p), UP, 14, g.players[0].bcHot, 8); } }
  // from a client's hand to the host's Mute
  hit(f, d, o) { this.evs.push({ k: 'hit', id: f.id, d: r2(d), s: [f.status.burn, f.status.chill, f.status.shock, f.status.mark].map(r2), dir: o.dir ? A3(o.dir) : 0, kd: o.kind, h: o.heavy ? 1 : 0, ps: o.poise ?? -1, c: o.cut ? [o.cut[0], A3(o.cut[1]), A3(o.cut[2])] : 0, at: o.at ? A3(o.at) : 0, im: o.imp ? A3(o.imp) : 0 }); }
  who(from) { for (const m of this.mates.values()) if (m.pipe === from) return this.g?.players.find(p => p.id === m.id); return null; }
  opt(d, src) { const o = { src, kind: d.kd, heavy: !!d.h, remote: true }; if (d.ps >= 0) o.poise = d.ps; if (d.dir) o.dir = V(d.dir); if (d.at) o.at = V(d.at); if (d.im) o.imp = V(d.im); if (d.c) o.cut = [d.c[0], V(d.c[1]), V(d.c[2]).normalize()]; return o; }
  r_hit(d, from) { const g = this.g, f = g?.fighters.find(q => q.id === d.id); if (!f || f.dead) return; const s = ['burn', 'chill', 'shock', 'mark']; d.s.forEach((v, i) => { f.status[s[i]] = Math.max(f.status[s[i]], v); }); f.hurt(d.d, this.opt(d, this.who(from))); }
  strike(f, h, n, v, o) { this.evs.push({ k: 'str', id: f.id, h: [h[0], A3(h[1])], n: [n.x, n.y, n.z], v: A3(v), o: { dmg: r2(o.dmg), heavy: o.heavy ? 1 : 0, crit: o.crit ? 1 : 0, break: o.break, lift: o.lift, launch: o.launch, kind: o.kind }, s: [f.status.burn, f.status.chill, f.status.shock, f.status.mark].map(r2) }); }
  r_str(d, from) { const g = this.g, f = g?.fighters.find(q => q.id === d.id); if (!f || f.dead) return; ['burn', 'chill', 'shock', 'mark'].forEach((s, i) => { f.status[s] = Math.max(f.status[s], d.s[i]); }); g.strike(f, [d.h[0], V(d.h[1])], V(d.n), V(d.v), { ...d.o, src: this.who(from) }); }
  launch(f, v, spin) { this.evs.push({ k: 'lch', id: f.id, v: A3(v), s: r2(spin || 0) }); } r_lch(d) { const f = this.g?.fighters.find(q => q.id === d.id); if (f && !f.dead) f.launch(V(d.v), d.s); }
  parried(f, b) { if (this.client) this.evs.push({ k: 'par', id: f.id, b }); } r_par(d) { const f = this.g?.fighters.find(q => q.id === d.id); if (!f || f.dead) return; f.atk = null; f.poise -= 60 * d.b; this.g.dropToken(f); if (f.poise <= 0 || !f.T.duel) { f.poise = f.poiseMax; f.stagT = f.open = f.T.boss ? 2 : 1.7; } else f.stagT = 0.45; }
  spawnReq(t, x, z, o) { this.evs.push({ k: 'spw', t, x: r2(x), z: r2(z), tm: o.team ?? 0 }); return { T: {}, pos: v3(x, 0, z), launch() {}, set hp(v) { void v; } }; } r_spw(d) { if (this.g && this.g.fighters.length < 140) this.g.spawn(d.t, d.x, d.z, { team: d.tm }); }
  hurtPeer(p, d, o) { this.toPlayer(p.id, { k: 'hurt', d: r2(d), dir: o.dir ? A3(o.dir) : 0, kd: o.kind, h: o.heavy ? 1 : 0, s: this.sid(o.src) }); }
  r_hurt(d) { this.g?.P.hurt(d.d, { dir: d.dir ? V(d.dir) : undefined, kind: d.kd, heavy: !!d.h, src: this.src(d.s) }); }
  act(p, k, a) { if (this.g._rep || p.remote) return; if (k === 'slash') this.ev('ac', { id: p.id, a: { k: 'slash', t: 0, dur: r2(a.dur), ang: r2(a.ang), amp: a.amp, lt: 0, third: a.third } }); else if (k === 'call') this.ev('ca', { id: p.id, c: a.id, at: A3(a.at) }); }
  r_xac(d, from) { this.relay(d, from); const p = this.g?.players.find(q => q.id === d.id); if (p) p.act = d.a; } r_xca(d, from) { this.relay(d, from); const g = this.g, p = g?.players.find(q => q.id === d.id); if (p) this.rep(() => call(p, d.c, V(d.at))); }
  askCast(p, id, at) { this.evs.push({ k: 'cst', c: id, at: A3(at) }); } r_cst(d, from) { const p = this.who(from), m = this.g?.mode; if (!p || !m) return; if (m.pay(d.c)) { const mm = [...this.mates.values()].find(q => q.pipe === from); this.pipe.send({ k: 'cok', c: d.c, at: d.at }, mm.pipe); } } r_cok(d) { const g = this.g; if (g) call(g.P, d.c, V(d.at)); }
  onPod(p, o) { if (this.g._rep || this.client) return; this.ev('pd', { p: A3(p), e: o.enemy ? 1 : 0, T: o.time, st: o.stay ? 1 : 0, dm: o.dmg ?? 60, r: o.r ?? 5 }); } r_xpd(d) { const g = this.g; if (!g) return; this.rep(() => { const pod = new Pod(g, V(d.p), { enemy: !!d.e, time: d.T, stay: !!d.st, dmg: d.dm, r: d.r }); g.actors.push(pod); if (d.st) { g.mode.exit = pod; } }); }
  onDie(f, o) { this.ev('di', { id: f.id, s: this.sid(o.src), kd: o.kind, c: o.cut ? [o.cut[0], A3(o.cut[1]), A3(o.cut[2])] : 0, im: o.imp ? A3(o.imp) : 0, dir: o.dir ? A3(o.dir) : 0, at: o.at ? A3(o.at) : 0 }); }
  r_xdi(d) { const f = this.byId.get(d.id); if (!f || f.dead) return; this.gone = this.gone || new Set(); f.net = null; f._dieR = true; this.rep(() => f.die(this.opt(d, this.src(d.s)))); this.byId.delete(d.id); }
  onStomp(f, i, to) { if (!this.client) this.ev('sp', { id: f.id, i, p: A3(to) }); } r_xsp(d) { const f = this.byId.get(d.id); if (f?.legs) { f.legs[d.i].stomp = V(d.p); f.turn = d.i; } }
  event(k, a, b) { this.ev('mz', { e: k, a, b }); } r_xmz(d) { const g = this.g; if (!g) return; if (d.e === 'banner') g.hud?.banner(d.a, d.b); if (d.e === 'note') g.hud?.note(d.a); if (d.e === 'leave') g.mode.leave(); if (d.e === 'sever') { const f = this.byId.get(d.a); if (f) f.sever(d.b[0], V(d.b[1]), V(d.b[2]).normalize(), V(d.b[3])); } if (d.e === 'finish') { g.mode.done = true; g.mode.marks = []; } if (d.e === 'over') { g.mode.over = true; } }

  // ------------------------------------------------ steady traffic
  update(dt) { const g = this.g; if (!g) return; this.tS -= dt; this.tE -= dt; const out = this.evs; this.evs = []; if (this.tS <= 0) { this.tS = 0.05; const p = g.P; const b = p.bl.filter(x => x.on).map(x => [...A3(x.dir.p), ...A3(v3().subVectors(x.hand.p, p.pos))]); const wf = g.wolves.find(w => w.owner === p); const h = p.held && !p.held.b ? [p.held.id, ...A3(p.held.pos)] : 0; out.push({ k: 'ps', id: p.id, p: A3(p.pos), v: A3(p.vel), a: [r2(p.ay), r2(p.ap)], f: FORM_KEYS.indexOf(p.form), h: [Math.round(p.hp), r2(p.shell), r2(p.rage)], g: (p.grounded ? 1 : 0) | (p.dead ? 2 : 0) | (p.guard ? 4 : 0) | (p.armed ? 8 : 0) | (p.away ? 16 : 0) | (p.mount ? 32 : 0) | (p.hidden ? 64 : 0), c: p.cast || 0, b, t: p.thrown ? A3(p.thrown.p) : 0, w: wf && !wf.dead ? [...A3(wf.pos), r2(wf.yaw)] : 0, hd: h, rz: r2(p.rez || 0) }); }
    if (!this.client && this.tE <= 0) { this.tE = 0.1; const l = []; for (const f of g.fighters) { if (f.dead) continue; const e = [f.id, TK.indexOf(f.type), f.team, f.elite ? 1 : 0, r2(f.pos.x), r2(f.pos.y), r2(f.pos.z), r2(f.vel.x), r2(f.vel.z), r2(f.yaw), Math.round(f.hp), Math.round(f.maxhp), (f.grounded ? 1 : 0) | (f.stagT > 0 ? 2 : 0) | (f.tele ? 4 : 0) | (f.fuse ? 8 : 0) | (f.star ? 16 : 0), f.atk ? [r2(f.atk.t), r2(f.atk.dur), f.atk.w, f.atk.h, r2(f.atk.ang), f.atk.red ? 1 : 0] : 0, r2(f.aimP?.x || 0), r2(f.aimP?.y || 0), r2(f.aimP?.z || 0), Math.round(f.shieldHp || 0), Math.round(f.poise)]; if (f.legs) e.push(r2(f.fell), f.legs.map(q => Math.round(q.hp))); l.push(e); } out.push({ k: 'es', l }); const m = g.mode; if (m) out.push({ k: 'md', p: r2(m.prog), n: m.need, l: m.line, o: r2(m.oath), d: m.done ? 1 : 0, s: m.started ? 1 : 0, sc: m.score || 0, m: m.marks.map(q => [...A3(q.p), q.n, q.k]), fl: m.flags ? m.flags.map(f => [f.own, r2(f.c)]) : 0 }); }
    if (out.length) { if (this.client) this.pipe.send({ batch: out }); else { this.pipe.send({ batch: out }); } } }
  r_ps(d, from) { const g = this.g; if (!g) return; if (!this.client) { this.relay(d, from); const mm = [...this.mates.values()].find(m => m.pipe === from); if (!mm || mm.id !== d.id) return; } if (d.id === this.me) return; const p = g.players.find(q => q.id === d.id); if (!p) return; const n = p.net || (p.net = { p: V(d.p), v: v3(), t: 0, bl: [] }); if (!p.netInit) { p.netInit = 1; p.pos.copy(V(d.p)); p.bl.forEach(b => b.hand.p.copy(p.pos)); } n.t = 0; n.p.set(...d.p); n.v.set(...d.v); [n.ay, n.ap] = d.a; n.form = FORM_KEYS[d.f]; [n.hp, n.shell, n.rage] = d.h; n.gr = !!(d.g & 1); n.dead = !!(d.g & 2); n.guard = d.g & 4 ? 1 : 0; n.armed = !!(d.g & 8); p.away = !!(d.g & 16); p.hidden = !!(d.g & 64); n.cast = d.c; n.bl = d.b.map(q => ({ d: v3(q[0], q[1], q[2]), h: v3(q[3], q[4], q[5]) })); n.thr = d.t ? V(d.t) : null; n.wf = d.w; p.rezN = d.rz; let w = g.wolves.find(q => q.owner === p); if (!w) { w = new Wolf(g, p); g.wolves.push(w); } w.dead = !d.w; if (d.g & 32) { p.mount = w; w.ridden = p; } else if (p.mount) { p.mount = null; w.ridden = null; }
    if (!this.client) { for (const f of g.fighters) if (f.heldBy === d.id && (!d.hd || d.hd[0] !== f.id)) { f.held = false; f.heldBy = null; f.grounded = false; f.tumble = 3; } if (d.hd) { const f = g.fighters.find(q => q.id === d.hd[0]); if (f && !f.T.boss) { f.held = true; f.heldBy = d.id; f.pos.set(d.hd[1], d.hd[2], d.hd[3]); f.lastSrc = p; } } } }
  r_es(d) { const g = this.g; if (!g) return; const now = new Set(); for (const e of d.l) { const [id, ti, team, el, x, y, z, vx, vz, yaw, hp, mh, fl, atk, ax, ay, az, sh, ps] = e; now.add(id); let f = this.byId.get(id); if (!f) { const type = TK[ti]; f = new (CLS[type] || Fighter)(g, type, x, z, team, { id, elite: !!el }); f.net = { p: v3(x, y, z), v: v3(), t: 0, yaw, aim: v3() }; f.pos.set(x, y, z); f.yaw = yaw; g.fighters.push(f); this.byId.set(id, f); if (type === 'giant' || type === 'spire') f.rise = 0; } const n = f.net; if (!n) continue; n.p.set(x, y, z); n.v.set(vx, 0, vz); n.t = 0; n.yaw = yaw; n.aim.set(ax, ay, az); f.hp = hp; f.maxhp = mh; f.poise = ps; f.star = !!(fl & 16); if (f.rig || f.T.bomb) { const gr = !!(fl & 1); if (!gr) f.pos.y = lerp1(f.pos.y, y, 0.5); f.grounded = gr; f.tumble = gr ? 0 : 3; if (gr) f.flip = 0; } if (fl & 2) f.stagT = Math.max(f.stagT, 0.2); f.tele = fl & 4; f.hold = !!(fl & 4); if (fl & 8 && !f.fuse) f.fuse = 0.6; f.shieldHp = sh; if (atk) { if (!f.atk || Math.abs(f.atk.ang - atk[4]) > 0.02 || f.atk.t > atk[0] + 0.25) { f.atk = { t: atk[0], dur: atk[1], w: atk[2], h: atk[3], ang: atk[4], red: !!atk[5] }; if (g.P.pos.distanceTo(f.pos) < 9) g.telegraph(f); } } else if (f.atk && f.atk.t > 0.2) f.atk = null; if (f.legs && e.length > 19) { f.fell = e[19]; e[20].forEach((h, i) => { const l = f.legs[i], was = l.hp; l.hp = h; if (h <= 0 && was > 0) f.lose(l); }); } if (f.T.gun && g.P) f.tgt = f.tgt || g.P; } for (const [id, f] of this.byId) if (!now.has(id)) { f.miss = (f.miss || 0) + 1; if (f.miss > 4) { f.dead = true; f.dispose(); this.byId.delete(id); } } else f.miss = 0; }
  r_md(d) { const m = this.g?.mode; if (!m) return; m.prog = d.p; m.need = d.n; m.line = d.l; m.oath = d.o; if (d.sc) m.score = d.sc; if (d.s) m.started = true; m.marks = d.m.map(q => ({ p: v3(q[0], q[1], q[2]), n: q[3], k: q[4] })); if (m.fires) for (const f of m.fires) f.lit = !m.marks.some(q => Math.hypot(q.p.x - f.p.x, q.p.z - f.p.z) < 2); if (d.d && !m.done) { m.done = true; } if (d.fl && m.flags) d.fl.forEach((q, i) => { m.flags[i].own = q[0]; m.flags[i].c = q[1]; }); }
}
const lerp1 = (a, b, k) => a + (b - a) * k;
void clamp; void rnd;
