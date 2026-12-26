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

const DEFAULT_DESKTOP_PREFS = Object.freeze({
  minimizeToTray: true,
  nativeNotifications: true,
  alwaysOnTop: false,
  launchAtLogin: false,
  hardwareAcceleration: true,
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

class ConfigStore {
  constructor(userDataDir) {
    this.filePath = path.join(userDataDir, 'desktop-config.json');
    const saved = readJsonSafe(this.filePath, {});
    this.profiles = sanitizeProfiles(saved?.profiles || DEFAULT_PROFILES);
    this.prefs = sanitizeDesktopPrefs(saved?.prefs);
    this.zoomFactors = sanitizeZoomMap(saved?.zoomFactors);
  }

  getProfiles() {
    return this.profiles.map((p) => ({ ...p }));
  }

  getProfile(profileId) {
    const safeId = sanitizeProfileId(profileId);
    const found = this.profiles.find((p) => p.id === safeId);
    if (found) return { ...found };
    const fallback = DEFAULT_PROFILES.find((p) => p.id === safeId);
    return fallback
      ? { ...fallback }
      : { id: safeId, name: `Akun ${safeId}`, partition: partitionForProfile(safeId) };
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
    return { success: true, profile: { ...profile }, profiles: this.getProfiles() };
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
      this.profiles.push(profile);
      this.profiles.sort((a, b) => Number(a.id) - Number(b.id));
    }
    this.save();
    return this.getProfiles();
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
        zoomFactors: this.zoomFactors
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
  sanitizeZoomMap
};
