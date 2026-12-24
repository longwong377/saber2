// Two people in one field, against each of the great ones and a crowd, on a bad line. It looks for crashes on either side, nothing else.
//   LAB_CACHE=/tmp/shapes node --import ./tools/lab-hook.mjs tools/smoke-net.mjs [seconds each] [king queen ...]
import { open } from './lab-net.mjs';
const sec = +process.argv[2] || 15, only = process.argv.slice(3); let bad = 0;
const jobs = ['giant', 'bore', 'king', 'organG', 'queen'].map(gk => [gk, { o: 'giant', gk }, 5]).concat([['crowd', { o: 'cull', t: 'tide' }, 4], ...['baton', 'pair', 'ride', 'choir', 'mirror'].map(fin => [fin, { o: 'duel', fin }, 9])]).filter(j => !only.length || only.includes(j[0]));
const n = jobs.length > 1 ? 0 : 1;
if (!n) { // each in its own process: two games in one are heavy enough
  const { spawnSync } = await import('child_process');
  for (const [k] of jobs) { const r = spawnSync(process.execPath, ['--import', './tools/lab-hook.mjs', 'tools/smoke-net.mjs', sec, k], { encoding: 'utf8', timeout: 240000 }); const out = (r.stdout || '') + (r.stderr || ''), ok = /nothing broke on the way/.test(out) && !/fail +nothing broke|[A-Za-z]*Error:/i.test(out); if (!ok) bad++; console.log((ok ? 'ok ' : 'BROKEN ') + k); if (!ok) console.log(out.split('\n').filter(l => /Error|fail|not ok/i.test(l)).slice(0, 4).join('\n').slice(0, 600) || r.signal); }
  console.log(bad ? 'broken' : 'both sides run'); process.exit(bad ? 1 : 0);
}
const [, x, st] = jobs[0], T = await open(2, { q: '&ping=120&jitter=40&loss=3' }); await T.meet(2); const t = await T.hunt(st, x); T.ok('both in the field', t >= 0);
for (const i of T.alive()) await T.ev(i, () => { globalThis.brain = () => { const g = app.g, p = g?.P, I = app.input; if (!p || p.away || p.dead || g.camp) return; p.hp = p.maxhp; const f = g.finale?.f || g.fighters.filter(q => q.team === 1 && !q.dead).sort((a, b) => a.pos.distanceTo(p.pos) - b.pos.distanceTo(p.pos))[0]; if (!f) return; p.ay = Math.atan2(f.pos.x - p.pos.x, f.pos.z - p.pos.z); I.my = f.pos.distanceTo(p.pos) > 2.4 ? 1 : 0; if (g.frame % 18 === 0) I.hit.add('attack'); if (g.frame % 200 === 0) I.hit.add('shout'); if (g.frame % 310 === 0) I.hit.add('draw'); }; });
await T.run(sec); await T.end(); process.exit();
