// What they say of you: thirty-two things worth remembering, read off what the save already counts. Under Steam they are its achievements as well.
// [the name Steam knows it by, its title, one line, its mark, how far (have, need), 1 if it is not told beforehand]
// The names in capitals may never change once the game is out. desktop/ACHIEVEMENTS.md is written from this list by tools/honours.mjs
import { fieldNo } from './shape.js';
import { RELICS } from './verses.js';
import { VOWS } from './vows.js'; // after the verses: the two lean on each other
import { T_KEYS, THEATRES } from './theatres.js';
import { FINALS } from './finals.js';
import { GROWS } from './camplife.js';
import { mastOf, learnt } from './mastery.js';
import { HANDS } from './fists.js';
const n = (o, f = Boolean) => Object.values(o || {}).filter(f).length, big = (k) => (s) => [s.marks?.[k] || s.known?.[k] ? 1 : 0, 1], best = (k, q) => (s) => [s.best[k] || 0, q], act = (q) => (s) => [Math.min(q, s.tale?.act || 0), q], sworn = VOWS.map(v => 'v:' + v.id);
export const HONOURS = [
  ['FIRST_FIELD', 'Somebody Heard That', 'Win your first field.', 'shout', best('hunt', 1)],
  ['CARILLON', 'Eleven to Carry the Leg', 'Bring down the Carillon.', 'bell', big('giant')],
  ['LONG_BORE', 'Stand Still, Then Do Not', 'Bring down the Long Bore.', 'drill', big('bore')],
  ['BURIED_KING', 'Took Him by the Hand', 'Bring down the Buried King.', 'callhand', big('king')],
  ['WALKING_ORGAN', 'Return to Sender', 'Bring down the Walking Organ.', 'horn', big('organG')],
  ['MOTH_QUEEN', 'Warm Behind the Wing', 'Bring down the Moth Queen.', 'moth', big('queen')],
  ['BIRDS', 'Then We Heard Birds', 'Win the last field, and break the Quiet.', 'heron', best('won', 1)],
  ['HIS_NAME', 'He Had a Name', 'Win the last field again, and hear who he was.', 'listen', act(2), 1],
  ['THE_CHOICE', 'Your Turn to Speak', 'Hear the whole of it, and choose.', 'compel', act(3), 1],
  ['FIVE_LAST', 'Five Last Songs', 'Win each of the five last fields.', 'choir', (s) => [n(s.fins), 5]],
  ['ONE_OF_US', 'One of Our Own', 'Beat one of the Hollow.', 'echo', (s) => [s.known?.rival || s.hollowed?.length ? 1 : 0, 1]],
  ['TEN_HOLLOW', 'We Wrote Them Down', 'Lay ten of the Hollow to rest.', 'raise', (s) => [s.hollowed?.length || 0, 10]],
  ['FIRST_WINTER', 'Snow on the Collar', 'Win a hunt in the first winter.', 'v:rime', (s) => [Math.max(0, (s.winter?.max || 0) - 1), 1]],
  ['FIFTH_WINTER', 'Half the Dark', 'Win your way through five winters.', 'v:glacier', (s) => [Math.max(0, (s.winter?.max || 0) - 1), 5]],
  ['LAST_WINTER', 'No Fire Lit', 'Win your way to the last winter.', 'still', (s) => [Math.max(0, (s.winter?.max || 0) - 1), 9]],
  ['THOUSAND', 'A Thousand Fewer', 'Free a thousand of the Mute.', 'spark', best('kills', 1000)],
  ['TEN_THOUSAND', 'They Tell Children About You', 'Free ten thousand of the Mute.', 'storm', best('kills', 10000)],
  ['CHAIN', 'Without a Breath', 'Reach a chain of fifty.', 'rend', best('chain', 50)],
  ['HOWL', 'Heard Three Valleys Over', 'Fight a field so well that it is called a Howl.', 'pack', (s) => [n(s.grades, g => g?.[0] >= 4) ? 1 : 0, 1]],
  ['EVERY_LAND', 'Mud from Everywhere', 'Win a field in every land.', 'foot', (s) => { const l = new Set(Object.keys(s.grades || {}).map(k => k.split(':').pop())); return [T_KEYS.filter(k => l.has(k)).length, T_KEYS.length]; }],
  ['ONE_BLADE', 'One Faithful Hand', 'Learn all six moves of one blade.', 'v:honed', (s) => [Math.max(0, ...Object.values(mastOf(s)).map(learnt)), 6]],
  ['OPEN_HAND', 'Leave It at Home', 'Learn everything the open hand can teach.', 'hand', (s) => [HANDS.filter(h => (s.fistUse?.n || 0) >= h[2]).length, HANDS.length]],
  ['ONE_VOW', 'One Sentence', 'Swear a vow and take it to a field.', 'v:vow', (s) => [sworn.some(k => s.foes?.[k]) ? 1 : 0, 1]],
  ['ALL_VOWS', 'Kept Every Word', 'Swear each of the eight vows.', 'v:between', (s) => [sworn.filter(k => s.foes?.[k]).length, sworn.length]],
  ['FIFTY_VERSES', 'Fifty Verses', 'Sing fifty different verses.', 'v:song', (s) => [Object.keys(s.foes || {}).filter(k => k.startsWith('v:') && !sworn.includes(k)).length, 50]],
  ['ALL_RELICS', 'Nothing Left on the Rack', 'Own every relic the smith has.', 'cache', (s) => [RELICS.filter(r => s.own?.includes(r.id)).length, RELICS.length]],
  ['CAMP_WHOLE', 'A Town, Nearly', 'Raise everything the Camp can hold.', 'hearth', (s) => [s.camp?.got?.length || 0, GROWS.length]],
  ['OUR_DEAD', 'We Say Their Names', 'Carry one of your own up the hill.', 'lance', (s) => [s.pack?.graves?.some(g => g.buried) ? 1 : 0, 1]],
  ['OLD_FRIEND', 'My Knees Say Rain', 'Keep one of your pack alive through ten hunts.', 'drums', (s) => [Math.max(0, ...(s.pack?.men || []).map(m => m.hunts || 0)), 10]],
  ['SWORN_BEAST', 'It Chose You', 'Let a beast come to trust you as far as it can.', 'stoat', (s) => [Math.min(400, Math.round(Math.max(0, ...(s.kin?.list || []).map(m => m.xp || 0)))), 400]],
  ['TOGETHER', 'Not Alone', 'Win a field with a friend.', 'lend', (s) => [s.camp?.count?.together || 0, 1]],
  ['LESSONS', 'Teacher Has Nothing Left', 'Finish every lesson.', 'heel', (s) => [n(s.lessons), 12]],
].map(([id, t, s, g, f, hid]) => ({ id, t, s, g, f, hid: !!hid }));
const far = (h, s) => { try { return h.f(s); } catch { return [0, 1]; } };
export const has = (s, id) => !!s.said?.[id];
// looked at whenever the save is written. quiet: when the game starts, so that an old save is not read out aloud
export function hear(a, quiet) { const s = a.save, got = s.said ||= {}, l = []; for (const h of HONOURS) if (!got[h.id]) { const [q, need] = far(h, s); if (q >= need) { got[h.id] = Math.floor(Date.now() / 864e5) || 1; l.push(h); } } if (quiet) globalThis.WOLF_STEAM?.unlock(HONOURS.filter(h => got[h.id]).map(h => h.id)); else if (l.length) { globalThis.WOLF_STEAM?.unlock(l.map(h => h.id)); a.honoured?.(l); } return l; }
// the page: what is said already, in ink, and what might be
export function honoursPage(ui, back, { el, icon }) { const a = ui.app, s = a.save, p = ui.page('honours', 'left deep wide'), top = el('div', 'top'), k = HONOURS.filter(h => has(s, h.id)).length; hear(a); top.append(el('h1', '', 'What they say of you'), el('span', 'echo', `${k} of ${HONOURS.length}`)); p.append(top); const box = el('div', 'hons'); p.append(box);
  for (const h of [...HONOURS].sort((x, y) => has(s, y.id) - has(s, x.id))) { const on = has(s, h.id), d = el('div', 'hon' + (on ? ' on' : '')), t = el('div'), [q, need] = far(h, s); d.tabIndex = 0; d.append(icon(h.g, 46, on ? '#ffc860' : '#8d7a70'), t); t.append(el('b', '', on || !h.hid ? h.t : 'Not yet'), el('i', '', on || !h.hid ? h.s : 'You will know it when you hear it.')); if (!on && need > 1 && q > 0 && !h.hid) { const bar = el('u'); bar.style.setProperty('--k', Math.min(1, q / need)); bar.title = `${Math.floor(q)} of ${need}`; t.append(bar); } d.setAttribute('aria-label', `${h.t}. ${h.s} ${on ? 'Done' : 'Not yet'}`); box.append(d); } ui.back(p, back); }

// ---------------------------------------------------------------- what friends see next to your name in Steam
const MODE = { front: 'The Front', war: 'Two Armies', endless: 'Endless', ladder: 'Duels', rush: 'The Five', sandbox: 'The Sandbox', pvp: 'Fighting a friend' };
export function whereAt(a) { const g = a.g, r = a.run, k = (a.net?.mates.size || 1) - 1, w = k > 0 ? k > 1 ? `, with ${['', '', 'two', 'three'][k]} friends` : ', with a friend' : ''; let t = 'At the front page', f = ''; if (a.net && a.state === 'menu' && !r) t = 'Calling a pack'; if (g?.camp) t = 'At the Camp'; else if (r && a.state === 'field' && g?.mode) { const nd = g.mode.node || {}, land = THEATRES[g.w.key]?.name || ''; if (r.single) t = `${MODE[r.mode] || 'One fight'}, ${land}`; else { f = String(fieldNo(r, r.stage)); t = nd.o === 'duel' ? `The last fight: ${FINALS[nd.fin || 'baton']?.[0] || ''}` : nd.o === 'rest' ? `At the fire before field ${f}` : `${land}, field ${f}`; } } return { where: t + w, field: f }; }
let told = ''; export function tellFriends(a) { const S = globalThis.WOLF_STEAM; if (!S) return; const o = whereAt(a), k = o.where; if (k === told) return; told = k; S.presence({ status: k, steam_display: '#Where', ...o }); }
