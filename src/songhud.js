// Your song while you fight: the notes you have, where you are in it, and what you have just lost.
import { clamp, smooth, TAU } from './util.js';
import { V, SCHOOLS } from './verses.js';
import { mark } from './glyphs.js';
import { cue } from './input.js';
import { PLACE, DEG, ENDS } from './song.js';
const INK = '#1b1114', BONE = '#f8efdd', GOLD = '#f0bd55', PALE = '#ffe9b0';
// small on a phone, where the thumbs are; as wide as there is room for anywhere else
const Z = (S, tc) => tc ? 1 : Math.min(1.5, 1.62 - S.len * 0.02), unit = (H, S, k, tc) => Math.min((tc ? 25 : 43) * k, (tc ? 1e4 : 500 * k) / Math.max(1, PLACE[S.len - 1]), (H.w - 60 * k) / 18), base = (H, k, tc, S) => tc ? H.h - 34 * k : H.h - (PLACE[S.len - 1] * unit(H, S, k, tc) / 2 + 465 * k > H.w / 2 ? 128 : 58) * k; // in a narrow window it goes up over the bars
const at = (H, S, k, i, tc) => { const u = unit(H, S, k, tc), W = PLACE[S.len - 1] * u; return [H.w / 2 - W / 2 + PLACE[i] * u, base(H, k, tc, S) - (DEG[i] - 4) * (tc ? 3.4 : 6.2) * k]; };
export function songHud(H, p, g, k, tc) {
  const S = p.wsong, c = H.x; if (!S || g.finale || g.pvp && !S.s.some(Boolean)) return; const L = S.len, h = S.hw, full = S.n >= S.len && !S.hw, can = S.ready, fall = g.time - S.fallT, out = S.dim = S.dim === undefined ? 0.5 : S.dim + ((g.combat > 0.15 || S.n || h ? 1 : 0.5) - S.dim) * 0.06, beat = g.crowd_ ? Math.pow(1 - (((g.crowd_.pos % 2) + 2) % 2) / 2, 3) : 0; const z0 = Z(S, tc); c.save(); c.lineCap = c.lineJoin = 'round'; c.globalAlpha = out;
  // the line through them
  for (const [w, col, n] of [[5, INK, L], [1.8, 'rgba(248,239,221,.45)', L], [3, GOLD, h ? h.i : S.n]]) { if (n < 2) continue; c.beginPath(); for (let i = 0; i < n; i++) { const [x, y] = at(H, S, k, i, tc); i ? c.lineTo(x, y) : c.moveTo(x, y); } c.strokeStyle = col; c.lineWidth = w * k * z0; c.stroke(); }
  for (const e of ENDS) if (e < L) { const a = at(H, S, k, e - 1, tc), b = at(H, S, k, e, tc), x = a[0] * 0.46 + b[0] * 0.54, y = base(H, k, tc, S); for (const [w, col] of [[4.5, INK], [1.6, 'rgba(248,239,221,.55)']]) { c.beginPath(); c.moveTo(x, y - 15 * k * z0); c.lineTo(x, y + 15 * k * z0); c.strokeStyle = col; c.lineWidth = w * k; c.stroke(); } }
  for (let i = 0; i < L; i++) { const [x, y] = at(H, S, k, i, tc), q = S.s[i], v = q && V[q.id], col = v ? SCHOOLS[v.k][1] : BONE, on = h ? i < h.i : i < S.n, hot = clamp(S.hot[i] || 0, 0, 1.5), nx = i === S.n && !h, R = (v ? 8.6 + 1.15 * Math.log2(Math.max(1, S.k[i])) : 5.2) * k * z0 * (1 + 0.55 * hot) * (full ? 1 + 0.08 * beat : 1);
    if (nx) { const z = R + (4 + 3 * beat) * k; c.globalAlpha = out * (0.55 + 0.45 * beat); for (const [w, cl] of [[5, INK], [2.2, PALE]]) { c.beginPath(); c.arc(x, y, z, 0, TAU); c.strokeStyle = cl; c.lineWidth = w * k; c.stroke(); } c.globalAlpha = out; }
    c.beginPath(); c.arc(x, y, R, 0, TAU); c.strokeStyle = INK; c.lineWidth = 5 * k; c.stroke(); c.fillStyle = on ? (hot > 0.3 ? '#fffdf0' : col) : 'rgba(27,17,20,.82)'; c.fill(); c.strokeStyle = on ? (full ? PALE : col) : col; c.lineWidth = (on ? 1.4 : 1.9) * k; c.globalAlpha = out * (on ? 1 : v ? 0.85 : 0.5); c.stroke(); if (v) mark(c, 'v:' + q.id, x, y, R * 0.62, on ? (hot > 0.3 ? '#7a3a14' : '#fffaf0') : col, on && hot > 0.3 ? '#fffdf0' : INK, on ? 0.85 : 0.7); c.globalAlpha = out; }
  // a bar that got away
  if (fall < 0.95 && S.fell && !h) for (let i = S.n; i < Math.min(L, S.n + S.fell); i++) { const t = clamp((fall - (i - S.n) * 0.04) / 0.8); if (t >= 1) continue; const [x, y] = at(H, S, k, i, tc), q = S.s[i], X = x + (((i * 7) % 5) - 2) * 9 * k * t, Y = y - 26 * k * t + 92 * k * t * t; c.globalAlpha = 1 - t; c.beginPath(); c.arc(X, Y, 9 * k * z0, 0, TAU); c.strokeStyle = INK; c.lineWidth = 5 * k; c.stroke(); c.fillStyle = '#e4574a'; c.fill(); if (q) mark(c, 'v:' + q.id, X, Y, 5.6 * k * z0, BONE, INK, 0.8); }
  c.globalAlpha = 1; c.restore(); const y = base(H, k, tc, S);
  if (full && !tc) { const s = 1 + 0.07 * beat; H.txt(cue(g.input.keys?.howl || 'KeyG') + '  HOWL', H.w / 2, y - 54 * k, 31 * k * s, "'Reem Kufi',sans-serif", GOLD, 'center', 1, 0.2, 2 * k); }
  else if (can && !tc) H.txt(cue(g.input.keys?.howl || 'KeyG') + '  Howl, or sing on', H.w / 2, y - 50 * k, 19 * k, "'Alegreya Sans',sans-serif", '#fff0c8', 'center', 0.95, 0.2, 1.4 * k);
  if (H.songT > 0) { H.songT -= Math.min(0.1, Math.max(0, g.time - (S.hT ?? g.time))); S.hT = g.time; if ((H.songT * 12 | 0) % 2) H.txt('Finish the bar first', H.w / 2, y - 54 * k, 21 * k, "'Alegreya Sans',sans-serif", '#ff8a6a', 'center', smooth(0, 0.3, H.songT), 0.2, 1); }
}
