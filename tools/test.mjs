// Quick checks that need no browser. npm test
import { readdir, readFile, stat } from 'node:fs/promises'; import { execFileSync } from 'node:child_process'; import { existsSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join } from 'node:path';
const root = new URL('../', import.meta.url); let bad = 0; const ok = (n, c, x = '') => { console.log(`${c ? 'ok  ' : 'FAIL'} ${n}${c ? '' : ' ' + x}`); if (!c) bad++; };
const src = (await readdir(new URL('src/', root))).filter(f => f.endsWith('.js'));
for (const f of src) { const s = await readFile(new URL('src/' + f, root), 'utf8'); for (const m of s.matchAll(/from '(\.[^']+)'/g)) if (!existsSync(new URL(m[1], new URL('src/' + f, root)))) ok(`${f} imports ${m[1]}`, false);
  const ip = s.match(/\b(jedi|sith|lightsab(?:er|re)s?|star ?wars|stormtrooper|padawan|wookiee|droideka|coruscant|mandalorian|darth|kyber|geonosis|mustafar|kamino)\b/i); ok(`${f} is our own world`, !ip, ip?.[0]); }
const { VERSES, FUSED, RELICS, offer } = await import('../src/verses.js'); const { paths, scale, OBJ, OMENS } = await import('../src/modes.js'); const { Rng } = await import('../src/util.js'); const { T_KEYS } = await import('../src/theatres.js');
const ids = [...VERSES, ...FUSED, ...RELICS].map(v => v.id); ok('every verse and relic has its own id', new Set(ids).size === ids.length);
let good = true, why = ''; for (let seed = 1; seed < 40; seed++) { const held = []; for (let i = 0; i < 30; i++) { const o = offer(new Rng(seed * 100 + i), held, {}); if (new Set(o.map(v => v.id)).size !== o.length || !o.length) { good = false; why = `${seed}/${i}`; } held.push(o[0].id); } } ok('thirty offers in a row, never empty, never doubled', good, why);
good = true; for (let seed = 1; seed < 30; seed++) for (let s = 0; s < 40; s++) { const r = { seed, stage: s, lastT: T_KEYS[s % 5], lastO: 'cull' }; const p = paths(r), q = paths(r); if (!p.length || JSON.stringify(p) !== JSON.stringify(q) || p.some(n => !OBJ[n.o] || !T_KEYS.includes(n.t) || (n.omen && !OMENS[n.omen]))) good = false; } ok('forty fields of road, same seed same road', good);
good = true; for (let s = 1; s < 40; s++) if (scale('borz', s, {}).hp <= scale('borz', s - 1, {}).hp) good = false; ok('it gets harder', good);
const out = join(tmpdir(), 'borz-test.html'); execFileSync(process.execPath, [new URL('pack.mjs', import.meta.url).pathname, out]); ok('packs into one file', (await stat(out)).size > 1e6);
console.log(bad ? `${bad} failed` : 'all good'); process.exit(bad ? 1 : 0);
