// Voices. Everybody in the game is somebody: each line that can be said was spoken once by that person's voice (tools/voices), and is fetched when it is wanted.
// A line that nobody has spoken is only a sound in the throat, and the words on the glass do the rest.
import { clamp } from './util.js';
import { LIST } from './voicelist.js';

// ---- whose voice. The named have their own. The pack and the Hollow share four, each a little higher or lower for the one who has it
const NAMED = { Haro: 'haro', Marrow: 'marrow', Tolla: 'tolla', 'Penny-for-it': 'penny', Auntie: 'auntie', Oren: 'oren', 'The Conductor': 'conductor', Issa: 'issa', 'The Duke of somewhere': 'duke', 'The man with the cart': 'cart', 'The jar': 'jar' };
const MEN = ['m1', 'm2'], WOMEN = ['w1', 'w2'], ANY = [...MEN, ...WOMEN], STYLE = { needle: 'w1', anvil: 'm1', gate: 'm2', storm: 'm2', kestrel: 'w2' };
const EVERY = [...Object.values(NAMED), ...ANY];
const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
/** o: { man } one of the pack, { rv, hollow } one of the Hollow. k: which voice, rate: how quick and how high, hollow: still behind the mask */
export function voiceOf(who, o = {}) { if (NAMED[who]) return { k: NAMED[who], rate: 1, hollow: 0, kin: [] }; const h = hash('throat ' + who), M = o.man, l = M?.sex === 1 ? WOMEN : M?.sex === 0 ? MEN : ANY, rv = o.rv && STYLE[o.rv.style]; return { k: rv || l[h % l.length], rate: M?.pitch ? clamp(1 + (M.pitch - 1.05) * 0.22, 0.95, 1.05) : 0.97 + (h >>> 8) % 7 * 0.01, hollow: o.hollow ? 1 : 0, kin: M?.sex === 1 ? WOMEN : M?.sex === 0 ? MEN : rv ? ANY : EVERY }; }

// ---- the recordings. b: which file, i, n: where in it, T: how long, p: the breaths in it, [at, how long]
let shelf = null; const GAP = 0.24;
const stock = () => { if (shelf) return shelf; shelf = new Map(); for (const r of LIST.split('\n')) { const c = r.indexOf(':'), b = r.slice(0, c); let i = 0; if (c > 0) for (const q of r.slice(c + 1).split(';')) { const [h, n, T, ...l] = q.split(' '), p = []; for (let j = 0; j < l.length; j += 2) p.push([l[j] / 100, l[j + 1] / 100]); shelf.set(h, { h, b, i, n: +n, T: T / 100, p }); i += +n; } } return shelf; };
export const find = (k, t) => stock().get(hash(k + '|' + t).toString(36));
// a line as a row of recordings. One with a name in it was spoken in pieces. t: which words each covers, at: where they begin
function row(k, t) { const c = find(k, t); if (c) return [{ c, t, at: 0 }]; const s = []; for (const m of t.matchAll(/[^\s][^]*?[.!?]+(?=\s|$)/g)) s.push([m[0], m.index]); if (s.length < 2) return null; const out = []; for (let i = 0; i < s.length;) { let n = s.length - i; for (; n > 0; n--) { const e = s[i + n - 1], w = t.slice(s[i][1], e[1] + e[0].length), q = find(k, w); if (q) { out.push({ c: q, t: w, at: s[i][1] }); break; } } i += n || 1; } return out.length ? out : null; }
const rows = new Map(), rowOf = (k, t) => { const id = k + '|' + t; let r = rows.get(id); if (r === undefined) { r = row(k, t); if (rows.size > 400) rows.clear(); rows.set(id, r); } return r; };
const length = (r) => r.reduce((a, q) => a + q.c.T, 0) + GAP * (r.length - 1);
// if this one never said it, somebody like them did
const spoken = ({ k, kin }, t) => { let r = rowOf(k, t); if (r && r[0].t.length > t.length * 0.4) return { k, r }; for (const q of kin) { const z = find(q, t); if (z) return { k: q, r: [{ c: z, t, at: 0 }] }; } return r ? { k, r } : null; };
/** how long the words are up for: as long as it takes to read them, and never less than it takes to say them */
export const long = (t) => { let T = 0; for (const k of EVERY) { const r = rowOf(k, t); if (r) T = Math.max(T, length(r) + 0.5); } return Math.max(1.7 + t.length * 0.052, T); };

// ---- the face. Which letter is being said and when: evenly over the time in which there is a voice, and the breaths belong to the stops. 2 wide, 3 open, 4 round, 1 a little, 0 shut
const LIP = (c, n) => 'aA'.includes(c) ? 3 : 'oOuUwW'.includes(c) ? 4 : 'eEiIyY'.includes(c) ? n === '' ? 1 : 2 : 'mMbBpP'.includes(c) ? 0 : 1;
function follow({ c, t }) { const w = [0], n = t.length; for (let i = 0; i < n; i++) w.push(w[i] + (/[aeiouy]/i.test(t[i]) ? 1.35 : /[a-z]/i.test(t[i]) ? 0.85 : 0.1)); const all = w[n], V = c.T - c.p.reduce((a, q) => a + q[1], 0) || 0.1, st = []; for (const m of t.matchAll(/[.!?,;:]+(?=\s)/g)) st.push(w[m.index + m[0].length] / all); const A = [[0, 0]]; let s = 0, off = 0; for (const [at, d] of c.p) { const g = (at - off) / V; off += d; let b = -1; for (let i = s; i < st.length; i++) if (Math.abs(st[i] - g) < 0.2 && (b < 0 || Math.abs(st[i] - g) < Math.abs(st[b] - g))) b = i; if (b >= 0) { s = b + 1; if (st[b] > A[A.length - 1][0]) A.push([st[b], g]); } } A.push([1, 1]);
  const warp = (x, a, b) => { let i = 1; while (i < A.length - 1 && A[i][a] < x) i++; const p = A[i - 1], q = A[i]; return p[b] + (q[b] - p[b]) * clamp((x - p[a]) / (q[a] - p[a] || 1), 0, 1); };
  return { when: (i) => { let x = warp(w[i] / all + 1e-6, 0, 1) * V; for (const [at, d] of c.p) if (x >= at - 0.011) x += d; return x; }, lip: (x) => { let v = x; for (const [at, d] of c.p) { if (x >= at && x < at + d) return 0; if (x >= at + d) v -= d; } const u = warp(v / V, 1, 0) * all; let a = 0, b = n; while (a < b - 1) { const m = (a + b) >> 1; if (w[m] <= u) a = m; else b = m; } return LIP(t[a], (t[a + 1] || ' ').trim()); } }; }
function plan(r, rate) { const T = length(r) / rate, lips = new Uint8Array(Math.ceil(T * 25) + 1), when = []; let at = 0; for (const q of r) { const f = follow(q); for (const m of q.t.matchAll(/[A-Za-z][A-Za-z']*/g)) when.push([q.at + m.index, (at + f.when(m.index)) / rate]); for (let j = Math.ceil(at / rate * 25); j < (at + q.c.T) / rate * 25 && j < lips.length; j++) lips[j] = f.lip(j / 25 * rate - at); at += q.c.T + GAP; } return { T, lips, when }; }

// what people say to nobody in particular, and what they call out. No words are put up for these, so there is nothing in them that you would miss
export const BARK = {
  mutter: ['Mm, well now.', 'Oh, I know, I know.', 'So I said no.', 'Is it, though?', 'Right you are.', 'And then, off he went.', 'You would, would you?', 'Hm, maybe so.', 'It was only the one.', 'Well, that is what I heard.', 'I would not say that.', 'Pass me that, would you?', 'He never did.', 'That is what she said, too.', 'Not in this weather.', 'You could be right.', 'I had one just like it.', 'All the way down to the river.'],
  hail: ['Ho there!', 'There you are.', 'Oh, hello.', 'Hey, wolf.', 'Up already?', 'Good to see you.'], hup: ['Ready!', 'There!', 'Go on!', 'Now!'], aye: ['Aye!', 'Right!', 'On it!', 'Going!', 'With you!', 'Yes!'], ha: ['Oh, very good!', 'That is a good one!', 'Oh, stop it!', 'You did not!'] };
export class Speech {
  constructor(au) { this.au = au; this.buf = new Map(); this.box = new Map(); this.line = null; this.busy = 0; this.mt = 0; this.n = 0; }
  // the line, ready to be said: how long it takes and what the lips do
  read(who, t, o = {}) { const V = voiceOf(who, o), s = spoken(V, t) || { k: V.k, r: rowOf(V.k, 'Mm.') }; const p = s.r ? plan(s.r, V.rate) : { T: 0.6, lips: [], when: [] }; return { V, r: s.r || [], ...p }; }
  // somebody says something, and the words are on the glass. Whoever was speaking stops. p may come a moment later, from the body that says it (from)
  say(who, t, p = null, o = {}) { const r = this.read(who, t, o); this.hush(); const l = this.line = { ...r, who, t, p, at: performance.now() }; if (this.au.on && l.r.length) this.take(l.r).then((b) => { if (this.line === l && performance.now() - l.at < 4000) this.start(l, b); }, () => {}); return l; }
  from(p) { const l = this.line; if (!l || performance.now() - l.at > 120) return null; if (!l.src) l.p = p; return l; }
  get on() { const l = this.line; return !!l && performance.now() - l.at < l.T * 1000 + 150; }
  // the recordings one behind the other, from t on. Gives back the last of them
  play(r, b, t, rate, to) { let s = null; const all = []; r.forEach((q, i) => { s = this.au.c.createBufferSource(); s.buffer = b[i]; s.playbackRate.value = rate; s.connect(to); s.start(t); all.push(s); t += (q.c.T + GAP) / rate; }); return all; }
  start(l, b) { const au = this.au, c = au.c, t = c.currentTime + 0.01, e = au.ear; let p = l.p; if (p) { /* the words are yours to read, so the voice is never too far off to hear */ const dx = p.x - e.x, dy = p.y + 1.5 - e.y, dz = p.z - e.z, d = Math.hypot(dx, dy, dz) || 1, k = Math.min(1, 6 / d); p = { x: e.x + dx * k, y: e.y + dy * k, z: e.z + dz * k }; } const o = au._out(p, 1, au.talk); if (!o) return; const g = c.createGain(); g.gain.value = 1.38; g.connect(o); let to = g;
    if (l.V.hollow) { /* through a mask: the top is gone, and it is close to the wood */ const f = c.createBiquadFilter(), m = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 2900; f.Q.value = 0.5; m.type = 'peaking'; m.frequency.value = 520; m.Q.value = 0.9; m.gain.value = 3.5; f.connect(m); m.connect(g); to = f; }
    /* it had to be fetched, so the clock and the face begin now */ if (performance.now() - l.at > 60) { l.at = performance.now(); if (l.ft?.lips === l.lips) l.ft.say = l.T; } l.src = this.play(l.r, b, t, l.V.rate, to); l.g = g; l.src[l.src.length - 1].onended = () => { o.disconnect(); };
    /* the band leans back for it. The blows and the warnings are not touched */ const G = au.bow2?.gain; if (G) { G.cancelScheduledValues(t); G.setTargetAtTime(0.62, t, 0.12); G.setTargetAtTime(1, t + l.T, 0.35); } }
  hush() { const l = this.line; this.line = null; if (!l?.g) return; const t = this.au.c.currentTime; if (!l.end) { l.end = 1; l.g.gain.setTargetAtTime(0, t, 0.03); try { for (const s of l.src) s.stop(t + 0.18); } catch { /* it is over */ } const G = this.au.bow2?.gain; if (G) { G.cancelScheduledValues(t); G.setTargetAtTime(1, t + 0.15, 0.35); } } }
  // half a sentence to a neighbour, too low to follow. Never while somebody is telling you something, and never the same thing twice running
  mutter(man, p, k = 0.24, kind = 'mutter') { const n = performance.now(), low = kind === 'mutter'; if (!this.au.on || this.on || n < this.mt || this.busy > (low ? 0 : 2)) return; this.mt = n + (low ? 1900 : 260); const V = voiceOf(man.n, { man }), l = BARK[kind]; let r = null; for (let i = 0; i < l.length && !r; i++) { const q = find(V.k, l[(this.n = this.n * 5 + 7 & 0xffff) % l.length]); if (q && q !== this.was) r = [{ c: this.was = q }]; } r ||= rowOf(V.k, 'Mm.'); if (r) this.aside(r, V, p, k, low); }
  hail(man, p) { this.mutter(man, p, 0.7, 'hail'); } aye(man, p) { this.mutter(man, p, 0.75, 'aye'); }
  shout(man, p, k = 1) { this.mutter(man, p, 0.75 * k, 'hup'); }
  laugh(man, p, k = 0.7) { this.mutter(man, p, k, 'ha'); }
  aside(r, V, p, k, low) { this.busy++; this.take(r).then((b) => { const au = this.au, o = au._out(p, k * 1.2, au.talk); if (!o) { this.busy--; return; } let to = o; if (low) { to = au.c.createBiquadFilter(); to.type = 'lowpass'; to.frequency.value = 1500; to.Q.value = 0.4; to.connect(o); } this.play(r, b, au.c.currentTime + 0.01, V.rate, to)[0].onended = () => { this.busy--; o.disconnect(); }; }, () => { this.busy--; }); }
  // what is called out in a fight is fetched before anybody calls it
  warm() { const b = find('m1', 'Mm.')?.b; if (b) this.crate(b).catch(() => {}); }
  // ---- fetching. Whole files are kept, and the last forty recordings are kept ready to play. The one-file build has the files inside it
  crate(b) { let q = this.box.get(b); if (!q) { const e = globalThis.document?.getElementById?.('voice-' + b); q = e ? Promise.resolve().then(() => Uint8Array.from(atob(e.textContent.trim()), (c) => c.charCodeAt(0)).buffer) : fetch(new URL(`../assets/voices/${b}.bin`, import.meta.url)).then(r => { if (!r.ok) throw new Error('no voices: ' + r.status); return r.arrayBuffer(); }); this.box.set(b, q); q.catch(() => this.box.delete(b)); } return q; }
  take(r) { return Promise.all(r.map(({ c }) => { let q = this.buf.get(c.h); if (q) this.buf.delete(c.h); else { q = this.crate(c.b).then(a => new Promise((ok, no) => { this.au.c.decodeAudioData(a.slice(c.i, c.i + c.n), ok, no)?.catch?.(no); })); q.catch(() => this.buf.delete(c.h)); } this.buf.set(c.h, q); for (const k of this.buf.keys()) { if (this.buf.size <= 40) break; this.buf.delete(k); } return q; })); }
}
// the face goes with it. f: a body with a face, l: what say() gave back
export function mouth(f, l, t) { const ft = f?.fit || f?.m?.fit || f?.rig?.fit || f?.m?.rig?.fit; if (!ft || !l) return; ft.say = ft.sayT = l.T; ft.lips = l.lips; ft.words = t ?? l.t; l.ft = ft; }
