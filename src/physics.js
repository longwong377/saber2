// Rapier wrapper: static scenery, loose bodies, ragdoll joints, the player's capsule.
import RAPIER from '../vendor/rapier/rapier.es.js';
import { v3 } from './util.js';
export let R = RAPIER;
export const GRP = { WORLD: 0x0001, LOOSE: 0x0002, PLAYER: 0x0004 };
const g = (m, f) => ((m << 16) | f) >>> 0;
export const CG = { world: g(1, 0xffff), loose: g(2, 1 | 2 | 4 | 8 | 16), rag: g(2, 1), player: g(4, 1 | 2),
  trunk: g(8, 1 | 2 | 8), limb: g(16, 1 | 2) }; // a fallen body: its trunk meets the ground, loose things and other bodies; its arms and legs do not meet bodies
const BODIES = 56; // so many pieces of the fallen are solid at once, about five of them. The oldest go back to lying on the ground alone
// where a loose thing is, how it lies and how fast it goes, straight into what we keep
export const whereIs = (b, p, q, v) => { const S = b.rawSet, h = b.handle; let r = S.rbTranslation(h); p.x = r.x; p.y = r.y; p.z = r.z; r.free(); r = S.rbRotation(h); q.set(r.x, r.y, r.z, r.w); r.free(); r = S.rbLinvel(h); v.x = r.x; v.y = r.y; v.z = r.z; r.free(); };
export class Phys {
  static async load() { await RAPIER.init(); }
  constructor() { this.w = new RAPIER.World({ x: 0, y: -17, z: 0 }); this.w.integrationParameters.numSolverIterations = 3; this.acc = 0; this.q = new RAPIER.EventQueue(true); this.byCol = new Map(); this.onHit = null; this.solid = []; }
  body(pc, trunk) { const S = this.solid; pc.b.collider(0)?.setCollisionGroups(trunk ? CG.trunk : CG.limb); pc.trunk = !!trunk; S.push(pc); while (S.length > BODIES) { const q = S.shift(); if (!q.dead && q.b) q.b.collider(0)?.setCollisionGroups(CG.rag); } }
  heightfield(n, size, hs) { const b = this.w.createRigidBody(RAPIER.RigidBodyDesc.fixed()); this.w.createCollider(RAPIER.ColliderDesc.heightfield(n, n, hs, { x: size, y: 1, z: size }).setCollisionGroups(CG.world).setFriction(0.9), b); }
  step(dt) { this.acc = Math.min(this.acc + dt, 1 / 20); while (this.acc >= 1 / 60) { this.acc -= 1 / 60; this.w.timestep = 1 / 60; this.w.step(this.q); if (this.onHit) this.q.drainContactForceEvents(e => this.onHit(e)); else this.q.clear(); } }
  ray(o, d, max, groups = g(2, 1), pred) { const h = this.w.castRayAndGetNormal(new RAPIER.Ray(o, d), max, true, undefined, groups, undefined, undefined, pred); return h ? { t: h.timeOfImpact ?? h.toi, n: h.normal, c: h.collider } : null; }
  hull(pts) { return RAPIER.ColliderDesc.convexHull(pts); }
  free() { this.w.free(); }
}
