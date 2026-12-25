// A small diary for when something goes wrong: wolfnote.log in the folder of the save, and the one before it, wolfnote.log.1.
// It holds errors and versions, nothing about the player: the home folder and the user's name are taken out of every line, and so are long numbers.
const fs = require('node:fs'), path = require('node:path'), os = require('node:os');
const BIG = 262144, LINE = 1500, MOST = 300;
const clean = (t, home = os.homedir(), who = (() => { try { return os.userInfo().username; } catch { return ''; } })()) => { t = String(t?.stack || t?.message || t); if (home && home.length > 3) for (const h of [home, home.replace(/\\/g, '/'), encodeURI(home.replace(/\\/g, '/'))]) t = t.split(h).join('~'); if (who && who.length > 2) t = t.split(who).join('someone'); return t.replace(/\b\d{12,}\b/g, '#').replace(/\s*\n\s*/g, ' | ').slice(0, LINE); };
function open(dir) { const file = path.join(dir, 'wolfnote.log'); let n = 0, last = '', same = 0;
  const put = (l) => { try { fs.mkdirSync(dir, { recursive: true }); let size = 0; try { size = fs.statSync(file).size; } catch { /* the first line */ } if (size > BIG) fs.renameSync(file, file + '.1'); fs.appendFileSync(file, `${new Date().toISOString()} ${l}\n`); } catch { /* no diary, then */ } };
  // the same line again is only counted, and one evening may not fill the disk
  const write = (kind, what) => { const l = `${kind}: ${clean(what)}`; if (l === last) { same++; return; } if (n > MOST) return; if (same) put(`(${same} more of those)`); same = 0; last = l; if (n++ === MOST) { put('too much to write down, that is enough'); return; } put(l); };
  return { file, write }; }
// the page may fall over and be put back `most` times in `ms`. After that it is not going to stand
const tries = (most = 3, ms = 120000) => { let l = []; return (now) => { l = l.filter(t => now - t < ms); if (l.length >= most) return false; l.push(now); return true; }; };
module.exports = { open, clean, tries };
