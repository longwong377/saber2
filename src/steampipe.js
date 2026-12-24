// The line between friends when the game runs under Steam: they meet in a Steam lobby and talk over Steam. The same small set of calls as the other pipes in net.js.
// Everybody in the lobby can reach everybody. A "door" is one lead: 0 is whoever called, each lead after that stands one further along.
const S = () => globalThis.WOLF_STEAM;
// The call is the lobby's own number, said in syllables: five of them hold 32 bits. What stands above those bits is the same for every lobby there has been; if it ever is not, the call grows longer
const C = 'BCDFGHKLMNPRSTVWZ', E = 'AEIOU', TOP = 0x01860000n, say = (n) => { let s = ''; for (let i = 0; i < 5; i++) { const q = n % 85; n = (n - q) / 85; s = C[q / 5 | 0] + E[q % 5] + s; } return s; };
const unsay = (s) => { let n = 0; for (let i = 0; i < 10; i += 2) { const a = C.indexOf(s[i]), b = E.indexOf(s[i + 1]); if (a < 0 || b < 0) return -1; n = n * 85 + a * 5 + b; } return n; };
export const callOf = (id) => { const b = BigInt(id), hi = b >> 32n; return say(Number(b & 0xffffffffn)) + (hi === TOP ? '' : say(Number(hi))); };
export const lobbyOf = (call) => { const c = String(call).split('-')[0], lo = unsay(c.slice(0, 10)), hi = c.length === 20 ? unsay(c.slice(10)) : c.length === 10 ? Number(TOP) : -1; return lo < 0 || hi < 0 || lo > 0xffffffff || hi > 0xffffffff ? null : String(BigInt(hi) << 32n | BigInt(lo)); };
export const steamCall = (c) => lobbyOf(c || '') !== null;
export const spaced = (c) => c.length > 5 ? c.match(/.{1,5}/g).join(' ') : c;
// who is listening. One ear for the whole page, however many pipes there are
const EARS = new Set(); let on_ = null; const listen = () => { const s = S(); if (on_ === s) return; on_ = s; s.on((k, a, b) => { if (k === 'invite') { invited.on?.(); return; } for (const p of [...EARS]) p.heard(k, a, b); }); };
export const invited = { on: null }; export const wake = () => { if (S()) listen(); };
let turns = 0; const read = (f, d, id) => { let q; try { q = JSON.parse(d); } catch { return; } f(q, id); }; const nap = (t) => new Promise(ok => setTimeout(ok, t));
export class SteamPipe {
  constructor(on) { this.on = on; this.set = new Set(); this.k = -1; listen(); }
  // a new lobby, and the name it goes by
  async call() { turns++; const id = await S().open(4).catch(() => { throw new Error('Steam did not answer. Try again in a minute'); }); if (this.shut) { S().leave(); throw new Error('Too late'); } return callOf(id); }
  async in_(name) { turns++; const [root, n] = name.split('-'), id = lobbyOf(root); if (!id) throw new Error('No pack with that call'); try { await S().enter(id); } catch { throw new Error('No pack with that call'); } if (this.shut) { if (this.last) S().leave(); throw new Error('Too late'); } EARS.add(this); return +n || 0; }
  // on the wire: which door, to its lead or from it, and what is said. A word of our own starts with ~
  put(to, k, up, t, fast) { S().send(to, `${k}${up ? '<' : '>'}${t}`, !!fast); }
  heard(kind, from, t) {
    if (kind === 'gone' || kind === 'lost') { if (this.host_ ? this.set.has(from) : this.h === from) this.off(from); return; } if (kind !== 'msg') return;
    const m = /^(\d+)([<>])/.exec(t); if (!m) return; const k = +m[1], up = m[2] === '<', d = t.slice(m[0].length);
    if (this.host_) { if (!up || k !== this.k) return; if (d === '~who') this.put(from, k, 0, '~here'); else if (d === '~join') { const had = this.set.has(from); this.set.add(from); this.put(from, k, 0, '~ok'); if (!had) this.on.join(from); } else if (d === '~bye') this.off(from); else if (this.set.has(from) && d[0] !== '~') read(this.on.data, d, from); return; }
    if (up) return; if (d === '~here') { this.there?.(k, from); return; } if (k !== this.k || from !== this.h) return; if (d === '~ok') this.up?.(); else if (d === '~bye') this.off(from); else if (this.set.has('host') && d[0] !== '~') read(this.on.data, d, 'host'); }
  off(id) { const k = this.host_ ? id : 'host'; if (this.set.delete(k)) this.on.leave(k); }
  async host(name) { const k = await this.in_(name); let taken = 0; this.there = (q) => { if (q === k) taken = 1; }; const l = await S().who(); for (const id of l) this.put(id, k, 1, '~who'); if (l.length) await nap(600); this.there = null; if (taken) { EARS.delete(this); throw new Error('taken'); } if (this.shut) throw new Error('Too late'); this.k = k; this.host_ = true; }
  // names are the doors that may be open. The last one that answers is the one to go through
  async join(names, ms = 15000) { const t0 = performance.now(), left = () => ms - (performance.now() - t0), root = names[0].split('-')[0], want = names.map(n => +(n.split('-')[1] || 0)), found = new Map(); let first = 0;
    this.there = (k, from) => { if (want.includes(k)) { found.set(k, from); first ||= performance.now(); } }; await this.in_(root);
    for (let i = 0; left() > 0 && !(first && performance.now() - first > 400); i++) { if (this.shut) throw new Error('Too late'); if (i % 12 === 0) for (const id of await S().who()) for (const k of want) if (!found.has(k)) this.put(id, k, 1, '~who'); await nap(60); }
    this.there = null; if (!found.size) { EARS.delete(this); throw new Error('Nobody in that pack answers'); } this.k = Math.max(...found.keys()); this.h = found.get(this.k); this.set.add('host');
    const ok = await new Promise((ok) => { this.up = () => ok(1); this.put(this.h, this.k, 1, '~join'); setTimeout(() => ok(0), Math.max(3000, left())); }); this.up = null; if (!ok || this.shut || !this.set.has('host')) { EARS.delete(this); this.set.clear(); throw new Error('They did not let us in. Try again'); } return this.k ? root + '-' + this.k : root; }
  out(d, to, fast) { let s; for (const k of to ? [to] : this.set) { if (!this.set.has(k)) continue; this.put(k === 'host' ? this.h : k, this.k, !this.host_, s ??= JSON.stringify(d), fast); } }
  send(d, to) { this.out(d, to, 0); } fast(d, to) { this.out(d, to, 1); }
  // late: the last word of the evening. Only then does one leave the lobby: until then the others may still be found in it
  close(late) { if (this.shut) return; this.shut = 1; const n = turns, f = () => { for (const k of this.set) this.put(k === 'host' ? this.h : k, this.k, !this.host_, '~bye'); this.set.clear(); EARS.delete(this); if (late) { setTimeout(() => { if (n === turns) S()?.leave(); }, 300); } }; this.last = late; if (late) setTimeout(f, 200); else f(); }
}
