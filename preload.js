const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  showNotification: (title, body) => ipcRenderer.send('app:show-notification', { title, body }),
  onTriggerPanic: (callback) => ipcRenderer.on('app:trigger-panic', (event, ...args) => callback(...args)),
  openProfile: (profileId) => ipcRenderer.invoke('app:open-profile', profileId),
  clearCache: () => ipcRenderer.invoke('app:clear-cache')
});
