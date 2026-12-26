'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const os = require('node:os');
const fs = require('node:fs');
const path = require('node:path');

const {
  isAllowedWhatsAppUrl,
  isSafeExternalUrl,
  isSafeDownloadUrl,
  isAuthorizedSenderUrl,
  sanitizeZoomFactor,
  buildUserAgent,
  sanitizeProfileId,
  sanitizeProfiles,
  sanitizeProfileName,
  loadLogoDataUrl,
  writeJsonAtomic,
  readJsonSafe
} = require('../lib/security');
const { clampBoundsToDisplays, WindowStateStore } = require('../lib/window-state');
const { ConfigStore, sanitizeDesktopPrefs } = require('../lib/config-store');
const {
  getDirSizeBytes,
  formatBytes,
  sanitizeProxyRule,
  sanitizeOpacity,
  stripTrackingParams
} = require('../lib/system-tools');

test('isAllowedWhatsAppUrl strictly enforces hostname and https protocol', () => {
  assert.equal(isAllowedWhatsAppUrl('https://web.whatsapp.com/'), true);
  assert.equal(isAllowedWhatsAppUrl('https://web.whatsapp.com/send?phone=628123456789'), true);
  assert.equal(isAllowedWhatsAppUrl('https://mmg.whatsapp.net/file.jpg', { allowMediaDomains: true }), true);
  assert.equal(isAllowedWhatsAppUrl('https://mmg.whatsapp.net/file.jpg', { allowMediaDomains: false }), false);

  // Substring and protocol bypasses MUST be rejected
  assert.equal(isAllowedWhatsAppUrl('http://web.whatsapp.com/'), false);
  assert.equal(isAllowedWhatsAppUrl('https://evil-whatsapp.com/'), false);
  assert.equal(isAllowedWhatsAppUrl('https://evil.com/?whatsapp.com'), false);
  assert.equal(isAllowedWhatsAppUrl('https://whatsapp.com.evil.org/'), false);
  assert.equal(isAllowedWhatsAppUrl('javascript:alert(1)'), false);
  assert.equal(isAllowedWhatsAppUrl('file:///C:/Windows/System32/cmd.exe'), false);
  assert.equal(isAllowedWhatsAppUrl(''), false);
  assert.equal(isAllowedWhatsAppUrl('about:blank', { allowAboutBlank: true }), true);
});

test('isSafeExternalUrl allows only http and https protocols', () => {
  assert.equal(isSafeExternalUrl('https://example.com'), true);
  assert.equal(isSafeExternalUrl('http://example.com/path'), true);
  assert.equal(isSafeExternalUrl('file:///etc/passwd'), false);
  assert.equal(isSafeExternalUrl('javascript:void(0)'), false);
  assert.equal(isSafeExternalUrl('mailto:user@example.com'), false);
  assert.equal(isSafeExternalUrl('ms-settings:privacy'), false);
});

test('buildUserAgent uses major Chromium version and platform', () => {
  const winUa = buildUserAgent('138.0.7204.10', 'win32');
  assert.match(winUa, /Windows NT 10\.0/);
  assert.match(winUa, /Chrome\/138\.0\.0\.0/);

  const macUa = buildUserAgent('140.1.2.3', 'darwin');
  assert.match(macUa, /Macintosh/);
  assert.match(macUa, /Chrome\/140\.0\.0\.0/);

  const fallbackUa = buildUserAgent('bad-version', 'linux');
  assert.match(fallbackUa, /Linux x86_64/);
  assert.match(fallbackUa, /Chrome\/131\.0\.0\.0/);
});

test('profile sanitization enforces bounds and removes duplicates', () => {
  assert.equal(sanitizeProfileId('1'), '1');
  assert.equal(sanitizeProfileId('6'), '6');
  assert.equal(sanitizeProfileId('99'), '1');
  assert.equal(sanitizeProfileId('../hack'), '1');

  assert.equal(sanitizeProfileName('  <b>Bisnis</b>\nUTAMA  '), 'b Bisnis /b UTAMA');
  assert.equal(sanitizeProfileName('  <b>Bisnis</b>  ').includes('<'), false);

  const sanitized = sanitizeProfiles([
    { id: '2', name: 'Work' },
    { id: '2', name: 'Duplicate Work' },
    { id: '9', name: 'Invalid' },
    { id: '1', name: 'Home' }
  ]);
  assert.equal(sanitized.length, 2);
  assert.equal(sanitized[0].id, '1');
  assert.equal(sanitized[0].partition, 'persist:whatsapp');
  assert.equal(sanitized[1].id, '2');
  assert.equal(sanitized[1].name, 'Work');
  assert.equal(sanitized[1].partition, 'persist:whatsapp_p2');
});

test('clampBoundsToDisplays prevents off-screen windows', () => {
  const displays = [{ workArea: { x: 0, y: 0, width: 1920, height: 1080 } }];

  const valid = clampBoundsToDisplays({ x: 100, y: 80, width: 1200, height: 800, isMaximized: false }, displays);
  assert.equal(valid.x, 100);
  assert.equal(valid.y, 80);

  const offscreen = clampBoundsToDisplays({ x: 5000, y: 5000, width: 1200, height: 800, isMaximized: true }, displays);
  assert.equal(offscreen.x, undefined);
  assert.equal(offscreen.y, undefined);
  assert.equal(offscreen.width, 1200);
  assert.equal(offscreen.isMaximized, true);

  const tooSmall = clampBoundsToDisplays({ width: 200, height: 100 }, displays);
  assert.equal(tooSmall.width, 850);
  assert.equal(tooSmall.height, 600);
});

test('ConfigStore and WindowStateStore persist safely in temp directory', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'xenowa-test-'));
  try {
    const cfg = new ConfigStore(tmpDir);
    assert.equal(cfg.getProfiles().length, 3);

    cfg.renameProfile('2', 'Sales Team');
    cfg.updatePrefs({ minimizeToTray: false, spellcheckLanguages: ['id', 'invalid!!'] });

    const reloaded = new ConfigStore(tmpDir);
    assert.equal(reloaded.getProfile('2').name, 'Sales Team');
    assert.equal(reloaded.getPrefs().minimizeToTray, false);
    assert.deepEqual(reloaded.getPrefs().spellcheckLanguages, ['id']);

    const prefs = sanitizeDesktopPrefs({ openProfilesOnStart: ['1', '1', '999'] });
    assert.deepEqual(prefs.openProfilesOnStart, ['1']);

    const jsonPath = path.join(tmpDir, 'atomic.json');
    writeJsonAtomic(jsonPath, { ok: true });
    assert.deepEqual(readJsonSafe(jsonPath, {}), { ok: true });
    assert.deepEqual(readJsonSafe(path.join(tmpDir, 'missing.json'), { fallback: 1 }), { fallback: 1 });

    const winStore = new WindowStateStore(tmpDir);
    winStore.state['1'] = { x: 10, y: 20, width: 1100, height: 700, isMaximized: false };
    winStore.flush();
    const winStore2 = new WindowStateStore(tmpDir);
    const bounds = winStore2.getBounds('1', [{ workArea: { x: 0, y: 0, width: 1920, height: 1080 } }]);
    assert.equal(bounds.width, 1100);

    winStore2.state['4'] = { x: 20, y: 30, width: 1000, height: 700, isMaximized: false };
    winStore2.removeProfile('4');
    assert.equal(winStore2.state['4'], undefined);
    winStore2.flush();
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('loadLogoDataUrl returns a valid data URL from project assets', () => {
  const root = path.resolve(__dirname, '..');
  const logo = loadLogoDataUrl(root);
  assert.ok(logo.startsWith('data:image/'));
});

test('isSafeDownloadUrl and isAuthorizedSenderUrl block unsafe URLs', () => {
  assert.equal(isSafeDownloadUrl('https://mmg.whatsapp.net/file.jpg'), true);
  assert.equal(isSafeDownloadUrl('blob:https://web.whatsapp.com/1234-5678'), true);
  assert.equal(isSafeDownloadUrl('data:image/png;base64,iVBORw0KGgo='), true);
  assert.equal(isSafeDownloadUrl('blob:https://evil.example/1234'), false);
  assert.equal(isSafeDownloadUrl('file:///C:/secret.txt'), false);
  assert.equal(isSafeDownloadUrl('javascript:alert(1)'), false);

  assert.equal(isAuthorizedSenderUrl('https://web.whatsapp.com/'), true);
  assert.equal(isAuthorizedSenderUrl('https://evil.com/'), false);
  assert.equal(isAuthorizedSenderUrl('https://mmg.whatsapp.net/x'), false);
});

test('sanitizeZoomFactor clamps zoom between 0.5 and 2.5', () => {
  assert.equal(sanitizeZoomFactor(1.234), 1.23);
  assert.equal(sanitizeZoomFactor(0.1), 0.5);
  assert.equal(sanitizeZoomFactor(9.9), 2.5);
  assert.equal(sanitizeZoomFactor('invalid', 1.1), 1.1);
});

test('ConfigStore manages adding, removing, zoom, and desktop prefs safely', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'xenowa-cfg-'));
  try {
    const cfg = new ConfigStore(tmpDir);
    assert.equal(cfg.getProfiles().length, 3);

    const added = cfg.addProfile('Support');
    assert.equal(added.success, true);
    assert.equal(added.profile.id, '4');
    assert.equal(cfg.getProfiles().length, 4);

    assert.equal(cfg.setZoomFactor('4', 1.3), 1.3);
    assert.equal(cfg.getZoomFactor('4'), 1.3);

    // Primary profile cannot be removed
    assert.equal(cfg.removeProfile('1').success, false);

    // Extra profile can be removed and cleans up zoom/startup refs
    cfg.updatePrefs({ alwaysOnTop: true, launchAtLogin: true, hardwareAcceleration: false, openProfilesOnStart: ['1', '4'] });
    const removed = cfg.removeProfile('4');
    assert.equal(removed.success, true);
    assert.equal(cfg.getProfiles().length, 3);
    assert.deepEqual(cfg.getPrefs().openProfilesOnStart, ['1']);

    const reloaded = new ConfigStore(tmpDir);
    assert.equal(reloaded.getPrefs().alwaysOnTop, true);
    assert.equal(reloaded.getPrefs().launchAtLogin, true);
    assert.equal(reloaded.getPrefs().hardwareAcceleration, false);

    // Max 6 profiles limit enforced
    cfg.addProfile('A4');
    cfg.addProfile('A5');
    cfg.addProfile('A6');
    assert.equal(cfg.addProfile('A7').success, false);
    assert.equal(cfg.addProfile('A7').error, 'MAX_PROFILES');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('system-tools helpers validate proxies, opacity, tracking params, and disk usage', () => {
  assert.equal(sanitizeProxyRule(''), '');
  assert.equal(sanitizeProxyRule('direct'), '');
  assert.equal(sanitizeProxyRule('socks5://127.0.0.1:9050'), 'socks5://127.0.0.1:9050');
  assert.equal(sanitizeProxyRule('http://proxy.example.com:8080'), 'http://proxy.example.com:8080');
  assert.equal(sanitizeProxyRule('javascript:alert(1)'), null);
  assert.equal(sanitizeProxyRule('http://bad:99999'), null);

  assert.equal(sanitizeOpacity(0.1), 0.4);
  assert.equal(sanitizeOpacity(1.5), 1.0);
  assert.equal(sanitizeOpacity(0.85), 0.85);
  assert.equal(sanitizeOpacity('bad', 0.9), 0.9);

  assert.equal(stripTrackingParams('https://example.com/?a=1&utm_source=wa&si=abc&igshid=9'), 'https://example.com/?a=1');
  assert.equal(stripTrackingParams('not-a-url'), 'not-a-url');

  assert.equal(formatBytes(0), '0 B');
  assert.equal(formatBytes(2048), '2.0 KB');
  assert.equal(formatBytes(5 * 1024 * 1024), '5.0 MB');

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'xenowa-size-'));
  try {
    fs.writeFileSync(path.join(tmpDir, 'a.bin'), Buffer.alloc(1024));
    const stat = getDirSizeBytes(tmpDir);
    assert.equal(stat.bytes, 1024);
    assert.equal(stat.files, 1);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('ConfigStore persists v3.0 proxy, mute, opacity, contentProtection, and boss key prefs', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'xenowa-v3-'));
  try {
    const cfg = new ConfigStore(tmpDir);
    cfg.addProfile('Bot');
    cfg.setProfileProxy('4', 'socks5://127.0.0.1:1080');
    cfg.setProfileMuted('4', true);
    cfg.updatePrefs({ contentProtection: true, globalBossKeyEnabled: true, windowOpacity: 0.8 });

    const reloaded = new ConfigStore(tmpDir);
    assert.equal(reloaded.getProfileProxy('4'), 'socks5://127.0.0.1:1080');
    assert.equal(reloaded.isProfileMuted('4'), true);
    assert.equal(reloaded.getPrefs().contentProtection, true);
    assert.equal(reloaded.getPrefs().globalBossKeyEnabled, true);
    assert.equal(reloaded.getPrefs().windowOpacity, 0.8);

    const prof4 = reloaded.getProfile('4');
    assert.equal(prof4.proxy, 'socks5://127.0.0.1:1080');
    assert.equal(prof4.muted, true);

    reloaded.removeProfile('4');
    assert.equal(reloaded.getProfileProxy('4'), '');
    assert.equal(reloaded.isProfileMuted('4'), false);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
