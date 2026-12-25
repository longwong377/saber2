// The story, with two in the field: the scene after the last blow is on both screens, the one who leads answers for both, and a Hollow who kneels does it for both.
//   LAB_CACHE=/tmp node --import ./tools/lab-hook.mjs tools/smoke-tale.mjs [0 1 2 kneel]
import { open } from './lab-net.mjs';
const jobs = process.argv.slice(2);
if (jobs.length !== 1) { let bad = 0; const { spawnSync } = await import('child_process'); for (const k of jobs.length ? jobs : ['0', '1', '2', 'kneel']) { const r = spawnSync(process.execPath, ['--import', './tools/lab-hook.mjs', 'tools/smoke-tale.mjs', k], { encoding: 'utf8', timeout: 240000 }), out = (r.stdout || '') + (r.stderr || ''), ok = /nothing broke on the way/.test(out) && !/^ *fail|[A-Za-z]*Error:/im.test(out); if (!ok) bad++; console.log((ok ? 'ok ' : 'BROKEN ') + k); if (!ok) console.log(out.split('\n').filter(l => /Error|fail/i.test(l)).slice(0, 6).join('\n').slice(0, 900) || r.signal || out.slice(-600)); } console.log(bad ? 'broken' : 'the story is told to everybody'); process.exit(bad ? 1 : 0); }
const k = jobs[0], T = await open(2, { q: '&ping=90&jitter=20' }); await T.meet(2);
for (const i of [0, 1]) await T.ev(i, (k) => { const s = app.save; s.tale ||= {}; s.tale.act = k === 'kneel' ? 0 : +k; globalThis.brain = () => { const p = app.g?.P; if (p) p.hp = p.maxhp; }; }, k);
const t = await T.hunt(k === 'kneel' ? 5 : 9, k === 'kneel' ? { o: 'cull', t: 'saffron' } : { o: 'duel', fin: 'baton', t: 'saffron' }); T.ok('both in the field', t >= 0); await T.run(8);
if (k === 'kneel') {
  await T.ev(0, async () => { const g = app.g, s = app.save, R = await import('../src/rivals.js'); if (!s.rivals?.length) s.rivals = R.rivalsOf ? R.rivalsOf(s) : []; const v = s.rivals[0]; const f = g.spawn('rival', g.P.pos.x + 4, g.P.pos.z, { rv: v, quiet: true }); globalThis.F = f; });
  await T.run(2); await T.ev(0, () => { const f = globalThis.F; f.noFlee = 0; f.hunt = 1; f.hp = 0; f.die({ src: app.g.P, dir: app.g.P.FF, kind: 'blade' }); }); await T.run(2);
  const a = await T.ev(0, () => ({ pled: !!globalThis.F.pled, dead: !!globalThis.F.dead })), b = await T.ev(1, () => app.g.fighters.filter(f => f.isRival && f.kneel > 0.4).length); T.ok('it kneels, and they both see it', a.pled && !a.dead && b === 1, JSON.stringify([a, b]));
  await T.ev(0, () => { app.input.hit.add('howl'); }); await T.run(2); const c = await T.ev(0, () => [app.run.pals?.length, !!globalThis.F.dead, app.save.tale.home?.length]); T.ok('and gets its voice back', c[0] === 1 && c[1], JSON.stringify(c)); await T.run(8);
} else {
  await T.ev(0, () => { const g = app.g, f = g.mode.bossF; globalThis.F = f; f.hp = 0; f.die({ src: g.P, dir: g.P.FF, kind: 'blade' }); }); let seen = [0, 0], act = [0, 0], ends = 0; const at = [null, null];
  for (let i = 0; i < 90 && !ends; i++) { await T.run(1); for (const j of [0, 1]) { const q = await T.ev(j, () => { const S = app.g?.scene, P = app.g?.P; if (S?.pickB && S.askDone) S.askDone(S.askL[0][2]); return { s: !!S?.l && !S.over, act: app.save.tale.act, end: app.save.tale.end, x: P ? [P.pos.x, P.pos.z] : null, wait: !!S?.wait, ui: app.ui?.pageK || app.state, done: !!app.won_ }; }).catch(() => null); if (!q) continue; if (q.s) { seen[j]++; at[j] ||= q.x; } act[j] = q.act; if (q.done && j === 0) ends = 1; } }
  T.ok('the scene is on both screens', seen[0] > 5 && seen[1] > 5, JSON.stringify(seen)); T.ok('and it counts for both', act[0] === +k + 1 && act[1] === +k + 1, JSON.stringify(act)); T.ok('they do not stand in one another', at[0] && at[1] && Math.hypot(at[0][0] - at[1][0], at[0][1] - at[1][1]) > 1, JSON.stringify(at));
}
await T.end(); process.exit();
