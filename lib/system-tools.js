'use strict';

const fs = require('fs');
const path = require('path');

/**
 * Computes directory size recursively with safe error handling and entry limit.
 */
function getDirSizeBytes(dirPath, maxEntries = 20000) {
  let total = 0;
  let count = 0;
  let truncated = false;

  if (!dirPath || !fs.existsSync(dirPath)) {
    return { bytes: 0, files: 0, truncated: false };
  }

  const stack = [dirPath];
  while (stack.length > 0) {
    const current = stack.pop();
    let entries;
    try {
      entries = fs.readdirSync(current, { withFileTypes: true });
    } catch {
      continue;
    }

    for (const entry of entries) {
      if (count >= maxEntries) {
        truncated = true;
        return { bytes: total, files: count, truncated };
      }
      const full = path.join(current, entry.name);
      if (entry.isDirectory()) {
        stack.push(full);
      } else if (entry.isFile()) {
        count++;
        try {
          total += fs.statSync(full).size;
        } catch {
          // File vanished mid-scan
        }
      }
    }
  }

  return { bytes: total, files: count, truncated };
}

/**
 * Formats byte count into readable string (B, KB, MB, GB).
 */
function formatBytes(bytes) {
  const b = Math.max(0, Number(bytes) || 0);
  if (b < 1024) return `${b} B`;
  if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} KB`;
  if (b < 1024 * 1024 * 1024) return `${(b / (1024 * 1024)).toFixed(1)} MB`;
  return `${(b / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

/**
 * Validates per-profile proxy rules (`direct`, `http://host:port`, `https://host:port`, `socks5://host:port`).
 */
function sanitizeProxyRule(raw) {
  const value = String(raw || '').trim();
  if (!value || value.toLowerCase() === 'direct') return '';
  if (!/^(https?|socks4|socks5):\/\/[a-zA-Z0-9._-]+(:\d{1,5})?$/.test(value)) {
    return null;
  }
  const portMatch = value.match(/:(\d{1,5})$/);
  if (portMatch) {
    const port = Number(portMatch[1]);
    if (port < 1 || port > 65535) return null;
  }
  return value;
}

/**
 * Validates window opacity between 0.4 and 1.0.
 */
function sanitizeOpacity(value, fallback = 1.0) {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.round(Math.min(1.0, Math.max(0.4, num)) * 100) / 100;
}

/**
 * Strips common tracking query parameters from http/https URLs.
 */
function stripTrackingParams(rawUrl) {
  const str = String(rawUrl || '').trim();
  if (!str) return '';
  try {
    const parsed = new URL(str);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return str;
    const dropPrefixes = ['utm_', 'mc_', 'pk_', 'oly_'];
    const dropExact = new Set(['fbclid', 'gclid', 'dclid', 'msclkid', 'igsh', 'igshid', 'si', 'ref', 'ref_src', 'spm']);
    for (const key of Array.from(parsed.searchParams.keys())) {
      const lower = key.toLowerCase();
      if (dropExact.has(lower) || dropPrefixes.some((p) => lower.startsWith(p))) {
        parsed.searchParams.delete(key);
      }
    }
    return parsed.toString();
  } catch {
    return str;
  }
}

module.exports = {
  getDirSizeBytes,
  formatBytes,
  sanitizeProxyRule,
  sanitizeOpacity,
  stripTrackingParams
};
