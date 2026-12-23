// How long each shape takes to sculpt. node --import ./tools/three-hook.mjs tools/bench.mjs
import { KIT } from '../src/kit.js'; import { FOEKIT } from '../src/foekit.js'; import { CRITKIT } from '../src/critkit.js'; import { GROUNDKIT } from '../src/groundkit.js';
let tot = 0; const l = []; for (const q of process.argv[2] === 'crit' ? [CRITKIT] : [KIT, FOEKIT, CRITKIT, GROUNDKIT]) for (const k in q) { const [f, h, lo] = q[k]; const t = performance.now(); const s = f(); const a = s.mesh(h), b = s.mesh(lo); const d = performance.now() - t; tot += d; l.push([k, d | 0, a.index.count / 3, b.index.count / 3]); }
l.sort((a, b) => b[1] - a[1]); console.log(l.slice(0, 25).map(x => x.join(' ')).join('\n'), '\n total ms', tot | 0, 'empty', l.filter(x => !x[2]).map(x => x[0]));
