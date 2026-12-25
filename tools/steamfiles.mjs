// The files SteamPipe wants, written from desktop/steam.json: desktop/out/steam/app.vdf and one depot file for each system that has been built.
//   cd desktop && npm run steam            writes them and says what to type. It sends nothing: only a person who can sign in to Steam can do that
// steam.json: { "app": "1234560", "depots": { "win": "1234561", "linux": "1234562", "mac": "1234563" } }. Without "depots" they are the three numbers after the app, which is what Steam gives unless asked otherwise
import { existsSync, mkdirSync, readFileSync, writeFileSync, readdirSync } from 'node:fs'; import { fileURLToPath } from 'node:url'; import { join } from 'node:path';
const D = process.env.WOLF_DESK || fileURLToPath(new URL('../desktop/', import.meta.url)), S = JSON.parse(readFileSync(join(D, 'steam.json'), 'utf8')), app = +(process.env.WOLF_STEAM_APP || S.app);
if (!Number.isInteger(app) || app <= 0) { console.error('No app number yet. Write the one Steam gave you into desktop/steam.json'); process.exit(1); }
const out = join(D, 'out'), dirs = existsSync(out) ? readdirSync(out) : [], find = (re) => dirs.find(d => re.test(d)), v = JSON.parse(readFileSync(join(D, 'package.json'), 'utf8')).version;
const SYS = [['win', /^win(-.+)?-unpacked$/, 1], ['linux', /^linux(-.+)?-unpacked$/, 2], ['mac', /^mac(-.+)?$/, 3]].map(([k, re, n]) => ({ k, id: +(S.depots?.[k] || app + n), dir: find(re) })).filter(q => q.dir);
if (!SYS.length) { console.error('Nothing is built yet: npm run build'); process.exit(1); }
const to = join(out, 'steam'); mkdirSync(to, { recursive: true });
for (const q of SYS) writeFileSync(join(to, `depot_${q.k}.vdf`), `"DepotBuild"\n{\n\t"DepotID" "${q.id}"\n\t"ContentRoot" "../${q.dir}"\n\t"FileMapping"\n\t{\n\t\t"LocalPath" "*"\n\t\t"DepotPath" "."\n\t\t"Recursive" "1"\n\t}\n\t"FileExclusion" "*.pdb"\n\t"FileExclusion" "*.log"\n}\n`);
writeFileSync(join(to, 'app.vdf'), `"AppBuild"\n{\n\t"AppID" "${app}"\n\t"Desc" "Wolfnote ${v}"\n\t"BuildOutput" "logs"\n\t"Preview" "0"\n\t"SetLive" ""\n\t"Depots"\n\t{\n${SYS.map(q => `\t\t"${q.id}" "depot_${q.k}.vdf"`).join('\n')}\n\t}\n}\n`);
console.log(`Written for ${SYS.map(q => `${q.k} (${q.id})`).join(', ')}. To send it, with your own Steam name:\n\n  steamcmd +login YOUR_NAME +run_app_build "${join(to, 'app.vdf')}" +quit\n\nNothing goes live by itself: choose the build on the Steamworks site, under SteamPipe, Builds.`);
