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
