// What you can do, as painted signs. Touch one to read one line about it.
import { VOICES, SLOTS, okSlots, FED, STEP, fed } from './powers.js';
import { V, SCHOOLS } from './verses.js';
import { CALLS, okCalls } from './calls.js';
import { HANDS, handRank } from './fists.js';
import { icon } from './glyphs.js';
import { cue } from './input.js';
import { el } from './ui.js';
import { tintOf } from './hud.js';
import { voiceCard } from './cardart.js';
import { due } from './portrait.js';
import { handArt } from './lessonart.js';
export function sign(id, name, col, cls = '', px = 50) { const b = el('button', 'sg ' + cls); b.setAttribute('aria-label', name); b.style.setProperty('--c', col); const h = el('i', 'hx'); h.append(icon(id, px)); b.append(h, el('span', '', name)); return b; }
const CALLED = { pack: 'wolf', bell: 'voice', storm: 'storm', lance: 'vow', hand: 'stone', hearth: 'vow', skein: 'wind', drums: 'stone', fog: 'wind', cache: 'vow', wall: 'stone', fence: 'edge', hush: 'voice', seeds: 'dark', maw: 'dark', hail: 'edge', star: 'vow', heron: 'wind', landing: 'stone', horn: 'voice', night: 'dark' };
const PAGES = [['v', 'Voices', 'shout'], ['h', 'Open Hand', 'hand'], ['c', 'Calls', 'pack']];
export function voicePage(ui, bk) {
  const a = ui.app, s = a.save; s.slots = okSlots(s.slots); s.calls = okCalls(s.calls); s.fistUse = s.fistUse || { n: 0 }; const thumb = a.touch?.on; let pg = ui.vpg || 'v', sel = null;
  const p = ui.page('voice', 'left deep' + (a.g?.mode ? ' dim' : '')); p.append(el('h1', '', 'The Voice')); const tabs = el('div', 'tabs'), line = el('p', 'vline'), box = el('div', 'vbox'); p.append(tabs, line, box);
  const tell = (n, t) => { line.replaceChildren(el('b', '', n), document.createTextNode(t || '')); };
  const keep = () => { a.saveNow(); const P = a.g?.P; if (P?.V && a.g.mode) { P.V.slots = okSlots(s.slots); P.V.map(); } };
  const put = (im, cv) => { if (!cv || !im.isConnected) return; const o = document.createElement('canvas'); o.width = cv.width; o.height = cv.height; o.getContext('2d').drawImage(cv, 0, 0); im.replaceChildren(o); };
  const cell = (id, name, txt, col, on, cls = '', extra, pic) => { const b = el('button', 'vc ' + cls), im = el('span', 'im'); b.setAttribute('aria-label', name); b.append(im, el('span', 'nm', name)); im.style.setProperty('--c', col); im.append(icon(id, 62)); if (pic) pic(im); else due(() => im.isConnected && put(im, voiceCard(id, col, pg === 'c' ? CALLED[id] || 'vow' : null))); if (extra) b.append(...[extra].flat()); const f = () => tell(name, txt); b.addEventListener('mouseenter', f); b.addEventListener('focus', f); if (on) b.addEventListener('click', () => { a.sound('ui'); on(b); }); return b; };
  const pips = (n, of, frac) => { const d = el('i', 'pips'); for (let i = 0; i < of; i++) { const q = el('u'); q.style.setProperty('--f', i < n ? 1 : i === n ? frac : 0); d.append(q); } return d; };
  const draw = () => {
    tabs.replaceChildren(...PAGES.map(([k, n]) => el('button', pg === k ? 'sel' : '', n, () => { pg = ui.vpg = k; sel = null; a.sound('ui'); draw(); }))); box.replaceChildren(); const G = el('div', 'vgrid'); let q = Promise.resolve();
    if (pg === 'v') {
      tell(sel ? VOICES[sel].n : '', sel ? thumb ? 'Now the one it trades with.' : 'Now the key it should live under.' : thumb ? 'Touch two and they trade places.' : 'Pick one, then the key it should live under.');
      const sung = (a.run?.song || []).filter(Boolean).map(q => V[q.id]?.k), num = (id) => sung.filter(k => k === FED[id]).length, rank = (id) => { const n = num(id), r = fed(n), d = pips(r, 3, r < 3 ? (n - STEP[r]) / (STEP[r + 1] - STEP[r]) : 0); d.style.setProperty('--p', SCHOOLS[FED[id]][1]); return d; }, say = (id) => `${VOICES[id].s} ${fed(num(id)) > 2 ? VOICES[id].up : SCHOOLS[FED[id]][0] + ' verses make it stronger.'}`, used = new Set(Object.values(s.slots));
      const L = el('div', 'vkeys'); for (const k of SLOTS) { const id = s.slots[k]; L.append(cell(id, VOICES[id].n, say(id), tintOf(id), () => { if (sel && sel !== id) { const o = SLOTS.find(q => s.slots[q] === sel); if (o) s.slots[o] = id; s.slots[k] = sel; sel = null; keep(); } else sel = sel === id ? null : id; draw(); }, sel === id ? 'sel' : sel ? 'open' : '', thumb ? rank(id) : [el('em', '', cue(a.input.keys[k])), rank(id)])); } box.append(L);
      for (const id in VOICES) if (!used.has(id)) G.append(cell(id, VOICES[id].n, say(id), tintOf(id), () => { sel = sel === id ? null : id; draw(); }, sel === id ? 'sel' : 'rest', rank(id)));
    } else if (pg === 'h') { tell('', 'Put the blade away and fight. Each one comes with use.'); const n = s.fistUse.n || 0, hr = handRank(n); HANDS.forEach((h, i) => { const lo = i ? HANDS[i - 1][2] : 0; G.append(cell('hand', h[0], h[1], '#d98a4a', null, 'big' + (i < hr ? '' : ' dim'), pips(i < hr ? 1 : 0, 1, i === hr ? (n - lo) / (h[2] - lo) : 0), (im) => { q = q.then(() => im.isConnected && handArt(a, i, s.look)).then(c => put(im, c)).catch(e => console.warn('no hand', i, e)); })); });
    } else { tell('', 'Six come when you call. Choose which.'); G.classList.add('many'); for (const c of CALLS) { const i = s.calls.indexOf(c.id); G.append(cell(c.id, c.n, c.s + '.', tintOf(c.id), () => { if (i >= 0) { if (s.calls.length > 1) s.calls.splice(i, 1); } else { if (s.calls.length >= 6) s.calls.shift(); s.calls.push(c.id); } a.saveNow(); draw(); }, i >= 0 ? 'on' : 'rest')); } }
    box.append(G); };
  draw(); ui.back(p, () => { s.calls = okCalls(s.calls); a.saveNow(); bk(); });
}
