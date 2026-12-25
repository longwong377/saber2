// Tells the browser about every file of the game at once, so it does not find them one behind the other. Run it when a file is added.
//   node tools/preload.mjs          writes the list into index.play.html
//   node tools/preload.mjs --check  says whether the list is still right
import { readFileSync, writeFileSync } from 'node:fs'; import { dirname, relative, resolve } from 'node:path'; import { fileURLToPath } from 'node:url';
const ROOT = fileURLToPath(new URL('../', import.meta.url)), PAGE = resolve(ROOT, 'index.play.html'), THREE = resolve(ROOT, 'vendor/three/three.module.js'), at = new Map(); let row = [resolve(ROOT, 'src/main.js')], deep = 0;
while (row.length) { const next = []; for (const f of row) { if (at.has(f)) continue; at.set(f, deep); const t = readFileSync(f, 'utf8'); if (/^import[^\n]*; import /m.test(t)) { console.log(`${relative(ROOT, f)}: one import to a line, or the packer misses it`); process.exit(1); } for (const m of t.matchAll(/^((?:import|export)[^'"\n;]*?(?:from\s*)?)(['"])(\.[^'"]+|three)\2/gm)) next.push(m[3] === 'three' ? THREE : resolve(dirname(f), m[3])); } row = next; deep++; }
const list = [...at.keys()].map(f => './' + relative(ROOT, f).replaceAll('\\', '/')).filter(f => f !== './src/main.js').sort(), html = readFileSync(PAGE, 'utf8'), A = '<!--files-->', B = '<!--/files-->';
const want = A + '\n' + list.map(f => `<link rel="modulepreload" href="${f}">`).join('\n') + '\n' + B, i = html.indexOf(A), j = html.indexOf(B);
const out = i < 0 ? html.replace('</head>', () => want + '\n</head>') : html.slice(0, i) + want + html.slice(j + B.length);
if (process.argv.includes('--check')) { if (out !== html) { console.log('the list of files in index.play.html is old: node tools/preload.mjs'); process.exit(1); } } else { writeFileSync(PAGE, out); console.log(`${list.length} files, found ${deep} deep without the list`); }
