/**
 * XenoWA 2.0 - Bundled WhatsApp Web Enhancer
 * GENERATED FILE - DO NOT EDIT DIRECTLY.
 * Edit files in src/modules/ and run `npm run build`.
 */
(function () {
  'use strict';

  // --- Module: 01-core.js ---
  // ========================================================
  // Core Pure Utilities (Testable in Node & Browser)
  // ========================================================
  const DEFAULT_QUICK_REPLIES = [
    { id: '1', trigger: '/rek', text: 'Silakan transfer pembayaran ke Rekening BCA: 123-456-7890 a.n. RK' },
    { id: '2', trigger: '/alamat', text: 'Alamat workshop: Jl. Raya Utama No. 88, Jakarta Selatan 12345' },
    { id: '3', trigger: '/terimakasih', text: 'Terima kasih banyak telah menghubungi kami! Semoga harimu menyenangkan.' },
    { id: '4', trigger: '/info', text: 'Halo! Ada yang bisa kami bantu? Silakan sampaikan pertanyaan atau kebutuhan Anda.' },
    { id: '5', trigger: '/closing', text: 'Pesanan Anda telah kami catat dan segera diproses. Nomor resi pengiriman akan kami infokan secepatnya.' }
  ];

  const DEFAULT_AUTO_REPLY_RULES = [
    {
      id: '1',
      keyword: 'harga',
      matchType: 'contains',
      replyText: 'Halo! Untuk info daftar harga dan paket layanan lengkap kami silakan cek melalui katalog ini.',
      enabled: true
    },
    {
      id: '2',
      keyword: 'alamat',
      matchType: 'contains',
      replyText: 'Alamat workshop kami: Jl. Raya Utama No. 88, Jakarta Selatan. Buka setiap hari kerja pukul 09.00 - 18.00 WIB.',
      enabled: true
    },
    {
      id: '3',
      keyword: 'rekening',
      matchType: 'contains',
      replyText: 'Pembayaran dapat ditransfer ke Bank BCA No. Rek: 123-456-7890 a.n. RK.',
      enabled: true
    }
  ];

  const DEFAULT_SETTINGS = {
    // Privacy & Security
    blurContacts: false,
    blurMessages: false,
    blurMedia: false,
    pinLockEnabled: false,
    pinCode: '7777',       // Legacy fallback only; migrated to pinHash + pinSalt
    pinHash: '',
    pinSalt: '',
    idleLockMinutes: 0,    // 0 = disabled

    // Media & Utilities
    unlockViewOnce: true,
    enableQuickReplies: true,
    enableSyntaxHighlight: true,
    enableStoryDownload: true,

    // Productivity
    enhanceVoiceNotes: true,
    defaultVnSpeed: 1,
    enableChatFilters: true,
    defaultCountryCode: '62',

    // Bulk Sender
    blastMinDelay: 6,
    blastMaxDelay: 12,

    // Number Checker
    checkerDelay: 2,

    // Auto-Responder
    enableAutoResponder: false,
    autoResponderCooldown: 5,
    autoResponderIgnoreGroups: true,
    autoReplySchedule: {
      enabled: false,
      mode: 'inside', // 'inside' | 'outside'
      start: '09:00',
      end: '18:00',
      days: [1, 2, 3, 4, 5] // 0=Sun..6=Sat
    },
    autoReplyRules: DEFAULT_AUTO_REPLY_RULES,

    // Quick Replies
    quickReplies: DEFAULT_QUICK_REPLIES,

    // Local Contact Notes (CRM Mini), Blast Presets, Reminders & Direct Chat History
    contactNotes: [],
    blastPresets: [],
    reminders: [],
    recentDirectChats: []
  };

  const VALID_VN_SPEEDS = [1, 1.25, 1.5, 2, 2.5, 3];
  const VALID_MATCH_TYPES = ['contains', 'exact', 'startsWith', 'word'];
  const CONTACT_NOTE_TAGS = ['general', 'vip', 'followup', 'pending', 'paid'];
  const COUNTRY_CODE_PRESETS = [
    { code: '62', label: 'ID +62' },
    { code: '60', label: 'MY +60' },
    { code: '65', label: 'SG +65' },
    { code: '1', label: 'US +1' },
    { code: '44', label: 'UK +44' },
    { code: '91', label: 'IN +91' },
    { code: '81', label: 'JP +81' },
    { code: '61', label: 'AU +61' }
  ];
  const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

  function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  function escapeRegExp(str) {
    return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  /**
   * Escapes a CSV cell and neutralizes Excel formula injection (=, +, -, @, \t, \r).
   */
  function escapeCsvCell(value) {
    let str = value === null || value === undefined ? '' : String(value);
    if (/^[=+\-@\t\r]/.test(str)) {
      str = "'" + str;
    }
    return `"${str.replace(/"/g, '""')}"`;
  }

  /**
   * Serializes rows to UTF-8 CSV with BOM for clean Microsoft Excel display.
   */
  function csvFromRows(headers, rows) {
    const headerLine = headers.map(escapeCsvCell).join(',');
    const bodyLines = rows.map((row) => row.map(escapeCsvCell).join(','));
    return '\uFEFF' + [headerLine, ...bodyLines].join('\r\n');
  }

  /**
   * Builds a vCard 3.0 export string from contact entries.
   */
  function vcardFromContacts(contacts) {
    return contacts.map((c) => {
      const cleanName = String(c.name || c.phone || 'Contact').replace(/[\r\n;]/g, ' ').trim();
      const cleanPhone = String(c.phone || '').replace(/[^\d+]/g, '');
      const tel = cleanPhone.startsWith('+') ? cleanPhone : `+${cleanPhone}`;
      return [
        'BEGIN:VCARD',
        'VERSION:3.0',
        `FN:${cleanName}`,
        `TEL;TYPE=CELL:${tel}`,
        'END:VCARD'
      ].join('\r\n');
    }).join('\r\n');
  }

  function sanitizeFileName(name, fallback = 'export') {
    const cleaned = String(name || '')
      .replace(/[<>:"/\\|?*\x00-\x1F]/g, '_')
      .replace(/\s+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 80);
    return cleaned || fallback;
  }

  /**
   * Normalizes phone numbers consistently using a default country code (default: 62 / Indonesia).
   */
  function normalizePhone(raw, defaultCountryCode = '62') {
    const cc = String(defaultCountryCode || '62').replace(/\D/g, '') || '62';
    let digits = String(raw || '').replace(/\D/g, '');
    if (!digits) return '';

    if (digits.startsWith('00')) {
      digits = digits.slice(2);
    }
    if (digits.startsWith('0')) {
      digits = cc + digits.slice(1);
    } else if (digits.startsWith(cc + '0')) {
      // Fix common typo like 6208123...
      digits = cc + digits.slice(cc.length + 1);
    }
    return digits;
  }

  /**
   * Parses raw bulk number input into normalized unique phone numbers plus stats.
   */
  function parseNumbersInput(raw, options = {}) {
    const { defaultCountryCode = '62', deduplicate = true } = options;
    const tokens = String(raw || '')
      .split(/[\n,;|\t]+/)
      .map((s) => s.trim())
      .filter(Boolean);

    const seen = new Set();
    const numbers = [];
    let duplicatesRemoved = 0;
    let invalidCount = 0;

    for (const token of tokens) {
      const normalized = normalizePhone(token, defaultCountryCode);
      if (normalized.length < 7 || normalized.length > 16) {
        invalidCount++;
        continue;
      }
      if (deduplicate) {
        if (seen.has(normalized)) {
          duplicatesRemoved++;
          continue;
        }
        seen.add(normalized);
      }
      numbers.push(normalized);
    }

    return { numbers, duplicatesRemoved, invalidCount };
  }

  /**
   * Parses recipient lines supporting plain phones OR personalized `phone,name` / `phone|name` / `phone;name`.
   * Automatically skips CSV header rows like `phone,name` or `nomor,nama`.
   */
  function parseRecipientsInput(raw, options = {}) {
    const { defaultCountryCode = '62', deduplicate = true } = options;
    const lines = String(raw || '').split(/\r?\n/);
    const seen = new Set();
    const recipients = [];
    let duplicatesRemoved = 0;
    let invalidCount = 0;

    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line) continue;

      // Skip common CSV header lines cleanly
      if (/^(["']?(?:phone|nomor|number|no|hp|telp|nama|name)["']?\s*[,;|\t]?)+$/i.test(line)) {
        continue;
      }

      const delimMatch = line.match(/[,;|\t]/);
      let phonePart = line;
      let namePart = '';

      if (delimMatch) {
        const parts = line.split(/[,;|\t]/).map((s) => s.trim().replace(/^["']|["']$/g, ''));
        const p0Digits = parts[0].replace(/\D/g, '');
        const p1Digits = (parts[1] || '').replace(/\D/g, '');

        // Handle both `phone,name` and `name,phone` formats automatically
        if (p0Digits.length >= 7 && p0Digits.length <= 16) {
          phonePart = parts[0];
          namePart = parts[1] || '';
        } else if (p1Digits.length >= 7 && p1Digits.length <= 16) {
          phonePart = parts[1];
          namePart = parts[0] || '';
        } else {
          // Might be comma-separated plain numbers on a single line
          for (const part of parts) {
            if (!part) continue;
            const norm = normalizePhone(part, defaultCountryCode);
            if (norm.length < 7 || norm.length > 16) {
              invalidCount++;
              continue;
            }
            if (deduplicate && seen.has(norm)) {
              duplicatesRemoved++;
              continue;
            }
            seen.add(norm);
            recipients.push({ phone: norm, name: '' });
          }
          continue;
        }
      }

      const normalized = normalizePhone(phonePart, defaultCountryCode);
      if (normalized.length < 7 || normalized.length > 16) {
        invalidCount++;
        continue;
      }
      if (deduplicate && seen.has(normalized)) {
        duplicatesRemoved++;
        continue;
      }
      seen.add(normalized);
      recipients.push({ phone: normalized, name: namePart.slice(0, 80) });
    }

    return { recipients, duplicatesRemoved, invalidCount };
  }

  /**
   * Resolves spintax variations like `{Halo|Hai|{Selamat Pagi|Pagi}}` safely with an iteration cap.
   */
  function resolveSpintax(text, rng = Math.random) {
    if (!text) return '';
    const regex = /\{([^{}]+)\}/g;
    let result = String(text);
    let iterations = 0;

    while (iterations < 15 && regex.test(result)) {
      regex.lastIndex = 0;
      let changed = false;
      result = result.replace(regex, (match, choices) => {
        if (!choices.includes('|')) {
          return match; // Preserve template placeholders like {nomor} or {date}
        }
        changed = true;
        const parts = choices.split('|');
        const idx = Math.min(parts.length - 1, Math.floor(rng() * parts.length));
        return parts[idx].trim();
      });
      if (!changed) break;
      iterations++;
    }

    return result;
  }

  /**
   * Formats message templates with dynamic placeholders.
   */
  function formatTemplate(text, vars = {}, now = new Date()) {
    const locale = vars.locale === 'en' ? 'en-US' : 'id-ID';
    const dateStr = now.toLocaleDateString(locale);
    const timeStr = now.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' });
    const dayStr = now.toLocaleDateString(locale, { weekday: 'long' });
    const replacements = {
      nomor: vars.phone || '',
      number: vars.phone || '',
      nama: vars.name || '',
      name: vars.name || '',
      hari: vars.day || dayStr,
      day: vars.day || dayStr,
      tanggal: vars.date || dateStr,
      date: vars.date || dateStr,
      waktu: vars.time || timeStr,
      time: vars.time || timeStr
    };

    return String(text || '').replace(/\{(nomor|number|nama|name|hari|day|tanggal|date|waktu|time)\}/gi, (match, key) => {
      const value = replacements[key.toLowerCase()];
      return value !== undefined ? value : match;
    });
  }

  /**
   * Computes a local datetime-local input string (`YYYY-MM-DDTHH:mm`) for quick reminder presets.
   */
  function buildQuickReminderLocalValue(preset, nowMs = Date.now()) {
    const d = new Date(nowMs);
    d.setSeconds(0, 0);
    if (preset === '15m') {
      d.setMinutes(d.getMinutes() + 15);
    } else if (preset === '1h') {
      d.setHours(d.getHours() + 1);
    } else if (preset === '3h') {
      d.setHours(d.getHours() + 3);
    } else if (preset === 'tomorrow9') {
      d.setDate(d.getDate() + 1);
      d.setHours(9, 0, 0, 0);
    }
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  /**
   * Filters command palette entries by case-insensitive substring match against label or keywords.
   */
  function filterCommandItems(items, query) {
    if (!Array.isArray(items)) return [];
    const q = String(query || '').trim().toLowerCase();
    if (!q) return items;
    return items.filter((item) => {
      const hay = `${item.label || ''} ${item.keywords || ''}`.toLowerCase();
      return hay.includes(q);
    });
  }

  /**
   * Detects a trailing `/query` quick-reply command at the end of composer text.
   * Requires `/` at start of text or preceded by whitespace (ignores URLs like https://...).
   */
  function extractTrailingSlashQuery(text) {
    const str = String(text || '');
    const match = str.match(/(?:^|\s)(\/([a-zA-Z0-9_-]*))$/);
    if (!match) return null;
    return {
      token: match[1],
      query: match[2].toLowerCase(),
      startIndex: str.length - match[1].length
    };
  }

  /**
   * Replaces only the trailing `/query` token, keeping any text already typed before it.
   */
  function replaceTrailingSlashQuery(text, replacement) {
    const info = extractTrailingSlashQuery(text);
    if (!info) return String(replacement || '');
    return String(text || '').slice(0, info.startIndex) + String(replacement || '');
  }

  /**
   * Single-pass syntax highlighter tokenizer.
   * Never re-runs regex over already-generated HTML tags (fixes tag corruption bug).
   */
  function applySyntaxColoring(code) {
    const src = String(code || '');
    const tokenRegex = /(\/\/[^\n]*|\/\*[\s\S]*?\*\/|#[^\n]*)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`)|\b(const|let|var|function|return|if|else|for|while|do|switch|case|break|continue|import|export|from|default|class|extends|def|async|await|try|catch|finally|throw|new|typeof|instanceof|true|false|null|undefined|None|True|False)\b|\b(\d+(?:\.\d+)?)\b/g;

    let out = '';
    let lastIndex = 0;
    let match;

    while ((match = tokenRegex.exec(src)) !== null) {
      if (match.index > lastIndex) {
        out += escapeHtml(src.slice(lastIndex, match.index));
      }

      const [full, comment, str, keyword, number] = match;
      if (comment) {
        out += `<span class="rk-hl-comment">${escapeHtml(comment)}</span>`;
      } else if (str) {
        out += `<span class="rk-hl-string">${escapeHtml(str)}</span>`;
      } else if (keyword) {
        out += `<span class="rk-hl-keyword">${escapeHtml(keyword)}</span>`;
      } else if (number) {
        out += `<span class="rk-hl-number">${escapeHtml(number)}</span>`;
      } else {
        out += escapeHtml(full);
      }

      lastIndex = tokenRegex.lastIndex;
    }

    if (lastIndex < src.length) {
      out += escapeHtml(src.slice(lastIndex));
    }

    return out;
  }

  /**
   * Matches incoming message text against enabled auto-reply rules.
   * Supports comma-separated keywords per rule and match types: contains, exact, startsWith, word.
   */
  function matchAutoReplyRule(rawText, rules) {
    if (!rawText || !Array.isArray(rules)) return null;
    const text = String(rawText).trim().toLowerCase();
    if (!text) return null;

    for (const rule of rules) {
      if (!rule || !rule.enabled || !rule.keyword || !rule.replyText) continue;
      const keywords = String(rule.keyword)
        .split(',')
        .map((k) => k.trim().toLowerCase())
        .filter(Boolean);

      const matchType = VALID_MATCH_TYPES.includes(rule.matchType) ? rule.matchType : 'contains';

      const matched = keywords.some((kw) => {
        if (matchType === 'exact') return text === kw;
        if (matchType === 'startsWith') return text.startsWith(kw);
        if (matchType === 'word') {
          const re = new RegExp(`(^|[^\\p{L}\\p{N}])${escapeRegExp(kw)}($|[^\\p{L}\\p{N}])`, 'iu');
          return re.test(text);
        }
        return text.includes(kw);
      });

      if (matched) return rule;
    }

    return null;
  }

  function clampNumber(value, min, max, fallback) {
    const num = Number(value);
    if (!Number.isFinite(num)) return fallback;
    return Math.min(max, Math.max(min, Math.round(num)));
  }

  function sanitizeQuickReplies(list, fallback) {
    if (!Array.isArray(list)) return fallback.map((q) => ({ ...q }));
    const cleaned = [];
    for (let i = 0; i < list.length && cleaned.length < 200; i++) {
      const item = list[i];
      if (!item || typeof item !== 'object') continue;
      let trigger = typeof item.trigger === 'string' ? item.trigger.trim() : '';
      const text = typeof item.text === 'string' ? item.text.trim() : '';
      if (!trigger || !text) continue;
      if (!trigger.startsWith('/')) trigger = '/' + trigger;
      cleaned.push({
        id: typeof item.id === 'string' && item.id.trim() ? item.id.trim().slice(0, 40) : `qr_${Date.now()}_${i}`,
        trigger: trigger.slice(0, 32),
        text: text.slice(0, 4000)
      });
    }
    return cleaned;
  }

  function sanitizeAutoReplyRules(list, fallback) {
    if (!Array.isArray(list)) return fallback.map((r) => ({ ...r }));
    const cleaned = [];
    for (let i = 0; i < list.length && cleaned.length < 200; i++) {
      const rule = list[i];
      if (!rule || typeof rule !== 'object') continue;
      const keyword = typeof rule.keyword === 'string' ? rule.keyword.trim() : '';
      const replyText = typeof rule.replyText === 'string' ? rule.replyText.trim() : '';
      if (!keyword || !replyText) continue;
      const matchType = VALID_MATCH_TYPES.includes(rule.matchType) ? rule.matchType : 'contains';
      cleaned.push({
        id: typeof rule.id === 'string' && rule.id.trim() ? rule.id.trim().slice(0, 40) : `ar_${Date.now()}_${i}`,
        keyword: keyword.slice(0, 200),
        matchType,
        replyText: replyText.slice(0, 4000),
        enabled: rule.enabled !== false,
        hits: clampNumber(rule.hits, 0, 1000000, 0),
        lastTriggeredAt: typeof rule.lastTriggeredAt === 'string' && !Number.isNaN(Date.parse(rule.lastTriggeredAt))
          ? rule.lastTriggeredAt
          : ''
      });
    }
    return cleaned;
  }

  function sanitizeContactNotes(list) {
    if (!Array.isArray(list)) return [];
    const cleaned = [];
    for (let i = 0; i < list.length && cleaned.length < 500; i++) {
      const item = list[i];
      if (!item || typeof item !== 'object') continue;
      const contact = typeof item.contact === 'string' ? item.contact.trim() : '';
      const note = typeof item.note === 'string' ? item.note.trim() : '';
      if (!contact || !note) continue;
      const tag = CONTACT_NOTE_TAGS.includes(item.tag) ? item.tag : 'general';
      const updatedAt = typeof item.updatedAt === 'string' && !Number.isNaN(Date.parse(item.updatedAt))
        ? item.updatedAt
        : new Date().toISOString();
      cleaned.push({
        id: typeof item.id === 'string' && item.id.trim() ? item.id.trim().slice(0, 40) : `note_${Date.now()}_${i}`,
        contact: contact.slice(0, 100),
        phone: typeof item.phone === 'string' ? item.phone.replace(/[^\d+]/g, '').slice(0, 20) : '',
        tag,
        note: note.slice(0, 2000),
        updatedAt
      });
    }
    return cleaned;
  }

  function sanitizeRecentDirectChats(list) {
    if (!Array.isArray(list)) return [];
    const seen = new Set();
    const cleaned = [];
    for (const raw of list) {
      const digits = String(raw || '').replace(/\D/g, '');
      if (digits.length < 7 || digits.length > 16 || seen.has(digits)) continue;
      seen.add(digits);
      cleaned.push(digits);
      if (cleaned.length >= 10) break;
    }
    return cleaned;
  }

  function pushCappedEntry(list, entry, max = 100) {
    const arr = Array.isArray(list) ? list : [];
    arr.push(entry);
    while (arr.length > max) {
      arr.shift();
    }
    return arr;
  }

  function mergeByKey(existing, incoming, keyFn) {
    const map = new Map();
    for (const item of existing) {
      map.set(keyFn(item), { ...item });
    }
    for (const item of incoming) {
      map.set(keyFn(item), { ...item });
    }
    return Array.from(map.values());
  }

  function isBlockCodeElement(tagName, text) {
    const tag = String(tagName || '').toLowerCase();
    if (tag === 'pre') return true;
    return String(text || '').includes('\n');
  }

  /**
   * Validates and sanitizes settings from localStorage or JSON backup imports.
   * Strips prototype-pollution keys and enforces types & numeric ranges.
   */
  function sanitizeBlastPresets(list) {
    if (!Array.isArray(list)) return [];
    const cleaned = [];
    for (let i = 0; i < list.length && cleaned.length < 50; i++) {
      const item = list[i];
      if (!item || typeof item !== 'object') continue;
      const name = typeof item.name === 'string' ? item.name.trim() : '';
      const message = typeof item.message === 'string' ? item.message.trim() : '';
      if (!name || !message) continue;
      cleaned.push({
        id: typeof item.id === 'string' && item.id.trim() ? item.id.trim().slice(0, 40) : `bp_${Date.now()}_${i}`,
        name: name.slice(0, 60),
        message: message.slice(0, 4000)
      });
    }
    return cleaned;
  }

  function sanitizeReminders(list) {
    if (!Array.isArray(list)) return [];
    const cleaned = [];
    for (let i = 0; i < list.length && cleaned.length < 200; i++) {
      const item = list[i];
      if (!item || typeof item !== 'object') continue;
      const title = typeof item.title === 'string' ? item.title.trim() : '';
      const dueMs = Date.parse(item.dueAt);
      if (!title || Number.isNaN(dueMs)) continue;
      cleaned.push({
        id: typeof item.id === 'string' && item.id.trim() ? item.id.trim().slice(0, 40) : `rem_${Date.now()}_${i}`,
        title: title.slice(0, 120),
        phone: typeof item.phone === 'string' ? item.phone.replace(/[^\d+]/g, '').slice(0, 20) : '',
        dueAt: new Date(dueMs).toISOString(),
        fired: Boolean(item.fired)
      });
    }
    return cleaned.sort((a, b) => Date.parse(a.dueAt) - Date.parse(b.dueAt));
  }

  function getDueReminders(reminders, nowMs = Date.now()) {
    if (!Array.isArray(reminders)) return [];
    return reminders.filter((r) => r && !r.fired && Date.parse(r.dueAt) <= nowMs);
  }

  /**
   * Selects the largest visible media candidate (area width*height) preferring videos over tiny thumbnails.
   * Each candidate: { src, isVideo, width, height }.
   */
  function pickLargestMediaCandidate(candidates) {
    if (!Array.isArray(candidates) || candidates.length === 0) return null;
    const valid = candidates.filter((c) => c && typeof c.src === 'string' && c.src.trim().length > 0);
    if (valid.length === 0) return null;

    // Prefer candidates larger than typical avatar thumbnails (80x80)
    const nonAvatar = valid.filter((c) => Math.max(Number(c.width) || 0, Number(c.height) || 0) >= 120);
    const pool = nonAvatar.length > 0 ? nonAvatar : valid;

    return pool.reduce((best, cur) => {
      const bestArea = (Number(best.width) || 0) * (Number(best.height) || 0);
      const curArea = (Number(cur.width) || 0) * (Number(cur.height) || 0);
      if (cur.isVideo && !best.isVideo && curArea >= 10000) return cur;
      if (best.isVideo && !cur.isVideo && bestArea >= 10000) return best;
      return curArea > bestArea ? cur : best;
    });
  }

  function validateSettings(raw, defaults = DEFAULT_SETTINGS) {
    const base = {
      ...defaults,
      quickReplies: defaults.quickReplies.map((q) => ({ ...q })),
      autoReplyRules: defaults.autoReplyRules.map((r) => ({ ...r })),
      contactNotes: Array.isArray(defaults.contactNotes) ? defaults.contactNotes.map((n) => ({ ...n })) : [],
      blastPresets: Array.isArray(defaults.blastPresets) ? defaults.blastPresets.map((p) => ({ ...p })) : [],
      reminders: Array.isArray(defaults.reminders) ? defaults.reminders.map((r) => ({ ...r })) : [],
      recentDirectChats: Array.isArray(defaults.recentDirectChats) ? [...defaults.recentDirectChats] : []
    };

    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      return base;
    }

    const input = {};
    for (const key of Object.keys(raw)) {
      if (!FORBIDDEN_KEYS.has(key)) {
        input[key] = raw[key];
      }
    }

    const boolKeys = [
      'blurContacts', 'blurMessages', 'blurMedia', 'pinLockEnabled',
      'unlockViewOnce', 'enableQuickReplies', 'enableSyntaxHighlight',
      'enableStoryDownload', 'enhanceVoiceNotes', 'enableChatFilters',
      'enableAutoResponder', 'autoResponderIgnoreGroups'
    ];

    for (const k of boolKeys) {
      if (typeof input[k] === 'boolean') {
        base[k] = input[k];
      }
    }

    if (typeof input.pinCode === 'string' && /^\d{4}$/.test(input.pinCode)) {
      base.pinCode = input.pinCode;
    }
    if (typeof input.pinHash === 'string' && /^[a-f0-9]{64}$/i.test(input.pinHash)) {
      base.pinHash = input.pinHash.toLowerCase();
    }
    if (typeof input.pinSalt === 'string' && /^[a-f0-9]{16,64}$/i.test(input.pinSalt)) {
      base.pinSalt = input.pinSalt.toLowerCase();
    }

    base.idleLockMinutes = clampNumber(input.idleLockMinutes, 0, 240, defaults.idleLockMinutes);
    base.blastMinDelay = clampNumber(input.blastMinDelay, 2, 120, defaults.blastMinDelay);
    base.blastMaxDelay = clampNumber(input.blastMaxDelay, 3, 300, defaults.blastMaxDelay);
    if (base.blastMaxDelay < base.blastMinDelay) {
      base.blastMaxDelay = base.blastMinDelay;
    }
    base.checkerDelay = clampNumber(input.checkerDelay, 1, 30, defaults.checkerDelay);
    base.autoResponderCooldown = clampNumber(input.autoResponderCooldown, 1, 1440, defaults.autoResponderCooldown);

    if (VALID_VN_SPEEDS.includes(Number(input.defaultVnSpeed))) {
      base.defaultVnSpeed = Number(input.defaultVnSpeed);
    }

    if (typeof input.defaultCountryCode === 'string') {
      const cc = input.defaultCountryCode.replace(/\D/g, '').slice(0, 4);
      if (cc) base.defaultCountryCode = cc;
    }

    if (typeof input.autoReplySchedule === 'object' && input.autoReplySchedule) {
      base.autoReplySchedule = sanitizeAutoReplySchedule(input.autoReplySchedule);
    }
    if (Array.isArray(input.quickReplies)) {
      base.quickReplies = sanitizeQuickReplies(input.quickReplies, defaults.quickReplies);
    }
    if (Array.isArray(input.autoReplyRules)) {
      base.autoReplyRules = sanitizeAutoReplyRules(input.autoReplyRules, defaults.autoReplyRules);
    }
    if (Array.isArray(input.contactNotes)) {
      base.contactNotes = sanitizeContactNotes(input.contactNotes);
    }
    if (Array.isArray(input.blastPresets)) {
      base.blastPresets = sanitizeBlastPresets(input.blastPresets);
    }
    if (Array.isArray(input.reminders)) {
      base.reminders = sanitizeReminders(input.reminders);
    }
    if (Array.isArray(input.recentDirectChats)) {
      base.recentDirectChats = sanitizeRecentDirectChats(input.recentDirectChats);
    }

    return base;
  }

  /**
   * Applies a validated backup payload either by replacing settings or merging list collections.
   */
  function applyBackupPayload(currentSettings, rawBackupSettings, mode = 'replace', defaults = DEFAULT_SETTINGS) {
    const incoming = validateSettings(rawBackupSettings, defaults);
    if (mode !== 'merge') return incoming;

    return {
      ...currentSettings,
      quickReplies: mergeByKey(
        currentSettings.quickReplies || [],
        incoming.quickReplies || [],
        (q) => q.trigger.toLowerCase()
      ).slice(0, 200),
      autoReplyRules: mergeByKey(
        currentSettings.autoReplyRules || [],
        incoming.autoReplyRules || [],
        (r) => `${r.matchType}:${r.keyword.toLowerCase()}`
      ).slice(0, 200),
      contactNotes: mergeByKey(
        currentSettings.contactNotes || [],
        incoming.contactNotes || [],
        (n) => `${n.contact.toLowerCase()}:${n.id}`
      ).slice(0, 500),
      blastPresets: mergeByKey(
        currentSettings.blastPresets || [],
        incoming.blastPresets || [],
        (p) => p.name.toLowerCase()
      ).slice(0, 50),
      reminders: mergeByKey(
        currentSettings.reminders || [],
        incoming.reminders || [],
        (r) => `${r.title.toLowerCase()}:${r.dueAt}`
      ).slice(0, 200),
      recentDirectChats: sanitizeRecentDirectChats([
        ...(incoming.recentDirectChats || []),
        ...(currentSettings.recentDirectChats || [])
      ])
    };
  }

  /**
   * Computes SHA-256 hex digest using Web Crypto API (supported in Chromium & Node 18+).
   */
  async function sha256Hex(input) {
    const subtle = (typeof globalThis !== 'undefined' && globalThis.crypto && globalThis.crypto.subtle)
      ? globalThis.crypto.subtle
      : null;
    if (!subtle) {
      throw new Error('Web Crypto API is unavailable');
    }
    const enc = new TextEncoder();
    const buf = await subtle.digest('SHA-256', enc.encode(String(input)));
    return Array.from(new Uint8Array(buf))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }

  function generateHexSalt(byteLen = 16) {
    const cryptoObj = typeof globalThis !== 'undefined' ? globalThis.crypto : null;
    if (cryptoObj && typeof cryptoObj.getRandomValues === 'function') {
      const bytes = new Uint8Array(byteLen);
      cryptoObj.getRandomValues(bytes);
      return Array.from(bytes).map((b) => b.toString(16).padStart(2, '0')).join('');
    }
    let out = '';
    for (let i = 0; i < byteLen; i++) {
      out += Math.floor(Math.random() * 256).toString(16).padStart(2, '0');
    }
    return out;
  }

  async function createPinRecord(pin) {
    const salt = generateHexSalt(16);
    const hash = await sha256Hex(`xenowa:${salt}:${pin}`);
    return { pinHash: hash, pinSalt: salt, pinCode: '' };
  }

  async function verifyPinInput(inputPin, currentSettings) {
    const candidate = String(inputPin || '');
    if (!/^\d{4}$/.test(candidate)) return false;

    if (currentSettings.pinHash && currentSettings.pinSalt) {
      const computed = await sha256Hex(`xenowa:${currentSettings.pinSalt}:${candidate}`);
      return computed === currentSettings.pinHash;
    }

    // Legacy plaintext fallback (migrated automatically on successful verify/update)
    const legacy = currentSettings.pinCode || '7777';
    return candidate === legacy;
  }

  function sanitizeAutoReplySchedule(raw) {
    const def = { enabled: false, mode: 'inside', start: '09:00', end: '18:00', days: [1, 2, 3, 4, 5] };
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return def;
    const timeOk = (v) => typeof v === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(v);
    const days = Array.isArray(raw.days)
      ? [...new Set(raw.days.map(Number).filter((d) => Number.isInteger(d) && d >= 0 && d <= 6))].sort((a, b) => a - b)
      : def.days;
    return {
      enabled: Boolean(raw.enabled),
      mode: raw.mode === 'outside' ? 'outside' : 'inside',
      start: timeOk(raw.start) ? raw.start : def.start,
      end: timeOk(raw.end) ? raw.end : def.end,
      days: days.length > 0 ? days : def.days
    };
  }

  /**
   * Evaluates whether a given Date satisfies an auto-reply business-hours schedule.
   * Supports overnight ranges (e.g. 22:00 -> 06:00).
   */
  function isWithinBusinessHours(schedule, now = new Date()) {
    const s = sanitizeAutoReplySchedule(schedule);
    if (!s.enabled) return true;

    const day = now.getDay();
    const curMin = now.getHours() * 60 + now.getMinutes();
    const [sh, sm] = s.start.split(':').map(Number);
    const [eh, em] = s.end.split(':').map(Number);
    const startMin = sh * 60 + sm;
    const endMin = eh * 60 + em;

    let inTime = false;
    if (startMin <= endMin) {
      inTime = s.days.includes(day) && curMin >= startMin && curMin <= endMin;
    } else {
      // Overnight span
      inTime = (s.days.includes(day) && curMin >= startMin) ||
               (s.days.includes((day + 6) % 7) && curMin <= endMin);
    }

    return s.mode === 'outside' ? !inTime : inTime;
  }

  /**
   * Set operations on two raw phone number lists: diff (A-B), intersect (A∩B), union (A∪B), onlyB (B-A).
   */
  function computePhoneSetOp(listARaw, listBRaw, op = 'diff', defaultCountryCode = '62') {
    const a = new Set(parseNumbersInput(listARaw, { defaultCountryCode }).numbers);
    const b = new Set(parseNumbersInput(listBRaw, { defaultCountryCode }).numbers);
    const result = [];

    if (op === 'intersect') {
      for (const n of a) if (b.has(n)) result.push(n);
    } else if (op === 'union') {
      const u = new Set([...a, ...b]);
      for (const n of u) result.push(n);
    } else if (op === 'onlyB') {
      for (const n of b) if (!a.has(n)) result.push(n);
    } else {
      for (const n of a) if (!b.has(n)) result.push(n);
    }

    return { countA: a.size, countB: b.size, result };
  }

  /**
   * Splits a long announcement into numbered chunks without breaking words mid-token when avoidable.
   */
  function splitLongMessage(text, maxChars = 800, addPrefix = true) {
    const cleaned = String(text || '').trim();
    if (!cleaned) return [];
    const limit = clampNumber(maxChars, 100, 4000, 800);
    if (cleaned.length <= limit) return [cleaned];

    const reserve = addPrefix ? 10 : 0;
    const bodyLimit = Math.max(60, limit - reserve);
    const paragraphs = cleaned.split(/\n{2,}/);
    const chunks = [];
    let current = '';

    const flush = () => {
      if (current.trim()) {
        chunks.push(current.trim());
        current = '';
      }
    };

    for (const para of paragraphs) {
      const candidate = current ? `${current}\n\n${para}` : para;
      if (candidate.length <= bodyLimit) {
        current = candidate;
        continue;
      }
      flush();
      if (para.length <= bodyLimit) {
        current = para;
      } else {
        let remaining = para;
        while (remaining.length > bodyLimit) {
          let cut = remaining.lastIndexOf('\n', bodyLimit);
          if (cut < bodyLimit * 0.4) cut = remaining.lastIndexOf(' ', bodyLimit);
          if (cut < bodyLimit * 0.4) cut = bodyLimit;
          chunks.push(remaining.slice(0, cut).trim());
          remaining = remaining.slice(cut).trim();
        }
        current = remaining;
      }
    }
    flush();

    if (!addPrefix || chunks.length <= 1) return chunks;
    return chunks.map((chunk, i) => `(${i + 1}/${chunks.length}) ${chunk}`);
  }

  const KNOWN_TEMPLATE_VARS = new Set([
    'nomor', 'number', 'nama', 'name', 'hari', 'day', 'tanggal', 'date', 'waktu', 'time'
  ]);

  /**
   * Counts exact unique combinations produced by spintax `{a|b|c}` groups (capped safely).
   */
  function countSpintaxCombinations(text) {
    const src = String(text || '');
    const regex = /\{([^{}]+\|[^{}]+)\}/g;
    let total = 1;
    let match;
    while ((match = regex.exec(src)) !== null) {
      const choices = match[1].split('|').map((s) => s.trim()).filter(Boolean);
      const uniqueCount = Math.max(1, new Set(choices).size);
      total = Math.min(1000000, total * uniqueCount);
    }
    return total;
  }

  /**
   * Generates up to `count` distinct rendered spintax samples.
   */
  function generateSpintaxSamples(text, count = 4) {
    const maxAttempts = count * 8;
    const seen = new Set();
    const out = [];
    for (let i = 0; i < maxAttempts && out.length < count; i++) {
      const sample = resolveSpintax(text);
      if (!seen.has(sample)) {
        seen.add(sample);
        out.push(sample);
      }
    }
    return out;
  }

  /**
   * Detects `{placeholder}` tokens that are neither spintax (`|`) nor recognized variables.
   */
  function findUnknownTemplateVars(text) {
    const src = String(text || '');
    const unknown = new Set();
    const regex = /\{([^{}|]+)\}/g;
    let match;
    while ((match = regex.exec(src)) !== null) {
      const key = match[1].trim().toLowerCase();
      if (!KNOWN_TEMPLATE_VARS.has(key)) {
        unknown.add(match[0]);
      }
    }
    return Array.from(unknown);
  }

  /**
   * Deterministic local broadcast draft linter (zero AI gimmick).
   * Returns score (0..100 lower is cleaner), level, metrics, and actionable warnings.
   */
  function analyzeMessageRisk(text) {
    const src = String(text || '');
    const length = src.length;
    const letters = src.replace(/[^a-zA-Z]/g, '');
    const upperCount = (letters.match(/[A-Z]/g) || []).length;
    const capsRatio = letters.length >= 12 ? upperCount / letters.length : 0;
    const exclCount = (src.match(/[!?]{2,}/g) || []).length;
    const urlCount = (src.match(/https?:\/\/\S+/gi) || []).length;
    const openBraces = (src.match(/\{/g) || []).length;
    const closeBraces = (src.match(/\}/g) || []).length;
    const spintaxCombos = countSpintaxCombinations(src);
    const unknownVars = findUnknownTemplateVars(src);

    let score = 0;
    const warnings = [];

    if (openBraces !== closeBraces) {
      score += 25;
      warnings.push('unbalanced_braces');
    }
    if (unknownVars.length > 0) {
      score += 15;
      warnings.push('unknown_vars');
    }
    if (capsRatio > 0.45) {
      score += 25;
      warnings.push('high_caps');
    }
    if (exclCount >= 2) {
      score += 15;
      warnings.push('excessive_punct');
    }
    if (urlCount >= 3) {
      score += 20;
      warnings.push('many_links');
    }
    if (length > 1500) {
      score += 15;
      warnings.push('too_long');
    }
    if (length > 0 && spintaxCombos === 1) {
      score += 10;
      warnings.push('no_spintax');
    }

    score = Math.min(100, score);
    const level = score >= 45 ? 'high' : (score >= 20 ? 'medium' : 'low');
    return {
      score,
      level,
      length,
      capsRatio: Math.round(capsRatio * 100),
      urlCount,
      spintaxCombos,
      unknownVars,
      warnings
    };
  }

  /**
   * Real WhatsApp markdown & text transformations (no gimmicks).
   */
  function transformText(text, action) {
    const src = String(text || '');
    switch (action) {
      case 'bold': return src ? `*${src.trim()}*` : '';
      case 'italic': return src ? `_${src.trim()}_` : '';
      case 'strike': return src ? `~${src.trim()}~` : '';
      case 'mono': return src ? `\`${src.trim()}\`` : '';
      case 'codeblock': return src ? `\`\`\`\n${src.trim()}\n\`\`\`` : '';
      case 'strip':
        return src
          .replace(/```([\s\S]*?)```/g, '$1')
          .replace(/([*_~`])([^\n*_~`]+)\1/g, '$2');
      case 'upper': return src.toUpperCase();
      case 'lower': return src.toLowerCase();
      case 'title':
        return src.toLowerCase().replace(/\b([a-z])/g, (m) => m.toUpperCase());
      case 'dedup': {
        const seen = new Set();
        return src.split(/\r?\n/).filter((line) => {
          const key = line.trim();
          if (seen.has(key)) return false;
          seen.add(key);
          return true;
        }).join('\n');
      }
      case 'sort':
        return src.split(/\r?\n/).sort((a, b) => a.localeCompare(b, 'id')).join('\n');
      case 'trim':
        return src.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).join('\n');
      default:
        return src;
    }
  }

  /**
   * Strips tracking query params (`utm_*`, `fbclid`, `gclid`, `igsh`, `si`, etc.) from URLs inside text.
   */
  function cleanTrackingParamsInText(text) {
    const dropPrefixes = ['utm_', 'mc_', 'pk_', 'oly_'];
    const dropExact = new Set(['fbclid', 'gclid', 'dclid', 'msclkid', 'igsh', 'igshid', 'si', 'ref', 'ref_src', 'spm']);
    return String(text || '').replace(/https?:\/\/[^\s<>()"']+/gi, (rawUrl) => {
      try {
        const parsed = new URL(rawUrl);
        let changed = false;
        for (const key of Array.from(parsed.searchParams.keys())) {
          const lower = key.toLowerCase();
          if (dropExact.has(lower) || dropPrefixes.some((p) => lower.startsWith(p))) {
            parsed.searchParams.delete(key);
            changed = true;
          }
        }
        return changed ? parsed.toString() : rawUrl;
      } catch {
        return rawUrl;
      }
    });
  }

  /**
   * Extracts unique URLs, emails, phone numbers, and hashtags from arbitrary chat text.
   */
  function extractEntitiesFromText(text, defaultCountryCode = '62') {
    const src = String(text || '');
    const urls = [...new Set((src.match(/https?:\/\/[^\s<>()"']+/gi) || []).map((u) => u.replace(/[.,;!?]+$/, '')))];
    const emails = [...new Set((src.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g) || []))];
    const hashtags = [...new Set((src.match(/(?:^|\s)(#[a-zA-Z0-9_]{2,40})/g) || []).map((h) => h.trim()))];

    const rawPhones = src.match(/(?:\+?\d[\d\s\-().]{7,}\d)/g) || [];
    const phoneSet = new Set();
    for (const p of rawPhones) {
      const norm = normalizePhone(p, defaultCountryCode);
      if (norm.length >= 8 && norm.length <= 16) phoneSet.add(norm);
    }

    return { urls, emails, phones: Array.from(phoneSet), hashtags };
  }

  /**
   * Natural sorting helper for extracted contacts list.
   */
  function sortContacts(list, mode = 'name_asc') {
    const arr = Array.isArray(list) ? list.slice() : [];
    if (mode === 'name_desc') {
      return arr.sort((a, b) => String(b.name || '').localeCompare(String(a.name || ''), 'id'));
    }
    if (mode === 'phone_asc') {
      return arr.sort((a, b) => String(a.phone || '').localeCompare(String(b.phone || '')));
    }
    if (mode === 'role_admin') {
      return arr.sort((a, b) => {
        const ra = /admin/i.test(a.role || '') ? 0 : 1;
        const rb = /admin/i.test(b.role || '') ? 0 : 1;
        if (ra !== rb) return ra - rb;
        return String(a.name || '').localeCompare(String(b.name || ''), 'id');
      });
    }
    return arr.sort((a, b) => String(a.name || '').localeCompare(String(b.name || ''), 'id'));
  }

  /**
   * Generates a clean `https://wa.me/<phone>?text=...` click-to-chat URL.
   */
  function buildWaMeLink(rawPhone, text = '', defaultCountryCode = '62') {
    const phone = normalizePhone(rawPhone, defaultCountryCode);
    if (!phone || phone.length < 7) return '';
    const msg = String(text || '').trim();
    return msg
      ? `https://wa.me/${phone}?text=${encodeURIComponent(msg)}`
      : `https://wa.me/${phone}`;
  }

  const XenoCore = {
    DEFAULT_QUICK_REPLIES,
    DEFAULT_AUTO_REPLY_RULES,
    DEFAULT_SETTINGS,
    VALID_VN_SPEEDS,
    VALID_MATCH_TYPES,
    CONTACT_NOTE_TAGS,
    COUNTRY_CODE_PRESETS,
    escapeHtml,
    escapeRegExp,
    escapeCsvCell,
    csvFromRows,
    vcardFromContacts,
    sanitizeFileName,
    normalizePhone,
    parseNumbersInput,
    parseRecipientsInput,
    resolveSpintax,
    formatTemplate,
    buildQuickReminderLocalValue,
    filterCommandItems,
    extractTrailingSlashQuery,
    replaceTrailingSlashQuery,
    applySyntaxColoring,
    matchAutoReplyRule,
    clampNumber,
    sanitizeQuickReplies,
    sanitizeAutoReplyRules,
    sanitizeContactNotes,
    sanitizeBlastPresets,
    sanitizeReminders,
    sanitizeAutoReplySchedule,
    isWithinBusinessHours,
    computePhoneSetOp,
    splitLongMessage,
    countSpintaxCombinations,
    generateSpintaxSamples,
    findUnknownTemplateVars,
    analyzeMessageRisk,
    transformText,
    cleanTrackingParamsInText,
    extractEntitiesFromText,
    sortContacts,
    buildWaMeLink,
    getDueReminders,
    pickLargestMediaCandidate,
    sanitizeRecentDirectChats,
    pushCappedEntry,
    mergeByKey,
    isBlockCodeElement,
    validateSettings,
    applyBackupPayload,
    sha256Hex,
    createPinRecord,
    verifyPinInput
  };


  // --- Module: 02-i18n.js ---
  // ========================================================
  // Complete Bilingual I18N Dictionary (ID & EN)
  // Zero hardcoded UI strings outside this dictionary
  // ========================================================
  const I18N = {
    id: {
      title: 'Pengaturan XenoWA',
      headerBtnTooltip: 'Pengaturan XenoWA',
      close: 'Tutup',
      cancel: 'Batal',
      confirm: 'Konfirmasi',
      yes: 'Ya',
      no: 'Tidak',
      tabs: {
        general: 'Fitur',
        autotext: 'Autotext',
        notes: 'Catatan',
        tools: 'Alat',
        blast: 'Pesan Massal',
        checker: 'Cek Nomor',
        autoReply: 'Auto-Reply',
        export: 'Ekspor Kontak',
        desktop: 'Desktop'
      },
      sections: {
        directChat: 'Kirim Pesan Langsung Tanpa Simpan Nomor',
        privacySecurity: 'Privasi dan Keamanan',
        mediaTools: 'Media dan Status',
        productivity: 'Produktivitas dan Tampilan',
        backup: 'Pencadangan dan Pemulihan Setelan',
        storage: 'Penyimpanan dan Cache Memori'
      },
      directChat: {
        placeholder: 'Nomor telepon (contoh: 08123456789 atau 628123456789)',
        button: 'Buka Obrolan',
        invalidNotice: 'Masukkan nomor telepon yang valid (minimal 7 digit).',
        recentTitle: 'Riwayat terakhir:',
        clearRecent: 'Hapus',
        pasteClipboardBtn: 'Tempel Clipboard',
        noPhoneInClipboard: 'Tidak ada nomor telepon ditemukan di clipboard.'
      },
      features: {
        blurContacts: {
          title: 'Sensor Nama & Foto Kontak',
          desc: 'Menyamarkan nama dan foto profil kontak hingga kursor diarahkan ke atasnya.'
        },
        blurMessages: {
          title: 'Sensor Isi Pesan',
          desc: 'Menyamarkan teks pesan obrolan hingga kursor diarahkan ke atasnya.'
        },
        blurMedia: {
          title: 'Sensor Foto & Video',
          desc: 'Menyamarkan media gambar dan video di obrolan hingga kursor diarahkan ke atasnya.'
        },
        storyDownload: {
          title: 'Tombol Unduh Status',
          desc: 'Menampilkan tombol unduh saat membuka foto atau video status.'
        },
        viewOnce: {
          title: 'Deteksi Media Sekali Lihat',
          desc: 'Menampilkan tombol pratinjau/simpan apabila media view-once tersedia di DOM aktif. Catatan: media yang sudah kedaluwarsa atau belum dimuat server tidak dapat diakses.'
        },
        quickReplies: {
          title: 'Autotext Cepat (/)',
          desc: 'Ketik / di kolom obrolan untuk memilih template. Gunakan Panah, Tab, Enter, atau Esc.'
        },
        voiceNotes: {
          title: 'Kontrol Kecepatan & Unduh Voice Note',
          desc: 'Menambahkan tombol kecepatan putar (1x - 3x) dan unduh pada pemutar audio.'
        },
        chatFilters: {
          title: 'Bilah Filter Kategori Chat',
          desc: 'Filter cepat di atas daftar obrolan (Semua, Belum Dibaca, Grup, Pribadi) dengan jumlah live.'
        },
        syntaxHighlight: {
          title: 'Format Kode Pemrograman',
          desc: 'Mewarnai blok kode di dalam pesan obrolan serta menambahkan tombol salin kode.'
        },
        countryCode: {
          title: 'Kode Negara Default',
          desc: 'Dipakai untuk menormalisasi nomor yang diawali 0 (misalnya 62 untuk Indonesia).'
        },
        vnSpeed: {
          title: 'Kecepatan Voice Note Bawaan',
          desc: 'Kecepatan awal saat pemutar audio muncul.'
        }
      },
      security: {
        changePin: 'Ubah PIN',
        lockNow: 'Kunci Layar Sekarang',
        lockAll: 'Kunci Semua Akun',
        autoLockTitle: 'Kunci PIN Saat Memulai',
        autoLockDesc: 'Otomatis mengunci layar dengan PIN saat XenoWA dibuka.',
        idleLockTitle: 'Kunci Otomatis Saat Tidak Aktif',
        idleLockDesc: 'Mengunci layar otomatis jika tidak ada aktivitas mouse/keyboard.',
        idleDisabled: 'Nonaktif',
        idleMinutes: '{min} menit',
        pinUpdated: 'PIN Berhasil Diperbarui',
        pinUpdatedDesc: 'PIN disimpan menggunakan hash SHA-256 dengan salt acak.',
        modalTitle: 'Ubah PIN Keamanan',
        modalDesc: 'Gunakan 4 digit angka. PIN disimpan sebagai hash SHA-256. PIN bawaan adalah 7777 jika belum diubah.',
        currentPinLabel: 'PIN Saat Ini',
        currentPinPlaceholder: 'Masukkan PIN saat ini',
        newPinLabel: 'PIN Baru (4 Digit)',
        newPinPlaceholder: 'Masukkan 4 digit PIN baru',
        confirmPinLabel: 'Konfirmasi PIN Baru',
        confirmPinPlaceholder: 'Ulangi 4 digit PIN baru',
        savePinBtn: 'Simpan PIN',
        cancelBtn: 'Batal',
        errorWrongCurrent: 'PIN saat ini salah.',
        errorInvalidNew: 'PIN baru harus tepat 4 digit angka.',
        errorMismatch: 'Konfirmasi PIN baru tidak sesuai.'
      },
      autotext: {
        total: 'Total Template',
        searchPlaceholder: 'Cari shortcut atau isi pesan...',
        addNew: 'Tambah Template',
        editTitle: 'Edit Template',
        addTitle: 'Tambah Template Baru',
        triggerLabel: 'Shortcut Pemicu (awali dengan /, contoh: /rek)',
        textLabel: 'Isi Pesan Template',
        varsHint: 'Variabel didukung: {tanggal}, {waktu}',
        cancel: 'Batal',
        save: 'Simpan',
        reset: 'Reset',
        importBtn: 'Impor JSON',
        exportBtn: 'Ekspor JSON',
        resetConfirm: 'Kembalikan daftar template autotext ke setelan awal?',
        deleteConfirm: 'Hapus template autotext "{trigger}"?',
        duplicateError: 'Shortcut "{trigger}" sudah digunakan.',
        emptyNotice: 'Belum ada autotext tersimpan.',
        noMatchNotice: 'Tidak ada template yang cocok dengan pencarian.',
        editBtn: 'Edit',
        deleteBtn: 'Hapus',
        savedToast: 'Autotext Disimpan',
        deletedToast: 'Autotext Dihapus',
        resetToast: 'Autotext Direset',
        importedToast: '{count} template berhasil diimpor.',
        emptyTriggerErr: 'Shortcut pemicu tidak boleh kosong (contoh: /rek).',
        emptyTextErr: 'Isi pesan template tidak boleh kosong.'
      },
      blast: {
        guardTitle: 'Pengiriman Bertahap & Deduplikasi',
        guardDesc: 'Nomor duplikat otomatis dihapus. Gunakan jeda acak yang wajar dan patuhi kebijakan WhatsApp.',
        numbersLabel: 'Daftar Nomor Penerima',
        importFileBtn: 'Impor TXT/CSV',
        numbersCount: '{count} unik',
        duplicatesCount: '{dup} duplikat',
        invalidCount: '{inv} tidak valid',
        numbersPlaceholder: 'Satu nomor per baris atau format nomor,nama:\n08123456789, Budi Santoso\n6285712345678',
        messageLabel: 'Isi Pesan Siaran',
        messagePlaceholder: '{Halo|Hai} {nama}!\nKami ingin menginfokan pembaruan layanan hari {hari} ini.',
        spintaxHint: 'Spintax: {Halo|Hai} | Variabel: {nama}, {nomor}, {hari}, {tanggal}, {waktu}',
        previewBtn: 'Pratinjau Pesan',
        previewTitle: 'Contoh Hasil Pesan',
        minDelay: 'Jeda Min (detik)',
        maxDelay: 'Jeda Maks (detik)',
        statusReady: 'Status: Siap',
        statusSending: 'Status: Mengirim',
        statusPaused: 'Status: Dijeda',
        statusStopped: 'Status: Dihentikan',
        statusFinished: 'Status: Selesai',
        statSent: 'Terkirim',
        statFailed: 'Gagal',
        statRemaining: 'Sisa',
        startBtn: 'Mulai Pengiriman',
        pauseBtn: 'Jeda',
        resumeBtn: 'Lanjutkan',
        stopBtn: 'Hentikan',
        clearLogBtn: 'Bersihkan Log',
        exportReportBtn: 'Unduh Laporan CSV',
        stopConfirm: 'Hentikan proses pengiriman pesan massal?',
        readyLog: 'Sistem siap untuk pengiriman.',
        startLog: 'Memulai pengiriman ke {count} kontak unik...',
        sentLog: '[{current}/{total}] Terkirim ke +{phone}',
        failLog: '[{current}/{total}] Gagal ke +{phone}: {error}',
        delayLog: 'Menunggu {sec} detik...',
        abortLog: 'Pengiriman dihentikan oleh pengguna.',
        finishLog: 'Selesai. Terkirim: {sent}, Gagal: {failed}.',
        emptyNumbersAlert: 'Masukkan minimal satu nomor telepon yang valid.',
        emptyMessageAlert: 'Isi pesan siaran tidak boleh kosong.',
        errNotRegistered: 'Nomor tidak terdaftar di WhatsApp',
        errInputTimeout: 'Kolom input chat tidak merespons',
        errNavigationWarning: 'Navigasi langsung ke URL WhatsApp dapat memuat ulang halaman. Untuk menjaga kestabilan, buka obrolan manual jika terjadi reload.',
        presetsLabel: 'Preset Pesan Siaran',
        presetNamePlaceholder: 'Nama preset...',
        savePresetBtn: 'Simpan Preset',
        loadPresetPlaceholder: 'Pilih preset tersimpan...',
        deletePresetBtn: 'Hapus Preset',
        presetSavedToast: 'Preset pesan siaran disimpan.',
        presetDeletedToast: 'Preset pesan siaran dihapus.',
        presetEmptyErr: 'Isi nama preset dan isi pesan terlebih dahulu.',
        alreadyRunningToast: 'Proses pengiriman sedang berjalan.',
        analyzeBtn: 'Analisis Risiko & Spintax',
        riskLow: 'Risiko Rendah',
        riskMedium: 'Risiko Sedang',
        riskHigh: 'Risiko Tinggi',
        riskSummary: 'Skor {score}/100 • {combos} variasi spintax • {len} karakter • {caps}% huruf besar • {urls} tautan',
        riskWarnings: {
          unbalanced_braces: 'Kurung kurawal spintax tidak seimbang',
          unknown_vars: 'Variabel tidak dikenal: {vars}',
          high_caps: 'Terlalu banyak huruf kapital (>45%)',
          excessive_punct: 'Tanda baca berulang berlebihan (!! / ??)',
          many_links: 'Banyak tautan dalam satu pesan (≥3)',
          too_long: 'Pesan sangat panjang (>1500 karakter)',
          no_spintax: 'Belum memakai variasi spintax {a|b}'
        },
        samplesTitle: 'Contoh Variasi Spintax:'
      },
      checker: {
        title: 'Pemeriksa Nomor WhatsApp',
        desc: 'Memisahkan hasil secara jujur menjadi Valid, Tidak Terdaftar, dan Timeout/Tidak Diketahui.',
        inputLabel: 'Daftar Nomor untuk Diperiksa',
        importFileBtn: 'Impor TXT/CSV',
        inputPlaceholder: 'Satu nomor per baris:\n08123456789\n6281298765432',
        delayLabel: 'Jeda Pemeriksaan (detik)',
        startBtn: 'Mulai Pemeriksaan',
        pauseBtn: 'Jeda',
        resumeBtn: 'Lanjutkan',
        stopBtn: 'Hentikan',
        statusReady: 'Status: Siap',
        statusChecking: 'Status: Memeriksa',
        statusPaused: 'Status: Dijeda',
        statusStopped: 'Status: Dihentikan',
        statusFinished: 'Status: Selesai',
        validLabel: 'Terdaftar (Valid)',
        invalidLabel: 'Tidak Terdaftar',
        unknownLabel: 'Timeout / Tidak Pasti',
        copyValidBtn: 'Salin Valid',
        copyInvalidBtn: 'Salin Invalid',
        exportCsvBtn: 'Ekspor CSV',
        sendToBlastBtn: 'Ke Pesan Massal',
        emptyAlert: 'Masukkan minimal satu nomor telepon yang valid.',
        copiedToast: '{count} nomor disalin ke papan klip.',
        sentToBlastToast: '{count} nomor valid dipindahkan ke Pesan Massal.',
        startLog: 'Memeriksa {count} nomor unik...',
        stopLog: 'Pemeriksaan dihentikan oleh pengguna.',
        validLog: '[{current}/{total}] +{phone} - Terdaftar (Valid)',
        invalidLog: '[{current}/{total}] +{phone} - Tidak Terdaftar',
        unknownLog: '[{current}/{total}] +{phone} - Timeout / Tidak pasti'
      },
      autoReply: {
        title: 'Penjawab Otomatis Pesan Masuk',
        desc: 'Membalas pesan baru yang masuk di obrolan aktif berdasarkan aturan kata kunci. Otomatis mengabaikan riwayat lama dan berhenti saat Pesan Massal/Cek Nomor berjalan.',
        enableSwitch: 'Aktifkan Penjawab Otomatis',
        ignoreGroupsTitle: 'Abaikan Obrolan Grup',
        ignoreGroupsDesc: 'Hanya membalas otomatis pada obrolan pribadi agar tidak mengganggu grup.',
        cooldownLabel: 'Cooldown per Kontak (Menit)',
        cooldownDesc: 'Aturan yang sama tidak dikirim ulang ke kontak yang sama dalam rentang ini.',
        addNewTitle: 'Tambah / Edit Aturan Balasan',
        keywordLabel: 'Kata Kunci (pisahkan koma untuk beberapa kata)',
        keywordPlaceholder: 'Contoh: harga, list harga, katalog',
        matchTypeLabel: 'Tipe Pencocokan',
        matchContains: 'Mengandung',
        matchExact: 'Persis Sama',
        matchStartsWith: 'Diawali Dengan',
        matchWord: 'Kata Utuh',
        replyTextLabel: 'Isi Pesan Balasan',
        replyPlaceholder: 'Ketik balasan otomatis...',
        saveRuleBtn: 'Simpan Aturan',
        activeRulesTitle: 'Daftar Aturan Aktif',
        testTitle: 'Simulator Uji Aturan (Tanpa Kirim Pesan)',
        testPlaceholder: 'Ketik contoh pesan masuk untuk diuji...',
        testBtn: 'Uji',
        testNoMatch: 'Tidak ada aturan aktif yang cocok.',
        testMatched: 'Cocok dengan "{keyword}" ({type}) → "{reply}"',
        emptyNotice: 'Belum ada aturan auto-reply tersimpan.',
        deleteConfirm: 'Hapus aturan auto-reply "{keyword}"?',
        toastSaved: 'Aturan auto-reply disimpan.',
        toastDeleted: 'Aturan auto-reply dihapus.',
        toastSent: 'Auto-reply terkirim untuk kata kunci: ',
        validationErr: 'Kata kunci dan isi balasan tidak boleh kosong.',
        hitsLabel: '{count}× terpakai',
        skipDraftToast: 'Auto-reply dilewati karena ada draf yang belum terkirim.',
        scheduleTitle: 'Jadwal Jam Aktif Auto-Reply',
        scheduleEnable: 'Aktifkan Pembatasan Jam',
        scheduleInside: 'Hanya saat jam kerja',
        scheduleOutside: 'Hanya di luar jam kerja (After-Hours)',
        scheduleStart: 'Mulai',
        scheduleEnd: 'Selesai',
        scheduleDays: ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab']
      },
      export: {
        groupTitle: 'Ekspor Anggota Grup Aktif',
        groupDesc: 'Ekstrak nomor & nama yang terlihat di drawer info grup yang sedang terbuka.',
        fetchGroupBtn: 'Ambil Anggota Grup Aktif',
        fetchGroupLoading: 'Mengekstrak anggota...',
        chatTitle: 'Ekspor Kontak Daftar Obrolan',
        chatDesc: 'Ekstrak nomor telepon dari item obrolan yang sedang dimuat di panel kiri.',
        fetchChatsBtn: 'Ambil Daftar Kontak Obrolan',
        fetchChatsLoading: 'Mengekstrak kontak...',
        resultsTitle: 'Hasil Ekstraksi Kontak',
        countLabel: '{count} Kontak',
        searchPlaceholder: 'Filter nama atau nomor...',
        sortLabel: 'Urutkan',
        sortNameAsc: 'Nama (A-Z)',
        sortNameDesc: 'Nama (Z-A)',
        sortPhoneAsc: 'Nomor',
        sortAdminFirst: 'Admin Dulu',
        tableColName: 'Nama / Kontak',
        tableColPhone: 'Nomor Telepon',
        tableColRole: 'Status',
        roleMember: 'Anggota',
        roleAdmin: 'Admin',
        roleContact: 'Kontak',
        unnamed: 'Tanpa Nama',
        downloadCsvBtn: 'CSV (Excel)',
        downloadTxtBtn: 'TXT',
        downloadVcfBtn: 'vCard (.vcf)',
        copyBtn: 'Salin Nomor',
        sendToBlastBtn: 'Ke Pesan Massal',
        sendToCheckerBtn: 'Ke Cek Nomor',
        noGroupOpenAlert: 'Buka salah satu obrolan grup terlebih dahulu.',
        noMembersFound: 'Tidak ada nomor peserta ditemukan. Pastikan panel Info Grup sedang terbuka dan daftar anggota sudah dimuat.',
        noChatsFound: 'Tidak ada nomor telepon terdeteksi di panel obrolan.',
        membersFoundToast: '{count} kontak berhasil diekstrak.',
        transferredToast: '{count} nomor dipindahkan ke tab {tab}.',
        copiedToast: '{count} nomor disalin ke papan klip.',
        fetchErrorPrefix: 'Gagal mengekstrak: '
      },
      tools: {
        title: 'Utilitas Power-User (Lokal)',
        setOpTitle: 'Kalkulator Himpunan Daftar Nomor',
        setOpDesc: 'Bandingkan dua daftar nomor untuk menghapus kontak yang sudah pernah dikirim, mencari irisan, atau menggabungkan daftar unik.',
        listALabel: 'Daftar A',
        listBLabel: 'Daftar B',
        opDiff: 'A − B (Hanya di A)',
        opIntersect: 'A ∩ B (Ada di Keduanya)',
        opUnion: 'A ∪ B (Gabung Unik)',
        opOnlyB: 'B − A (Hanya di B)',
        runSetOpBtn: 'Hitung',
        setOpSummary: 'A: {a} • B: {b} • Hasil: {r}',
        sendToBlastBtn: 'Ke Pesan Massal',
        copyResultBtn: 'Salin Hasil',
        formatterTitle: 'Transformer Teks & Pembersih Tautan',
        formatterDesc: 'Format teks WhatsApp, rapikan baris, atau hapus parameter pelacak URL (utm_*, fbclid, gclid, igsh, si).',
        formatterPlaceholder: 'Tempel teks atau URL di sini...',
        applyToComposerBtn: 'Masukkan ke Chat Aktif',
        cleanLinksBtn: 'Bersihkan Tautan',
        splitBtn: 'Pecah Pesan Panjang',
        splitMaxLabel: 'Maks karakter/bagian',
        splitterTitle: 'Pemecah Pesan Panjang',
        extractorTitle: 'Ekstraktor Entitas & Statistik Chat Aktif',
        extractorDesc: 'Ambil URL, email, nomor telepon, hashtag, dan statistik pesan dari obrolan yang sedang terlihat di DOM #main.',
        scanChatBtn: 'Pindai Chat Aktif',
        statsMessages: 'Pesan',
        statsInOut: 'Masuk / Keluar',
        statsWords: 'Kata',
        statsMedia: 'Media',
        urlsLabel: 'Tautan',
        phonesLabel: 'Nomor Telepon',
        emailsLabel: 'Email',
        hashtagsLabel: 'Hashtag',
        sendPhonesToCheckerBtn: 'Kirim Nomor ke Cek Nomor',
        waMeTitle: 'Pembuat Tautan wa.me Click-to-Chat',
        waMePhonePlaceholder: 'Nomor (contoh: 08123456789)',
        waMeTextPlaceholder: 'Teks pembuka opsional...',
        waMeGenBtn: 'Buat Tautan',
        copiedToast: 'Disalin ke papan klip.',
        insertedToast: 'Teks dimasukkan ke kolom chat.',
        noComposerToast: 'Buka salah satu obrolan terlebih dahulu.'
      },
      snapshots: {
        title: 'Riwayat Snapshot Otomatis (Rollback)',
        desc: '5 cadangan terakhir tersimpan otomatis sebelum pemulihan atau reset.',
        restoreBtn: 'Rollback',
        emptyNotice: 'Belum ada snapshot tersimpan.',
        restoreToast: 'Snapshot berhasil dipulihkan.'
      },
      notes: {
        title: 'Catatan Kontak Lokal',
        desc: 'Simpan catatan kecil, status tindak lanjut, atau label pelanggan secara lokal di perangkat Anda.',
        total: 'Total Catatan',
        searchPlaceholder: 'Cari nama, nomor, atau isi catatan...',
        filterAll: 'Semua Label',
        useActiveChatBtn: 'Ambil Chat Aktif',
        noActiveChatToast: 'Buka salah satu obrolan terlebih dahulu.',
        contactLabel: 'Nama Kontak / Grup',
        contactPlaceholder: 'Mis. Budi Santoso',
        phoneLabel: 'Nomor (Opsional)',
        phonePlaceholder: 'Mis. 628123456789',
        tagLabel: 'Label',
        noteLabel: 'Isi Catatan',
        notePlaceholder: 'Tulis catatan tindak lanjut, preferensi, atau riwayat singkat...',
        saveBtn: 'Simpan Catatan',
        exportCsvBtn: 'Ekspor CSV',
        emptyNotice: 'Belum ada catatan kontak tersimpan.',
        noMatchNotice: 'Tidak ada catatan yang sesuai filter.',
        validationErr: 'Nama kontak dan isi catatan tidak boleh kosong.',
        savedToast: 'Catatan kontak disimpan.',
        deletedToast: 'Catatan kontak dihapus.',
        deleteConfirm: 'Hapus catatan untuk "{contact}"?',
        tags: {
          general: 'Umum',
          vip: 'VIP',
          followup: 'Follow Up',
          pending: 'Menunggu',
          paid: 'Lunas'
        },
        remindersTitle: 'Pengingat Lokal Desktop',
        remindersDesc: 'Pengingat memicu notifikasi desktop saat aplikasi XenoWA aktif (bukan penjadwalan server otomatis).',
        reminderTitlePlaceholder: 'Judul pengingat (mis. Follow up invoice)...',
        reminderPhonePlaceholder: 'Nomor opsional (mis. 628123...)',
        reminderAddBtn: 'Tambah Pengingat',
        reminderEmpty: 'Belum ada pengingat aktif.',
        reminderFiredBadge: 'Selesai',
        reminderPendingBadge: 'Aktif',
        reminderOpenChatBtn: 'Buka Chat',
        reminderValidationErr: 'Isi judul dan waktu pengingat yang valid.',
        reminderSavedToast: 'Pengingat lokal ditambahkan.',
        reminderDueTitle: 'Pengingat XenoWA',
        quickIn15m: '+15m',
        quickIn1h: '+1j',
        quickIn3h: '+3j',
        quickTomorrow: 'Besok 09:00'
      },
      progressPill: {
        blastLabel: 'Pesan Massal',
        checkerLabel: 'Cek Nomor',
        pausedLabel: 'Dijeda',
        openBtn: 'Buka',
        stopBtn: 'Hentikan'
      },
      desktop: {
        title: 'Pengaturan Desktop & Profil',
        minimizeToTrayTitle: 'Minimalkan ke System Tray',
        minimizeToTrayDesc: 'Saat menutup jendela Akun 1, aplikasi tetap berjalan di latar belakang.',
        nativeNotificationsTitle: 'Notifikasi Native Desktop',
        nativeNotificationsDesc: 'Tampilkan notifikasi sistem untuk unduhan selesai dan info aplikasi.',
        alwaysOnTopTitle: 'Selalu di Atas (Always on Top)',
        alwaysOnTopDesc: 'Menjaga jendela XenoWA tetap berada di atas jendela lain.',
        launchAtLoginTitle: 'Jalankan Otomatis Saat Login',
        launchAtLoginDesc: 'Membuka XenoWA secara otomatis ketika komputer dinyalakan.',
        hwAccelTitle: 'Akselerasi Perangkat Keras (GPU)',
        hwAccelDesc: 'Matikan jika tampilan berkedip/hitam pada GPU tertentu. Berlaku setelah restart.',
        zoomTitle: 'Skala Tampilan (Zoom)',
        zoomDesc: 'Shortcut cepat: Ctrl + (+), Ctrl + (-), dan Ctrl + 0.',
        zoomReset: 'Reset 100%',
        spellcheckTitle: 'Bahasa Koreksi Ejaan',
        spellcheckDesc: 'Digunakan oleh menu klik kanan saat mengetik di WhatsApp Web.',
        profilesTitle: 'Manajemen Profil Akun',
        profilesDesc: 'Tambah (maks. 6), ubah nama, atau hapus profil tambahan. Perubahan tersinkron ke judul & menu tray.',
        addProfilePlaceholder: 'Nama profil baru...',
        addProfileBtn: 'Tambah Akun',
        addProfileSuccess: 'Profil baru ditambahkan.',
        addProfileMaxErr: 'Batas maksimal 6 profil telah tercapai.',
        removeBtn: 'Hapus',
        removeConfirm: 'Hapus profil "{name}" dari daftar? Jendela yang terbuka akan ditutup.',
        removedToast: 'Profil dihapus.',
        renamePlaceholder: 'Nama akun...',
        saveBtn: 'Simpan',
        openBtn: 'Buka',
        renameSaved: 'Nama profil diperbarui.',
        openDataBtn: 'Buka Folder Data',
        startupLabel: 'Saat Mulai',
        resetSessionBtn: 'Reset Sesi',
        resetSessionConfirm: 'Reset sesi login untuk "{name}"? Anda perlu scan ulang QR WhatsApp.',
        resetSessionToast: 'Sesi profil direset.',
        resetAllSettingsBtn: 'Reset Semua Setelan XenoWA',
        resetAllSettingsConfirm: 'Kembalikan seluruh setelan, autotext, catatan, dan aturan XenoWA ke bawaan? Sesi login WhatsApp tidak akan terhapus.',
        resetAllSettingsToast: 'Seluruh setelan XenoWA dikembalikan ke bawaan.',
        shortcutsTitle: 'Shortcut Keyboard',
        shortcutSettings: 'Ctrl + Shift + S — Buka Pengaturan XenoWA',
        shortcutPalette: 'Ctrl + Shift + K — Command Palette Cepat',
        shortcutLock: 'Ctrl + Shift + L — Kunci Layar PIN',
        shortcutBlur: 'Ctrl + Shift + B — Toggle Sensor Privasi',
        shortcutZen: 'Ctrl + Shift + Z — Mode Fokus (Sembunyikan Sidebar)',
        shortcutBossKey: 'Ctrl + Alt + W — Boss Key Global (Sembunyikan/Tampilkan Semua)',
        shortcutZoom: 'Ctrl + (+/-/0) — Atur Zoom Jendela',
        contentProtectionTitle: 'Proteksi Tangkapan Layar (Anti-Screenshot)',
        contentProtectionDesc: 'Menggunakan OS Content Protection agar jendela tidak tampil pada screenshot atau screen-share.',
        bossKeyTitle: 'Global Boss Key (Ctrl + Alt + W)',
        bossKeyDesc: 'Pintasan sistem global untuk menyembunyikan atau menampilkan kembali semua jendela XenoWA seketika.',
        opacityTitle: 'Transparansi Jendela',
        opacityDesc: 'Atur tingkat keburaman jendela (40%–100%) agar nyaman saat bekerja berdampingan.',
        proxyLabel: 'Proxy',
        proxyPlaceholder: 'direct atau socks5://127.0.0.1:9050',
        proxySaveBtn: 'Set Proxy',
        proxyInvalidErr: 'Format proxy tidak valid. Gunakan "direct" atau http/https/socks4/socks5://host:port.',
        proxySavedToast: 'Proxy profil diperbarui.',
        muteBtn: 'Bisukan',
        unmuteBtn: 'Aktifkan Suara',
        storageTitle: 'Penggunaan Disk per Profil',
        storageDesc: 'Ukuran folder partisi sesi & cache masing-masing akun di disk.',
        storageRefreshBtn: 'Hitung Ulang',
        saveDiagFileBtn: 'Simpan Laporan Diagnostik (.txt)',
        diagSavedToast: 'Laporan diagnostik disimpan.',
        diagnosticsTitle: 'Diagnostik Selector DOM',
        diagnosticsDesc: 'Periksa langsung apakah selector WhatsApp Web yang dipakai XenoWA terdeteksi di sesi aktif ini.',
        runDiagnosticsBtn: 'Jalankan Diagnostik',
        copyDiagnosticsBtn: 'Salin Laporan',
        diagOk: 'OK',
        diagMissing: 'Tidak terlihat',
        diagCopied: 'Laporan diagnostik disalin.',
        aboutTitle: 'Informasi Aplikasi',
        versionLabel: 'Versi XenoWA',
        electronLabel: 'Electron',
        chromeLabel: 'Chromium',
        nodeLabel: 'Node.js',
        profileLabel: 'Profil Aktif',
        restartNotice: 'Pengaturan desktop tersimpan.'
      },
      backup: {
        title: 'Pencadangan dan Pemulihan Setelan',
        desc: 'Simpan atau pulihkan setelan, autotext, catatan kontak, dan aturan auto-reply dalam format JSON tervalidasi.',
        backupBtn: 'Cadangkan (JSON)',
        restoreBtn: 'Pulihkan (Ganti Semua)',
        mergeBtn: 'Gabungkan Cadangan',
        backupToast: 'Berkas cadangan JSON berhasil diunduh.',
        restoreToast: 'Setelan berhasil dipulihkan dan divalidasi.',
        mergeToast: 'Cadangan berhasil digabungkan ke data saat ini.',
        restoreError: 'Berkas JSON cadangan tidak valid atau rusak.'
      },
      storage: {
        title: 'Pembersih Cache',
        desc: 'Kosongkan cache media dan shader tanpa menghapus sesi login WhatsApp Anda.',
        clearBtn: 'Bersihkan Cache Sekarang',
        clearing: 'Membersihkan...',
        clearToast: 'Cache aplikasi berhasil dibersihkan.',
        clearError: 'Gagal membersihkan cache.'
      },
      lock: {
        title: 'XenoWA Terkunci',
        subtitle: 'Masukkan 4 digit PIN keamanan',
        error: 'PIN salah. Sisa percobaan: {left}.',
        lockedOut: 'Terlalu banyak percobaan salah. Tunggu {sec} detik.',
        clearKey: 'C',
        okKey: 'OK'
      },
      vo: {
        replayBtn: 'Media Sekali Lihat',
        modalTitle: 'Pratinjau Media Sekali Lihat',
        saveBtn: 'Unduh Media',
        closeBtn: 'Tutup',
        unavailableNotice: 'Media view-once tidak tersedia di DOM saat ini (belum dimuat atau sudah dibatasi server WhatsApp).'
      },
      story: {
        downloadBtnTitle: 'Unduh Status',
        downloadStarted: 'Mengunduh media status...',
        downloadError: 'Gagal mengunduh media status (URL tidak tersedia atau diblokir).'
      },
      voiceNote: {
        downloadTitle: 'Unduh Voice Note',
        speedTitle: 'Ubah kecepatan putar Voice Note',
        downloadError: 'Sumber audio voice note tidak ditemukan.'
      },
      codeBlock: {
        copy: 'Salin',
        copied: 'Disalin'
      },
      download: {
        completed: 'Unduhan selesai',
        failed: 'Unduhan gagal',
        showInFolder: 'Buka Folder'
      },
      profiles: {
        switchTitle: 'Pilih Profil Akun WhatsApp',
        pillLabel: 'Akun',
        openSettings: 'Pengaturan XenoWA',
        commandPalette: 'Command Palette',
        lockNow: 'Kunci Layar'
      },
      modal: {
        lockTooltip: 'Kunci Layar (Ctrl+Shift+L)',
        zenToggle: 'Mode Fokus (Ctrl+Shift+Z)',
        autoReplyOn: 'Auto-Reply Aktif',
        autoReplyOff: 'Auto-Reply Nonaktif',
        diagnosticsLink: 'Diagnostik'
      },
      commandPalette: {
        placeholder: 'Cari tab, profil, atau aksi cepat...',
        empty: 'Tidak ada perintah yang cocok.',
        toggleBlur: 'Toggle Sensor Privasi',
        toggleZen: 'Toggle Mode Fokus (Sembunyikan Sidebar)',
        pasteClipboardPhone: 'Buka Chat dari Nomor di Clipboard',
        openDirect: 'Buka Chat Langsung',
        runDiagnostics: 'Jalankan Diagnostik DOM'
      },
      filters: {
        all: 'Semua',
        unread: 'Belum Dibaca',
        groups: 'Grup',
        personal: 'Pribadi'
      }
    },
    en: {
      title: 'XenoWA Settings',
      headerBtnTooltip: 'XenoWA Settings',
      close: 'Close',
      cancel: 'Cancel',
      confirm: 'Confirm',
      yes: 'Yes',
      no: 'No',
      tabs: {
        general: 'Features',
        autotext: 'Autotext',
        notes: 'Notes',
        tools: 'Tools',
        blast: 'Bulk Sender',
        checker: 'Check Numbers',
        autoReply: 'Auto-Reply',
        export: 'Export',
        desktop: 'Desktop'
      },
      sections: {
        directChat: 'Direct Chat Without Saving Contact',
        privacySecurity: 'Privacy and Security',
        mediaTools: 'Media and Status',
        productivity: 'Productivity and Appearance',
        backup: 'Backup and Restore Config',
        storage: 'Storage and Memory Cache'
      },
      directChat: {
        placeholder: 'Phone number (e.g. 08123456789 or 628123456789)',
        button: 'Open Chat',
        invalidNotice: 'Enter a valid phone number (at least 7 digits).',
        recentTitle: 'Recent:',
        clearRecent: 'Clear',
        pasteClipboardBtn: 'Paste Clipboard',
        noPhoneInClipboard: 'No phone number detected in clipboard.'
      },
      features: {
        blurContacts: {
          title: 'Blur Contact Names & Avatars',
          desc: 'Blurs contact names and profile pictures until hovered over.'
        },
        blurMessages: {
          title: 'Blur Chat Messages',
          desc: 'Blurs message text bubbles until hovered over.'
        },
        blurMedia: {
          title: 'Blur Photos & Videos',
          desc: 'Blurs image and video media in chats until hovered over.'
        },
        storyDownload: {
          title: 'Status Download Button',
          desc: 'Shows a download button when viewing a photo or video status.'
        },
        viewOnce: {
          title: 'View-Once Media Detector',
          desc: 'Shows a preview/save button when view-once media is present in the active DOM. Note: media expired or withheld by WhatsApp servers cannot be retrieved.'
        },
        quickReplies: {
          title: 'Quick Replies Autotext (/)',
          desc: 'Type / in the chat composer to pick a template. Supports Arrows, Tab, Enter, and Esc.'
        },
        voiceNotes: {
          title: 'Voice Note Speed & Download',
          desc: 'Adds playback speed controls (1x - 3x) and a download button to audio players.'
        },
        chatFilters: {
          title: 'Chat Category Filter Bar',
          desc: 'Quick filter bar above chat list (All, Unread, Groups, Personal) with live counts.'
        },
        syntaxHighlight: {
          title: 'Code Syntax Highlighter',
          desc: 'Highlights code blocks inside chat messages and adds a copy button.'
        },
        countryCode: {
          title: 'Default Country Code',
          desc: 'Used to normalize phone numbers starting with 0 (e.g. 62 for Indonesia).'
        },
        vnSpeed: {
          title: 'Default Voice Note Speed',
          desc: 'Initial playback speed applied when audio players appear.'
        }
      },
      security: {
        changePin: 'Change PIN',
        lockNow: 'Lock Screen Now',
        lockAll: 'Lock All Accounts',
        autoLockTitle: 'PIN Lock on Startup',
        autoLockDesc: 'Automatically require PIN verification when XenoWA starts.',
        idleLockTitle: 'Auto-Lock on Idle',
        idleLockDesc: 'Locks the screen automatically after mouse/keyboard inactivity.',
        idleDisabled: 'Disabled',
        idleMinutes: '{min} minutes',
        pinUpdated: 'PIN Successfully Updated',
        pinUpdatedDesc: 'PIN is stored as a salted SHA-256 hash.',
        modalTitle: 'Change Security PIN',
        modalDesc: 'Use 4 digits. Stored as a salted SHA-256 hash. Default PIN is 7777 if unchanged.',
        currentPinLabel: 'Current PIN',
        currentPinPlaceholder: 'Enter current PIN',
        newPinLabel: 'New PIN (4 Digits)',
        newPinPlaceholder: 'Enter 4-digit new PIN',
        confirmPinLabel: 'Confirm New PIN',
        confirmPinPlaceholder: 'Re-enter 4-digit new PIN',
        savePinBtn: 'Save PIN',
        cancelBtn: 'Cancel',
        errorWrongCurrent: 'Current PIN is incorrect.',
        errorInvalidNew: 'New PIN must be exactly 4 digits.',
        errorMismatch: 'PIN confirmation does not match.'
      },
      autotext: {
        total: 'Total Templates',
        searchPlaceholder: 'Search shortcut or message text...',
        addNew: 'Add Template',
        editTitle: 'Edit Template',
        addTitle: 'Add New Template',
        triggerLabel: 'Trigger Shortcut (starts with /, e.g. /info)',
        textLabel: 'Message Template Content',
        varsHint: 'Supported variables: {date}, {time}',
        cancel: 'Cancel',
        save: 'Save',
        reset: 'Reset',
        importBtn: 'Import JSON',
        exportBtn: 'Export JSON',
        resetConfirm: 'Reset autotext list to default templates?',
        deleteConfirm: 'Delete autotext template "{trigger}"?',
        duplicateError: 'Shortcut "{trigger}" already exists.',
        emptyNotice: 'No autotext templates saved yet.',
        noMatchNotice: 'No templates match your search.',
        editBtn: 'Edit',
        deleteBtn: 'Delete',
        savedToast: 'Autotext Saved',
        deletedToast: 'Autotext Deleted',
        resetToast: 'Autotext Reset',
        importedToast: '{count} templates imported.',
        emptyTriggerErr: 'Trigger shortcut cannot be empty (e.g. /info).',
        emptyTextErr: 'Template message content cannot be empty.'
      },
      blast: {
        guardTitle: 'Sequential Dispatch & Deduplication',
        guardDesc: 'Duplicate numbers are removed automatically. Use reasonable random delays and follow WhatsApp policies.',
        numbersLabel: 'Recipient Numbers',
        importFileBtn: 'Import TXT/CSV',
        numbersCount: '{count} unique',
        duplicatesCount: '{dup} duplicates',
        invalidCount: '{inv} invalid',
        numbersPlaceholder: 'One number per line or phone,name format:\n08123456789, John Doe\n6285712345678',
        messageLabel: 'Broadcast Message',
        messagePlaceholder: '{Hello|Hi} {name}!\nHere is our update for this {day}.',
        spintaxHint: 'Spintax: {Hello|Hi} | Variables: {name}, {number}, {day}, {date}, {time}',
        previewBtn: 'Preview Message',
        previewTitle: 'Rendered Sample',
        minDelay: 'Min Delay (sec)',
        maxDelay: 'Max Delay (sec)',
        statusReady: 'Status: Ready',
        statusSending: 'Status: Sending',
        statusPaused: 'Status: Paused',
        statusStopped: 'Status: Stopped',
        statusFinished: 'Status: Finished',
        statSent: 'Sent',
        statFailed: 'Failed',
        statRemaining: 'Left',
        startBtn: 'Start Sending',
        pauseBtn: 'Pause',
        resumeBtn: 'Resume',
        stopBtn: 'Stop',
        clearLogBtn: 'Clear Log',
        exportReportBtn: 'Download CSV Report',
        stopConfirm: 'Stop the bulk message process?',
        readyLog: 'System ready for dispatch.',
        startLog: 'Starting dispatch to {count} unique recipients...',
        sentLog: '[{current}/{total}] Sent to +{phone}',
        failLog: '[{current}/{total}] Failed to +{phone}: {error}',
        delayLog: 'Waiting {sec} seconds...',
        abortLog: 'Dispatch stopped by user.',
        finishLog: 'Finished. Sent: {sent}, Failed: {failed}.',
        emptyNumbersAlert: 'Enter at least one valid phone number.',
        emptyMessageAlert: 'Broadcast message cannot be empty.',
        errNotRegistered: 'Number not registered on WhatsApp',
        errInputTimeout: 'Chat input box timed out',
        errNavigationWarning: 'Navigating directly to a WhatsApp URL may reload the page. Open chats manually if a reload occurs.',
        presetsLabel: 'Message Presets',
        presetNamePlaceholder: 'Preset name...',
        savePresetBtn: 'Save Preset',
        loadPresetPlaceholder: 'Load saved preset...',
        deletePresetBtn: 'Delete Preset',
        presetSavedToast: 'Broadcast preset saved.',
        presetDeletedToast: 'Broadcast preset deleted.',
        presetEmptyErr: 'Enter both a preset name and message first.',
        alreadyRunningToast: 'A broadcast job is already running.',
        analyzeBtn: 'Analyze Risk & Spintax',
        riskLow: 'Low Risk',
        riskMedium: 'Medium Risk',
        riskHigh: 'High Risk',
        riskSummary: 'Score {score}/100 • {combos} spintax variants • {len} chars • {caps}% caps • {urls} links',
        riskWarnings: {
          unbalanced_braces: 'Unbalanced spintax curly braces',
          unknown_vars: 'Unknown template variables: {vars}',
          high_caps: 'Too many uppercase letters (>45%)',
          excessive_punct: 'Excessive repeated punctuation (!! / ??)',
          many_links: 'Many links in a single message (≥3)',
          too_long: 'Very long message (>1500 chars)',
          no_spintax: 'No spintax variation {a|b} used'
        },
        samplesTitle: 'Sample Spintax Variants:'
      },
      checker: {
        title: 'WhatsApp Number Checker',
        desc: 'Honestly classifies results into Valid, Unregistered, and Timeout/Unknown.',
        inputLabel: 'Numbers to Verify',
        importFileBtn: 'Import TXT/CSV',
        inputPlaceholder: 'One number per line:\n08123456789\n6281298765432',
        delayLabel: 'Check Interval (sec)',
        startBtn: 'Start Check',
        pauseBtn: 'Pause',
        resumeBtn: 'Resume',
        stopBtn: 'Stop',
        statusReady: 'Status: Ready',
        statusChecking: 'Status: Checking',
        statusPaused: 'Status: Paused',
        statusStopped: 'Status: Stopped',
        statusFinished: 'Status: Finished',
        validLabel: 'Registered (Valid)',
        invalidLabel: 'Not Registered',
        unknownLabel: 'Timeout / Unknown',
        copyValidBtn: 'Copy Valid',
        copyInvalidBtn: 'Copy Invalid',
        exportCsvBtn: 'Export CSV',
        sendToBlastBtn: 'To Bulk Sender',
        emptyAlert: 'Enter at least one valid phone number.',
        copiedToast: '{count} numbers copied to clipboard.',
        sentToBlastToast: '{count} valid numbers transferred to Bulk Sender.',
        startLog: 'Checking {count} unique numbers...',
        stopLog: 'Verification stopped by user.',
        validLog: '[{current}/{total}] +{phone} - Registered (Valid)',
        invalidLog: '[{current}/{total}] +{phone} - Not Registered',
        unknownLog: '[{current}/{total}] +{phone} - Timeout / Unknown'
      },
      autoReply: {
        title: 'Keyword Auto-Responder',
        desc: 'Automatically replies to new incoming messages in the active chat based on keyword rules. Ignores chat history and pauses during Bulk Sender/Checker runs.',
        enableSwitch: 'Enable Auto-Responder',
        ignoreGroupsTitle: 'Ignore Group Chats',
        ignoreGroupsDesc: 'Only auto-reply in personal chats to avoid spamming groups.',
        cooldownLabel: 'Cooldown per Contact (Minutes)',
        cooldownDesc: 'The same rule will not fire again for the same contact within this window.',
        addNewTitle: 'Add / Edit Reply Rule',
        keywordLabel: 'Keywords (comma-separated for multiple)',
        keywordPlaceholder: 'e.g. price, catalog, address',
        matchTypeLabel: 'Match Type',
        matchContains: 'Contains',
        matchExact: 'Exact Match',
        matchStartsWith: 'Starts With',
        matchWord: 'Whole Word',
        replyTextLabel: 'Automated Reply Text',
        replyPlaceholder: 'Type automated response...',
        saveRuleBtn: 'Save Rule',
        activeRulesTitle: 'Active Rules',
        testTitle: 'Rule Simulator (No Message Sent)',
        testPlaceholder: 'Type a sample incoming message to test...',
        testBtn: 'Test',
        testNoMatch: 'No active rule matched.',
        testMatched: 'Matched "{keyword}" ({type}) → "{reply}"',
        emptyNotice: 'No auto-reply rules configured yet.',
        deleteConfirm: 'Delete auto-reply rule "{keyword}"?',
        toastSaved: 'Auto-reply rule saved.',
        toastDeleted: 'Auto-reply rule deleted.',
        toastSent: 'Auto-reply sent for keyword: ',
        validationErr: 'Keyword and reply text cannot be empty.',
        hitsLabel: '{count}× triggered',
        skipDraftToast: 'Auto-reply skipped to protect your unsent draft.',
        scheduleTitle: 'Auto-Reply Business-Hours Schedule',
        scheduleEnable: 'Enable Time Window',
        scheduleInside: 'Only during business hours',
        scheduleOutside: 'Only outside business hours (After-Hours)',
        scheduleStart: 'Start',
        scheduleEnd: 'End',
        scheduleDays: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
      },
      export: {
        groupTitle: 'Export Active Group Members',
        groupDesc: 'Extracts visible member names and phone numbers from the open group info drawer.',
        fetchGroupBtn: 'Fetch Active Group Members',
        fetchGroupLoading: 'Extracting members...',
        chatTitle: 'Export Chat List Contacts',
        chatDesc: 'Extracts phone numbers from chat items currently loaded in the sidebar.',
        fetchChatsBtn: 'Fetch Chat List Contacts',
        fetchChatsLoading: 'Extracting contacts...',
        resultsTitle: 'Extracted Contacts',
        countLabel: '{count} Contacts',
        searchPlaceholder: 'Filter name or number...',
        sortLabel: 'Sort',
        sortNameAsc: 'Name (A-Z)',
        sortNameDesc: 'Name (Z-A)',
        sortPhoneAsc: 'Phone',
        sortAdminFirst: 'Admins First',
        tableColName: 'Name / Contact',
        tableColPhone: 'Phone Number',
        tableColRole: 'Role',
        roleMember: 'Member',
        roleAdmin: 'Admin',
        roleContact: 'Contact',
        unnamed: 'Unnamed',
        downloadCsvBtn: 'CSV (Excel)',
        downloadTxtBtn: 'TXT',
        downloadVcfBtn: 'vCard (.vcf)',
        copyBtn: 'Copy Numbers',
        sendToBlastBtn: 'To Bulk Sender',
        sendToCheckerBtn: 'To Checker',
        noGroupOpenAlert: 'Open a WhatsApp group chat first.',
        noMembersFound: 'No participant phone numbers found. Make sure the Group Info drawer is open and loaded.',
        noChatsFound: 'No phone numbers detected in the chat panel.',
        membersFoundToast: '{count} contacts extracted.',
        transferredToast: '{count} numbers transferred to {tab} tab.',
        copiedToast: '{count} numbers copied to clipboard.',
        fetchErrorPrefix: 'Extraction failed: '
      },
      tools: {
        title: 'Local Power-User Utilities',
        setOpTitle: 'Phone List Set Calculator',
        setOpDesc: 'Compare two phone lists to subtract already-sent contacts, find overlaps, or merge unique lists.',
        listALabel: 'List A',
        listBLabel: 'List B',
        opDiff: 'A − B (Only in A)',
        opIntersect: 'A ∩ B (In Both)',
        opUnion: 'A ∪ B (Unique Union)',
        opOnlyB: 'B − A (Only in B)',
        runSetOpBtn: 'Compute',
        setOpSummary: 'A: {a} • B: {b} • Result: {r}',
        sendToBlastBtn: 'To Bulk Sender',
        copyResultBtn: 'Copy Result',
        formatterTitle: 'Text Transformer & URL Tracking Cleaner',
        formatterDesc: 'Apply WhatsApp formatting, clean lines, or strip tracking query params (utm_*, fbclid, gclid, igsh, si).',
        formatterPlaceholder: 'Paste text or URLs here...',
        applyToComposerBtn: 'Insert into Active Chat',
        cleanLinksBtn: 'Clean Links',
        splitBtn: 'Split Long Message',
        splitMaxLabel: 'Max chars/part',
        splitterTitle: 'Long Message Splitter',
        extractorTitle: 'Active Chat Entity Extractor & Stats',
        extractorDesc: 'Extract URLs, emails, phone numbers, hashtags, and message counts from the visible #main DOM.',
        scanChatBtn: 'Scan Active Chat',
        statsMessages: 'Messages',
        statsInOut: 'In / Out',
        statsWords: 'Words',
        statsMedia: 'Media',
        urlsLabel: 'Links',
        phonesLabel: 'Phone Numbers',
        emailsLabel: 'Emails',
        hashtagsLabel: 'Hashtags',
        sendPhonesToCheckerBtn: 'Send Numbers to Checker',
        waMeTitle: 'wa.me Click-to-Chat Link Builder',
        waMePhonePlaceholder: 'Phone (e.g. 08123456789)',
        waMeTextPlaceholder: 'Optional pre-filled text...',
        waMeGenBtn: 'Build Link',
        copiedToast: 'Copied to clipboard.',
        insertedToast: 'Text inserted into active composer.',
        noComposerToast: 'Open a chat first.'
      },
      snapshots: {
        title: 'Automatic Snapshot History (Rollback)',
        desc: 'Last 5 snapshots saved automatically before restore or reset.',
        restoreBtn: 'Rollback',
        emptyNotice: 'No snapshots saved yet.',
        restoreToast: 'Snapshot restored.'
      },
      notes: {
        title: 'Local Contact Notes',
        desc: 'Store short follow-up notes, context, or customer tags locally on this device.',
        total: 'Total Notes',
        searchPlaceholder: 'Search contact name, phone, or note text...',
        filterAll: 'All Tags',
        useActiveChatBtn: 'Use Active Chat',
        noActiveChatToast: 'Open a chat first.',
        contactLabel: 'Contact / Group Name',
        contactPlaceholder: 'e.g. John Doe',
        phoneLabel: 'Phone (Optional)',
        phonePlaceholder: 'e.g. 628123456789',
        tagLabel: 'Tag',
        noteLabel: 'Note',
        notePlaceholder: 'Write follow-up notes, preferences, or quick context...',
        saveBtn: 'Save Note',
        exportCsvBtn: 'Export CSV',
        emptyNotice: 'No contact notes saved yet.',
        noMatchNotice: 'No notes match your filter.',
        validationErr: 'Contact name and note text cannot be empty.',
        savedToast: 'Contact note saved.',
        deletedToast: 'Contact note deleted.',
        deleteConfirm: 'Delete note for "{contact}"?',
        tags: {
          general: 'General',
          vip: 'VIP',
          followup: 'Follow Up',
          pending: 'Pending',
          paid: 'Paid'
        },
        remindersTitle: 'Local Desktop Reminders',
        remindersDesc: 'Reminders trigger desktop notifications while XenoWA is running (not server-side auto-sending).',
        reminderTitlePlaceholder: 'Reminder title (e.g. Follow up invoice)...',
        reminderPhonePlaceholder: 'Optional phone (e.g. 628123...)',
        reminderAddBtn: 'Add Reminder',
        reminderEmpty: 'No reminders scheduled.',
        reminderFiredBadge: 'Done',
        reminderPendingBadge: 'Active',
        reminderOpenChatBtn: 'Open Chat',
        reminderValidationErr: 'Enter a valid title and date/time.',
        reminderSavedToast: 'Local reminder added.',
        reminderDueTitle: 'XenoWA Reminder',
        quickIn15m: '+15m',
        quickIn1h: '+1h',
        quickIn3h: '+3h',
        quickTomorrow: 'Tomorrow 09:00'
      },
      progressPill: {
        blastLabel: 'Bulk Sender',
        checkerLabel: 'Check Numbers',
        pausedLabel: 'Paused',
        openBtn: 'Open',
        stopBtn: 'Stop'
      },
      desktop: {
        title: 'Desktop & Profile Settings',
        minimizeToTrayTitle: 'Minimize to System Tray',
        minimizeToTrayDesc: 'When closing Account 1 window, keep running in the background.',
        nativeNotificationsTitle: 'Native Desktop Notifications',
        nativeNotificationsDesc: 'Show system notifications for finished downloads and app status.',
        alwaysOnTopTitle: 'Always on Top',
        alwaysOnTopDesc: 'Keep XenoWA windows pinned above other applications.',
        launchAtLoginTitle: 'Launch at System Login',
        launchAtLoginDesc: 'Automatically start XenoWA when signing in to your computer.',
        hwAccelTitle: 'Hardware Acceleration (GPU)',
        hwAccelDesc: 'Disable if flickering/black screens occur on specific GPUs. Applies after restart.',
        zoomTitle: 'Display Scale (Zoom)',
        zoomDesc: 'Shortcuts: Ctrl + (+), Ctrl + (-), and Ctrl + 0.',
        zoomReset: 'Reset 100%',
        spellcheckTitle: 'Spellcheck Languages',
        spellcheckDesc: 'Used by the native right-click context menu while typing.',
        profilesTitle: 'Account Profile Management',
        profilesDesc: 'Add (max 6), rename, or remove extra profiles. Changes sync immediately to title & tray menu.',
        addProfilePlaceholder: 'New profile name...',
        addProfileBtn: 'Add Account',
        addProfileSuccess: 'New profile added.',
        addProfileMaxErr: 'Maximum limit of 6 profiles reached.',
        removeBtn: 'Remove',
        removeConfirm: 'Remove profile "{name}"? Its open window will be closed.',
        removedToast: 'Profile removed.',
        renamePlaceholder: 'Account name...',
        saveBtn: 'Save',
        openBtn: 'Open',
        renameSaved: 'Profile name updated.',
        openDataBtn: 'Open Data Folder',
        startupLabel: 'On Startup',
        resetSessionBtn: 'Reset Session',
        resetSessionConfirm: 'Reset login session for "{name}"? You will need to re-scan the WhatsApp QR code.',
        resetSessionToast: 'Profile session reset.',
        resetAllSettingsBtn: 'Reset All XenoWA Settings',
        resetAllSettingsConfirm: 'Reset all XenoWA settings, autotext, notes, and rules to defaults? Your WhatsApp login session stays intact.',
        resetAllSettingsToast: 'All XenoWA settings reset to defaults.',
        shortcutsTitle: 'Keyboard Shortcuts',
        shortcutSettings: 'Ctrl + Shift + S — Open XenoWA Settings',
        shortcutPalette: 'Ctrl + Shift + K — Quick Command Palette',
        shortcutLock: 'Ctrl + Shift + L — Lock Screen PIN',
        shortcutBlur: 'Ctrl + Shift + B — Toggle Privacy Blur',
        shortcutZen: 'Ctrl + Shift + Z — Focus / Zen Mode (Hide Sidebar)',
        shortcutBossKey: 'Ctrl + Alt + W — Global Boss Key (Hide/Show All)',
        shortcutZoom: 'Ctrl + (+/-/0) — Adjust Window Zoom',
        contentProtectionTitle: 'Screen-Capture Protection (Anti-Screenshot)',
        contentProtectionDesc: 'Enables OS Content Protection so windows stay hidden from screenshots and screen-sharing.',
        bossKeyTitle: 'Global Boss Key (Ctrl + Alt + W)',
        bossKeyDesc: 'System-wide shortcut to instantly hide or restore all XenoWA windows.',
        opacityTitle: 'Window Opacity',
        opacityDesc: 'Adjust window translucency (40%–100%) for side-by-side multitasking.',
        proxyLabel: 'Proxy',
        proxyPlaceholder: 'direct or socks5://127.0.0.1:9050',
        proxySaveBtn: 'Set Proxy',
        proxyInvalidErr: 'Invalid proxy format. Use "direct" or http/https/socks4/socks5://host:port.',
        proxySavedToast: 'Profile proxy updated.',
        muteBtn: 'Mute',
        unmuteBtn: 'Unmute',
        storageTitle: 'Per-Profile Disk Usage',
        storageDesc: 'Disk size of each account session & cache partition folder.',
        storageRefreshBtn: 'Recalculate',
        saveDiagFileBtn: 'Save Diagnostics Report (.txt)',
        diagSavedToast: 'Diagnostics report saved.',
        diagnosticsTitle: 'DOM Selector Diagnostics',
        diagnosticsDesc: 'Inspect in real time whether WhatsApp Web selectors used by XenoWA are visible in the current session.',
        runDiagnosticsBtn: 'Run Diagnostics',
        copyDiagnosticsBtn: 'Copy Report',
        diagOk: 'OK',
        diagMissing: 'Not visible',
        diagCopied: 'Diagnostics report copied.',
        aboutTitle: 'Application Information',
        versionLabel: 'XenoWA Version',
        electronLabel: 'Electron',
        chromeLabel: 'Chromium',
        nodeLabel: 'Node.js',
        profileLabel: 'Active Profile',
        restartNotice: 'Desktop settings saved.'
      },
      backup: {
        title: 'Backup and Restore Settings',
        desc: 'Export or import settings, autotext, contact notes, and auto-reply rules as validated JSON.',
        backupBtn: 'Backup (JSON)',
        restoreBtn: 'Restore (Replace All)',
        mergeBtn: 'Merge Backup',
        backupToast: 'JSON backup file downloaded.',
        restoreToast: 'Settings restored and validated.',
        mergeToast: 'Backup merged into existing data.',
        restoreError: 'Invalid or corrupted JSON backup file.'
      },
      storage: {
        title: 'Cache Cleaner',
        desc: 'Clear media and shader caches without signing out of WhatsApp.',
        clearBtn: 'Clear Cache Now',
        clearing: 'Clearing...',
        clearToast: 'Application cache cleared.',
        clearError: 'Failed to clear cache.'
      },
      lock: {
        title: 'XenoWA Locked',
        subtitle: 'Enter 4-digit security PIN',
        error: 'Incorrect PIN. Attempts left: {left}.',
        lockedOut: 'Too many failed attempts. Wait {sec} seconds.',
        clearKey: 'C',
        okKey: 'OK'
      },
      vo: {
        replayBtn: 'View Once Media',
        modalTitle: 'View Once Preview',
        saveBtn: 'Download Media',
        closeBtn: 'Close',
        unavailableNotice: 'View-once media is not currently available in the DOM (not loaded yet or restricted by WhatsApp servers).'
      },
      story: {
        downloadBtnTitle: 'Download Status',
        downloadStarted: 'Downloading status media...',
        downloadError: 'Failed to download status media (URL unavailable or blocked).'
      },
      voiceNote: {
        downloadTitle: 'Download Voice Note',
        speedTitle: 'Change Voice Note playback speed',
        downloadError: 'Voice note audio source not found.'
      },
      codeBlock: {
        copy: 'Copy',
        copied: 'Copied'
      },
      download: {
        completed: 'Download completed',
        failed: 'Download failed',
        showInFolder: 'Show Folder'
      },
      profiles: {
        switchTitle: 'Select WhatsApp Account Profile',
        pillLabel: 'Account',
        openSettings: 'XenoWA Settings',
        commandPalette: 'Command Palette',
        lockNow: 'Lock Screen'
      },
      modal: {
        lockTooltip: 'Lock Screen (Ctrl+Shift+L)',
        zenToggle: 'Focus Mode (Ctrl+Shift+Z)',
        autoReplyOn: 'Auto-Reply On',
        autoReplyOff: 'Auto-Reply Off',
        diagnosticsLink: 'Diagnostics'
      },
      commandPalette: {
        placeholder: 'Search tabs, profiles, or quick actions...',
        empty: 'No matching commands.',
        toggleBlur: 'Toggle Privacy Blur',
        toggleZen: 'Toggle Focus Mode (Hide Sidebar)',
        pasteClipboardPhone: 'Open Chat from Clipboard Phone',
        openDirect: 'Open Direct Chat',
        runDiagnostics: 'Run DOM Diagnostics'
      },
      filters: {
        all: 'All',
        unread: 'Unread',
        groups: 'Groups',
        personal: 'Personal'
      }
    }
  };


  // --- Module: 03-state-and-ui-helpers.js ---
  // ========================================================
  // State, Theme Sync, Toast & Styled Dialog Helpers
  // ========================================================
  const STATE_KEY = 'xenowa_settings';
  const LANG_KEY = 'xenowa_language';
  const SNAPSHOTS_KEY = 'xenowa_snapshots';
  const MAX_SNAPSHOTS = 5;

  const BOOTSTRAP = window.__XENOWA_BOOTSTRAP || {};
  const LOGO_SRC = BOOTSTRAP.logoDataUrl || '';

  let currentProfiles = Array.isArray(BOOTSTRAP.profiles) && BOOTSTRAP.profiles.length > 0
    ? BOOTSTRAP.profiles
    : [
        { id: '1', name: 'Akun 1 (Utama)' },
        { id: '2', name: 'Akun 2 (Bisnis)' },
        { id: '3', name: 'Akun 3 (Tambahan)' }
      ];

  let currentLang = (() => {
    try {
      const saved = localStorage.getItem(LANG_KEY);
      return saved === 'en' ? 'en' : 'id';
    } catch {
      return 'id';
    }
  })();

  let settings = loadSettings();
  let isLocked = false;
  let activeChatFilter = 'all';

  // Engine runtime state (re-attachable across modal open/close)
  let isBlastRunning = false;
  let isBlastPaused = false;
  let shouldAbortBlast = false;
  let lastBlastReport = [];
  let blastJobState = {
    sent: 0,
    failed: 0,
    done: 0,
    total: 0,
    statusText: '',
    logs: [],
    numbersText: '',
    messageText: ''
  };

  let isCheckerRunning = false;
  let isCheckerPaused = false;
  let shouldAbortChecker = false;
  let validNumbersList = [];
  let invalidNumbersList = [];
  let unknownNumbersList = [];
  let checkerJobState = {
    done: 0,
    total: 0,
    statusText: '',
    logs: [],
    inputText: ''
  };

  // Active DOM refresh callback for floating progress pill on modal close
  let activePillRefresher = null;

  let exportedContactsList = [];
  let activeExportSearch = '';

  let autoReplyCooldownMap = new Map();
  let lastActiveChatTitle = '';
  let chatSwitchGraceUntil = 0;
  let lastAppliedFavicon = false;
  let currentZoomFactor = Number(BOOTSTRAP.zoomFactor) || 1.0;

  function getActiveProfileId() {
    return String(window.__XENOWA_PROFILE_ID || BOOTSTRAP.profileId || '1');
  }

  function getProfileName(profileId) {
    const id = String(profileId || getActiveProfileId());
    const found = currentProfiles.find((p) => String(p.id) === id);
    return found ? found.name : `Akun ${id}`;
  }

  function getI18n() {
    return I18N[currentLang] || I18N.id;
  }

  function loadSettings() {
    try {
      const saved = localStorage.getItem(STATE_KEY);
      if (!saved) return validateSettings({}, DEFAULT_SETTINGS);
      return validateSettings(JSON.parse(saved), DEFAULT_SETTINGS);
    } catch {
      return validateSettings({}, DEFAULT_SETTINGS);
    }
  }

  function saveSettings() {
    try {
      localStorage.setItem(STATE_KEY, JSON.stringify(settings));
    } catch (err) {
      const t = getI18n();
      showToast('XenoWA', err.message || t.storage.clearError, 'error', { native: false });
    }
    applyPrivacyClasses();
    if (typeof updateModalTabBadges === 'function') {
      updateModalTabBadges();
    }
  }

  function applyPrivacyClasses() {
    const root = document.documentElement;
    root.classList.toggle('rk-blur-contacts', Boolean(settings.blurContacts));
    root.classList.toggle('rk-blur-messages', Boolean(settings.blurMessages));
    root.classList.toggle('rk-blur-media', Boolean(settings.blurMedia));
  }

  function toggleZenMode() {
    const root = document.documentElement;
    const isZen = root.classList.toggle('xenowa-zen-mode');
    return isZen;
  }

  function loadConfigSnapshots() {
    try {
      const raw = localStorage.getItem(SNAPSHOTS_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.slice(0, MAX_SNAPSHOTS) : [];
    } catch {
      return [];
    }
  }

  function saveConfigSnapshot(reason = 'manual') {
    try {
      const current = loadConfigSnapshots();
      const entry = {
        id: `snap_${Date.now()}`,
        reason: String(reason || 'manual').slice(0, 40),
        createdAt: new Date().toISOString(),
        settings: JSON.parse(JSON.stringify(settings))
      };
      const next = [entry, ...current].slice(0, MAX_SNAPSHOTS);
      localStorage.setItem(SNAPSHOTS_KEY, JSON.stringify(next));
      return next;
    } catch {
      return [];
    }
  }

  function syncThemeWithWhatsApp() {
    const root = document.documentElement;
    const body = document.body;
    if (!body) return;
    const isDark = body.classList.contains('dark') ||
                   root.classList.contains('dark') ||
                   root.getAttribute('data-theme') === 'dark';
    root.classList.toggle('xenowa-theme-light', !isDark);
  }

  function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  function showToast(title, subtitle = '', type = 'online', options = {}) {
    const { duration = 3800, native = false, actionLabel = '', onAction = null } = options;

    let container = document.getElementById('xenowaToastContainer');
    if (!container) {
      container = document.createElement('div');
      container.id = 'xenowaToastContainer';
      container.className = 'rk-toast-container';
      document.body.appendChild(container);
    }

    // Limit stacked toasts to avoid screen clutter
    while (container.children.length >= 4) {
      container.firstElementChild.remove();
    }

    const iconMap = {
      online: '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/></svg>',
      warn: '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M1 21h22L12 2 1 21zm12-3h-2v-2h2v2zm0-4h-2v-4h2v4z"/></svg>',
      error: '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z"/></svg>',
      revoked: '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z"/></svg>',
      info: '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z"/></svg>'
    };

    const toast = document.createElement('div');
    toast.className = 'rk-toast';
    toast.innerHTML = `
      <div class="rk-toast-icon ${escapeHtml(type)}">
        ${iconMap[type] || iconMap.info}
      </div>
      <div class="rk-toast-text">
        <div class="rk-toast-title">${escapeHtml(title)}</div>
        ${subtitle ? `<div class="rk-toast-subtitle">${escapeHtml(subtitle)}</div>` : ''}
      </div>
      ${actionLabel ? `<button class="rk-toast-action" type="button">${escapeHtml(actionLabel)}</button>` : ''}
    `;

    if (actionLabel && typeof onAction === 'function') {
      const actionBtn = toast.querySelector('.rk-toast-action');
      if (actionBtn) {
        actionBtn.onclick = () => {
          onAction();
          toast.remove();
        };
      }
    }

    container.appendChild(toast);
    setTimeout(() => {
      toast.classList.add('hiding');
      setTimeout(() => toast.remove(), 220);
    }, duration);

    if (native && window.electronAPI && window.electronAPI.showNotification) {
      try {
        window.electronAPI.showNotification(title, subtitle);
      } catch {
        // Ignore bridge failure
      }
    }
  }

  /**
   * Non-blocking styled confirmation modal replacing browser confirm().
   */
  function showConfirmDialog(title, message, options = {}) {
    return new Promise((resolve) => {
      const t = getI18n();
      const { confirmLabel = t.confirm, cancelLabel = t.cancel, danger = false } = options;

      const backdrop = document.createElement('div');
      backdrop.className = 'rk-modal-backdrop';
      backdrop.style.zIndex = '100020';

      backdrop.innerHTML = `
        <div class="rk-modal-card rk-compact" role="dialog" aria-modal="true">
          <div style="font-size:15.5px; font-weight:600; color:var(--rk-text-primary); margin-bottom:8px;">
            ${escapeHtml(title)}
          </div>
          <div style="font-size:13px; color:var(--rk-text-secondary); line-height:1.45; margin-bottom:18px;">
            ${escapeHtml(message)}
          </div>
          <div style="display:flex; justify-content:flex-end; gap:8px;">
            <button type="button" class="rk-btn-secondary" data-action="cancel">${escapeHtml(cancelLabel)}</button>
            <button type="button" class="${danger ? 'rk-btn-danger' : 'rk-btn-primary'}" data-action="confirm">${escapeHtml(confirmLabel)}</button>
          </div>
        </div>
      `;

      const cleanup = (result) => {
        window.removeEventListener('keydown', onKey);
        backdrop.remove();
        resolve(result);
      };

      const onKey = (e) => {
        if (e.key === 'Escape') cleanup(false);
      };

      backdrop.onclick = (e) => {
        if (e.target === backdrop) cleanup(false);
      };
      backdrop.querySelector('[data-action="cancel"]').onclick = () => cleanup(false);
      backdrop.querySelector('[data-action="confirm"]').onclick = () => cleanup(true);
      window.addEventListener('keydown', onKey);
      document.body.appendChild(backdrop);
      backdrop.querySelector('[data-action="confirm"]').focus();
    });
  }

  function downloadFile(content, fileName, mimeType) {
    const safeName = sanitizeFileName(fileName, 'xenowa-export.txt');
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = safeName;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      a.remove();
      URL.revokeObjectURL(url);
    }, 1000);
  }

  async function downloadMediaFromUrl(src, fileName) {
    if (!src) throw new Error('Missing media URL');
    const safeName = sanitizeFileName(fileName, `media_${Date.now()}`);

    if (src.startsWith('blob:') || src.startsWith('data:')) {
      const a = document.createElement('a');
      a.href = src;
      a.download = safeName;
      document.body.appendChild(a);
      a.click();
      setTimeout(() => a.remove(), 1000);
      return;
    }

    const res = await fetch(src, { credentials: 'include' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = safeName;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      a.remove();
      URL.revokeObjectURL(url);
    }, 1200);
  }

  async function copyToClipboard(text) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(String(text || ''));
      return;
    }
    const ta = document.createElement('textarea');
    ta.value = String(text || '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    ta.remove();
  }

  /**
   * Opens a chat for a phone number using WhatsApp Web's internal link click.
   */
  function openChatForPhone(rawPhone, options = {}) {
    const cleanPhone = normalizePhone(rawPhone, settings.defaultCountryCode);
    if (!cleanPhone || cleanPhone.length < 7) return false;

    if (options.recordRecent) {
      settings.recentDirectChats = sanitizeRecentDirectChats([
        cleanPhone,
        ...(settings.recentDirectChats || [])
      ]);
      saveSettings();
    }

    const link = document.createElement('a');
    link.href = `https://web.whatsapp.com/send?phone=${cleanPhone}`;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    setTimeout(() => link.remove(), 1000);
    return true;
  }

  /**
   * Shows or updates a floating background pill when Bulk Sender or Number Checker runs.
   */
  function updateBackgroundProgressPill({ mode, done, total, paused, onOpen, onStop }) {
    let pill = document.getElementById('xenowaProgressPill');
    if (document.getElementById('xenowaSettingsModal')) {
      if (pill) pill.remove();
      return;
    }

    const t = getI18n();
    const label = mode === 'blast' ? t.progressPill.blastLabel : t.progressPill.checkerLabel;
    const statusText = paused ? ` (${t.progressPill.pausedLabel})` : '';

    if (!pill) {
      pill = document.createElement('div');
      pill.id = 'xenowaProgressPill';
      pill.className = 'rk-progress-pill';
      pill.innerHTML = `
        <span class="rk-pill-dot" id="rkPillDot"></span>
        <span id="rkPillText"></span>
        <button type="button" class="rk-btn-secondary rk-btn-sm" id="rkPillOpenBtn">${escapeHtml(t.progressPill.openBtn)}</button>
        <button type="button" class="rk-btn-danger rk-btn-sm" id="rkPillStopBtn">${escapeHtml(t.progressPill.stopBtn)}</button>
      `;
      document.body.appendChild(pill);
    }

    const dot = pill.querySelector('#rkPillDot');
    const textEl = pill.querySelector('#rkPillText');
    const openBtn = pill.querySelector('#rkPillOpenBtn');
    const stopBtn = pill.querySelector('#rkPillStopBtn');

    if (dot) dot.classList.toggle('paused', Boolean(paused));
    if (textEl) textEl.textContent = `${label}${statusText}: ${done}/${total}`;
    if (openBtn) openBtn.onclick = () => { if (typeof onOpen === 'function') onOpen(); };
    if (stopBtn) stopBtn.onclick = () => { if (typeof onStop === 'function') onStop(); };
  }

  function hideBackgroundProgressPill() {
    const pill = document.getElementById('xenowaProgressPill');
    if (pill) pill.remove();
  }

  /**
   * Inspects live WhatsApp Web DOM selectors honestly without modifying anything.
   */
  function collectDomDiagnostics() {
    const checks = [
      { key: '#side header', found: Boolean(document.querySelector('#side header')) },
      { key: '#pane-side', found: Boolean(document.querySelector('#pane-side')) },
      { key: 'chat rows ([role="listitem"])', found: document.querySelectorAll('#pane-side div[role="listitem"]').length > 0, count: document.querySelectorAll('#pane-side div[role="listitem"]').length },
      { key: '#main header', found: Boolean(document.querySelector('#main header')) },
      { key: 'composer (#main footer [contenteditable])', found: Boolean(document.querySelector('#main footer div[contenteditable="true"]')) },
      { key: 'messages (.message-in / msg-container)', found: document.querySelectorAll('#main .message-in, #main div[data-testid="msg-container"]').length > 0, count: document.querySelectorAll('#main .message-in, #main div[data-testid="msg-container"]').length },
      { key: 'audio players (<audio>)', found: document.querySelectorAll('audio').length > 0, count: document.querySelectorAll('audio').length },
      { key: 'group info drawer', found: Boolean(document.querySelector('[data-testid="group-info-drawer"], [data-testid="chat-info-drawer"]')) },
      { key: 'status viewer', found: Boolean(document.querySelector('div[data-testid="status-v3-main"], div[aria-label="Status view" i]')) }
    ];
    return checks;
  }

  /**
   * Reads a local TXT/CSV file into text using a temporary file input.
   */
  function pickTextFile(accept = '.txt,.csv') {
    return new Promise((resolve) => {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = accept;
      input.style.display = 'none';
      input.onchange = (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) {
          input.remove();
          resolve(null);
          return;
        }
        const reader = new FileReader();
        reader.onload = (ev) => {
          input.remove();
          resolve(typeof ev.target?.result === 'string' ? ev.target.result : '');
        };
        reader.onerror = () => {
          input.remove();
          resolve(null);
        };
        reader.readAsText(file);
      };
      document.body.appendChild(input);
      input.click();
    });
  }


  // --- Module: 04-lock-screen.js ---
  // ========================================================
  // Hardened PIN Lock Screen & Idle Auto-Lock
  // Salted SHA-256 verification + Brute-Force Cooldown
  // ========================================================
  let failedPinAttempts = 0;
  let pinLockoutUntil = 0;
  let idleTimerId = null;

  const MAX_PIN_ATTEMPTS = 5;
  const LOCKOUT_SECONDS = 30;

  function resetIdleTimer() {
    if (idleTimerId) {
      clearTimeout(idleTimerId);
      idleTimerId = null;
    }
    const mins = Number(settings.idleLockMinutes) || 0;
    if (mins <= 0 || isLocked) return;
    idleTimerId = setTimeout(() => {
      if (!isLocked && (Number(settings.idleLockMinutes) || 0) > 0) {
        lockApp();
      }
    }, mins * 60 * 1000);
  }

  function initIdleAutoLock() {
    if (window.__XENOWA_IDLE_BOUND) return;
    window.__XENOWA_IDLE_BOUND = true;

    let throttle = 0;
    const onActivity = () => {
      const now = Date.now();
      if (now - throttle < 2000) return;
      throttle = now;
      resetIdleTimer();
    };

    ['mousemove', 'keydown', 'mousedown', 'touchstart', 'scroll'].forEach((evt) => {
      window.addEventListener(evt, onActivity, { passive: true });
    });

    resetIdleTimer();
  }

  function openChangePinDialog() {
    const existing = document.getElementById('xenowaChangePinModal');
    if (existing) existing.remove();

    const t = getI18n();
    const modal = document.createElement('div');
    modal.id = 'xenowaChangePinModal';
    modal.className = 'rk-modal-backdrop';
    modal.style.zIndex = '100008';

    modal.innerHTML = `
      <div class="rk-modal-card rk-compact" role="dialog" aria-modal="true">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
          <div style="font-size:15.5px; font-weight:600; color:var(--rk-text-primary);">${escapeHtml(t.security.modalTitle)}</div>
          <button type="button" class="rk-close-btn" id="rkClosePinModal" aria-label="${escapeHtml(t.close)}">&times;</button>
        </div>
        <div class="rk-hint" style="margin-bottom:14px;">${escapeHtml(t.security.modalDesc)}</div>

        <div class="rk-input-group" style="margin-bottom:12px;">
          <label for="rkInputCurrentPin">${escapeHtml(t.security.currentPinLabel)}</label>
          <input type="password" id="rkInputCurrentPin" maxlength="4" class="rk-text-input rk-pin-input" placeholder="••••" inputmode="numeric" autocomplete="off">
        </div>

        <div class="rk-input-group" style="margin-bottom:12px;">
          <label for="rkInputNewPin">${escapeHtml(t.security.newPinLabel)}</label>
          <input type="password" id="rkInputNewPin" maxlength="4" class="rk-text-input rk-pin-input" placeholder="••••" inputmode="numeric" autocomplete="off">
        </div>

        <div class="rk-input-group" style="margin-bottom:6px;">
          <label for="rkInputConfirmPin">${escapeHtml(t.security.confirmPinLabel)}</label>
          <input type="password" id="rkInputConfirmPin" maxlength="4" class="rk-text-input rk-pin-input" placeholder="••••" inputmode="numeric" autocomplete="off">
        </div>

        <div id="rkPinErrorNotice" class="rk-form-error" style="text-align:center; margin-top:6px;"></div>

        <div style="display:flex; justify-content:flex-end; gap:8px; margin-top:16px;">
          <button type="button" class="rk-btn-secondary" id="rkCancelPinModal">${escapeHtml(t.security.cancelBtn)}</button>
          <button type="button" class="rk-btn-primary" id="rkSavePinBtn">${escapeHtml(t.security.savePinBtn)}</button>
        </div>
      </div>
    `;

    document.body.appendChild(modal);

    const inputCurrent = modal.querySelector('#rkInputCurrentPin');
    const inputNew = modal.querySelector('#rkInputNewPin');
    const inputConfirm = modal.querySelector('#rkInputConfirmPin');
    const errorNotice = modal.querySelector('#rkPinErrorNotice');
    const saveBtn = modal.querySelector('#rkSavePinBtn');

    const closeModal = () => {
      window.removeEventListener('keydown', onEsc);
      modal.remove();
    };
    const onEsc = (e) => {
      if (e.key === 'Escape') closeModal();
    };

    window.addEventListener('keydown', onEsc);
    modal.querySelector('#rkCancelPinModal').onclick = closeModal;
    modal.querySelector('#rkClosePinModal').onclick = closeModal;
    modal.onclick = (e) => {
      if (e.target === modal) closeModal();
    };

    [inputCurrent, inputNew, inputConfirm].forEach((input) => {
      input.addEventListener('input', () => {
        input.value = input.value.replace(/\D/g, '').slice(0, 4);
        errorNotice.textContent = '';
      });
      input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') saveBtn.click();
      });
    });

    setTimeout(() => inputCurrent.focus(), 40);

    saveBtn.onclick = async () => {
      const currentVal = inputCurrent.value.trim();
      const newVal = inputNew.value.trim();
      const confirmVal = inputConfirm.value.trim();

      saveBtn.disabled = true;
      try {
        const isCurrentValid = await verifyPinInput(currentVal, settings);
        if (!isCurrentValid) {
          errorNotice.textContent = t.security.errorWrongCurrent;
          inputCurrent.focus();
          inputCurrent.select();
          return;
        }
        if (!/^\d{4}$/.test(newVal)) {
          errorNotice.textContent = t.security.errorInvalidNew;
          inputNew.focus();
          return;
        }
        if (newVal !== confirmVal) {
          errorNotice.textContent = t.security.errorMismatch;
          inputConfirm.focus();
          return;
        }

        const record = await createPinRecord(newVal);
        settings.pinHash = record.pinHash;
        settings.pinSalt = record.pinSalt;
        settings.pinCode = '';
        saveSettings();
        closeModal();
        showToast(t.security.pinUpdated, t.security.pinUpdatedDesc, 'online');
      } finally {
        saveBtn.disabled = false;
      }
    };
  }

  function lockApp() {
    if (isLocked || document.getElementById('xenowaLockScreen')) return;
    isLocked = true;
    let enteredPin = '';
    let lockoutTimer = null;

    const t = getI18n();
    const lock = document.createElement('div');
    lock.id = 'xenowaLockScreen';
    lock.className = 'rk-lock-screen';

    lock.innerHTML = `
      <div class="rk-lock-icon-circle">
        <svg viewBox="0 0 24 24"><path d="M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zm-6 9c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zm3.1-9H8.9V6c0-1.71 1.39-3.1 3.1-3.1 1.71 0 3.1 1.39 3.1 3.1v2z"/></svg>
      </div>
      <div class="rk-lock-title">${escapeHtml(t.lock.title)}</div>
      <div class="rk-lock-subtitle" id="rkLockSubtitle">${escapeHtml(t.lock.subtitle)}</div>
      <div class="rk-pin-dots">
        <div class="rk-pin-dot" id="rkPinDot0"></div>
        <div class="rk-pin-dot" id="rkPinDot1"></div>
        <div class="rk-pin-dot" id="rkPinDot2"></div>
        <div class="rk-pin-dot" id="rkPinDot3"></div>
      </div>
      <div class="rk-keypad">
        ${['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) =>
          `<button type="button" class="rk-key-btn" data-key="${d}">${d}</button>`
        ).join('')}
        <button type="button" class="rk-key-btn" data-key="C" style="color:var(--rk-danger);">${escapeHtml(t.lock.clearKey)}</button>
        <button type="button" class="rk-key-btn" data-key="0">0</button>
        <button type="button" class="rk-key-btn" data-key="OK" style="color:var(--rk-emerald); font-size:15px; font-weight:700;">${escapeHtml(t.lock.okKey)}</button>
      </div>
    `;

    document.body.appendChild(lock);
    const subtitle = lock.querySelector('#rkLockSubtitle');
    const keyBtns = Array.from(lock.querySelectorAll('.rk-key-btn'));

    const updateDots = () => {
      for (let i = 0; i < 4; i++) {
        const dot = lock.querySelector(`#rkPinDot${i}`);
        if (dot) dot.classList.toggle('filled', i < enteredPin.length);
      }
    };

    const setKeypadDisabled = (disabled) => {
      keyBtns.forEach((b) => { b.disabled = disabled; });
    };

    const updateLockoutUI = () => {
      const remaining = Math.ceil((pinLockoutUntil - Date.now()) / 1000);
      if (remaining > 0) {
        setKeypadDisabled(true);
        subtitle.style.color = '#f15c6d';
        subtitle.textContent = getI18n().lock.lockedOut.replace('{sec}', remaining);
        return true;
      }
      if (lockoutTimer) {
        clearInterval(lockoutTimer);
        lockoutTimer = null;
      }
      setKeypadDisabled(false);
      subtitle.style.color = '';
      subtitle.textContent = getI18n().lock.subtitle;
      return false;
    };

    const unlock = () => {
      isLocked = false;
      failedPinAttempts = 0;
      pinLockoutUntil = 0;
      if (lockoutTimer) clearInterval(lockoutTimer);
      window.removeEventListener('keydown', keyListener);
      lock.remove();
      resetIdleTimer();
    };

    const verifyPin = async () => {
      if (Date.now() < pinLockoutUntil) {
        updateLockoutUI();
        return;
      }

      const candidate = enteredPin;
      if (!/^\d{4}$/.test(candidate)) return;

      const ok = await verifyPinInput(candidate, settings);
      if (ok) {
        // Auto-migrate legacy plaintext PIN to salted SHA-256 on first unlock
        if (!settings.pinHash || !settings.pinSalt) {
          try {
            const record = await createPinRecord(candidate);
            settings.pinHash = record.pinHash;
            settings.pinSalt = record.pinSalt;
            settings.pinCode = '';
            saveSettings();
          } catch {
            // Keep existing if crypto unavailable
          }
        }
        unlock();
        return;
      }

      enteredPin = '';
      updateDots();
      failedPinAttempts++;

      if (failedPinAttempts >= MAX_PIN_ATTEMPTS) {
        failedPinAttempts = 0;
        pinLockoutUntil = Date.now() + LOCKOUT_SECONDS * 1000;
        updateLockoutUI();
        lockoutTimer = setInterval(updateLockoutUI, 1000);
      } else {
        const left = MAX_PIN_ATTEMPTS - failedPinAttempts;
        subtitle.style.color = '#f15c6d';
        subtitle.textContent = getI18n().lock.error.replace('{left}', left);
        setTimeout(() => {
          if (isLocked && Date.now() >= pinLockoutUntil) {
            subtitle.style.color = '';
            subtitle.textContent = getI18n().lock.subtitle;
          }
        }, 1600);
      }
    };

    const handleDigit = (digit) => {
      if (Date.now() < pinLockoutUntil) return;
      if (digit === 'C') {
        enteredPin = '';
      } else if (digit === 'BACK') {
        enteredPin = enteredPin.slice(0, -1);
      } else if (digit === 'OK') {
        verifyPin();
        return;
      } else if (/^\d$/.test(digit) && enteredPin.length < 4) {
        enteredPin += digit;
      }
      updateDots();
      if (enteredPin.length === 4) {
        setTimeout(verifyPin, 100);
      }
    };

    keyBtns.forEach((btn) => {
      btn.onclick = () => handleDigit(btn.dataset.key);
    });

    const keyListener = (e) => {
      if (!isLocked) {
        window.removeEventListener('keydown', keyListener);
        return;
      }
      e.stopPropagation();
      if (e.key >= '0' && e.key <= '9') {
        handleDigit(e.key);
      } else if (e.key === 'Backspace') {
        handleDigit('BACK');
      } else if (e.key.toLowerCase() === 'c' || e.key === 'Escape') {
        handleDigit('C');
      } else if (e.key === 'Enter') {
        verifyPin();
      }
    };

    window.addEventListener('keydown', keyListener);
    if (Date.now() < pinLockoutUntil) {
      updateLockoutUI();
      lockoutTimer = setInterval(updateLockoutUI, 1000);
    }
  }


  // --- Module: 05-wa-enhancers.js ---
  // ========================================================
  // WhatsApp Web DOM Enhancers
  // ========================================================
  let profileDocClickBound = false;

  function renderProfileMenuItems(menuEl) {
    if (!menuEl) return;
    const t = getI18n();
    const activeId = getActiveProfileId();
    const profileHtml = currentProfiles.map((p) => {
      const isActive = String(p.id) === activeId;
      return `<div class="xenowa-profile-item ${isActive ? 'active' : ''}" data-profile="${escapeHtml(p.id)}">
        <span>${escapeHtml(p.name)}</span>
        ${isActive ? '<span>•</span>' : ''}
      </div>`;
    }).join('');

    menuEl.innerHTML = `
      ${profileHtml}
      <div class="xenowa-profile-divider"></div>
      <div class="xenowa-profile-item xenowa-profile-action" data-action="settings"><span>${escapeHtml(t.profiles.openSettings)}</span></div>
      <div class="xenowa-profile-item xenowa-profile-action" data-action="palette"><span>${escapeHtml(t.profiles.commandPalette)}</span></div>
      <div class="xenowa-profile-item xenowa-profile-action" data-action="lock"><span>${escapeHtml(t.profiles.lockNow)}</span></div>
    `;

    menuEl.querySelectorAll('.xenowa-profile-item[data-profile]').forEach((item) => {
      item.onclick = (e) => {
        e.stopPropagation();
        menuEl.classList.remove('open');
        const pId = item.dataset.profile;
        if (window.electronAPI && window.electronAPI.openProfile) {
          window.electronAPI.openProfile(pId);
        }
      };
    });

    menuEl.querySelectorAll('.xenowa-profile-item[data-action]').forEach((item) => {
      item.onclick = (e) => {
        e.stopPropagation();
        menuEl.classList.remove('open');
        const act = item.dataset.action;
        if (act === 'settings') openSettingsModal('featuresTab');
        else if (act === 'palette' && typeof openCommandPalette === 'function') openCommandPalette();
        else if (act === 'lock') lockApp();
      };
    });
  }

  function syncProfileHeaderUI() {
    const t = getI18n();
    const pId = getActiveProfileId();
    const pill = document.getElementById('xenowaProfilePill');
    if (pill) {
      pill.title = t.profiles.switchTitle;
      const span = pill.querySelector('span');
      if (span) span.textContent = `${t.profiles.pillLabel} ${pId}`;
    }
    const menu = document.getElementById('xenowaProfileMenu');
    if (menu) renderProfileMenuItems(menu);

    const headerBtn = document.getElementById('xenowaHeaderBtn');
    if (headerBtn) {
      headerBtn.setAttribute('title', t.headerBtnTooltip);
      headerBtn.setAttribute('aria-label', t.headerBtnTooltip);
    }
  }

  function injectHeaderButton() {
    if (document.getElementById('xenowaHeaderBtn')) return;

    const header = document.querySelector('#side header');
    if (!header) return;

    // Declare `t` BEFORE using it (fixes previous TDZ ReferenceError crash!)
    const t = getI18n();
    const actionContainer = header.querySelector('div:last-child') || header;

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'xenowaHeaderBtn';
    btn.className = 'rk-header-btn';
    btn.setAttribute('aria-label', t.headerBtnTooltip);
    btn.setAttribute('title', t.headerBtnTooltip);

    if (LOGO_SRC) {
      btn.innerHTML = `<img src="${LOGO_SRC}" alt="XenoWA">`;
    } else {
      btn.innerHTML = `<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M19.14 12.94c.04-.31.06-.63.06-.94s-.02-.63-.06-.94l2.03-1.58a.5.5 0 0 0 .12-.64l-1.92-3.32a.5.5 0 0 0-.6-.22l-2.39.96a7.14 7.14 0 0 0-1.63-.94l-.36-2.54a.49.49 0 0 0-.48-.41h-3.84a.49.49 0 0 0-.48.41l-.36 2.54c-.59.24-1.13.56-1.63.94l-2.39-.96a.5.5 0 0 0-.6.22L2.71 8.84a.5.5 0 0 0 .12.64l2.03 1.58c-.04.31-.06.63-.06.94s.02.63.06.94l-2.03 1.58a.5.5 0 0 0-.12.64l1.92 3.32c.14.24.43.34.68.22l2.39-.96c.5.38 1.04.7 1.63.94l.36 2.54c.05.24.25.41.48.41h3.84c.24 0 .44-.17.48-.41l.36-2.54c.59-.24 1.13-.56 1.63-.94l2.39.96c.24.12.54.02.68-.22l1.92-3.32a.5.5 0 0 0-.12-.64l-2.03-1.58zM12 15.5a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7z"/></svg>`;
    }
    btn.onclick = () => openSettingsModal('featuresTab');

    const profileId = getActiveProfileId();
    const profileWrapper = document.createElement('div');
    profileWrapper.className = 'xenowa-profile-wrapper';
    profileWrapper.innerHTML = `
      <div class="xenowa-profile-pill" id="xenowaProfilePill" title="${escapeHtml(t.profiles.switchTitle)}">
        <span>${escapeHtml(t.profiles.pillLabel)} ${escapeHtml(profileId)}</span>
        <svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor"><path d="M7 10l5 5 5-5z"/></svg>
      </div>
      <div class="xenowa-profile-menu" id="xenowaProfileMenu"></div>
    `;

    const pill = profileWrapper.querySelector('#xenowaProfilePill');
    const menu = profileWrapper.querySelector('#xenowaProfileMenu');
    renderProfileMenuItems(menu);

    pill.onclick = (e) => {
      e.stopPropagation();
      menu.classList.toggle('open');
    };

    if (!profileDocClickBound) {
      profileDocClickBound = true;
      document.addEventListener('click', () => {
        const m = document.getElementById('xenowaProfileMenu');
        if (m) m.classList.remove('open');
      });
    }

    actionContainer.prepend(profileWrapper);
    actionContainer.prepend(btn);
  }

  // ========================================================
  // Smart Chat Filters Bar with Live Counters
  // ========================================================
  function isChatRowUnread(chat) {
    return Boolean(
      chat.querySelector('span[data-testid="icon-unread-count"]') ||
      chat.querySelector('span[aria-label*="unread" i]') ||
      chat.querySelector('span[aria-label*="belum dibaca" i]')
    );
  }

  function isChatRowGroup(chat) {
    return Boolean(
      chat.querySelector('span[data-testid="default-group"]') ||
      chat.querySelector('span[data-icon="default-group"]') ||
      chat.querySelector('span[data-icon="community-group"]')
    );
  }

  function injectChatFilterBar() {
    const existing = document.getElementById('xenowaChatFiltersBar');
    if (existing) {
      existing.style.display = settings.enableChatFilters ? 'flex' : 'none';
      return;
    }
    if (!settings.enableChatFilters) return;

    const side = document.querySelector('#side');
    if (!side) return;

    const searchBar = side.querySelector('div[data-testid="chat-list-search"]') ||
                      side.querySelector('div[contenteditable="true"]')?.closest('div[tabindex="-1"]') ||
                      side.querySelector('header');
    if (!searchBar || !searchBar.parentNode) return;

    const t = getI18n();
    const bar = document.createElement('div');
    bar.id = 'xenowaChatFiltersBar';
    bar.className = 'rk-chat-filters-bar';

    const filters = [
      { id: 'all', label: t.filters.all },
      { id: 'unread', label: t.filters.unread },
      { id: 'groups', label: t.filters.groups },
      { id: 'personal', label: t.filters.personal }
    ];

    bar.innerHTML = filters.map((f) => `
      <button type="button" class="rk-filter-pill-btn ${activeChatFilter === f.id ? 'active' : ''}" data-filter="${f.id}">
        <span class="rk-filter-label">${escapeHtml(f.label)}</span>
        <span class="rk-filter-count" data-count-for="${f.id}"></span>
      </button>
    `).join('');

    bar.querySelectorAll('.rk-filter-pill-btn').forEach((btn) => {
      btn.onclick = () => {
        bar.querySelectorAll('.rk-filter-pill-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        activeChatFilter = btn.dataset.filter;
        applyChatFilter(activeChatFilter);
      };
    });

    searchBar.parentNode.insertBefore(bar, searchBar.nextSibling);
    applyChatFilter(activeChatFilter);
  }

  function syncChatFilterLabels() {
    const bar = document.getElementById('xenowaChatFiltersBar');
    if (!bar) return;
    const t = getI18n();
    bar.querySelectorAll('.rk-filter-pill-btn').forEach((btn) => {
      const id = btn.dataset.filter;
      const label = btn.querySelector('.rk-filter-label');
      if (label && t.filters[id]) label.textContent = t.filters[id];
    });
  }

  function applyChatFilter(filterId) {
    const chatList = document.querySelectorAll('#pane-side div[role="listitem"]');
    let unreadCount = 0;
    let groupCount = 0;
    let personalCount = 0;

    chatList.forEach((chat) => {
      const unread = isChatRowUnread(chat);
      const group = isChatRowGroup(chat);
      if (unread) unreadCount++;
      if (group) groupCount++;
      else personalCount++;

      const shouldHide =
        settings.enableChatFilters && (
          (filterId === 'unread' && !unread) ||
          (filterId === 'groups' && !group) ||
          (filterId === 'personal' && group)
        );

      if (shouldHide) {
        chat.style.display = 'none';
        chat.dataset.rkHiddenByFilter = 'true';
      } else if (chat.dataset.rkHiddenByFilter === 'true') {
        chat.style.display = '';
        delete chat.dataset.rkHiddenByFilter;
      }
    });

    const bar = document.getElementById('xenowaChatFiltersBar');
    if (bar) {
      const counts = {
        all: chatList.length,
        unread: unreadCount,
        groups: groupCount,
        personal: personalCount
      };
      Object.entries(counts).forEach(([k, v]) => {
        const el = bar.querySelector(`[data-count-for="${k}"]`);
        if (el) el.textContent = v > 0 ? `(${v})` : '';
      });
    }
  }

  // ========================================================
  // Autotext Quick Replies (Keyboard Nav + Partial Replace)
  // ========================================================
  function isMainComposer(el) {
    if (!el || !el.matches) return false;
    if (!el.matches('div[contenteditable="true"]')) return false;
    return Boolean(el.closest('#main footer'));
  }

  function initQuickReplies() {
    if (window.__XENOWA_QR_BOUND) return;
    window.__XENOWA_QR_BOUND = true;

    let popup = null;
    let activeInput = null;
    let selectedIdx = 0;
    let currentMatches = [];

    function hidePopup() {
      if (popup) {
        popup.remove();
        popup = null;
      }
      activeInput = null;
      currentMatches = [];
      selectedIdx = 0;
    }

    function updateSelectedVisual() {
      if (!popup) return;
      const items = popup.querySelectorAll('.rk-quick-reply-item');
      items.forEach((item, idx) => {
        item.classList.toggle('selected', idx === selectedIdx);
        if (idx === selectedIdx) {
          item.scrollIntoView({ block: 'nearest' });
        }
      });
    }

    function insertTemplate(inputTarget, rawTemplate) {
      const resolved = formatTemplate(rawTemplate);
      const currentText = inputTarget.innerText || inputTarget.textContent || '';
      const updated = replaceTrailingSlashQuery(currentText, resolved);

      inputTarget.focus();
      document.execCommand('selectAll', false, null);
      document.execCommand('delete', false, null);
      document.execCommand('insertText', false, updated);
      hidePopup();
    }

    function showPopup(inputTarget, matches) {
      hidePopup();
      activeInput = inputTarget;
      currentMatches = matches;
      selectedIdx = 0;

      popup = document.createElement('div');
      popup.id = 'xenowaQuickReplyPopup';
      popup.className = 'rk-quick-reply-popup';
      popup.innerHTML = matches.map((m, idx) => `
        <div class="rk-quick-reply-item ${idx === 0 ? 'selected' : ''}" data-idx="${idx}">
          <div class="rk-quick-reply-trigger">${escapeHtml(m.trigger)}</div>
          <div class="rk-quick-reply-preview">${escapeHtml(m.text)}</div>
        </div>
      `).join('');

      document.body.appendChild(popup);
      const rect = inputTarget.getBoundingClientRect();
      popup.style.left = `${Math.max(8, Math.min(rect.left, window.innerWidth - 376))}px`;
      popup.style.bottom = `${Math.max(12, window.innerHeight - rect.top + 8)}px`;

      popup.querySelectorAll('.rk-quick-reply-item').forEach((item) => {
        item.onmousedown = (e) => {
          // Use mousedown so input blur doesn't close popup before selection
          e.preventDefault();
          const idx = Number(item.dataset.idx);
          if (currentMatches[idx]) {
            insertTemplate(inputTarget, currentMatches[idx].text);
          }
        };
      });
    }

    document.addEventListener('input', (e) => {
      if (!settings.enableQuickReplies || !isMainComposer(e.target)) {
        hidePopup();
        return;
      }

      const text = e.target.innerText || e.target.textContent || '';
      const slashInfo = extractTrailingSlashQuery(text);
      if (!slashInfo) {
        hidePopup();
        return;
      }

      const matches = settings.quickReplies.filter((q) =>
        q.trigger.toLowerCase().replace(/^\//, '').startsWith(slashInfo.query)
      );

      if (matches.length > 0) {
        showPopup(e.target, matches);
      } else {
        hidePopup();
      }
    });

    document.addEventListener('keydown', (e) => {
      if (!popup || !activeInput) return;

      if (e.key === 'Escape') {
        e.preventDefault();
        hidePopup();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        e.stopPropagation();
        selectedIdx = (selectedIdx + 1) % currentMatches.length;
        updateSelectedVisual();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        e.stopPropagation();
        selectedIdx = (selectedIdx - 1 + currentMatches.length) % currentMatches.length;
        updateSelectedVisual();
      } else if (e.key === 'Tab' || e.key === 'Enter') {
        e.preventDefault();
        e.stopPropagation();
        const chosen = currentMatches[selectedIdx];
        if (chosen) insertTemplate(activeInput, chosen.text);
      }
    }, true);

    document.addEventListener('click', (e) => {
      if (popup && !popup.contains(e.target) && e.target !== activeInput) {
        hidePopup();
      }
    });

    document.addEventListener('focusout', () => {
      setTimeout(() => {
        if (popup && document.activeElement !== activeInput) {
          hidePopup();
        }
      }, 150);
    });
  }

  // ========================================================
  // Status Downloader (Honest, Blob-Safe)
  // ========================================================
  function scanStoryViewer() {
    if (!settings.enableStoryDownload) {
      const stale = document.getElementById('xenowaStoryDownloadBtn');
      if (stale) stale.remove();
      return;
    }

    const storyContainer = document.querySelector('div[data-testid="status-v3-main"]') ||
                           document.querySelector('div[aria-label="Status view" i]') ||
                           document.querySelector('div[role="region"][aria-label*="Status" i]');

    if (!storyContainer) {
      const stale = document.getElementById('xenowaStoryDownloadBtn');
      if (stale) stale.remove();
      return;
    }

    if (document.getElementById('xenowaStoryDownloadBtn')) return;

    const t = getI18n();
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'xenowaStoryDownloadBtn';
    btn.className = 'rk-status-download-btn';
    btn.title = t.story.downloadBtnTitle;
    btn.innerHTML = `
      <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
        <path d="M19.35 10.04C18.67 6.59 15.64 4 12 4 9.11 4 6.6 5.64 5.35 8.04 2.34 8.36 0 10.91 0 14c0 3.31 2.69 6 6 6h13c2.76 0 5-2.24 5-5 0-2.64-2.05-4.78-4.65-4.96zM17 13l-5 5-5-5h3V9h4v4h3z"/>
      </svg>
      <span>${escapeHtml(t.story.downloadBtnTitle)}</span>
    `;

    btn.onclick = async (e) => {
      e.stopPropagation();
      // Select the largest visible video/image so we never download the small sender avatar
      const rawEls = Array.from(storyContainer.querySelectorAll('video[src], img[src]'));
      const candidates = rawEls.map((el) => {
        const rect = el.getBoundingClientRect();
        return {
          el,
          src: el.currentSrc || el.src || '',
          isVideo: el.tagName.toLowerCase() === 'video',
          width: rect.width || el.naturalWidth || el.videoWidth || 0,
          height: rect.height || el.naturalHeight || el.videoHeight || 0
        };
      });
      const picked = pickLargestMediaCandidate(candidates);
      if (!picked || !picked.src) {
        showToast(t.story.downloadBtnTitle, t.story.downloadError, 'error');
        return;
      }
      const ext = picked.isVideo ? 'mp4' : 'jpg';
      try {
        await downloadMediaFromUrl(picked.src, `xenowa_status_${Date.now()}.${ext}`);
        showToast(t.story.downloadBtnTitle, t.story.downloadStarted, 'online');
      } catch {
        showToast(t.story.downloadBtnTitle, t.story.downloadError, 'error');
      }
    };

    document.body.appendChild(btn);
  }

  // ========================================================
  // Voice Notes: Real Speed Control (1x-3x) + Download
  // ========================================================
  function scanVoiceNotes() {
    if (!settings.enhanceVoiceNotes) return;

    const t = getI18n();
    const defaultSpeed = VALID_VN_SPEEDS.includes(Number(settings.defaultVnSpeed))
      ? Number(settings.defaultVnSpeed)
      : 1;

    document.querySelectorAll('audio').forEach((audio) => {
      const container = audio.closest('div[data-testid="audio-player"]') || audio.parentElement;
      if (!container || container.dataset.rkVnEnhanced) return;
      container.dataset.rkVnEnhanced = 'true';

      audio.dataset.rkTargetSpeed = String(defaultSpeed);
      audio.playbackRate = defaultSpeed;

      // Re-apply chosen speed if WhatsApp Web resets playbackRate when starting playback
      audio.addEventListener('play', () => {
        const desired = Number(audio.dataset.rkTargetSpeed) || 1;
        if (Math.abs(audio.playbackRate - desired) > 0.01) {
          audio.playbackRate = desired;
        }
      });

      const wrap = document.createElement('span');
      wrap.className = 'rk-vn-controls';

      const speedBtn = document.createElement('button');
      speedBtn.type = 'button';
      speedBtn.className = `rk-vn-speed-btn ${defaultSpeed > 1 ? 'boosted' : ''}`;
      speedBtn.title = t.voiceNote.speedTitle;
      speedBtn.textContent = `${defaultSpeed}x`;

      speedBtn.onclick = (e) => {
        e.stopPropagation();
        const current = Number(audio.dataset.rkTargetSpeed) || Number(audio.playbackRate) || 1;
        const idx = VALID_VN_SPEEDS.findIndex((s) => Math.abs(s - current) < 0.05);
        const nextSpeed = VALID_VN_SPEEDS[(idx + 1) % VALID_VN_SPEEDS.length];
        audio.dataset.rkTargetSpeed = String(nextSpeed);
        audio.playbackRate = nextSpeed;
        speedBtn.textContent = `${nextSpeed}x`;
        speedBtn.classList.toggle('boosted', nextSpeed > 1);
      };

      const dlBtn = document.createElement('button');
      dlBtn.type = 'button';
      dlBtn.className = 'rk-vn-download-btn';
      dlBtn.title = t.voiceNote.downloadTitle;
      dlBtn.innerHTML = `<svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor"><path d="M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2H5z"/></svg>`;

      dlBtn.onclick = async (e) => {
        e.stopPropagation();
        const src = audio.currentSrc || audio.src;
        if (!src) {
          showToast(t.voiceNote.downloadTitle, t.voiceNote.downloadError, 'error');
          return;
        }
        try {
          await downloadMediaFromUrl(src, `xenowa_voicenote_${Date.now()}.ogg`);
        } catch {
          showToast(t.voiceNote.downloadTitle, t.voiceNote.downloadError, 'error');
        }
      };

      wrap.appendChild(speedBtn);
      wrap.appendChild(dlBtn);
      container.appendChild(wrap);
    });
  }

  // ========================================================
  // View-Once Detector (Strict Selectors, Zero False Positives)
  // ========================================================
  function scanViewOnceMessages() {
    if (!settings.unlockViewOnce) return;

    document.querySelectorAll('#main div[data-testid="msg-container"]').forEach((container) => {
      if (container.dataset.rkVoProcessed) return;

      const isViewOnce = Boolean(
        container.querySelector('span[data-icon="view-once"]') ||
        container.querySelector('span[data-icon="view-once-viewed"]') ||
        container.querySelector('div[aria-label*="View Once" i]') ||
        container.querySelector('div[aria-label*="Sekali Lihat" i]')
      );

      if (!isViewOnce) return;
      container.dataset.rkVoProcessed = 'true';

      const t = getI18n();
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'rk-vo-button';
      btn.innerHTML = `
        <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor">
          <path d="M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5zM12 17c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5zm0-8c-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3-1.34-3-3-3z"/>
        </svg>
        <span>${escapeHtml(t.vo.replayBtn)}</span>
      `;

      btn.onclick = (e) => {
        e.stopPropagation();
        // Query live DOM at click time instead of stale initial capture
        const liveVideo = container.querySelector('video[src]');
        const liveImg = container.querySelector('img[src]');
        const src = liveVideo?.src || liveImg?.src || '';
        openMediaLightbox(src, Boolean(liveVideo));
      };

      container.appendChild(btn);
    });
  }

  function openMediaLightbox(src, isVideo = false) {
    const t = getI18n();
    if (!src) {
      showToast(t.vo.modalTitle, t.vo.unavailableNotice, 'warn', { duration: 5000 });
      return;
    }

    const backdrop = document.createElement('div');
    backdrop.className = 'rk-vo-modal-backdrop';
    const mediaIsVideo = isVideo || src.includes('.mp4');

    backdrop.innerHTML = `
      <div class="rk-vo-modal-card" role="dialog" aria-modal="true">
        <div class="rk-vo-modal-header">
          <div class="rk-vo-modal-title">${escapeHtml(t.vo.modalTitle)}</div>
          <button type="button" class="rk-close-btn" id="rkCloseLightbox" aria-label="${escapeHtml(t.close)}">&times;</button>
        </div>
        <div class="rk-vo-media-body">
          ${mediaIsVideo
            ? `<video src="${escapeHtml(src)}" controls autoplay class="rk-vo-media"></video>`
            : `<img src="${escapeHtml(src)}" class="rk-vo-media" alt="${escapeHtml(t.vo.modalTitle)}">`
          }
        </div>
        <div class="rk-vo-modal-actions">
          <button type="button" class="rk-btn-secondary" id="rkCloseLightboxBtn">${escapeHtml(t.vo.closeBtn)}</button>
          <button type="button" class="rk-btn-primary" id="rkSaveMediaBtn">${escapeHtml(t.vo.saveBtn)}</button>
        </div>
      </div>
    `;

    const close = () => {
      window.removeEventListener('keydown', onEsc);
      backdrop.remove();
    };
    const onEsc = (e) => {
      if (e.key === 'Escape') close();
    };

    window.addEventListener('keydown', onEsc);
    backdrop.querySelector('#rkCloseLightbox').onclick = close;
    backdrop.querySelector('#rkCloseLightboxBtn').onclick = close;
    backdrop.onclick = (e) => {
      if (e.target === backdrop) close();
    };
    backdrop.querySelector('#rkSaveMediaBtn').onclick = async () => {
      try {
        await downloadMediaFromUrl(src, `xenowa_view_once_${Date.now()}.${mediaIsVideo ? 'mp4' : 'jpg'}`);
      } catch {
        showToast(t.vo.modalTitle, t.vo.unavailableNotice, 'error');
      }
    };

    document.body.appendChild(backdrop);
  }

  // ========================================================
  // Single-Pass Syntax Highlighter (Message Bubbles Only)
  // ========================================================
  function highlightCodeBlocks() {
    if (!settings.enableSyntaxHighlight) return;

    const t = getI18n();
    document.querySelectorAll('#main div[data-testid="msg-container"] pre, #main div[data-testid="msg-container"] code').forEach((el) => {
      if (el.dataset.rkHighlighted) return;
      if (el.closest('footer') || el.isContentEditable) return;
      el.dataset.rkHighlighted = 'true';

      const rawCode = el.innerText || el.textContent || '';
      if (!rawCode.trim()) return;

      const isBlock = isBlockCodeElement(el.tagName, rawCode);
      el.classList.add(isBlock ? 'rk-code-block' : 'rk-code-inline');
      el.innerHTML = applySyntaxColoring(rawCode);

      if (isBlock && rawCode.length > 10) {
        const copyBtn = document.createElement('button');
        copyBtn.type = 'button';
        copyBtn.className = 'rk-copy-code-btn';
        copyBtn.textContent = t.codeBlock.copy;
        copyBtn.onclick = async (e) => {
          e.stopPropagation();
          await copyToClipboard(rawCode);
          copyBtn.textContent = getI18n().codeBlock.copied;
          setTimeout(() => { copyBtn.textContent = getI18n().codeBlock.copy; }, 1400);
        };
        el.appendChild(copyBtn);
      }
    });
  }

  // ========================================================
  // Auto-Responder Engine (Safe History & Group Guard)
  // ========================================================
  function getActiveChatHeaderTitle() {
    const header = document.querySelector('#main header');
    const titleEl = header ? (header.querySelector('span[title]') || header.querySelector('span[dir="auto"]')) : null;
    return titleEl ? (titleEl.title || titleEl.textContent || '').trim() : '';
  }

  function isActiveChatGroup() {
    const header = document.querySelector('#main header');
    if (!header) return false;
    return Boolean(
      header.querySelector('span[data-icon="default-group"]') ||
      header.querySelector('span[data-testid="default-group"]') ||
      header.querySelector('span[data-icon="community-group"]') ||
      (header.textContent && /\b(peserta|participants|members|anggota|klik di sini untuk info grup|click here for group info)\b/i.test(header.textContent))
    );
  }

  function markExistingMessagesSeen() {
    document.querySelectorAll('#main .message-in').forEach((el) => {
      el.dataset.rkAutoSeen = 'true';
    });
  }

  function pruneCooldownMap(cooldownMs) {
    const now = Date.now();
    for (const [key, ts] of autoReplyCooldownMap.entries()) {
      if (now - ts > cooldownMs) {
        autoReplyCooldownMap.delete(key);
      }
    }
  }

  function initAutoResponderEngine() {
    if (window.__XENOWA_AR_BOUND) return;
    window.__XENOWA_AR_BOUND = true;

    lastActiveChatTitle = getActiveChatHeaderTitle();
    markExistingMessagesSeen();

    const observer = new MutationObserver((mutations) => {
      // Detect active chat switch and suppress history replay
      const activeTitle = getActiveChatHeaderTitle();
      if (activeTitle && activeTitle !== lastActiveChatTitle) {
        lastActiveChatTitle = activeTitle;
        chatSwitchGraceUntil = Date.now() + 1800;
        markExistingMessagesSeen();
        return;
      }

      if (!settings.enableAutoResponder) return;
      if (isBlastRunning || isCheckerRunning) return;
      if (settings.autoReplySchedule && !isWithinBusinessHours(settings.autoReplySchedule, new Date())) return;
      if (Date.now() < chatSwitchGraceUntil) {
        markExistingMessagesSeen();
        return;
      }
      if (!settings.autoReplyRules || settings.autoReplyRules.length === 0) return;
      if (settings.autoResponderIgnoreGroups && isActiveChatGroup()) return;

      const cooldownMs = (Number(settings.autoResponderCooldown) || 5) * 60 * 1000;
      if (autoReplyCooldownMap.size > 200) pruneCooldownMap(cooldownMs);

      for (const m of mutations) {
        for (const node of m.addedNodes) {
          if (node.nodeType !== Node.ELEMENT_NODE) continue;

          const incomingNodes = [];
          if (node.classList?.contains('message-in')) {
            incomingNodes.push(node);
          } else if (node.querySelectorAll) {
            node.querySelectorAll('.message-in').forEach((el) => incomingNodes.push(el));
          }

          for (const msgEl of incomingNodes) {
            if (msgEl.dataset.rkAutoSeen || msgEl.classList.contains('message-out')) continue;
            msgEl.dataset.rkAutoSeen = 'true';

            // Avoid matching quoted reply text inside message bubbles
            const textCandidates = Array.from(msgEl.querySelectorAll('.selectable-text'))
              .filter((el) => !el.closest('[data-testid="quoted-message"]'));
            const textEl = textCandidates[textCandidates.length - 1];
            if (!textEl) continue;

            const text = (textEl.innerText || textEl.textContent || '').trim();
            if (!text) continue;

            const matchedRule = matchAutoReplyRule(text, settings.autoReplyRules);
            if (!matchedRule) continue;

            const targetChatTitle = activeTitle;
            const contactKey = targetChatTitle || 'active_chat';
            const cooldownKey = `${contactKey}_${matchedRule.id}`;
            const lastTime = autoReplyCooldownMap.get(cooldownKey) || 0;
            if (Date.now() - lastTime < cooldownMs) continue;

            autoReplyCooldownMap.set(cooldownKey, Date.now());
            const replyText = formatTemplate(resolveSpintax(matchedRule.replyText));

            setTimeout(async () => {
              if (!settings.enableAutoResponder || isBlastRunning || isCheckerRunning) return;
              // Abort if user switched chats during the delay window
              const currentTitle = getActiveChatHeaderTitle();
              if (targetChatTitle && currentTitle !== targetChatTitle) return;
              if (settings.autoResponderIgnoreGroups && isActiveChatGroup()) return;

              const inputEl = document.querySelector('#main footer div[contenteditable="true"]') ||
                              document.querySelector('#main footer div[role="textbox"]');
              if (!inputEl) return;

              // Protect unsent user draft: never append/overwrite existing text in composer
              const existingDraft = (inputEl.innerText || inputEl.textContent || '').trim();
              if (existingDraft.length > 0) {
                showToast(getI18n().autoReply.title, getI18n().autoReply.skipDraftToast, 'warn');
                return;
              }

              try {
                await typeComposerText(inputEl, replyText);
                await sleep(250);
                // Double-check active chat one last time before pressing send
                if (targetChatTitle && getActiveChatHeaderTitle() !== targetChatTitle) return;
                triggerComposerSend(inputEl);

                // Track local hit stats for this rule
                const ruleObj = (settings.autoReplyRules || []).find((r) => r.id === matchedRule.id);
                if (ruleObj) {
                  ruleObj.hits = (Number(ruleObj.hits) || 0) + 1;
                  ruleObj.lastTriggeredAt = new Date().toISOString();
                  saveSettings();
                }

                showToast(getI18n().autoReply.title, getI18n().autoReply.toastSent + matchedRule.keyword, 'online');
              } catch {
                // Ignore send errors if user switched chats
              }
            }, 900);
          }
        }
      }
    });

    observer.observe(document.body, { childList: true, subtree: true });
  }

  // ========================================================
  // Composer Typing Helper (Multi-Line Safe)
  // ========================================================
  async function typeComposerText(inputEl, text) {
    inputEl.focus();
    const lines = String(text || '').split(/\r?\n/);
    for (let i = 0; i < lines.length; i++) {
      if (lines[i].length > 0) {
        document.execCommand('insertText', false, lines[i]);
      }
      if (i < lines.length - 1) {
        inputEl.dispatchEvent(new KeyboardEvent('keydown', {
          key: 'Enter',
          code: 'Enter',
          keyCode: 13,
          which: 13,
          shiftKey: true,
          bubbles: true,
          cancelable: true
        }));
        await sleep(30);
      }
    }
  }

  function triggerComposerSend(inputEl) {
    const sendBtn = document.querySelector('#main footer button span[data-icon="send"]') ||
                    document.querySelector('#main footer button[aria-label="Send" i]') ||
                    document.querySelector('#main footer button[aria-label="Kirim" i]');
    if (sendBtn) {
      const target = sendBtn.closest('button') || sendBtn;
      target.click();
      return true;
    }
    inputEl.dispatchEvent(new KeyboardEvent('keydown', {
      key: 'Enter',
      code: 'Enter',
      keyCode: 13,
      which: 13,
      bubbles: true,
      cancelable: true
    }));
    return false;
  }

  // ========================================================
  // Branding Engine (Title & Favicon Without Thrashing)
  // ========================================================
  function rebrandWhatsAppUI() {
    const profileName = getProfileName();
    if (!document.title.includes('XenoWA') || !document.title.includes(profileName)) {
      const unreadMatch = document.title.match(/^\((\d+)\)/);
      document.title = unreadMatch
        ? `(${unreadMatch[1]}) XenoWA - ${profileName}`
        : `XenoWA - ${profileName}`;
    }

    if (LOGO_SRC && !lastAppliedFavicon) {
      try {
        const links = document.querySelectorAll("link[rel*='icon']");
        if (links.length > 0) {
          links.forEach((l) => {
            if (l.href !== LOGO_SRC) l.href = LOGO_SRC;
          });
          lastAppliedFavicon = true;
        }
      } catch {
        // Ignore favicon access errors
      }
    }
  }

  function installTitleHook() {
    if (window.__XENOWA_TITLE_HOOKED) return;
    window.__XENOWA_TITLE_HOOKED = true;
    try {
      const originalDescriptor = Object.getOwnPropertyDescriptor(Document.prototype, 'title');
      if (!originalDescriptor || !originalDescriptor.get || !originalDescriptor.set) return;

      Object.defineProperty(document, 'title', {
        get() {
          return originalDescriptor.get.call(this);
        },
        set(val) {
          const pName = getProfileName();
          const unreadMatch = String(val || '').match(/^\((\d+)\)/);
          const nextTitle = unreadMatch
            ? `(${unreadMatch[1]}) XenoWA - ${pName}`
            : `XenoWA - ${pName}`;
          originalDescriptor.set.call(this, nextTitle);
        }
      });
    } catch {
      // Non-configurable descriptor in some environments
    }
  }


  // --- Module: 06-suite-tabs.js ---
  // ========================================================
  // Power Suite Tab Controllers
  // ========================================================

  // ---- TAB 2: Autotext Manager ----
  function initAutotextSuite(backdrop) {
    const formCard = backdrop.querySelector('#rkAutotextFormCard');
    const inputTrigger = backdrop.querySelector('#rkInputTrigger');
    const inputText = backdrop.querySelector('#rkInputText');
    const editId = backdrop.querySelector('#rkEditAutotextId');
    const formTitle = backdrop.querySelector('#rkFormTitle');
    const formError = backdrop.querySelector('#rkAutotextFormError');
    const searchInput = backdrop.querySelector('#rkAutotextSearch');
    const listContainer = backdrop.querySelector('#rkAutotextListContainer');
    const countEl = backdrop.querySelector('#rkAutotextCount');

    function renderList() {
      const t = getI18n();
      const query = (searchInput?.value || '').trim().toLowerCase();
      countEl.textContent = String(settings.quickReplies.length);

      const filtered = query
        ? settings.quickReplies.filter((q) =>
            q.trigger.toLowerCase().includes(query) || q.text.toLowerCase().includes(query)
          )
        : settings.quickReplies;

      if (settings.quickReplies.length === 0) {
        listContainer.innerHTML = `<div class="rk-empty-state">${escapeHtml(t.autotext.emptyNotice)}</div>`;
        return;
      }
      if (filtered.length === 0) {
        listContainer.innerHTML = `<div class="rk-empty-state">${escapeHtml(t.autotext.noMatchNotice)}</div>`;
        return;
      }

      listContainer.innerHTML = filtered.map((item) => `
        <div class="rk-autotext-item" data-id="${escapeHtml(item.id)}">
          <div class="rk-autotext-content">
            <div class="rk-autotext-trigger">${escapeHtml(item.trigger)}</div>
            <div class="rk-autotext-text" title="${escapeHtml(item.text)}">${escapeHtml(item.text)}</div>
          </div>
          <div class="rk-autotext-actions">
            <button type="button" class="rk-action-icon-btn edit-btn" data-id="${escapeHtml(item.id)}" title="${escapeHtml(t.autotext.editBtn)}">${escapeHtml(t.autotext.editBtn)}</button>
            <button type="button" class="rk-action-icon-btn delete delete-btn" data-id="${escapeHtml(item.id)}" title="${escapeHtml(t.autotext.deleteBtn)}">${escapeHtml(t.autotext.deleteBtn)}</button>
          </div>
        </div>
      `).join('');

      listContainer.querySelectorAll('.edit-btn').forEach((btn) => {
        btn.onclick = () => {
          const item = settings.quickReplies.find((q) => q.id === btn.dataset.id);
          if (!item) return;
          editId.value = item.id;
          inputTrigger.value = item.trigger;
          inputText.value = item.text;
          formError.textContent = '';
          formTitle.textContent = getI18n().autotext.editTitle;
          formCard.style.display = 'flex';
          inputTrigger.focus();
        };
      });

      listContainer.querySelectorAll('.delete-btn').forEach((btn) => {
        btn.onclick = async () => {
          const item = settings.quickReplies.find((q) => q.id === btn.dataset.id);
          if (!item) return;
          const tNow = getI18n();
          const confirmed = await showConfirmDialog(
            tNow.tabs.autotext,
            tNow.autotext.deleteConfirm.replace('{trigger}', item.trigger),
            { confirmLabel: tNow.autotext.deleteBtn, danger: true }
          );
          if (!confirmed) return;
          settings.quickReplies = settings.quickReplies.filter((q) => q.id !== item.id);
          saveSettings();
          renderList();
          showToast(tNow.autotext.deletedToast, item.trigger, 'online');
        };
      });
    }

    renderList();
    if (searchInput) searchInput.oninput = renderList;

    backdrop.querySelector('#rkAddNewAutotextBtn').onclick = () => {
      editId.value = '';
      inputTrigger.value = '';
      inputText.value = '';
      formError.textContent = '';
      formTitle.textContent = getI18n().autotext.addTitle;
      formCard.style.display = 'flex';
      inputTrigger.focus();
    };

    backdrop.querySelector('#rkCancelAutotextBtn').onclick = () => {
      formCard.style.display = 'none';
      formError.textContent = '';
    };

    backdrop.querySelector('#rkSaveAutotextBtn').onclick = () => {
      const t = getI18n();
      let trigger = inputTrigger.value.trim();
      const text = inputText.value.trim();
      const id = editId.value;

      if (!trigger) {
        formError.textContent = t.autotext.emptyTriggerErr;
        inputTrigger.focus();
        return;
      }
      if (!trigger.startsWith('/')) trigger = '/' + trigger;
      if (!text) {
        formError.textContent = t.autotext.emptyTextErr;
        inputText.focus();
        return;
      }

      const duplicate = settings.quickReplies.find(
        (q) => q.trigger.toLowerCase() === trigger.toLowerCase() && q.id !== id
      );
      if (duplicate) {
        formError.textContent = t.autotext.duplicateError.replace('{trigger}', trigger);
        inputTrigger.focus();
        return;
      }

      if (id) {
        const item = settings.quickReplies.find((q) => q.id === id);
        if (item) {
          item.trigger = trigger;
          item.text = text;
        }
      } else {
        settings.quickReplies.push({
          id: `qr_${Date.now()}`,
          trigger,
          text
        });
      }

      saveSettings();
      formCard.style.display = 'none';
      formError.textContent = '';
      renderList();
      showToast(t.autotext.savedToast, trigger, 'online');
    };

    backdrop.querySelector('#rkResetAutotextBtn').onclick = async () => {
      const t = getI18n();
      const confirmed = await showConfirmDialog(t.tabs.autotext, t.autotext.resetConfirm, { danger: true });
      if (!confirmed) return;
      settings.quickReplies = DEFAULT_QUICK_REPLIES.map((q) => ({ ...q }));
      saveSettings();
      renderList();
      showToast(t.autotext.resetToast, '', 'online');
    };

    backdrop.querySelector('#rkExportAutotextBtn').onclick = () => {
      const payload = JSON.stringify({ app: 'XenoWA', type: 'autotext', items: settings.quickReplies }, null, 2);
      downloadFile(payload, `xenowa-autotext-${new Date().toISOString().split('T')[0]}.json`, 'application/json');
    };

    backdrop.querySelector('#rkImportAutotextBtn').onclick = async () => {
      const raw = await pickTextFile('.json');
      if (!raw) return;
      const t = getI18n();
      try {
        const parsed = JSON.parse(raw);
        const items = Array.isArray(parsed) ? parsed : parsed.items;
        const sanitized = sanitizeQuickReplies(items, []);
        if (sanitized.length === 0) {
          showToast(t.tabs.autotext, t.backup.restoreError, 'error');
          return;
        }
        settings.quickReplies = sanitized;
        saveSettings();
        renderList();
        showToast(t.tabs.autotext, t.autotext.importedToast.replace('{count}', sanitized.length), 'online');
      } catch {
        showToast(t.tabs.autotext, t.backup.restoreError, 'error');
      }
    };
  }

  // ---- Low-level chat message sender ----
  async function sendChatMessage(rawPhone, text) {
    const t = getI18n();
    const ok = openChatForPhone(rawPhone);
    if (!ok) throw new Error(t.directChat.invalidNotice);

    let inputEl = null;
    for (let attempt = 0; attempt < 22; attempt++) {
      await sleep(450);

      const invalidDialog = document.querySelector('div[data-testid="popup-contents"]') ||
                            document.querySelector('div[role="alertdialog"]');
      if (invalidDialog) {
        const dialogText = (invalidDialog.textContent || '').toLowerCase();
        if (/tidak valid|invalid|tidak terdaftar|not on whatsapp|isn't on whatsapp/.test(dialogText)) {
          const okBtn = invalidDialog.querySelector('button');
          if (okBtn) okBtn.click();
          throw new Error(t.blast.errNotRegistered);
        }
      }

      inputEl = document.querySelector('#main footer div[contenteditable="true"]') ||
                document.querySelector('#main footer div[role="textbox"]');
      if (inputEl) break;
    }

    if (!inputEl) throw new Error(t.blast.errInputTimeout);

    await typeComposerText(inputEl, text);
    await sleep(300);
    triggerComposerSend(inputEl);
    await sleep(500);
  }

  // ---- TAB 3: Bulk Message Dispatcher ----
  function initBlastSuite(backdrop) {
    const numbersArea = backdrop.querySelector('#rkBlastNumbers');
    const messageArea = backdrop.querySelector('#rkBlastMessage');
    const minDelayInput = backdrop.querySelector('#rkBlastMinDelay');
    const maxDelayInput = backdrop.querySelector('#rkBlastMaxDelay');
    const startBtn = backdrop.querySelector('#rkStartBlastBtn');
    const pauseBtn = backdrop.querySelector('#rkPauseBlastBtn');
    const stopBtn = backdrop.querySelector('#rkStopBlastBtn');
    const statusLabel = backdrop.querySelector('#rkBlastStatusText');
    const progressText = backdrop.querySelector('#rkBlastProgressText');
    const progressFill = backdrop.querySelector('#rkBlastProgressFill');
    const consoleEl = backdrop.querySelector('#rkBlastConsole');
    const detectedCount = backdrop.querySelector('#rkBlastDetectedCount');
    const statSent = backdrop.querySelector('#rkBlastStatSent');
    const statFailed = backdrop.querySelector('#rkBlastStatFailed');
    const statLeft = backdrop.querySelector('#rkBlastStatLeft');
    const previewBox = backdrop.querySelector('#rkBlastPreviewBox');
    const exportReportBtn = backdrop.querySelector('#rkBlastExportReportBtn');

    function updateDetected() {
      const t = getI18n();
      const parsed = parseRecipientsInput(numbersArea.value, { defaultCountryCode: settings.defaultCountryCode });
      const parts = [t.blast.numbersCount.replace('{count}', parsed.recipients.length)];
      if (parsed.duplicatesRemoved > 0) parts.push(t.blast.duplicatesCount.replace('{dup}', parsed.duplicatesRemoved));
      if (parsed.invalidCount > 0) parts.push(t.blast.invalidCount.replace('{inv}', parsed.invalidCount));
      detectedCount.textContent = parts.join(' • ');
      return parsed;
    }

    function renderBlastPresetOptions() {
      const select = backdrop.querySelector('#rkBlastPresetSelect');
      if (!select) return;
      const t = getI18n();
      const presets = Array.isArray(settings.blastPresets) ? settings.blastPresets : [];
      select.innerHTML = `<option value="">${escapeHtml(t.blast.loadPresetPlaceholder)}</option>` +
        presets.map((p) => `<option value="${escapeHtml(p.id)}">${escapeHtml(p.name)}</option>`).join('');
    }

    function appendLog(msg, type = 'info') {
      const text = `[${new Date().toLocaleTimeString()}] ${msg}`;
      pushCappedEntry(blastJobState.logs, { text, type }, 300);
      const liveConsole = document.getElementById('rkBlastConsole');
      if (!liveConsole) return;
      const line = document.createElement('div');
      line.className = `rk-console-line ${type}`;
      line.textContent = text;
      liveConsole.appendChild(line);
      while (liveConsole.children.length > 300) {
        liveConsole.firstElementChild.remove();
      }
      liveConsole.scrollTop = liveConsole.scrollHeight;
    }

    function syncBlastLiveUI() {
      const sLabel = document.getElementById('rkBlastStatusText');
      const pText = document.getElementById('rkBlastProgressText');
      const pFill = document.getElementById('rkBlastProgressFill');
      const sSent = document.getElementById('rkBlastStatSent');
      const sFail = document.getElementById('rkBlastStatFailed');
      const sLeft = document.getElementById('rkBlastStatLeft');
      const sBtn = document.getElementById('rkStartBlastBtn');
      const paBtn = document.getElementById('rkPauseBlastBtn');
      const stBtn = document.getElementById('rkStopBlastBtn');
      const nArea = document.getElementById('rkBlastNumbers');
      const exBtn = document.getElementById('rkBlastExportReportBtn');
      const t = getI18n();

      const { sent, failed, done, total, statusText } = blastJobState;
      const pct = total > 0 ? Math.round((done / total) * 100) : 0;

      if (sLabel && statusText) sLabel.textContent = statusText;
      if (pText) pText.textContent = `${done} / ${total} (${pct}%)`;
      if (pFill) pFill.style.width = `${pct}%`;
      if (sSent) sSent.textContent = String(sent);
      if (sFail) sFail.textContent = String(failed);
      if (sLeft) sLeft.textContent = String(Math.max(0, total - done));
      if (sBtn) sBtn.style.display = isBlastRunning ? 'none' : 'inline-flex';
      if (paBtn) {
        paBtn.style.display = isBlastRunning ? 'inline-flex' : 'none';
        paBtn.textContent = isBlastPaused ? t.blast.resumeBtn : t.blast.pauseBtn;
      }
      if (stBtn) stBtn.style.display = isBlastRunning ? 'inline-flex' : 'none';
      if (nArea) nArea.disabled = isBlastRunning;
      if (exBtn) exBtn.disabled = lastBlastReport.length === 0;
    }

    // Re-attach preserved job state when modal reopens mid-run or after completion
    if (blastJobState.numbersText && !numbersArea.value) numbersArea.value = blastJobState.numbersText;
    if (blastJobState.messageText && !messageArea.value) messageArea.value = blastJobState.messageText;
    if (blastJobState.logs.length > 0) {
      consoleEl.innerHTML = '';
      blastJobState.logs.forEach((entry) => {
        const line = document.createElement('div');
        line.className = `rk-console-line ${entry.type}`;
        line.textContent = entry.text;
        consoleEl.appendChild(line);
      });
      consoleEl.scrollTop = consoleEl.scrollHeight;
    }
    syncBlastLiveUI();

    renderBlastPresetOptions();
    const presetSelect = backdrop.querySelector('#rkBlastPresetSelect');
    const presetNameInput = backdrop.querySelector('#rkBlastPresetName');
    const savePresetBtn = backdrop.querySelector('#rkBlastSavePresetBtn');
    const deletePresetBtn = backdrop.querySelector('#rkBlastDeletePresetBtn');

    if (presetSelect) {
      presetSelect.onchange = () => {
        const preset = (settings.blastPresets || []).find((p) => p.id === presetSelect.value);
        if (preset) {
          messageArea.value = preset.message;
          blastJobState.messageText = preset.message;
        }
      };
    }

    if (savePresetBtn && presetNameInput) {
      savePresetBtn.onclick = () => {
        const t = getI18n();
        const name = presetNameInput.value.trim();
        const msg = messageArea.value.trim();
        if (!name || !msg) {
          showToast(t.tabs.blast, t.blast.presetEmptyErr, 'warn');
          return;
        }
        if (!Array.isArray(settings.blastPresets)) settings.blastPresets = [];
        const existing = settings.blastPresets.find((p) => p.name.toLowerCase() === name.toLowerCase());
        if (existing) {
          existing.message = msg;
        } else {
          settings.blastPresets.push({ id: `bp_${Date.now()}`, name: name.slice(0, 60), message: msg });
        }
        settings.blastPresets = sanitizeBlastPresets(settings.blastPresets);
        saveSettings();
        presetNameInput.value = '';
        renderBlastPresetOptions();
        showToast(t.tabs.blast, t.blast.presetSavedToast, 'online');
      };
    }

    if (deletePresetBtn && presetSelect) {
      deletePresetBtn.onclick = () => {
        const id = presetSelect.value;
        if (!id) return;
        settings.blastPresets = (settings.blastPresets || []).filter((p) => p.id !== id);
        saveSettings();
        renderBlastPresetOptions();
        showToast(getI18n().tabs.blast, getI18n().blast.presetDeletedToast, 'online');
      };
    }

    numbersArea.addEventListener('input', () => {
      blastJobState.numbersText = numbersArea.value;
      updateDetected();
    });
    messageArea.addEventListener('input', () => {
      blastJobState.messageText = messageArea.value;
    });
    updateDetected();

    backdrop.querySelector('#rkBlastImportBtn').onclick = async () => {
      const text = await pickTextFile('.txt,.csv');
      if (text !== null) {
        numbersArea.value = numbersArea.value.trim() ? `${numbersArea.value.trim()}\n${text}` : text;
        blastJobState.numbersText = numbersArea.value;
        updateDetected();
      }
    };

    backdrop.querySelector('#rkBlastPreviewBtn').onclick = () => {
      const rawMsg = messageArea.value.trim();
      const parsed = updateDetected();
      const sample = parsed.recipients[0] || { phone: `${settings.defaultCountryCode}81234567890`, name: currentLang === 'id' ? 'Budi' : 'John' };
      if (!rawMsg) {
        previewBox.style.display = 'none';
        return;
      }
      previewBox.textContent = formatTemplate(resolveSpintax(rawMsg), {
        phone: sample.phone,
        name: sample.name,
        locale: currentLang
      });
      previewBox.style.display = 'block';
    };

    const analyzeBtn = backdrop.querySelector('#rkBlastAnalyzeBtn');
    const riskBox = backdrop.querySelector('#rkBlastRiskBox');
    if (analyzeBtn && riskBox) {
      analyzeBtn.onclick = () => {
        const t = getI18n();
        const rawMsg = messageArea.value.trim();
        if (!rawMsg) {
          riskBox.style.display = 'none';
          return;
        }
        const report = analyzeMessageRisk(rawMsg);
        const levelLabel = report.level === 'high'
          ? t.blast.riskHigh
          : (report.level === 'medium' ? t.blast.riskMedium : t.blast.riskLow);
        const summary = t.blast.riskSummary
          .replace('{score}', report.score)
          .replace('{combos}', report.spintaxCombos)
          .replace('{len}', report.length)
          .replace('{caps}', report.capsRatio)
          .replace('{urls}', report.urlCount);
        const warningItems = report.warnings.map((code) => {
          let label = t.blast.riskWarnings[code] || code;
          if (code === 'unknown_vars') {
            label = label.replace('{vars}', report.unknownVars.join(', '));
          }
          return `<li>${escapeHtml(label)}</li>`;
        }).join('');
        const samples = report.spintaxCombos > 1 ? generateSpintaxSamples(rawMsg, 4) : [];
        const samplesHtml = samples.length > 0
          ? `<div class="rk-hint" style="margin-top:4px; font-weight:600;">${escapeHtml(t.blast.samplesTitle)}</div>` +
            samples.map((s) => `<div class="rk-sample-item">${escapeHtml(s)}</div>`).join('')
          : '';
        riskBox.innerHTML = `
          <div class="rk-risk-header">
            <span class="rk-risk-badge ${escapeHtml(report.level)}">${escapeHtml(levelLabel)}</span>
            <span class="rk-hint">${escapeHtml(summary)}</span>
          </div>
          ${warningItems ? `<ul class="rk-risk-list">${warningItems}</ul>` : ''}
          ${samplesHtml}
        `;
        riskBox.style.display = 'flex';
      };
    }

    backdrop.querySelector('#rkBlastClearLogBtn').onclick = () => {
      blastJobState.logs = [];
      consoleEl.innerHTML = '';
      appendLog(getI18n().blast.readyLog, 'info');
    };

    exportReportBtn.onclick = () => {
      if (lastBlastReport.length === 0) return;
      const csv = csvFromRows(
        ['Phone', 'Name', 'Status', 'Error', 'Timestamp'],
        lastBlastReport.map((r) => [r.phone, r.name || '', r.status, r.error || '', r.timestamp])
      );
      downloadFile(csv, `xenowa-blast-report-${Date.now()}.csv`, 'text/csv;charset=utf-8;');
    };

    startBtn.onclick = async () => {
      const t = getI18n();
      if (isBlastRunning) {
        showToast(t.tabs.blast, t.blast.alreadyRunningToast, 'warn');
        return;
      }
      const parsed = updateDetected();
      const rawMessage = messageArea.value.trim();

      if (parsed.recipients.length === 0) {
        showToast(t.tabs.blast, t.blast.emptyNumbersAlert, 'warn');
        return;
      }
      if (!rawMessage) {
        showToast(t.tabs.blast, t.blast.emptyMessageAlert, 'warn');
        return;
      }

      const minD = clampNumber(minDelayInput.value, 2, 120, 6);
      const maxD = Math.max(minD, clampNumber(maxDelayInput.value, 3, 300, 12));
      minDelayInput.value = minD;
      maxDelayInput.value = maxD;
      settings.blastMinDelay = minD;
      settings.blastMaxDelay = maxD;
      saveSettings();

      isBlastRunning = true;
      isBlastPaused = false;
      shouldAbortBlast = false;
      lastBlastReport = [];

      const total = parsed.recipients.length;
      blastJobState = {
        sent: 0,
        failed: 0,
        done: 0,
        total,
        statusText: t.blast.statusSending,
        logs: [],
        numbersText: numbersArea.value,
        messageText: messageArea.value
      };
      consoleEl.innerHTML = '';

      activePillRefresher = () => {
        if (isBlastRunning) {
          updateBackgroundProgressPill({
            mode: 'blast',
            done: blastJobState.done,
            total: blastJobState.total,
            paused: isBlastPaused,
            onOpen: () => openSettingsModal('blastTab'),
            onStop: () => { shouldAbortBlast = true; }
          });
        }
      };

      syncBlastLiveUI();
      if (typeof updateModalTabBadges === 'function') updateModalTabBadges();
      appendLog(t.blast.startLog.replace('{count}', total), 'info');

      for (let i = 0; i < total; i++) {
        if (shouldAbortBlast) {
          appendLog(t.blast.abortLog, 'warn');
          break;
        }
        while (isBlastPaused) {
          blastJobState.statusText = t.blast.statusPaused;
          syncBlastLiveUI();
          activePillRefresher();
          await sleep(400);
          if (shouldAbortBlast) break;
        }
        if (shouldAbortBlast) break;

        const recipient = parsed.recipients[i];
        const phone = recipient.phone;
        const personalized = formatTemplate(resolveSpintax(rawMessage), {
          phone,
          name: recipient.name || '',
          locale: currentLang
        });
        blastJobState.statusText = `${t.blast.statusSending} (+${phone} ${i + 1}/${total})`;
        syncBlastLiveUI();
        activePillRefresher();

        try {
          await sendChatMessage(phone, personalized);
          blastJobState.sent++;
          pushCappedEntry(lastBlastReport, { phone, name: recipient.name || '', status: 'SENT', error: '', timestamp: new Date().toISOString() }, 5000);
          appendLog(t.blast.sentLog.replace('{current}', i + 1).replace('{total}', total).replace('{phone}', phone), 'success');
        } catch (err) {
          blastJobState.failed++;
          pushCappedEntry(lastBlastReport, { phone, name: recipient.name || '', status: 'FAILED', error: err.message, timestamp: new Date().toISOString() }, 5000);
          appendLog(t.blast.failLog.replace('{current}', i + 1).replace('{total}', total).replace('{phone}', phone).replace('{error}', err.message), 'error');
        }

        blastJobState.done = i + 1;
        syncBlastLiveUI();

        if (blastJobState.done < total && !shouldAbortBlast) {
          const delaySec = Math.floor(Math.random() * (maxD - minD + 1)) + minD;
          appendLog(t.blast.delayLog.replace('{sec}', delaySec), 'warn');
          for (let d = 0; d < delaySec; d++) {
            if (shouldAbortBlast) break;
            activePillRefresher();
            await sleep(1000);
          }
        }
      }

      isBlastRunning = false;
      isBlastPaused = false;
      activePillRefresher = null;
      hideBackgroundProgressPill();
      const tEnd = getI18n();
      blastJobState.statusText = shouldAbortBlast ? tEnd.blast.statusStopped : tEnd.blast.statusFinished;
      syncBlastLiveUI();
      appendLog(tEnd.blast.finishLog.replace('{sent}', blastJobState.sent).replace('{failed}', blastJobState.failed), 'info');
    };

    pauseBtn.onclick = () => {
      isBlastPaused = !isBlastPaused;
      const t = getI18n();
      pauseBtn.textContent = isBlastPaused ? t.blast.resumeBtn : t.blast.pauseBtn;
    };

    stopBtn.onclick = async () => {
      const t = getI18n();
      const confirmed = await showConfirmDialog(t.tabs.blast, t.blast.stopConfirm, { danger: true });
      if (confirmed) shouldAbortBlast = true;
    };
  }

  // ---- TAB 4: Bulk Number Checker (Honest 3-State) ----
  function initCheckerSuite(backdrop) {
    const inputArea = backdrop.querySelector('#rkCheckerInputNumbers');
    const delayInput = backdrop.querySelector('#rkCheckerDelay');
    const startBtn = backdrop.querySelector('#rkStartCheckerBtn');
    const pauseBtn = backdrop.querySelector('#rkPauseCheckerBtn');
    const stopBtn = backdrop.querySelector('#rkStopCheckerBtn');
    const statusLabel = backdrop.querySelector('#rkCheckerStatusText');
    const progressText = backdrop.querySelector('#rkCheckerProgressText');
    const progressFill = backdrop.querySelector('#rkCheckerProgressFill');
    const consoleEl = backdrop.querySelector('#rkCheckerConsole');
    const detectedCount = backdrop.querySelector('#rkCheckerDetectedCount');

    const validOutput = backdrop.querySelector('#rkCheckerValidOutput');
    const invalidOutput = backdrop.querySelector('#rkCheckerInvalidOutput');
    const unknownOutput = backdrop.querySelector('#rkCheckerUnknownOutput');
    const validBadge = backdrop.querySelector('#rkCheckerValidCountBadge');
    const invalidBadge = backdrop.querySelector('#rkCheckerInvalidCountBadge');
    const unknownBadge = backdrop.querySelector('#rkCheckerUnknownCountBadge');

    function updateDetected() {
      const t = getI18n();
      const parsed = parseNumbersInput(inputArea.value, { defaultCountryCode: settings.defaultCountryCode });
      const parts = [t.blast.numbersCount.replace('{count}', parsed.numbers.length)];
      if (parsed.duplicatesRemoved > 0) parts.push(t.blast.duplicatesCount.replace('{dup}', parsed.duplicatesRemoved));
      detectedCount.textContent = parts.join(' • ');
      return parsed;
    }

    function appendLog(msg, type = 'info') {
      const text = `[${new Date().toLocaleTimeString()}] ${msg}`;
      pushCappedEntry(checkerJobState.logs, { text, type }, 300);
      const liveConsole = document.getElementById('rkCheckerConsole');
      if (!liveConsole) return;
      const line = document.createElement('div');
      line.className = `rk-console-line ${type}`;
      line.textContent = text;
      liveConsole.appendChild(line);
      while (liveConsole.children.length > 300) {
        liveConsole.firstElementChild.remove();
      }
      liveConsole.scrollTop = liveConsole.scrollHeight;
    }

    function syncCheckerLiveUI() {
      const sLabel = document.getElementById('rkCheckerStatusText');
      const pText = document.getElementById('rkCheckerProgressText');
      const pFill = document.getElementById('rkCheckerProgressFill');
      const vOut = document.getElementById('rkCheckerValidOutput');
      const iOut = document.getElementById('rkCheckerInvalidOutput');
      const uOut = document.getElementById('rkCheckerUnknownOutput');
      const vBadge = document.getElementById('rkCheckerValidCountBadge');
      const iBadge = document.getElementById('rkCheckerInvalidCountBadge');
      const uBadge = document.getElementById('rkCheckerUnknownCountBadge');
      const sBtn = document.getElementById('rkStartCheckerBtn');
      const paBtn = document.getElementById('rkPauseCheckerBtn');
      const stBtn = document.getElementById('rkStopCheckerBtn');
      const nArea = document.getElementById('rkCheckerInputNumbers');
      const t = getI18n();

      const { done, total, statusText } = checkerJobState;
      const pct = total > 0 ? Math.round((done / total) * 100) : 0;

      if (sLabel && statusText) sLabel.textContent = statusText;
      if (pText) pText.textContent = `${done} / ${total} (${pct}%)`;
      if (pFill) pFill.style.width = `${pct}%`;
      if (vOut) vOut.value = validNumbersList.join('\n');
      if (iOut) iOut.value = invalidNumbersList.join('\n');
      if (uOut) uOut.value = unknownNumbersList.join('\n');
      if (vBadge) vBadge.textContent = String(validNumbersList.length);
      if (iBadge) iBadge.textContent = String(invalidNumbersList.length);
      if (uBadge) uBadge.textContent = String(unknownNumbersList.length);
      if (sBtn) sBtn.style.display = isCheckerRunning ? 'none' : 'inline-flex';
      if (paBtn) {
        paBtn.style.display = isCheckerRunning ? 'inline-flex' : 'none';
        paBtn.textContent = isCheckerPaused ? t.checker.resumeBtn : t.checker.pauseBtn;
      }
      if (stBtn) stBtn.style.display = isCheckerRunning ? 'inline-flex' : 'none';
      if (nArea) nArea.disabled = isCheckerRunning;
    }

    if (checkerJobState.inputText && !inputArea.value) inputArea.value = checkerJobState.inputText;
    if (checkerJobState.logs.length > 0) {
      consoleEl.innerHTML = '';
      checkerJobState.logs.forEach((entry) => {
        const line = document.createElement('div');
        line.className = `rk-console-line ${entry.type}`;
        line.textContent = entry.text;
        consoleEl.appendChild(line);
      });
      consoleEl.scrollTop = consoleEl.scrollHeight;
    }
    syncCheckerLiveUI();

    inputArea.addEventListener('input', () => {
      checkerJobState.inputText = inputArea.value;
      updateDetected();
    });
    updateDetected();

    backdrop.querySelector('#rkCheckerImportBtn').onclick = async () => {
      const text = await pickTextFile('.txt,.csv');
      if (text !== null) {
        inputArea.value = inputArea.value.trim() ? `${inputArea.value.trim()}\n${text}` : text;
        checkerJobState.inputText = inputArea.value;
        updateDetected();
      }
    };

    /**
     * Checks a single phone number and returns 'valid' | 'invalid' | 'unknown'.
     * Fixes previous false-positive bug where timeouts returned true.
     */
    async function checkSinglePhone(phone) {
      openChatForPhone(phone);

      for (let attempt = 0; attempt < 14; attempt++) {
        await sleep(350);

        const dialog = document.querySelector('div[data-testid="popup-contents"]') ||
                       document.querySelector('div[role="alertdialog"]');
        if (dialog) {
          const text = (dialog.textContent || '').toLowerCase();
          if (/tidak valid|invalid|tidak terdaftar|not on whatsapp|isn't on whatsapp/.test(text)) {
            const okBtn = dialog.querySelector('button');
            if (okBtn) okBtn.click();
            await sleep(150);
            return 'invalid';
          }
        }

        const inputEl = document.querySelector('#main footer div[contenteditable="true"]') ||
                        document.querySelector('#main footer div[role="textbox"]');
        if (inputEl) return 'valid';
      }

      return 'unknown';
    }

    startBtn.onclick = async () => {
      const t = getI18n();
      if (isCheckerRunning) return;
      const parsed = updateDetected();
      if (parsed.numbers.length === 0) {
        showToast(t.tabs.checker, t.checker.emptyAlert, 'warn');
        return;
      }

      const delaySec = clampNumber(delayInput.value, 1, 30, 2);
      delayInput.value = delaySec;
      settings.checkerDelay = delaySec;
      saveSettings();

      isCheckerRunning = true;
      isCheckerPaused = false;
      shouldAbortChecker = false;
      validNumbersList = [];
      invalidNumbersList = [];
      unknownNumbersList = [];

      const total = parsed.numbers.length;
      checkerJobState = {
        done: 0,
        total,
        statusText: t.checker.statusChecking,
        logs: [],
        inputText: inputArea.value
      };
      consoleEl.innerHTML = '';

      activePillRefresher = () => {
        if (isCheckerRunning) {
          updateBackgroundProgressPill({
            mode: 'checker',
            done: checkerJobState.done,
            total: checkerJobState.total,
            paused: isCheckerPaused,
            onOpen: () => openSettingsModal('checkerTab'),
            onStop: () => { shouldAbortChecker = true; }
          });
        }
      };

      syncCheckerLiveUI();
      appendLog(t.checker.startLog.replace('{count}', total), 'info');

      for (let i = 0; i < total; i++) {
        if (shouldAbortChecker) {
          appendLog(t.checker.stopLog, 'warn');
          break;
        }
        while (isCheckerPaused) {
          checkerJobState.statusText = t.checker.statusPaused;
          syncCheckerLiveUI();
          activePillRefresher();
          await sleep(400);
          if (shouldAbortChecker) break;
        }
        if (shouldAbortChecker) break;

        const phone = parsed.numbers[i];
        checkerJobState.statusText = `${t.checker.statusChecking} (+${phone} ${i + 1}/${total})`;
        syncCheckerLiveUI();
        activePillRefresher();

        const result = await checkSinglePhone(phone);
        if (result === 'valid') {
          validNumbersList.push(phone);
          appendLog(t.checker.validLog.replace('{current}', i + 1).replace('{total}', total).replace('{phone}', phone), 'success');
        } else if (result === 'invalid') {
          invalidNumbersList.push(phone);
          appendLog(t.checker.invalidLog.replace('{current}', i + 1).replace('{total}', total).replace('{phone}', phone), 'error');
        } else {
          unknownNumbersList.push(phone);
          appendLog(t.checker.unknownLog.replace('{current}', i + 1).replace('{total}', total).replace('{phone}', phone), 'warn');
        }

        checkerJobState.done = i + 1;
        syncCheckerLiveUI();

        if (checkerJobState.done < total && !shouldAbortChecker) {
          for (let d = 0; d < delaySec; d++) {
            if (shouldAbortChecker) break;
            activePillRefresher();
            await sleep(1000);
          }
        }
      }

      isCheckerRunning = false;
      isCheckerPaused = false;
      activePillRefresher = null;
      hideBackgroundProgressPill();
      const tEnd = getI18n();
      checkerJobState.statusText = shouldAbortChecker ? tEnd.checker.statusStopped : tEnd.checker.statusFinished;
      syncCheckerLiveUI();
    };

    pauseBtn.onclick = () => {
      isCheckerPaused = !isCheckerPaused;
      const t = getI18n();
      pauseBtn.textContent = isCheckerPaused ? t.checker.resumeBtn : t.checker.pauseBtn;
    };

    stopBtn.onclick = () => {
      shouldAbortChecker = true;
    };

    backdrop.querySelector('#rkCopyValidBtn').onclick = async () => {
      if (validNumbersList.length === 0) return;
      await copyToClipboard(validNumbersList.join('\n'));
      const t = getI18n();
      showToast(t.tabs.checker, t.checker.copiedToast.replace('{count}', validNumbersList.length), 'online');
    };

    backdrop.querySelector('#rkCopyInvalidBtn').onclick = async () => {
      if (invalidNumbersList.length === 0) return;
      await copyToClipboard(invalidNumbersList.join('\n'));
      const t = getI18n();
      showToast(t.tabs.checker, t.checker.copiedToast.replace('{count}', invalidNumbersList.length), 'online');
    };

    backdrop.querySelector('#rkExportCheckerCsvBtn').onclick = () => {
      const rows = [
        ...validNumbersList.map((p) => [p, 'VALID']),
        ...invalidNumbersList.map((p) => [p, 'INVALID']),
        ...unknownNumbersList.map((p) => [p, 'UNKNOWN'])
      ];
      if (rows.length === 0) return;
      const csv = csvFromRows(['Phone', 'Status'], rows);
      downloadFile(csv, `xenowa-check-${Date.now()}.csv`, 'text/csv;charset=utf-8;');
    };

    backdrop.querySelector('#rkSendValidToBlastBtn').onclick = () => {
      if (validNumbersList.length === 0) return;
      const blastTabBtn = backdrop.querySelector('.rk-tab-button[data-tab="blastTab"]');
      const blastNumbers = backdrop.querySelector('#rkBlastNumbers');
      if (blastTabBtn && blastNumbers) {
        blastNumbers.value = validNumbersList.join('\n');
        blastNumbers.dispatchEvent(new Event('input'));
        blastTabBtn.click();
        const t = getI18n();
        showToast(t.tabs.checker, t.checker.sentToBlastToast.replace('{count}', validNumbersList.length), 'online');
      }
    };
  }

  // ---- TAB 5: Auto-Responder + Rule Simulator ----
  function initAutoReplySuite(backdrop) {
    const listContainer = backdrop.querySelector('#rkAutoReplyListContainer');
    const inputKeyword = backdrop.querySelector('#rkInputRuleKeyword');
    const selectMatchType = backdrop.querySelector('#rkSelectRuleMatchType');
    const inputReplyText = backdrop.querySelector('#rkInputRuleReplyText');
    const editRuleId = backdrop.querySelector('#rkEditRuleId');
    const saveRuleBtn = backdrop.querySelector('#rkSaveRuleBtn');
    const cancelRuleBtn = backdrop.querySelector('#rkCancelRuleBtn');
    const cooldownInput = backdrop.querySelector('#rkAutoReplyCooldown');
    const formError = backdrop.querySelector('#rkAutoReplyFormError');
    const testInput = backdrop.querySelector('#rkAutoReplyTestInput');
    const testResult = backdrop.querySelector('#rkAutoReplyTestResult');

    if (cooldownInput) {
      cooldownInput.onchange = (e) => {
        const val = clampNumber(e.target.value, 1, 1440, 5);
        e.target.value = val;
        settings.autoResponderCooldown = val;
        saveSettings();
      };
    }

    // Business-Hours Schedule controls
    const schedEnabled = backdrop.querySelector('#rkSchedEnabled');
    const schedMode = backdrop.querySelector('#rkSchedMode');
    const schedStart = backdrop.querySelector('#rkSchedStart');
    const schedEnd = backdrop.querySelector('#rkSchedEnd');
    const schedDayWrap = backdrop.querySelector('#rkSchedDays');

    const saveSchedulePatch = (patch) => {
      const merged = { ...(settings.autoReplySchedule || {}), ...patch };
      settings.autoReplySchedule = sanitizeAutoReplySchedule(merged);
      saveSettings();
    };

    if (schedEnabled && schedMode && schedStart && schedEnd && schedDayWrap) {
      const curSched = sanitizeAutoReplySchedule(settings.autoReplySchedule);
      schedEnabled.checked = curSched.enabled;
      schedMode.value = curSched.mode;
      schedStart.value = curSched.start;
      schedEnd.value = curSched.end;
      const dayLabels = getI18n().autoReply.scheduleDays;
      schedDayWrap.innerHTML = dayLabels.map((lbl, idx) =>
        `<button type="button" class="rk-day-chip ${curSched.days.includes(idx) ? 'active' : ''}" data-day="${idx}">${escapeHtml(lbl)}</button>`
      ).join('');
      schedDayWrap.querySelectorAll('.rk-day-chip').forEach((chip) => {
        chip.onclick = () => {
          chip.classList.toggle('active');
          const activeDays = Array.from(schedDayWrap.querySelectorAll('.rk-day-chip.active')).map((c) => Number(c.dataset.day));
          if (activeDays.length === 0) {
            chip.classList.add('active');
            return;
          }
          saveSchedulePatch({ days: activeDays });
        };
      });
      schedEnabled.onchange = (e) => saveSchedulePatch({ enabled: e.target.checked });
      schedMode.onchange = (e) => saveSchedulePatch({ mode: e.target.value });
      schedStart.onchange = (e) => saveSchedulePatch({ start: e.target.value });
      schedEnd.onchange = (e) => saveSchedulePatch({ end: e.target.value });
    }

    function matchLabel(type) {
      const t = getI18n();
      if (type === 'exact') return t.autoReply.matchExact;
      if (type === 'startsWith') return t.autoReply.matchStartsWith;
      if (type === 'word') return t.autoReply.matchWord;
      return t.autoReply.matchContains;
    }

    function renderRules() {
      const t = getI18n();
      if (!settings.autoReplyRules || settings.autoReplyRules.length === 0) {
        listContainer.innerHTML = `<div class="rk-empty-state">${escapeHtml(t.autoReply.emptyNotice)}</div>`;
        return;
      }

      listContainer.innerHTML = settings.autoReplyRules.map((rule) => `
        <div class="rk-autoreply-item" data-id="${escapeHtml(rule.id)}">
          <div style="display:flex; align-items:center; gap:8px; flex-shrink:0;">
            <label class="rk-switch" style="transform:scale(0.82); margin:0;">
              <input type="checkbox" class="rk-rule-toggle" data-id="${escapeHtml(rule.id)}" ${rule.enabled ? 'checked' : ''}>
              <span class="rk-slider"></span>
            </label>
            <span class="rk-autoreply-keyword">${escapeHtml(rule.keyword)}</span>
            <span class="rk-match-pill">${escapeHtml(matchLabel(rule.matchType))}</span>
            ${(Number(rule.hits) || 0) > 0 ? `<span class="rk-match-pill">${escapeHtml(t.autoReply.hitsLabel.replace('{count}', rule.hits))}</span>` : ''}
          </div>
          <div class="rk-autoreply-text" title="${escapeHtml(rule.replyText)}">${escapeHtml(rule.replyText)}</div>
          <div style="display:flex; gap:5px; flex-shrink:0;">
            <button type="button" class="rk-action-icon-btn edit-rule-btn" data-id="${escapeHtml(rule.id)}">${escapeHtml(t.autotext.editBtn)}</button>
            <button type="button" class="rk-action-icon-btn delete delete-rule-btn" data-id="${escapeHtml(rule.id)}">${escapeHtml(t.autotext.deleteBtn)}</button>
          </div>
        </div>
      `).join('');

      listContainer.querySelectorAll('.rk-rule-toggle').forEach((sw) => {
        sw.onchange = (e) => {
          const rule = settings.autoReplyRules.find((r) => r.id === sw.dataset.id);
          if (rule) {
            rule.enabled = e.target.checked;
            saveSettings();
          }
        };
      });

      listContainer.querySelectorAll('.edit-rule-btn').forEach((btn) => {
        btn.onclick = () => {
          const rule = settings.autoReplyRules.find((r) => r.id === btn.dataset.id);
          if (!rule) return;
          editRuleId.value = rule.id;
          inputKeyword.value = rule.keyword;
          selectMatchType.value = rule.matchType || 'contains';
          inputReplyText.value = rule.replyText;
          formError.textContent = '';
          cancelRuleBtn.style.display = 'inline-flex';
          inputKeyword.focus();
        };
      });

      listContainer.querySelectorAll('.delete-rule-btn').forEach((btn) => {
        btn.onclick = async () => {
          const rule = settings.autoReplyRules.find((r) => r.id === btn.dataset.id);
          if (!rule) return;
          const tNow = getI18n();
          const confirmed = await showConfirmDialog(
            tNow.tabs.autoReply,
            tNow.autoReply.deleteConfirm.replace('{keyword}', rule.keyword),
            { confirmLabel: tNow.autotext.deleteBtn, danger: true }
          );
          if (!confirmed) return;
          settings.autoReplyRules = settings.autoReplyRules.filter((r) => r.id !== rule.id);
          saveSettings();
          renderRules();
          showToast(tNow.autoReply.title, tNow.autoReply.toastDeleted, 'online');
        };
      });
    }

    renderRules();

    cancelRuleBtn.onclick = () => {
      editRuleId.value = '';
      inputKeyword.value = '';
      inputReplyText.value = '';
      formError.textContent = '';
      cancelRuleBtn.style.display = 'none';
    };

    saveRuleBtn.onclick = () => {
      const t = getI18n();
      const keyword = inputKeyword.value.trim();
      const matchType = selectMatchType.value;
      const replyText = inputReplyText.value.trim();
      const id = editRuleId.value;

      if (!keyword || !replyText) {
        formError.textContent = t.autoReply.validationErr;
        return;
      }

      if (id) {
        const rule = settings.autoReplyRules.find((r) => r.id === id);
        if (rule) {
          rule.keyword = keyword;
          rule.matchType = matchType;
          rule.replyText = replyText;
        }
      } else {
        settings.autoReplyRules.push({
          id: `ar_${Date.now()}`,
          keyword,
          matchType,
          replyText,
          enabled: true
        });
      }

      saveSettings();
      cancelRuleBtn.click();
      renderRules();
      showToast(t.autoReply.title, t.autoReply.toastSaved, 'online');
    };

    const runSimulation = () => {
      const t = getI18n();
      const sample = (testInput.value || '').trim();
      if (!sample) {
        testResult.textContent = '';
        return;
      }
      const matched = matchAutoReplyRule(sample, settings.autoReplyRules);
      if (!matched) {
        testResult.style.color = 'var(--rk-text-secondary)';
        testResult.textContent = t.autoReply.testNoMatch;
      } else {
        testResult.style.color = 'var(--rk-emerald)';
        testResult.textContent = t.autoReply.testMatched
          .replace('{keyword}', matched.keyword)
          .replace('{type}', matchLabel(matched.matchType))
          .replace('{reply}', formatTemplate(resolveSpintax(matched.replyText)));
      }
    };

    backdrop.querySelector('#rkAutoReplyTestBtn').onclick = runSimulation;
    testInput.onkeydown = (e) => {
      if (e.key === 'Enter') runSimulation();
    };
  }

  // ---- TAB 6: Contact & Group Exporter ----
  function initExportSuite(backdrop) {
    const fetchGroupBtn = backdrop.querySelector('#rkFetchGroupMembersBtn');
    const fetchChatsBtn = backdrop.querySelector('#rkFetchChatContactsBtn');
    const resultsSection = backdrop.querySelector('#rkExportResultsSection');
    const tableBody = backdrop.querySelector('#rkExportTableBody');
    const countBadge = backdrop.querySelector('#rkExportCountBadge');
    const searchInput = backdrop.querySelector('#rkExportSearch');
    const sortSelect = backdrop.querySelector('#rkExportSort');

    function getFilteredContacts() {
      const q = (activeExportSearch || '').trim().toLowerCase();
      const filtered = !q
        ? exportedContactsList
        : exportedContactsList.filter(
            (c) => (c.name || '').toLowerCase().includes(q) || (c.phone || '').includes(q)
          );
      return sortContacts(filtered, sortSelect?.value || 'name_asc');
    }

    function renderExportTable() {
      const t = getI18n();
      const list = getFilteredContacts();
      countBadge.textContent = t.export.countLabel.replace('{count}', list.length);
      tableBody.innerHTML = list.map((c, i) => `
        <tr>
          <td style="color:var(--rk-text-secondary);">${i + 1}</td>
          <td>${escapeHtml(c.name || t.export.unnamed)}</td>
          <td style="font-family:var(--rk-mono); color:var(--rk-emerald);">${escapeHtml(c.phone)}</td>
          <td style="color:var(--rk-text-secondary);">${escapeHtml(c.role || t.export.roleContact)}</td>
        </tr>
      `).join('');
      resultsSection.style.display = 'block';
    }

    if (searchInput) {
      searchInput.oninput = () => {
        activeExportSearch = searchInput.value;
        renderExportTable();
      };
    }
    if (sortSelect) {
      sortSelect.onchange = renderExportTable;
    }

    fetchGroupBtn.onclick = async () => {
      const t = getI18n();
      const chatHeader = document.querySelector('#main header');
      if (!chatHeader) {
        showToast(t.export.groupTitle, t.export.noGroupOpenAlert, 'warn');
        return;
      }

      fetchGroupBtn.textContent = t.export.fetchGroupLoading;
      fetchGroupBtn.disabled = true;

      try {
        const extracted = new Map();

        // Method A: Visible header subtitle numbers
        const subtitleEl = chatHeader.querySelector('span[title]');
        if (subtitleEl && subtitleEl.title) {
          subtitleEl.title.split(',').forEach((part) => {
            const clean = normalizePhone(part, settings.defaultCountryCode);
            if (clean.length >= 8 && clean.length <= 16) {
              extracted.set(clean, { phone: clean, name: part.trim(), role: t.export.roleMember });
            }
          });
        }

        // Method B: Specifically target group/chat info drawer (avoid generic <section>)
        let drawer = document.querySelector('[data-testid="group-info-drawer"]') ||
                     document.querySelector('[data-testid="chat-info-drawer"]');

        if (!drawer) {
          chatHeader.click();
          await sleep(650);
          drawer = document.querySelector('[data-testid="group-info-drawer"]') ||
                   document.querySelector('[data-testid="chat-info-drawer"]');
        }

        if (drawer) {
          drawer.querySelectorAll('div[role="listitem"]').forEach((item) => {
            const text = item.textContent || '';
            const match = text.match(/(\+?\d[\d\s\-()]{7,}\d)/);
            if (!match) return;
            const clean = normalizePhone(match[1], settings.defaultCountryCode);
            if (clean.length < 8 || clean.length > 16) return;

            const nameEl = item.querySelector('span[title]') || item.querySelector('span[dir="auto"]');
            const rawName = nameEl ? (nameEl.title || nameEl.textContent || '').trim() : '';
            const isAdmin = /\badmin\b/i.test(text);

            extracted.set(clean, {
              phone: clean,
              name: rawName && rawName !== match[1].trim() ? rawName : t.export.roleContact,
              role: isAdmin ? t.export.roleAdmin : t.export.roleMember
            });
          });
        }

        const list = Array.from(extracted.values());
        if (list.length === 0) {
          showToast(t.export.groupTitle, t.export.noMembersFound, 'warn', { duration: 5000 });
        } else {
          exportedContactsList = list;
          activeExportSearch = '';
          if (searchInput) searchInput.value = '';
          renderExportTable();
          showToast(t.export.groupTitle, t.export.membersFoundToast.replace('{count}', list.length), 'online');
        }
      } catch (err) {
        showToast(t.export.groupTitle, t.export.fetchErrorPrefix + err.message, 'error');
      } finally {
        fetchGroupBtn.textContent = getI18n().export.fetchGroupBtn;
        fetchGroupBtn.disabled = false;
      }
    };

    fetchChatsBtn.onclick = () => {
      const t = getI18n();
      fetchChatsBtn.textContent = t.export.fetchChatsLoading;
      fetchChatsBtn.disabled = true;

      try {
        const extracted = new Map();
        document.querySelectorAll('#pane-side div[role="listitem"]').forEach((item) => {
          const titleEl = item.querySelector('span[title]') || item.querySelector('span[dir="auto"]');
          if (!titleEl) return;
          const rawTitle = (titleEl.title || titleEl.textContent || '').trim();
          const digitsOnly = rawTitle.replace(/[^\d+]/g, '');
          if (/^\+?\d{8,15}$/.test(digitsOnly)) {
            const clean = normalizePhone(digitsOnly, settings.defaultCountryCode);
            if (clean.length >= 8) {
              extracted.set(clean, { phone: clean, name: rawTitle, role: t.export.roleContact });
            }
          }
        });

        const list = Array.from(extracted.values());
        if (list.length === 0) {
          showToast(t.export.chatTitle, t.export.noChatsFound, 'warn');
        } else {
          exportedContactsList = list;
          activeExportSearch = '';
          if (searchInput) searchInput.value = '';
          renderExportTable();
          showToast(t.export.chatTitle, t.export.membersFoundToast.replace('{count}', list.length), 'online');
        }
      } catch (err) {
        showToast(t.export.chatTitle, t.export.fetchErrorPrefix + err.message, 'error');
      } finally {
        fetchChatsBtn.textContent = getI18n().export.fetchChatsBtn;
        fetchChatsBtn.disabled = false;
      }
    };

    backdrop.querySelector('#rkDownloadCsvBtn').onclick = () => {
      const list = getFilteredContacts();
      if (list.length === 0) return;
      const t = getI18n();
      const csv = csvFromRows(
        [t.export.tableColName, t.export.tableColPhone, t.export.tableColRole],
        list.map((c) => [c.name || '', c.phone, c.role || ''])
      );
      downloadFile(csv, `xenowa-contacts-${Date.now()}.csv`, 'text/csv;charset=utf-8;');
    };

    backdrop.querySelector('#rkDownloadTxtBtn').onclick = () => {
      const list = getFilteredContacts();
      if (list.length === 0) return;
      downloadFile(list.map((c) => c.phone).join('\n'), `xenowa-numbers-${Date.now()}.txt`, 'text/plain;charset=utf-8;');
    };

    backdrop.querySelector('#rkDownloadVcfBtn').onclick = () => {
      const list = getFilteredContacts();
      if (list.length === 0) return;
      downloadFile(vcardFromContacts(list), `xenowa-contacts-${Date.now()}.vcf`, 'text/vcard;charset=utf-8;');
    };

    backdrop.querySelector('#rkCopyExportBtn').onclick = async () => {
      const list = getFilteredContacts();
      if (list.length === 0) return;
      await copyToClipboard(list.map((c) => c.phone).join('\n'));
      const t = getI18n();
      showToast(t.tabs.export, t.export.copiedToast.replace('{count}', list.length), 'online');
    };

    backdrop.querySelector('#rkExportToBlastBtn').onclick = () => {
      const list = getFilteredContacts();
      if (list.length === 0) return;
      const blastTabBtn = backdrop.querySelector('.rk-tab-button[data-tab="blastTab"]');
      const blastNumbers = backdrop.querySelector('#rkBlastNumbers');
      if (blastTabBtn && blastNumbers) {
        blastNumbers.value = list.map((c) => c.phone).join('\n');
        blastNumbers.dispatchEvent(new Event('input'));
        blastTabBtn.click();
        const t = getI18n();
        showToast(t.tabs.export, t.export.transferredToast.replace('{count}', list.length).replace('{tab}', t.tabs.blast), 'online');
      }
    };

    backdrop.querySelector('#rkExportToCheckerBtn').onclick = () => {
      const list = getFilteredContacts();
      if (list.length === 0) return;
      const checkerTabBtn = backdrop.querySelector('.rk-tab-button[data-tab="checkerTab"]');
      const checkerNumbers = backdrop.querySelector('#rkCheckerInputNumbers');
      if (checkerTabBtn && checkerNumbers) {
        checkerNumbers.value = list.map((c) => c.phone).join('\n');
        checkerNumbers.dispatchEvent(new Event('input'));
        checkerTabBtn.click();
        const t = getI18n();
        showToast(t.tabs.export, t.export.transferredToast.replace('{count}', list.length).replace('{tab}', t.tabs.checker), 'online');
      }
    };
  }

  // ---- TAB 7: Contact Notes (Mini Local CRM) ----
  function initNotesSuite(backdrop) {
    const listEl = backdrop.querySelector('#rkNotesList');
    const countEl = backdrop.querySelector('#rkNotesCount');
    const searchInput = backdrop.querySelector('#rkNotesSearch');
    const tagFilter = backdrop.querySelector('#rkNotesTagFilter');
    const editId = backdrop.querySelector('#rkEditNoteId');
    const contactInput = backdrop.querySelector('#rkNoteContactInput');
    const phoneInput = backdrop.querySelector('#rkNotePhoneInput');
    const tagSelect = backdrop.querySelector('#rkNoteTagSelect');
    const textInput = backdrop.querySelector('#rkNoteTextInput');
    const formError = backdrop.querySelector('#rkNoteFormError');
    const cancelBtn = backdrop.querySelector('#rkCancelNoteBtn');

    function renderNotes() {
      const t = getI18n();
      const notes = Array.isArray(settings.contactNotes) ? settings.contactNotes : [];
      countEl.textContent = String(notes.length);

      const q = (searchInput.value || '').trim().toLowerCase();
      const selectedTag = tagFilter.value || 'all';

      const filtered = notes.filter((n) => {
        if (selectedTag !== 'all' && n.tag !== selectedTag) return false;
        if (!q) return true;
        return (
          n.contact.toLowerCase().includes(q) ||
          (n.phone || '').toLowerCase().includes(q) ||
          n.note.toLowerCase().includes(q)
        );
      });

      if (notes.length === 0) {
        listEl.innerHTML = `<div class="rk-empty-state">${escapeHtml(t.notes.emptyNotice)}</div>`;
        return;
      }
      if (filtered.length === 0) {
        listEl.innerHTML = `<div class="rk-empty-state">${escapeHtml(t.notes.noMatchNotice)}</div>`;
        return;
      }

      listEl.innerHTML = filtered.map((n) => {
        const tagLabel = t.notes.tags[n.tag] || n.tag;
        const when = new Date(n.updatedAt).toLocaleString();
        return `
          <div class="rk-note-card" data-note-id="${escapeHtml(n.id)}">
            <div class="rk-note-header">
              <div class="rk-note-meta">
                <span class="rk-note-contact">${escapeHtml(n.contact)}</span>
                ${n.phone ? `<span class="rk-note-phone">${escapeHtml(n.phone)}</span>` : ''}
                <span class="rk-tag-badge ${escapeHtml(n.tag)}">${escapeHtml(tagLabel)}</span>
              </div>
              <div style="display:flex; gap:5px;">
                <button type="button" class="rk-action-icon-btn edit-note-btn" data-id="${escapeHtml(n.id)}">${escapeHtml(t.autotext.editBtn)}</button>
                <button type="button" class="rk-action-icon-btn delete delete-note-btn" data-id="${escapeHtml(n.id)}">${escapeHtml(t.autotext.deleteBtn)}</button>
              </div>
            </div>
            <div class="rk-note-body">${escapeHtml(n.note)}</div>
            <div class="rk-note-time">${escapeHtml(when)}</div>
          </div>
        `;
      }).join('');

      listEl.querySelectorAll('.edit-note-btn').forEach((btn) => {
        btn.onclick = () => {
          const item = (settings.contactNotes || []).find((n) => n.id === btn.dataset.id);
          if (!item) return;
          editId.value = item.id;
          contactInput.value = item.contact;
          phoneInput.value = item.phone || '';
          tagSelect.value = item.tag || 'general';
          textInput.value = item.note;
          formError.textContent = '';
          cancelBtn.style.display = 'inline-flex';
          textInput.focus();
        };
      });

      listEl.querySelectorAll('.delete-note-btn').forEach((btn) => {
        btn.onclick = async () => {
          const item = (settings.contactNotes || []).find((n) => n.id === btn.dataset.id);
          if (!item) return;
          const tNow = getI18n();
          const confirmed = await showConfirmDialog(
            tNow.tabs.notes,
            tNow.notes.deleteConfirm.replace('{contact}', item.contact),
            { confirmLabel: tNow.autotext.deleteBtn, danger: true }
          );
          if (!confirmed) return;
          settings.contactNotes = (settings.contactNotes || []).filter((n) => n.id !== item.id);
          saveSettings();
          renderNotes();
          showToast(tNow.tabs.notes, tNow.notes.deletedToast, 'online');
        };
      });
    }

    const resetForm = () => {
      editId.value = '';
      contactInput.value = '';
      phoneInput.value = '';
      tagSelect.value = 'general';
      textInput.value = '';
      formError.textContent = '';
      cancelBtn.style.display = 'none';
    };

    backdrop.querySelector('#rkUseActiveChatBtn').onclick = () => {
      const title = getActiveChatHeaderTitle();
      if (!title) {
        showToast(getI18n().tabs.notes, getI18n().notes.noActiveChatToast, 'warn');
        return;
      }
      contactInput.value = title;
      const digits = title.replace(/[^\d+]/g, '');
      if (/^\+?\d{7,16}$/.test(digits)) {
        phoneInput.value = normalizePhone(digits, settings.defaultCountryCode);
      }
      textInput.focus();
    };

    cancelBtn.onclick = resetForm;

    backdrop.querySelector('#rkSaveNoteBtn').onclick = () => {
      const t = getI18n();
      const contact = contactInput.value.trim();
      const phone = phoneInput.value.trim().replace(/[^\d+]/g, '');
      const tag = CONTACT_NOTE_TAGS.includes(tagSelect.value) ? tagSelect.value : 'general';
      const note = textInput.value.trim();

      if (!contact || !note) {
        formError.textContent = t.notes.validationErr;
        return;
      }

      if (!Array.isArray(settings.contactNotes)) settings.contactNotes = [];
      const id = editId.value;
      if (id) {
        const existing = settings.contactNotes.find((n) => n.id === id);
        if (existing) {
          existing.contact = contact;
          existing.phone = phone;
          existing.tag = tag;
          existing.note = note;
          existing.updatedAt = new Date().toISOString();
        }
      } else {
        settings.contactNotes.unshift({
          id: `note_${Date.now()}`,
          contact,
          phone,
          tag,
          note,
          updatedAt: new Date().toISOString()
        });
      }

      saveSettings();
      resetForm();
      renderNotes();
      showToast(t.tabs.notes, t.notes.savedToast, 'online');
    };

    backdrop.querySelector('#rkExportNotesCsvBtn').onclick = () => {
      const notes = settings.contactNotes || [];
      if (notes.length === 0) return;
      const csv = csvFromRows(
        ['Contact', 'Phone', 'Tag', 'Note', 'UpdatedAt'],
        notes.map((n) => [n.contact, n.phone || '', n.tag, n.note, n.updatedAt])
      );
      downloadFile(csv, `xenowa-notes-${Date.now()}.csv`, 'text/csv;charset=utf-8;');
    };

    searchInput.oninput = renderNotes;
    tagFilter.onchange = renderNotes;
    renderNotes();

    // Local Desktop Reminders section inside Notes tab
    const remTitleInput = backdrop.querySelector('#rkReminderTitleInput');
    const remPhoneInput = backdrop.querySelector('#rkReminderPhoneInput');
    const remDueInput = backdrop.querySelector('#rkReminderDueInput');
    const remError = backdrop.querySelector('#rkReminderFormError');
    const remListEl = backdrop.querySelector('#rkRemindersList');

    if (remDueInput && !remDueInput.value) {
      remDueInput.value = buildQuickReminderLocalValue('1h');
    }

    backdrop.querySelectorAll('.rk-quick-time-chip').forEach((chip) => {
      chip.onclick = () => {
        if (remDueInput) {
          remDueInput.value = buildQuickReminderLocalValue(chip.dataset.preset);
        }
      };
    });

    const renderReminders = () => {
      if (!remListEl) return;
      const t = getI18n();
      const list = Array.isArray(settings.reminders) ? settings.reminders : [];
      if (list.length === 0) {
        remListEl.innerHTML = `<div class="rk-empty-state">${escapeHtml(t.notes.reminderEmpty)}</div>`;
        return;
      }
      remListEl.innerHTML = list.map((r) => `
        <div class="rk-note-card" data-rem-id="${escapeHtml(r.id)}">
          <div class="rk-note-header">
            <div class="rk-note-meta">
              <span class="rk-note-contact">${escapeHtml(r.title)}</span>
              ${r.phone ? `<span class="rk-note-phone">+${escapeHtml(r.phone.replace(/^\+/, ''))}</span>` : ''}
              <span class="rk-tag-badge ${r.fired ? 'paid' : 'followup'}">${escapeHtml(r.fired ? t.notes.reminderFiredBadge : t.notes.reminderPendingBadge)}</span>
            </div>
            <div style="display:flex; gap:5px;">
              ${r.phone ? `<button type="button" class="rk-action-icon-btn open-rem-chat-btn" data-phone="${escapeHtml(r.phone)}">${escapeHtml(t.notes.reminderOpenChatBtn)}</button>` : ''}
              <button type="button" class="rk-action-icon-btn delete del-rem-btn" data-id="${escapeHtml(r.id)}">${escapeHtml(t.autotext.deleteBtn)}</button>
            </div>
          </div>
          <div class="rk-note-time">${escapeHtml(new Date(r.dueAt).toLocaleString())}</div>
        </div>
      `).join('');

      remListEl.querySelectorAll('.open-rem-chat-btn').forEach((btn) => {
        btn.onclick = () => {
          openChatForPhone(btn.dataset.phone);
          backdrop.remove();
        };
      });
      remListEl.querySelectorAll('.del-rem-btn').forEach((btn) => {
        btn.onclick = () => {
          settings.reminders = (settings.reminders || []).filter((r) => r.id !== btn.dataset.id);
          saveSettings();
          renderReminders();
        };
      });
    };

    const addRemBtn = backdrop.querySelector('#rkAddReminderBtn');
    if (addRemBtn) {
      addRemBtn.onclick = () => {
        const t = getI18n();
        const title = (remTitleInput?.value || '').trim();
        const phone = (remPhoneInput?.value || '').trim().replace(/[^\d+]/g, '');
        const dueMs = Date.parse(remDueInput?.value || '');
        if (!title || Number.isNaN(dueMs)) {
          if (remError) remError.textContent = t.notes.reminderValidationErr;
          return;
        }
        if (remError) remError.textContent = '';
        settings.reminders = sanitizeReminders([
          ...(settings.reminders || []),
          { id: `rem_${Date.now()}`, title, phone, dueAt: new Date(dueMs).toISOString(), fired: false }
        ]);
        saveSettings();
        if (remTitleInput) remTitleInput.value = '';
        if (remPhoneInput) remPhoneInput.value = '';
        renderReminders();
        showToast(t.notes.remindersTitle, t.notes.reminderSavedToast, 'online');
      };
    }

    renderReminders();
  }

  // ---- TAB: Power-User Local Tools ----
  function initToolsSuite(backdrop) {
    // 1. Phone List Set Calculator
    const listA = backdrop.querySelector('#rkToolSetA');
    const listB = backdrop.querySelector('#rkToolSetB');
    const opSel = backdrop.querySelector('#rkToolSetOp');
    const setOut = backdrop.querySelector('#rkToolSetOut');
    const setSum = backdrop.querySelector('#rkToolSetSummary');
    const runSetBtn = backdrop.querySelector('#rkToolSetRunBtn');
    const copySetBtn = backdrop.querySelector('#rkToolSetCopyBtn');
    const sendSetBtn = backdrop.querySelector('#rkToolSetToBlastBtn');

    if (runSetBtn && listA && listB && opSel && setOut && setSum) {
      runSetBtn.onclick = () => {
        const res = computePhoneSetOp(listA.value, listB.value, opSel.value, settings.defaultCountryCode);
        setOut.value = res.result.join('\n');
        setSum.textContent = getI18n().tools.setOpSummary
          .replace('{a}', res.countA)
          .replace('{b}', res.countB)
          .replace('{r}', res.result.length);
      };
    }
    if (copySetBtn && setOut) {
      copySetBtn.onclick = async () => {
        if (!setOut.value.trim()) return;
        await copyToClipboard(setOut.value);
        showToast(getI18n().tabs.tools, getI18n().tools.copiedToast, 'online');
      };
    }
    if (sendSetBtn && setOut) {
      sendSetBtn.onclick = () => {
        if (!setOut.value.trim()) return;
        const blastTabBtn = backdrop.querySelector('.rk-tab-button[data-tab="blastTab"]');
        const blastNumbers = backdrop.querySelector('#rkBlastNumbers');
        if (blastTabBtn && blastNumbers) {
          blastNumbers.value = setOut.value;
          blastNumbers.dispatchEvent(new Event('input'));
          blastTabBtn.click();
        }
      };
    }

    // 2. Text Transformer & URL Tracking Cleaner + Long Message Splitter
    const fmtInput = backdrop.querySelector('#rkToolFmtInput');
    const splitMax = backdrop.querySelector('#rkToolSplitMax');
    const splitOut = backdrop.querySelector('#rkToolSplitOut');

    backdrop.querySelectorAll('[data-fmt-action]').forEach((btn) => {
      btn.onclick = () => {
        if (!fmtInput) return;
        fmtInput.value = transformText(fmtInput.value, btn.dataset.fmtAction);
      };
    });

    const cleanLinksBtn = backdrop.querySelector('#rkToolCleanLinksBtn');
    if (cleanLinksBtn && fmtInput) {
      cleanLinksBtn.onclick = () => {
        fmtInput.value = cleanTrackingParamsInText(fmtInput.value);
      };
    }

    const splitBtn = backdrop.querySelector('#rkToolSplitBtn');
    if (splitBtn && fmtInput && splitOut) {
      splitBtn.onclick = () => {
        const parts = splitLongMessage(fmtInput.value, splitMax?.value || 800, true);
        splitOut.innerHTML = parts.map((chunk) => `
          <div class="rk-sample-item">${escapeHtml(chunk)}</div>
        `).join('');
        splitOut.style.display = parts.length > 0 ? 'flex' : 'none';
      };
    }

    const insertComposerBtn = backdrop.querySelector('#rkToolInsertComposerBtn');
    if (insertComposerBtn && fmtInput) {
      insertComposerBtn.onclick = () => {
        const t = getI18n();
        const text = fmtInput.value;
        if (!text.trim()) return;
        const composer = document.querySelector('#main footer div[contenteditable="true"]') ||
                         document.querySelector('#main footer div[role="textbox"]');
        if (!composer) {
          showToast(t.tabs.tools, t.tools.noComposerToast, 'warn');
          return;
        }
        composer.focus();
        document.execCommand('insertText', false, text);
        showToast(t.tabs.tools, t.tools.insertedToast, 'online');
        backdrop.remove();
      };
    }

    // 3. Active Chat Entity Extractor & DOM Stats
    const scanChatBtn = backdrop.querySelector('#rkToolScanChatBtn');
    const statsGrid = backdrop.querySelector('#rkToolChatStats');
    const entityWrap = backdrop.querySelector('#rkToolEntitiesWrap');
    const sendExtractedBtn = backdrop.querySelector('#rkToolExtractedToCheckerBtn');
    let extractedPhonesCache = [];

    if (scanChatBtn && statsGrid && entityWrap) {
      scanChatBtn.onclick = () => {
        const t = getI18n();
        const mainEl = document.querySelector('#main');
        if (!mainEl) {
          showToast(t.tabs.tools, t.tools.noComposerToast, 'warn');
          return;
        }
        const msgContainers = mainEl.querySelectorAll('div[data-testid="msg-container"], .message-in, .message-out');
        let inCount = 0;
        let outCount = 0;
        let mediaCount = 0;
        const texts = [];
        msgContainers.forEach((node) => {
          if (node.classList?.contains('message-in')) inCount++;
          else if (node.classList?.contains('message-out')) outCount++;
          if (node.querySelector('img[src], video[src], audio')) mediaCount++;
          const txt = (node.innerText || '').trim();
          if (txt) texts.push(txt);
        });
        const joined = texts.join('\n');
        const wordCount = joined.trim() ? joined.trim().split(/\s+/).length : 0;
        const entities = extractEntitiesFromText(joined, settings.defaultCountryCode);
        extractedPhonesCache = entities.phones;

        statsGrid.innerHTML = `
          <div class="rk-stat-card"><div class="rk-stat-value">${msgContainers.length}</div><div class="rk-stat-label">${escapeHtml(t.tools.statsMessages)}</div></div>
          <div class="rk-stat-card"><div class="rk-stat-value">${inCount} / ${outCount}</div><div class="rk-stat-label">${escapeHtml(t.tools.statsInOut)}</div></div>
          <div class="rk-stat-card"><div class="rk-stat-value">${wordCount}</div><div class="rk-stat-label">${escapeHtml(t.tools.statsWords)}</div></div>
          <div class="rk-stat-card"><div class="rk-stat-value">${mediaCount}</div><div class="rk-stat-label">${escapeHtml(t.tools.statsMedia)}</div></div>
        `;
        statsGrid.style.display = 'grid';

        const makeBox = (label, items) => items.length > 0
          ? `<div class="rk-entity-box"><div class="rk-entity-title">${escapeHtml(label)} (${items.length})</div><div class="rk-entity-list">${escapeHtml(items.join('\n'))}</div></div>`
          : '';
        entityWrap.innerHTML = [
          makeBox(t.tools.urlsLabel, entities.urls),
          makeBox(t.tools.phonesLabel, entities.phones),
          makeBox(t.tools.emailsLabel, entities.emails),
          makeBox(t.tools.hashtagsLabel, entities.hashtags)
        ].join('');
        entityWrap.style.display = 'flex';
        if (sendExtractedBtn) {
          sendExtractedBtn.style.display = extractedPhonesCache.length > 0 ? 'inline-flex' : 'none';
        }
      };
    }
    if (sendExtractedBtn) {
      sendExtractedBtn.onclick = () => {
        if (extractedPhonesCache.length === 0) return;
        const checkerTabBtn = backdrop.querySelector('.rk-tab-button[data-tab="checkerTab"]');
        const checkerInput = backdrop.querySelector('#rkCheckerInputNumbers');
        if (checkerTabBtn && checkerInput) {
          checkerInput.value = extractedPhonesCache.join('\n');
          checkerInput.dispatchEvent(new Event('input'));
          checkerTabBtn.click();
        }
      };
    }

    // 4. wa.me Click-to-Chat Link Builder
    const waPhone = backdrop.querySelector('#rkToolWaMePhone');
    const waText = backdrop.querySelector('#rkToolWaMeText');
    const waGenBtn = backdrop.querySelector('#rkToolWaMeGenBtn');
    const waOut = backdrop.querySelector('#rkToolWaMeOut');
    const waCopyBtn = backdrop.querySelector('#rkToolWaMeCopyBtn');

    if (waGenBtn && waPhone && waOut) {
      waGenBtn.onclick = () => {
        const link = buildWaMeLink(waPhone.value, waText?.value || '', settings.defaultCountryCode);
        if (!link) {
          showToast(getI18n().tabs.tools, getI18n().directChat.invalidNotice, 'warn');
          return;
        }
        waOut.textContent = link;
        waOut.style.display = 'block';
        if (waCopyBtn) waCopyBtn.style.display = 'inline-flex';
      };
    }
    if (waCopyBtn && waOut) {
      waCopyBtn.onclick = async () => {
        if (!waOut.textContent) return;
        await copyToClipboard(waOut.textContent);
        showToast(getI18n().tabs.tools, getI18n().tools.copiedToast, 'online');
      };
    }
  }

  // ---- TAB 8: Desktop, Profiles & Diagnostics ----
  async function initDesktopSuite(backdrop) {
    const infoGrid = backdrop.querySelector('#rkDesktopInfoGrid');
    const profilesListEl = backdrop.querySelector('#rkDesktopProfilesList');
    const minTrayToggle = backdrop.querySelector('#rkToggleMinimizeToTray');
    const nativeNotifToggle = backdrop.querySelector('#rkToggleNativeNotif');
    const alwaysOnTopToggle = backdrop.querySelector('#rkToggleAlwaysOnTop');
    const launchAtLoginToggle = backdrop.querySelector('#rkToggleLaunchAtLogin');
    const hwAccelToggle = backdrop.querySelector('#rkToggleHwAccel');
    const contentProtToggle = backdrop.querySelector('#rkToggleContentProtection');
    const bossKeyToggle = backdrop.querySelector('#rkToggleGlobalBossKey');
    const opacitySlider = backdrop.querySelector('#rkWindowOpacitySlider');
    const opacityValueEl = backdrop.querySelector('#rkWindowOpacityValue');
    const spellSelect = backdrop.querySelector('#rkSelectSpellLang');
    const zoomValueEl = backdrop.querySelector('#rkZoomValue');
    const openDataBtn = backdrop.querySelector('#rkOpenUserDataBtn');
    const addProfileInput = backdrop.querySelector('#rkAddProfileName');
    const addProfileBtn = backdrop.querySelector('#rkAddProfileBtn');
    const diagListEl = backdrop.querySelector('#rkDiagnosticsList');
    const copyDiagBtn = backdrop.querySelector('#rkCopyDiagBtn');
    const saveDiagFileBtn = backdrop.querySelector('#rkSaveDiagFileBtn');
    const storageListEl = backdrop.querySelector('#rkStorageStatsList');
    const storageRefreshBtn = backdrop.querySelector('#rkRefreshStorageBtn');

    let lastDiagReport = '';

    const info = window.electronAPI?.getAppInfo
      ? await window.electronAPI.getAppInfo().catch(() => null)
      : null;
    const prefs = window.electronAPI?.getDesktopPrefs
      ? await window.electronAPI.getDesktopPrefs().catch(() => null)
      : null;

    if (typeof info?.zoomFactor === 'number') {
      currentZoomFactor = info.zoomFactor;
    }

    const t = getI18n();
    const version = info?.version || BOOTSTRAP.appVersion || '3.0.0';
    const electronVer = info?.electron || BOOTSTRAP.electronVersion || '-';
    const chromeVer = info?.chrome || BOOTSTRAP.chromeVersion || '-';
    const nodeVer = info?.node || BOOTSTRAP.nodeVersion || '-';

    if (infoGrid) {
      infoGrid.innerHTML = `
        <div class="rk-info-cell"><div class="rk-info-label">${escapeHtml(t.desktop.versionLabel)}</div><div class="rk-info-value">${escapeHtml(version)}</div></div>
        <div class="rk-info-cell"><div class="rk-info-label">${escapeHtml(t.desktop.profileLabel)}</div><div class="rk-info-value">#${escapeHtml(getActiveProfileId())} ${escapeHtml(getProfileName())}</div></div>
        <div class="rk-info-cell"><div class="rk-info-label">${escapeHtml(t.desktop.electronLabel)}</div><div class="rk-info-value">${escapeHtml(electronVer)}</div></div>
        <div class="rk-info-cell"><div class="rk-info-label">${escapeHtml(t.desktop.chromeLabel)}</div><div class="rk-info-value">${escapeHtml(chromeVer)}</div></div>
        <div class="rk-info-cell"><div class="rk-info-label">${escapeHtml(t.desktop.nodeLabel)}</div><div class="rk-info-value">${escapeHtml(nodeVer)}</div></div>
      `;
    }

    const syncZoomLabel = () => {
      if (zoomValueEl) zoomValueEl.textContent = `${Math.round(currentZoomFactor * 100)}%`;
    };
    syncZoomLabel();

    const applyZoom = async (targetZoom) => {
      const clamped = Math.round(Math.min(2.5, Math.max(0.5, targetZoom)) * 100) / 100;
      if (window.electronAPI?.setZoom) {
        const res = await window.electronAPI.setZoom(clamped);
        if (res?.zoomFactor) currentZoomFactor = res.zoomFactor;
      } else {
        currentZoomFactor = clamped;
      }
      syncZoomLabel();
    };

    backdrop.querySelector('#rkZoomOutBtn').onclick = () => applyZoom(currentZoomFactor - 0.1);
    backdrop.querySelector('#rkZoomInBtn').onclick = () => applyZoom(currentZoomFactor + 0.1);
    backdrop.querySelector('#rkZoomResetBtn').onclick = () => applyZoom(1.0);

    const bindPrefToggle = (el, key) => {
      if (!el) return;
      el.onchange = async (e) => {
        if (window.electronAPI?.saveDesktopPrefs) {
          await window.electronAPI.saveDesktopPrefs({ [key]: e.target.checked });
          showToast(getI18n().tabs.desktop, getI18n().desktop.restartNotice, 'online');
        }
      };
    };

    if (prefs) {
      if (minTrayToggle) minTrayToggle.checked = Boolean(prefs.minimizeToTray);
      if (nativeNotifToggle) nativeNotifToggle.checked = Boolean(prefs.nativeNotifications);
      if (alwaysOnTopToggle) alwaysOnTopToggle.checked = Boolean(prefs.alwaysOnTop);
      if (launchAtLoginToggle) launchAtLoginToggle.checked = Boolean(prefs.launchAtLogin);
      if (hwAccelToggle) hwAccelToggle.checked = prefs.hardwareAcceleration !== false;
      if (contentProtToggle) contentProtToggle.checked = Boolean(prefs.contentProtection);
      if (bossKeyToggle) bossKeyToggle.checked = Boolean(prefs.globalBossKeyEnabled);
      if (opacitySlider) {
        const opVal = typeof prefs.windowOpacity === 'number' ? prefs.windowOpacity : 1.0;
        opacitySlider.value = String(Math.round(opVal * 100));
        if (opacityValueEl) opacityValueEl.textContent = `${Math.round(opVal * 100)}%`;
      }
      if (spellSelect && Array.isArray(prefs.spellcheckLanguages)) {
        const joined = prefs.spellcheckLanguages.join(',');
        if (['id,en-US', 'id', 'en-US'].includes(joined)) {
          spellSelect.value = joined;
        }
      }
    }

    bindPrefToggle(minTrayToggle, 'minimizeToTray');
    bindPrefToggle(nativeNotifToggle, 'nativeNotifications');
    bindPrefToggle(alwaysOnTopToggle, 'alwaysOnTop');
    bindPrefToggle(launchAtLoginToggle, 'launchAtLogin');
    bindPrefToggle(hwAccelToggle, 'hardwareAcceleration');
    bindPrefToggle(contentProtToggle, 'contentProtection');
    bindPrefToggle(bossKeyToggle, 'globalBossKeyEnabled');

    if (opacitySlider) {
      opacitySlider.oninput = () => {
        if (opacityValueEl) opacityValueEl.textContent = `${opacitySlider.value}%`;
      };
      opacitySlider.onchange = async () => {
        if (window.electronAPI?.saveDesktopPrefs) {
          const op = Math.max(0.4, Math.min(1.0, Number(opacitySlider.value) / 100));
          await window.electronAPI.saveDesktopPrefs({ windowOpacity: op });
          showToast(getI18n().tabs.desktop, getI18n().desktop.restartNotice, 'online');
        }
      };
    }

    if (spellSelect) {
      spellSelect.onchange = async () => {
        if (window.electronAPI?.saveDesktopPrefs) {
          const langs = spellSelect.value.split(',');
          await window.electronAPI.saveDesktopPrefs({ spellcheckLanguages: langs });
          showToast(getI18n().tabs.desktop, getI18n().desktop.restartNotice, 'online');
        }
      };
    }

    if (openDataBtn) {
      openDataBtn.onclick = () => {
        if (window.electronAPI?.openUserData) window.electronAPI.openUserData();
      };
    }

    const renderProfiles = () => {
      if (!profilesListEl) return;
      const tNow = getI18n();
      const startupSet = new Set(Array.isArray(prefs?.openProfilesOnStart) ? prefs.openProfilesOnStart.map(String) : ['1']);

      profilesListEl.innerHTML = currentProfiles.map((p) => `
        <div class="rk-profile-edit-row" data-profile-id="${escapeHtml(p.id)}">
          <span class="rk-profile-id-badge">${escapeHtml(p.id)}</span>
          <input type="text" class="rk-text-input rk-profile-name-input" maxlength="40" value="${escapeHtml(p.name)}" placeholder="${escapeHtml(tNow.desktop.renamePlaceholder)}">
          <label class="rk-hint" style="display:inline-flex; align-items:center; gap:4px; white-space:nowrap; cursor:pointer;">
            <input type="checkbox" class="rk-profile-startup-chk" ${startupSet.has(String(p.id)) ? 'checked' : ''}>
            <span>${escapeHtml(tNow.desktop.startupLabel)}</span>
          </label>
          <button type="button" class="rk-btn-secondary rk-btn-sm rk-save-profile-name">${escapeHtml(tNow.desktop.saveBtn)}</button>
          <button type="button" class="rk-btn-primary rk-btn-sm rk-open-profile-btn">${escapeHtml(tNow.desktop.openBtn)}</button>
          <button type="button" class="rk-btn-secondary rk-btn-sm rk-mute-profile-btn" data-muted="${p.muted ? '1' : '0'}">${escapeHtml(p.muted ? tNow.desktop.unmuteBtn : tNow.desktop.muteBtn)}</button>
          <button type="button" class="rk-btn-secondary rk-btn-sm rk-reset-session-btn">${escapeHtml(tNow.desktop.resetSessionBtn)}</button>
          ${String(p.id) !== '1'
            ? `<button type="button" class="rk-btn-danger rk-btn-sm rk-remove-profile-btn">${escapeHtml(tNow.desktop.removeBtn)}</button>`
            : ''}
          <div class="rk-proxy-row">
            <span class="rk-hint" style="min-width:38px;">${escapeHtml(tNow.desktop.proxyLabel)}:</span>
            <input type="text" class="rk-text-input rk-proxy-input" value="${escapeHtml(p.proxy || '')}" placeholder="${escapeHtml(tNow.desktop.proxyPlaceholder)}">
            <button type="button" class="rk-btn-secondary rk-btn-sm rk-save-proxy-btn">${escapeHtml(tNow.desktop.proxySaveBtn)}</button>
          </div>
        </div>
      `).join('');

      profilesListEl.querySelectorAll('.rk-profile-edit-row').forEach((row) => {
        const pId = row.dataset.profileId;
        const nameInput = row.querySelector('.rk-profile-name-input');
        const startupChk = row.querySelector('.rk-profile-startup-chk');
        const proxyInput = row.querySelector('.rk-proxy-input');
        const saveProxyBtn = row.querySelector('.rk-save-proxy-btn');
        const muteBtn = row.querySelector('.rk-mute-profile-btn');

        if (muteBtn) {
          muteBtn.onclick = async () => {
            if (!window.electronAPI?.toggleProfileMute) return;
            const nextMuted = muteBtn.dataset.muted !== '1';
            const res = await window.electronAPI.toggleProfileMute(pId, nextMuted);
            if (res?.success) {
              if (res.profiles) currentProfiles = res.profiles;
              muteBtn.dataset.muted = res.muted ? '1' : '0';
              const tM = getI18n();
              muteBtn.textContent = res.muted ? tM.desktop.unmuteBtn : tM.desktop.muteBtn;
            }
          };
        }

        if (saveProxyBtn && proxyInput) {
          saveProxyBtn.onclick = async () => {
            if (!window.electronAPI?.setProfileProxy) return;
            const res = await window.electronAPI.setProfileProxy(pId, proxyInput.value);
            const tP = getI18n();
            if (res?.success) {
              if (res.profiles) currentProfiles = res.profiles;
              proxyInput.value = res.proxy === 'direct' ? '' : (res.proxy || '');
              showToast(tP.tabs.desktop, tP.desktop.proxySavedToast, 'online');
            } else {
              showToast(tP.tabs.desktop, tP.desktop.proxyInvalidErr, 'error');
            }
          };
        }

        if (startupChk) {
          startupChk.onchange = async () => {
            if (!window.electronAPI?.saveDesktopPrefs) return;
            const selected = Array.from(profilesListEl.querySelectorAll('.rk-profile-edit-row'))
              .filter((r) => r.querySelector('.rk-profile-startup-chk')?.checked)
              .map((r) => r.dataset.profileId);
            const nextStartup = selected.length > 0 ? selected : ['1'];
            const res = await window.electronAPI.saveDesktopPrefs({ openProfilesOnStart: nextStartup });
            if (res?.prefs && prefs) {
              prefs.openProfilesOnStart = res.prefs.openProfilesOnStart;
            }
            if (selected.length === 0) startupChk.checked = true;
            showToast(getI18n().tabs.desktop, getI18n().desktop.restartNotice, 'online');
          };
        }

        row.querySelector('.rk-save-profile-name').onclick = async () => {
          if (!window.electronAPI?.renameProfile) return;
          const res = await window.electronAPI.renameProfile(pId, nameInput.value);
          if (res?.profiles) {
            currentProfiles = res.profiles;
            syncProfileHeaderUI();
            rebrandWhatsAppUI();
            showToast(getI18n().tabs.desktop, getI18n().desktop.renameSaved, 'online');
          }
        };
        row.querySelector('.rk-open-profile-btn').onclick = () => {
          if (window.electronAPI?.openProfile) window.electronAPI.openProfile(pId);
        };
        row.querySelector('.rk-reset-session-btn').onclick = async () => {
          if (!window.electronAPI?.resetProfileSession) return;
          const target = currentProfiles.find((p) => String(p.id) === String(pId));
          const tRes = getI18n();
          const ok = await showConfirmDialog(
            tRes.desktop.resetSessionBtn,
            tRes.desktop.resetSessionConfirm.replace('{name}', target?.name || pId),
            { confirmLabel: tRes.desktop.resetSessionBtn, danger: true }
          );
          if (!ok) return;
          const res = await window.electronAPI.resetProfileSession(pId);
          if (res?.success) {
            showToast(tRes.tabs.desktop, tRes.desktop.resetSessionToast, 'online');
          }
        };
        const removeBtn = row.querySelector('.rk-remove-profile-btn');
        if (removeBtn) {
          removeBtn.onclick = async () => {
            if (!window.electronAPI?.removeProfile) return;
            const target = currentProfiles.find((p) => String(p.id) === String(pId));
            const tDel = getI18n();
            const ok = await showConfirmDialog(
              tDel.desktop.profilesTitle,
              tDel.desktop.removeConfirm.replace('{name}', target?.name || pId),
              { confirmLabel: tDel.desktop.removeBtn, danger: true }
            );
            if (!ok) return;
            const res = await window.electronAPI.removeProfile(pId);
            if (res?.success && res.profiles) {
              currentProfiles = res.profiles;
              renderProfiles();
              syncProfileHeaderUI();
              showToast(tDel.tabs.desktop, tDel.desktop.removedToast, 'online');
            }
          };
        }
      });
    };
    renderProfiles();

    if (addProfileBtn && addProfileInput) {
      addProfileBtn.onclick = async () => {
        if (!window.electronAPI?.addProfile) return;
        const tNow = getI18n();
        const res = await window.electronAPI.addProfile(addProfileInput.value.trim());
        if (res?.success && res.profiles) {
          currentProfiles = res.profiles;
          addProfileInput.value = '';
          renderProfiles();
          syncProfileHeaderUI();
          showToast(tNow.tabs.desktop, tNow.desktop.addProfileSuccess, 'online');
        } else if (res?.error === 'MAX_PROFILES') {
          showToast(tNow.tabs.desktop, tNow.desktop.addProfileMaxErr, 'warn');
        }
      };
    }

    backdrop.querySelector('#rkRunDiagBtn').onclick = () => {
      const checks = collectDomDiagnostics();
      const tNow = getI18n();
      diagListEl.innerHTML = checks.map((c) => {
        const label = c.count !== undefined ? `${c.key} (${c.count})` : c.key;
        return `
          <div class="rk-diag-row">
            <span class="rk-diag-name">${escapeHtml(label)}</span>
            <span class="rk-diag-status ${c.found ? 'ok' : 'miss'}">${escapeHtml(c.found ? tNow.desktop.diagOk : tNow.desktop.diagMissing)}</span>
          </div>
        `;
      }).join('');
      lastDiagReport = [
        `XenoWA v${version} | Electron ${electronVer} | Chrome ${chromeVer} | Node ${nodeVer}`,
        `Profile #${getActiveProfileId()} (${getProfileName()}) | Zoom ${Math.round(currentZoomFactor * 100)}%`,
        ...checks.map((c) => `- ${c.key}: ${c.found ? 'OK' : 'NOT_VISIBLE'}${c.count !== undefined ? ` (${c.count})` : ''}`)
      ].join('\n');
      copyDiagBtn.disabled = false;
      if (saveDiagFileBtn) saveDiagFileBtn.disabled = false;
    };

    copyDiagBtn.onclick = async () => {
      if (!lastDiagReport) return;
      await copyToClipboard(lastDiagReport);
      showToast(getI18n().tabs.desktop, getI18n().desktop.diagCopied, 'online');
    };

    if (saveDiagFileBtn) {
      saveDiagFileBtn.onclick = async () => {
        if (!lastDiagReport) return;
        const tD = getI18n();
        if (window.electronAPI?.saveDiagnosticFile) {
          const res = await window.electronAPI.saveDiagnosticFile(lastDiagReport);
          if (res?.success) {
            showToast(tD.tabs.desktop, tD.desktop.diagSavedToast, 'online');
          }
        } else {
          downloadFile(lastDiagReport, `xenowa-diagnostics-${Date.now()}.txt`, 'text/plain;charset=utf-8;');
          showToast(tD.tabs.desktop, tD.desktop.diagSavedToast, 'online');
        }
      };
    }

    const loadStorageStats = async () => {
      if (!storageListEl || !window.electronAPI?.getStorageStats) return;
      try {
        const res = await window.electronAPI.getStorageStats();
        const stats = Array.isArray(res?.stats) ? res.stats : [];
        if (stats.length === 0) {
          storageListEl.innerHTML = '';
          return;
        }
        storageListEl.innerHTML = stats.map((s) => `
          <div class="rk-storage-row">
            <span>#${escapeHtml(s.id)} ${escapeHtml(s.name)}</span>
            <span style="font-family:var(--rk-mono); color:var(--rk-emerald);">${escapeHtml(s.formatted)}</span>
          </div>
        `).join('');
      } catch {
        // Ignore bridge errors
      }
    };
    if (storageRefreshBtn) {
      storageRefreshBtn.onclick = loadStorageStats;
    }
    loadStorageStats();
  }


  // --- Module: 07-modal-and-init.js ---
  // ========================================================
  // Settings Modal Shell & Application Bootstrap
  // ========================================================
  function setLanguage(lang) {
    if (lang !== 'id' && lang !== 'en') return;
    if (currentLang === lang) return;

    currentLang = lang;
    try {
      localStorage.setItem(LANG_KEY, lang);
    } catch {
      // Ignore storage errors
    }

    syncChatFilterLabels();
    syncProfileHeaderUI();
    rebrandWhatsAppUI();

    const modal = document.getElementById('xenowaSettingsModal');
    if (modal) {
      const activeTabBtn = modal.querySelector('.rk-tab-button.active');
      const activeTab = activeTabBtn ? activeTabBtn.dataset.tab : 'featuresTab';
      const bodyEl = modal.querySelector('.rk-modal-body');
      const scrollTop = bodyEl ? bodyEl.scrollTop : 0;

      // Preserve live inputs across language switch
      const preservedIds = [
        'rkBlastNumbers', 'rkBlastMessage', 'rkBlastPresetName', 'rkCheckerInputNumbers',
        'rkAutotextSearch', 'rkNotesSearch', 'rkExportSearch',
        'rkNoteContactInput', 'rkNotePhoneInput', 'rkNoteTextInput',
        'rkInputRuleKeyword', 'rkInputRuleReplyText', 'rkAutoReplyTestInput',
        'rkToolSetA', 'rkToolSetB', 'rkToolFmtInput', 'rkToolWaMePhone', 'rkToolWaMeText'
      ];
      const savedValues = {};
      preservedIds.forEach((id) => {
        const el = modal.querySelector(`#${id}`);
        if (el && el.value) savedValues[id] = el.value;
      });

      modal.remove();
      openSettingsModal(activeTab);

      const newModal = document.getElementById('xenowaSettingsModal');
      if (newModal) {
        Object.entries(savedValues).forEach(([id, val]) => {
          const el = newModal.querySelector(`#${id}`);
          if (el) {
            el.value = val;
            el.dispatchEvent(new Event('input'));
          }
        });
        const newBody = newModal.querySelector('.rk-modal-body');
        if (newBody) newBody.scrollTop = scrollTop;
      }
    }
  }

  function updateModalTabBadges() {
    const modal = document.getElementById('xenowaSettingsModal');
    if (!modal) return;
    const setBadge = (tabId, count) => {
      const el = modal.querySelector(`[data-tab-badge="${tabId}"]`);
      if (!el) return;
      el.textContent = count > 0 ? String(count) : '';
      el.style.display = count > 0 ? 'inline-flex' : 'none';
    };
    const setDot = (tabId, active) => {
      const el = modal.querySelector(`[data-tab-dot="${tabId}"]`);
      if (!el) return;
      el.style.display = active ? 'inline-block' : 'none';
    };
    setBadge('autotextTab', (settings.quickReplies || []).length);
    setBadge('notesTab', (settings.contactNotes || []).length);
    setBadge('autoReplyTab', (settings.autoReplyRules || []).filter((r) => r.enabled).length);
    setDot('blastTab', isBlastRunning);
    setDot('checkerTab', isCheckerRunning);

    const t = getI18n();
    const arDot = modal.querySelector('#rkFooterArDot');
    const arText = modal.querySelector('#rkFooterArText');
    if (arDot) arDot.classList.toggle('on', Boolean(settings.enableAutoResponder));
    if (arText) arText.textContent = settings.enableAutoResponder ? t.modal.autoReplyOn : t.modal.autoReplyOff;
  }

  function openCommandPalette() {
    const existing = document.getElementById('xenowaPaletteBackdrop');
    if (existing) {
      existing.remove();
      return;
    }
    if (isLocked) return;

    const t = getI18n();
    const commands = [
      { id: 'tab_features', label: `${t.title} — ${t.tabs.general}`, keywords: 'features settings fitur', shortcut: 'Ctrl+Shift+S', run: () => openSettingsModal('featuresTab') },
      { id: 'tab_autotext', label: t.tabs.autotext, keywords: 'quick reply template /', run: () => openSettingsModal('autotextTab') },
      { id: 'tab_notes', label: `${t.tabs.notes} & ${t.notes.remindersTitle}`, keywords: 'crm catatan reminder follow up', run: () => openSettingsModal('notesTab') },
      { id: 'tab_tools', label: t.tabs.tools, keywords: 'tools alat set diff formatter url clean split wa.me extractor', run: () => openSettingsModal('toolsTab') },
      { id: 'tab_blast', label: t.tabs.blast, keywords: 'bulk sender broadcast massal', run: () => openSettingsModal('blastTab') },
      { id: 'tab_checker', label: t.tabs.checker, keywords: 'verify check nomor', run: () => openSettingsModal('checkerTab') },
      { id: 'tab_autoreply', label: t.tabs.autoReply, keywords: 'bot responder', run: () => openSettingsModal('autoReplyTab') },
      { id: 'tab_export', label: t.tabs.export, keywords: 'csv vcard kontak grup', run: () => openSettingsModal('exportTab') },
      { id: 'tab_desktop', label: t.tabs.desktop, keywords: 'profile zoom tray gpu', run: () => openSettingsModal('desktopTab') },
      {
        id: 'act_blur',
        label: t.commandPalette.toggleBlur,
        keywords: 'privacy sensor blur',
        shortcut: 'Ctrl+Shift+B',
        run: () => {
          const next = !(settings.blurContacts || settings.blurMessages || settings.blurMedia);
          settings.blurContacts = next;
          settings.blurMessages = next;
          settings.blurMedia = next;
          saveSettings();
        }
      },
      {
        id: 'act_zen',
        label: t.commandPalette.toggleZen,
        keywords: 'zen focus sidebar hide fokus',
        shortcut: 'Ctrl+Shift+Z',
        run: () => toggleZenMode()
      },
      {
        id: 'act_paste_phone',
        label: t.commandPalette.pasteClipboardPhone,
        keywords: 'clipboard paste phone direct chat nomor tempel',
        run: async () => {
          const text = window.electronAPI?.readClipboardText
            ? await window.electronAPI.readClipboardText().catch(() => '')
            : (navigator.clipboard?.readText ? await navigator.clipboard.readText().catch(() => '') : '');
          const m = String(text || '').match(/(\+?\d[\d\s\-()]{6,}\d)/);
          if (!m || !openChatForPhone(m[1], { recordRecent: true })) {
            showToast(t.sections.directChat, t.directChat.noPhoneInClipboard, 'warn');
          }
        }
      },
      { id: 'act_lock', label: t.security.lockNow, keywords: 'pin security kunci', shortcut: 'Ctrl+Shift+L', run: () => lockApp() },
      {
        id: 'act_diag',
        label: t.commandPalette.runDiagnostics,
        keywords: 'dom selector health check',
        run: () => {
          openSettingsModal('desktopTab');
          setTimeout(() => document.getElementById('rkRunDiagBtn')?.click(), 60);
        }
      },
      ...currentProfiles.map((p) => ({
        id: `prof_${p.id}`,
        label: `${t.profiles.pillLabel} #${p.id}: ${p.name}`,
        keywords: `account profile switch ${p.name}`,
        run: () => { if (window.electronAPI?.openProfile) window.electronAPI.openProfile(p.id); }
      }))
    ];

    const backdrop = document.createElement('div');
    backdrop.id = 'xenowaPaletteBackdrop';
    backdrop.className = 'rk-palette-backdrop';
    backdrop.innerHTML = `
      <div class="rk-palette-card" role="dialog" aria-modal="true">
        <input type="text" class="rk-palette-input" id="rkPaletteInput" placeholder="${escapeHtml(t.commandPalette.placeholder)}" autocomplete="off">
        <div class="rk-palette-list" id="rkPaletteList"></div>
      </div>
    `;
    document.body.appendChild(backdrop);

    const input = backdrop.querySelector('#rkPaletteInput');
    const listEl = backdrop.querySelector('#rkPaletteList');
    let selected = 0;
    let current = commands;

    const close = () => {
      window.removeEventListener('keydown', onKey);
      backdrop.remove();
    };

    const executeSelected = () => {
      const cmd = current[selected];
      close();
      if (cmd && typeof cmd.run === 'function') cmd.run();
    };

    const render = () => {
      current = filterCommandItems(commands, input.value);
      if (selected >= current.length) selected = Math.max(0, current.length - 1);
      if (current.length === 0) {
        listEl.innerHTML = `<div class="rk-empty-state">${escapeHtml(t.commandPalette.empty)}</div>`;
        return;
      }
      listEl.innerHTML = current.map((c, idx) => `
        <button type="button" class="rk-palette-item ${idx === selected ? 'selected' : ''}" data-idx="${idx}">
          <span>${escapeHtml(c.label)}</span>
          ${c.shortcut ? `<span class="rk-palette-shortcut">${escapeHtml(c.shortcut)}</span>` : ''}
        </button>
      `).join('');
      listEl.querySelectorAll('.rk-palette-item').forEach((btn) => {
        btn.onclick = () => {
          selected = Number(btn.dataset.idx);
          executeSelected();
        };
      });
    };

    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        close();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (current.length > 0) {
          selected = (selected + 1) % current.length;
          render();
        }
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (current.length > 0) {
          selected = (selected - 1 + current.length) % current.length;
          render();
        }
      } else if (e.key === 'Enter') {
        e.preventDefault();
        executeSelected();
      }
    };

    input.oninput = () => { selected = 0; render(); };
    backdrop.onclick = (e) => { if (e.target === backdrop) close(); };
    window.addEventListener('keydown', onKey);
    render();
    setTimeout(() => input.focus(), 20);
  }

  function openSettingsModal(targetTabId = 'featuresTab') {
    const existing = document.getElementById('xenowaSettingsModal');
    if (existing) existing.remove();
    hideBackgroundProgressPill();

    const t = getI18n();
    const backdrop = document.createElement('div');
    backdrop.id = 'xenowaSettingsModal';
    backdrop.className = 'rk-modal-backdrop';

    const logoHtml = LOGO_SRC ? `<img src="${LOGO_SRC}" alt="XenoWA">` : '';

    backdrop.innerHTML = `
      <div class="rk-modal-card" role="dialog" aria-modal="true" aria-label="${escapeHtml(t.title)}">
        <div class="rk-modal-header">
          <div class="rk-modal-title">
            ${logoHtml}
            <span>${escapeHtml(t.title)}</span>
            <span class="rk-version-badge">v${escapeHtml(BOOTSTRAP.appVersion || '3.0.0')}</span>
          </div>
          <div class="xenowa-header-actions">
            <button type="button" class="rk-icon-btn" id="rkHeaderZenBtn" title="${escapeHtml(t.modal.zenToggle)}" aria-label="${escapeHtml(t.modal.zenToggle)}">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M3 5v14h18V5H3zm16 12H5V7h14v10z"/></svg>
            </button>
            <button type="button" class="rk-icon-btn" id="rkHeaderLockBtn" title="${escapeHtml(t.modal.lockTooltip)}" aria-label="${escapeHtml(t.modal.lockTooltip)}">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zm-6 9c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zm3.1-9H8.9V6c0-1.71 1.39-3.1 3.1-3.1 1.71 0 3.1 1.39 3.1 3.1v2z"/></svg>
            </button>
            <div class="xenowa-lang-switch">
              <button type="button" class="xenowa-lang-btn ${currentLang === 'id' ? 'active' : ''}" data-lang="id">ID</button>
              <button type="button" class="xenowa-lang-btn ${currentLang === 'en' ? 'active' : ''}" data-lang="en">EN</button>
            </div>
            <button type="button" class="rk-close-btn" id="rkCloseModalBtn" aria-label="${escapeHtml(t.close)}">&times;</button>
          </div>
        </div>

        <div class="rk-modal-tabs">
          <button type="button" class="rk-tab-button ${targetTabId === 'featuresTab' ? 'active' : ''}" data-tab="featuresTab">${escapeHtml(t.tabs.general)}</button>
          <button type="button" class="rk-tab-button ${targetTabId === 'autotextTab' ? 'active' : ''}" data-tab="autotextTab">${escapeHtml(t.tabs.autotext)}<span class="rk-tab-badge" data-tab-badge="autotextTab"></span></button>
          <button type="button" class="rk-tab-button ${targetTabId === 'notesTab' ? 'active' : ''}" data-tab="notesTab">${escapeHtml(t.tabs.notes)}<span class="rk-tab-badge" data-tab-badge="notesTab"></span></button>
          <button type="button" class="rk-tab-button ${targetTabId === 'toolsTab' ? 'active' : ''}" data-tab="toolsTab">${escapeHtml(t.tabs.tools)}</button>
          <button type="button" class="rk-tab-button ${targetTabId === 'blastTab' ? 'active' : ''}" data-tab="blastTab">${escapeHtml(t.tabs.blast)}<span class="rk-tab-live-dot" data-tab-dot="blastTab" style="display:none;"></span></button>
          <button type="button" class="rk-tab-button ${targetTabId === 'checkerTab' ? 'active' : ''}" data-tab="checkerTab">${escapeHtml(t.tabs.checker)}<span class="rk-tab-live-dot" data-tab-dot="checkerTab" style="display:none;"></span></button>
          <button type="button" class="rk-tab-button ${targetTabId === 'autoReplyTab' ? 'active' : ''}" data-tab="autoReplyTab">${escapeHtml(t.tabs.autoReply)}<span class="rk-tab-badge" data-tab-badge="autoReplyTab"></span></button>
          <button type="button" class="rk-tab-button ${targetTabId === 'exportTab' ? 'active' : ''}" data-tab="exportTab">${escapeHtml(t.tabs.export)}</button>
          <button type="button" class="rk-tab-button ${targetTabId === 'desktopTab' ? 'active' : ''}" data-tab="desktopTab">${escapeHtml(t.tabs.desktop)}</button>
        </div>

        <div class="rk-modal-body">
          <!-- TAB 1: Features -->
          <div class="rk-tab-pane ${targetTabId === 'featuresTab' ? 'active' : ''}" id="featuresTab">
            <div class="xenowa-group-title">${escapeHtml(t.sections.directChat)}</div>
            <div class="xenowa-direct-chat-box">
              <input type="tel" id="rkDirectPhoneInput" class="xenowa-direct-chat-input" placeholder="${escapeHtml(t.directChat.placeholder)}">
              <button type="button" class="rk-btn-secondary rk-btn-sm" id="rkPasteDirectPhoneBtn">${escapeHtml(t.directChat.pasteClipboardBtn)}</button>
              <button type="button" class="xenowa-direct-chat-btn" id="rkStartDirectChatBtn">${escapeHtml(t.directChat.button)}</button>
            </div>
            <div id="rkRecentDirectChats" class="rk-recent-chips" style="display:none;"></div>

            <div class="xenowa-group-title">${escapeHtml(t.sections.privacySecurity)}</div>
            <div class="xenowa-setting-item">
              <div class="xenowa-setting-info">
                <div class="xenowa-setting-name">${escapeHtml(t.features.blurContacts.title)}</div>
                <div class="xenowa-setting-desc">${escapeHtml(t.features.blurContacts.desc)}</div>
              </div>
              <label class="rk-switch"><input type="checkbox" id="rkToggleBlurContacts" ${settings.blurContacts ? 'checked' : ''}><span class="rk-slider"></span></label>
            </div>
            <div class="xenowa-setting-item">
              <div class="xenowa-setting-info">
                <div class="xenowa-setting-name">${escapeHtml(t.features.blurMessages.title)}</div>
                <div class="xenowa-setting-desc">${escapeHtml(t.features.blurMessages.desc)}</div>
              </div>
              <label class="rk-switch"><input type="checkbox" id="rkToggleBlurMessages" ${settings.blurMessages ? 'checked' : ''}><span class="rk-slider"></span></label>
            </div>
            <div class="xenowa-setting-item">
              <div class="xenowa-setting-info">
                <div class="xenowa-setting-name">${escapeHtml(t.features.blurMedia.title)}</div>
                <div class="xenowa-setting-desc">${escapeHtml(t.features.blurMedia.desc)}</div>
              </div>
              <label class="rk-switch"><input type="checkbox" id="rkToggleBlurMedia" ${settings.blurMedia ? 'checked' : ''}><span class="rk-slider"></span></label>
            </div>
            <div class="xenowa-setting-item">
              <div class="xenowa-setting-info">
                <div class="xenowa-setting-name">${escapeHtml(t.security.autoLockTitle)}</div>
                <div class="xenowa-setting-desc">${escapeHtml(t.security.autoLockDesc)}</div>
              </div>
              <label class="rk-switch"><input type="checkbox" id="rkTogglePinLock" ${settings.pinLockEnabled ? 'checked' : ''}><span class="rk-slider"></span></label>
            </div>
            <div class="xenowa-setting-item">
              <div class="xenowa-setting-info">
                <div class="xenowa-setting-name">${escapeHtml(t.security.idleLockTitle)}</div>
                <div class="xenowa-setting-desc">${escapeHtml(t.security.idleLockDesc)}</div>
              </div>
              <select id="rkSelectIdleLock" class="rk-select" style="width:140px;">
                <option value="0" ${settings.idleLockMinutes === 0 ? 'selected' : ''}>${escapeHtml(t.security.idleDisabled)}</option>
                ${[1, 5, 15, 30, 60].map((m) =>
                  `<option value="${m}" ${settings.idleLockMinutes === m ? 'selected' : ''}>${escapeHtml(t.security.idleMinutes.replace('{min}', m))}</option>`
                ).join('')}
              </select>
            </div>
            <div style="display:flex; gap:8px; padding:4px 0 8px;">
              <button type="button" class="rk-btn-secondary" id="rkConfigurePinBtn" style="flex:1;">${escapeHtml(t.security.changePin)}</button>
              <button type="button" class="rk-btn-primary" id="rkLockNowBtn" style="flex:1;">${escapeHtml(t.security.lockNow)}</button>
              <button type="button" class="rk-btn-danger" id="rkLockAllBtn" style="flex:1;">${escapeHtml(t.security.lockAll)}</button>
            </div>

            <div class="xenowa-group-title">${escapeHtml(t.sections.mediaTools)}</div>
            <div class="xenowa-setting-item">
              <div class="xenowa-setting-info">
                <div class="xenowa-setting-name">${escapeHtml(t.features.storyDownload.title)}</div>
                <div class="xenowa-setting-desc">${escapeHtml(t.features.storyDownload.desc)}</div>
              </div>
              <label class="rk-switch"><input type="checkbox" id="rkToggleStoryDownload" ${settings.enableStoryDownload ? 'checked' : ''}><span class="rk-slider"></span></label>
            </div>
            <div class="xenowa-setting-item">
              <div class="xenowa-setting-info">
                <div class="xenowa-setting-name">${escapeHtml(t.features.viewOnce.title)}</div>
                <div class="xenowa-setting-desc">${escapeHtml(t.features.viewOnce.desc)}</div>
              </div>
              <label class="rk-switch"><input type="checkbox" id="rkToggleViewOnce" ${settings.unlockViewOnce ? 'checked' : ''}><span class="rk-slider"></span></label>
            </div>

            <div class="xenowa-group-title">${escapeHtml(t.sections.productivity)}</div>
            <div class="xenowa-setting-item">
              <div class="xenowa-setting-info">
                <div class="xenowa-setting-name">${escapeHtml(t.features.quickReplies.title)}</div>
                <div class="xenowa-setting-desc">${escapeHtml(t.features.quickReplies.desc)}</div>
              </div>
              <label class="rk-switch"><input type="checkbox" id="rkToggleQuickReplies" ${settings.enableQuickReplies ? 'checked' : ''}><span class="rk-slider"></span></label>
            </div>
            <div class="xenowa-setting-item">
              <div class="xenowa-setting-info">
                <div class="xenowa-setting-name">${escapeHtml(t.features.voiceNotes.title)}</div>
                <div class="xenowa-setting-desc">${escapeHtml(t.features.voiceNotes.desc)}</div>
              </div>
              <label class="rk-switch"><input type="checkbox" id="rkToggleVoiceNotes" ${settings.enhanceVoiceNotes ? 'checked' : ''}><span class="rk-slider"></span></label>
            </div>
            <div class="xenowa-setting-item">
              <div class="xenowa-setting-info">
                <div class="xenowa-setting-name">${escapeHtml(t.features.vnSpeed.title)}</div>
                <div class="xenowa-setting-desc">${escapeHtml(t.features.vnSpeed.desc)}</div>
              </div>
              <select id="rkSelectVnSpeed" class="rk-select" style="width:110px;">
                ${VALID_VN_SPEEDS.map((s) =>
                  `<option value="${s}" ${Number(settings.defaultVnSpeed) === s ? 'selected' : ''}>${s}x</option>`
                ).join('')}
              </select>
            </div>
            <div class="xenowa-setting-item">
              <div class="xenowa-setting-info">
                <div class="xenowa-setting-name">${escapeHtml(t.features.chatFilters.title)}</div>
                <div class="xenowa-setting-desc">${escapeHtml(t.features.chatFilters.desc)}</div>
              </div>
              <label class="rk-switch"><input type="checkbox" id="rkToggleChatFilters" ${settings.enableChatFilters ? 'checked' : ''}><span class="rk-slider"></span></label>
            </div>
            <div class="xenowa-setting-item">
              <div class="xenowa-setting-info">
                <div class="xenowa-setting-name">${escapeHtml(t.features.syntaxHighlight.title)}</div>
                <div class="xenowa-setting-desc">${escapeHtml(t.features.syntaxHighlight.desc)}</div>
              </div>
              <label class="rk-switch"><input type="checkbox" id="rkToggleSyntax" ${settings.enableSyntaxHighlight ? 'checked' : ''}><span class="rk-slider"></span></label>
            </div>
            <div class="xenowa-setting-item">
              <div class="xenowa-setting-info">
                <div class="xenowa-setting-name">${escapeHtml(t.features.countryCode.title)}</div>
                <div class="xenowa-setting-desc">${escapeHtml(t.features.countryCode.desc)}</div>
              </div>
              <div style="display:flex; gap:6px; align-items:center;">
                <select id="rkSelectCountryPreset" class="rk-select" style="width:96px;">
                  ${COUNTRY_CODE_PRESETS.map((c) =>
                    `<option value="${escapeHtml(c.code)}" ${String(settings.defaultCountryCode) === c.code ? 'selected' : ''}>${escapeHtml(c.label)}</option>`
                  ).join('')}
                </select>
                <input type="text" id="rkInputCountryCode" class="rk-text-input" maxlength="4" value="${escapeHtml(settings.defaultCountryCode)}" style="width:62px; text-align:center;">
              </div>
            </div>

            <div class="xenowa-group-title">${escapeHtml(t.sections.backup)}</div>
            <div class="rk-card">
              <div class="rk-hint">${escapeHtml(t.backup.desc)}</div>
              <div style="display:flex; gap:8px; flex-wrap:wrap;">
                <button type="button" class="rk-btn-secondary" id="rkBackupSettingsBtn" style="flex:1;">${escapeHtml(t.backup.backupBtn)}</button>
                <button type="button" class="rk-btn-secondary" id="rkMergeSettingsBtn" style="flex:1;">${escapeHtml(t.backup.mergeBtn)}</button>
                <button type="button" class="rk-btn-secondary" id="rkRestoreSettingsBtn" style="flex:1;">${escapeHtml(t.backup.restoreBtn)}</button>
              </div>
              <div class="rk-hint" style="margin-top:6px; font-weight:600; color:var(--rk-text-primary);">${escapeHtml(t.snapshots.title)}</div>
              <div class="rk-hint">${escapeHtml(t.snapshots.desc)}</div>
              <div id="rkSnapshotsList" class="rk-snapshot-list"></div>
            </div>

            <div class="xenowa-group-title">${escapeHtml(t.sections.storage)}</div>
            <div class="rk-card">
              <div class="rk-hint">${escapeHtml(t.storage.desc)}</div>
              <div style="display:flex; gap:8px; flex-wrap:wrap;">
                <button type="button" class="rk-btn-secondary" id="rkClearCacheBtn" style="flex:1;">${escapeHtml(t.storage.clearBtn)}</button>
                <button type="button" class="rk-btn-danger" id="rkResetAllSettingsBtn" style="flex:1;">${escapeHtml(t.desktop.resetAllSettingsBtn)}</button>
              </div>
            </div>
          </div>

          <!-- TAB 2: Autotext -->
          <div class="rk-tab-pane ${targetTabId === 'autotextTab' ? 'active' : ''}" id="autotextTab">
            <div class="rk-card-row">
              <div style="font-size:12.5px; color:var(--rk-text-secondary);">
                ${escapeHtml(t.autotext.total)}: <strong id="rkAutotextCount" style="color:var(--rk-text-primary);">0</strong>
              </div>
              <div style="display:flex; gap:6px; flex-wrap:wrap;">
                <button type="button" class="rk-btn-secondary rk-btn-sm" id="rkImportAutotextBtn">${escapeHtml(t.autotext.importBtn)}</button>
                <button type="button" class="rk-btn-secondary rk-btn-sm" id="rkExportAutotextBtn">${escapeHtml(t.autotext.exportBtn)}</button>
                <button type="button" class="rk-btn-secondary rk-btn-sm" id="rkResetAutotextBtn">${escapeHtml(t.autotext.reset)}</button>
                <button type="button" class="rk-btn-primary rk-btn-sm" id="rkAddNewAutotextBtn">${escapeHtml(t.autotext.addNew)}</button>
              </div>
            </div>
            <input type="search" id="rkAutotextSearch" class="rk-text-input" placeholder="${escapeHtml(t.autotext.searchPlaceholder)}">
            <div class="rk-autotext-editor-card" id="rkAutotextFormCard" style="display:none;">
              <div style="font-weight:600; font-size:13.5px;" id="rkFormTitle">${escapeHtml(t.autotext.addTitle)}</div>
              <input type="hidden" id="rkEditAutotextId">
              <div class="rk-input-group">
                <label for="rkInputTrigger">${escapeHtml(t.autotext.triggerLabel)}</label>
                <input type="text" id="rkInputTrigger" class="rk-text-input" placeholder="/rek">
              </div>
              <div class="rk-input-group">
                <label for="rkInputText">${escapeHtml(t.autotext.textLabel)}</label>
                <textarea id="rkInputText" class="rk-text-input" style="height:76px; resize:vertical;"></textarea>
                <div class="rk-hint">${escapeHtml(t.autotext.varsHint)}</div>
              </div>
              <div id="rkAutotextFormError" class="rk-form-error"></div>
              <div style="display:flex; justify-content:flex-end; gap:8px;">
                <button type="button" class="rk-btn-secondary" id="rkCancelAutotextBtn">${escapeHtml(t.autotext.cancel)}</button>
                <button type="button" class="rk-btn-primary" id="rkSaveAutotextBtn">${escapeHtml(t.autotext.save)}</button>
              </div>
            </div>
            <div class="rk-autotext-list" id="rkAutotextListContainer"></div>
          </div>

          <!-- TAB 3: Contact Notes (Mini Local CRM) -->
          <div class="rk-tab-pane ${targetTabId === 'notesTab' ? 'active' : ''}" id="notesTab">
            <div class="rk-card-row">
              <div style="font-size:12.5px; color:var(--rk-text-secondary);">
                ${escapeHtml(t.notes.total)}: <strong id="rkNotesCount" style="color:var(--rk-text-primary);">0</strong>
              </div>
              <div style="display:flex; gap:6px;">
                <button type="button" class="rk-btn-secondary rk-btn-sm" id="rkUseActiveChatBtn">${escapeHtml(t.notes.useActiveChatBtn)}</button>
                <button type="button" class="rk-btn-secondary rk-btn-sm" id="rkExportNotesCsvBtn">${escapeHtml(t.notes.exportCsvBtn)}</button>
              </div>
            </div>
            <div class="rk-card">
              <div class="rk-hint">${escapeHtml(t.notes.desc)}</div>
              <input type="hidden" id="rkEditNoteId">
              <div class="rk-grid-3">
                <div class="rk-input-group">
                  <label for="rkNoteContactInput">${escapeHtml(t.notes.contactLabel)}</label>
                  <input type="text" id="rkNoteContactInput" class="rk-text-input" maxlength="100" placeholder="${escapeHtml(t.notes.contactPlaceholder)}">
                </div>
                <div class="rk-input-group">
                  <label for="rkNotePhoneInput">${escapeHtml(t.notes.phoneLabel)}</label>
                  <input type="tel" id="rkNotePhoneInput" class="rk-text-input" maxlength="20" placeholder="${escapeHtml(t.notes.phonePlaceholder)}">
                </div>
                <div class="rk-input-group">
                  <label for="rkNoteTagSelect">${escapeHtml(t.notes.tagLabel)}</label>
                  <select id="rkNoteTagSelect" class="rk-select">
                    ${CONTACT_NOTE_TAGS.map((tag) =>
                      `<option value="${escapeHtml(tag)}">${escapeHtml(t.notes.tags[tag] || tag)}</option>`
                    ).join('')}
                  </select>
                </div>
              </div>
              <div class="rk-input-group">
                <label for="rkNoteTextInput">${escapeHtml(t.notes.noteLabel)}</label>
                <textarea id="rkNoteTextInput" class="rk-text-input" style="height:68px; resize:vertical;" maxlength="2000" placeholder="${escapeHtml(t.notes.notePlaceholder)}"></textarea>
              </div>
              <div id="rkNoteFormError" class="rk-form-error"></div>
              <div style="display:flex; justify-content:flex-end; gap:8px;">
                <button type="button" class="rk-btn-secondary" id="rkCancelNoteBtn" style="display:none;">${escapeHtml(t.cancel)}</button>
                <button type="button" class="rk-btn-primary" id="rkSaveNoteBtn">${escapeHtml(t.notes.saveBtn)}</button>
              </div>
            </div>
            <div class="rk-grid-2">
              <input type="search" id="rkNotesSearch" class="rk-text-input" placeholder="${escapeHtml(t.notes.searchPlaceholder)}">
              <select id="rkNotesTagFilter" class="rk-select">
                <option value="all">${escapeHtml(t.notes.filterAll)}</option>
                ${CONTACT_NOTE_TAGS.map((tag) =>
                  `<option value="${escapeHtml(tag)}">${escapeHtml(t.notes.tags[tag] || tag)}</option>`
                ).join('')}
              </select>
            </div>
            <div class="rk-notes-list" id="rkNotesList"></div>

            <div class="xenowa-group-title">${escapeHtml(t.notes.remindersTitle)}</div>
            <div class="rk-card">
              <div class="rk-hint">${escapeHtml(t.notes.remindersDesc)}</div>
              <div class="rk-grid-3">
                <input type="text" id="rkReminderTitleInput" class="rk-text-input" maxlength="120" placeholder="${escapeHtml(t.notes.reminderTitlePlaceholder)}">
                <input type="tel" id="rkReminderPhoneInput" class="rk-text-input" maxlength="20" placeholder="${escapeHtml(t.notes.reminderPhonePlaceholder)}">
                <input type="datetime-local" id="rkReminderDueInput" class="rk-text-input">
              </div>
              <div class="rk-quick-time-row">
                <button type="button" class="rk-recent-chip rk-quick-time-chip" data-preset="15m">${escapeHtml(t.notes.quickIn15m)}</button>
                <button type="button" class="rk-recent-chip rk-quick-time-chip" data-preset="1h">${escapeHtml(t.notes.quickIn1h)}</button>
                <button type="button" class="rk-recent-chip rk-quick-time-chip" data-preset="3h">${escapeHtml(t.notes.quickIn3h)}</button>
                <button type="button" class="rk-recent-chip rk-quick-time-chip" data-preset="tomorrow9">${escapeHtml(t.notes.quickTomorrow)}</button>
              </div>
              <div id="rkReminderFormError" class="rk-form-error"></div>
              <div style="display:flex; justify-content:flex-end;">
                <button type="button" class="rk-btn-primary rk-btn-sm" id="rkAddReminderBtn">${escapeHtml(t.notes.reminderAddBtn)}</button>
              </div>
              <div class="rk-notes-list" id="rkRemindersList" style="max-height:180px;"></div>
            </div>
          </div>

          <!-- TAB: Power-User Local Tools -->
          <div class="rk-tab-pane ${targetTabId === 'toolsTab' ? 'active' : ''}" id="toolsTab">
            <div class="xenowa-group-title">${escapeHtml(t.tools.setOpTitle)}</div>
            <div class="rk-card">
              <div class="rk-hint">${escapeHtml(t.tools.setOpDesc)}</div>
              <div class="rk-grid-2">
                <div class="rk-input-group">
                  <label for="rkToolSetA">${escapeHtml(t.tools.listALabel)}</label>
                  <textarea id="rkToolSetA" class="rk-text-input" style="height:76px; resize:vertical;" placeholder="08123456789"></textarea>
                </div>
                <div class="rk-input-group">
                  <label for="rkToolSetB">${escapeHtml(t.tools.listBLabel)}</label>
                  <textarea id="rkToolSetB" class="rk-text-input" style="height:76px; resize:vertical;" placeholder="628123456789"></textarea>
                </div>
              </div>
              <div class="rk-tool-btn-row" style="align-items:center;">
                <select id="rkToolSetOp" class="rk-select" style="flex:1; min-width:160px;">
                  <option value="diff">${escapeHtml(t.tools.opDiff)}</option>
                  <option value="intersect">${escapeHtml(t.tools.opIntersect)}</option>
                  <option value="union">${escapeHtml(t.tools.opUnion)}</option>
                  <option value="onlyB">${escapeHtml(t.tools.opOnlyB)}</option>
                </select>
                <button type="button" class="rk-btn-primary rk-btn-sm" id="rkToolSetRunBtn">${escapeHtml(t.tools.runSetOpBtn)}</button>
                <button type="button" class="rk-btn-secondary rk-btn-sm" id="rkToolSetCopyBtn">${escapeHtml(t.tools.copyResultBtn)}</button>
                <button type="button" class="rk-btn-secondary rk-btn-sm" id="rkToolSetToBlastBtn">${escapeHtml(t.tools.sendToBlastBtn)}</button>
              </div>
              <div id="rkToolSetSummary" class="rk-hint"></div>
              <textarea id="rkToolSetOut" class="rk-checker-result-textarea" readonly></textarea>
            </div>

            <div class="xenowa-group-title">${escapeHtml(t.tools.formatterTitle)}</div>
            <div class="rk-card">
              <div class="rk-hint">${escapeHtml(t.tools.formatterDesc)}</div>
              <textarea id="rkToolFmtInput" class="rk-text-input" style="height:90px; resize:vertical;" placeholder="${escapeHtml(t.tools.formatterPlaceholder)}"></textarea>
              <div class="rk-tool-btn-row">
                <button type="button" class="rk-btn-secondary rk-btn-sm" data-fmt-action="bold">*B*</button>
                <button type="button" class="rk-btn-secondary rk-btn-sm" data-fmt-action="italic">_I_</button>
                <button type="button" class="rk-btn-secondary rk-btn-sm" data-fmt-action="strike">~S~</button>
                <button type="button" class="rk-btn-secondary rk-btn-sm" data-fmt-action="mono">\`M\`</button>
                <button type="button" class="rk-btn-secondary rk-btn-sm" data-fmt-action="codeblock">\`\`\`</button>
                <button type="button" class="rk-btn-secondary rk-btn-sm" data-fmt-action="strip">Plain</button>
                <button type="button" class="rk-btn-secondary rk-btn-sm" data-fmt-action="upper">ABC</button>
                <button type="button" class="rk-btn-secondary rk-btn-sm" data-fmt-action="lower">abc</button>
                <button type="button" class="rk-btn-secondary rk-btn-sm" data-fmt-action="title">Title</button>
                <button type="button" class="rk-btn-secondary rk-btn-sm" data-fmt-action="dedup">Dedup</button>
                <button type="button" class="rk-btn-secondary rk-btn-sm" data-fmt-action="sort">A–Z</button>
                <button type="button" class="rk-btn-secondary rk-btn-sm" data-fmt-action="trim">Trim</button>
                <button type="button" class="rk-btn-secondary rk-btn-sm" id="rkToolCleanLinksBtn">${escapeHtml(t.tools.cleanLinksBtn)}</button>
              </div>
              <div class="rk-tool-btn-row" style="align-items:center;">
                <span class="rk-hint">${escapeHtml(t.tools.splitMaxLabel)}:</span>
                <input type="number" id="rkToolSplitMax" class="rk-text-input" value="800" min="100" max="4000" style="width:76px;">
                <button type="button" class="rk-btn-secondary rk-btn-sm" id="rkToolSplitBtn">${escapeHtml(t.tools.splitBtn)}</button>
                <button type="button" class="rk-btn-primary rk-btn-sm" id="rkToolInsertComposerBtn">${escapeHtml(t.tools.applyToComposerBtn)}</button>
              </div>
              <div id="rkToolSplitOut" style="display:none; flex-direction:column; gap:6px;"></div>
            </div>

            <div class="xenowa-group-title">${escapeHtml(t.tools.extractorTitle)}</div>
            <div class="rk-card">
              <div class="rk-hint">${escapeHtml(t.tools.extractorDesc)}</div>
              <div class="rk-tool-btn-row">
                <button type="button" class="rk-btn-primary rk-btn-sm" id="rkToolScanChatBtn">${escapeHtml(t.tools.scanChatBtn)}</button>
                <button type="button" class="rk-btn-secondary rk-btn-sm" id="rkToolExtractedToCheckerBtn" style="display:none;">${escapeHtml(t.tools.sendPhonesToCheckerBtn)}</button>
              </div>
              <div id="rkToolChatStats" class="rk-stat-grid" style="display:none; grid-template-columns:repeat(4, minmax(0,1fr));"></div>
              <div id="rkToolEntitiesWrap" style="display:none; flex-direction:column; gap:6px;"></div>
            </div>

            <div class="xenowa-group-title">${escapeHtml(t.tools.waMeTitle)}</div>
            <div class="rk-card">
              <div class="rk-grid-2">
                <input type="tel" id="rkToolWaMePhone" class="rk-text-input" placeholder="${escapeHtml(t.tools.waMePhonePlaceholder)}">
                <input type="text" id="rkToolWaMeText" class="rk-text-input" placeholder="${escapeHtml(t.tools.waMeTextPlaceholder)}">
              </div>
              <div class="rk-tool-btn-row">
                <button type="button" class="rk-btn-primary rk-btn-sm" id="rkToolWaMeGenBtn">${escapeHtml(t.tools.waMeGenBtn)}</button>
                <button type="button" class="rk-btn-secondary rk-btn-sm" id="rkToolWaMeCopyBtn" style="display:none;">${escapeHtml(t.tools.copyResultBtn)}</button>
              </div>
              <div id="rkToolWaMeOut" class="rk-inline-link" style="display:none;"></div>
            </div>
          </div>

          <!-- TAB 3: Bulk Sender -->
          <div class="rk-tab-pane ${targetTabId === 'blastTab' ? 'active' : ''}" id="blastTab">
            <div class="rk-blast-banner">
              <div class="rk-blast-banner-title">${escapeHtml(t.blast.guardTitle)}</div>
              <div class="rk-blast-banner-desc">${escapeHtml(t.blast.guardDesc)}</div>
            </div>
            <div class="rk-card">
              <div class="rk-hint" style="font-weight:600; color:var(--rk-text-primary);">${escapeHtml(t.blast.presetsLabel)}</div>
              <div style="display:flex; gap:6px; flex-wrap:wrap; align-items:center;">
                <select id="rkBlastPresetSelect" class="rk-select" style="flex:2; min-width:140px;"></select>
                <button type="button" class="rk-btn-danger rk-btn-sm" id="rkBlastDeletePresetBtn">${escapeHtml(t.blast.deletePresetBtn)}</button>
              </div>
              <div style="display:flex; gap:6px; flex-wrap:wrap;">
                <input type="text" id="rkBlastPresetName" class="rk-text-input" maxlength="60" placeholder="${escapeHtml(t.blast.presetNamePlaceholder)}" style="flex:2; min-width:140px;">
                <button type="button" class="rk-btn-secondary rk-btn-sm" id="rkBlastSavePresetBtn">${escapeHtml(t.blast.savePresetBtn)}</button>
              </div>
            </div>
            <div class="rk-input-group">
              <div class="rk-card-row">
                <label for="rkBlastNumbers" style="margin:0;">${escapeHtml(t.blast.numbersLabel)}</label>
                <div style="display:flex; align-items:center; gap:8px;">
                  <span class="rk-hint" id="rkBlastDetectedCount"></span>
                  <button type="button" class="rk-btn-secondary rk-btn-sm" id="rkBlastImportBtn">${escapeHtml(t.blast.importFileBtn)}</button>
                </div>
              </div>
              <textarea id="rkBlastNumbers" class="rk-text-input" style="height:92px; resize:vertical;" placeholder="${escapeHtml(t.blast.numbersPlaceholder)}"></textarea>
            </div>
            <div class="rk-input-group">
              <div class="rk-card-row">
                <label for="rkBlastMessage" style="margin:0;">${escapeHtml(t.blast.messageLabel)}</label>
                <div style="display:flex; gap:6px;">
                  <button type="button" class="rk-btn-secondary rk-btn-sm" id="rkBlastAnalyzeBtn">${escapeHtml(t.blast.analyzeBtn)}</button>
                  <button type="button" class="rk-btn-secondary rk-btn-sm" id="rkBlastPreviewBtn">${escapeHtml(t.blast.previewBtn)}</button>
                </div>
              </div>
              <textarea id="rkBlastMessage" class="rk-text-input" style="height:88px; resize:vertical;" placeholder="${escapeHtml(t.blast.messagePlaceholder)}"></textarea>
              <div class="rk-hint">${escapeHtml(t.blast.spintaxHint)}</div>
              <div id="rkBlastRiskBox" class="rk-risk-box" style="display:none;"></div>
              <div id="rkBlastPreviewBox" class="rk-preview-box" style="display:none;"></div>
            </div>
            <div class="rk-grid-2">
              <div class="rk-input-group">
                <label for="rkBlastMinDelay">${escapeHtml(t.blast.minDelay)}</label>
                <input type="number" id="rkBlastMinDelay" class="rk-text-input" value="${escapeHtml(settings.blastMinDelay)}" min="2" max="120">
              </div>
              <div class="rk-input-group">
                <label for="rkBlastMaxDelay">${escapeHtml(t.blast.maxDelay)}</label>
                <input type="number" id="rkBlastMaxDelay" class="rk-text-input" value="${escapeHtml(settings.blastMaxDelay)}" min="3" max="300">
              </div>
            </div>
            <div class="rk-stat-grid">
              <div class="rk-stat-card"><div class="rk-stat-value ok" id="rkBlastStatSent">0</div><div class="rk-stat-label">${escapeHtml(t.blast.statSent)}</div></div>
              <div class="rk-stat-card"><div class="rk-stat-value err" id="rkBlastStatFailed">0</div><div class="rk-stat-label">${escapeHtml(t.blast.statFailed)}</div></div>
              <div class="rk-stat-card"><div class="rk-stat-value" id="rkBlastStatLeft">0</div><div class="rk-stat-label">${escapeHtml(t.blast.statRemaining)}</div></div>
            </div>
            <div class="rk-blast-status-box">
              <div class="rk-blast-status-row">
                <span id="rkBlastStatusText">${escapeHtml(t.blast.statusReady)}</span>
                <span id="rkBlastProgressText">0 / 0 (0%)</span>
              </div>
              <div class="rk-progress-bar"><div class="rk-progress-fill" id="rkBlastProgressFill" style="width:0%;"></div></div>
            </div>
            <div class="rk-console-box" id="rkBlastConsole">
              <div class="rk-console-line info">[${new Date().toLocaleTimeString()}] ${escapeHtml(t.blast.readyLog)}</div>
            </div>
            <div style="display:flex; gap:8px; flex-wrap:wrap;">
              <button type="button" class="rk-btn-primary" id="rkStartBlastBtn" style="flex:2;">${escapeHtml(t.blast.startBtn)}</button>
              <button type="button" class="rk-btn-secondary" id="rkPauseBlastBtn" style="display:none; flex:1;">${escapeHtml(t.blast.pauseBtn)}</button>
              <button type="button" class="rk-btn-danger" id="rkStopBlastBtn" style="display:none; flex:1;">${escapeHtml(t.blast.stopBtn)}</button>
              <button type="button" class="rk-btn-secondary" id="rkBlastClearLogBtn">${escapeHtml(t.blast.clearLogBtn)}</button>
              <button type="button" class="rk-btn-secondary" id="rkBlastExportReportBtn" disabled>${escapeHtml(t.blast.exportReportBtn)}</button>
            </div>
          </div>

          <!-- TAB 4: Number Checker -->
          <div class="rk-tab-pane ${targetTabId === 'checkerTab' ? 'active' : ''}" id="checkerTab">
            <div class="rk-blast-banner">
              <div class="rk-blast-banner-title">${escapeHtml(t.checker.title)}</div>
              <div class="rk-blast-banner-desc">${escapeHtml(t.checker.desc)}</div>
            </div>
            <div class="rk-input-group">
              <div class="rk-card-row">
                <label for="rkCheckerInputNumbers" style="margin:0;">${escapeHtml(t.checker.inputLabel)}</label>
                <div style="display:flex; align-items:center; gap:8px;">
                  <span class="rk-hint" id="rkCheckerDetectedCount"></span>
                  <button type="button" class="rk-btn-secondary rk-btn-sm" id="rkCheckerImportBtn">${escapeHtml(t.checker.importFileBtn)}</button>
                </div>
              </div>
              <textarea id="rkCheckerInputNumbers" class="rk-text-input" style="height:88px; resize:vertical;" placeholder="${escapeHtml(t.checker.inputPlaceholder)}"></textarea>
            </div>
            <div class="rk-card-row">
              <div style="display:flex; align-items:center; gap:8px;">
                <label for="rkCheckerDelay" class="rk-hint" style="margin:0;">${escapeHtml(t.checker.delayLabel)}:</label>
                <input type="number" id="rkCheckerDelay" class="rk-text-input" value="${escapeHtml(settings.checkerDelay)}" min="1" max="30" style="width:70px;">
              </div>
              <div style="display:flex; gap:8px;">
                <button type="button" class="rk-btn-primary" id="rkStartCheckerBtn">${escapeHtml(t.checker.startBtn)}</button>
                <button type="button" class="rk-btn-secondary" id="rkPauseCheckerBtn" style="display:none;">${escapeHtml(t.checker.pauseBtn)}</button>
                <button type="button" class="rk-btn-danger" id="rkStopCheckerBtn" style="display:none;">${escapeHtml(t.checker.stopBtn)}</button>
              </div>
            </div>
            <div class="rk-blast-status-box">
              <div class="rk-blast-status-row">
                <span id="rkCheckerStatusText">${escapeHtml(t.checker.statusReady)}</span>
                <span id="rkCheckerProgressText">0 / 0 (0%)</span>
              </div>
              <div class="rk-progress-bar"><div class="rk-progress-fill" id="rkCheckerProgressFill" style="width:0%;"></div></div>
            </div>
            <div class="rk-console-box" id="rkCheckerConsole" style="height:84px;">
              <div class="rk-console-line info">[${new Date().toLocaleTimeString()}] ${escapeHtml(t.checker.statusReady)}</div>
            </div>
            <div class="rk-grid-3">
              <div class="rk-checker-result-card">
                <div class="rk-checker-card-header"><span>${escapeHtml(t.checker.validLabel)}</span><span class="rk-checker-badge valid" id="rkCheckerValidCountBadge">0</span></div>
                <textarea id="rkCheckerValidOutput" class="rk-checker-result-textarea" readonly></textarea>
                <div style="display:flex; gap:4px;">
                  <button type="button" class="rk-btn-secondary rk-btn-sm" id="rkCopyValidBtn" style="flex:1;">${escapeHtml(t.checker.copyValidBtn)}</button>
                  <button type="button" class="rk-btn-primary rk-btn-sm" id="rkSendValidToBlastBtn" style="flex:1;">${escapeHtml(t.checker.sendToBlastBtn)}</button>
                </div>
              </div>
              <div class="rk-checker-result-card">
                <div class="rk-checker-card-header"><span>${escapeHtml(t.checker.invalidLabel)}</span><span class="rk-checker-badge invalid" id="rkCheckerInvalidCountBadge">0</span></div>
                <textarea id="rkCheckerInvalidOutput" class="rk-checker-result-textarea" readonly></textarea>
                <button type="button" class="rk-btn-secondary rk-btn-sm" id="rkCopyInvalidBtn">${escapeHtml(t.checker.copyInvalidBtn)}</button>
              </div>
              <div class="rk-checker-result-card">
                <div class="rk-checker-card-header"><span>${escapeHtml(t.checker.unknownLabel)}</span><span class="rk-checker-badge unknown" id="rkCheckerUnknownCountBadge">0</span></div>
                <textarea id="rkCheckerUnknownOutput" class="rk-checker-result-textarea" readonly></textarea>
                <button type="button" class="rk-btn-secondary rk-btn-sm" id="rkExportCheckerCsvBtn">${escapeHtml(t.checker.exportCsvBtn)}</button>
              </div>
            </div>
          </div>

          <!-- TAB 5: Auto-Responder -->
          <div class="rk-tab-pane ${targetTabId === 'autoReplyTab' ? 'active' : ''}" id="autoReplyTab">
            <div class="xenowa-setting-item">
              <div class="xenowa-setting-info">
                <div class="xenowa-setting-name">${escapeHtml(t.autoReply.enableSwitch)}</div>
                <div class="xenowa-setting-desc">${escapeHtml(t.autoReply.desc)}</div>
              </div>
              <label class="rk-switch"><input type="checkbox" id="rkToggleAutoResponder" ${settings.enableAutoResponder ? 'checked' : ''}><span class="rk-slider"></span></label>
            </div>
            <div class="xenowa-setting-item">
              <div class="xenowa-setting-info">
                <div class="xenowa-setting-name">${escapeHtml(t.autoReply.ignoreGroupsTitle)}</div>
                <div class="xenowa-setting-desc">${escapeHtml(t.autoReply.ignoreGroupsDesc)}</div>
              </div>
              <label class="rk-switch"><input type="checkbox" id="rkToggleIgnoreGroups" ${settings.autoResponderIgnoreGroups ? 'checked' : ''}><span class="rk-slider"></span></label>
            </div>
            <div class="rk-card">
              <div class="rk-card-row">
                <div>
                  <div class="xenowa-setting-name">${escapeHtml(t.autoReply.cooldownLabel)}</div>
                  <div class="xenowa-setting-desc">${escapeHtml(t.autoReply.cooldownDesc)}</div>
                </div>
                <input type="number" id="rkAutoReplyCooldown" class="rk-text-input" value="${escapeHtml(settings.autoResponderCooldown)}" min="1" max="1440" style="width:76px; text-align:center;">
              </div>
            </div>
            <div class="rk-card">
              <div class="rk-card-row">
                <div class="xenowa-setting-name">${escapeHtml(t.autoReply.scheduleTitle)}</div>
                <label class="rk-switch"><input type="checkbox" id="rkSchedEnabled"><span class="rk-slider"></span></label>
              </div>
              <div class="rk-grid-3">
                <select id="rkSchedMode" class="rk-select">
                  <option value="inside">${escapeHtml(t.autoReply.scheduleInside)}</option>
                  <option value="outside">${escapeHtml(t.autoReply.scheduleOutside)}</option>
                </select>
                <div style="display:flex; align-items:center; gap:6px;">
                  <span class="rk-hint">${escapeHtml(t.autoReply.scheduleStart)}</span>
                  <input type="time" id="rkSchedStart" class="rk-text-input" value="09:00">
                </div>
                <div style="display:flex; align-items:center; gap:6px;">
                  <span class="rk-hint">${escapeHtml(t.autoReply.scheduleEnd)}</span>
                  <input type="time" id="rkSchedEnd" class="rk-text-input" value="18:00">
                </div>
              </div>
              <div id="rkSchedDays" class="rk-day-chips"></div>
            </div>
            <div class="rk-autoreply-form">
              <div style="font-weight:600; font-size:13px;">${escapeHtml(t.autoReply.addNewTitle)}</div>
              <input type="hidden" id="rkEditRuleId">
              <div class="rk-grid-2">
                <div class="rk-input-group">
                  <label for="rkInputRuleKeyword">${escapeHtml(t.autoReply.keywordLabel)}</label>
                  <input type="text" id="rkInputRuleKeyword" class="rk-text-input" placeholder="${escapeHtml(t.autoReply.keywordPlaceholder)}">
                </div>
                <div class="rk-input-group">
                  <label for="rkSelectRuleMatchType">${escapeHtml(t.autoReply.matchTypeLabel)}</label>
                  <select id="rkSelectRuleMatchType" class="rk-select">
                    <option value="contains">${escapeHtml(t.autoReply.matchContains)}</option>
                    <option value="exact">${escapeHtml(t.autoReply.matchExact)}</option>
                    <option value="startsWith">${escapeHtml(t.autoReply.matchStartsWith)}</option>
                    <option value="word">${escapeHtml(t.autoReply.matchWord)}</option>
                  </select>
                </div>
              </div>
              <div class="rk-input-group">
                <label for="rkInputRuleReplyText">${escapeHtml(t.autoReply.replyTextLabel)}</label>
                <textarea id="rkInputRuleReplyText" class="rk-text-input" style="height:68px; resize:vertical;" placeholder="${escapeHtml(t.autoReply.replyPlaceholder)}"></textarea>
              </div>
              <div id="rkAutoReplyFormError" class="rk-form-error"></div>
              <div style="display:flex; justify-content:flex-end; gap:8px;">
                <button type="button" class="rk-btn-secondary" id="rkCancelRuleBtn" style="display:none;">${escapeHtml(t.cancel)}</button>
                <button type="button" class="rk-btn-primary" id="rkSaveRuleBtn">${escapeHtml(t.autoReply.saveRuleBtn)}</button>
              </div>
            </div>
            <div class="rk-card">
              <div style="font-size:12.5px; font-weight:600;">${escapeHtml(t.autoReply.testTitle)}</div>
              <div style="display:flex; gap:8px;">
                <input type="text" id="rkAutoReplyTestInput" class="rk-text-input" placeholder="${escapeHtml(t.autoReply.testPlaceholder)}">
                <button type="button" class="rk-btn-secondary" id="rkAutoReplyTestBtn">${escapeHtml(t.autoReply.testBtn)}</button>
              </div>
              <div id="rkAutoReplyTestResult" class="rk-hint"></div>
            </div>
            <div class="xenowa-group-title">${escapeHtml(t.autoReply.activeRulesTitle)}</div>
            <div class="rk-autoreply-list" id="rkAutoReplyListContainer"></div>
          </div>

          <!-- TAB 6: Export Contacts -->
          <div class="rk-tab-pane ${targetTabId === 'exportTab' ? 'active' : ''}" id="exportTab">
            <div class="rk-export-card">
              <div class="rk-export-title">${escapeHtml(t.export.groupTitle)}</div>
              <div class="rk-export-desc">${escapeHtml(t.export.groupDesc)}</div>
              <button type="button" class="rk-btn-primary" id="rkFetchGroupMembersBtn" style="width:100%;">${escapeHtml(t.export.fetchGroupBtn)}</button>
            </div>
            <div class="rk-export-card">
              <div class="rk-export-title">${escapeHtml(t.export.chatTitle)}</div>
              <div class="rk-export-desc">${escapeHtml(t.export.chatDesc)}</div>
              <button type="button" class="rk-btn-secondary" id="rkFetchChatContactsBtn" style="width:100%;">${escapeHtml(t.export.fetchChatsBtn)}</button>
            </div>
            <div id="rkExportResultsSection" class="rk-card" style="display:none;">
              <div class="rk-card-row">
                <div style="font-weight:600; font-size:13px;">${escapeHtml(t.export.resultsTitle)}</div>
                <span id="rkExportCountBadge" class="rk-checker-badge valid">0</span>
              </div>
              <div class="rk-grid-2">
                <input type="search" id="rkExportSearch" class="rk-text-input" placeholder="${escapeHtml(t.export.searchPlaceholder)}">
                <select id="rkExportSort" class="rk-select">
                  <option value="name_asc">${escapeHtml(t.export.sortNameAsc)}</option>
                  <option value="name_desc">${escapeHtml(t.export.sortNameDesc)}</option>
                  <option value="phone_asc">${escapeHtml(t.export.sortPhoneAsc)}</option>
                  <option value="role_admin">${escapeHtml(t.export.sortAdminFirst)}</option>
                </select>
              </div>
              <div class="rk-export-preview-box">
                <table class="rk-export-preview-table">
                  <thead>
                    <tr>
                      <th style="width:34px;">#</th>
                      <th>${escapeHtml(t.export.tableColName)}</th>
                      <th>${escapeHtml(t.export.tableColPhone)}</th>
                      <th>${escapeHtml(t.export.tableColRole)}</th>
                    </tr>
                  </thead>
                  <tbody id="rkExportTableBody"></tbody>
                </table>
              </div>
              <div class="rk-export-actions">
                <button type="button" class="rk-btn-secondary rk-btn-sm" id="rkDownloadCsvBtn">${escapeHtml(t.export.downloadCsvBtn)}</button>
                <button type="button" class="rk-btn-secondary rk-btn-sm" id="rkDownloadTxtBtn">${escapeHtml(t.export.downloadTxtBtn)}</button>
                <button type="button" class="rk-btn-secondary rk-btn-sm" id="rkDownloadVcfBtn">${escapeHtml(t.export.downloadVcfBtn)}</button>
                <button type="button" class="rk-btn-secondary rk-btn-sm" id="rkCopyExportBtn">${escapeHtml(t.export.copyBtn)}</button>
                <button type="button" class="rk-btn-primary rk-btn-sm" id="rkExportToBlastBtn">${escapeHtml(t.export.sendToBlastBtn)}</button>
                <button type="button" class="rk-btn-primary rk-btn-sm" id="rkExportToCheckerBtn">${escapeHtml(t.export.sendToCheckerBtn)}</button>
              </div>
            </div>
          </div>

          <!-- TAB 8: Desktop, Profiles & Diagnostics -->
          <div class="rk-tab-pane ${targetTabId === 'desktopTab' ? 'active' : ''}" id="desktopTab">
            <div class="xenowa-group-title">${escapeHtml(t.desktop.title)}</div>
            <div class="xenowa-setting-item">
              <div class="xenowa-setting-info">
                <div class="xenowa-setting-name">${escapeHtml(t.desktop.minimizeToTrayTitle)}</div>
                <div class="xenowa-setting-desc">${escapeHtml(t.desktop.minimizeToTrayDesc)}</div>
              </div>
              <label class="rk-switch"><input type="checkbox" id="rkToggleMinimizeToTray"><span class="rk-slider"></span></label>
            </div>
            <div class="xenowa-setting-item">
              <div class="xenowa-setting-info">
                <div class="xenowa-setting-name">${escapeHtml(t.desktop.nativeNotificationsTitle)}</div>
                <div class="xenowa-setting-desc">${escapeHtml(t.desktop.nativeNotificationsDesc)}</div>
              </div>
              <label class="rk-switch"><input type="checkbox" id="rkToggleNativeNotif"><span class="rk-slider"></span></label>
            </div>
            <div class="xenowa-setting-item">
              <div class="xenowa-setting-info">
                <div class="xenowa-setting-name">${escapeHtml(t.desktop.alwaysOnTopTitle)}</div>
                <div class="xenowa-setting-desc">${escapeHtml(t.desktop.alwaysOnTopDesc)}</div>
              </div>
              <label class="rk-switch"><input type="checkbox" id="rkToggleAlwaysOnTop"><span class="rk-slider"></span></label>
            </div>
            <div class="xenowa-setting-item">
              <div class="xenowa-setting-info">
                <div class="xenowa-setting-name">${escapeHtml(t.desktop.launchAtLoginTitle)}</div>
                <div class="xenowa-setting-desc">${escapeHtml(t.desktop.launchAtLoginDesc)}</div>
              </div>
              <label class="rk-switch"><input type="checkbox" id="rkToggleLaunchAtLogin"><span class="rk-slider"></span></label>
            </div>
            <div class="xenowa-setting-item">
              <div class="xenowa-setting-info">
                <div class="xenowa-setting-name">${escapeHtml(t.desktop.hwAccelTitle)}</div>
                <div class="xenowa-setting-desc">${escapeHtml(t.desktop.hwAccelDesc)}</div>
              </div>
              <label class="rk-switch"><input type="checkbox" id="rkToggleHwAccel"><span class="rk-slider"></span></label>
            </div>
            <div class="xenowa-setting-item">
              <div class="xenowa-setting-info">
                <div class="xenowa-setting-name">${escapeHtml(t.desktop.contentProtectionTitle)}</div>
                <div class="xenowa-setting-desc">${escapeHtml(t.desktop.contentProtectionDesc)}</div>
              </div>
              <label class="rk-switch"><input type="checkbox" id="rkToggleContentProtection"><span class="rk-slider"></span></label>
            </div>
            <div class="xenowa-setting-item">
              <div class="xenowa-setting-info">
                <div class="xenowa-setting-name">${escapeHtml(t.desktop.bossKeyTitle)}</div>
                <div class="xenowa-setting-desc">${escapeHtml(t.desktop.bossKeyDesc)}</div>
              </div>
              <label class="rk-switch"><input type="checkbox" id="rkToggleGlobalBossKey"><span class="rk-slider"></span></label>
            </div>
            <div class="xenowa-setting-item">
              <div class="xenowa-setting-info">
                <div class="xenowa-setting-name">${escapeHtml(t.desktop.opacityTitle)}</div>
                <div class="xenowa-setting-desc">${escapeHtml(t.desktop.opacityDesc)}</div>
              </div>
              <div class="rk-opacity-row">
                <input type="range" id="rkWindowOpacitySlider" class="rk-opacity-slider" min="40" max="100" step="5" value="100">
                <span class="rk-zoom-value" id="rkWindowOpacityValue">100%</span>
              </div>
            </div>
            <div class="xenowa-setting-item">
              <div class="xenowa-setting-info">
                <div class="xenowa-setting-name">${escapeHtml(t.desktop.zoomTitle)}</div>
                <div class="xenowa-setting-desc">${escapeHtml(t.desktop.zoomDesc)}</div>
              </div>
              <div class="rk-zoom-controls">
                <button type="button" class="rk-btn-secondary rk-btn-sm" id="rkZoomOutBtn">-</button>
                <span class="rk-zoom-value" id="rkZoomValue">100%</span>
                <button type="button" class="rk-btn-secondary rk-btn-sm" id="rkZoomInBtn">+</button>
                <button type="button" class="rk-btn-secondary rk-btn-sm" id="rkZoomResetBtn">${escapeHtml(t.desktop.zoomReset)}</button>
              </div>
            </div>
            <div class="xenowa-setting-item">
              <div class="xenowa-setting-info">
                <div class="xenowa-setting-name">${escapeHtml(t.desktop.spellcheckTitle)}</div>
                <div class="xenowa-setting-desc">${escapeHtml(t.desktop.spellcheckDesc)}</div>
              </div>
              <select id="rkSelectSpellLang" class="rk-select" style="width:170px;">
                <option value="id,en-US">Indonesia + English</option>
                <option value="id">Indonesia</option>
                <option value="en-US">English (US)</option>
              </select>
            </div>

            <div class="xenowa-group-title">${escapeHtml(t.desktop.profilesTitle)}</div>
            <div class="rk-card">
              <div class="rk-hint">${escapeHtml(t.desktop.profilesDesc)}</div>
              <div id="rkDesktopProfilesList"></div>
              <div style="display:flex; gap:8px; margin-top:4px;">
                <input type="text" id="rkAddProfileName" class="rk-text-input" maxlength="40" placeholder="${escapeHtml(t.desktop.addProfilePlaceholder)}">
                <button type="button" class="rk-btn-primary rk-btn-sm" id="rkAddProfileBtn">${escapeHtml(t.desktop.addProfileBtn)}</button>
              </div>
            </div>

            <div class="xenowa-group-title">${escapeHtml(t.desktop.shortcutsTitle)}</div>
            <div class="rk-card">
              <div class="rk-shortcut-list">
                <div class="rk-shortcut-item">${escapeHtml(t.desktop.shortcutSettings)}</div>
                <div class="rk-shortcut-item">${escapeHtml(t.desktop.shortcutPalette)}</div>
                <div class="rk-shortcut-item">${escapeHtml(t.desktop.shortcutLock)}</div>
                <div class="rk-shortcut-item">${escapeHtml(t.desktop.shortcutBlur)}</div>
                <div class="rk-shortcut-item">${escapeHtml(t.desktop.shortcutZen)}</div>
                <div class="rk-shortcut-item">${escapeHtml(t.desktop.shortcutBossKey)}</div>
                <div class="rk-shortcut-item">${escapeHtml(t.desktop.shortcutZoom)}</div>
              </div>
            </div>

            <div class="xenowa-group-title">${escapeHtml(t.desktop.storageTitle)}</div>
            <div class="rk-card">
              <div class="rk-card-row">
                <div class="rk-hint">${escapeHtml(t.desktop.storageDesc)}</div>
                <button type="button" class="rk-btn-secondary rk-btn-sm" id="rkRefreshStorageBtn">${escapeHtml(t.desktop.storageRefreshBtn)}</button>
              </div>
              <div id="rkStorageStatsList"></div>
            </div>

            <div class="xenowa-group-title">${escapeHtml(t.desktop.diagnosticsTitle)}</div>
            <div class="rk-card">
              <div class="rk-hint">${escapeHtml(t.desktop.diagnosticsDesc)}</div>
              <div style="display:flex; gap:8px; flex-wrap:wrap;">
                <button type="button" class="rk-btn-secondary rk-btn-sm" id="rkRunDiagBtn">${escapeHtml(t.desktop.runDiagnosticsBtn)}</button>
                <button type="button" class="rk-btn-secondary rk-btn-sm" id="rkCopyDiagBtn" disabled>${escapeHtml(t.desktop.copyDiagnosticsBtn)}</button>
                <button type="button" class="rk-btn-secondary rk-btn-sm" id="rkSaveDiagFileBtn" disabled>${escapeHtml(t.desktop.saveDiagFileBtn)}</button>
              </div>
              <div id="rkDiagnosticsList" class="rk-diag-list"></div>
            </div>

            <div class="xenowa-group-title">${escapeHtml(t.desktop.aboutTitle)}</div>
            <div class="rk-card">
              <div class="rk-info-grid" id="rkDesktopInfoGrid"></div>
              <button type="button" class="rk-btn-secondary" id="rkOpenUserDataBtn">${escapeHtml(t.desktop.openDataBtn)}</button>
            </div>
          </div>
        </div>

        <div class="rk-modal-footer">
          <div class="rk-footer-group">
            <span>${escapeHtml(t.profiles.pillLabel)} #${escapeHtml(getActiveProfileId())} · ${escapeHtml(getProfileName())}</span>
            <span class="rk-status-indicator">
              <span class="rk-status-dot ${settings.enableAutoResponder ? 'on' : ''}" id="rkFooterArDot"></span>
              <span id="rkFooterArText">${escapeHtml(settings.enableAutoResponder ? t.modal.autoReplyOn : t.modal.autoReplyOff)}</span>
            </span>
          </div>
          <div class="rk-footer-group">
            <span class="rk-hint">Ctrl+Shift+K</span>
            <button type="button" class="rk-footer-link" id="rkFooterDiagBtn">${escapeHtml(t.modal.diagnosticsLink)}</button>
          </div>
        </div>
      </div>
    `;

    document.body.appendChild(backdrop);

    const closeModal = () => {
      window.removeEventListener('keydown', onModalEsc);
      backdrop.remove();
      if (typeof activePillRefresher === 'function') {
        activePillRefresher();
      }
    };
    const onModalEsc = (e) => {
      if (e.key === 'Escape' && !document.getElementById('xenowaChangePinModal')) {
        closeModal();
      }
    };
    window.addEventListener('keydown', onModalEsc);

    backdrop.querySelector('#rkCloseModalBtn').onclick = closeModal;
    const zenHeaderBtn = backdrop.querySelector('#rkHeaderZenBtn');
    if (zenHeaderBtn) {
      zenHeaderBtn.onclick = () => {
        toggleZenMode();
        closeModal();
      };
    }
    backdrop.querySelector('#rkHeaderLockBtn').onclick = () => {
      closeModal();
      lockApp();
    };
    backdrop.querySelector('#rkFooterDiagBtn').onclick = () => {
      backdrop.querySelector('.rk-tab-button[data-tab="desktopTab"]')?.click();
      setTimeout(() => backdrop.querySelector('#rkRunDiagBtn')?.click(), 40);
    };
    backdrop.onclick = (e) => {
      if (e.target === backdrop) closeModal();
    };

    backdrop.querySelectorAll('.rk-tab-button').forEach((btn) => {
      btn.onclick = () => {
        backdrop.querySelectorAll('.rk-tab-button').forEach((b) => b.classList.remove('active'));
        backdrop.querySelectorAll('.rk-tab-pane').forEach((p) => p.classList.remove('active'));
        btn.classList.add('active');
        const target = backdrop.querySelector(`#${btn.dataset.tab}`);
        if (target) target.classList.add('active');
      };
    });

    backdrop.querySelectorAll('.xenowa-lang-btn').forEach((btn) => {
      btn.onclick = () => setLanguage(btn.dataset.lang);
    });

    const bindToggle = (selector, key, callback) => {
      const el = backdrop.querySelector(selector);
      if (!el) return;
      el.onchange = (e) => {
        settings[key] = e.target.checked;
        saveSettings();
        if (callback) callback(e.target.checked);
      };
    };

    // Direct chat + Recent chips
    const directBtn = backdrop.querySelector('#rkStartDirectChatBtn');
    const directInput = backdrop.querySelector('#rkDirectPhoneInput');
    const recentWrap = backdrop.querySelector('#rkRecentDirectChats');

    const renderRecentChips = () => {
      if (!recentWrap) return;
      const list = Array.isArray(settings.recentDirectChats) ? settings.recentDirectChats : [];
      if (list.length === 0) {
        recentWrap.style.display = 'none';
        recentWrap.innerHTML = '';
        return;
      }
      const tNow = getI18n();
      recentWrap.style.display = 'flex';
      recentWrap.innerHTML = `
        <span class="rk-hint">${escapeHtml(tNow.directChat.recentTitle)}</span>
        ${list.map((p) => `<button type="button" class="rk-recent-chip" data-phone="${escapeHtml(p)}">+${escapeHtml(p)}</button>`).join('')}
        <button type="button" class="rk-btn-secondary rk-btn-sm" id="rkClearRecentDirectBtn">${escapeHtml(tNow.directChat.clearRecent)}</button>
      `;
      recentWrap.querySelectorAll('.rk-recent-chip').forEach((chip) => {
        chip.onclick = () => {
          openChatForPhone(chip.dataset.phone, { recordRecent: true });
          closeModal();
        };
      });
      const clearRecent = recentWrap.querySelector('#rkClearRecentDirectBtn');
      if (clearRecent) {
        clearRecent.onclick = () => {
          settings.recentDirectChats = [];
          saveSettings();
          renderRecentChips();
        };
      }
    };
    renderRecentChips();

    directBtn.onclick = () => {
      const ok = openChatForPhone(directInput.value, { recordRecent: true });
      if (!ok) {
        showToast(t.sections.directChat, t.directChat.invalidNotice, 'warn');
        return;
      }
      closeModal();
    };
    directInput.onkeydown = (e) => {
      if (e.key === 'Enter') directBtn.click();
    };
    const pasteDirectBtn = backdrop.querySelector('#rkPasteDirectPhoneBtn');
    if (pasteDirectBtn) {
      pasteDirectBtn.onclick = async () => {
        const text = window.electronAPI?.readClipboardText
          ? await window.electronAPI.readClipboardText().catch(() => '')
          : (navigator.clipboard?.readText ? await navigator.clipboard.readText().catch(() => '') : '');
        const m = String(text || '').match(/(\+?\d[\d\s\-()]{6,}\d)/);
        if (!m) {
          showToast(t.sections.directChat, t.directChat.noPhoneInClipboard, 'warn');
          return;
        }
        directInput.value = m[1].trim();
        directInput.focus();
      };
    }

    // Feature toggles
    bindToggle('#rkToggleBlurContacts', 'blurContacts');
    bindToggle('#rkToggleBlurMessages', 'blurMessages');
    bindToggle('#rkToggleBlurMedia', 'blurMedia');
    bindToggle('#rkTogglePinLock', 'pinLockEnabled');
    bindToggle('#rkToggleStoryDownload', 'enableStoryDownload', scanStoryViewer);
    bindToggle('#rkToggleViewOnce', 'unlockViewOnce', scanViewOnceMessages);
    bindToggle('#rkToggleQuickReplies', 'enableQuickReplies');
    bindToggle('#rkToggleVoiceNotes', 'enhanceVoiceNotes', scanVoiceNotes);
    bindToggle('#rkToggleChatFilters', 'enableChatFilters', () => {
      injectChatFilterBar();
      applyChatFilter(activeChatFilter);
    });
    bindToggle('#rkToggleSyntax', 'enableSyntaxHighlight', highlightCodeBlocks);
    bindToggle('#rkToggleAutoResponder', 'enableAutoResponder');
    bindToggle('#rkToggleIgnoreGroups', 'autoResponderIgnoreGroups');

    backdrop.querySelector('#rkSelectIdleLock').onchange = (e) => {
      settings.idleLockMinutes = clampNumber(e.target.value, 0, 240, 0);
      saveSettings();
      resetIdleTimer();
    };

    backdrop.querySelector('#rkSelectVnSpeed').onchange = (e) => {
      const spd = Number(e.target.value);
      if (VALID_VN_SPEEDS.includes(spd)) {
        settings.defaultVnSpeed = spd;
        saveSettings();
      }
    };

    const countryPreset = backdrop.querySelector('#rkSelectCountryPreset');
    const countryInput = backdrop.querySelector('#rkInputCountryCode');
    if (countryPreset && countryInput) {
      countryPreset.onchange = (e) => {
        countryInput.value = e.target.value;
        settings.defaultCountryCode = e.target.value;
        saveSettings();
      };
      countryInput.onchange = (e) => {
        const cc = e.target.value.replace(/\D/g, '').slice(0, 4) || '62';
        e.target.value = cc;
        settings.defaultCountryCode = cc;
        if (COUNTRY_CODE_PRESETS.some((p) => p.code === cc)) {
          countryPreset.value = cc;
        }
        saveSettings();
      };
    }

    backdrop.querySelector('#rkConfigurePinBtn').onclick = openChangePinDialog;
    backdrop.querySelector('#rkLockNowBtn').onclick = () => {
      closeModal();
      lockApp();
    };
    backdrop.querySelector('#rkLockAllBtn').onclick = () => {
      closeModal();
      if (window.electronAPI?.lockAll) window.electronAPI.lockAll();
      else lockApp();
    };

    // Backup, Merge, Restore & Auto-Snapshot Rollback
    const snapshotsListEl = backdrop.querySelector('#rkSnapshotsList');
    const renderSnapshots = () => {
      if (!snapshotsListEl) return;
      const tS = getI18n();
      const list = loadConfigSnapshots();
      if (list.length === 0) {
        snapshotsListEl.innerHTML = `<div class="rk-hint">${escapeHtml(tS.snapshots.emptyNotice)}</div>`;
        return;
      }
      snapshotsListEl.innerHTML = list.map((s) => `
        <div class="rk-snapshot-row" data-snap-id="${escapeHtml(s.id)}">
          <div class="rk-snapshot-meta">
            <span class="rk-snapshot-reason">${escapeHtml(s.reason)}</span>
            <span class="rk-hint">${escapeHtml(new Date(s.createdAt).toLocaleString())}</span>
          </div>
          <button type="button" class="rk-btn-secondary rk-btn-sm rk-restore-snap-btn" data-snap-id="${escapeHtml(s.id)}">${escapeHtml(tS.snapshots.restoreBtn)}</button>
        </div>
      `).join('');
      snapshotsListEl.querySelectorAll('.rk-restore-snap-btn').forEach((btn) => {
        btn.onclick = () => {
          const snap = loadConfigSnapshots().find((x) => x.id === btn.dataset.snapId);
          if (!snap || !snap.settings) return;
          saveConfigSnapshot('pre-rollback');
          settings = validateSettings(snap.settings, DEFAULT_SETTINGS);
          saveSettings();
          showToast(tS.snapshots.title, tS.snapshots.restoreToast, 'online');
          closeModal();
          openSettingsModal('featuresTab');
        };
      });
    };
    renderSnapshots();

    backdrop.querySelector('#rkBackupSettingsBtn').onclick = () => {
      const payload = {
        app: 'XenoWA',
        version: BOOTSTRAP.appVersion || '3.0.0',
        exportedAt: new Date().toISOString(),
        language: currentLang,
        settings
      };
      const dateStr = new Date().toISOString().split('T')[0];
      downloadFile(JSON.stringify(payload, null, 2), `xenowa-backup-${dateStr}.json`, 'application/json');
      showToast(t.backup.title, t.backup.backupToast, 'online');
    };

    const handleRestore = async (mode) => {
      const raw = await pickTextFile('.json');
      if (!raw) return;
      try {
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== 'object' || !parsed.settings) {
          showToast(t.backup.title, t.backup.restoreError, 'error');
          return;
        }
        saveConfigSnapshot(mode === 'merge' ? 'pre-merge' : 'pre-restore');
        settings = applyBackupPayload(settings, parsed.settings, mode, DEFAULT_SETTINGS);
        saveSettings();
        if (mode === 'replace' && (parsed.language === 'id' || parsed.language === 'en')) {
          currentLang = parsed.language;
          localStorage.setItem(LANG_KEY, currentLang);
        }
        showToast(t.backup.title, mode === 'merge' ? t.backup.mergeToast : t.backup.restoreToast, 'online');
        closeModal();
        openSettingsModal('featuresTab');
      } catch {
        showToast(t.backup.title, t.backup.restoreError, 'error');
      }
    };

    backdrop.querySelector('#rkMergeSettingsBtn').onclick = () => handleRestore('merge');
    backdrop.querySelector('#rkRestoreSettingsBtn').onclick = () => handleRestore('replace');

    // Cache cleaner
    backdrop.querySelector('#rkClearCacheBtn').onclick = async (e) => {
      const btn = e.currentTarget;
      const original = btn.textContent;
      btn.textContent = t.storage.clearing;
      btn.disabled = true;
      try {
        if (window.electronAPI?.clearCache) {
          const res = await window.electronAPI.clearCache();
          if (res && res.success === false) throw new Error(res.error || 'Error');
        }
        showToast(t.storage.title, t.storage.clearToast, 'online');
      } catch {
        showToast(t.storage.title, t.storage.clearError, 'error');
      } finally {
        btn.textContent = original;
        btn.disabled = false;
      }
    };

    backdrop.querySelector('#rkResetAllSettingsBtn').onclick = async () => {
      const tNow = getI18n();
      const confirmed = await showConfirmDialog(
        tNow.desktop.resetAllSettingsBtn,
        tNow.desktop.resetAllSettingsConfirm,
        { confirmLabel: tNow.confirm, danger: true }
      );
      if (!confirmed) return;
      saveConfigSnapshot('pre-reset');
      settings = validateSettings({}, DEFAULT_SETTINGS);
      saveSettings();
      showToast('XenoWA', tNow.desktop.resetAllSettingsToast, 'online');
      closeModal();
      openSettingsModal('featuresTab');
    };

    initAutotextSuite(backdrop);
    initNotesSuite(backdrop);
    initToolsSuite(backdrop);
    initBlastSuite(backdrop);
    initCheckerSuite(backdrop);
    initAutoReplySuite(backdrop);
    initExportSuite(backdrop);
    initDesktopSuite(backdrop);
    updateModalTabBadges();
  }

  // ========================================================
  // Global Shortcuts, IPC Listeners & Debounced Observer
  // ========================================================
  function runDomEnhancements() {
    syncThemeWithWhatsApp();
    injectHeaderButton();
    injectChatFilterBar();
    applyChatFilter(activeChatFilter);
    scanStoryViewer();
    scanVoiceNotes();
    scanViewOnceMessages();
    highlightCodeBlocks();
    rebrandWhatsAppUI();
  }

  function init() {
    if (window.__XENOWA_ENHANCER_INITIALIZED) return;
    window.__XENOWA_ENHANCER_INITIALIZED = true;

    applyPrivacyClasses();
    syncThemeWithWhatsApp();
    installTitleHook();
    initQuickReplies();
    initAutoResponderEngine();
    initIdleAutoLock();

    if (settings.pinLockEnabled) {
      lockApp();
    }

    // Keyboard shortcuts
    window.addEventListener('keydown', (e) => {
      if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'l') {
        e.preventDefault();
        lockApp();
      } else if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'b') {
        e.preventDefault();
        const next = !(settings.blurContacts || settings.blurMessages || settings.blurMedia);
        settings.blurContacts = next;
        settings.blurMessages = next;
        settings.blurMedia = next;
        saveSettings();
      } else if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 's') {
        e.preventDefault();
        if (isLocked) return;
        const existingModal = document.getElementById('xenowaSettingsModal');
        if (existingModal) {
          existingModal.remove();
          if (typeof activePillRefresher === 'function') activePillRefresher();
        } else {
          openSettingsModal('featuresTab');
        }
      } else if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        openCommandPalette();
      } else if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        toggleZenMode();
      }
    });

    // Electron IPC subscriptions
    if (window.electronAPI) {
      if (window.electronAPI.onTriggerPanic) {
        window.electronAPI.onTriggerPanic(() => lockApp());
      }
      if (window.electronAPI.onZoomChanged) {
        window.electronAPI.onZoomChanged((zoomFactor) => {
          currentZoomFactor = Number(zoomFactor) || 1.0;
          const zoomEl = document.getElementById('rkZoomValue');
          if (zoomEl) zoomEl.textContent = `${Math.round(currentZoomFactor * 100)}%`;
        });
      }
      if (window.electronAPI.onProfilesUpdated) {
        window.electronAPI.onProfilesUpdated((profiles) => {
          if (Array.isArray(profiles) && profiles.length > 0) {
            currentProfiles = profiles;
            syncProfileHeaderUI();
            rebrandWhatsAppUI();
          }
        });
      }
      if (window.electronAPI.onDownloadStatus) {
        window.electronAPI.onDownloadStatus(({ fileName, state, savePath }) => {
          const t = getI18n();
          if (state === 'completed') {
            showToast(t.download.completed, fileName, 'online', {
              actionLabel: savePath ? t.download.showInFolder : '',
              onAction: () => {
                if (savePath && window.electronAPI?.showItemInFolder) {
                  window.electronAPI.showItemInFolder(savePath);
                }
              }
            });
          } else if (state !== 'cancelled') {
            showToast(t.download.failed, fileName, 'error');
          }
        });
      }
    }

    // Debounced MutationObserver instead of heavy 1s polling
    let rafTimer = null;
    const domObserver = new MutationObserver(() => {
      if (rafTimer) return;
      rafTimer = setTimeout(() => {
        rafTimer = null;
        runDomEnhancements();
      }, 280);
    });
    domObserver.observe(document.body, { childList: true, subtree: true });

    // Local Desktop Reminder Checker (runs every 30s while app is open)
    const checkDueReminders = () => {
      const due = getDueReminders(settings.reminders, Date.now());
      if (due.length === 0) return;
      const t = getI18n();
      let changed = false;
      due.forEach((rem) => {
        const target = (settings.reminders || []).find((r) => r.id === rem.id);
        if (!target || target.fired) return;
        target.fired = true;
        changed = true;
        showToast(t.notes.reminderDueTitle, rem.title, 'info', {
          duration: 8000,
          native: true,
          actionLabel: rem.phone ? t.notes.reminderOpenChatBtn : '',
          onAction: rem.phone ? () => openChatForPhone(rem.phone) : null
        });
      });
      if (changed) saveSettings();
    };
    setInterval(checkDueReminders, 30000);
    setTimeout(checkDueReminders, 5000);

    // Light periodic fallback for delayed WhatsApp Web mounts
    setInterval(runDomEnhancements, 4000);
    runDomEnhancements();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();
