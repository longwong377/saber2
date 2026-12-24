// Wolfnote in a window of its own, for Steam. The game is the one packed file; this only opens it.
const { app, BrowserWindow, protocol, net, session, powerSaveBlocker, ipcMain } = require('electron');
const path = require('node:path'), fs = require('node:fs'), { pathToFileURL } = require('node:url');
// Steam draws its overlay over this process, so the picture must be made in it
app.commandLine.appendSwitch('in-process-gpu');
app.commandLine.appendSwitch('force_high_performance_gpu');
// some good cards are on an old list of bad ones
app.commandLine.appendSwitch('ignore-gpu-blocklist');
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
// one address for ever, so saves are found again after every update
protocol.registerSchemesAsPrivileged([{ scheme: 'wolfnote', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } }]);
if (!app.requestSingleInstanceLock()) app.quit();
const ROOT = path.join(__dirname, 'app'), KEEP = () => path.join(app.getPath('userData'), 'window.json');
const kept = () => { try { return JSON.parse(fs.readFileSync(KEEP(), 'utf8')); } catch { return { full: true }; } };
let win = null;
app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
app.whenReady().then(() => {
  protocol.handle('wolfnote', (q) => { const f = path.normalize(path.join(ROOT, decodeURIComponent(new URL(q.url).pathname))); return f.startsWith(ROOT + path.sep) ? net.fetch(pathToFileURL(f).href) : new Response('', { status: 404 }); });
  session.defaultSession.setPermissionRequestHandler((_, what, ok) => ok(['pointerLock', 'fullscreen', 'keyboardLock', 'clipboard-sanitized-write'].includes(what)));
  powerSaveBlocker.start('prevent-display-sleep');
  const k = kept(); win = new BrowserWindow({ width: 1600, height: 900, minWidth: 800, minHeight: 450, fullscreen: k.full !== false, backgroundColor: '#1a1020', autoHideMenuBar: true, show: false, icon: path.join(__dirname, 'icon.png'), webPreferences: { preload: path.join(__dirname, 'preload.cjs'), additionalArguments: k.full !== false ? ['--wolf-full'] : [], contextIsolation: true, sandbox: true, nodeIntegration: false, backgroundThrottling: false, devTools: !app.isPackaged } });
  win.removeMenu(); win.once('ready-to-show', () => win.show());
  // the page may not go anywhere else, and nothing may open from it
  win.webContents.on('will-navigate', (e, to) => { if (!to.startsWith('wolfnote://')) e.preventDefault(); }); win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('before-input-event', (e, i) => { if (i.type === 'keyDown' && (i.key === 'F11' || i.key === 'Enter' && i.alt)) { win.setFullScreen(!win.isFullScreen()); e.preventDefault(); } });
  const put = () => { try { fs.writeFileSync(KEEP(), JSON.stringify({ full: win.isFullScreen() })); } catch { } }; win.on('enter-full-screen', put); win.on('leave-full-screen', put);
  // the save is one plain file, wolfnote.json, next to its last good copy. Steam Cloud can carry it from machine to machine
  const SAVE = path.join(app.getPath('userData'), 'wolfnote.json'), good = (f) => { try { const t = fs.readFileSync(f, 'utf8'); return JSON.parse(t) ? t : null; } catch { return null; } }; let lastBak = 0;
  ipcMain.on('read', (e) => { e.returnValue = good(SAVE) || good(SAVE + '.bak'); });
  ipcMain.on('keep', (_, t) => { try { if (typeof t !== 'string' || t.length > 2e7) return; const f = fs.openSync(SAVE + '.new', 'w'); fs.writeSync(f, t); fs.fsyncSync(f); fs.closeSync(f); if (Date.now() - lastBak > 6e4 && good(SAVE)) { fs.copyFileSync(SAVE, SAVE + '.bak'); lastBak = Date.now(); } fs.renameSync(SAVE + '.new', SAVE); } catch (e) { console.error('save', e.message); } });
  ipcMain.on('full', (_, on) => win.setFullScreen(!!on)); ipcMain.on('quit', () => app.quit());
  // a lost renderer comes back at the menu; the hunt is in the save
  win.webContents.on('render-process-gone', () => win.reload());
  win.loadURL('wolfnote://game/index.html' + (process.env.WOLF_QUERY || ''));
});
app.on('window-all-closed', () => app.quit());
