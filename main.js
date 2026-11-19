const { app, BrowserWindow, ipcMain, Tray, Menu, shell, session } = require('electron');
const path = require('path');
const fs = require('fs');

// Desktop Chrome User Agent for flawless WhatsApp Web compatibility
const USER_AGENT = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const WHATSAPP_WEB_URL = 'https://web.whatsapp.com';

const PROFILES = [
  { id: '1', name: 'Akun 1 (Utama)', partition: 'persist:whatsapp' },
  { id: '2', name: 'Akun 2 (Bisnis)', partition: 'persist:whatsapp_p2' },
  { id: '3', name: 'Akun 3 (Tambahan)', partition: 'persist:whatsapp_p3' }
];

const profileWindows = new Map();
let tray = null;
let isQuitting = false;

// System Tray Initialization
function initTray() {
  if (tray) return;

  try {
    const iconPath = path.join(__dirname, 'assets/icon.ico');
    if (fs.existsSync(iconPath)) {
      tray = new Tray(iconPath);
      tray.setToolTip('XenoWA - RK Multi-Account Suite');
      updateTrayMenu();

      tray.on('double-click', () => {
        const primary = profileWindows.get('1');
        if (primary && !primary.isDestroyed()) {
          primary.show();
          primary.focus();
        } else {
          createWindow('1');
        }
      });
    }
  } catch (err) {
    console.warn('[XenoWA] Tray warning:', err.message);
  }
}

function updateTrayMenu() {
  if (!tray) return;

  const contextMenu = Menu.buildFromTemplate([
    {
      label: 'Buka Akun 1 (Utama)',
      click: async () => {
        const win = await createWindow('1');
        win.show();
        win.focus();
      }
    },
    {
      label: 'Buka Akun 2 (Bisnis)',
      click: async () => {
        const win = await createWindow('2');
        win.show();
        win.focus();
      }
    },
    {
      label: 'Buka Akun 3 (Tambahan)',
      click: async () => {
        const win = await createWindow('3');
        win.show();
        win.focus();
      }
    },
    { type: 'separator' },
    {
      label: 'Kunci Layar Semua Akun',
      click: () => {
        profileWindows.forEach((w) => {
          if (w && !w.isDestroyed()) {
            w.webContents.send('app:trigger-panic');
            w.show();
            w.focus();
          }
        });
      }
    },
    {
      label: 'Bersihkan Cache Aplikasi',
      click: async () => {
        for (const [, w] of profileWindows) {
          if (w && !w.isDestroyed()) {
            try {
              await w.webContents.session.clearCache();
              await w.webContents.session.clearStorageData({
                storages: ['appcache', 'cachestorage', 'shadercache']
              });
            } catch (e) {}
          }
        }
      }
    },
    { type: 'separator' },
    {
      label: 'Muat Ulang Halaman',
      click: () => {
        profileWindows.forEach((w) => {
          if (w && !w.isDestroyed()) w.reload();
        });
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
}

// Injects the XenoWA Power Tools Suite into WhatsApp Web
function injectEnhancers(win, profileId) {
  const cssPath = path.join(__dirname, 'src/enhancer.css');
  const jsPath = path.join(__dirname, 'src/enhancer.js');

  try {
    if (fs.existsSync(cssPath)) {
      const css = fs.readFileSync(cssPath, 'utf8');
      win.webContents.insertCSS(css);
    }
  } catch (err) {
    console.error('[XenoWA] Error injecting CSS:', err);
  }

  try {
    if (fs.existsSync(jsPath)) {
      const js = fs.readFileSync(jsPath, 'utf8');
      win.webContents.executeJavaScript(`window.__XENOWA_PROFILE_ID = '${profileId}';\n` + js);
    }
  } catch (err) {
    console.error('[XenoWA] Error injecting JS:', err);
  }
}

async function createWindow(profileId = '1') {
  const profile = PROFILES.find(p => p.id === profileId) || PROFILES[0];

  if (profileWindows.has(profile.id)) {
    const existing = profileWindows.get(profile.id);
    if (existing && !existing.isDestroyed()) {
      existing.show();
      existing.focus();
      return existing;
    }
  }

  const iconPath = path.join(__dirname, 'assets/icon.ico');
  const ses = session.fromPartition(profile.partition);
  ses.setUserAgent(USER_AGENT);

  // Automatically grant permissions (notifications, microphone, camera) for official WhatsApp
  ses.setPermissionRequestHandler((webContents, permission, callback) => {
    const url = webContents.getURL();
    if (url.includes('whatsapp.com')) {
      const allowed = ['media', 'notifications', 'camera', 'microphone', 'audio-capture', 'video-capture'];
      if (allowed.includes(permission)) return callback(true);
    }
    callback(false);
  });

  ses.setPermissionCheckHandler((webContents, permission, requestingOrigin) => {
    return requestingOrigin.includes('whatsapp.com');
  });

  const win = new BrowserWindow({
    width: 1260,
    height: 840,
    minWidth: 850,
    minHeight: 600,
    icon: iconPath,
    title: `XenoWA - ${profile.name}`,
    backgroundColor: '#111b21',
    autoHideMenuBar: true,
    webPreferences: {
      partition: profile.partition,
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      webSecurity: true,
      spellcheck: true
    }
  });

  profileWindows.set(profile.id, win);

  // Lock Window Title to XenoWA with active profile name
  win.on('page-title-updated', (event, title) => {
    event.preventDefault();
    const unread = title ? title.match(/^\((\d+)\)/) : null;
    const prefix = unread ? `(${unread[1]}) ` : '';
    win.setTitle(`${prefix}XenoWA - ${profile.name}`);
  });

  // Open external links safely in default browser
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('http://') || url.startsWith('https://')) {
      shell.openExternal(url);
    }
    return { action: 'deny' };
  });

  // Prevent navigation away from WhatsApp
  win.webContents.on('will-navigate', (event, url) => {
    try {
      const parsed = new URL(url);
      const host = parsed.hostname;
      if (host.includes('whatsapp.com') || host.includes('whatsapp.net')) {
        return;
      }
      event.preventDefault();
      shell.openExternal(url);
    } catch (e) {
      event.preventDefault();
    }
  });

  // Inject Power Tools on page DOM Ready
  win.webContents.on('dom-ready', () => {
    const currentUrl = win.webContents.getURL();
    if (currentUrl.includes('whatsapp.com')) {
      injectEnhancers(win, profile.id);
    }
  });

  // Load official WhatsApp Web
  win.loadURL(WHATSAPP_WEB_URL, { userAgent: USER_AGENT });

  // Window close behavior
  win.on('close', (e) => {
    if (!isQuitting) {
      if (profile.id === '1') {
        e.preventDefault();
        win.hide();
        const { Notification } = require('electron');
        if (Notification.isSupported()) {
          new Notification({
            title: 'XenoWA',
            body: 'Akun 1 berjalan di latar belakang (system tray).',
            silent: true
          }).show();
        }
      } else {
        profileWindows.delete(profile.id);
      }
    }
  });

  return win;
}

// App Lifecycle
app.whenReady().then(async () => {
  app.setAppUserModelId('com.rk.xenowa');
  app.userAgentFallback = USER_AGENT;

  await createWindow('1');
  initTray();

  app.on('activate', () => {
    if (profileWindows.size === 0) {
      createWindow('1');
    }
  });
});

// IPC: Open Profile Window
ipcMain.handle('app:open-profile', async (event, profileId) => {
  const win = await createWindow(profileId);
  win.show();
  win.focus();
  return { success: true, profileId };
});

// IPC: Clear Cache
ipcMain.handle('app:clear-cache', async (event) => {
  try {
    const ses = event.sender.session;
    await ses.clearCache();
    await ses.clearStorageData({
      storages: ['appcache', 'cachestorage', 'shadercache']
    });
    return { success: true };
  } catch (err) {
    return { success: false, error: err.message };
  }
});

// IPC: Show Notification
ipcMain.on('app:show-notification', (event, { title, body }) => {
  const { Notification } = require('electron');
  if (Notification.isSupported()) {
    new Notification({
      title: title || 'XenoWA',
      body: body || 'Notifikasi baru diterima.',
      silent: false
    }).show();
  }
});

// Window Quit
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
