'use strict';

const { contextBridge, ipcRenderer } = require('electron');

function subscribe(channel, callback) {
  if (typeof callback !== 'function') return () => {};
  const listener = (_event, ...args) => callback(...args);
  ipcRenderer.on(channel, listener);
  return () => ipcRenderer.removeListener(channel, listener);
}

contextBridge.exposeInMainWorld('electronAPI', {
  showNotification: (title, body, silent = false) =>
    ipcRenderer.send('app:show-notification', { title, body, silent }),

  onTriggerPanic: (callback) => subscribe('app:trigger-panic', callback),
  onDownloadStatus: (callback) => subscribe('app:download-status', callback),
  onProfilesUpdated: (callback) => subscribe('app:profiles-updated', callback),
  onZoomChanged: (callback) => subscribe('app:zoom-changed', callback),

  openProfile: (profileId) => ipcRenderer.invoke('app:open-profile', String(profileId)),
  getProfiles: () => ipcRenderer.invoke('app:get-profiles'),
  addProfile: (name) => ipcRenderer.invoke('app:add-profile', name),
  removeProfile: (profileId) => ipcRenderer.invoke('app:remove-profile', String(profileId)),
  renameProfile: (profileId, name) => ipcRenderer.invoke('app:rename-profile', { profileId: String(profileId), name }),
  resetProfileSession: (profileId) => ipcRenderer.invoke('app:reset-profile-session', String(profileId)),
  setProfileProxy: (profileId, proxy) => ipcRenderer.invoke('app:set-profile-proxy', { profileId: String(profileId), proxy }),
  toggleProfileMute: (profileId, muted) => ipcRenderer.invoke('app:toggle-profile-mute', { profileId: String(profileId), muted: Boolean(muted) }),
  getStorageStats: () => ipcRenderer.invoke('app:get-storage-stats'),
  saveDiagnosticFile: (content) => ipcRenderer.invoke('app:save-diagnostic-file', content),
  readClipboardText: () => ipcRenderer.invoke('app:read-clipboard-text'),
  getAppInfo: () => ipcRenderer.invoke('app:get-info'),
  setZoom: (zoomFactor) => ipcRenderer.invoke('app:set-zoom', Number(zoomFactor)),
  getDesktopPrefs: () => ipcRenderer.invoke('app:get-desktop-prefs'),
  saveDesktopPrefs: (prefs) => ipcRenderer.invoke('app:save-desktop-prefs', prefs),
  clearCache: () => ipcRenderer.invoke('app:clear-cache'),
  lockAll: () => ipcRenderer.invoke('app:lock-all'),
  openUserData: () => ipcRenderer.invoke('app:open-user-data'),
  showItemInFolder: (filePath) => ipcRenderer.invoke('app:show-item-in-folder', filePath)
});
