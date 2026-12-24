const { contextBridge, ipcRenderer } = require('electron');
const say = (k) => (...a) => ipcRenderer.send(k, ...a), ask = (k) => (...a) => ipcRenderer.sendSync(k, ...a), wait = (k) => (...a) => ipcRenderer.invoke(k, ...a);
contextBridge.exposeInMainWorld('DESK', { was: process.argv.includes('--wolf-full'), full: (on) => ipcRenderer.send('full', !!on), read: ask('read'), keep: (t) => ipcRenderer.send('keep', String(t)), quit: () => ipcRenderer.send('quit'), deck: ask('deck?')(), cut: process.argv.includes('--wolf-cut'), keys: () => ipcRenderer.send('keys') });
// Steam, when it is there. The page looks for WOLF_STEAM and does without it otherwise
const me = ask('steam?')();
if (me) contextBridge.exposeInMainWorld('WOLF_STEAM', { ...me, on: (f) => { ipcRenderer.removeAllListeners('steam'); ipcRenderer.on('steam', (_, ...a) => f(...a)); }, unlock: say('s:unlock'), presence: say('s:presence'), leave: say('s:leave'), send: say('s:send'), asked: ask('s:asked'), invite: ask('s:invite'), open: wait('s:open'), enter: wait('s:enter'), who: wait('s:who'), type: wait('s:type') });
