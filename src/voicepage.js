// What you can do, as pictures. Touch one to read one line about it.
import { VOICES, SLOTS, okSlots, known, toNext } from './powers.js';
import { CALLS, CALL, okCalls } from './calls.js';
import { HANDS, handRank } from './fists.js';
import { icon } from './glyphs.js';
import { keyName } from './input.js';
import { el } from './ui.js';
export function voicePage(ui, bk) {
  const a = ui.app, s = a.save; s.slots = okSlots(s.slots); s.calls = okCalls(s.calls); s.voiceUse = s.voiceUse || {}; s.fistUse = s.fistUse || { n: 0 };
  const p = ui.page('voice', 'left deep' + (a.g?.mode ? ' dim' : '')); p.append(el('h1', '', 'The Voice')); const line = el('p', 'vline'); const tell = (n, t) => { line.replaceChildren(el('b', '', n), document.createTextNode(t ? '  ' + t : '')); }; const box = el('div', 'vbox'); p.append(line, box); tell('', 'Pick one, then the key it should live under.');
  let sel = null; const keep = () => { a.saveNow(); const P = a.g?.P; if (P?.V && a.g.mode) { P.V.slots = okSlots(s.slots); P.V.map(); } };
  const cell = (id, name, txt, on, cls = '', extra) => { const b = el('button', 'vc ' + cls); b.setAttribute('aria-label', name); b.append(icon(id, 46)); if (extra) b.append(extra); const f = () => tell(name, txt); b.addEventListener('mouseenter', f); b.addEventListener('focus', f); if (on) b.addEventListener('click', () => { a.sound('ui'); on(b); }); return b; };
  const pips = (n, of, frac) => { const d = el('i', 'pips'); for (let i = 0; i < of; i++) { const q = el('u'); q.style.setProperty('--f', i < n ? 1 : i === n ? frac : 0); d.append(q); } return d; };
  const draw = () => { box.replaceChildren(); const L = el('div', 'vrow slots'); for (const k of SLOTS) { const id = s.slots[k]; const lab = el('em', '', keyName(a.input.keys[k])); L.append(cell(id, VOICES[id].n, VOICES[id].s, () => { if (sel && sel !== id) { const other = SLOTS.find(q => s.slots[q] === sel); if (other) s.slots[other] = id; s.slots[k] = sel; sel = null; keep(); draw(); } else { sel = sel === id ? null : id; draw(); } }, sel === id ? 'sel' : '', lab)); } box.append(L);
    const V = el('div', 'vrow'); for (const id in VOICES) { const n = s.voiceUse[id] || 0, r = known(n); const inS = Object.values(s.slots).includes(id); V.append(cell(id, VOICES[id].n, VOICES[id].s + (r >= 3 ? ' ' + VOICES[id].up : ''), () => { sel = sel === id ? null : id; draw(); }, (inS ? 'on ' : '') + (sel === id ? 'sel' : ''), pips(r, 3, toNext(n)))); } box.append(V);
    box.append(el('h3', '', 'Open Hand')); const H = el('div', 'vrow'); const n = s.fistUse.n || 0, hr = handRank(n); HANDS.forEach((h, i) => { const lo = i ? HANDS[i - 1][2] : 0; H.append(cell('hand', h[0], h[1], null, i < hr ? 'on' : 'off', pips(i < hr ? 1 : 0, 1, i === hr ? (n - lo) / (h[2] - lo) : 0))); }); box.append(H);
    box.append(el('h3', '', 'What you can call')); const C = el('div', 'vrow'); for (const c of CALLS) { const i = s.calls.indexOf(c.id); C.append(cell(c.id, c.n, c.s + '.', () => { if (i >= 0) { if (s.calls.length > 1) s.calls.splice(i, 1); } else { if (s.calls.length >= 6) s.calls.shift(); s.calls.push(c.id); } a.saveNow(); draw(); }, i >= 0 ? 'on' : 'off')); } box.append(C); };
  draw(); ui.back(p, () => { s.calls = okCalls(s.calls); a.saveNow(); bk(); }); void CALL; }
