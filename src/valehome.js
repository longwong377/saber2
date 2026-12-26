// What you bring home from the land below. It goes to whoever lost it, they say so, and from then on it is where they use it.
import { v3, M4, Q4, rnd, UP } from './util.js';
import { M } from './models.js';
import { pal } from './gfx.js';
import { has as cut, want } from './models.js';
import { SPOT } from './campland.js';
import { own, lostRows, LOST } from './valeplay.js';
import { lipAt } from './valeroad.js';
const BACK = {
  cook: ['ladle', 'My ladle! I accused four people. I accused the pot.'],
  smith: ['tongs', 'My long tongs. I threw them at a crow. Did they hit it? No. Do not tell me.'],
  medic: ['shawl', 'My shawl! The wind had it off me in the spring. So that is what was waving. I waved back.'],
  trader: ['hat', 'My hat! I sold that hat, you know. Twice. It always comes home.'],
  old: ['bell', 'That is her bell. The goat. So she did get down off that pass. Hang it by the way down. She will want to hear where we are.'],
};
const SAW = [[(q) => q.rung && !q.s1, 's1', 'Was that you, with the bell? The soup jumped out of the bowls. All of them. At once.'], [(q) => q.been && !q.s2, 's2', 'We saw you down there. You were as big as an ant. We could see you waving. It was you, was it?'], [(q) => q.ribbon && !q.s3, 's3', 'We watched you ride, all of us, lying on our bellies at the edge. Somebody fell asleep. Not me.']];
const _m = new M4(), _p = v3(), _s = v3(), _q = new Q4();
export function finds(camp) { const g = camp.g, q = own(camp.c), any = Object.keys(q.got).length || q.been; if (!any) return; const names = [...Object.keys(q.got).map(k => LOST[k].m)].filter(n => !cut(n)); if (names.length) want(names); lostRows(); const at = {}, H = (x, z) => g.w.H(x, z), p = camp.place; let t = 0, seen = 0; const quat = (yaw, a = 0, b = 0) => new Q4().setFromAxisAngle(UP, yaw).multiply(new Q4().setFromAxisAngle(v3(0, 0, 1), a)).multiply(new Q4().setFromAxisAngle(v3(1, 0, 0), b));
  const set = () => { const [lx, lz] = lipAt(), x = lx - 0.9, z = lz + 0.4, y = H(x, z); at.bell = [[x + 0.02, y + 1.62, z + 0.12], quat(0.4), 1.5]; { const f = SPOT.smith, a = f[2]; const sx = f[0] + Math.sin(a) * 1.9 + Math.cos(a) * 1.5, sz = f[1] + Math.cos(a) * 1.9 - Math.sin(a) * 1.5; at.tongs = [[sx, H(sx, sz) + 0.5, sz], quat(a, 0.32), 1.2]; } { const a = p.pot, X = a.x + 0.95, Z = a.z + 0.5; at.ladle = [[X, H(X, Z) + 0.13, Z], quat(0.6, 0.3), 1.3]; } { const a = p.medicAt, X = a.x - 1.5, Z = a.z + 0.4; at.shawl = [[X, H(X, Z) + 1.35, Z], quat(SPOT.medic[2]), 1.0]; } { const s = p.shelf; at.hat = [[s.p.x + 0.62, s.p.y + 0.32, s.p.z], quat(1, 0.05), 1.1]; } }; set();
  const who = (k) => k === 'old' ? camp.folk.find(f => f.man.n === 'Haro') : camp.keepers?.[k];
  g.actors.push({ update(dt) { if (camp.dead) return false; t += dt; if (t < 0.5 || camp.st !== 'home' || camp.busyScene || camp.stage || camp.bub && camp.bub.t < camp.bub.T || camp.app.hold || camp.P.mount) return true; const P = camp.P;
      for (const k in BACK) { const [id, line] = BACK[k]; if (q.got[id] !== 1) continue; const f = who(k); if (!f || f.lying || f.pos.distanceTo(P.pos) > 4.2) continue; q.got[id] = 2; f.laugh = 1; f.lookT = 8; f.greet = 30; camp.bubble(f, line); camp.snd.play('coin', f.pos); camp.app.saveNow(); return true; }
      if (!seen && t > 6) for (const [ok, k, line] of SAW) if (ok(q)) { const f = camp.mine.find(f => !f.lying && !f.ride && !f.leap && f.pos.distanceTo(P.pos) < 7); if (!f) break; q[k] = 1; seen = 1; f.lookT = 8; f.greet = 30; camp.bubble(f, line); camp.app.saveNow(); break; } return true; },
    draw() { const cam = g.gfx.cam.position; for (const k in q.got) { if (q.got[k] !== 2 || !at[k]) continue; const [a, r, s] = at[k], L = LOST[k]; _p.set(...a); const d = _p.distanceTo(cam); if (d > 60 || !cut(L.m)) continue; _q.copy(r); if (k === 'shawl') { _m.makeRotationY(0); } M[L.m].draw(_m.compose(_p, _q, _s.set(s, s, s)).elements, d > 12 ? 1 : 0, pal(L.row), 0, 0, 0); if (k === 'shawl') { for (const e of [-0.55, 0.55]) { const y = H(a[0], a[2]); _p.set(a[0], y, a[2]).add(_s.set(e, 0, 0).applyQuaternion(r)); M.cPole.draw(_m.compose(_p, _q.identity(), _s.set(0.7, (a[1] - y) / 5 + 0.02, 0.7)).elements, 0, pal('cGoods'), 0, 0, 0); } } if (k === 'bell' && rnd() < 0.0025) camp.app.au.play('jingle', _p, 0.5); } if (q.ribbon && cut('cRopeS')) { const [x, y, z] = at.bell[0], w = Math.sin(t * 2.1) * 0.12; _p.set(x + 0.12, y + 0.22, z + 0.1); if (_p.distanceTo(cam) < 40) g.fx.line([_p.clone(), _p.clone().add(v3(0.12 + w, -0.28, 0.05)), _p.clone().add(v3(0.1 + w * 1.6, -0.56, 0.12 + w)), _p.clone().add(v3(0.2 + w * 2.4, -0.82, 0.12))], 0.045, RED, 1); } } }); }
const RED = { r: 0.72, g: 0.1, b: 0.05 };
