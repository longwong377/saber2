// How Haro lost the arm. There is one for every stone you have put up by the ring, and he tells it once.
import { v3 } from './util.js';
import { boutsOf } from './campduel.js';
import { startEmote } from './emotes.js';
import { tell } from './camplife.js';
import { heavy } from './freed.js';
const ARM = [
  ['You want to ask about the arm. Everybody does. They look at the sleeve, and then they talk about the weather.', 'It was a door. An ordinary one. I was leaving, and I was not finished being angry.', 'I went. The arm stayed behind to have the last word.', 'So. Mind how you shut things.'],
  ['I told you that it was a door. I was being polite. It was a goose.', 'She had a field, and I had half a loaf. Somebody had told each of us that the other one would move.', 'I gave her one finger, to see what she would do with it. That is how it starts.', 'She winters down by the lake. We nod.'],
  ['There was no goose. Do not tell Marrow. She has been very kind to me about the goose.', 'I lent it out. There was a man under a bridge, holding it up, and he only had the two. He said that it was just until morning.', 'It was a good bridge. I walked over it for years. It used to pat me on the foot.', 'I have a paper for it somewhere. It is in the other glove.'],
  ['All right. Four stones. There was no door, and no goose, and no bridge.', 'Somebody I loved was going where nobody comes back from. I took hold of his sleeve. I said come home, and I did not let go.', 'He went. I was still holding on.', 'So that is where it is. I do not mind it. It is in good company.', 'No. I tell a lie. It was the goose.'],
];
const WROTE = ['Haro says that he lost the arm to a door.', 'It was not a door. Haro says that it was a goose.', 'There was no goose. Haro says that he lent the arm to a bridge.', 'Haro told me about the arm. He was looking at the fire. Then he said that it was the goose.'], KEEPING = 'It will keep.';
const SHOW = [['weigh', 'tell', 'refuse', 'nod'], ['refuse', 'tell', 'point', 'nod'], ['refuse', 'tell', 'heart', 'nod'], ['nod', 'heart', null, 'heart', 'nod']];
export function armTales(camp, K) { if (camp.app.net) return; const g = camp.g, s = camp.save; let now = null, i = 0, near = 0, wait = 3, told = 0;
  const owed = () => { const B = boutsOf(s), n = Math.min(ARM.length, Math.max(B.stones || 0, B.done ? 4 : B.r || 0)); return K.arm < n ? K.arm : -1; }, free = () => camp.bouts?.can() && !camp.asked && !camp.app.hold && !camp.menu && !camp.shown?.length && !(camp.tour && !camp.tour.off) && !heavy(s.tale);
  const say = (t, em) => { const H = camp.master; H.at = () => camp.P.center(v3()); H.say?.(0.8, t.length); camp.bubble({ man: { n: 'Haro', pitch: 0.7 }, pos: H.pos, m: H }, t); if (em) startEmote(H, em, 1); };
  camp.armT = { get on() { return !!now; }, tell: (n) => { now = ARM[n]; i = 0; wait = 0; told = n; } };
  g.actors.push({ blow() {}, draw() {}, update: (dt) => { if (camp.dead) return false; const H = camp.master, P = camp.P; if (!H) return true; const d = P.pos.distanceTo(H.pos), quiet = !camp.bub || camp.bub.t > camp.bub.T;
    if (now) { /* he stands where he is until he has finished */ H.goal = null; if (camp.bout && typeof camp.bout.st !== 'string') camp.bout.t = Math.min(camp.bout.t, 2.9); if (!camp.bouts?.can() || d > 9) { now = null; if (d > 9 && camp.st === 'home' && i > 0 && !camp.busyScene) say(KEEPING); wait = 20; return true; } wait -= dt; if (wait > 0 || !quiet) return true; if (i < now.length) { say(now[i], SHOW[told][i]); i++; wait = 0.8; } else { now = null; K.arm = Math.max(K.arm, told + 1); tell(s, WROTE[told], 'won'); camp.app.saveNow(); wait = 1e9; } return true; }
    if ((wait -= dt) > 0) return true; if (d > 4.3 || !quiet || camp.cu || owed() < 0 || !free()) { near = 0; return true; } near += dt; if (near > 0.9) { near = 0; camp.armT.tell(owed()); } return true; } }); }
