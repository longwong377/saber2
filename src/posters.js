// A painted card of a place, made from that place's own light: the same hour and weather you will find there.
import { Rng, hashStr } from './util.js';
import { THEATRES, moodOf } from './theatres.js';
const css = (n) => '#' + ((Array.isArray(n) ? n[0] : n) >>> 0).toString(16).padStart(6, '0'), W = 360, H = 460;
// p: a thing standing on the near ground (base y 340). h: the enormous thing far off (base y 318), drawn in haze
const ART = {
  saffron: { p: x => `<path d="M${x} 340q4-60 26-78q22 18 26 78z"/>` },
  glass: { p: x => `<path d="M${x} 340l12-92l14 60l10-84l18 116z"/>` },
  ashen: { p: x => `<path d="M${x} 340v-70h10v-26h11v44h10v-62h11v114z"/>` },
  firs: { p: x => `<path d="M${x} 340l20-44h-11l17-34h-9l14-34l14 34h-9l17 34h-11l20 44z"/>` },
  nave: { p: x => `<path d="M${x} 340v-60q22-52 46 0v60h-9v-52q-14-30-28 0v52z"/>` },
  tide: { h: x => `<path d="M${x - 24} 330q2-34 40-40l6-20q-12-4-14-16l-10-4l8-16q-4-34 6-44l-4-26l12 14l6-22l9 20l12-20l5 22l14-14l-2 28q14 34-2 62q-6 12-14 16l4 20q36 8 40 40z"/><path d="M${x + 14} 216h10M${x + 20} 246h12" fill="none"/>`, p: x => `<path d="M${x} 340v-52l22-22l22 22v52z"/><path d="M${x + 14} 340v-20h14v20z" fill="#0004"/>`, w: 1 },
  canyon: { h: x => `<path d="M${x - 40} 330l10-120q50-80 120-20l22 140h-34l-14-96q-28-34-52 6l-10 90z"/>`, p: x => `<path d="M${x} 340l14-62l-16-8l2-20l56 2l0 16l-18 10l12 62z"/>`, b: 1 },
  marsh: { h: x => `<path d="M${x} 330l10-96q-30-8-34-34l40-8l22-66q-2-20 18-22l30 12l-26 6l-12 70q44 6 60 40l-46 10l8 88h-6l-14-88h-14l-22 88z"/>`, p: x => `<path d="M${x + 8} 340q8-40-4-70l-24-2q24-26 60-20q20 6 30 22l-34 2q-4 34 14 68z"/>`, l: '#ffcf70' },
  ribs: { h: x => [0, 38, 76, 114].map(d => `<path d="M${x - 40 + d} 330q-34-140 56-168q-50 48-34 168z"/>`).join(''), p: x => `<path d="M${x} 340q-14-66 34-84q-20 34-10 84z"/>` },
  bells: { h: x => `<path d="M${x - 70} 330l18-34h12l10-36h14l12-38h14l10-36h40l10 36h14l12 38h14l10 36h12l18 34z"/>`, p: x => `<path d="M${x + 20} 318q2-34 16-34q14 0 16 34z" fill="#e0b050"/><path d="M${x + 6} 340v-78h-14q-4-12-8-16q52 10 104 0q-4 8-8 16h-14v78h-9v-60h-42v60z"/>`, c: '#d0483a' },
  wheat: { h: x => `<path d="M${x} 330l12-116q22-26 44 0l12 116z"/><path d="M${x + 34} 206m-6-6l56-62l12 12l-58 60l60 50l-12 14l-58-54l-46 60l-14-10l48-60l-62-46l10-14z"/>`, p: x => `<path d="M${x - 8} 340q-4-30 12-46q18-18 36 0q18 16 14 46z"/><path d="M${x + 2} 318q20 8 44-2M${x + 8} 300q14 6 32 0" fill="none"/>`, c: '#d8a040', f: 1 },
  coast: { h: x => `<path d="M${x} 330l10-150h-8v-10h8v-24l14-16l14 16v24h8v10h-8l12 150z"/><path d="M${x + 7} 230h35l2 26h-39zM${x + 3} 282h43l2 26h-47z" fill="#c8463e"/>`, p: x => `<path d="M${x} 340l8-50l-8-10l10-34h30l8 30l-8 14l10 50z"/>`, v: 1 },
};
export function poster(key, seed, omen) {
  const t = moodOf(key, seed) || THEATRES[key], a = ART[key] || ART.saffron, r = new Rng(hashStr(key + seed)), id = 'p' + (hashStr(key + seed) % 1e7), zen = css(t.zen), hor = css(t.hor), haze = css(t.fogC), g = t.ground.map(css), ink = css(t.ink), night = t.hour === 'night' || t.dark; let o = '';
  const ridge = (y, k, f) => { let d = `M0 ${H}`; const p = r.r(0, 9), q = r.r(0, 9); for (let x = 0; x <= W; x += 12) d += `L${x} ${(y + Math.sin(x * 0.011 * f + p) * k + Math.sin(x * 0.029 * f + q) * k * 0.45).toFixed(1)}`; return d + `L${W} ${H}Z`; };
  if (night) for (let i = 0; i < 34; i++) o += `<circle cx="${r.r(0, W).toFixed(0)}" cy="${r.r(0, 230).toFixed(0)}" r="${r.r(0.6, 1.8).toFixed(1)}" fill="#fff" opacity=".8"/>`;
  if (t.aur) for (let i = 0; i < 4; i++) { const x = r.r(-20, 300), w = r.r(40, 90); o += `<path d="M${x} 40q${w * 0.5} 40 ${w} 0t${w} 10l-10 150q-${w * 0.5}-40-${w} 0t-${w}-10z" fill="${i % 2 ? '#a070ff' : '#5cffb0'}" opacity=".32"/>`; }
  const mx = r.r(70, 290), my = r.r(70, 140), mr = r.r(34, 58); if (!(t.cover > 0.8)) o += `<path d="M${mx} ${my - mr}a${mr} ${mr} 0 1 0 ${mr * 0.9} ${mr * 0.6}l${-mr * 0.5} ${-mr * 0.2}l${mr * 0.1} ${-mr * 0.5}z" fill="${css(t.moon)}" opacity=".9"/>`;
  else for (let i = 0; i < 5; i++) { const x = r.r(-60, 280), y = r.r(20, 170), w = r.r(110, 220); o += `<path d="M${x} ${y}q${w * 0.2}-34 ${w * 0.45}-12q${w * 0.3}-26 ${w * 0.55} 12q-${w * 0.5} 16-${w} 0z" fill="${css(i % 2 ? t.cA : t.cB)}" opacity=".8"/>`; }
  o += `<path d="${ridge(292, 22, 1)}" fill="${haze}" opacity=".75"/>`; if (a.h) { const x = r.r(80, 210); o += `<g fill="${haze}" stroke="${ink}" stroke-width="2" stroke-opacity=".45" stroke-linejoin="round">${a.h(x)}</g><g fill="${ink}" opacity=".2">${a.h(x)}</g>`; }
  if (a.v) o += `<path d="M0 330q40-44 86-10q-8-20 30-22q50 4 74 34q30-40 80-14q40-20 90 12v60H0z" fill="${css(t.waterC[1])}" stroke="#fff" stroke-width="7"/>`;
  let pr = ''; const n = 2 + r.i(3), at = []; for (let i = 0; i < n; i++) { const x = r.r(10 + i * 300 / n, 290 / n * (i + 0.8)); at.push(x); pr += a.p(x); }
  const mid = a.w || key === 'marsh' ? css(t.waterC[1]) : g[0]; o += `<g fill="${a.c ?? css(t.stone[0])}" stroke="${ink}" stroke-width="2.5" stroke-linejoin="round">${pr}</g>`; if (a.l) for (const x of at) o += `<circle cx="${x + 20}" cy="${270 + r.r(0, 14)}" r="5" fill="${a.l}"/><circle cx="${x + 20}" cy="276" r="16" fill="${a.l}" opacity=".25"/>`;
  o += `<path d="${ridge(334, a.w ? 2 : 14, 1.4)}" fill="${mid}" stroke="${ink}" stroke-width="2.5"/>`; if (a.w) o += `<g fill="${css(t.stone[0])}" opacity=".35" transform="matrix(1 0 0 -.55 0 527)">${pr}</g>`;
  if (a.b) o += `<path d="M150 ${H}q30-60 20-126h34q-2 70 34 126z" fill="${g[1]}" stroke="${ink}" stroke-width="2.5"/><path d="M128 372q56 26 112-2" fill="none" stroke="${ink}" stroke-width="6" stroke-dasharray="5 3"/><path d="M128 354q56 26 112-2M128 344v32M240 342v32" fill="none" stroke="${ink}" stroke-width="3"/>`;
  if (a.f) for (let i = 0; i < 7; i++) { const x = r.r(0, 330), h = r.r(26, 60); o += `<path d="M${x} 352q-6-${h * 0.5} 10-${h}q2 14 10 ${h * 0.3}q8 ${h * 0.4}-2 ${h * 0.7}z" fill="#ff8a2c" stroke="#ffd070" stroke-width="2"/>`; }
  o += `<path d="${ridge(394, a.w ? 4 : 13, 0.9)}" fill="${g[1]}" stroke="${ink}" stroke-width="2.5"/>`; const G = t.grass; if (G && G.d > 0.3) { let d = ''; for (let x = 0; x < W; x += 9) { const h = 14 + G.h * 34 * r.r(0.6, 1.1); d += `M${x} ${H}l3-${(h + 26).toFixed(0)}l5 ${(h + 26).toFixed(0)}`; } o += `<path d="${d}" fill="${css(G.b)}" stroke="${ink}" stroke-width="1"/>`; }
  if (t.wet || t.sky === 'snow' || t.sky === 'ash' || t.front) { let d = ''; for (let i = 0; i < 60; i++) { const x = r.r(0, W) | 0, y = r.r(0, H) | 0; d += t.wet ? `M${x} ${y}l-6 26` : t.front ? `M${x} ${y}l34 4` : `M${x} ${y}l1 1`; } o += `<path d="${d}" stroke="${t.sky === 'ash' ? '#2a1c20' : t.front ? hor : '#fff'}" stroke-width="${t.wet ? 1.2 : t.front ? 2 : 4}" stroke-linecap="round" opacity=".55"/>`; }
  if (t.sky === 'fog' || omen === 'fog') o += `<rect y="210" width="${W}" height="190" fill="url(#${id}f)"/>`;
  return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${omen === 'fog' ? hor : zen}"/><stop offset=".68" stop-color="${hor}"/></linearGradient><linearGradient id="${id}f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${haze}" stop-opacity="0"/><stop offset=".55" stop-color="${haze}" stop-opacity=".85"/><stop offset="1" stop-color="${haze}" stop-opacity="0"/></linearGradient></defs><rect width="${W}" height="${H}" fill="url(#${id})"/>${o}</svg>`;
}
