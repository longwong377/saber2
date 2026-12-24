// The players. Every instrument is made here from strings, skins, metal and breath, once, off the main thread.
// Everything lives inside one function so it can be handed to a worker as text.
export function bank() {
  const SR = 32000, T = Math.PI * 2; let sd = 7; const rnd = (a = 1, b) => { sd = (sd * 16807) % 2147483647; const r = sd / 2147483647; return b === undefined ? r * a : a + r * (b - a); };
  const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
  // a resonant body, as a curve over frequency
  const body = (pk) => (f) => { let s = 0.1; for (const [c, w, g] of pk) s += g * Math.exp(-((Math.log2(f / c) / w) ** 2)); return s; };
  const norm = (chs, pk) => { let m = 1e-6; for (const c of chs) for (let i = 0; i < c.length; i++) { const a = Math.abs(c[i]); if (a > m) m = a; } const k = pk / m; for (const c of chs) for (let i = 0; i < c.length; i++) c[i] *= k; return chs; };
  // one filter, run over a buffer in place. wrap: twice round, so a loop has no seam
  const biq = (d, type, f, Q, gain = 0, wrap = 0) => { const w = T * Math.min(f, SR * 0.45) / SR, al = Math.sin(w) / (2 * Q), c = Math.cos(w), A = Math.pow(10, gain / 40); let b0, b1, b2, a0, a1, a2; if (type === 'lp') { b1 = 1 - c; b0 = b2 = b1 / 2; a0 = 1 + al; a1 = -2 * c; a2 = 1 - al; } else if (type === 'hp') { b1 = -(1 + c); b0 = b2 = -b1 / 2; a0 = 1 + al; a1 = -2 * c; a2 = 1 - al; } else if (type === 'bp') { b0 = al; b1 = 0; b2 = -al; a0 = 1 + al; a1 = -2 * c; a2 = 1 - al; } else { b0 = 1 + al * A; b1 = -2 * c; b2 = 1 - al * A; a0 = 1 + al / A; a1 = -2 * c; a2 = 1 - al / A; } let x1 = 0, x2 = 0, y1 = 0, y2 = 0; for (let r = wrap ? 0 : 1; r < 2; r++) for (let i = 0; i < d.length; i++) { const x = d[i], y = (b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0; x2 = x1; x1 = x; y2 = y1; y1 = y; if (r) d[i] = y; } return d; };
  const noise = (n) => { const d = new Float32Array(n); for (let i = 0; i < n; i++) d[i] = rnd(-1, 1); return d; };

  // ---- held sounds: many players a hair apart, every one closing its own circle so the loop has no seam
  const TB = 2048;
  function held(m, { src, bod, voices = 5, cents = 9, vib = 0.12, vr = 5.4, stereo = true, air = 0, airF = 2, airQ = 3, secs = 2 }) {
    const f = hz(m), N = SR * secs | 0, tab = new Float32Array(TB + 1), H = Math.min(60, Math.floor(SR * 0.44 / f)); for (let h = 1; h <= H; h++) { const a = src(h, f) * bod(f * h), ph = rnd(T); for (let i = 0; i < TB; i++) tab[i] += a * Math.sin(T * h * i / TB + ph); } tab[TB] = tab[0];
    const chs = []; for (let c = 0; c < (stereo ? 2 : 1); c++) { const d = new Float32Array(N); for (let v = 0; v < voices; v++) { const dt = voices > 1 ? ((v / (voices - 1)) * 2 - 1) * cents * rnd(0.75, 1.1) : 0; const cyc = Math.round(f * Math.pow(2, dt / 1200) * secs), vc = Math.max(1, Math.round((vr + rnd(-0.7, 0.7)) * secs)), vp = rnd(T), dep = vib * rnd(0.7, 1.3) * f * 0.0594 / vr / secs * secs, p0 = rnd(TB), am = rnd(0.7, 1), ac = 1 + (rnd(3) | 0), ap = rnd(T); for (let i = 0; i < N; i++) { const u = i / N; let p = (cyc * u + dep / T * T * Math.sin(T * vc * u + vp) * 0.16) * TB + p0; p -= Math.floor(p / TB) * TB; const q = p | 0, k = p - q; d[i] += (tab[q] + (tab[q + 1] - tab[q]) * k) * am * (1 + 0.16 * Math.sin(T * ac * u + ap)); } } if (air) { const n = noise(N); biq(n, 'bp', Math.min(f * airF, 9000), airQ, 0, 1); let e = 0; for (let i = 0; i < N; i++) e = Math.max(e, Math.abs(d[i])); for (let i = 0; i < N; i++) d[i] += n[i] * air * e * 3; } chs.push(d); }
    return { d: norm(chs, 0.5), loop: 1 };
  }
  // ---- plucked and struck strings
  function string(m, { secs = 2.6, pos = 0.17, bright = 0.5, damp = 0.996, course = 1, cents = 5, bod, tone = 0, thump = 0, hammer = 0 }) {
    const f = hz(m), N = SR * secs | 0, out = new Float32Array(N); for (let s = 0; s < course; s++) { const fs = f * Math.pow(2, (course > 1 ? (s / (course - 1) - 0.5) * cents : 0) / 1200), per = SR / fs - 1 - 0.5 * tone, L = Math.floor(per) + 3, dl = new Float32Array(L); const fr = per - Math.floor(per), I = Math.floor(per); let lp = 0; const ex = new Float32Array(I + 1); for (let i = 0; i <= I; i++) { const n = hammer ? Math.sin(Math.PI * Math.min(1, i / (I * hammer))) * (i < I * hammer ? 1 : 0) + rnd(-0.12, 0.12) : rnd(-1, 1); lp += (n - lp) * (0.12 + bright * 0.88); ex[i] = lp; } const pk = Math.max(1, Math.round(I * pos)); for (let i = 0; i <= I; i++) dl[i] = ex[i] - ex[(i - pk + I + 1) % (I + 1)]; let w = I + 1, prev = 0; const g = Math.pow(damp, 110 / fs * 1 + 0.35), S = 1 - 0.5 * tone; const at = s * 60; const rd = (k) => dl[((k % L) + L) % L]; for (let i = 0; i < N - at; i++) { const a = rd(w - I - 1), b = rd(w - I - 2), x = a * (1 - fr) + b * fr; const y = g * (S * x + (1 - S) * prev); prev = x; dl[w % L] = y; w++; out[i + at] += x; } }
    if (bod) for (const [bf, q, g] of bod) biq(out, 'pk', bf, q, g); biq(out, 'hp', 45, 0.7); if (thump) for (let i = 0; i < 2400; i++) out[i] += Math.sin(T * 95 * i / SR) * Math.exp(-i / 420) * thump; const fo = SR * 0.25 | 0; for (let i = 0; i < fo; i++) out[N - 1 - i] *= i / fo; return { d: norm([out], 0.7) };
  }
  // ---- metal and glass: partials that do not agree with each other
  function metal(m, { secs = 4, parts, beat = 0.8, strike = 0.2, soft = 0 }) { const f = hz(m), N = SR * secs | 0, chs = [new Float32Array(N), new Float32Array(N)]; for (const [r, g, dc] of parts) { const fr = f * r; if (fr > SR * 0.45) continue; for (let c = 0; c < 2; c++) { const bt = beat * rnd(0.4, 1) * (c ? 1 : -1), ph = rnd(T), d = chs[c]; const s1 = 2 * Math.cos(T * (fr + bt) / SR); let y1 = Math.sin(ph - T * (fr + bt) / SR), y0 = Math.sin(ph - 2 * T * (fr + bt) / SR); const dk = Math.exp(-1 / (SR * dc * secs * 0.22)); let e = g; for (let i = 0; i < N; i++) { const y = s1 * y1 - y0; y0 = y1; y1 = y; d[i] += y * e; e *= dk; } } } const n = noise(1200); for (let i = 0; i < 1200; i++) { const k = n[i] * strike * Math.exp(-i / 130); chs[0][i] += k; chs[1][i] += k; } if (soft) for (const d of chs) for (let i = 0; i < soft * SR; i++) d[i] *= i / (soft * SR); const fo = SR * 0.4 | 0; for (const d of chs) for (let i = 0; i < fo; i++) d[N - 1 - i] *= i / fo; return { d: norm(chs, 0.6) }; }
  // ---- skins: a drum head has its own set of notes
  function skin({ f, secs, bend = 0.5, dec = 1, slap = 0.4, slapF = 1800, wood = 0, low = 1, room = 0 }) { const N = SR * secs | 0, d = new Float32Array(N); for (const [r, g, k] of [[1, 1, 1], [1.594, 0.55, 0.6], [2.136, 0.36, 0.45], [2.296, 0.3, 0.4], [2.653, 0.22, 0.3], [3.156, 0.14, 0.24]]) { let p = rnd(0.3); const fr = f * r * rnd(0.985, 1.015); for (let i = 0; i < N; i++) { const t = i / SR; p += T * fr * (1 + bend * Math.exp(-t * 26)) / SR; d[i] += Math.sin(p) * g * (r === 1 ? low : 1) * Math.exp(-t / (dec * k * 0.34)); } } const n = noise(N); biq(n, 'bp', slapF * rnd(0.9, 1.1), 0.8); for (let i = 0; i < N; i++) { const t = i / SR; d[i] += n[i] * slap * 4 * Math.exp(-t / 0.018) + n[(i * 3) % N] * room * Math.exp(-t / (dec * 0.25)); } if (wood) for (let i = 0; i < 1600; i++) d[i] += Math.sin(T * wood * i / SR) * Math.exp(-i / 190) * 0.5; for (let i = 0; i < 24; i++) d[i] *= i / 24; for (let i = 0; i < 800; i++) d[N - 1 - i] *= i / 800; return { d: norm([d], 0.85) }; }
  const hiss = ({ f, q, secs, a = 0.002, dec, hp = 0, grains = 0, st = false }) => { const N = SR * secs | 0; const chs = []; for (let c = 0; c < (st ? 2 : 1); c++) { const d = noise(N); biq(d, 'bp', f, q); if (hp) biq(d, 'hp', hp, 0.7); for (let i = 0; i < N; i++) { const t = i / SR; let e = t < a ? (t / a) ** 2 : Math.exp(-(t - a) / dec); if (grains) e *= 0.35 + 0.65 * Math.abs(Math.sin(T * grains * t)) ** 3; d[i] *= e; } for (let i = 0; i < 400; i++) d[N - 1 - i] *= i / 400; chs.push(d); } return { d: norm(chs, 0.6) }; };

  const saw = (p, cut) => (h) => Math.pow(h, -p) / (1 + (h / cut) ** 4);
  const AH = body([[620, 0.28, 1], [1080, 0.22, 0.7], [2650, 0.16, 0.26], [3250, 0.14, 0.16]]), OO = body([[340, 0.36, 1], [720, 0.26, 0.4], [2500, 0.16, 0.07]]);
  const STR = body([[290, 0.5, 1], [520, 0.4, 0.8], [1150, 0.45, 0.6], [2700, 0.5, 0.42]]), FID = body([[450, 0.3, 1], [980, 0.3, 0.75], [1750, 0.25, 0.7], [2900, 0.3, 0.5]]), HRN = body([[360, 0.7, 1], [780, 0.6, 0.7], [1600, 0.6, 0.3]]), BRS = body([[420, 0.7, 1], [1150, 0.6, 0.95], [2300, 0.6, 0.55]]);
  const lute = [[110, 1.4, 5], [230, 1.6, 6], [470, 2, 4], [1900, 1.2, -4]];
  // name: [lowest, highest, step, how to make one]
  const I = {
    str: [33, 88, 5, (m) => held(m, { src: saw(1.0, 22), bod: STR, voices: 6, cents: 13, vib: 0.16 })],
    low: [24, 55, 5, (m) => held(m, { src: saw(0.95, 26), bod: STR, voices: 5, cents: 9, vib: 0.08, vr: 4.6, secs: 3 })],
    fid: [48, 91, 4, (m) => held(m, { src: saw(0.85, 18), bod: FID, voices: 1, cents: 0, vib: 0, stereo: false, air: 0.018, airF: 5, airQ: 1 })],
    ney: [52, 91, 4, (m) => held(m, { src: (h) => [0, 1, 0.55, 0.3, 0.1, 0.07, 0.03][h] || 0.004, bod: () => 1, voices: 1, vib: 0, stereo: false, air: 0.11, airF: 2, airQ: 2.2 })],
    dud: [50, 86, 4, (m) => held(m, { src: (h) => (h & 1 ? 1 : 0.16) * Math.pow(h, -0.9) / (1 + (h / 11) ** 4), bod: body([[480, 0.5, 1], [900, 0.4, 0.7], [1450, 0.4, 0.8]]), voices: 1, cents: 0, vib: 0, stereo: false, air: 0.03, airF: 2, airQ: 1.5 })],
    ah: [40, 80, 5, (m) => held(m, { src: saw(1.0, 16), bod: AH, voices: 7, cents: 18, vib: 0.3, vr: 5 })],
    oo: [36, 76, 5, (m) => held(m, { src: saw(1.15, 9), bod: OO, voices: 6, secs: 2.5, cents: 11, vib: 0.24, vr: 4.8 })],
    horn: [29, 74, 5, (m) => held(m, { src: saw(1.05, 9), bod: HRN, voices: 4, cents: 7, vib: 0.03 })],
    brass: [26, 72, 5, (m) => held(m, { src: saw(0.62, 13), bod: BRS, voices: 4, cents: 8, vib: 0.03 })],
    org: [31, 91, 5, (m) => held(m, { src: (h) => ({ 1: 1, 2: 0.7, 3: 0.32, 4: 0.5, 6: 0.22, 8: 0.3, 12: 0.1, 16: 0.12 })[h] || 0.02, bod: () => 1, voices: 3, cents: 5, vib: 0, air: 0.012, airF: 6, airQ: 1 })],
    oud: [31, 76, 4, (m) => string(m, { tone: 0.5, bright: 0.42, damp: 0.982, course: 2, cents: 4, pos: 0.13, bod: lute, thump: 0.12 })],
    saz: [43, 91, 4, (m) => string(m, { tone: 0.24, bright: 0.85, damp: 0.988, course: 3, cents: 9, pos: 0.09, secs: 2.2, bod: [[330, 1.5, 4], [900, 1.5, 5], [2600, 1.3, 4]] })],
    harp: [43, 98, 5, (m) => string(m, { tone: 0.5, bright: 0.3, damp: 0.994, pos: 0.42, secs: 3, bod: [[200, 1, 3], [600, 1, 2]] })],
    sant: [50, 98, 4, (m) => string(m, { tone: 0.12, bright: 0.9, damp: 0.995, course: 3, cents: 7, pos: 0.12, hammer: 0.22, secs: 2.8, bod: [[700, 1, 3], [3200, 1, 4]] })],
    bass: [24, 52, 4, (m) => string(m, { tone: 0.7, bright: 0.3, damp: 0.985, pos: 0.2, secs: 2, bod: [[80, 1, 4], [170, 1.2, 5], [700, 1, 3]], thump: 0.1 })],
    bell: [36, 84, 6, (m) => metal(m, { secs: 5, parts: [[0.5, 0.5, 1.3], [1, 0.7, 1], [1.19, 0.55, 0.8], [1.5, 0.3, 0.55], [2, 0.65, 0.6], [2.51, 0.24, 0.35], [2.67, 0.2, 0.3], [3.01, 0.26, 0.26], [4.17, 0.18, 0.16], [5.43, 0.12, 0.1], [6.8, 0.08, 0.07]] })],
    glas: [55, 98, 6, (m) => metal(m, { secs: 3.4, beat: 0.5, strike: 0.02, soft: 0.012, parts: [[1, 1, 1], [2.0, 0.12, 0.6], [2.76, 0.22, 0.4], [5.4, 0.07, 0.16]] })],
    gam: [48, 91, 5, (m) => metal(m, { secs: 2.6, beat: 3.2, strike: 0.25, parts: [[1, 1, 0.9], [2.02, 0.34, 0.5], [2.98, 0.3, 0.34], [4.12, 0.2, 0.2], [5.9, 0.12, 0.1], [8.2, 0.07, 0.06]] })],
  };
  const D = { // skins and the rest, three of each so no two blows are the same
    dum: () => skin({ f: 82 * rnd(0.97, 1.03), secs: 0.8, dec: 0.62, slap: 0.5, slapF: 1250, bend: 0.4 }), tek: () => skin({ f: 330 * rnd(0.95, 1.05), secs: 0.22, dec: 0.12, slap: 0.8, slapF: 2900, bend: 0.1, wood: 950 }),
    tai: () => skin({ f: 58 * rnd(0.98, 1.02), secs: 1.6, dec: 1.25, slap: 0.62, slapF: 950, bend: 0.7, room: 0.05 }), tom: () => skin({ f: 118 * rnd(0.98, 1.02), secs: 0.7, dec: 0.6, slap: 0.35, slapF: 1500, bend: 0.35 }), stk: () => skin({ f: 700 * rnd(0.97, 1.03), secs: 0.14, dec: 0.05, slap: 0.35, slapF: 2600, wood: 1400 * rnd(0.97, 1.03), bend: 0 }),
    shk: () => hiss({ f: 6400, q: 1.1, secs: 0.16, a: 0.014, dec: 0.026, hp: 3500 }), zil: () => metal(97 + rnd(0.4), { secs: 1.2, beat: 5, strike: 0.5, parts: [[1, 0.5, 0.6], [1.34, 0.4, 0.5], [1.83, 0.4, 0.4], [2.41, 0.3, 0.3], [3.1, 0.24, 0.2]] }), clp: () => hiss({ f: 1500, q: 0.9, secs: 0.3, dec: 0.05, grains: 38, st: true }),
    // the breath, or the hair on the string, before there is a note
    brt: () => hiss({ f: 2300 * rnd(0.85, 1.2), q: 0.7, secs: 0.14, a: 0.012, dec: 0.03, hp: 700 }),
    anv: () => metal(86 + rnd(0.5), { secs: 0.9, beat: 4, strike: 1, parts: [[1, 0.8, 0.5], [1.52, 0.6, 0.4], [2.7, 0.5, 0.25], [4.3, 0.3, 0.15]] }), cra: () => hiss({ f: 5200, q: 0.35, secs: 2.6, a: 0.003, dec: 0.6, hp: 900, st: true }), swl: () => hiss({ f: 4200, q: 0.4, secs: 2.2, a: 1.9, dec: 0.09, hp: 700, st: true }), stp: () => { const a = skin({ f: 62, secs: 0.6, dec: 0.4, slap: 0.9, slapF: 380, bend: 0.6 }); return a; },
  };
  const jobs = []; for (const k in I) { const [a, b, s] = I[k]; for (let m = a; m <= b; m += s) jobs.push([k, m]); } for (const k in D) for (let i = 0; i < 3; i++) jobs.push([k, -1 - i]);
  // what a tune needs first is made first
  const first = ['harp', 'str', 'oud', 'ney', 'dum', 'bass']; jobs.sort((x, y) => ((first.indexOf(x[0]) + 99) % 99 || 0) - ((first.indexOf(y[0]) + 99) % 99 || 0));
  return { SR, jobs, make: ([k, m]) => { sd = 1 + (k.charCodeAt(0) * 7919 + k.charCodeAt(1) * 104729 + (m + 9) * 1299721) % 2147483000; return m < 0 ? D[k]() : I[k][3](m); } };
}
