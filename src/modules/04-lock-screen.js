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
