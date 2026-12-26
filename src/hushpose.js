// How the great wolf holds itself, from fast asleep (0) to singing (1). Every part as a name and a matrix, for whoever draws it.
import * as THREE from 'three';
const { sin, cos, max, min } = Math, S = (a, b, x) => { const t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, L = (a, b, t) => a + (b - a) * t;
const M = () => new THREE.Matrix4(), E = new THREE.Euler(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), C = new THREE.Vector3(), I = M();
const N = {}, at = (n, x, y, z, rx, ry, rz, s, on) => { const m = N[n] ||= M(); E.set(rx, ry, rz, 'YXZ'); m.compose(P.set(x, y, z), Q.setFromEuler(E), Array.isArray(s) ? C.set(s[0], s[1], s[2]) : C.set(s, s, s)); if (on) m.premultiply(on); return m; };
const out = [];
export const HS = 1.25;
// k: how awake. o: { t: the clock, turn: where it looks, ear: a twitch, sing: how wide the mouth is, howl: 0 to 1, whatever it was doing: up on its neck, throat to the sky }
export function poseWolf(k, o = {}) { const t = o.t || 0, br = sin(t * 0.7), hw = o.howl || 0, up = max(S(0.3, 0.72, k), hw), song = max(S(0.86, 1, k) * (o.sing ?? 1), hw), shake = hw * (sin(t * 23) * 0.006 + sin(t * 3.1) * 0.012), eye = max(S(0.14, 0.3, k), S(0, 0.5, hw)) * (1 - 0.7 * song) * (1 - 0.35 * hw) * (o.blink ?? 1), ear = max(S(0.12, 0.4, k), hw), yaw = 0.2 + (o.turn || 0) * up; out.length = 0;
  out.push(['gwBody', I]); { const a = at('l1', -32, -0.3, -53, 0, 0.1, 0, 1), b = at('l2', 1.5, -0.3, -53, 0, -0.06, 0, 1); out.push(['gwLeg', a], ['gwLegR', b], ['gwPaw', a], ['gwPaw', b], ['gwPaw', at('l3', 42, -0.35, -47, 0, -0.78, 0, 0.86)]); }
  const nk = at('nk', -20, L(6, 5, up) + br * 0.25, L(-86, -90, up), L(1.26, 0.9, up) - 0.02 * br - 0.3 * song - 0.26 * hw, yaw * 0.7, 0, [1.14, 1.08 + 0.012 * br, 1.14]); out.push(['gwNeck', nk]);
  const a = C.set(0, 17.5, 0.5).applyMatrix4(nk).clone(); const hd = at('hd', a.x, a.y, a.z, L(0.36, 0.14, up) - 0.8 * song + 0.1 * hw + 0.012 * br + shake, yaw, (1 - up) * 0.05, HS); out.push(['gwHead', hd], ['gwNose', hd], ['gwMaw', hd], ['gwWhisk', hd]);
  out.push(['gwJaw', at('jw', 0, 0.55, 2.4, -0.05 + (0.42 - 0.15 * hw) * song + shake * 2, 0, 0, [0.96, 1, 1], hd)]);
  for (const d of [1, -1]) { const e = d > 0 ? S(0, 0.45, ear) : S(0.35, 1, ear); out.push([d > 0 ? 'gwEar' : 'gwEarT', at('er' + d, d * 5.2, 8.2, -0.8, L(-0.62, 0.06, e) - (0.6 - 0.75 * hw) * song + (d > 0 ? o.ear || 0 : 0) * 0.3, d * L(0.75, 0.28, e), -d * L(0.62, 0.2, e), L(0.92, 1.06, e), hd)]); if (eye > 0.02) out.push(['gwEye', at('ey' + d, d * 5.4, 5.45, 10.3, -0.1, d * 0.72, d * 0.06, [d * 1.12, 1.12 * max(0.05, eye), 1], hd)]); }
  return out; }
