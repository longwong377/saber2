// What the owner puts into Steam's own pages, written from src/honours.js: desktop/ACHIEVEMENTS.md, desktop/achievements/<name>.png and <name>_off.png, desktop/presence.vdf
//   and desktop/achievements.vdf, the same words in every language the game speaks. `--words` leaves the pictures alone
//   cd desktop && npm run honours          (the pictures are drawn by Electron, unseen; without a screen: xvfb-run -a npm run honours)
import { spawnSync } from 'node:child_process'; import { mkdirSync, writeFileSync, readdirSync, rmSync } from 'node:fs'; import { fileURLToPath, pathToFileURL } from 'node:url'; import { join } from 'node:path'; import { createRequire } from 'node:module';
const ROOT = fileURLToPath(new URL('../', import.meta.url)), D = join(ROOT, 'desktop'), OUT = join(D, 'achievements');
await import('./lab-hook.mjs'); const { HONOURS } = await import('../src/honours.js');
if (HONOURS.some(h => !/^[A-Z_]+$/.test(h.id)) || new Set(HONOURS.map(h => h.id)).size !== HONOURS.length) throw new Error('two of a name');
writeFileSync(join(D, 'ACHIEVEMENTS.md'), `# Achievements for the Steamworks site

Written by \`npm run honours\` from \`src/honours.js\`. Change them there, not here.

On the Steamworks site: Stats & Achievements, Achievements, New Achievement. Copy each row. "API Name" must be exact. Pictures are in \`achievements/\`. "Set by" stays Client. Make them in this order: \`achievements.vdf\` (Achievement Localization, upload) has the other languages and counts on it. Then publish.

| API Name | Display name | Description | Hidden | Achieved | Unachieved |
|---|---|---|---|---|---|
${HONOURS.map(h => `| ${h.id} | ${h.t} | ${h.s} | ${h.hid ? 'yes' : 'no'} | ${h.id}.png | ${h.id}_off.png |`).join('\n')}
`);
writeFileSync(join(D, 'presence.vdf'), `"lang"\n{\n\t"Language"\t"english"\n\t"Tokens"\n\t{\n\t\t"#Where"\t"%where%"\n\t}\n}\n`);
// Steam's own file for the other languages. Its names count the achievements in the order they were made on the site, thirty-two to a page
const Q = (s) => s.replace(/\\/g, '\\\\').replace(/"/g, '\\"'), NAMES = { en: 'english', de: 'german', es: 'spanish', fr: 'french', pt: 'brazilian' }, all = {};
for (const [c, n] of Object.entries(NAMES)) { const m = c === 'en' ? null : await import(`../src/lang/${c}.js`), t = (s) => { if (!m) return s; const w = m.default[s]; if (!w) throw new Error(`${c} has no word for: ${s}`); return m.opts.tidy ? m.opts.tidy(w) : w; }; all[n] = HONOURS.flatMap((h, i) => [[`NEW_ACHIEVEMENT_${1 + (i >> 5)}_${i & 31}_NAME`, t(h.t)], [`NEW_ACHIEVEMENT_${1 + (i >> 5)}_${i & 31}_DESC`, t(h.s)]]); }
writeFileSync(join(D, 'achievements.vdf'), `"lang"\n{\n${Object.entries(all).map(([n, l]) => `\t"${n}"\n\t{\n\t\t"Tokens"\n\t\t{\n${l.map(([k, v]) => `\t\t\t"${k}"\t"${Q(v)}"`).join('\n')}\n\t\t}\n\t}`).join('\n')}\n}\n`);
if (process.argv.includes('--words')) { console.log(`${HONOURS.length} achievements, ${Object.keys(all).length} languages`); process.exit(); }
mkdirSync(OUT, { recursive: true }); for (const f of readdirSync(OUT)) if (f.endsWith('.png')) rmSync(join(OUT, f));
const r = spawnSync(createRequire(join(D, 'x.js'))('electron'), ['--no-sandbox', join(ROOT, 'tools', 'honours-draw.cjs')], { stdio: ['ignore', 'inherit', 'pipe'], env: { ...process.env, HON: JSON.stringify(HONOURS.map(h => [h.id, h.g])), HON_OUT: OUT, HON_SRC: pathToFileURL(join(ROOT, 'src/')).href } });
const n = readdirSync(OUT).filter(f => f.endsWith('.png')).length; if (r.status || n !== HONOURS.length * 2) { console.error(String(r.stderr).slice(-1500)); throw new Error(`${n} pictures of ${HONOURS.length * 2}`); } console.log(`${HONOURS.length} achievements, ${n} pictures`);
