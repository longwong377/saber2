// The first time you come home, somebody shows you round. Which is to say that they shout at you from where they are standing.
import { v3, rnd, clamp } from './util.js';
import { C } from './battle.js';
const TOUR = [
  { who: 'smith', to: 'smith', say: 'You. Bring me that blade before it snaps.', then: 'It is not a gift. You will be paying.' },
  { who: 'cook', to: 'eat', alt: 'pot', say: 'And you will eat something. Sit where I can see you.', then: 'Better. You go out stronger than you came in.' },
  { who: 'smith', to: 'raise', only: 1, say: 'There is wood by the fire, and you have earned a wall. Put something up. It will still be here when you are not.', then: 'Good. That one goes with you when you leave.' },
  { who: 'cook', to: 'map', say: 'The map is up on the lip. Go when you like. Come back.', then: '' },
];
const A = v3(), B = v3();
export class Tour {
  constructor(camp) { this.c = camp; this.i = -1; this.t = -2.5; this.tr = 0; camp.g.actors.push({ blow() {}, update: (dt) => this.update(dt), draw: () => this.draw() }); }
  spot(id) { return this.c.spots?.find(s => s.id === id); }
  next() { const s = TOUR[++this.i], c = this.c; this.t = 0; this.near = 0; if (!s) { this.end(); return; } if (s.only && !this.spot(s.to)?.show()) return this.next(); this.at = this.spot(s.to) && (!this.spot(s.to).show || this.spot(s.to).show()) ? this.spot(s.to) : this.spot(s.alt) || this.spot(s.to); if (!this.at) return this.next(); const f = c.folk.find(q => q.keeper === s.who); this.f = f; if (f) { f.greet = 0; f.mood = 0.6; f.ack = 1.1; f.eyes = c.eyeP; c.bubble(f, s.say); } else c.toast(s.say); }
  end() { this.lead(); this.off = 1; (this.c.save.seen ||= {}).led = 1; this.c.app.saveNow(); }
  // the wolf knows the way. It goes ahead, stops, and looks back for you
  lead(q) { const P = this.c.P; if (!q) { if (this.hl && P.heel === this.hl) P.heel = null; this.hl = null; return; } const x = q.x - P.pos.x, z = q.z - P.pos.z, d = Math.hypot(x, z) || 1, u = Math.max(0, Math.min(d - 2.6, 5.2)), side = u < 1 ? 1.6 : 0.5, h = this.hl ||= v3(); h.set(P.pos.x + x / d * u + z / d * side, 0, P.pos.z + z / d * u - x / d * side); h.f = Math.atan2(P.pos.x - h.x, P.pos.z - h.z); P.heel = h; }
  update(dt) { const c = this.c; if (this.off || c.dead) return false; if (c.st !== 'home' || c.app.net) return true; this.lead(this.at && !c.app.hold && !c.stage && !c.sat ? this.at.p : null); if (c.app.hold || c.stage || c.sat && this.i >= 0) { if (this.at && this.on !== this.i && this.at.p.distanceTo(c.P.pos) < this.at.r + 2) { this.on = this.i; this.did = 1; } return true; }
    this.t += dt; this.tr += dt; if (this.i < 0) { if (this.t > 0) this.next(); return true; } if (this.did) { this.did = 0; const s = TOUR[this.i]; if (this.f && s.then) c.bubble(this.f, s.then); this.t = -3.4; this.at = null; this.f2 = 1; return true; } if (!this.at) { if (this.t > 0) this.next(); return true; }
    // been and looked, or not interested: it goes on without you
    const d = Math.hypot(this.at.p.x - c.P.pos.x, this.at.p.z - c.P.pos.z); if (d < this.at.r) this.near += dt; if (this.near > 9 || this.t > (this.i === 3 ? 45 : 70)) { this.at = null; this.t = -1; } return true; }
  // gold on the ground, running the way you should go
  draw() { const c = this.c, P = c.P; if (this.off || !this.at || c.st !== 'home' || c.app.hold || c.stage || c.sat) return; const q = this.at.p, d = Math.hypot(q.x - P.pos.x, q.z - P.pos.z); if (d < 3) return; const n = Math.min(26, d / 1.3 | 0), g = c.g, a = Math.atan2(q.x - P.pos.x, q.z - P.pos.z), s = Math.sin(a), k = Math.cos(a), fade = clamp((d - 3) / 3); for (let i = 0; i < n; i++) { const u = 1.8 + ((i + this.tr * 1.9) % n) * 1.3; if (u > d - 1.2) continue; const w = Math.sin(u * 0.42 + 0.6) * 0.3 * Math.min(1, (d - u) / 6), x = P.pos.x + s * u + k * w, z = P.pos.z + k * u - s * w, al = fade * clamp(u / 4) * (0.45 + 0.55 * Math.sin((u - this.tr * 5) * 0.8) ** 2); A.set(x, g.w.surf(x, z) + 0.07, z); B.set(x + s * 0.55, g.w.surf(x + s * 0.55, z + k * 0.55) + 0.07, z + k * 0.55); g.fx.line([A.clone(), B.clone()], 0.12, C.gold, al); } if (Math.random() < 0.3) g.fx.p(1, q.x + rnd(-0.5, 0.5), g.w.surf(q.x, q.z) + 0.2, q.z + rnd(-0.5, 0.5), 0, rnd(1, 2), 0, 0.07, 1.2, C.gold); }
}
