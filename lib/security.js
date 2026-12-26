'use strict';

const fs = require('fs');
const path = require('path');

const WHATSAPP_WEB_URL = 'https://web.whatsapp.com';
const DEFAULT_PROFILES = Object.freeze([
  { id: '1', name: 'Akun 1 (Utama)', partition: 'persist:whatsapp' },
  { id: '2', name: 'Akun 2 (Bisnis)', partition: 'persist:whatsapp_p2' },
  { id: '3', name: 'Akun 3 (Tambahan)', partition: 'persist:whatsapp_p3' }
]);

const MAX_PROFILES = 6;

const ALLOWED_WHATSAPP_DOMAINS = Object.freeze([
  'whatsapp.com',
  'whatsapp.net'
]);

/**
 * Checks whether a hostname strictly matches or is a subdomain of an allowed domain.
 * Prevents substring bypasses such as `evil-whatsapp.com` or `evil.com/?whatsapp.com`.
 */
function isHostInDomains(hostname, domains) {
  if (typeof hostname !== 'string' || !hostname) return false;
  const host = hostname.toLowerCase().replace(/\.$/, '');
  return domains.some((domain) => host === domain || host.endsWith('.' + domain));
}

/**
 * Validates that a URL is HTTPS (or HTTP only if explicitly permitted) on official WhatsApp domains.
 */
function isAllowedWhatsAppUrl(rawUrl, options = {}) {
  const { allowMediaDomains = true, allowAboutBlank = false } = options;
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) return false;
  if (allowAboutBlank && rawUrl === 'about:blank') return true;

  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return false;
    const domains = allowMediaDomains
      ? ALLOWED_WHATSAPP_DOMAINS
      : ['whatsapp.com'];
    return isHostInDomains(parsed.hostname, domains);
  } catch {
    return false;
  }
}

/**
 * Validates that a URL is safe to pass to `shell.openExternal`.
 * Only allows standard http: and https: protocols.
 */
function isSafeExternalUrl(rawUrl) {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) return false;
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

/**
 * Builds a realistic desktop Chrome User-Agent matching the bundled Chromium version,
 * avoiding stale hardcoded Chrome versions.
 */
function buildUserAgent(chromeVersion, platform = process.platform) {
  const version = (typeof chromeVersion === 'string' && /^\d+(\.\d+)*$/.test(chromeVersion))
    ? chromeVersion.split('.')[0] + '.0.0.0'
    : '131.0.0.0';

  if (platform === 'darwin') {
    return `Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${version} Safari/537.36`;
  }
  if (platform === 'linux') {
    return `Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${version} Safari/537.36`;
  }
  return `Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${version} Safari/537.36`;
}

/**
 * Sanitizes a profile ID to a safe digit string within 1..MAX_PROFILES.
 */
function sanitizeProfileId(profileId) {
  const id = String(profileId || '1').trim();
  const num = Number(id);
  if (Number.isInteger(num) && num >= 1 && num <= MAX_PROFILES) {
    return String(num);
  }
  return '1';
}

/**
 * Builds partition name consistently from profile ID.
 */
function partitionForProfile(profileId) {
  const safeId = sanitizeProfileId(profileId);
  return safeId === '1' ? 'persist:whatsapp' : `persist:whatsapp_p${safeId}`;
}

/**
 * Validates and normalizes an array of profile definitions.
 */
function sanitizeProfiles(input) {
  if (!Array.isArray(input) || input.length === 0) {
    return DEFAULT_PROFILES.map((p) => ({ ...p }));
  }

  const seen = new Set();
  const result = [];

  for (const item of input) {
    if (!item || typeof item !== 'object') continue;
    const rawId = String(item.id || '').trim();
    const num = Number(rawId);
    if (!Number.isInteger(num) || num < 1 || num > MAX_PROFILES) continue;
    const id = String(num);
    if (seen.has(id)) continue;
    seen.add(id);

    const rawName = typeof item.name === 'string' ? item.name.trim() : '';
    const fallback = DEFAULT_PROFILES.find((p) => p.id === id);
    const name = (rawName || (fallback ? fallback.name : `Akun ${id}`)).slice(0, 40);

    result.push({
      id,
      name,
      partition: partitionForProfile(id)
    });
  }

  if (result.length === 0) {
    return DEFAULT_PROFILES.map((p) => ({ ...p }));
  }

  return result.sort((a, b) => Number(a.id) - Number(b.id));
}

/**
 * Validates a profile name update.
 */
function sanitizeProfileName(name, fallback = 'Akun') {
  if (typeof name !== 'string') return fallback;
  const cleaned = name.replace(/[\r\n\t<>]/g, ' ').replace(/\s+/g, ' ').trim();
  return (cleaned || fallback).slice(0, 40);
}

/**
 * Loads the application logo as a data URL without embedding huge base64 strings inside JS source.
 */
function loadLogoDataUrl(rootDir) {
  const b64Path = path.join(rootDir, 'assets', 'logo_b64.txt');
  try {
    if (fs.existsSync(b64Path)) {
      const content = fs.readFileSync(b64Path, 'utf8').trim();
      if (content.startsWith('data:image/')) {
        return content;
      }
    }
  } catch {
    // Fall through to png fallback
  }

  const pngPath = path.join(rootDir, 'assets', 'icon.png');
  try {
    if (fs.existsSync(pngPath)) {
      const buf = fs.readFileSync(pngPath);
      return `data:image/png;base64,${buf.toString('base64')}`;
    }
  } catch {
    // No icon available
  }

  return '';
}

/**
 * Atomic JSON write using temp file + rename to avoid corrupted config files on crash.
 */
function writeJsonAtomic(filePath, data) {
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  const tmpPath = `${filePath}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tmpPath, filePath);
}

/**
 * Safely reads a JSON file, returning fallback if missing or malformed.
 */
function readJsonSafe(filePath, fallback) {
  try {
    if (!fs.existsSync(filePath)) return fallback;
    const raw = fs.readFileSync(filePath, 'utf8');
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

/**
 * Validates whether a URL is safe to pass to `webContents.downloadURL`.
 * Allows https:, http:, blob:https://web.whatsapp.com, and data:image/.
 */
function isSafeDownloadUrl(rawUrl) {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) return false;
  if (rawUrl.startsWith('blob:')) {
    return isAllowedWhatsAppUrl(rawUrl.slice(5), { allowMediaDomains: true });
  }
  if (rawUrl.startsWith('data:image/')) {
    return true;
  }
  return isSafeExternalUrl(rawUrl);
}

/**
 * Checks whether an IPC sender URL belongs to an authorized WhatsApp Web frame.
 */
function isAuthorizedSenderUrl(rawUrl) {
  return isAllowedWhatsAppUrl(rawUrl, { allowMediaDomains: false });
}

/**
 * Validates zoom factor within Chromium-friendly readable bounds (0.5 .. 2.5).
 */
function sanitizeZoomFactor(value, fallback = 1.0) {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.round(Math.min(2.5, Math.max(0.5, num)) * 100) / 100;
}

module.exports = {
  WHATSAPP_WEB_URL,
  DEFAULT_PROFILES,
  MAX_PROFILES,
  ALLOWED_WHATSAPP_DOMAINS,
  isHostInDomains,
  isAllowedWhatsAppUrl,
  isSafeExternalUrl,
  isSafeDownloadUrl,
  isAuthorizedSenderUrl,
  sanitizeZoomFactor,
  buildUserAgent,
  sanitizeProfileId,
  partitionForProfile,
  sanitizeProfiles,
  sanitizeProfileName,
  loadLogoDataUrl,
  writeJsonAtomic,
  readJsonSafe
};
