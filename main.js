'use strict';

const {
  app,
  BrowserWindow,
  ipcMain,
  Tray,
  Menu,
  shell,
  session,
  screen,
  Notification,
  dialog,
  nativeImage,
  globalShortcut,
  clipboard
} = require('electron');
const path = require('path');
const fs = require('fs');

const {
  WHATSAPP_WEB_URL,
  isAllowedWhatsAppUrl,
  isSafeExternalUrl,
  isSafeDownloadUrl,
  isAuthorizedSenderUrl,
  sanitizeZoomFactor,
  buildUserAgent,
  sanitizeProfileId,
  loadLogoDataUrl
} = require('./lib/security');
const { WindowStateStore } = require('./lib/window-state');
const { ConfigStore } = require('./lib/config-store');
const { getDirSizeBytes, formatBytes, sanitizeOpacity, stripTrackingParams } = require('./lib/system-tools');

const BOSS_KEY_ACCELERATOR = 'CommandOrControl+Alt+W';

// Prevent multiple colliding instances
const gotSingleInstanceLock = app.requestSingleInstanceLock();
if (!gotSingleInstanceLock) {
  app.quit();
}

// Pre-load config before ready so hardware acceleration setting applies cleanly
let earlyConfig = null;
try {
  earlyConfig = new ConfigStore(app.getPath('userData'));
  if (!earlyConfig.getPrefs().hardwareAcceleration) {
    app.disableHardwareAcceleration();
  }
} catch {
  // Ignore early read failure; will initialize normally on ready
}

function resolveAssetPath(fileName) {
  const direct = path.join(__dirname, 'assets', fileName);
  const unpacked = direct.replace(/app\.asar([\\/])/, 'app.asar.unpacked$1');
  if (unpacked !== direct && fs.existsSync(unpacked)) return unpacked;
  return direct;
}

const USER_AGENT = buildUserAgent(process.versions.chrome);
const LOGO_DATA_URL = loadLogoDataUrl(__dirname);
const ICON_PATH = (() => {
  const ico = resolveAssetPath('icon.ico');
  const png = resolveAssetPath('icon.png');
  if (process.platform === 'win32' && fs.existsSync(ico)) return ico;
  if (fs.existsSync(png)) return png;
  return ico;
})();

let cachedAppIcon = null;
function getAppIcon() {
  if (cachedAppIcon) return cachedAppIcon;
  try {
    if (fs.existsSync(ICON_PATH)) {
      const img = nativeImage.createFromPath(ICON_PATH);
      if (!img.isEmpty()) {
        cachedAppIcon = img;
        return img;
      }
    }
    const pngFallback = resolveAssetPath('icon.png');
    if (fs.existsSync(pngFallback)) {
      const img = nativeImage.createFromPath(pngFallback);
      if (!img.isEmpty()) {
        cachedAppIcon = img;
        return img;
      }
    }
  } catch {
    // Ignore icon loading errors
  }
  return null;
}

const profileWindows = new Map();
const profileUnreadCounts = new Map();
const windowCssKeys = new Map();
const configuredSessions = new Set();

let windowStateStore = null;
let configStore = earlyConfig;
let tray = null;
let isQuitting = false;
let lastTraySignature = '';

function getTotalUnread() {
  let total = 0;
  for (const count of profileUnreadCounts.values()) {
    total += count;
  }
  return total;
}

function getWindowTitle(profile, unreadCount = 0) {
  const prefix = unreadCount > 0 ? `(${unreadCount}) ` : '';
  return `${prefix}XenoWA - ${profile.name}`;
}

function focusWindow(win) {
  if (!win || win.isDestroyed()) return;
  if (win.isMinimized()) win.restore();
  win.show();
  win.focus();
}

function getSenderProfileId(event) {
  const senderWin = BrowserWindow.fromWebContents(event.sender);
  if (!senderWin) return '1';
  for (const [id, win] of profileWindows.entries()) {
    if (win === senderWin) return id;
  }
  return '1';
}

function isIpcAuthorized(event) {
  const url = event?.senderFrame?.url || event?.sender?.getURL?.() || '';
  return isAuthorizedSenderUrl(url);
}

function showNativeNotification({ title, body, silent = false, targetProfileId = null }) {
  if (configStore && !configStore.getPrefs().nativeNotifications) return;
  if (!Notification.isSupported()) return;

  const icon = getAppIcon();
  const notification = new Notification({
    title: String(title || 'XenoWA').slice(0, 120),
    body: String(body || '').slice(0, 300),
    silent: Boolean(silent),
    icon: icon || undefined
  });

  if (targetProfileId) {
    notification.on('click', () => {
      const win = profileWindows.get(String(targetProfileId));
      if (win && !win.isDestroyed()) {
        focusWindow(win);
      }
    });
  }

  notification.show();
}

function syncAppBadge() {
  try {
    if (typeof app.setBadgeCount === 'function') {
      app.setBadgeCount(getTotalUnread());
    }
  } catch {
    // Unsupported platform
  }
}

function applyAlwaysOnTop(enabled) {
  for (const [, win] of profileWindows.entries()) {
    if (win && !win.isDestroyed()) {
      win.setAlwaysOnTop(Boolean(enabled));
    }
  }
}

function applyContentProtection(enabled) {
  for (const [, win] of profileWindows.entries()) {
    if (win && !win.isDestroyed() && typeof win.setContentProtection === 'function') {
      win.setContentProtection(Boolean(enabled));
    }
  }
}

function applyWindowOpacity(opacity) {
  const clamped = sanitizeOpacity(opacity, 1.0);
  for (const [, win] of profileWindows.entries()) {
    if (win && !win.isDestroyed() && typeof win.setOpacity === 'function') {
      win.setOpacity(clamped);
    }
  }
}

async function applyProfileProxy(profileId, proxyRule) {
  const profile = configStore.getProfile(profileId);
  const ses = session.fromPartition(profile.partition);
  try {
    if (proxyRule) {
      await ses.setProxy({ proxyRules: proxyRule });
    } else {
      await ses.setProxy({ mode: 'direct' });
    }
  } catch (err) {
    console.warn(`[XenoWA] Proxy warning for profile ${profileId}:`, err.message);
  }
}

function toggleAllWindowsVisibility() {
  const windows = Array.from(profileWindows.values()).filter((w) => w && !w.isDestroyed());
  if (windows.length === 0) {
    createWindow('1').catch(() => {});
    return;
  }
  const anyVisible = windows.some((w) => w.isVisible() && !w.isMinimized());
  if (anyVisible) {
    windows.forEach((w) => w.hide());
  } else {
    windows.forEach((w) => focusWindow(w));
  }
}

function syncGlobalBossKey(enabled) {
  try {
    globalShortcut.unregister(BOSS_KEY_ACCELERATOR);
    if (enabled) {
      globalShortcut.register(BOSS_KEY_ACCELERATOR, toggleAllWindowsVisibility);
    }
  } catch (err) {
    console.warn('[XenoWA] Boss key warning:', err.message);
  }
}

function applySpellcheckToAllSessions(languages) {
  for (const [, win] of profileWindows.entries()) {
    if (win && !win.isDestroyed() && typeof win.webContents.session.setSpellCheckerLanguages === 'function') {
      try {
        win.webContents.session.setSpellCheckerLanguages(languages);
      } catch {
        // Ignore unsupported locale packs
      }
    }
  }
}

function applyLoginItemSetting(enabled) {
  if (process.platform === 'win32' || process.platform === 'darwin') {
    try {
      app.setLoginItemSettings({ openAtLogin: Boolean(enabled) });
    } catch {
      // May be restricted in unsigned/portable dev environments
    }
  }
}

function broadcastProfilesUpdated() {
  const profiles = configStore.getProfiles();
  for (const [id, win] of profileWindows.entries()) {
    if (win && !win.isDestroyed()) {
      const profile = configStore.getProfile(id);
      const unread = profileUnreadCounts.get(id) || 0;
      win.setTitle(getWindowTitle(profile, unread));
      win.webContents.send('app:profiles-updated', profiles);
    }
  }
  updateTrayMenu(true);
}

function lockAllWindows() {
  for (const [, win] of profileWindows.entries()) {
    if (win && !win.isDestroyed()) {
      win.webContents.send('app:trigger-panic');
    }
  }
}

async function clearSessionCaches(ses) {
  await ses.clearCache();
  await ses.clearStorageData({
    storages: ['cachestorage', 'shadercache']
  });
}

function updateTrayTooltip() {
  if (!tray) return;
  const totalUnread = getTotalUnread();
  const base = 'XenoWA - Desktop Suite';
  tray.setToolTip(totalUnread > 0 ? `${base} (${totalUnread} belum dibaca)` : base);
}

function initTray() {
  if (tray) return;
  try {
    const icon = getAppIcon();
    if (!icon && !fs.existsSync(ICON_PATH)) return;
    tray = new Tray(icon || ICON_PATH);
    updateTrayTooltip();
    updateTrayMenu(true);

    tray.on('double-click', () => {
      const primary = profileWindows.get('1') || profileWindows.values().next().value;
      if (primary && !primary.isDestroyed()) {
        focusWindow(primary);
      } else {
        createWindow('1').catch((err) => console.error('[XenoWA] Open primary error:', err));
      }
    });
  } catch (err) {
    console.warn('[XenoWA] Tray initialization warning:', err.message);
  }
}

function updateTrayMenu(force = false) {
  if (!tray || !configStore) return;

  const profiles = configStore.getProfiles();
  const prefs = configStore.getPrefs();
  const sig = JSON.stringify({
    p: profiles.map((p) => [p.id, p.name, profileWindows.has(p.id), profileUnreadCounts.get(p.id) || 0]),
    t: prefs.alwaysOnTop
  });
  if (!force && sig === lastTraySignature) return;
  lastTraySignature = sig;

  const profileItems = profiles.map((p) => {
    const isOpen = profileWindows.has(p.id) && !profileWindows.get(p.id).isDestroyed();
    const unread = profileUnreadCounts.get(p.id) || 0;
    const suffix = unread > 0 ? ` (${unread})` : (isOpen ? ' [Aktif]' : '');
    return {
      label: `Buka ${p.name}${suffix}`,
      click: async () => {
        const win = await createWindow(p.id);
        focusWindow(win);
      }
    };
  });

  const contextMenu = Menu.buildFromTemplate([
    ...profileItems,
    { type: 'separator' },
    {
      label: 'Selalu di Atas (Always on Top)',
      type: 'checkbox',
      checked: Boolean(prefs.alwaysOnTop),
      click: (menuItem) => {
        configStore.updatePrefs({ alwaysOnTop: menuItem.checked });
        applyAlwaysOnTop(menuItem.checked);
        updateTrayMenu(true);
      }
    },
    {
      label: 'Tampilkan Semua Jendela',
      click: () => {
        for (const [, win] of profileWindows.entries()) {
          if (win && !win.isDestroyed()) focusWindow(win);
        }
      }
    },
    {
      label: 'Kunci Layar Semua Akun',
      click: () => {
        lockAllWindows();
        for (const [, win] of profileWindows.entries()) {
          if (win && !win.isDestroyed()) focusWindow(win);
        }
      }
    },
    { type: 'separator' },
    {
      label: 'Bersihkan Cache Aplikasi',
      click: async () => {
        for (const [, win] of profileWindows.entries()) {
          if (win && !win.isDestroyed()) {
            try {
              await clearSessionCaches(win.webContents.session);
            } catch {
              // Ignore per-window cache errors
            }
          }
        }
        showNativeNotification({
          title: 'XenoWA',
          body: 'Cache aplikasi berhasil dibersihkan tanpa menghapus sesi login.',
          silent: true
        });
      }
    },
    {
      label: 'Buka Folder Data',
      click: () => {
        shell.openPath(app.getPath('userData'));
      }
    },
    {
      label: 'Muat Ulang Semua Halaman',
      click: () => {
        for (const [, win] of profileWindows.entries()) {
          if (win && !win.isDestroyed()) win.reload();
        }
      }
    },
    { type: 'separator' },
    {
      label: 'Keluar',
      click: () => {
        isQuitting = true;
        app.quit();
      }
    }
  ]);

  tray.setContextMenu(contextMenu);
  updateTrayTooltip();
  syncAppBadge();
}

function buildOfflineErrorHtml(errorDesc, errorCode) {
  const safeDesc = String(errorDesc || 'Network error').replace(/[<>&"']/g, (c) => ({
    '<': '&lt;',
    '>': '&gt;',
    '&': '&amp;',
    '"': '&quot;',
    "'": '&#39;'
  }[c]));
  const safeCode = Number(errorCode) || 0;

  return `<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="utf-8">
<title>XenoWA - Koneksi Terputus</title>
<style>
  * { box-sizing: border-box; }
  body {
    margin: 0;
    min-height: 100vh;
    display: flex;
    align-items: center;
    justify-content: center;
    background: #111b21;
    color: #e9edef;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
    padding: 24px;
  }
  .card {
    max-width: 440px;
    width: 100%;
    background: #202c33;
    border: 1px solid rgba(134, 150, 160, 0.22);
    border-radius: 12px;
    padding: 28px;
    text-align: center;
    box-shadow: 0 20px 48px rgba(0, 0, 0, 0.45);
  }
  .icon {
    width: 56px;
    height: 56px;
    margin: 0 auto 16px;
    border-radius: 50%;
    background: rgba(241, 92, 109, 0.14);
    color: #f15c6d;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 24px;
    font-weight: 700;
  }
  h1 { margin: 0 0 8px; font-size: 19px; font-weight: 600; }
  p { margin: 0 0 18px; color: #8696a0; font-size: 13.5px; line-height: 1.5; }
  .code { font-family: monospace; font-size: 12px; color: #aebac1; margin-bottom: 20px; }
  button {
    background: #00a884;
    color: #111b21;
    border: none;
    border-radius: 8px;
    padding: 10px 22px;
    font-size: 13.5px;
    font-weight: 600;
    cursor: pointer;
  }
  button:hover { background: #02906f; }
</style>
</head>
<body>
  <div class="card">
    <div class="icon">!</div>
    <h1>Tidak dapat terhubung ke WhatsApp Web</h1>
    <p>Periksa koneksi internet Anda lalu coba muat ulang halaman.</p>
    <div class="code">${safeDesc} (${safeCode})</div>
    <button onclick="location.href='https://web.whatsapp.com'">Coba Lagi / Retry</button>
  </div>
</body>
</html>`;
}

function configureSession(ses, profileId) {
  const partitionKey = String(profileId);
  if (configuredSessions.has(partitionKey)) return;
  configuredSessions.add(partitionKey);

  ses.setUserAgent(USER_AGENT);

  const spellLangs = configStore.getPrefs().spellcheckLanguages;
  if (typeof ses.setSpellCheckerLanguages === 'function' && Array.isArray(spellLangs)) {
    try {
      ses.setSpellCheckerLanguages(spellLangs);
    } catch {
      // Some Electron builds restrict available dictionaries
    }
  }

  const allowedPermissions = new Set([
    'media',
    'notifications',
    'camera',
    'microphone',
    'audio-capture',
    'video-capture',
    'clipboard-sanitized-write'
  ]);

  ses.setPermissionRequestHandler((webContents, permission, callback, details) => {
    const reqUrl = details?.requestingUrl || webContents.getURL();
    if (isAllowedWhatsAppUrl(reqUrl, { allowMediaDomains: false }) && allowedPermissions.has(permission)) {
      return callback(true);
    }
    return callback(false);
  });

  ses.setPermissionCheckHandler((webContents, permission, requestingOrigin) => {
    if (!isAllowedWhatsAppUrl(requestingOrigin, { allowMediaDomains: false })) return false;
    return allowedPermissions.has(permission);
  });

  ses.on('will-download', (event, item) => {
    const fileName = item.getFilename();
    item.on('done', (e, state) => {
      const win = profileWindows.get(partitionKey);
      const savePath = item.getSavePath();
      if (win && !win.isDestroyed()) {
        win.webContents.send('app:download-status', {
          fileName,
          state,
          savePath: state === 'completed' ? savePath : ''
        });
      }
      if (state === 'completed') {
        showNativeNotification({
          title: 'Unduhan Selesai',
          body: fileName,
          silent: true,
          targetProfileId: partitionKey
        });
      }
    });
  });
}

function attachContextMenu(win) {
  win.webContents.on('context-menu', (event, params) => {
    const menuItems = [];

    if (params.misspelledWord && Array.isArray(params.dictionarySuggestions) && params.dictionarySuggestions.length > 0) {
      for (const suggestion of params.dictionarySuggestions.slice(0, 5)) {
        menuItems.push({
          label: suggestion,
          click: () => win.webContents.replaceMisspelling(suggestion)
        });
      }
      menuItems.push({ type: 'separator' });
    }

    if (params.isEditable) {
      menuItems.push(
        { role: 'undo', label: 'Urungkan' },
        { role: 'redo', label: 'Ulangi' },
        { type: 'separator' },
        { role: 'cut', label: 'Potong', enabled: params.editFlags.canCut },
        { role: 'copy', label: 'Salin', enabled: params.editFlags.canCopy },
        { role: 'paste', label: 'Tempel', enabled: params.editFlags.canPaste },
        { role: 'selectAll', label: 'Pilih Semua', enabled: params.editFlags.canSelectAll }
      );
    } else if (params.selectionText && params.selectionText.trim()) {
      menuItems.push({ role: 'copy', label: 'Salin' });
    }

    if (params.linkURL && isSafeExternalUrl(params.linkURL)) {
      if (menuItems.length > 0) menuItems.push({ type: 'separator' });
      menuItems.push(
        {
          label: 'Buka Tautan di Browser',
          click: () => shell.openExternal(params.linkURL)
        },
        {
          label: 'Salin Alamat Tautan',
          click: () => clipboard.writeText(params.linkURL)
        },
        {
          label: 'Salin Tautan Bersih (Tanpa Pelacak)',
          click: () => clipboard.writeText(stripTrackingParams(params.linkURL))
        }
      );
    }

    if ((params.mediaType === 'image' || params.mediaType === 'video' || params.mediaType === 'audio') && isSafeDownloadUrl(params.srcURL)) {
      if (menuItems.length > 0) menuItems.push({ type: 'separator' });
      const mediaLabel = params.mediaType === 'video'
        ? 'Simpan Video'
        : (params.mediaType === 'audio' ? 'Simpan Audio' : 'Simpan Gambar');
      menuItems.push({
        label: mediaLabel,
        click: () => win.webContents.downloadURL(params.srcURL)
      });
    }

    if (menuItems.length === 0) return;

    const menu = Menu.buildFromTemplate(menuItems);
    menu.popup({ window: win });
  });
}

function attachZoomShortcuts(win, profileId) {
  const applyAndSave = (nextZoom) => {
    if (win.isDestroyed()) return;
    const clamped = configStore.setZoomFactor(profileId, nextZoom);
    win.webContents.setZoomFactor(clamped);
    win.webContents.send('app:zoom-changed', clamped);
  };

  win.webContents.on('before-input-event', (event, input) => {
    if (input.type !== 'keyDown' || !(input.control || input.meta) || input.alt) return;
    if (input.key === '=' || input.key === '+') {
      event.preventDefault();
      applyAndSave(win.webContents.getZoomFactor() + 0.1);
    } else if (input.key === '-' || input.key === '_') {
      event.preventDefault();
      applyAndSave(win.webContents.getZoomFactor() - 0.1);
    } else if (input.key === '0' && !input.shift) {
      event.preventDefault();
      applyAndSave(1.0);
    }
  });
}

async function injectEnhancers(win, profile) {
  if (!win || win.isDestroyed()) return;

  const cssPath = path.join(__dirname, 'src', 'enhancer.css');
  const jsPath = path.join(__dirname, 'src', 'enhancer.js');

  try {
    if (fs.existsSync(cssPath)) {
      const prevKey = windowCssKeys.get(profile.id);
      if (prevKey) {
        await win.webContents.removeInsertedCSS(prevKey).catch(() => {});
      }
      const css = fs.readFileSync(cssPath, 'utf8');
      const newKey = await win.webContents.insertCSS(css);
      if (newKey) windowCssKeys.set(profile.id, newKey);
    }
  } catch (err) {
    console.error('[XenoWA] Error injecting CSS:', err.message);
  }

  try {
    if (fs.existsSync(jsPath)) {
      const js = fs.readFileSync(jsPath, 'utf8');
      const bootstrap = {
        profileId: profile.id,
        profileName: profile.name,
        profiles: configStore.getProfiles(),
        appVersion: app.getVersion(),
        logoDataUrl: LOGO_DATA_URL,
        electronVersion: process.versions.electron,
        chromeVersion: process.versions.chrome,
        nodeVersion: process.versions.node,
        zoomFactor: configStore.getZoomFactor(profile.id)
      };
      const preamble = `window.__XENOWA_BOOTSTRAP = ${JSON.stringify(bootstrap)};\nwindow.__XENOWA_PROFILE_ID = ${JSON.stringify(profile.id)};\n`;
      await win.webContents.executeJavaScript(preamble + js, true);
    }
  } catch (err) {
    console.error('[XenoWA] Error injecting JS:', err.message);
  }
}

async function createWindow(profileId = '1') {
  const safeId = sanitizeProfileId(profileId);
  const profile = configStore.getProfile(safeId);

  const existing = profileWindows.get(profile.id);
  if (existing && !existing.isDestroyed()) {
    focusWindow(existing);
    return existing;
  }

  const ses = session.fromPartition(profile.partition);
  configureSession(ses, profile.id);

  const bounds = windowStateStore.getBounds(profile.id, screen.getAllDisplays());
  const prefs = configStore.getPrefs();

  const win = new BrowserWindow({
    x: bounds.x,
    y: bounds.y,
    width: bounds.width,
    height: bounds.height,
    minWidth: 850,
    minHeight: 600,
    icon: getAppIcon() || undefined,
    title: getWindowTitle(profile, profileUnreadCounts.get(profile.id) || 0),
    backgroundColor: '#111b21',
    autoHideMenuBar: true,
    alwaysOnTop: Boolean(prefs.alwaysOnTop),
    show: false,
    webPreferences: {
      partition: profile.partition,
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
      spellcheck: true
    }
  });

  profileWindows.set(profile.id, win);
  if (prefs.contentProtection && typeof win.setContentProtection === 'function') {
    win.setContentProtection(true);
  }
  if (typeof win.setOpacity === 'function' && prefs.windowOpacity < 1) {
    win.setOpacity(sanitizeOpacity(prefs.windowOpacity, 1.0));
  }
  win.webContents.setAudioMuted(configStore.isProfileMuted(profile.id));
  if (profile.proxy) {
    applyProfileProxy(profile.id, profile.proxy);
  }
  attachContextMenu(win);
  attachZoomShortcuts(win, profile.id);

  let shown = false;
  const showOnce = () => {
    if (shown || win.isDestroyed()) return;
    shown = true;
    if (bounds.isMaximized) win.maximize();
    win.show();
    win.focus();
  };

  win.once('ready-to-show', showOnce);
  // Fallback so slow/offline connections never trap an invisible window
  const fallbackShowTimer = setTimeout(showOnce, 3000);
  win.once('closed', () => clearTimeout(fallbackShowTimer));

  win.on('resize', () => windowStateStore.saveWindow(profile.id, win));
  win.on('move', () => windowStateStore.saveWindow(profile.id, win));
  win.on('maximize', () => windowStateStore.saveWindow(profile.id, win));
  win.on('unmaximize', () => windowStateStore.saveWindow(profile.id, win));

  win.on('page-title-updated', (event, title) => {
    event.preventDefault();
    const match = typeof title === 'string' ? title.match(/^\((\d+)\)/) : null;
    const unreadCount = match ? Number(match[1]) : 0;
    const prevUnread = profileUnreadCounts.get(profile.id) || 0;
    profileUnreadCounts.set(profile.id, unreadCount);

    const freshProfile = configStore.getProfile(profile.id);
    win.setTitle(getWindowTitle(freshProfile, unreadCount));

    if (prevUnread !== unreadCount) {
      updateTrayMenu();
    }
  });

  win.webContents.setWindowOpenHandler(({ url }) => {
    if (isSafeExternalUrl(url)) {
      shell.openExternal(url);
    }
    return { action: 'deny' };
  });

  win.webContents.on('will-navigate', (event, url) => {
    if (isAllowedWhatsAppUrl(url, { allowMediaDomains: true, allowAboutBlank: true })) {
      return;
    }
    event.preventDefault();
    if (isSafeExternalUrl(url)) {
      shell.openExternal(url);
    }
  });

  win.webContents.on('did-fail-load', (event, errorCode, errorDescription, validatedURL, isMainFrame) => {
    if (!isMainFrame || errorCode === -3) return;
    if (validatedURL && !isAllowedWhatsAppUrl(validatedURL, { allowMediaDomains: true })) return;

    showOnce();
    const html = buildOfflineErrorHtml(errorDescription, errorCode);
    win.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(html)}`).catch(() => {});
  });

  win.webContents.on('render-process-gone', async (event, details) => {
    if (win.isDestroyed()) return;
    const choice = await dialog.showMessageBox(win, {
      type: 'error',
      title: 'XenoWA',
      message: `Renderer berhenti secara tidak terduga (${details.reason}).`,
      buttons: ['Muat Ulang', 'Tutup'],
      defaultId: 0
    });
    if (choice.response === 0 && !win.isDestroyed()) {
      win.loadURL(WHATSAPP_WEB_URL, { userAgent: USER_AGENT }).catch(() => {});
    }
  });

  win.webContents.on('dom-ready', () => {
    const currentUrl = win.webContents.getURL();
    if (isAllowedWhatsAppUrl(currentUrl, { allowMediaDomains: false })) {
      win.webContents.setZoomFactor(configStore.getZoomFactor(profile.id));
      const freshProfile = configStore.getProfile(profile.id);
      injectEnhancers(win, freshProfile);
    }
  });

  win.on('close', (e) => {
    windowStateStore.saveWindow(profile.id, win);
    const shouldMinimizeToTray = !isQuitting && profile.id === '1' && configStore.getPrefs().minimizeToTray;

    if (shouldMinimizeToTray) {
      e.preventDefault();
      win.hide();
      showNativeNotification({
        title: 'XenoWA',
        body: `${configStore.getProfile(profile.id).name} berjalan di latar belakang (system tray).`,
        silent: true,
        targetProfileId: profile.id
      });
    } else {
      profileWindows.delete(profile.id);
      profileUnreadCounts.delete(profile.id);
      windowCssKeys.delete(profile.id);
      updateTrayMenu(true);
    }
  });

  updateTrayMenu(true);
  await win.loadURL(WHATSAPP_WEB_URL, { userAgent: USER_AGENT });
  return win;
}

if (gotSingleInstanceLock) {
  app.on('second-instance', () => {
    const primary = profileWindows.get('1') || profileWindows.values().next().value;
    if (primary && !primary.isDestroyed()) {
      focusWindow(primary);
    } else {
      createWindow('1').catch((err) => console.error('[XenoWA] Restore error:', err));
    }
  });

  app.on('before-quit', () => {
    isQuitting = true;
    try {
      globalShortcut.unregisterAll();
    } catch {
      // Ignore cleanup errors
    }
    if (windowStateStore) windowStateStore.flush();
    if (configStore) configStore.save();
  });

  app.whenReady().then(async () => {
    app.setAppUserModelId('com.rk.xenowa');
    app.userAgentFallback = USER_AGENT;

    const userDataDir = app.getPath('userData');
    windowStateStore = new WindowStateStore(userDataDir);
    if (!configStore) {
      configStore = new ConfigStore(userDataDir);
    }

    initTray();
    syncGlobalBossKey(configStore.getPrefs().globalBossKeyEnabled);

    const startupProfiles = configStore.getPrefs().openProfilesOnStart;
    for (const id of startupProfiles) {
      await createWindow(id);
    }

    app.on('activate', () => {
      if (profileWindows.size === 0) {
        createWindow('1').catch((err) => console.error('[XenoWA] Activate error:', err));
      }
    });
  });

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin' && isQuitting) {
      app.quit();
    } else if (process.platform !== 'darwin' && (!configStore || !configStore.getPrefs().minimizeToTray)) {
      app.quit();
    }
  });

  // ========================================================
  // IPC Handlers (origin-checked, validated & scoped)
  // ========================================================
  ipcMain.handle('app:open-profile', async (event, profileId) => {
    if (!isIpcAuthorized(event)) return { success: false, error: 'UNAUTHORIZED' };
    const safeId = sanitizeProfileId(profileId);
    const win = await createWindow(safeId);
    focusWindow(win);
    return { success: true, profileId: safeId };
  });

  ipcMain.handle('app:get-profiles', async (event) => {
    if (!isIpcAuthorized(event)) return [];
    return configStore.getProfiles();
  });

  ipcMain.handle('app:add-profile', async (event, name) => {
    if (!isIpcAuthorized(event)) return { success: false, error: 'UNAUTHORIZED' };
    const result = configStore.addProfile(name);
    if (result.success) broadcastProfilesUpdated();
    return result;
  });

  ipcMain.handle('app:remove-profile', async (event, profileId) => {
    if (!isIpcAuthorized(event)) return { success: false, error: 'UNAUTHORIZED' };
    const result = configStore.removeProfile(profileId);
    if (result.success) {
      const win = profileWindows.get(result.removedId);
      if (win && !win.isDestroyed()) {
        // Use destroy() directly (skips 'close' event) without mutating global isQuitting
        win.destroy();
      }
      profileWindows.delete(result.removedId);
      profileUnreadCounts.delete(result.removedId);
      windowCssKeys.delete(result.removedId);
      windowStateStore.removeProfile(result.removedId);
      broadcastProfilesUpdated();
    }
    return result;
  });

  ipcMain.handle('app:reset-profile-session', async (event, profileId) => {
    if (!isIpcAuthorized(event)) return { success: false, error: 'UNAUTHORIZED' };
    const safeId = sanitizeProfileId(profileId);
    const profile = configStore.getProfile(safeId);
    try {
      const ses = session.fromPartition(profile.partition);
      await ses.clearCache();
      await ses.clearStorageData();
      const win = profileWindows.get(safeId);
      if (win && !win.isDestroyed()) {
        win.loadURL(WHATSAPP_WEB_URL, { userAgent: USER_AGENT }).catch(() => {});
      }
      return { success: true, profileId: safeId };
    } catch (err) {
      return { success: false, error: err.message };
    }
  });

  ipcMain.handle('app:rename-profile', async (event, { profileId, name }) => {
    if (!isIpcAuthorized(event)) return { success: false, error: 'UNAUTHORIZED' };
    const safeId = sanitizeProfileId(profileId);
    const updated = configStore.renameProfile(safeId, name);
    broadcastProfilesUpdated();
    return { success: true, profiles: updated };
  });

  ipcMain.handle('app:get-info', async (event) => {
    if (!isIpcAuthorized(event)) return null;
    const pId = getSenderProfileId(event);
    return {
      name: app.getName(),
      version: app.getVersion(),
      electron: process.versions.electron,
      chrome: process.versions.chrome,
      node: process.versions.node,
      platform: process.platform,
      userData: app.getPath('userData'),
      zoomFactor: configStore.getZoomFactor(pId)
    };
  });

  ipcMain.handle('app:set-zoom', async (event, zoomFactor) => {
    if (!isIpcAuthorized(event)) return { success: false };
    const senderWin = BrowserWindow.fromWebContents(event.sender);
    const pId = getSenderProfileId(event);
    const clamped = configStore.setZoomFactor(pId, sanitizeZoomFactor(zoomFactor, 1.0));
    if (senderWin && !senderWin.isDestroyed()) {
      senderWin.webContents.setZoomFactor(clamped);
    }
    return { success: true, zoomFactor: clamped };
  });

  ipcMain.handle('app:get-desktop-prefs', async (event) => {
    if (!isIpcAuthorized(event)) return null;
    return configStore.getPrefs();
  });

  ipcMain.handle('app:save-desktop-prefs', async (event, partial) => {
    if (!isIpcAuthorized(event)) return { success: false, error: 'UNAUTHORIZED' };
    const updated = configStore.updatePrefs(partial);
    applyAlwaysOnTop(updated.alwaysOnTop);
    applyContentProtection(updated.contentProtection);
    applyWindowOpacity(updated.windowOpacity);
    applySpellcheckToAllSessions(updated.spellcheckLanguages);
    syncGlobalBossKey(updated.globalBossKeyEnabled);
    if (partial && typeof partial.launchAtLogin === 'boolean') {
      applyLoginItemSetting(updated.launchAtLogin);
    }
    updateTrayMenu(true);
    return { success: true, prefs: updated };
  });

  ipcMain.handle('app:set-profile-proxy', async (event, { profileId, proxy }) => {
    if (!isIpcAuthorized(event)) return { success: false, error: 'UNAUTHORIZED' };
    const res = configStore.setProfileProxy(profileId, proxy);
    if (res.success) {
      await applyProfileProxy(sanitizeProfileId(profileId), res.proxy);
      broadcastProfilesUpdated();
    }
    return res;
  });

  ipcMain.handle('app:toggle-profile-mute', async (event, { profileId, muted }) => {
    if (!isIpcAuthorized(event)) return { success: false, error: 'UNAUTHORIZED' };
    const safeId = sanitizeProfileId(profileId);
    const next = configStore.setProfileMuted(safeId, Boolean(muted));
    const win = profileWindows.get(safeId);
    if (win && !win.isDestroyed()) {
      win.webContents.setAudioMuted(next);
    }
    broadcastProfilesUpdated();
    return { success: true, muted: next, profiles: configStore.getProfiles() };
  });

  ipcMain.handle('app:get-storage-stats', async (event) => {
    if (!isIpcAuthorized(event)) return [];
    const partitionsDir = path.join(app.getPath('userData'), 'Partitions');
    return configStore.getProfiles().map((p) => {
      const folderName = p.partition.replace(/^persist:/, '');
      const dir = path.join(partitionsDir, folderName);
      const stats = getDirSizeBytes(dir);
      return {
        id: p.id,
        name: p.name,
        bytes: stats.bytes,
        formatted: formatBytes(stats.bytes),
        files: stats.files,
        truncated: stats.truncated
      };
    });
  });

  ipcMain.handle('app:save-diagnostic-file', async (event, content) => {
    if (!isIpcAuthorized(event)) return { success: false };
    const senderWin = BrowserWindow.fromWebContents(event.sender);
    const result = await dialog.showSaveDialog(senderWin || undefined, {
      title: 'Simpan Laporan Diagnostik XenoWA',
      defaultPath: `xenowa-diagnostics-${new Date().toISOString().split('T')[0]}.txt`,
      filters: [{ name: 'Text Files', extensions: ['txt', 'log'] }]
    });
    if (result.canceled || !result.filePath) return { success: false, canceled: true };
    fs.writeFileSync(result.filePath, String(content || '').slice(0, 200000), 'utf8');
    return { success: true, filePath: result.filePath };
  });

  ipcMain.handle('app:read-clipboard-text', async (event) => {
    if (!isIpcAuthorized(event)) return '';
    return clipboard.readText() || '';
  });

  ipcMain.handle('app:clear-cache', async (event) => {
    if (!isIpcAuthorized(event)) return { success: false, error: 'UNAUTHORIZED' };
    try {
      await clearSessionCaches(event.sender.session);
      return { success: true };
    } catch (err) {
      return { success: false, error: err.message };
    }
  });

  ipcMain.handle('app:lock-all', async (event) => {
    if (!isIpcAuthorized(event)) return { success: false };
    lockAllWindows();
    return { success: true };
  });

  ipcMain.handle('app:open-user-data', async (event) => {
    if (!isIpcAuthorized(event)) return { success: false };
    await shell.openPath(app.getPath('userData'));
    return { success: true };
  });

  ipcMain.handle('app:show-item-in-folder', async (event, filePath) => {
    if (!isIpcAuthorized(event)) return { success: false };
    if (typeof filePath === 'string' && filePath.trim() && fs.existsSync(filePath)) {
      shell.showItemInFolder(filePath);
      return { success: true };
    }
    return { success: false };
  });

  ipcMain.on('app:show-notification', (event, payload) => {
    if (!isIpcAuthorized(event)) return;
    showNativeNotification({
      title: payload?.title || 'XenoWA',
      body: payload?.body || '',
      silent: Boolean(payload?.silent),
      targetProfileId: getSenderProfileId(event)
    });
  });
}
