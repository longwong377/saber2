// The whole game in one file. node tools/pack.mjs /tmp/wolfnote.html
import { readFile, writeFile, readdir } from 'node:fs/promises'; import { dirname, relative, resolve } from 'node:path'; import { fileURLToPath } from 'node:url';
const ROOT = fileURLToPath(new URL('../', import.meta.url)), OUT = process.argv[2] || 'borz-play.html', MAX = 34e6;
const rd = (f) => readFile(resolve(ROOT, f)); const b64 = async (f, t) => `data:${t};base64,${(await rd(f)).toString('base64')}`;
const mods = new Map();
// the same eight letters that the page on the web has in its address, so that two builds which differ are told so
const stamp = async () => { try { const { execFileSync } = await import('node:child_process'); return execFileSync('git', ['rev-parse', '--short=8', 'HEAD'], { cwd: ROOT }).toString().trim().slice(0, 8); } catch { return ''; } };
async function add(file) { const key = 'borz/' + relative(ROOT, file).replaceAll('\\', '/'); if (mods.has(key)) return key; mods.set(key, ''); let s = await readFile(file, 'utf8');
  s = s.replace(/'\.\.\/vendor\/three\/three\.module\.js'/g, "'three'"); for (const m of [...s.matchAll(/^((?:import|export)[^'"\n;]*?(?:from\s*)?)(['"])(\.[^'"]+)\2/gm)]) { const k = await add(resolve(dirname(file), m[3])); s = s.replace(m[0], `${m[1]}'${k}'`); }
  if (key.endsWith('src/net.js')) { const v = await stamp(); s = s.replace(/const BUILD = [^;]+;/, `const BUILD = '${v}';`); }
  mods.set(key, s); return key; }
await add(resolve(ROOT, 'src/sculptor.js')); /* the other languages: only the chosen one is ever read */ for (const f of (await readdir(resolve(ROOT, 'src/lang')).catch(() => [])).filter(f => f.endsWith('.js'))) await add(resolve(ROOT, 'src/lang', f)); const entry = await add(resolve(ROOT, 'src/main.js')); const three = await rd('vendor/three/three.module.js');
const u = (s) => 'data:text/javascript;base64,' + Buffer.from(s).toString('base64'); const map = { three: u(three) }; for (const [k, s] of mods) map[k] = u(s);
let css = await readFile(resolve(ROOT, 'src/style.css'), 'utf8'); for (const m of [...css.matchAll(/url\(\.\.\/(assets\/[^)]+)\)/g)]) css = css.replace(m[0], `url(${await b64(m[1], 'font/woff2')})`);
let html = (await rd('index.play.html')).toString(); html = html.replace(/<!--files-->[^]*?<!--\/files-->\n?/, ''); const put = (a, b) => { if (!html.includes(a)) throw new Error('pack: the page no longer contains ' + a); html = html.replace(a, () => b); };
put('<link rel="stylesheet" href="./src/style.css">', `<style>${css}</style>`);
put('<script type="importmap">{"imports":{"three":"./vendor/three/three.module.js"}}</script>', `<script>${(await rd('vendor/peerjs/peerjs.min.js')).toString().replace(/<\/script/gi, '<\\/script').replace(/\/\/# sourceMappingURL.*/g, '')}</script>\n<script type="importmap">${JSON.stringify({ imports: map })}</script>`);
const pics = {}; for (const f of (await readdir(resolve(ROOT, 'src/lands')).catch(() => [])).filter(f => f.endsWith('.webp'))) pics[f.slice(0, -5)] = await b64('src/lands/' + f, 'image/webp'); html = html.replace('<head>', () => `<head><script>globalThis.WOLF_PICS=${JSON.stringify(pics)}</script>`);
{ /* the voices lie in the page as text, and are only opened when somebody speaks */ let v = ''; for (const f of (await readdir(resolve(ROOT, 'assets/voices')).catch(() => [])).filter(f => f.endsWith('.bin'))) v += `<script type="text/plain" id="voice-${f.slice(0, -4)}">${(await rd('assets/voices/' + f)).toString('base64')}</script>\n`; html = html.replace('</body>', () => v + '</body>'); }
html = html.replace(/<link rel="preload"[^>]*>\n?/g, ''); for (const f of ['wolfnote', 'wolfnote-dusk', 'wolfnote-tall', 'wolfnote-giant', 'wolfnote-two']) put(`./assets/menu/${f}.webp`, await b64(`assets/menu/${f}.webp`, 'image/webp')); put('<script type="module" src="./src/main.js"></script>', `<script type="module">import '${entry}'</script>`);
if (/(?:src|srcset|href)="\.\//.test(html)) throw new Error('pack: something would still be fetched'); if (html.length > MAX) throw new Error(`pack: ${html.length} bytes is over ${MAX}`);
await writeFile(OUT, html); console.log(`${OUT}  ${(html.length / 1e6).toFixed(1)} MB, ${mods.size} modules`);
