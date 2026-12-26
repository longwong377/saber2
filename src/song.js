// Your song: the twelve notes of the wolf's tune, and what you have written on them.
// A blow answered on time sings the next note, in the key of whatever is playing, and the verse on it happens to whoever you answered.
// Get hit and you lose the bar you were in. At the end of any bar you may howl: then what you have sung plays itself, on the beat, and you begin again.
// Or you hold on. Every bar is louder than the last, and the howl at the end of all of it is the loudest thing there is.
import { v3, UP, rnd, clamp, damp, smooth } from './util.js';
import { C } from './battle.js';
import { sung, beside, mates, ends } from './ties.js';
import { V, INK, FIRST, lean } from './verses.js';
import { strokes } from './signs.js';
import { howlOut, howlEnd, howlSky } from './bighowl.js';
export const LINE = 12, BARS = [0, 4, 7, 11], ENDS = [4, 7, 11, 12];
// a bar is eight steps. Where in it the notes of the tune fall
export const N8 = 8, STEPS = [[0, 2, 6, 7], [0, 3, 4], [0, 2, 6, 7], [0]];
// and where each one stands on a page: how high, and how far along
export const DEG = [1, 5, 4, 3, 4, 3, 2, 1, 5, 6, 7, 5], PLACE = (() => { const l = []; let x = 0; STEPS.forEach(s => s.forEach((q, i) => { l.push(x); x += Math.sqrt((s[i + 1] ?? N8) - q) + (i === s.length - 1 ? 0.55 : 0); })); return l; })();
const LOUD = [1.3, 2.1, 3.1, 5.2], LV = [1, 1.5, 2]; /* a hunt teaches a third fewer verses than it did, so each is sung a third louder */
const _a = v3(), _b = v3();

// ------------------------------------------------ on paper
export const barOf = (i) => i < 4 ? 0 : i < 7 ? 1 : i < 11 ? 2 : 3;
export const blank = () => Array(LINE).fill(null);
// how far it is open. The next bar opens when everything before it is written, and what has opened stays open
export const opens = (s, was = 4) => { let n = 4; while (n < LINE && s.slice(0, n).every(Boolean)) n = ENDS[ENDS.indexOf(n) + 1]; return Math.max(n, was); };
// a bar written all in one school rings. A sign goes with anything. Which school, or nothing
export const rings = (s, b) => { let k = ''; if (b > 2) return k; for (let i = BARS[b]; i < ENDS[b]; i++) { const v = s[i] && V[s[i].id]; if (!v) return ''; if (v.sign) continue; if (k && v.k !== k) return ''; k = v.k; } return k; };
// how loud every note is: later is louder, learnt again is louder, a bar that rings is louder, and then the signs
export function loud(s, open = LINE) { const k = s.map((q, i) => q && i < open ? LOUD[barOf(i)] * LV[(q.lv || 1) - 1] * (rings(s, barOf(i)) ? 1.5 : 1) : 0), all = s.some((q, i) => i < open && q?.id === 'paper'); s.forEach((q, i) => { if (i >= open) return; if (q?.id === 'octave') k[(i + 1) % open] *= 2; if (q?.id === 'crescendo') for (let j = i + 1; j < Math.min(open, i + 4); j++) k[j] *= 1.5; }); return all ? k.map(x => x * 1.5) : k; }
// whatever shape a hunt was kept in, this is what it had written
export function songOf(r) { const s = blank(); if (Array.isArray(r?.song)) r.song.forEach((q, i) => { const v = q && i < LINE && V[q.id]; if (v && v.k !== 'vow') s[i] = { id: q.id, lv: clamp(q.lv | 0, 1, v.max), t: q.t || '' }; }); else { const l = []; for (const id of r?.verses || []) { const v = V[id], h = l.find(q => q.id === id); if (!v || v.k === 'vow') continue; if (h) h.lv = Math.min(v.max, h.lv + 1); else l.push({ id, lv: 1, t: '' }); } l.slice(0, LINE).forEach((q, i) => { s[i] = q; }); } if (!s.some(Boolean)) s[2] = { id: 'third', lv: 1, t: '' }; return { song: s, open: opens(s, clamp(r?.open || 4, 4, LINE)), vows: (r?.vows || r?.verses || []).filter(id => V[id]?.k === 'vow') }; }
export const written = (r) => (r?.song || []).filter(Boolean), learnt = (r) => [...new Set([...written(r).map(q => q.id), ...(r?.vows || [])])];
// put a verse down on a note. The same one again goes deeper. Whatever stood there moves to the next free note, if there is one
export function jot(r, v, i) { const s = r.song, q = s[i]; if (q?.id === v.id) { if (q.lv < v.max) q.lv++; return -1; } const e = q ? s.findIndex((x, j) => !x && j < r.open) : -1; if (e >= 0) s[e] = q; s[i] = { id: v.id, lv: 1, t: r.land || '' }; return e; }
// where it would go if you said nothing: deeper, if you have it. Else the first that is free. Else the quietest
export function best(r, v) { const s = r.song, n = r.open, j = s.findIndex((q, i) => q?.id === v.id && q.lv < v.max && i < n); if (j >= 0) return j; const t = beside(s, v.id, n); if (t >= 0) return t; const e = s.findIndex((q, i) => !q && i < n); /* the place beside the one it belongs to is taken: whoever stands there moves up, unless that would part two others */ if (e >= 0) { for (const [m] of mates(v.id)) { const j = s.findIndex(q => q?.id === m); if (j >= 0) for (const i of [j + 1, j - 1]) if (i >= 0 && i < n && s[i] && !ends(s, i) && !ends(s, i + 1)) return i; } return e; } const k = loud(s, n); let b = 0; for (let i = 1; i < n; i++) if (k[i] < k[b] && !V[s[i].id].sign || V[s[b].id].sign) b = i; return b; }
// a hunt begins with the one verse the blade already knows
export const begin = (form) => { const s = blank(); s[2] = { id: FIRST[form] || 'third', lv: 1, t: '' }; return s; };

// somebody else's song, every note of it, the same for everybody on that day. You may move things, and that is all
export function given(seed, rng, offer) { const r = { song: blank(), open: LINE }; for (let i = 0; i < LINE; i++) { const l = offer(rng, written(r), { rare: i > 7 }), v = l.find(q => q.k !== 'dark' && !r.song.some(x => x?.id === q.id)) || l[0]; let j = rng.f() * LINE | 0; while (r.song[j]) j = (j + 1) % LINE; r.song[j] = { id: v.id, lv: 1, t: '' }; } return r; }

// ------------------------------------------------ in the field
// the sign of a verse, brushed on the air where it happens
export function stamp(g, v, at, k = 1, T = 0.6) { const P = strokes(v.id), n = P.reduce((q, l) => q + l.length, 0), col = INK[v.k] || C.gold, z = clamp(0.42 + 0.1 * k, 0.5, 1.15), o = at.clone(); let t = 0;
  g.actors.push({ blow() {}, update(dt) { t += dt; return t < T; }, draw() { const e = g.gfx.cam.matrixWorld.elements, u = t / T, a = smooth(1, 0.55, u), s = z * (1 + 0.12 * u), far = clamp(o.distanceTo(g.gfx.cam.position) / 9, 0.8, 2.2), S = s * far; let left = Math.ceil(n * smooth(0, 0.3, u)); for (const l of P) { if (left < 2) break; const q = l.slice(0, left).map(([x, y]) => v3(o.x + (e[0] * x - e[4] * y) * S, o.y + (e[1] * x - e[5] * y) * S + u * 0.3, o.z + (e[2] * x - e[6] * y) * S)); left -= l.length; if (q.length < 2) continue; g.fx.line(q, 0.12 * S, C.dark, 0.85 * a); g.fx.line(q, 0.055 * S, col, a); } } }); }

// what a verse that is awake may listen for
const HEAR = ['swing', 'hit', 'kill', 'deflect', 'hurt', 'shout', 'draw', 'still', 'shell', 'drill', 'voice', 'dash', 'ghost', 'plunge', 'fist', 'bite', 'matekill', 'kinkill', 'death', 'tick', 'begin', 'block', 'throw'];
export class Song {
  constructor(p) { this.p = p; this.s = blank(); this.len = 4; this.k = loud(this.s); this.n = 0; this.at = -9; this.lit = 0; this.fell = 0; this.fallT = -9; this.full = -9; this.big = 1; this.up = new Map(); this.hw = null; this.pre = 0; this.hot = []; this.howls = 0;
    for (const n of ['parry', 'ghost', 'volley', 'leap']) p.on(n, (_, f) => { this.note(f); if (n === 'parry' && p.exact && !p.g.finale) { p.exact = 0; this.more(f); } if (n === 'ghost' && p.ghX && !p.g.finale) { p.ghX = 0; this.more(f); } }); p.on('whole', (_, f) => this.more(f)); p.on('kill', (_, f) => { const t = p.g.time; if (f.open > 0 && t - (this.kt ?? -9) > 4 && !p.g.finale) { this.kt = t; this.more(f, 0.05); } }); for (const n of HEAR) p.on(n, (_, ...a) => this.hear(n, a)); p.on('hurt', (_, d, o) => { if (d > 3 && o?.src && o.src !== p && (o.src.team ?? 1) !== (p.team || 0)) this.miss(); }); }
  get g() { return this.p.g; } get mine() { return this.p === this.p.g.P || this.heard; }
  get ready() { return this.n > 0 && ENDS.includes(this.n) && !this.hw && !this.g.finale; }
  get whole() { return this.n >= this.len; }
  // how many verses of a school are written on it
  of(k) { let n = 0; for (let A_ = this.s, I_ = 0; I_ < A_.length; I_++) { const q = A_[I_]; if (q && V[q.id].k === k) n++; } return n; }
  // how many bars are behind you
  get bars() { return this.n >= LINE ? 4 : ENDS.filter(e => e <= this.n).length; }
  write(s, open) { const n = this.n; this.wr = 1; this.to(0); this.wr = 0; this.s = blank(); s.forEach((q, i) => { if (q && i < LINE) this.s[i] = { ...q }; }); s = this.s; this.len = open; this.k = loud(s, open); this.to(Math.min(n, open)); }

  // ---- what is awake. Everything written before this note is, and nothing after it
  to(n) { this.n = n; for (const i of [...this.up.keys()]) if (i >= n && !(this.s[i] && V[this.s[i].id].way && !this.wr)) this.sleep(i); /* a way of fighting does not come and go with the song */ for (let i = 0; i < LINE; i++) if (!this.up.has(i) && this.s[i] && (i < n && V[this.s[i].id].held || V[this.s[i].id].way && !this.wr)) this.wake(i); }
  wake(i) { const p = this.p, v = V[this.s[i].id], k = this.k[i], m = { i, v, k, x: v.q(k), l: {}, a: {} }; if (v.mul) { const o = v.mul(m.x); for (const q in o) lean(p, m, q, o[q]); } if (v.plus) { const o = v.plus(m.x); for (const q in o) { p.m[q] = (p.m[q] || 0) + o[q]; m.a[q] = o[q]; } } v.wake?.(p, m); this.up.set(i, m); }
  sleep(i) { const p = this.p, m = this.up.get(i); this.up.delete(i); for (const q in m.l) p.m[q] /= m.l[q]; for (const q in m.a) p.m[q] -= m.a[q]; m.v.sleep?.(p, m); }
  hear(n, a) { if (!this.up.size) return false; let r = false; for (const m of [...this.up.values()]) { const f = m.v.on?.[n]; if (f && f(this.p, m.k, m, ...a) === true) r = true; } return r; }

  // ---- singing
  // an answer: a blow turned, a volley sent home, a blade let past at the last moment, a wave gone under your feet
  note(f) { const p = this.p, g = p.g; if (p.remote || g.time - this.at < 0.12) return; this.at = g.time; if (g.finale) { const i = Math.min(LINE - 1, this.n); this.n = i + 1; this.lit = 1; this.hot[i] = 1; if (i < this.len) this.say(i, f); else if (this.mine) g.au.sing?.(i); return; } if (this.hw) { this.pre = Math.min(4, this.pre + 1); return; } if (this.n >= this.len) { this.again(f); return; } this.sing(f); }
  // it is all sung and you have not howled. Every answer now rings the last bar again, half as loud. A hit takes that bar from you
  again(f) { const p = this.p, g = p.g, a = BARS[barOf(this.len - 1)], n = this.len - a, i = a + (this.rg = ((this.rg ?? -1) + 1) % n); this.lit = 1; this.hot[i] = 1; g.mode?.sang?.(p, i); if (i === n + a - 1) p.hook('rung', LINE - 1); const q = this.s[i]; if (q && V[q.id].go) this.say(i, f, { m: 0.5 }); else { if (this.mine) g.au.sing?.(i); g.fx.ring(p.center(v3()), UP, 0.3, 2.6, 0.5, 0.35, C.gold, 1); } }
  // done perfectly, it is worth the note after it as well
  more(f, t = 0.14) { this.g.after(t, () => { if (!this.p.dead && !this.p.away) this.note(f); }); }
  sing(f) { const i = this.n; this.lit = 1; this.to(i + 1); this.hot[i] = 1; this.say(i, f); { /* behind a gate the land sings your verses back */ const E = this.g.mode?.node?.ear, v = this.s[i] && V[this.s[i].id]; if (E && v?.k === E.sc && v.go) this.g.after(0.22, () => { if (!this.p.dead && this.s[i]) { this.hot[i] = 1; this.say(i, f, { echo: 1, m: 0.7 }); } }); } this.signs(i, f); this.p.hook('sung', i); this.g.mode?.sang?.(this.p, i); if (this.n < this.len && ENDS.includes(this.n) && !this.hw) this.g.fx.ring(this.p.center(v3()), UP, 0.4, 3.4, 0.7, 0.5, C.gold, 1); if (this.n >= this.len && !this.hw) { const g = this.g; g.after(0.25, () => { if (!this.ready) return; g.fx.ring(this.p.center(v3()), UP, 0.4, 5, 1, 0.6, C.gold, 1.3); if (this.mine) g.au.whole?.(this.p.pos); }); } }
  // whoever it is meant for: the one you answered, or the nearest you are facing
  who(f) { const p = this.p, t = p.team || 0; if (f?.hurt && f.T && !f.dead && f.team !== t) return f; if (p.tgt && !p.tgt.dead && p.tgt.team !== t) return p.tgt; let b = null, s = 1e9; for (const e of p.g.fighters) { if (e.dead || e.team === t || e.T.thing) continue; const d = e.pos.distanceTo(p.pos); if (d > 24) continue; const q = d * (1.5 - _a.subVectors(e.pos, p.pos).setY(0).normalize().dot(p.FF) * 0.5); if (q < s) { s = q; b = e; } } return b; }
  // the note sounds, and what is written on it happens
  say(i, f, o = {}) { const p = this.p, g = p.g; let q = this.s[i], v = q && V[q.id], k = this.k[i] * (o.m || 1); if (!v && p.thread) for (let j = i - 1; j >= 0; j--) if (V[this.s[j]?.id]?.go) { q = this.s[j]; v = V[q.id]; k = this.k[j] * 0.5; break; } if (this.mine && !o.mute) g.au.sing?.(i, q?.t, k, undefined, v?.k); if (!v) { if (!o.echo) g.fx.ring(p.center(v3()), UP, 0.3, 1.8, 0.4, 0.3, C.gold, 0.7); return; } const e = this.who(f), c = v.go && e ? e.center(v3()).setY(e.pos.y + Math.min(5, (e.h || 1.8)) + 0.75) : p.center(v3()).setY(p.pos.y + 2.5); stamp(g, v, c, k); if (v.go) g.after(o.now ? 0 : 0.07, () => { if (!p.dead && !p.away) v.go(p, e && !e.dead ? e : this.who(f), k, v.q(k)); }); if (v.go && !o.echo) sung(p, i, e, o.m || 1, this); else if (v.held && o.howl) this.pulse(v, k); }
  // the signs: what the neighbours do when this one is sung
  signs(i, f, h) { const g = this.g, id = this.s[i]?.id, go = (j, t) => { if (this.s[j] && j < (h ? this.hw?.at.length ?? this.len : this.len) && V[this.s[j].id].go) g.after(t, () => { this.hot[j] = 1; this.say(j, f, { echo: 1, howl: h }); }); }; if (id === 'repeat') for (let j = Math.max(0, i - 3), n = 1; j < i; j++, n++) go(j, n * 0.15); if (id === 'chord') { go(i - 1, 0.1); go(i + 1, 0.16); } if (id === 'grace' && !h) g.after(0.26, () => { if (this.n === i + 1 && this.n < this.len && !this.hw && !this.p.dead) this.sing(f); }); }
  // a verse that is only awake still has a voice when all of it is sung
  pulse(v, k) { const p = this.p, g = p.g, r = 4.5 + 0.4 * k, t = p.team || 0; g.fx.ring(p.center(v3()), UP, 0.4, r, r * 0.35, 0.4, INK[v.k], 1.1); for (const f of g.fighters) if (f.team !== t && !f.dead && f.pos.distanceTo(p.pos) < r + f.r) f.hurt(12 * k * p.m.dmg, { src: p, kind: 'song', poise: 40, dir: _a.subVectors(f.pos, p.pos).setY(0).normalize().clone() }); }

  // ---- losing it
  miss() { const g = this.g, n = this.n; if (!n || this.hw || g.finale || this.p.remote) return; let b = [...BARS, LINE].filter(q => q <= n).pop(); if (n >= this.len && n > 4) b = BARS[barOf(n - 1)]; if (this.soft || g.app?.run?.diff === 'pup') b = Math.max(b, n - 1); if (this.up.size && [...this.up.values()].some(m => m.v.id === 'paper')) b = 0; for (let i = 0; i < n; i++) if (this.s[i]?.id === 'hold') b = Math.max(b, i + 1); this.drop(b); }
  // something that wants what you were saving. It takes a bar, and you may have it back
  stolen() { const n = this.n; return n && !this.hw ? this.drop([...BARS].filter(q => q < n).pop() || 0) : 0; }
  given(n) { if (!n || this.p.dead || this.hw || this.g.finale) return; this.to(Math.min(this.len, this.n + n)); this.lit = 1; if (this.mine) this.g.au.sing?.(this.n - 1); }
  drop(b) { const n = this.n; if (b >= n) return 0; if (this.p.soil && this.mine) for (let i = b, t = 0; i < n; i++) if (V[this.s[i]?.id]?.go) this.g.after(t++ * 0.1, () => { this.hot[i] = 1; this.say(i, null, { m: 0.5 }); }); this.fell = n - b; this.was = n; this.fallT = this.g.time; this.to(b); if (this.mine) this.g.au.lose?.(n - b); return n - b; }

  // ---- all of it
  howl() { if (!this.ready || this.p.remote) return false; const p = this.p, g = p.g, L = this.n, b = barOf(L - 1), c = g.crowd_, st = c?.R?.st ?? 0.36, t = p.team || 0; let u = st; while (u > 0.24) u /= 2; const T = (c?.now ?? g.time) + (c?.even?.(1, 0.4) ?? 0.4), at = Array.from({ length: L }, (_, i) => (barOf(i) * N8 + STEPS[barOf(i)][i - BARS[barOf(i)]]) * u), end = T + at[L - 1] + 0.7; this.hw = { T, at, end, i: 0, s: 0, u, b, was: c?.now ?? g.time, l: [] }; this.pre = 0; this.howls++;
    const R = [10, 13, 16, 20][b], S = [1, 1.3, 1.7, 2.2][b], o = p.center(v3()); p.rage = Math.max(p.rage, end - this.hw.was + 1); p.br = p.maxbr; p.hp = Math.min(p.maxhp, p.hp + p.maxhp * [0.04, 0.08, 0.12, 0.2][b]); p.inv = Math.max(p.inv, 0.5 + 0.17 * b); g.au.voice('howl', p.pos); if (b > 1) g.after(0.2, () => g.au.voice('howl', p.pos, 0.75)); if (b > 2) g.au.voice('howl', p.pos, 1.5); g.au.play('peal', p.pos, 0.8 + 0.4 * b); if (this.mine) { g.app.input?.feel?.('howl'); g.slowT = Math.max(g.slowT, 0.2 + 0.16 * b); g.app.gfx.fin.uKick.value = Math.max(g.app.gfx.fin.uKick.value, 0.3 + 0.23 * b); } g.shake(0.35 + 0.22 * b); this.full = g.time; this.big = [0.35, 0.55, 0.8, 1][b]; for (let i = 0; i <= b; i++) g.after(i * 0.11, () => g.fx.ring(o, UP, 2.4, R * (0.8 + 0.15 * i), 0.7 + 0.2 * b, 0.8, i % 2 ? C.gold : p.bcHot, 0.9));
    for (const w of g.wolves) if (w.owner === p) { if (b > 1) w.howl(); else { w.rage = Math.max(w.rage, 4 + b); g.after(0.3, () => g.au.voice('howl', w.pos, 1.7)); } } for (const q of g.kin) if (q.owner === p && b > 1) q.howl(); for (const f of g.fighters) if (f.team === t && !f.dead) { f.rage = true; f.hp = Math.min(f.maxhp, f.hp + f.maxhp * (b > 2 ? 1 : 0.2 + 0.2 * b)); } if (b > 2 && this.mine) g.hud?.banner('HOWL'); p.cryT = 1e-3; p.cryB = b; p.hook('howl', b); g.ground?.howl?.(p.pos, R * 1.5, b); g.mode?.howled?.(p, b);
    if (g.crowd_) g.crowd_.v = null; for (const f of g.fighters) { if (f.team === t || f.dead || f.pos.distanceTo(p.pos) > R + f.r) continue; if (g.net?.client) { g.net.parried(f, 0.6); continue; } f.atk = null; f.tele = 0; f.vol = null; g.dropToken(f); if (f.type === 'giant' || f.T.thing) continue; f.stagT = Math.max(f.stagT || 0, (f.T.boss || f.isRival ? 0.55 : rnd(0.9, 1.1)) * S); f.stagDir?.subVectors(f.pos, p.pos).setY(0).normalize(); if (f.T.gun) f.rel = Math.max(f.rel || 0, 1.5 + S); } howlOut(p, b); return true; }
  // note by note, where the tune has them
  play(i) { const h = this.hw, p = this.p, g = p.g, t = p.team || 0; const l = g.fighters.filter(f => f.team !== t && !f.dead && !f.T.thing && f.pos.distanceTo(p.pos) < 26).sort((a, b) => a.pos.distanceToSquared(p.pos) - b.pos.distanceToSquared(p.pos)).slice(0, 5), f = p.tgt && !p.tgt.dead && i % 2 ? p.tgt : l[i % (l.length || 1)]; this.hot[i] = 1.5; this.lit = 1; if (i === BARS[barOf(i)]) { g.shake(0.16 + 0.1 * barOf(i)); g.fx.ring(p.center(v3()), UP, 0.5, 5 + 3 * barOf(i), 1.4, 0.5, C.gold, 1); } this.say(i, f, { mute: 1, howl: 1, now: 1 }); this.signs(i, f, 1); h.i = i + 1; }
  update(dt) { this.lit = Math.max(0, this.lit - dt * 2.4); for (let i = 0; i < this.hot.length; i++) if (this.hot[i] > 0) this.hot[i] = Math.max(0, this.hot[i] - dt * 2.2); const h = this.hw, p = this.p, g = p.g; if (!h) return; const now = g.crowd_?.now ?? g.time, j = now - h.was; h.was = now; if (j < -0.02 || j > 0.4) { const d = j - Math.min(0.05, dt); h.T += d; h.end += d; } if (p.dead) { this.over(); return; } const L = h.at.length, lat = this.mine ? g.au.place?.()?.lat ?? 0 : 0;
    while (h.s < L && now > h.T + h.at[h.s] - 0.13) { const i = h.s++; if (this.mine) g.au.sing?.(i, this.s[i]?.t, this.k[i], h.T + h.at[i] + lat, V[this.s[i]?.id]?.k); } while (h.i < L && now >= h.T + h.at[h.i]) this.play(h.i); if (now > h.end) { howlEnd(p, h.b); this.over(); } }
  // and then it is quiet, and you begin again
  over() { const L = this.hw?.at.length ?? this.len; this.hw = null; const d = this.s.findIndex((q, i) => q?.id === 'dacapo' && i < L); this.to(d > 0 ? Math.min(d, 7) : 0); this.fell = 0; const n = this.pre; this.pre = 0; for (let i = 0; i < n; i++) this.g.after(0.1 + i * 0.16, () => { if (!this.p.dead && !this.hw && this.n < this.len) this.sing(null); }); }
}

// ------------------------------------------------ in the sky
let yaw = 0, vis = 0, el = 0.27, hush = 0;
// the wolf up there. It has as many stars as your song has notes. It keeps to the left of where you are looking, and is never in a hurry to get there
export function skywolf(g, dt) { const P = g.P, S = P?.wsong, u = g.gfx.pComp?.u; howlSky(g.gfx, g, dt); if (!u || !S) return; const D = 3.4, t = g.time - S.full, on = t < D, open = g.finale ? LINE : S.len, h = S.hw; const want = g.finale?.end ? 1 : P.away || g.scene || P.dead ? 0 : on || h || S.n || g.combat > 0.2 ? 1 : 0.4; vis = damp(vis, want, 4, dt);
  let o = P.ay + 0.42 - yaw; o = Math.atan2(Math.sin(o), Math.cos(o)); if (Math.abs(o) > 1.4 && !S.n && !on) yaw += o; else if (Math.abs(o) > 0.12) yaw += (o - Math.sign(o) * 0.12) * (1 - Math.exp(-3 * dt)); el = damp(el, clamp(0.265 + (P.ap || 0) * 0.45, 0.19, 0.75), 2, dt);
  const B = S.big ?? 1, F = on ? smooth(0, 0.25, t) * smooth(3.3, 2.3, t) * B : 0, big = 1 + 0.42 * B * (on ? smooth(0, 0.7, t) * smooth(3.4, 2.6, t) : 0), e = Math.max(0.12, el - (big - 1) * 0.11), s = Math.sin(yaw), c = Math.cos(yaw); u.uWfC.value.set(s * Math.cos(e), Math.sin(e), c * Math.cos(e)); u.uWfR.value.set(-c, 0, s); u.uWf.value.set(on && !h ? open : S.n, S.lit, F, vis); u.uWg.value.set(on ? 0 : S.fell, clamp((g.time - S.fallT) / 0.9), on ? t : 0, big); if (u.uWo) u.uWo.value = open; }
export const nowolf = (gfx) => { howlSky(gfx, null, 0); const u = gfx.pComp?.u; if (u) { u.uWf.value.w = 0; u.uSk.value.set(0, 9, 0, 0); } vis = hush = 0; };
// The sky hears the music too: every big drum goes out across it from the sun. When nothing sounds it lies flat
export function skybeat(g, dt) { const u = g.gfx.pComp?.u, c = g.crowd_, R = c?.R; if (!u || !R) return; const want = g.still_ ?? (g.mute ? 1 : 0); hush = damp(hush, want, want > hush ? 1.1 : 1.8, dt); const N = R.n * 2; let s = Math.floor(c.pos), q = 0; while (q < N && !R.big.has(((s % N) + N) % N)) { s--; q++; } u.uSk.value.set(hush, (c.pos - s) * R.st, (c.src ? 1 : 0.5) * (0.4 + 0.6 * clamp(g.combat || 0)) * (1 - hush), 0); }
void _b;
