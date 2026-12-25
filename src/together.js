// Home, with friends in it. Everyone keeps their own camp; the others walk about in it, sit at the fire, and leave on the same beast.
import { v3 } from './util.js';
import { Player } from './player.js';
import { Net } from './net.js';
import { el } from './ui.js';
const _a = v3();
const TELL = new Set(['ac', 'ca', 'fs', 'vo', 'em', 'sl']); // what a friend at home can be seen doing
const HEAR = new Set(['ps', 'xac', 'xca', 'xfs', 'xvo', 'xem', 'xsl', 'hi', 'you', 'who', 'bye', 'go', 'end', 'hm', 'to', 'ready', 'full', 'pg', 'po']);
export const heard = (k) => HEAR.has(k);
export class Together {
  constructor(camp, net) { this.camp = camp; this.net = net; const g = this.g = camp.g; net.g = g; net.side = 0; this.tags = new Map(); this.rT = 0; this.last = null;
    const me = this; this.line = Object.create(net, { client: { value: false }, home: { value: true }, g: { value: g, writable: true }, evs: { value: [], writable: true }, tS: { value: 0, writable: true }, tE: { value: 0, writable: true }, ev: { value(k, d) { if (TELL.has(k) && !g._rep) this.evs.push({ k: 'x' + k, ...d }); } }, update: { value(dt) { me.update(dt); Net.prototype.update.call(this, dt); } }, hurtPeer: { value() {} }, onDie: { value() {} }, onMan: { value() {} }, onCut: { value() {} } }); g.net = this.line; this.sync(); }
  get guest() { return this.net.client; }
  get host() { return [...this.net.mates.values()].find(m => m.id === 0)?.n || 'The one who called'; }
  ids() { return [...this.net.mates.keys()].sort((a, b) => a - b); } get place() { return Math.max(0, this.ids().indexOf(this.net.me)); }
  // whoever joined or left since last time
  sync() { const g = this.g, m = this.net.mates; for (const p of [...g.players]) if (p.remote && !m.has(p.id)) { this.net.drop(p.id); g.wolves = g.wolves.filter(w => w.owner !== p); } for (const [id, t] of this.tags) if (!m.has(id)) { this.camp.toast(t.textContent + ' went'); g.wolves = g.wolves.filter(w => w.owner?.id !== id); t.remove(); this.tags.delete(id); }
    for (const q of m.values()) { if (q.id === this.net.me || g.players.some(p => p.id === q.id)) continue; const i = this.ids().indexOf(q.id); const p = new Player(g, { ...(q.look || {}) }, { id: q.id, remote: true, name: q.n, x: 2 + i * 1.2, z: 9, yaw: Math.PI }); p.god = true; p.hidden = true; g.players.push(p); const t = el('div', 'fname', q.n); document.body.append(t); this.tags.set(q.id, t); if (this.last) this.camp.toast(q.n + ' came'); } this.last = 1; }
  update(dt) { this.rT -= dt; if (this.rT <= 0) { this.rT = 0.5; this.sync(); } const c = this.camp, cam = this.g.gfx.cam; for (const p of this.g.players) { if (!p.remote) continue; const n = p.net; if (n?.up) { this.seat(this.ids().indexOf(p.id), p.mount?.seat || _a); } const t = this.tags.get(p.id); if (!t) continue; _a.copy(p.pos); _a.y += 2.15; const d = _a.distanceTo(cam.position); _a.project(cam); const on = n && !p.hidden && _a.z < 1 && d < 40 && !c.stage && !c.app.hold; t.style.display = on ? '' : 'none'; if (on) t.style.transform = `translate(${(_a.x * 0.5 + 0.5) * innerWidth}px,${(-_a.y * 0.5 + 0.5) * innerHeight}px) translate(-50%,-100%)`; } }
  // where each of you sits on her back
  seat(i, out) { const l = this.camp.lull, s = this.net.mates.size > 1 ? [[-0.45, 2.75], [0.45, 2.75], [-1.3, 2.75], [1.3, 2.75]][i % 4] : [0, 2.75]; out.set(s[0], -0.2, s[1]).applyMatrix4(l.deck); out.y -= 0.62; return out; }
  // a friend is sitting on something: the ground, a log, or the beast
  sitting(p, yaw, up) { if (!p.mount || !p.mount.friend) p.mount = { friend: 1, seat: v3().copy(p.pos), pos: p.pos, vel: v3(), yaw, grounded: true, jump() {} }; p.mount.yaw = yaw; p.net.up = up; if (up) { this.seat(this.ids().indexOf(p.id), p.pos); p.net.p.copy(p.pos); p.net.v.set(0, 0, 0); } p.mount.seat.copy(p.pos); }
  climb(node) { if (!this.guest) this.net.pipe.send({ k: 'hm', a: 'climb', node }); }
  on(d) { const c = this.camp; if (d.a === 'climb' && c.st === 'home') { c.toast(this.host + ' chose the road'); c.stage?.close?.(() => {}); c.stage = null; c.leaveNow(d.node, true); } }
  dispose() { for (const t of this.tags.values()) t.remove(); if (this.net.g === this.g) this.net.g = null; this.g.net = null; }
}

