'use strict';

const path = require('path');
const {
  DEFAULT_PROFILES,
  MAX_PROFILES,
  partitionForProfile,
  sanitizeProfiles,
  sanitizeProfileId,
  sanitizeProfileName,
  sanitizeZoomFactor,
  readJsonSafe,
  writeJsonAtomic
} = require('./security');
const { sanitizeProxyRule, sanitizeOpacity } = require('./system-tools');

const DEFAULT_DESKTOP_PREFS = Object.freeze({
  minimizeToTray: true,
  nativeNotifications: true,
  alwaysOnTop: false,
  launchAtLogin: false,
  hardwareAcceleration: true,
  contentProtection: false,
  globalBossKeyEnabled: false,
  windowOpacity: 1.0,
  spellcheckLanguages: ['id', 'en-US'],
  openProfilesOnStart: ['1']
});

function sanitizeDesktopPrefs(raw) {
  const input = (raw && typeof raw === 'object' && !Array.isArray(raw)) ? raw : {};
  const langs = Array.isArray(input.spellcheckLanguages)
    ? input.spellcheckLanguages.filter((l) => typeof l === 'string' && /^[a-z]{2}(-[A-Z]{2})?$/.test(l)).slice(0, 4)
    : [...DEFAULT_DESKTOP_PREFS.spellcheckLanguages];

  const startup = Array.isArray(input.openProfilesOnStart)
    ? [...new Set(input.openProfilesOnStart.map((id) => sanitizeProfileId(id)))]
    : [...DEFAULT_DESKTOP_PREFS.openProfilesOnStart];

  return {
    minimizeToTray: typeof input.minimizeToTray === 'boolean'
      ? input.minimizeToTray
      : DEFAULT_DESKTOP_PREFS.minimizeToTray,
    nativeNotifications: typeof input.nativeNotifications === 'boolean'
      ? input.nativeNotifications
      : DEFAULT_DESKTOP_PREFS.nativeNotifications,
    alwaysOnTop: typeof input.alwaysOnTop === 'boolean'
      ? input.alwaysOnTop
      : DEFAULT_DESKTOP_PREFS.alwaysOnTop,
    launchAtLogin: typeof input.launchAtLogin === 'boolean'
      ? input.launchAtLogin
      : DEFAULT_DESKTOP_PREFS.launchAtLogin,
    hardwareAcceleration: typeof input.hardwareAcceleration === 'boolean'
      ? input.hardwareAcceleration
      : DEFAULT_DESKTOP_PREFS.hardwareAcceleration,
    contentProtection: typeof input.contentProtection === 'boolean'
      ? input.contentProtection
      : DEFAULT_DESKTOP_PREFS.contentProtection,
    globalBossKeyEnabled: typeof input.globalBossKeyEnabled === 'boolean'
      ? input.globalBossKeyEnabled
      : DEFAULT_DESKTOP_PREFS.globalBossKeyEnabled,
    windowOpacity: sanitizeOpacity(input.windowOpacity, DEFAULT_DESKTOP_PREFS.windowOpacity),
    spellcheckLanguages: langs.length > 0 ? langs : [...DEFAULT_DESKTOP_PREFS.spellcheckLanguages],
    openProfilesOnStart: startup.length > 0 ? startup : ['1']
  };
}

function sanitizeZoomMap(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const out = {};
  for (const key of Object.keys(raw)) {
    const num = Number(key);
    if (!Number.isInteger(num) || num < 1 || num > MAX_PROFILES) continue;
    out[String(num)] = sanitizeZoomFactor(raw[key], 1.0);
  }
  return out;
}

function sanitizeProxyMap(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const out = {};
  for (const key of Object.keys(raw)) {
    const num = Number(key);
    if (!Number.isInteger(num) || num < 1 || num > MAX_PROFILES) continue;
    const rule = sanitizeProxyRule(raw[key]);
    if (rule) out[String(num)] = rule;
  }
  return out;
}

function sanitizeMutedMap(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const out = {};
  for (const key of Object.keys(raw)) {
    const num = Number(key);
    if (!Number.isInteger(num) || num < 1 || num > MAX_PROFILES) continue;
    if (raw[key] === true) out[String(num)] = true;
  }
  return out;
}

class ConfigStore {
  constructor(userDataDir) {
    this.filePath = path.join(userDataDir, 'desktop-config.json');
    const saved = readJsonSafe(this.filePath, {});
    this.profiles = sanitizeProfiles(saved?.profiles || DEFAULT_PROFILES);
    this.prefs = sanitizeDesktopPrefs(saved?.prefs);
    this.zoomFactors = sanitizeZoomMap(saved?.zoomFactors);
    this.proxies = sanitizeProxyMap(saved?.proxies);
    this.mutedProfiles = sanitizeMutedMap(saved?.mutedProfiles);
  }

  getProfiles() {
    return this.profiles.map((p) => ({
      ...p,
      proxy: this.proxies[p.id] || '',
      muted: Boolean(this.mutedProfiles[p.id])
    }));
  }

  getProfile(profileId) {
    const safeId = sanitizeProfileId(profileId);
    const found = this.profiles.find((p) => p.id === safeId);
    const base = found
      ? { ...found }
      : (DEFAULT_PROFILES.find((p) => p.id === safeId)
          ? { ...DEFAULT_PROFILES.find((p) => p.id === safeId) }
          : { id: safeId, name: `Akun ${safeId}`, partition: partitionForProfile(safeId) });
    return {
      ...base,
      proxy: this.proxies[safeId] || '',
      muted: Boolean(this.mutedProfiles[safeId])
    };
  }

  addProfile(name) {
    if (this.profiles.length >= MAX_PROFILES) {
      return { success: false, error: 'MAX_PROFILES', profiles: this.getProfiles() };
    }
    const usedIds = new Set(this.profiles.map((p) => Number(p.id)));
    let nextId = null;
    for (let i = 1; i <= MAX_PROFILES; i++) {
      if (!usedIds.has(i)) {
        nextId = String(i);
        break;
      }
    }
    if (!nextId) {
      return { success: false, error: 'MAX_PROFILES', profiles: this.getProfiles() };
    }

    const profile = {
      id: nextId,
      name: sanitizeProfileName(name, `Akun ${nextId}`),
      partition: partitionForProfile(nextId)
    };
    this.profiles.push(profile);
    this.profiles.sort((a, b) => Number(a.id) - Number(b.id));
    this.save();
    return { success: true, profile: this.getProfile(nextId), profiles: this.getProfiles() };
  }

  removeProfile(profileId) {
    const safeId = sanitizeProfileId(profileId);
    if (safeId === '1') {
      return { success: false, error: 'CANNOT_REMOVE_PRIMARY', profiles: this.getProfiles() };
    }
    const before = this.profiles.length;
    this.profiles = this.profiles.filter((p) => p.id !== safeId);
    if (this.profiles.length === before) {
      return { success: false, error: 'NOT_FOUND', profiles: this.getProfiles() };
    }
    delete this.zoomFactors[safeId];
    delete this.proxies[safeId];
    delete this.mutedProfiles[safeId];
    this.prefs.openProfilesOnStart = this.prefs.openProfilesOnStart.filter((id) => id !== safeId);
    if (this.prefs.openProfilesOnStart.length === 0) {
      this.prefs.openProfilesOnStart = ['1'];
    }
    this.save();
    return { success: true, removedId: safeId, profiles: this.getProfiles() };
  }

  renameProfile(profileId, newName) {
    const safeId = sanitizeProfileId(profileId);
    const existing = this.profiles.find((p) => p.id === safeId);
    if (existing) {
      existing.name = sanitizeProfileName(newName, existing.name);
    } else {
      const profile = this.getProfile(safeId);
      profile.name = sanitizeProfileName(newName, profile.name);
      this.profiles.push({ id: profile.id, name: profile.name, partition: profile.partition });
      this.profiles.sort((a, b) => Number(a.id) - Number(b.id));
    }
    this.save();
    return this.getProfiles();
  }

  setProfileProxy(profileId, rawProxy) {
    const safeId = sanitizeProfileId(profileId);
    const sanitized = sanitizeProxyRule(rawProxy);
    if (sanitized === null) {
      return { success: false, error: 'INVALID_PROXY', profiles: this.getProfiles() };
    }
    if (sanitized) this.proxies[safeId] = sanitized;
    else delete this.proxies[safeId];
    this.save();
    return { success: true, proxy: sanitized, profiles: this.getProfiles() };
  }

  getProfileProxy(profileId) {
    return this.proxies[sanitizeProfileId(profileId)] || '';
  }

  setProfileMuted(profileId, muted) {
    const safeId = sanitizeProfileId(profileId);
    if (muted) this.mutedProfiles[safeId] = true;
    else delete this.mutedProfiles[safeId];
    this.save();
    return Boolean(this.mutedProfiles[safeId]);
  }

  isProfileMuted(profileId) {
    return Boolean(this.mutedProfiles[sanitizeProfileId(profileId)]);
  }

  getZoomFactor(profileId) {
    const safeId = sanitizeProfileId(profileId);
    return sanitizeZoomFactor(this.zoomFactors[safeId], 1.0);
  }

  setZoomFactor(profileId, zoomFactor) {
    const safeId = sanitizeProfileId(profileId);
    const clamped = sanitizeZoomFactor(zoomFactor, 1.0);
    this.zoomFactors[safeId] = clamped;
    this.save();
    return clamped;
  }

  getPrefs() {
    return {
      ...this.prefs,
      spellcheckLanguages: [...this.prefs.spellcheckLanguages],
      openProfilesOnStart: [...this.prefs.openProfilesOnStart]
    };
  }

  updatePrefs(partial) {
    this.prefs = sanitizeDesktopPrefs({ ...this.prefs, ...(partial || {}) });
    this.save();
    return this.getPrefs();
  }

  save() {
    try {
      writeJsonAtomic(this.filePath, {
        profiles: this.profiles,
        prefs: this.prefs,
        zoomFactors: this.zoomFactors,
        proxies: this.proxies,
        mutedProfiles: this.mutedProfiles
      });
    } catch (err) {
      console.warn('[XenoWA] Failed to persist desktop config:', err.message);
    }
  }
}

module.exports = {
  ConfigStore,
  DEFAULT_DESKTOP_PREFS,
  sanitizeDesktopPrefs,
  sanitizeZoomMap,
  sanitizeProxyMap,
  sanitizeMutedMap
};
