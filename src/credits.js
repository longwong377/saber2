// Whose work is in here, and under what words. Off the settings page.
import { el } from './ui.js';
import { THANKS, WORDS, NAMES } from './licences.js';
export function creditsPage(ui, bk, open = null) { const p = ui.page('settings credits', 'left wide'), pane = el('div', 'pane'), box = el('div', 'rows thx'); p.append(el('h1', '', open ? open.n : 'Credits'));
  if (open) { box.append(el('p', 'note', open.c), el('p', '', open.at)); if (open.m) box.append(el('p', '', open.m)); box.append(el('p', 'words', WORDS[open.l])); box.tabIndex = 0; }
  else { p.append(el('p', 'lead', 'Wolfnote is built with work that others gave to everybody. Thank you.')); for (const q of THANKS) if (!q.d || window.DESK) { const r = el('div', 'r go'); ui.item(r, q.n, () => creditsPage(ui, bk, q), `${q.s}. ${NAMES[q.l]}`, 'sm'); box.append(r); } }
  const cut = () => { pane.classList.toggle('up', box.scrollTop > 4); pane.classList.toggle('dn', box.scrollTop < box.scrollHeight - box.clientHeight - 4); }; box.addEventListener('scroll', cut); pane.append(box); p.append(pane); requestAnimationFrame(cut); ui.back(p, open ? () => creditsPage(ui, bk) : bk); }
