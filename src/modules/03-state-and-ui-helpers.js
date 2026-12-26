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
