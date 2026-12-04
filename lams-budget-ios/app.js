(() => {
  'use strict';

  const STORAGE_KEY = 'lams_budget_v1';
  const CATEGORIES = {
    food: 'Đồ ăn',
    fuel: 'Xăng xe',
    shopping: 'Mua sắm',
    other: 'Khác',
    income: 'Thêm quỹ'
  };
  const SPEND_CATS = ['food', 'fuel', 'shopping', 'other'];

  const ICON_CLOSE = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>`;
  const ICON_PLUS = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>`;

  function getCurrentMonthInfo() {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth() + 1;
    const key = `${year}-${String(month).padStart(2, '0')}`;
    return { year, month, key };
  }

  function formatMonthLabel(monthKey) {
    const [y, m] = String(monthKey).split('-');
    return `${parseInt(m, 10)}.${y}`;
  }

  let state = {
    items: loadItems(),
    expandedId: null,
    selectedCat: 'food',
    sheetMode: null,
    statsMonthKey: null
  };

  const els = {
    splash: document.getElementById('splash'),
    app: document.getElementById('app'),
    heroTitle: document.getElementById('heroTitle'),
    monthStamp: document.getElementById('monthStamp'),
    budgetAmount: document.getElementById('budgetAmount'),
    ledger: document.getElementById('ledger'),
    btnPlus: document.getElementById('btnPlus'),
    btnMinus: document.getElementById('btnMinus'),
    btnMenu: document.getElementById('btnMenu'),
    statsView: document.getElementById('statsView'),
    statsBody: document.getElementById('statsBody'),
    btnCloseStats: document.getElementById('btnCloseStats'),
    overlay: document.getElementById('overlay'),
    sheetBody: document.getElementById('sheetBody'),
    toast: document.getElementById('toast')
  };

  function loadItems() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      const fallbackMonth = getCurrentMonthInfo().key;
      return parsed.map((item) => ({
        ...item,
        monthKey: item.monthKey || fallbackMonth,
        countsTowardBudget: item.countsTowardBudget !== false
      }));
    } catch {
      return [];
    }
  }

  function saveItems() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.items));
    } catch {
      // Ignore storage quota errors
    }
  }

  function formatVND(num) {
    return Math.round(num).toLocaleString('vi-VN');
  }

  function parseDigits(str) {
    const clean = String(str).replace(/\D/g, '');
    return clean ? parseInt(clean, 10) : 0;
  }

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, (ch) => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    }[ch]));
  }

  function getCurrentMonthItems() {
    const { key } = getCurrentMonthInfo();
    return state.items.filter((item) => item.monthKey === key);
  }

  function getCurrentBudget() {
    return getCurrentMonthItems().reduce((sum, item) => {
      if (item.countsTowardBudget === false) return sum;
      return sum + (item.type === 'income' ? item.amount : -item.amount);
    }, 0);
  }

  let toastTimer = null;
  function showToast(message) {
    els.toast.textContent = message;
    els.toast.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      els.toast.classList.remove('is-visible');
    }, 1800);
  }

  function render() {
    const { month } = getCurrentMonthInfo();
    els.heroTitle.textContent = 'Budget';
    els.monthStamp.textContent = String(month);

    const balance = getCurrentBudget();
    els.budgetAmount.textContent = `${balance < 0 ? '-' : ''}${formatVND(Math.abs(balance))}`;
    els.budgetAmount.classList.toggle('is-negative', balance < 0);

    const monthItems = getCurrentMonthItems();
    if (monthItems.length === 0) {
      els.ledger.innerHTML = '';
      return;
    }

    els.ledger.innerHTML = monthItems.map((item) => {
      const isIncome = item.type === 'income';
      const sign = isIncome ? '+' : '-';
      const amtClass = isIncome ? 'is-income' : 'is-expense';
      const catLabel = CATEGORIES[item.cat] || CATEGORIES.other;
      const isExpanded = state.expandedId === item.id;

      return `
        <div class="tx-item">
          <button type="button" class="tx-row" data-id="${item.id}">
            <span class="tx-date">${escapeHtml(item.date)}</span>
            <span class="tx-pipe">|</span>
            <span class="tx-note">${escapeHtml(item.note)}</span>
            <span class="tx-pipe">|</span>
            <span class="tx-amt ${amtClass}">${sign}${formatVND(item.amount)}</span>
          </button>
          ${isExpanded ? `
            <div class="tx-detail">
              <span>[${escapeHtml(catLabel)}] · ${escapeHtml(item.time || '')}</span>
              <button type="button" class="tx-del" data-del="${item.id}">Xóa</button>
            </div>
          ` : ''}
        </div>
      `;
    }).join('');

    els.ledger.querySelectorAll('.tx-row').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.id;
        state.expandedId = state.expandedId === id ? null : id;
        render();
      });
    });

    els.ledger.querySelectorAll('.tx-del').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const id = btn.dataset.del;
        state.items = state.items.filter((x) => x.id !== id);
        state.expandedId = null;
        saveItems();
        render();
        showToast('Đã xóa');
      });
    });
  }

  /* ==================== SHEETS (+, -, MENU) ==================== */
  function openSheet(mode) {
    state.sheetMode = mode;

    if (mode === 'income') {
      els.sheetBody.innerHTML = `
        <input id="amtInput" class="field-amount" type="text" inputmode="numeric" pattern="[0-9]*" placeholder="0" autocomplete="off" />
        <input id="noteInput" class="field-note" type="text" placeholder="note" autocomplete="off" />
        <div class="sheet-actions">
          <button type="button" id="cancelBtn" class="btn-icon-cancel" aria-label="Hủy">${ICON_CLOSE}</button>
          <button type="button" id="saveBtn" class="btn-icon-save is-income" aria-label="Thêm vào quỹ">${ICON_PLUS}</button>
        </div>
      `;
      bindEntrySheetEvents();
    } else if (mode === 'expense') {
      state.selectedCat = 'food';
      els.sheetBody.innerHTML = `
        <input id="amtInput" class="field-amount" type="text" inputmode="numeric" pattern="[0-9]*" placeholder="0" autocomplete="off" />
        <input id="noteInput" class="field-note" type="text" placeholder="note" autocomplete="off" />
        <div class="cat-grid">
          ${SPEND_CATS.map((key) => `
            <button type="button" class="cat-pill ${key === state.selectedCat ? 'is-selected' : ''}" data-cat="${key}">
              ${CATEGORIES[key]}
            </button>
          `).join('')}
        </div>
        <div class="sheet-actions">
          <button type="button" id="cancelBtn" class="btn-icon-cancel" aria-label="Hủy">${ICON_CLOSE}</button>
          <button type="button" id="saveBtn" class="btn-icon-save is-expense" aria-label="Lưu chi tiêu">${ICON_PLUS}</button>
        </div>
      `;
      bindEntrySheetEvents();
    } else if (mode === 'menu') {
      renderMenuSheet();
    }

    els.overlay.classList.add('is-open');
    els.overlay.setAttribute('aria-hidden', 'false');
  }

  function bindEntrySheetEvents() {
    const amtInput = document.getElementById('amtInput');
    const noteInput = document.getElementById('noteInput');

    amtInput.addEventListener('input', () => {
      const val = parseDigits(amtInput.value);
      amtInput.value = val > 0 ? formatVND(val) : '';
    });

    if (state.sheetMode === 'expense') {
      els.sheetBody.querySelectorAll('.cat-pill').forEach((pill) => {
        pill.addEventListener('click', () => {
          state.selectedCat = pill.dataset.cat;
          els.sheetBody.querySelectorAll('.cat-pill').forEach((p) => {
            p.classList.toggle('is-selected', p.dataset.cat === state.selectedCat);
          });
        });
      });
    }

    document.getElementById('cancelBtn').addEventListener('click', closeSheet);
    document.getElementById('saveBtn').addEventListener('click', () => submitSheet(amtInput, noteInput));

    noteInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        submitSheet(amtInput, noteInput);
      }
    });

    setTimeout(() => amtInput.focus(), 140);
  }

  function renderMenuSheet() {
    const { month } = getCurrentMonthInfo();
    els.sheetBody.innerHTML = `
      <div class="menu-list">
        <button type="button" id="menuReset" class="menu-item">
          <span class="menu-item-name">Reset</span>
          <span class="menu-item-desc">đặt lại budget về 0</span>
        </button>
        <button type="button" id="menuOblivion" class="menu-item is-danger">
          <span class="menu-item-name">Oblivion</span>
          <span class="menu-item-desc">xóa toàn bộ tháng ${month}</span>
        </button>
        <button type="button" id="menuStats" class="menu-item">
          <span class="menu-item-name">Thống kê</span>
          <span class="menu-item-desc">thu - chi theo tháng</span>
        </button>
      </div>
    `;

    document.getElementById('menuReset').addEventListener('click', () => {
      const { key } = getCurrentMonthInfo();
      state.items = state.items.map((item) => {
        if (item.monthKey === key) {
          return { ...item, countsTowardBudget: false };
        }
        return item;
      });
      saveItems();
      closeSheet();
      render();
      showToast('Budget đã về 0');
    });

    document.getElementById('menuOblivion').addEventListener('click', () => {
      renderOblivionConfirm();
    });

    document.getElementById('menuStats').addEventListener('click', () => {
      closeSheet();
      openStats();
    });
  }

  function renderOblivionConfirm() {
    const { month } = getCurrentMonthInfo();
    els.sheetBody.innerHTML = `
      <div class="confirm-box">
        <p class="confirm-text">
          Oblivion tháng ${month}?
          <span class="confirm-sub">toàn bộ data thu - chi tháng này sẽ bị xóa</span>
        </p>
        <div class="sheet-actions">
          <button type="button" id="oblCancel" class="btn-icon-cancel" aria-label="Hủy">${ICON_CLOSE}</button>
          <button type="button" id="oblConfirm" class="btn-icon-save is-expense" style="font-family: var(--font-mono); font-size: 13px; font-weight: 700;">Oblivion</button>
        </div>
      </div>
    `;

    document.getElementById('oblCancel').addEventListener('click', renderMenuSheet);
    document.getElementById('oblConfirm').addEventListener('click', () => {
      const { key } = getCurrentMonthInfo();
      state.items = state.items.filter((item) => item.monthKey !== key);
      state.expandedId = null;
      saveItems();
      closeSheet();
      render();
      showToast(`Đã xóa tháng ${month}`);
    });
  }

  function submitSheet(amtInput, noteInput) {
    const amount = parseDigits(amtInput.value);
    if (!amount) {
      amtInput.focus();
      return;
    }

    const now = new Date();
    const dd = String(now.getDate()).padStart(2, '0');
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const hh = String(now.getHours()).padStart(2, '0');
    const min = String(now.getMinutes()).padStart(2, '0');
    const { key: monthKey } = getCurrentMonthInfo();
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;

    if (state.sheetMode === 'income') {
      const note = noteInput.value.trim() || 'Thêm budget';
      state.items.unshift({
        id,
        type: 'income',
        amount,
        note,
        cat: 'income',
        date: `${dd}.${mm}`,
        time: `${hh}.${min}`,
        monthKey,
        countsTowardBudget: true
      });
      showToast(`+${formatVND(amount)}`);
    } else {
      const note = noteInput.value.trim() || CATEGORIES[state.selectedCat];
      state.items.unshift({
        id,
        type: 'expense',
        amount,
        note,
        cat: state.selectedCat,
        date: `${dd}.${mm}`,
        time: `${hh}.${min}`,
        monthKey,
        countsTowardBudget: true
      });
      showToast(`-${formatVND(amount)}`);
    }

    saveItems();
    closeSheet();
    render();
  }

  function closeSheet() {
    els.overlay.classList.remove('is-open');
    els.overlay.setAttribute('aria-hidden', 'true');
    state.sheetMode = null;
  }

  /* ==================== MINIMALIST STATISTICS VIEW ==================== */
  function getAvailableMonths() {
    const set = new Set(state.items.map((it) => it.monthKey));
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }

  function openStats() {
    const months = getAvailableMonths();
    if (!state.statsMonthKey || !months.includes(state.statsMonthKey)) {
      state.statsMonthKey = months[0] || null;
    }
    renderStats();
    els.statsView.classList.add('is-open');
    els.statsView.setAttribute('aria-hidden', 'false');
  }

  function closeStats() {
    els.statsView.classList.remove('is-open');
    els.statsView.setAttribute('aria-hidden', 'true');
  }

  function renderStats() {
    const months = getAvailableMonths();
    if (months.length === 0) {
      els.statsBody.innerHTML = `<div class="stats-empty">chưa có dữ liệu</div>`;
      return;
    }

    if (!months.includes(state.statsMonthKey)) {
      state.statsMonthKey = months[0];
    }

    const activeMonth = state.statsMonthKey;
    const items = state.items.filter((it) => it.monthKey === activeMonth);

    let totalIn = 0;
    let totalOut = 0;
    const catTotals = { food: 0, fuel: 0, shopping: 0, other: 0 };

    items.forEach((it) => {
      if (it.type === 'income') {
        totalIn += it.amount;
      } else {
        totalOut += it.amount;
        const k = SPEND_CATS.includes(it.cat) ? it.cat : 'other';
        catTotals[k] += it.amount;
      }
    });

    const net = totalIn - totalOut;
    const netSign = net > 0 ? '+' : (net < 0 ? '-' : '');
    const netColor = net < 0 ? 'var(--red)' : 'var(--green)';

    const catRowsHtml = SPEND_CATS
      .filter((k) => catTotals[k] > 0)
      .sort((a, b) => catTotals[b] - catTotals[a])
      .map((k) => {
        const val = catTotals[k];
        const pct = totalOut > 0 ? Math.round((val / totalOut) * 100) : 0;
        return `
          <div class="cat-stat-row">
            <div class="cat-stat-top">
              <span class="cat-stat-name">${CATEGORIES[k]}</span>
              <span class="cat-stat-meta">${pct}% · <strong>-${formatVND(val)}</strong></span>
            </div>
            <div class="cat-bar-track">
              <div class="cat-bar-fill" style="width:${pct}%"></div>
            </div>
          </div>
        `;
      }).join('');

    const ledgerHtml = items.map((item) => {
      const isIncome = item.type === 'income';
      const sign = isIncome ? '+' : '-';
      const amtClass = isIncome ? 'is-income' : 'is-expense';
      return `
        <div class="tx-item">
          <div class="tx-row" style="cursor:default;">
            <span class="tx-date">${escapeHtml(item.date)}</span>
            <span class="tx-pipe">|</span>
            <span class="tx-note">${escapeHtml(item.note)}</span>
            <span class="tx-pipe">|</span>
            <span class="tx-amt ${amtClass}">${sign}${formatVND(item.amount)}</span>
          </div>
        </div>
      `;
    }).join('');

    els.statsBody.innerHTML = `
      <div class="month-tabs">
        ${months.map((mk) => `
          <button type="button" class="month-tab ${mk === activeMonth ? 'is-active' : ''}" data-month="${mk}">
            ${formatMonthLabel(mk)}
          </button>
        `).join('')}
      </div>

      <div class="stats-summary">
        <div>
          <div class="stat-col-label">Thu</div>
          <div class="stat-col-val is-in">+${formatVND(totalIn)}</div>
        </div>
        <div>
          <div class="stat-col-label">Chi</div>
          <div class="stat-col-val is-out">-${formatVND(totalOut)}</div>
        </div>
      </div>

      <div class="stats-net">
        <span class="stats-net-label">Chênh lệch</span>
        <span class="stats-net-val" style="color:${netColor}">${netSign}${formatVND(Math.abs(net))}</span>
      </div>

      ${catRowsHtml ? `
        <div class="stats-section-label">Hạng mục chi</div>
        <div class="cat-breakdown">${catRowsHtml}</div>
      ` : ''}

      <div class="stats-section-label">Chi tiết (${items.length})</div>
      <div class="stats-ledger">${ledgerHtml}</div>
    `;

    els.statsBody.querySelectorAll('.month-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.statsMonthKey = btn.dataset.month;
        renderStats();
      });
    });
  }

  function runSplashSequence() {
    setTimeout(() => {
      els.splash.classList.add('is-leaving');
      els.app.classList.add('is-ready');
      setTimeout(() => {
        els.splash.classList.add('is-gone');
      }, 720);
    }, 1250);
  }

  // Event bindings
  els.btnPlus.addEventListener('click', () => openSheet('income'));
  els.btnMinus.addEventListener('click', () => openSheet('expense'));
  els.btnMenu.addEventListener('click', () => openSheet('menu'));
  els.btnCloseStats.addEventListener('click', closeStats);
  els.overlay.addEventListener('click', (e) => {
    if (e.target === els.overlay) closeSheet();
  });

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
  }

  render();
  runSplashSequence();
})();
