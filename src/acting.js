// What a body does while it talks. A line is cut into sentences; each one is an offer, a no, or a laugh, and every keeper has their own way of doing all three.
import { smooth, clamp, UP } from './util.js';

const NO = /^(no|not|never|do not|don't|stop|nobody|nothing|nope)\b|\bgo away\b|\b(cannot|could not|did not|do not|will not|would not|not a|nobody|nothing|dreadful|dead|idiot|animal|ruined|worse|less|no)\b/i;
const HA = /\b(ha|haha|laugh\w*|laughs?|goose|goat|turnip|hat|duke|sneeze|lovely|friend|well done|happy|everybody|good one|singing|sang|sweet|party|cheer\w*|knew you would)\b|!/i;
const toneOf = (s) => HA.test(s) && !/^no\b/i.test(s) ? 'laugh' : NO.test(s) ? 'refuse' : 'offer';
// the plan for a line. at: when each sentence starts, k: which of the three, hits: when a hand comes down on a word
// when: the moments the words really fall on, if somebody is saying them: [letter, second]
export function plan(t, when) { const l = []; const at = (i) => { if (!when?.length) return i * 0.05; let a = when[0]; for (const w of when) { if (w[0] > i) break; a = w; } return a[1] + Math.max(0, i - a[0]) * 0.03; }; for (const m of t.matchAll(/[^.!?]+[.!?]*/g)) { const s = m[0].trim(); if (!s) continue; const a = at(m.index + m[0].search(/\S/)), k = toneOf(s), hits = [a + 0.1]; for (const c of m[0].matchAll(/[,:;]\s|\s(and|but|so|then|because)\s/g)) { const h = at(m.index + c.index + 2) + 0.12; if (h - hits[hits.length - 1] > 0.55) hits.push(h); } const e = at(m.index + m[0].length - 1); while (e - hits[hits.length - 1] > 1.7) hits.push(hits[hits.length - 1] + 1.15); const p = l[l.length - 1]; if (p && a - p.at < 0.75) { p.hits.push(...hits.filter(h => h - p.hits[p.hits.length - 1] > 0.5)); if (k !== 'offer') p.k = k; } else l.push({ at: a, k, hits }); } return l; }
// a stroke: a small dip before it, a quick rise past the mark, and a slow drop to where it rests
const stroke = (u) => u < -0.16 ? 0 : u < 0 ? -0.2 * Math.sin((u + 0.16) / 0.16 * 3.14) : smooth(0, 0.17, u) * (0.42 + 0.72 * Math.exp(-Math.max(0, u - 0.16) * 4.6));
// left hand [side, up, out], right hand, chest [forward, turn, lean], hips aside, head [tilt, turn, up], open hands [left, right], face (-1 smiles, 1 scowls)
// t: seconds, b: how far into a stroke, g: which side this sentence favours, s: seconds into the sentence
const P = {
  cook: { offer: (t, b, g) => [-0.27 - 0.1 * b, -0.12 + 0.15 * b, 0.34 + 0.06 * b, 0.27 + 0.1 * b, -0.1 + 0.17 * b, 0.34 + 0.08 * b, 0.05 - 0.12 * b, 0.1 * g, 0.05 * g, 0.045 * g, 0.13 * g, 0.03 * g, 0.03 + 0.06 * b, 1, 1, -0.5],
    refuse: (t, b, g, s) => [-0.1, -0.24, 0.35, 0.16 + 0.1 * Math.sin(s * 11) * Math.exp(-s * 0.7), 0.02 + 0.08 * b, 0.42, -0.02 - 0.06 * b, -0.12, 0, -0.04 * g, -0.08 * g, 0.26 * Math.sin(s * 8.5) * Math.exp(-s * 1.1), -0.02, 0, 1, 0.25],
    laugh: (t, b, g, s) => { const q = Math.exp(-s * 0.55), h = Math.abs(Math.sin(s * 8)) * q; return [-0.13, -0.25 + 0.04 * h, 0.37, 0.15, -0.23 + 0.04 * h, 0.37, -0.2 * q + 0.09 * h, 0.05 * g, 0.03 * g, 0.03 * g, 0.12 * g, 0.05 * g, 0.2 * q - 0.05 * h, 0, 0, -1]; } },
  smith: { offer: (t, b, g) => [-0.33, -0.38, -0.03, 0.23, 0.2 + 0.12 * b, 0.36 + 0.08 * b, 0.07 + 0.07 * b, -0.16 - 0.1 * b, -0.05, 0.06, -0.07, 0.04, -0.03 * b, 0, 1, 0.1],
    refuse: (t, b, g, s) => [0.13, 0.05 + 0.02 * b, 0.27, -0.13, 0.12 + 0.02 * b, 0.32, -0.1 + 0.05 * b, 0.12 * g, 0.03 * g, 0.05 * g, 0.09 * g, 0.18 * Math.sin(s * 6.5) * Math.exp(-s * 1.4), 0.1 - 0.12 * b, 0, 0, 0.8],
    laugh: (t, b, g, s) => { const q = Math.exp(-s * 0.7), h = Math.abs(Math.sin(s * 6.5)) * q; return [-0.33, -0.38, -0.03, 0.21 + 0.08 * b, 0.13 + 0.1 * b, 0.3, 0.02 + 0.1 * h, 0.14, 0.05, 0.06, 0.13, 0.12, -0.08 + 0.12 * h, 0, 1, -0.8]; } },
  trader: { offer: (t, b, g) => [0.0, 0.06, 0.25, 0.27 + 0.18 * b, 0.24 + 0.1 * b, 0.34, 0.16 - 0.04 * b, 0.1 - 0.3 * b, -0.06 * b, 0.07 * g, 0.17 * g, 0.06, -0.02 + 0.05 * b, 1, 1, -0.5],
    refuse: (t, b, g, s) => [-0.36, 0.1 + 0.11 * b, 0.27, 0.04, 0.1 + 0.03 * b, 0.26, -0.12 - 0.05 * b, -0.18, 0.08, -0.06, -0.16, 0.34 * Math.exp(-s * 2) * Math.sin(s * 5), 0.08, 1, 1, 0.45],
    laugh: (t, b, g, s) => { const q = Math.exp(-s * 0.5), h = Math.abs(Math.sin(s * 9)) * q; return [-0.1, 0.0 + 0.02 * h, 0.24, 0.12, 0.27 + 0.03 * h, 0.27, -0.16 * q + 0.07 * h, 0.2, -0.05, 0.05, 0.2, -0.08, 0.16 * q, 0, 1, -1]; } },
  medic: { offer: (t, b, g) => [-0.27, -0.33, 0.0, 0.12, -0.06 + 0.12 * b, 0.38 + 0.1 * b, 0.02 + 0.06 * b, -0.14, -0.05, 0.05, 0.12 * g, 0.03, 0.05, 0, 1, -0.4],
    refuse: (t, b, g, s) => [-0.27, -0.33, 0.0, 0.24 + 0.07 * Math.sin(s * 10) * Math.exp(-s * 0.5), 0.0 + 0.06 * b, 0.33, 0.06 + 0.05 * b, -0.1, 0.04, -0.04, -0.1, 0.2 * Math.sin(s * 8) * Math.exp(-s * 1.2), 0.06, 0, 1, 0.7],
    laugh: (t, b, g, s) => { const q = Math.exp(-s * 0.6), h = Math.abs(Math.sin(s * 9.5)) * q; return [-0.05, 0.02 + 0.03 * h, 0.27, 0.05, 0.05 + 0.03 * h, 0.29, -0.06 * q + 0.1 * h, 0.06 * g, 0.06 * g, 0.03 * g, 0.16 * g, 0, 0.12 * q, 0, 0, -1]; } },
};
const OTHERS = [P.trader, P.cook, P.medic, P.smith], A = new Float32Array(16);
// s: { l: the plan, t: seconds since the first word, T: how long the line is }. q: how much of it shows. Leaves the pose in o, the hands in hl and hr
export function act(f, S, o, hl, hr, ch, F, R, q) { const K = P[f.keeper] || OTHERS[f.sd % 4], l = S.l, t = S.t, k = f.rig.k / 1; let i = 0; while (i < l.length - 1 && l[i + 1].at <= t) i++; const c = l[i], p = i ? l[i - 1] : null, s = t - c.at, x = smooth(0, 0.34, s); let u = -9, n = 0; for (const h of c.hits) if (t >= h - 0.16) { u = t - h; n++; } const b = t > S.T ? 0 : stroke(u), g = (i + (f.sd & 1)) % 2 ? 1 : -1;
  const a = K[c.k](t, b, g * (n % 2 ? 1 : 0.6), s); for (let j = 0; j < 16; j++) A[j] = a[j]; if (p && x < 1) { const w = K[p.k](t, 0.3, -g, t - p.at); for (let j = 0; j < 16; j++) A[j] = w[j] + (a[j] - w[j]) * x; }
  // nobody is still between two gestures
  const br = Math.sin(t * 1.9 + f.sd) * 0.012, lie = Math.sin(t * 0.83 + f.sd) * 0.5 + Math.sin(t * 1.37) * 0.5; const at = (h, j) => { const X = ch.x + (R.x * A[j] + F.x * A[j + 2]) * k, Y = ch.y + (A[j + 1] + br) * k, Z = ch.z + (R.z * A[j] + F.z * A[j + 2]) * k; h.x += (X - h.x) * q; h.y += (Y - h.y) * q; h.z += (Z - h.z) * q; }; at(hl, 0); at(hr, 3);
  o.chestPitch += (A[6] + br) * q; o.chestYaw += (A[7] + 0.03 * lie) * q; o.chestRoll += A[8] * q; o.slip = (A[9] + 0.018 * lie) * q; o.tip = (A[10] + 0.03 * lie) * q; const L = o.look, y = (A[11] + 0.035 * lie) * q; L.x += R.x * y; L.z += R.z * y; L.y += (A[12] - 0.1 * clamp(b, -0.3, 1)) * q; L.normalize();
  const e = f.fit; if (e) { e.openL = q > 0.4 && A[13] > 0.5; e.openR = q > 0.4 && A[14] > 0.5; e.moodT = A[15] * q; e.brT = clamp(b, 0, 1) * q * (c.k === 'refuse' ? -0.4 : 1); if (n !== S.n) { S.n = n; if (n % 2 && e.blink > 0.25) e.blink = 0; } } void UP; }
