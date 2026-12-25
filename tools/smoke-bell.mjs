// Wins a field and walks into the bell, as a player would: the hunt has to go on.
//   LAB_CACHE=/tmp node --import ./tools/lab-hook.mjs tools/smoke-bell.mjs
import { app } from './lab.mjs';
const adv = (s) => { for (let i = 0; i < s * 60; i++) app.frame(1 / 60); };
app.save.taught = 1; app.save.best.hunts = 3; app.save.pack.men = []; const r = app.bindRun(app.newRun({})); app.run = r; r.shp = 'climb'; r.stage = 1; r.open = 4; r.lastT = 'saffron'; app.launch({ o: 'cull', t: 'saffron', seed: 77, stage: 1, rw: 'verse' });
for (let i = 0; i < 900 && !app.g?.mode?.started; i++) { adv(0.1); await new Promise(z => setTimeout(z, 5)); }
adv(2); const g = app.g, m = g.mode, P = g.P; for (const f of g.fighters) if (f.team === 1) f.hurt(1e6, { kind: 'end', dir: { x: 0, y: 1, z: 0 } }); m.finish(); let n = 0; while (!m.exit?.landed && n++ < 60) adv(0.25); adv(0.5);
if (m.exit) { P.pos.x = m.exit.p.x + 1; P.pos.z = m.exit.p.z; } for (n = 0; n < 40 && !m.leaving; n++) adv(0.1); for (let i = 0; i < 40 && app.state === 'field'; i++) { adv(0.25); await new Promise(z => setTimeout(z, 5)); }
const ok = m.exit?.landed && m.leaving; console.log(ok ? `the bell took you home after ${(n / 10).toFixed(1)} s, now: ${app.state}, field ${r.stage}` : 'STUCK in the field'); process.exit(ok ? 0 : 1);
