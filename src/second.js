// The other one. A man made of ink, who stands to one side and plays every second note.
// It wears the Conductor's body and nothing of its own: no life, no weight, no place among the fighters.
import { hex, clamp, rnd } from './util.js';
import { palette, pal } from './gfx.js';
import { TYPES } from './fighters.js';
const SOOT = hex(0x120d14), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export class Second {
  constructor(g, at) { palette('ink2', [0x0d0a10, 0x2c2631, 0x070508, 0x16111a]); const f = this.f = new TYPES.conductor.cls(g, 'conductor', at.x, at.z, 1, { yaw: 0 }); this.g = g; f.row = pal('ink2'); f.rowsA = null; f.dz = 1; this.z = 1; this.on = 0; this.was = at.clone(); this.gone = false; g.actors.push(this); }
  // stand here, look this way, and be this far into this blow
  move(dt, at, yaw, b, now) { const f = this.f; this.on = 1; if (this.z > 0.97) { this.was.copy(at); f.yaw = yaw; f.cloak?.reset?.(); }
    f.pos.copy(at); f.vel.subVectors(at, this.was).multiplyScalar(1 / Math.max(dt, 1e-3)).setY(0).clampLength(0, 7); this.was.copy(at); f.yaw += wrap(yaw - f.yaw) * (1 - Math.exp(-14 * dt)); f.dir.set(Math.sin(f.yaw), 0, Math.cos(f.yaw)); f.tgt = this.g.P; f.age += dt; f.grounded = true;
    if (b) { let a = f.atk; if (!a || a.fb !== b) { const dur = b.lead + b.fol; a = f.atk = { fin: 1, fb: b, ang: b.ang, thr: b.thr, red: b.red, back: b.back, dur, w: (b.lead - 0.1) / dur, h: (b.lead + 0.08) / dur, id: 'o' + b.id, lunge: 0, track: 12, big: b.big }; } a.t = clamp(b.lead - (b.land - now), 0, a.dur); a.bounce = b.bounce ? clamp((now - b.at) / 0.1) : 0; } else f.atk = null;
    f.pose(dt); return f.weapon.tip; }
  blow() {}
  update(dt) { const f = this.f; this.z = clamp(this.z + (this.on ? -dt * 1.6 : dt * 1.8)); f.dz = this.z; if (!this.on && this.z < 0.97) { f.vel.set(0, 0, 0); f.pose(dt); } if (this.z > 0.02 && this.z < 0.97 || Math.random() < 0.3) this.smoke(this.z > 0.02 ? 3 : 1); this.on = 0; f.cloak?.show?.(this.z < 0.9); if (this.gone || f.dead) { f.dispose(); return false; } return true; }
  // ink comes off it, always a little, and all at once when it comes or goes
  smoke(n) { const f = this.f, g = this.g, J = f.rig.J; if (this.z > 0.97) return; for (let i = 0; i < n; i++) { const p = [J.che, J.pel, J.wL, J.kL, J.kR][Math.random() * 5 | 0]; g.fx.p(2, p.x + rnd(-0.25, 0.25), p.y + rnd(-0.2, 0.3), p.z + rnd(-0.25, 0.25), rnd(-0.2, 0.2), rnd(0.2, 0.7), rnd(-0.2, 0.2), rnd(0.08, 0.2), rnd(0.3, 0.7), SOOT, { drag: 2, a: 0.8 }); } }
  draw() { if (this.z < 0.97) this.f.draw(); }
}
