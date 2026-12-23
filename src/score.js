// Plays the score. Calm, fight and danger are three layers of one piece, always in time with each other, faded by what is happening.
import { bank } from './orchestra.js';
import { PIECES, arrange } from './pieces.js';
import { clamp, smooth, damp } from './util.js';

// g loudness, p place left to right, w how far back in the hall, a r swell and release, br how it opens, vb vibrato
export const MIX = {
  str: { g: 0.5, p: 0, w: 0.5, a: 0.14, r: 0.35, lp: 3600 }, low: { g: 0.5, p: 0.1, w: 0.3, a: 0.08, r: 0.3, lp: 1500 }, fid: { g: 0.36, p: -0.12, w: 0.34, a: 0.05, r: 0.14, lp: 5200, vb: 16, sl: 1 }, ney: { g: 0.36, p: 0.14, w: 0.5, a: 0.06, r: 0.16, vb: 13, sl: 1 },
  ah: { g: 0.42, p: 0, w: 0.75, a: 0.16, r: 0.45, vb: 5 }, oo: { g: 0.46, p: 0, w: 0.8, a: 0.24, r: 0.6 }, horn: { g: 0.5, p: 0.24, w: 0.5, a: 0.07, r: 0.22, lp: 1700, br: 1 }, brass: { g: 0.4, p: -0.2, w: 0.42, a: 0.035, r: 0.16, lp: 2600, br: 1 }, org: { g: 0.34, p: 0, w: 0.6, a: 0.02, r: 0.12 },
  oud: { g: 1.0, p: 0.3, w: 0.2 }, saz: { g: 0.95, p: -0.32, w: 0.18 }, harp: { g: 0.95, p: 0.36, w: 0.4 }, sant: { g: 0.75, p: -0.4, w: 0.34 }, bass: { g: 0.62, p: 0, w: 0.06 }, bell: { g: 0.5, p: -0.18, w: 0.6 }, glas: { g: 0.4, p: 0.28, w: 0.7 }, gam: { g: 0.5, p: 0.3, w: 0.4 },
  dum: { g: 0.66, p: 0.05, w: 0.14 }, tek: { g: 0.62, p: 0.22, w: 0.2 }, tai: { g: 0.62, p: -0.05, w: 0.3 }, tom: { g: 0.5, p: -0.24, w: 0.22 }, stk: { g: 0.55, p: 0.4, w: 0.24 }, shk: { g: 0.5, p: -0.35, w: 0.08 }, zil: { g: 0.34, p: 0.35, w: 0.3 }, clp: { g: 0.5, p: 0, w: 0.4 }, anv: { g: 0.4, p: -0.3, w: 0.4 }, cra: { g: 0.24, p: 0.15, w: 0.3 }, swl: { g: 0.26, p: -0.1, w: 0.3 }, stp: { g: 0.66, p: 0, w: 0.4 },
};
const HELD = new Set(['str', 'low', 'fid', 'ney', 'ah', 'oo', 'horn', 'brass', 'org']);
// how loud each layer stands for a given heat
export const layers = (I) => { const f = smooth(0.2, 0.42, I), d = smooth(0.6, 0.85, I); return [1 - 0.45 * f, 0.95 * (1 - f), f * (1 - 0.12 * d), d]; };
// so that every piece comes out as loud as the next
export const TRIM = { theme: 0.97, saffron: 0.93, glass: 1.16, ashen: 1.11, firs: 0.9, nave: 1.08, tide: 0.82, canyon: 1.0, marsh: 1.02, ribs: 1.05, bells: 1.03, wheat: 0.86, coast: 1.0, giant: 1.06, bore: 1.13, king: 0.99, organG: 1.34, queen: 1.0, rival: 0.97, conductor: 0.94, voices: 1.1, silence: 1.0 };

export class Score {
  constructor(au) { this.au = au; this.c = au.c; const c = this.c; this.buf = new Map(); this.asked = new Set(); this.decks = []; this.heat = 0.1; this.live = 0; const n = (v) => { const g = c.createGain(); g.gain.value = v; return g; };
    this.out = n(1); this.glue = c.createDynamicsCompressor(); this.glue.threshold.value = -20; this.glue.ratio.value = 2.6; this.glue.attack.value = 0.012; this.glue.release.value = 0.22; this.out.connect(this.glue); const up = n(1.9); this.glue.connect(up); up.connect(au.mus);
    // a stone hall: a few near walls, then a long tail that darkens as it goes
    const N = 3.4 * c.sampleRate | 0, ir = c.createBuffer(2, N, c.sampleRate); for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); let y = 0; for (let i = 0; i < N; i++) { const t = i / c.sampleRate; if (t < 0.016) continue; const a = 0.5 * Math.exp(-t * 2.2); y += ((Math.random() * 2 - 1) - y) * (0.12 + 0.6 * Math.exp(-t * 1.6)); d[i] = y * a; } for (const [t, g] of [[0.019, 0.5], [0.027, -0.4], [0.041, 0.32], [0.058, -0.24], [0.077, 0.18]]) d[(t + k * 0.0037) * c.sampleRate | 0] += g; }
    this.hall = c.createConvolver(); this.hall.buffer = ir; this.hall.connect(this.out); this.vib = c.createOscillator(); this.vib.frequency.value = 5.3; this.vib.start(); this.hand = this.bus(1); this._work(); }
  bus(v) { const c = this.c, dry = c.createGain(), wet = c.createGain(); dry.gain.value = wet.gain.value = v; dry.connect(this.out); wet.connect(this.hall); return { dry, wet, st: new Map(), v }; }
  fade(b, v, t, k) { if (Math.abs(b.v - v) < 0.004) return; b.v = v; b.dry.gain.setTargetAtTime(v, t, k); b.wet.gain.setTargetAtTime(v, t, k); }
  // ---- making the players
  _work() { this.B = bank(); try { this.w = new Worker(URL.createObjectURL(new Blob([`const b=(${bank.toString()})();onmessage=(e)=>{for(const j of e.data){const o=b.make(j);postMessage([j,o],o.d.map(d=>d.buffer));}}`], { type: 'text/javascript' }))); this.w.onmessage = (e) => this._got(...e.data); this.w.onerror = () => { this.w = null; const l = this.sent || []; this.sent = null; this._slow(l.filter(j => !this.buf.get(j[0])?.some(q => q[0] === j[1]))); }; } catch { this.w = null; } }
  _slow(l) { const go = () => { const j = l.shift(); if (!j) return; this._got(j, this.B.make(j)); setTimeout(go, 30); }; go(); }
  _got([k, m], o) { const b = this.c.createBuffer(o.d.length, o.d[0].length, this.B.SR); o.d.forEach((d, i) => b.copyToChannel(d, i)); let l = this.buf.get(k); if (!l) this.buf.set(k, l = []); l.push([m, b]); l.sort((x, y) => x[0] - y[0]); }
  need(set) { const l = this.B.jobs.filter(j => set.has(j[0]) && !this.asked.has(j[0])); for (const k of set) this.asked.add(k); if (!l.length) return; if (this.w) { (this.sent = this.sent || []).push(...l); this.w.postMessage(l); } else this._slow(l); }
  ready(k) { const l = this.buf.get(k); return !!l && l.length >= Math.min(3, this.B.jobs.filter(j => j[0] === k).length); }

  // ---- one note
  strip(b, i) { let s = b.st.get(i); if (!s) { const c = this.c, M = MIX[i]; const g = c.createGain(), p = c.createStereoPanner(), w = c.createGain(); g.gain.value = M.g; p.pan.value = M.p; w.gain.value = M.w; g.connect(p); p.connect(b.dry); p.connect(w); w.connect(b.wet); b.st.set(i, s = g); } return s; }
  note(b, i, m, t, d, v) { const l = this.buf.get(i); if (!l || this.live > 96) return; const c = this.c, M = MIX[i], held = HELD.has(i); let q; if (m < 0) q = l[Math.random() * l.length | 0]; else { q = l[0]; for (const x of l) if (Math.abs(x[0] - m) < Math.abs(q[0] - m)) q = x; } const s = c.createBufferSource(), g = c.createGain(); s.buffer = q[1]; const r = m < 0 ? 1 + (Math.random() - 0.5) * 0.03 : Math.pow(2, (m - q[0]) / 12); let head = s;
    if (held) { s.loop = true; const D = Math.max(d, 0.07), a = Math.min(M.a, D * 0.45), R = M.r; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); if (D > 0.7) g.gain.linearRampToValueAtTime(v * (M.br ? 0.72 : 0.88), t + D); else g.gain.setValueAtTime(v, t + D); g.gain.setTargetAtTime(0, t + D, R / 3); if (M.sl) { s.playbackRate.setValueAtTime(r * 0.985, t); s.playbackRate.exponentialRampToValueAtTime(r, t + 0.07); } else s.playbackRate.value = r;
      if (M.lp) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 0.5; const top = M.lp * (0.5 + 0.9 * v); if (M.br) { f.frequency.setValueAtTime(top * 0.35, t); f.frequency.linearRampToValueAtTime(top * 1.35, t + 0.1); f.frequency.setTargetAtTime(top * 0.7, t + 0.12, 0.3); } else f.frequency.value = top; s.connect(f); head = f; }
      if (M.vb && D > 0.32) { const vg = c.createGain(); vg.gain.setValueAtTime(0, t); vg.gain.setValueAtTime(0, t + 0.16); vg.gain.linearRampToValueAtTime(M.vb, t + 0.6); this.vib.connect(vg); vg.connect(s.detune); s.onended = () => { this.live--; this.vib.disconnect(vg); }; } s.start(t, Math.random() * 1.2); s.stop(t + D + R * 1.8); }
    else { s.playbackRate.value = r; g.gain.setValueAtTime(v, t); if (m >= 0 && i !== 'bell' && i !== 'glas') { const D = Math.max(0.5, d * 2.2); g.gain.setTargetAtTime(0, t + D, 0.25); s.start(t); s.stop(t + D + 1.4); } else s.start(t); }
    head.connect(g); g.connect(this.strip(b, i)); this.live++; if (!s.onended) s.onended = () => { this.live--; }; }

  // ---- which piece
  // full: 0 follows the fight. Otherwise it plays itself, building pass by pass
  play(k, full = 0) { if (!PIECES[k]) k = 'theme'; if (this.key === k) { this.full = full; return; } this.key = k; this.full = full; const a = arrange(k), t = this.c.currentTime; this.need(a.players); let at = 0; for (const d of this.decks) if (!d.out) { // the old piece finishes its bar, and the new one comes in on the next
      const bar = d.a.p.n || 16; let e = d.next ? d.next + ((bar - d.i % bar) % bar) * d.a.step : t; while (e > t + 2.6) e -= bar / 4 * d.a.step; e = Math.max(e, t + 0.12); at = Math.max(at, e); d.out = e + 2.4; for (const b of d.b) this.fade(b, 0, e, 0.4); d.until = e - 0.3; } this.decks.push({ at, k, a, b: [0, 1, 2, 3].map(() => this.bus(0.0001)), i: 0, next: 0, pass: 0, tr: TRIM[k] ?? 1 }); this.au.tune?.(a.p.root, a.sc); }
  stop() { this.key = null; const t = this.c.currentTime; for (const d of this.decks) if (!d.out) { d.out = t + 2.4; d.until = t; for (const b of d.b) this.fade(b, 0, t, 0.4); } }
  // a few bars of the wolf's tune over whatever is playing
  sting(kind) { const t = this.c.currentTime + 0.06, D = this.decks.find(d => !d.out), R = D ? D.a.p.root : 38; let r = R; while (r < 38) r += 12; while (r > 47) r -= 12; const L = kind === 'win' ? [[0, 0.2, 0], [0.2, 0.6, 7], [0.8, 0.2, 5], [1, 0.2, 7], [1.2, 2, 12]] : kind === 'lost' ? [[0, 0.7, 7], [0.7, 0.35, 5], [1.05, 0.35, 3], [1.4, 0.7, 2], [2.1, 2.6, 0]] : [[0, 0.35, 0], [0.35, 1.3, 7]]; this.need(new Set(['horn', 'brass', 'tai', 'bell', 'ah'])); for (const [s, d, m] of L) { this.note(this.hand, kind === 'win' ? 'brass' : 'horn', r + 12 + m, t + s, d, 0.8); if (kind === 'win') this.note(this.hand, 'horn', r + m, t + s, d, 0.7); } if (kind === 'win') { this.note(this.hand, 'tai', -1, t + 1.2, 1, 0.9); this.note(this.hand, 'bell', r + 12, t + 1.2, 4, 0.6); for (const m of [0, 7, 12, 16]) this.note(this.hand, 'ah', r + 12 + m, t + 1.2, 2, 0.4); } else this.note(this.hand, 'bell', r, t + (kind === 'lost' ? 2.1 : 0), 4, 0.6); }

  update(dt, I) { const c = this.c, now = c.currentTime; this.heat = damp(this.heat, I, I > this.heat ? 2.2 : 0.3, dt); this.calm = 1 + 0.85 * (1 - smooth(0.12, 0.45, this.heat));
    for (const d of this.decks) { if (d.out) { if (now > d.out) { for (const b of d.b) { b.dry.disconnect(); b.wet.disconnect(); } d.dead = 1; continue; } if (now > d.until) continue; }
      const p = d.a.p; if (!d.next) { const first = [...d.a.players].filter(i => i === p.pad || i === p.arp?.[0] || i === p.lead); if (!first.every(i => this.ready(i))) { d.w8 = (d.w8 || 0) + dt; if (d.w8 < 6) continue; } d.next = Math.max(now + 0.12, d.at || 0); }
      if (!d.out) { let h = this.heat; if (this.full) { const s = Math.floor(d.i / d.a.len * p.form.length); h = Math.min(1, [0.1, 0.18, 0.5, 0.62, 1, 1][Math.min(5, s + d.pass * p.form.length)] ?? 1); if (this.full < 2) h = Math.min(h, 0.52); } else if (p.boss) h = Math.max(h, 0.5); const L = layers(h); if (p.keep) L[0] = 1; d.b.forEach((b, i) => this.fade(b, L[i] * d.tr * (this.full || p.boss ? 1 : this.calm), now, L[i] > b.v ? 0.22 : 0.9)); }
      if (d.next < now - 0.4) { const s = Math.ceil((now + 0.05 - d.next) / d.a.step); d.next += s * d.a.step; d.i += s; }
      while (d.next < now + 0.3) { if (d.i >= d.a.len) { d.i %= d.a.len; d.pass++; } for (const [f, l, i, m, len, v] of d.a.steps[d.i]) { if (d.b[l].v < 0.03) continue; this.note(d.b[l], i, m, d.next + f * d.a.step + Math.random() * 0.007, len * d.a.step, v * (0.93 + Math.random() * 0.12)); } d.i++; d.next += d.a.step; } }
    if (this.decks.some(d => d.dead)) this.decks = this.decks.filter(d => !d.dead); }
}
