// The ground after you have fallen on it: your blade where it dropped, and the one who will not leave it.
import { v3, M4, rnd, UP } from './util.js';
import { M } from './models.js';
import { pal } from './gfx.js';
const _m = new M4(), _s = v3(), _n = v3();
export function left(g) {
  const p = g.P, w = g.w, wf = g.wolves[0], F = v3(Math.sin(p.ay), 0, Math.cos(p.ay)), R = v3(F.z, 0, -F.x); g.fell = true; for (const f of g.crowd || []) f.dispose(); g.crowd = []; g.crowdAt = null;
  const at = p.pos.clone(); at.y = w.H(at.x, at.z); const D = v3(R.x * 0.2, -1, R.z * 0.2).addScaledVector(F, 0.1).normalize(), hilt = at.clone().addScaledVector(D, -0.86); w.mark(at.x, at.z, at.x + 0.05, at.z, 0.5, 0.9, 0.7, 1);
  if (wf) { wf.pos.copy(at).addScaledVector(R, -1.0).addScaledVector(F, -1.05); wf.pos.y = w.H(wf.pos.x, wf.pos.z); wf.yaw = p.ay + 0.35; wf.lieK = 1; const o = wf.owner; wf.owner = Object.create(o, { center: { value: (v) => v.copy(at).setY(at.y + 0.25) } }); }
  let t = 0; g.actors.push({ update(dt) { t += dt; if (Math.random() < dt * 5) g.fx.p(1, at.x + rnd(-0.12, 0.12), at.y + 0.05, at.z + rnd(-0.12, 0.12), rnd(-0.1, 0.1), rnd(0.4, 1), rnd(-0.1, 0.1), 0.05, 1.4, p.bcHot); return true; },
    draw() { _s.crossVectors(UP, D).normalize(); _n.crossVectors(D, _s).normalize(); _m.makeBasis(_s, _n, D).setPosition(hilt.x - D.x * 0.17, hilt.y - D.y * 0.17, hilt.z - D.z * 0.17); M.fang.draw(_m.elements, 0, pal('P' + p.id + 'w'), 0, 0, 0); const k = 0.62 + 0.2 * Math.sin(t * 1.7) + 0.06 * Math.sin(t * 23); g.fx.blade(hilt, D, _s.clone(), 1.05, 0.05, p.bcHot, { power: k, a: 1 }); g.gfx.light(at.clone().setY(at.y + 0.45), p.bcHot, 7, 1.7 * k); } }); }
