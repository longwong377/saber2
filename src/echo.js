// In the silence every cut you make hangs in the air, and then it comes back.
import { v3, hex } from './util.js';
import { C } from './battle.js';
const _a = v3(); export const COLD = hex(0xdfe8ff).multiplyScalar(2.4);
export class Echo {
  constructor(f) { this.f = f; this.l = []; this.seen = new Map(); }
  update(dt) { const f = this.f, g = f.g; if (f.dead) return this.end(); for (const p of g.players) { if (p.dead || p.remote) continue; const a = p.act; if (a?.k === 'slash' && a !== this.seen.get(p)) { this.seen.set(p, a); if (this.l.length < 5 && p.pos.distanceTo(f.pos) < 13) { const at = p.center(v3()).addScaledVector(p.F, 1.3), c = Math.cos(a.ang ?? 0); const b = g.fire(at, p.F, { sp: 0.01, dmg: (f.dmg || 20) * 0.5, team: f.team, src: f, col: COLD }); b.cres = 0.85; b.side = v3(-p.F.z * c, Math.sin(a.ang ?? 0), p.F.x * c).normalize(); b.hung = f; b.life = 5; this.l.push({ b, t: 1.15, p }); } } }
    for (const e of this.l) { e.t -= dt; if (e.b.dead) { e.t = -1; continue; } if (e.t < 0.3 && !e.w) { e.w = 1; g.fx.glow(e.b.p, C.white, 0.9, 0.25, 1.4); g.au.play('warn', e.b.p); } if (e.t <= 0) { e.b.hung = null; e.b.life = 1.6; const t = e.p.dead ? f.tgt || e.p : e.p; e.b.v.copy(t.center(_a)).sub(e.b.p).normalize().multiplyScalar(27); g.au.play('whoosh', e.b.p, 1); } } this.l = this.l.filter(e => e.t > 0); }
  end() { for (const e of this.l) e.b.dead = 1; this.l.length = 0; }
}
