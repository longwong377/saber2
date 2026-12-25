// Wolfnote in a window of its own, for Steam. The game is the one packed file; this only opens it.
const { app, BrowserWindow, protocol, net, session, powerSaveBlocker, ipcMain, shell, dialog, screen } = require('electron');
const path = require('node:path'), fs = require('node:fs'), { pathToFileURL } = require('node:url'), { promisify } = require('node:util'), { brotliDecompress } = require('node:zlib');
// Steam draws its overlay over this process, so the picture must be made in it
app.commandLine.appendSwitch('in-process-gpu');
app.commandLine.appendSwitch('force_high_performance_gpu');
// some good cards are on an old list of bad ones
app.commandLine.appendSwitch('ignore-gpu-blocklist');
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
if (!app.requestSingleInstanceLock()) app.exit();
// what went wrong is written down, next to the save: log.cjs
const { open: diary, tries } = require('./log.cjs'), LOG = diary(app.getPath('userData')), again = tries(3, 120000), say = () => { let l = 'en'; try { l = app.getLocale() || app.getPreferredSystemLanguages()[0]; } catch { /* too early to know */ } return require('./words.cjs')(l); };
if (process.env.WOLF_CHECK) { /* nobody is there to open the file or press a button */ const w = LOG.write; LOG.write = (k, e) => { console.log('   log', k, String(e?.stack || e).slice(0, 600)); w(k, e); }; }
LOG.write('start', `${app.getVersion()} electron ${process.versions.electron} ${process.platform} ${process.arch}`);
// a console nobody listens to any more is no reason to fall over, least of all to complain about it on that console
for (const s of [process.stdout, process.stderr]) s?.on?.('error', () => {});
process.on('uncaughtException', (e) => { LOG.write('main', e); console.error(e); if (!win) { { const w = say(); dialog.showErrorBox(w[0], `${w[3]}\n${LOG.file}`); } app.exit(1); } });
process.on('unhandledRejection', (e) => { LOG.write('main', e); console.error(e); });
app.on('child-process-gone', (_, d) => { if (d.reason !== 'clean-exit') LOG.write('part gone', `${d.type} ${d.name || ''} ${d.reason} ${d.exitCode}`); });
// Steam, if there is an app number, Steam is running and its package loads. Otherwise null, and nothing below asks for it. steam.cjs has the whole of it
let win = null; const tell = (...a) => { if (win && !win.isDestroyed()) win.webContents.send('steam', ...a); }, S = require('./steam.cjs'), DECK = S.onDeck();
const steam = (() => { const n = S.appId(); if (!n) return null; try { const fake = !app.isPackaged && process.env.WOLF_STEAM_FAKE, sw = fake ? require(fake) : require('steamworks.js'), s = S.open(sw, n, tell); if (s && !fake) sw.electronEnableSteamOverlay(true); /* the game draws all the time, so the overlay needs no help with that */ return s; } catch (e) { console.error('steam:', e.message || e); LOG.write('steam', e); return null; } })();
// one address for ever, so saves are found again after every update
protocol.registerSchemesAsPrivileged([{ scheme: 'wolfnote', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } }]);
const ROOT = path.join(__dirname, 'app'), CUT = fs.existsSync(path.join(ROOT, 'cut', 'shapes.br')), /* the shapes that came cut already: tools/cut.mjs */ KEEP = () => path.join(app.getPath('userData'), 'window.json');
// the shapes lie squeezed on the disk: all of a heap, or the one piece that is asked for (?from,length)
const heap = async (n, part) => { try { const p = path.join(ROOT.replace('app.asar', 'app.asar.unpacked'), 'cut', n + '.br'), m = /^\?(\d+),(\d+)$/.exec(part); let b; if (m) { const f = await fs.promises.open(p); try { b = Buffer.alloc(Math.min(+m[2], 5e7)); await f.read(b, 0, b.length, +m[1]); } finally { await f.close(); } } else b = await fs.promises.readFile(p); return new Response(await promisify(brotliDecompress)(b)); } catch { return new Response('', { status: 404 }); } };
const kept = () => { try { return JSON.parse(fs.readFileSync(KEEP(), 'utf8')); } catch { return { full: true }; } };
// where it stood last time, if that place is still there
const spot = (k) => { const l = screen.getAllDisplays(), d = l.find(q => q.id === k.id) || screen.getPrimaryDisplay(), a = d.workArea, b = k.at && l.some(q => k.at.x < q.bounds.x + q.bounds.width - 80 && k.at.x + k.at.width > q.bounds.x + 80 && k.at.y >= q.bounds.y - 20 && k.at.y < q.bounds.y + q.bounds.height - 80) ? k.at : null; const w = Math.min(1600, a.width), h = Math.min(900, a.height); return b || { x: a.x + (a.width - w >> 1), y: a.y + (a.height - h >> 1), width: w, height: h }; };
app.on('second-instance', (_, argv) => { const l = S.invited(argv); if (l) steam?.call(l); if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
app.whenReady().then(() => {
  protocol.handle('wolfnote', (q) => { const cut = /^\/cut\/(shapes|bodies)\.br$/.exec(new URL(q.url).pathname); if (cut) return heap(cut[1], new URL(q.url).search); const f = path.normalize(path.join(ROOT, decodeURIComponent(new URL(q.url).pathname))); return f.startsWith(ROOT + path.sep) ? net.fetch(pathToFileURL(f).href) : new Response('', { status: 404 }); });
  session.defaultSession.setSpellCheckerEnabled(false); // or it goes to fetch a dictionary
  session.defaultSession.setPermissionRequestHandler((_, what, ok) => ok(['pointerLock', 'fullscreen', 'keyboardLock', 'clipboard-sanitized-write'].includes(what)));
  powerSaveBlocker.start('prevent-display-sleep');
  const k = kept(); win = new BrowserWindow({ ...spot(k), minWidth: 800, minHeight: 450, fullscreen: k.full !== false, backgroundColor: '#1a1020', autoHideMenuBar: true, show: false, icon: path.join(__dirname, 'icon.png'), webPreferences: { preload: path.join(__dirname, 'preload.cjs'), additionalArguments: [...(k.full !== false ? ['--wolf-full'] : []), ...(CUT ? ['--wolf-cut'] : [])], contextIsolation: true, sandbox: true, nodeIntegration: false, backgroundThrottling: false, spellcheck: false, devTools: !app.isPackaged } });
  win.removeMenu(); win.once('ready-to-show', () => win.show());
  // the page may not go anywhere else, and nothing may open from it
  win.webContents.on('will-navigate', (e, to) => { if (!to.startsWith('wolfnote://')) e.preventDefault(); }); win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('before-input-event', (e, i) => { if (i.type === 'keyDown' && (i.key === 'F11' || i.key === 'Enter' && i.alt)) { win.setFullScreen(!win.isFullScreen()); e.preventDefault(); } });
  const put = () => { try { const b = win.getNormalBounds(); fs.writeFileSync(KEEP(), JSON.stringify({ full: win.isFullScreen(), at: b, id: screen.getDisplayMatching(win.getBounds()).id })); } catch { } }; let late = 0; for (const e of ['move', 'resize']) win.on(e, () => { clearTimeout(late); late = setTimeout(put, 600); }); const news = (...a) => { if (!win.isDestroyed()) win.webContents.send('desk', ...a); }, full = () => { put(); news('full', win.isFullScreen()); }; win.on('enter-full-screen', full); win.on('leave-full-screen', full);
  // the save is one plain file, wolfnote.json, next to its last good copy. Steam Cloud can carry it from machine to machine
  const SAVE = path.join(app.getPath('userData'), 'wolfnote.json'), good = (f) => { try { const t = fs.readFileSync(f, 'utf8'); return JSON.parse(t) ? t : null; } catch { return null; } }; let lastBak = 0, sick = false; const could = (e) => { if (e) { LOG.write('save', e); console.error('save', e.message); } if (e || sick) news('save', !e); sick = !!e; };
  ipcMain.on('read', (e) => { e.returnValue = good(SAVE) || good(SAVE + '.bak'); });
  ipcMain.on('keep', (_, t) => { try { if (typeof t !== 'string' || t.length > 2e7) throw new Error('not a save: ' + (t?.length ?? typeof t)); const f = fs.openSync(SAVE + '.new', 'w'); fs.writeSync(f, t); fs.fsyncSync(f); fs.closeSync(f); if (Date.now() - lastBak > 6e4 && good(SAVE)) { fs.copyFileSync(SAVE, SAVE + '.bak'); lastBak = Date.now(); } fs.renameSync(SAVE + '.new', SAVE); could(null); } catch (e) { could(e); } });
  ipcMain.on('full', (_, on) => win.setFullScreen(!!on));
  ipcMain.on('screens', (e) => { e.returnValue = screen.getAllDisplays().map(d => `${Math.round(d.size.width * d.scaleFactor)} by ${Math.round(d.size.height * d.scaleFactor)}`); });
  ipcMain.on('at', (e) => { e.returnValue = screen.getAllDisplays().findIndex(d => d.id === screen.getDisplayMatching(win.getBounds()).id); });
  ipcMain.on('screen', (_, i) => { const d = screen.getAllDisplays()[i | 0]; if (!d || screen.getDisplayMatching(win.getBounds()).id === d.id) return; const f = win.isFullScreen(), go = () => { win.setBounds(spot({ id: d.id })); if (f) win.setFullScreen(true); }; if (f) { win.once('leave-full-screen', () => setTimeout(go, 60)); win.setFullScreen(false); } else go(); }); ipcMain.on('quit', () => app.quit());
  // what the page may ask of Steam, and nothing else
  ipcMain.on('steam?', (e) => { e.returnValue = steam ? { me: steam.me, name: steam.name(), deck: steam.deck(), lang: steam.lang?.() } : null; }); ipcMain.on('deck?', (e) => { e.returnValue = DECK || !!steam?.deck(); });
  if (steam) { for (const k of ['unlock', 'presence', 'leave', 'send']) ipcMain.on('s:' + k, (_, ...a) => { try { steam[k](...a); } catch (e) { console.error('steam:', e.message || e); } }); for (const k of ['asked', 'invite']) ipcMain.on('s:' + k, (e, ...a) => { let v = null; try { v = steam[k](...a); } catch { /* then no */ } e.returnValue = v ?? null; }); for (const k of ['open', 'enter', 'who', 'type']) ipcMain.handle('s:' + k, (_, ...a) => steam[k](...a)); /* a page that is loaded again starts outside of any lobby */ win.webContents.on('did-start-navigation', (e) => { if (e.isMainFrame && !e.isSameDocument) steam.leave(); }); }
  // a Steam Deck with no app number yet: its keyboard can still be asked for
  ipcMain.on('keys', () => { if (DECK) shell.openExternal('steam://open/keyboard').catch(() => {}); });
  win.webContents.on('console-message', (e) => { if (e.level === 'error') LOG.write('page', `${e.message} @ ${String(e.sourceId || '').split('/').pop()}:${e.lineNumber}`); });
  win.webContents.on('unresponsive', () => LOG.write('page', 'not answering')); win.webContents.on('did-fail-load', (_, n, what) => LOG.write('page', `did not load: ${n} ${what}`)); let loads = 0; win.webContents.on('did-finish-load', () => { if (loads++) news('full', win.isFullScreen()); });
  // a lost renderer comes back at the menu; the hunt is in the save. If it keeps falling over, say so and stop
  win.webContents.on('render-process-gone', async (_, d) => { if (d.reason === 'clean-exit') return; LOG.write('page gone', `${d.reason} ${d.exitCode}`); if (again(Date.now())) { win.reload(); return; } LOG.write('stop', 'it fell over too often'); if (process.env.WOLF_CHECK) return app.exit(1); const { response } = await dialog.showMessageBox({ type: 'error', title: 'Wolfnote', message: say()[1], detail: `${say()[2]}\n\n${say()[3]}\n${LOG.file}`, buttons: say().slice(4), defaultId: 0, cancelId: 0, noLink: true }); if (response === 1) shell.showItemInFolder(LOG.file); app.quit(); });
  win.loadURL('wolfnote://game/index.html' + (process.env.WOLF_QUERY || ''));
  // for the machine that builds it: start, get as far as the front door, go into a field, say so and go home. desktop.yml
  if (process.env.WOLF_CHECK) { const ask = (f) => win.webContents.executeJavaScript(f).catch((e) => String(e)), t0 = Date.now(), end = async (n, s) => { const img = await win.webContents.capturePage().catch(() => null); if (img && process.env.WOLF_CHECK !== '1') fs.writeFileSync(process.env.WOLF_CHECK, img.toPNG()); console.log(`${n ? 'BROKEN' : 'ok'}  ${process.platform} ${s}  ${Math.round((Date.now() - t0) / 1000)} s`); LOG.write('check', s); app.exit(n); }; let gone = 0, was = '', bad = 0; const look = async () => { const s = await ask('globalThis.app?.state + (app?.state === "field" && app?.g?.frame > 40 ? " running" : "")'); if (s !== was) console.log('  ', was = s); if (s === 'menu' && !gone) { gone = 1; await ask('app.save.taught = 1; app.gfx.auto = false; app.gfx.res = 240; app.gfx.setQuality("low"); app.startMode("cull", "saffron", {}); 0'); } if (gone && /running/.test(s)) return setTimeout(() => end(0, 'in a field'), 1000); bad = /^(Error|undefined)/.test(s) ? bad + 1 : 0; if (bad > 60 || Date.now() - t0 > 6e5) return end(1, 'never got there: ' + s); setTimeout(look, 1500); }; look(); }
});
app.on('window-all-closed', () => app.quit()); app.on('will-quit', () => steam?.close());
