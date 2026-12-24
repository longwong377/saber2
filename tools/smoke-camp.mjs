// Talk to everybody at the Camp, early and late in the story, with nothing drawn: no line may lose the camera or keep hold of it.
//   LAB_CACHE=/tmp node --import ./tools/lab-hook.mjs tools/smoke-camp.mjs
const { app, booted, rest } = await import('./lab.mjs'); await booted; app.gfx.setQuality('low');
const { Camp } = await import('../src/camp.js'); const s = app.save; let bad = 0, n = 0, lost = 0; const er = console.error; console.error = (...a) => { if (String(a[0]).includes('camera')) lost = 1; er(...a); };
app.curtain = (f) => { app.pend = f; }; app.toCamp = () => {}; app.saveNow = () => {};
const eye = () => { const q = app.gfx.cam.position; if (!Number.isFinite(q.x + q.y + q.z)) lost = 1; };
const go = (k, see) => { for (let i = 0; i < k; i++) { app.fade = 0; app.g.camp.keys(1 / 60); app.g.update(1 / 60); app.g.P.camera?.(1 / 60); app.input.hit.clear(); see?.(); } };
for (const act of process.argv[2] ? [+process.argv[2]] : [0, 3]) {
  s.taught = 1; (s.seen ||= {}).led = 1; Object.assign(s.best, act ? { hunts: 20, hunt: 10, won: 3, kills: 4000 } : { hunts: 2, hunt: 3, won: 0, kills: 200 }); s.tale = { act, end: act ? 'answer' : null, told: act ? 1 : 0, heard: {}, day: {} };
  app.g?.dispose?.(); app.state = 'field'; app.hold = app.paused = false; new Camp(app, { from: 'bed' }); const c = app.g.camp, P = c.P; c.tour = null; c.toBury = []; c.shown = null; await rest(30); go(30);
  const all = [...Object.entries(c.keepers), ...c.mine.slice(0, 2).map((f, i) => ['friend' + i, f])]; const of = (m, n) => ({ man: { n, pitch: 0.7 }, pos: m.pos, m }); if (c.master) all.push(['Haro', of(c.master, 'Haro')]); if (c.oren) all.push(['Oren', of(c.oren, 'Oren')]);
  for (const [k, f] of all) { for (const how of ['stay', 'leave']) { n++; lost = 0; P.camOverride = null; c.cu = null; P.pos.set(f.pos.x + 1.3, f.pos.y, f.pos.z + 1); P.pos.y = app.g.w.H(P.pos.x, P.pos.z); c.bubble(f, 'A line of some length, to be looked at.'); c.closeUp(f); const on = !!c.cu; go(40, eye); if (how === 'leave') { P.pos.x += 9; } go(700, eye); const q = app.gfx.cam.position; if (lost || !Number.isFinite(q.x + q.y + q.z) || P.camOverride || !on) { bad++; console.log('BROKEN', k, how, 'act', act, { lost, stuck: !!P.camOverride, on }); } } }
  console.log('act', act, all.map(a => a[0]).join(' ')); }
console.log(bad ? bad + ' broken' : `${n} talks, all fine`); process.exit(bad ? 1 : 0);
