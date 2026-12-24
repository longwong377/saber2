const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('DESK', { was: process.argv.includes('--wolf-full'), full: (on) => ipcRenderer.send('full', !!on), quit: () => ipcRenderer.send('quit') });
