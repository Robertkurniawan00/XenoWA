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
