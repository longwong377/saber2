// One ink mark for everything you can do. Drawn, never written.
const T = Math.PI * 2;
const ln = (c, r, ...p) => { for (const l of p) for (let i = 0; i < l.length; i += 2) c[i ? 'lineTo' : 'moveTo'](l[i] * r, l[i + 1] * r); };
const arc = (c, r, x, y, q, a = 0, b = T) => { c.moveTo((x + Math.cos(a) * q) * r, (y + Math.sin(a) * q) * r); c.arc(x * r, y * r, q * r, a, b); };
const bell = (c, r, x, y, s) => { c.moveTo((x - s) * r, (y + s) * r); c.quadraticCurveTo((x - s * 0.62) * r, (y - s * 0.1) * r, (x - s * 0.5) * r, (y - s * 0.55) * r); c.quadraticCurveTo(x * r, (y - s * 1.35) * r, (x + s * 0.5) * r, (y - s * 0.55) * r); c.quadraticCurveTo((x + s * 0.62) * r, (y - s * 0.1) * r, (x + s) * r, (y + s) * r); c.closePath(); arc(c, r, x, y + s * 1.15, s * 0.16); };
export const GLYPH = {
  // the voice
  shout: (c, r) => { for (const q of [0.35, 0.75, 1.15]) { c.moveTo(-r * 0.8 + r * q * Math.cos(-0.8), r * q * Math.sin(-0.8)); c.arc(-r * 0.8, 0, r * q * 1.3, -0.8, 0.8); } },
  draw: (c, r) => ln(c, r, [1, -0.8, -0.6, 0, 1, 0.8], [-1, -0.7, -1, 0.7]),
  thunder: (c, r) => ln(c, r, [0.3, -1, -0.5, 0.1, 0.3, 0, -0.3, 1]),
  still: (c, r) => ln(c, r, [-0.7, -1, 0.7, -1, -0.7, 1, 0.7, 1, -0.7, -1]),
  shell: (c, r) => { c.moveTo(-r, r * 0.6); c.arc(0, r * 0.6, r, Math.PI, 0); c.moveTo(-r * 0.45, r * 0.6); c.arc(0, r * 0.6, r * 0.45, Math.PI, 0); },
  drill: (c, r) => { for (let i = 0; i <= 24; i++) { const a = i / 24 * T * 1.9, q = r * (0.12 + 0.9 * i / 24); c[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } },
  throw: (c, r) => { ln(c, r, [-1, 1, 0.7, -0.7], [-0.75, 0.1, -0.1, 0.75]); c.moveTo(r * 0.1, -r); c.arc(0, 0, r, -1.4, 0.1); },
  mend: (c, r) => { ln(c, r, [-1, 0.25, -0.35, 0.25], [0.35, 0.25, 1, 0.25]); c.moveTo(0, r * 0.95); c.quadraticCurveTo(-r * 0.8, r * 0.1, 0, -r * 0.95); c.quadraticCurveTo(r * 0.8, r * 0.1, 0, r * 0.95); ln(c, r, [-0.18, 0.2, 0.18, 0.2], [0, 0.02, 0, 0.38]); },
  listen: (c, r) => { arc(c, r, 0, 0, 0.22); arc(c, r, 0, 0, 0.62, -0.9, 0.9); arc(c, r, 0, 0, 0.62, Math.PI - 0.9, Math.PI + 0.9); arc(c, r, 0, 0, 1.02, -0.7, 0.7); arc(c, r, 0, 0, 1.02, Math.PI - 0.7, Math.PI + 0.7); },
  bind: (c, r) => { arc(c, r, 0, 0, 1); ln(c, r, [-0.7, -0.25, -0.2, -0.25], [-0.75, 0.2, -0.1, 0.2], [0.25, -0.5, 0.25, 0.5], [0.55, -0.5, 0.55, 0.5]); },
  compel: (c, r) => { ln(c, r, [-0.75, -0.45, -0.5, -1, -0.15, -0.55, 0, -1.1, 0.15, -0.55, 0.5, -1, 0.75, -0.45, -0.75, -0.45]); arc(c, r, 0, 0.35, 0.55); ln(c, r, [-0.22, 0.25, -0.22, 0.4], [0.22, 0.25, 0.22, 0.4]); },
  rend: (c, r) => { arc(c, r, 0, 0, 0.26); for (let i = 0; i < 6; i++) { const a = i * T / 6 + 0.3; ln(c, r, [Math.cos(a) * 0.5, Math.sin(a) * 0.5, Math.cos(a + 0.14) * 1.05, Math.sin(a + 0.14) * 1.05]); } },
  outcry: (c, r) => { arc(c, r, 0, 0, 0.3); arc(c, r, 0, 0, 0.66); for (let i = 0; i < 8; i++) { const a = i * T / 8; ln(c, r, [Math.cos(a) * 0.86, Math.sin(a) * 0.86, Math.cos(a) * 1.15, Math.sin(a) * 1.15]); } },
  lend: (c, r) => { arc(c, r, -0.42, 0.55, 0.6, Math.PI, T); arc(c, r, 0.52, 0.55, 0.45, Math.PI, T); ln(c, r, [-1.02, 0.55, -0.0, 0.55], [0.07, 0.55, 0.97, 0.55], [-0.25, -0.55, 0.45, -0.55, 0.22, -0.8], [0.45, -0.55, 0.22, -0.3]); },
  choir: (c, r) => { for (const [x, y, s] of [[0, -0.35, 0.3], [-0.7, 0, 0.24], [0.7, 0, 0.24]]) { arc(c, r, x, y, s); arc(c, r, x, y + s * 2.6, s * 1.35, Math.PI, T); } },
  echo: (c, r) => { for (const [x, k] of [[-0.45, 0.8], [0.4, 1]]) { arc(c, r, x, -0.6 * k, 0.24 * k); ln(c, r, [x, -0.32 * k, x, 0.35 * k, x - 0.28 * k, 1 * k], [x, 0.35 * k, x + 0.28 * k, 1 * k], [x - 0.35 * k, 0.05, x + 0.35 * k, -0.2 * k]); } },
  raise: (c, r) => ln(c, r, [-1.05, 0.9, 1.05, 0.9], [-0.5, 0.9, -0.42, -0.6, 0, -1, 0.35, -0.5, 0.5, 0.9], [0, -1, -0.05, 0.9], [-0.95, 0.4, -0.75, 0.1], [0.95, 0.4, 0.75, 0.1]),
  spark: (c, r) => { ln(c, r, [-0.9, 0.95, 0.75, -0.95], [-0.95, 0.35, -0.35, 0.95], [0.55, 0.1, 0.25, 0.42, 0.62, 0.45, 0.3, 0.85], [-0.1, -0.7, -0.35, -0.35, 0, -0.35, -0.3, 0]); },
  hand: (c, r) => { ln(c, r, [-0.5, 0.95, -0.62, 0.1, -0.95, -0.15], [-0.45, 0.05, -0.45, -0.75], [-0.15, 0, -0.12, -1], [0.17, 0, 0.2, -0.9], [0.45, 0.1, 0.52, -0.6], [0.45, 0.1, 0.4, 0.95]); },
  // the calls
  pack: (c, r) => { ln(c, r, [-0.9, -0.7, -0.55, 0.1, 0, 0.95, 0.55, 0.1, 0.9, -0.7, 0.3, -0.35, -0.3, -0.35, -0.9, -0.7], [-0.32, 0.02, -0.15, 0.12], [0.32, 0.02, 0.15, 0.12]); },
  bell: (c, r) => bell(c, r, 0, 0.05, 0.75), storm: (c, r) => { for (const x of [-0.7, 0, 0.7]) ln(c, r, [x + 0.2, -1, x - 0.2, 0.05, x + 0.18, 0, x - 0.1, 0.9]); },
  lance: (c, r) => { arc(c, r, 0, -0.75, 0.28); ln(c, r, [0, -0.35, 0, 1], [-0.22, -0.35, -0.34, 0.9], [0.22, -0.35, 0.34, 0.9]); }, hearth: (c, r) => { c.moveTo(0, -r); c.quadraticCurveTo(r * 0.95, 0, r * 0.35, r * 0.7); c.quadraticCurveTo(r * 0.1, r * 0.35, 0, r * 0.05); c.quadraticCurveTo(-r * 0.1, r * 0.35, -r * 0.35, r * 0.7); c.quadraticCurveTo(-r * 0.95, 0, 0, -r); ln(c, r, [-0.8, 0.98, 0.8, 0.98]); },
  skein: (c, r) => { for (const [x, y, s] of [[0.45, 0, 0.5], [-0.35, -0.62, 0.38], [-0.35, 0.62, 0.38]]) { ln(c, r, [x - s, y - s * 0.8, x + s * 0.35, y, x - s, y + s * 0.8], [x + s * 0.35, y, x + s, y]); } },
  drums: (c, r) => { for (const [x, y] of [[-0.6, 0.05], [0.1, -0.45], [0.7, 0.2]]) ln(c, r, [x - 0.15, y - 0.4, x + 0.15, y - 0.4, x + 0.15, y + 0.12, x, y + 0.4, x - 0.15, y + 0.12, x - 0.15, y - 0.4]); ln(c, r, [-1, 0.95, 1, 0.95]); },
  fog: (c, r) => { for (const [y, o] of [[-0.6, 0], [0, 0.4], [0.6, -0.1]]) { c.moveTo(-r, y * r); c.bezierCurveTo(-r * 0.4, (y - 0.45) * r, r * o * 0.2, (y + 0.45) * r, r, y * r); } },
  cache: (c, r) => ln(c, r, [-0.9, -0.1, -0.9, 0.8, 0.9, 0.8, 0.9, -0.1, -0.9, -0.1, -0.65, -0.65, 0.65, -0.65, 0.9, -0.1], [-0.18, 0.35, 0.18, 0.35], [0, 0.17, 0, 0.53]),
  wall: (c, r) => { for (const x of [-0.7, -0.15, 0.4]) { c.moveTo(x * r, -r); c.quadraticCurveTo((x + 0.6) * r, 0, x * r, r); } }, fence: (c, r) => { for (const x of [-0.8, 0, 0.8]) ln(c, r, [x, 0.95, x, -0.95]); for (const y of [-0.4, 0.3]) { ln(c, r, [-0.8, y, -0.4, y - 0.2, 0, y, 0.4, y - 0.2, 0.8, y]); } },
  hush: (c, r) => { arc(c, r, 0, 0, 0.95); ln(c, r, [-0.67, 0.67, 0.67, -0.67]); arc(c, r, 0, 0, 0.32); }, seeds: (c, r) => { for (const [x, y] of [[-0.55, 0.45], [0.55, 0.45], [0, -0.45]]) { arc(c, r, x, y, 0.26); for (let i = 0; i < 5; i++) { const a = i * T / 5; ln(c, r, [x + Math.cos(a) * 0.32, y + Math.sin(a) * 0.32, x + Math.cos(a) * 0.48, y + Math.sin(a) * 0.48]); } } },
  maw: (c, r) => { for (let i = 0; i < 6; i++) { const a = i * T / 6; ln(c, r, [Math.cos(a), Math.sin(a), Math.cos(a + 0.5) * 0.35, Math.sin(a + 0.5) * 0.35]); } arc(c, r, 0, 0, 0.2); }, hail: (c, r) => { for (const [x, y] of [[-0.7, -0.9], [-0.1, -0.5], [0.5, -0.95], [-0.45, 0.1], [0.25, 0.25], [0.85, -0.05]]) ln(c, r, [x, y, x - 0.22, y + 0.65]); },
  star: (c, r) => { arc(c, r, -0.3, 0.4, 0.5); ln(c, r, [0.1, 0.05, 0.95, -0.95], [-0.3, -0.25, 0.35, -0.95], [0.32, 0.45, 0.98, -0.25]); }, heron: (c, r) => { ln(c, r, [1.05, -0.1, 0.5, -0.3, 0.1, 0.1, -0.9, 0.35], [0.1, 0.1, -0.15, -0.95, -0.75, -0.55], [0.1, 0.1, 0.05, 0.95, -0.55, 0.85]); },
  landing: (c, r) => { bell(c, r, 0, -0.35, 0.45); ln(c, r, [-1, 0.9, -0.8, 0.45, -0.6, 0.9, -0.4, 0.45, -0.2, 0.9, 0, 0.45, 0.2, 0.9, 0.4, 0.45, 0.6, 0.9, 0.8, 0.45, 1, 0.9]); }, horn: (c, r) => { c.moveTo(-r * 0.95, r * 0.5); c.quadraticCurveTo(r * 0.1, r * 0.7, r * 0.55, -r * 0.75); c.lineTo(r * 1.0, -r * 0.1); c.quadraticCurveTo(r * 0.4, r * 0.95, -r * 0.95, r * 0.65); ln(c, r, [0.55, -0.75, 1, -0.1]); },
  night: (c, r) => { bell(c, r, -0.55, -0.45, 0.34); bell(c, r, 0.55, -0.45, 0.34); bell(c, r, 0, 0.45, 0.4); },
};
GLYPH.callhand = GLYPH.hand;
// ink underneath, colour on top
export function mark(c, id, x, y, r, col, ink = '#1b1114', w = 1) { const f = GLYPH[id === 'hand' ? 'hand' : id]; if (!f) return; c.save(); c.translate(x, y); c.lineCap = c.lineJoin = 'round'; for (const [q, lw] of [[ink, r * 0.6 * w], [col, r * 0.22 * w]]) { c.strokeStyle = q; c.lineWidth = lw; c.beginPath(); f(c, r); c.stroke(); } c.restore(); }
// a small picture for the menus
export function icon(id, size = 40, col = '#efe4cf') { const d = 2, cv = document.createElement('canvas'); cv.width = cv.height = size * d; cv.style.width = cv.style.height = size + 'px'; const c = cv.getContext('2d'); c.scale(d, d); mark(c, id, size / 2, size / 2, size * 0.31, col); return cv; }
