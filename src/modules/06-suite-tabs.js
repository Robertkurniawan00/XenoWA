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
