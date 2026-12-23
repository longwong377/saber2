// A helper thread. It is handed names, sculpts them, and hands the finished shapes back.
import { S } from './sculpts.js';
import { raw } from './shapes.js';
const pack = (g) => { const o = { i: g.index.array }; for (const k in g.attributes) o[k] = [g.attributes[k].array, g.attributes[k].itemSize]; return o; };
const bufs = (o, l = []) => { for (const k in o) l.push(k === 'i' ? o.i.buffer : o[k][0].buffer); return l; };
onmessage = ({ data: d }) => { try {
  if (d.body) { const g = pack(raw(d.body, d.r)); postMessage({ id: d.id, g }, bufs(g)); return; }
  const s = S[d.n](), a = pack(s.mesh(d.h, d.f * 0.7)), b = pack(s.mesh(d.l, d.f)); postMessage({ id: d.id, a, b }, bufs(b, bufs(a)));
} catch (e) { postMessage({ id: d.id, e: String(e) }); } };
postMessage({ up: 1 });
