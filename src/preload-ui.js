const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('kin', {
  call: (ch, ...a) => ipcRenderer.invoke('ui:' + ch, ...a),
  on: fn => ipcRenderer.on('main', (_e, name, data) => fn(name, data)),
  pagePreload: null
});
