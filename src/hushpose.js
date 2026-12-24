// How the great wolf holds itself, from fast asleep (0) to singing (1). Every part as a name and a matrix, for whoever draws it.
import * as THREE from 'three';
const { sin, cos, max, min } = Math, S = (a, b, x) => { const t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, L = (a, b, t) => a + (b - a) * t;
const M = () => new THREE.Matrix4(), E = new THREE.Euler(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), C = new THREE.Vector3(), I = M();
const N = {}, at = (n, x, y, z, rx, ry, rz, s, on) => { const m = N[n] ||= M(); E.set(rx, ry, rz, 'YXZ'); m.compose(P.set(x, y, z), Q.setFromEuler(E), Array.isArray(s) ? C.set(s[0], s[1], s[2]) : C.set(s, s, s)); if (on) m.premultiply(on); return m; };
const out = [];
export const HS = 1.25;
// k: how awake. o: { t: the clock, turn: where it looks, ear: a twitch, sing: how wide the mouth is }
export function poseWolf(k, o = {}) { const t = o.t || 0, br = sin(t * 0.7), up = S(0.3, 0.72, k), song = S(0.86, 1, k) * (o.sing ?? 1), eye = S(0.14, 0.3, k) * (1 - 0.7 * song) * (o.blink ?? 1), ear = S(0.12, 0.4, k), yaw = 0.2 + (o.turn || 0) * up; out.length = 0;
  out.push(['gwBody', I]); out.push(['gwLeg', at('l1', -32, -0.3, -53, 0, 0.1, 0, 1)]); out.push(['gwLeg', at('l2', 1.5, -0.3, -53, 0, -0.06, 0, [-1, 1, 1])]);
  const nk = at('nk', -20, L(6, 5, up) + br * 0.25, L(-86, -90, up), L(1.26, 0.9, up) - 0.02 * br - 0.3 * song, yaw * 0.7, 0, [1.14, 1.08 + 0.012 * br, 1.14]); out.push(['gwNeck', nk]);
  const a = C.set(0, 17.5, 0.5).applyMatrix4(nk).clone(); const hd = at('hd', a.x, a.y, a.z, L(0.36, 0.14, up) - 0.8 * song + 0.012 * br, yaw, (1 - up) * 0.05, HS); out.push(['gwHead', hd]);
  out.push(['gwJaw', at('jw', 0, 0.55, 2.4, -0.05 + 0.42 * song, 0, 0, [0.96, 1, 1], hd)]);
  for (const d of [1, -1]) { const e = d > 0 ? S(0, 0.45, ear) : S(0.35, 1, ear); out.push(['gwEar', at('er' + d, d * 5.2, 8.2, -0.8, L(-0.62, 0.06, e) - 0.6 * song + (d > 0 ? o.ear || 0 : 0) * 0.3, d * L(0.75, 0.28, e), -d * L(0.62, 0.2, e), L(0.92, 1.06, e), hd)]); if (eye > 0.02) out.push(['gwEye', at('ey' + d, d * 5.4, 5.45, 10.3, -0.1, d * 0.72, d * 0.06, [d * 1.12, 1.12 * max(0.05, eye), 1], hd)]); }
  return out; }
