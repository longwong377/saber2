const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('DESK', { was: process.argv.includes('--wolf-full'), full: (on) => ipcRenderer.send('full', !!on), read: () => ipcRenderer.sendSync('read'), keep: (t) => ipcRenderer.send('keep', String(t)), quit: () => ipcRenderer.send('quit') });
