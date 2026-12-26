'use strict';

const path = require('path');
const { readJsonSafe, writeJsonAtomic } = require('./security');

const DEFAULT_BOUNDS = Object.freeze({
  width: 1260,
  height: 840,
  isMaximized: false
});

const MIN_WIDTH = 850;
const MIN_HEIGHT = 600;

/**
 * Validates saved bounds against currently connected displays so windows never open off-screen.
 */
function clampBoundsToDisplays(saved, displays) {
  const width = Math.max(MIN_WIDTH, Number(saved?.width) || DEFAULT_BOUNDS.width);
  const height = Math.max(MIN_HEIGHT, Number(saved?.height) || DEFAULT_BOUNDS.height);
  const isMaximized = Boolean(saved?.isMaximized);

  if (!Number.isFinite(saved?.x) || !Number.isFinite(saved?.y) || !Array.isArray(displays) || displays.length === 0) {
    return { width, height, isMaximized };
  }

  const x = Math.round(saved.x);
  const y = Math.round(saved.y);

  const visibleOnAnyDisplay = displays.some((display) => {
    const area = display.workArea || display.bounds;
    if (!area) return false;
    const overlapX = Math.min(x + width, area.x + area.width) - Math.max(x, area.x);
    const overlapY = Math.min(y + height, area.y + area.height) - Math.max(y, area.y);
    return overlapX >= 120 && overlapY >= 120;
  });

  if (!visibleOnAnyDisplay) {
    return { width, height, isMaximized };
  }

  return { x, y, width, height, isMaximized };
}

class WindowStateStore {
  constructor(userDataDir) {
    this.filePath = path.join(userDataDir, 'window-state.json');
    this.state = readJsonSafe(this.filePath, {});
    if (!this.state || typeof this.state !== 'object' || Array.isArray(this.state)) {
      this.state = {};
    }
    this.saveTimer = null;
  }

  getBounds(profileId, displays) {
    const saved = this.state[String(profileId)];
    return clampBoundsToDisplays(saved, displays);
  }

  removeProfile(profileId) {
    const key = String(profileId);
    if (Object.prototype.hasOwnProperty.call(this.state, key)) {
      delete this.state[key];
      this.scheduleFlush();
    }
  }

  saveWindow(profileId, win) {
    if (!win || win.isDestroyed()) return;
    const key = String(profileId);
    const isMaximized = win.isMaximized();
    const isMinimized = win.isMinimized();

    if (!isMaximized && !isMinimized) {
      const bounds = win.getBounds();
      this.state[key] = {
        x: bounds.x,
        y: bounds.y,
        width: bounds.width,
        height: bounds.height,
        isMaximized: false
      };
    } else if (this.state[key]) {
      this.state[key] = {
        ...this.state[key],
        isMaximized
      };
    } else {
      this.state[key] = {
        ...DEFAULT_BOUNDS,
        isMaximized
      };
    }

    this.scheduleFlush();
  }

  scheduleFlush() {
    if (this.saveTimer) clearTimeout(this.saveTimer);
    this.saveTimer = setTimeout(() => {
      this.flush();
    }, 300);
  }

  flush() {
    if (this.saveTimer) {
      clearTimeout(this.saveTimer);
      this.saveTimer = null;
    }
    try {
      writeJsonAtomic(this.filePath, this.state);
    } catch (err) {
      console.warn('[XenoWA] Failed to persist window state:', err.message);
    }
  }
}

module.exports = {
  WindowStateStore,
  clampBoundsToDisplays,
  DEFAULT_BOUNDS,
  MIN_WIDTH,
  MIN_HEIGHT
};
