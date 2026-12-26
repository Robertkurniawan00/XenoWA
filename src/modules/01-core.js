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

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = XenoCore;
  }
