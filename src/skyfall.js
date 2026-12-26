// The way in from her back. You jumped, so you are still falling: no bell, straight down into the place, and up off the ground.
// The pack comes down round you the same way.
import { v3, rnd, smooth } from './util.js';
import { C } from './battle.js';
const HIGH = 120, SPEED = 36, _a = v3(), _c = v3();
export function skyfall(field) {
  const g = field.g, P = g.players.find(p => !p.remote); if (!P) { field.start(); return; }
  const gy = P.pos.y; P.pos.y = gy + HIGH; P.lvl = gy; P.vel.set(0, -SPEED, 0); P.grounded = false; P.lock = true; P.inv = 8; P.ap = -0.3; P.body.setTranslation({ x: P.pos.x, y: P.pos.y + 0.9, z: P.pos.z }, false); P.mantle.reset(); P.rig.first = true;
  g.band?.bring(P.pos, P.ay, 0); /* they are let down by hand, not dropped: a fall from here would kill them */ const men = (g.band?.men || []).map((f, i) => ({ f, y: f.pos.y, h: 40 + (i % 4) * 9 })); for (const m of men) m.f.pos.y += m.h;
  // above and behind, looking down past you at where you are going
  const back = v3(-Math.sin(P.ay) * 5 + Math.cos(P.ay) * 2.2, 4.2, -Math.cos(P.ay) * 5 - Math.sin(P.ay) * 2.2), look = v3();
  let T = 0, down = -1;
  const over = (cam, dt) => { T += dt; const k = down < 0 ? 0 : smooth(0, 1, down / 1.1);
    cam.position.copy(P.pos).add(back); cam.position.y = Math.max(cam.position.y, gy + 1.6); cam.up.set(0, 1, 0); look.copy(P.pos).addScaledVector(P.FF, 4); look.y = P.pos.y - (down < 0 ? 4 : -1); cam.lookAt(look);
    const sh = g.shk * g.shk; cam.rotateX(Math.sin(T * 40) * 0.03 * sh); cam.rotateZ(Math.sin(T * 33) * 0.04 * sh); if (cam.fov !== 62) { cam.fov = 62; cam.updateProjectionMatrix(); }
    if (k > 0) { const p0 = cam.position.clone(), q0 = cam.quaternion.clone(); P.camOverride = null; P.camera(0); P.camOverride = over; const p1 = cam.position.clone(), q1 = cam.quaternion.clone(); cam.position.lerpVectors(p0, p1, k); cam.quaternion.slerpQuaternions(q0, q1, k); }
    cam.updateMatrixWorld(); };
  P.camOverride = over;
  g.actors.push({ blow() {}, draw() {}, update(dt) {
    for (const m of men) if (m.h > 0) { m.h = Math.max(0, m.h - 28 * dt); m.f.pos.y = m.y + m.h; m.f.vel.set(0, 0, 0); m.f.grounded = !m.h; if (!m.h) g.fx.puff(m.f.pos, 8, g.dust, 0.6, 4); }
    if (down < 0) { P.vel.x = P.vel.z = 0; P.vel.y = -SPEED; for (let i = 0; i < 3; i++) g.fx.p(1, P.pos.x + rnd(-4, 4), P.pos.y + rnd(-10, -2), P.pos.z + rnd(-4, 4), 0, rnd(4, 10), 0, 0.06, 0.5, C.white, { a: 0.5, stretch: 0.25 });
      if (P.grounded || T > 7) { down = 0; const c = _c.copy(P.pos).clone(); g.explode(c, 7, 40, 0, { col: C.ember, cool: 1 }); g.fx.puff(c, 26, g.dust, 1.4, 9); g.fx.ring(_a.copy(c).setY(c.y + 0.15), v3(0, 1, 0), 0.5, 9, 4, 0.5, C.gold, 1); g.au.play('land', c, 1.6); g.shake(0.9); field.start(); } return true; }
    down += dt; if (down > 0.35) P.lock = false; if (down < 1.1 || men.some(m => m.h > 0)) return true; P.camOverride = null; return false; } });
}
