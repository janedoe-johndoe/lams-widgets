(() => {
  'use strict';

  const BUDGET_STORAGE_KEY = 'lams_budget_v1';
  const TODO_STORAGE_KEY = 'lams_todos_v1';

  const CARDS = [
    { id: 'budget', label: 'Budget', elId: 'cardBudget', themeColor: '#FFFFFF' },
    { id: 'todo',   label: 'To-do',  elId: 'cardTodo',   themeColor: '#FBF6E2' }
  ];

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
  const ICON_CHECK = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 13l4 4L19 7"/></svg>`;

  /* ==================== DATE HELPERS ==================== */
  function pad2(n) {
    return String(n).padStart(2, '0');
  }

  function toDateKey(dateObj) {
    return `${dateObj.getFullYear()}-${pad2(dateObj.getMonth() + 1)}-${pad2(dateObj.getDate())}`;
  }

  function getTodayKey() {
    return toDateKey(new Date());
  }

  function getCurrentMonthInfo() {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth() + 1;
    return { year, month, key: `${year}-${pad2(month)}` };
  }

  function formatMonthLabel(monthKey) {
    const [y, m] = String(monthKey).split('-');
    return `${parseInt(m, 10)}.${y}`;
  }

  function formatDayLabel(dateKey) {
    const [y, m, d] = String(dateKey).split('-');
    return `${d}.${m}.${y}`;
  }

  function getISOWeekKey(dateKey) {
    const [y, m, d] = dateKey.split('-').map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d));
    const dayNum = dt.getUTCDay() || 7;
    dt.setUTCDate(dt.getUTCDate() + 4 - dayNum);
    const yearStart = new Date(Date.UTC(dt.getUTCFullYear(), 0, 1));
    const weekNo = Math.ceil((((dt - yearStart) / 86400000) + 1) / 7);
    return `${dt.getUTCFullYear()}-W${pad2(weekNo)}`;
  }

  function formatWeekLabel(weekKey) {
    const [y, w] = weekKey.split('-W');
    return `Tuần ${parseInt(w, 10)} · ${y}`;
  }

  function daysAgoStart(days) {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - days);
    return d;
  }

  function parseDateKeyLocal(dateKey) {
    const [y, m, d] = String(dateKey).split('-').map(Number);
    return new Date(y, m - 1, d);
  }

  /* ==================== STATE ==================== */
  let state = {
    activeCard: 0,
    budgetItems: loadBudgetItems(),
    todoItems: loadTodoItems(),
    expandedBudgetId: null,
    expandedTodoId: null,
    todoFilterDoneOnly: false,
    selectedCat: 'food',
    sheetMode: null,
    statsMonthKey: null,
    todoStatsRange: 'day',
    isDraggingTodo: false
  };

  const els = {
    splash: document.getElementById('splash'),
    app: document.getElementById('app'),
    themeColorMeta: document.getElementById('themeColorMeta'),
    statusBarTint: document.getElementById('statusBarTint'),
    cardDeck: document.getElementById('cardDeck'),
    budgetAmount: document.getElementById('budgetAmount'),
    ledger: document.getElementById('ledger'),
    btnPlus: document.getElementById('btnPlus'),
    btnMinus: document.getElementById('btnMinus'),
    btnAddTodo: document.getElementById('btnAddTodo'),
    todoFilterChipWrap: document.getElementById('todoFilterChipWrap'),
    btnClearTodoFilter: document.getElementById('btnClearTodoFilter'),
    todoList: document.getElementById('todoList'),
    bottomStamp: document.getElementById('bottomStamp'),
    btnMenu: document.getElementById('btnMenu'),
    pageDots: document.getElementById('pageDots'),
    modalView: document.getElementById('modalView'),
    modalTitle: document.getElementById('modalTitle'),
    modalBody: document.getElementById('modalBody'),
    btnCloseModal: document.getElementById('btnCloseModal'),
    overlay: document.getElementById('overlay'),
    sheetPanel: document.getElementById('sheetPanel'),
    sheetBody: document.getElementById('sheetBody'),
    toast: document.getElementById('toast')
  };

  /* ==================== STORAGE ==================== */
  function loadBudgetItems() {
    try {
      const raw = localStorage.getItem(BUDGET_STORAGE_KEY);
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

  function saveBudgetItems() {
    try {
      localStorage.setItem(BUDGET_STORAGE_KEY, JSON.stringify(state.budgetItems));
    } catch {
      // Ignore quota errors
    }
  }

  function loadTodoItems() {
    try {
      const raw = localStorage.getItem(TODO_STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function saveTodoItems() {
    try {
      localStorage.setItem(TODO_STORAGE_KEY, JSON.stringify(state.todoItems));
    } catch {
      // Ignore quota errors
    }
  }

  /* ==================== FORMATTING & UTILS ==================== */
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

  let toastTimer = null;
  function showToast(message) {
    els.toast.textContent = message;
    els.toast.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      els.toast.classList.remove('is-visible');
    }, 1700);
  }

  /* ==================== CARD NAVIGATION (CYCLIC BLUR) ==================== */
  function renderDots() {
    els.pageDots.innerHTML = CARDS.map((card, idx) => `
      <button type="button" class="page-dot ${idx === state.activeCard ? 'is-active' : ''}" data-dot="${idx}" aria-label="${card.label}"></button>
    `).join('');

    els.pageDots.querySelectorAll('.page-dot').forEach((dot) => {
      dot.addEventListener('click', () => {
        const target = parseInt(dot.dataset.dot, 10);
        if (target === state.activeCard) return;
        switchCard(target, target > state.activeCard ? 1 : -1);
      });
    });
  }

  function updateBottomStamp() {
    if (state.activeCard === 0) {
      const { month } = getCurrentMonthInfo();
      els.bottomStamp.textContent = String(month);
    } else {
      const todayDone = getTodayTodos().filter((t) => t.done).length;
      els.bottomStamp.textContent = `To-Done: ${todayDone}`;
    }
  }

  let statusBarSyncTimer = null;
  function setIosStatusBarColor(hexColor) {
    // 1. Immediately sync root surfaces + dedicated safe-area strip (no transition lag)
    document.documentElement.style.backgroundColor = hexColor;
    document.body.style.backgroundColor = hexColor;
    if (els.statusBarTint) {
      els.statusBarTint.style.backgroundColor = hexColor;
    }

    // 2. Force iOS WebKit native status bar repaint via 1-bit nudge -> exact hex on next frame
    let meta = document.querySelector('meta[name="theme-color"]');
    if (!meta) {
      meta = document.createElement('meta');
      meta.setAttribute('name', 'theme-color');
      meta.id = 'themeColorMeta';
      document.head.appendChild(meta);
    }
    const nudgeColor = hexColor.toUpperCase() === '#FFFFFF' ? '#FFFFFE' : '#FBF6E1';
    meta.setAttribute('content', nudgeColor);

    requestAnimationFrame(() => {
      meta.setAttribute('content', hexColor);
      els.themeColorMeta = meta;
    });
  }

  function resyncActiveCardStatusBar(delayMs = 0) {
    const color = CARDS[state.activeCard].themeColor;
    setIosStatusBarColor(color);
    if (delayMs > 0) {
      clearTimeout(statusBarSyncTimer);
      statusBarSyncTimer = setTimeout(() => {
        setIosStatusBarColor(CARDS[state.activeCard].themeColor);
      }, delayMs);
    }
  }

  function switchCard(targetIndex, direction = 1) {
    const count = CARDS.length;
    const next = ((targetIndex % count) + count) % count;
    const prev = state.activeCard;
    state.activeCard = next;

    CARDS.forEach((card, idx) => {
      const pane = document.getElementById(card.elId);
      pane.classList.remove('is-active', 'is-hidden-left', 'is-hidden-right');
      if (idx === next) {
        pane.classList.add('is-active');
      } else if (idx === prev) {
        pane.classList.add(direction > 0 ? 'is-hidden-left' : 'is-hidden-right');
      } else {
        pane.classList.add(direction > 0 ? 'is-hidden-right' : 'is-hidden-left');
      }
    });

    const isTodo = CARDS[next].id === 'todo';
    document.documentElement.classList.toggle('theme-todo', isTodo);
    document.body.classList.toggle('theme-todo', isTodo);
    resyncActiveCardStatusBar(380);

    renderDots();
    updateBottomStamp();
    if (isTodo) {
      requestAnimationFrame(updateTodoOverflowMask);
    }
  }

  function bindCardSwipe() {
    let startX = null;
    let startY = null;
    let lockedHorizontal = false;

    const onStart = (x, y) => {
      if (state.isDraggingTodo) return;
      startX = x;
      startY = y;
      lockedHorizontal = false;
    };

    const onMove = (x, y) => {
      if (startX === null || state.isDraggingTodo) return;
      const dx = x - startX;
      const dy = y - startY;
      if (!lockedHorizontal && Math.abs(dx) > 16 && Math.abs(dx) > Math.abs(dy) * 1.35) {
        lockedHorizontal = true;
      }
    };

    const onEnd = (x, y) => {
      if (startX === null || state.isDraggingTodo) {
        startX = null;
        startY = null;
        return;
      }
      const dx = x - startX;
      const dy = y - startY;
      startX = null;
      startY = null;
      if (Math.abs(dx) > 46 && Math.abs(dx) > Math.abs(dy) * 1.35) {
        const dir = dx < 0 ? 1 : -1;
        switchCard(state.activeCard + dir, dir);
      }
    };

    // Touch events (iOS)
    els.cardDeck.addEventListener('touchstart', (e) => {
      if (e.touches.length !== 1) return;
      onStart(e.touches[0].clientX, e.touches[0].clientY);
    }, { passive: true });

    els.cardDeck.addEventListener('touchmove', (e) => {
      if (e.touches.length !== 1) return;
      onMove(e.touches[0].clientX, e.touches[0].clientY);
    }, { passive: true });

    els.cardDeck.addEventListener('touchend', (e) => {
      if (e.changedTouches.length !== 1) return;
      onEnd(e.changedTouches[0].clientX, e.changedTouches[0].clientY);
    }, { passive: true });

    // Mouse fallback for desktop preview
    let mouseDown = false;
    els.cardDeck.addEventListener('mousedown', (e) => {
      if (e.button !== 0) return;
      mouseDown = true;
      onStart(e.clientX, e.clientY);
    });
    window.addEventListener('mouseup', (e) => {
      if (!mouseDown) return;
      mouseDown = false;
      onEnd(e.clientX, e.clientY);
    });
  }

  /* ==================== CARD 1: BUDGET LOGIC ==================== */
  function getCurrentMonthBudgetItems() {
    const { key } = getCurrentMonthInfo();
    return state.budgetItems.filter((item) => item.monthKey === key);
  }

  function getCurrentBudget() {
    return getCurrentMonthBudgetItems().reduce((sum, item) => {
      if (item.countsTowardBudget === false) return sum;
      return sum + (item.type === 'income' ? item.amount : -item.amount);
    }, 0);
  }

  function renderBudget() {
    const balance = getCurrentBudget();
    els.budgetAmount.textContent = `${balance < 0 ? '-' : ''}${formatVND(Math.abs(balance))}`;
    els.budgetAmount.classList.toggle('is-negative', balance < 0);

    const monthItems = getCurrentMonthBudgetItems();
    if (monthItems.length === 0) {
      els.ledger.innerHTML = '';
      if (state.activeCard === 0) updateBottomStamp();
      return;
    }

    els.ledger.innerHTML = monthItems.map((item) => {
      const isIncome = item.type === 'income';
      const sign = isIncome ? '+' : '-';
      const amtClass = isIncome ? 'is-income' : 'is-expense';
      const catLabel = CATEGORIES[item.cat] || CATEGORIES.other;
      const isExpanded = state.expandedBudgetId === item.id;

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
        state.expandedBudgetId = state.expandedBudgetId === id ? null : id;
        renderBudget();
      });
    });

    els.ledger.querySelectorAll('.tx-del').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const id = btn.dataset.del;
        state.budgetItems = state.budgetItems.filter((x) => x.id !== id);
        state.expandedBudgetId = null;
        saveBudgetItems();
        renderBudget();
        showToast('Đã xóa');
      });
    });

    if (state.activeCard === 0) updateBottomStamp();
  }

  /* ==================== CARD 2: TO-DO LOGIC (STYLE 1) ==================== */
  function getTodayTodos() {
    const today = getTodayKey();
    const list = state.todoItems.filter((t) => t.dateKey === today);
    const active = list.filter((t) => !t.done).sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    const done = list.filter((t) => t.done).sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    return [...active, ...done];
  }

  function normalizeTodayOrder(orderedIds) {
    const orderMap = new Map();
    orderedIds.forEach((id, idx) => orderMap.set(id, idx));
    state.todoItems.forEach((item) => {
      if (orderMap.has(item.id)) {
        item.order = orderMap.get(item.id);
      }
    });
    saveTodoItems();
  }

  function updateTodoOverflowMask() {
    const el = els.todoList;
    const overflows = el.scrollHeight > el.clientHeight + 8;
    const atBottom = el.scrollTop + el.clientHeight >= el.scrollHeight - 10;
    el.classList.toggle('has-overflow', overflows && !atBottom);
  }

  function renderTodos() {
    els.todoFilterChipWrap.classList.toggle('is-hidden', !state.todoFilterDoneOnly);

    const todayItems = getTodayTodos();
    const visible = state.todoFilterDoneOnly ? todayItems.filter((t) => t.done) : todayItems;

    if (visible.length === 0) {
      els.todoList.innerHTML = '';
      els.todoList.classList.remove('has-overflow');
      if (state.activeCard === 1) updateBottomStamp();
      return;
    }

    els.todoList.innerHTML = visible.map((item) => {
      const isExpanded = state.expandedTodoId === item.id;
      return `
        <div class="todo-card ${item.done ? 'is-done' : ''}" data-todo-id="${item.id}">
          <div class="todo-card-main">
            <div class="todo-card-content" data-toggle-detail="${item.id}">
              <div class="todo-card-text">${escapeHtml(item.text)}</div>
              ${item.time ? `<div class="todo-card-time">${escapeHtml(item.time)}</div>` : ''}
            </div>
            <button type="button" class="todo-check-btn" data-check="${item.id}" aria-label="Hoàn thành">
              <span class="todo-check-box">${item.done ? ICON_CHECK : ''}</span>
            </button>
          </div>
          ${isExpanded ? `
            <div class="todo-card-actions">
              <span>giữ 1s để kéo sắp xếp</span>
              <button type="button" class="todo-del-btn" data-todo-del="${item.id}">Xóa</button>
            </div>
          ` : ''}
        </div>
      `;
    }).join('');

    // Check-to-complete (gray-out & move to bottom)
    els.todoList.querySelectorAll('.todo-check-btn').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const id = btn.dataset.check;
        const item = state.todoItems.find((t) => t.id === id);
        if (!item) return;
        item.done = !item.done;
        item.completedAt = item.done ? new Date().toISOString() : null;
        if (item.done) {
          const maxOrder = getTodayTodos().reduce((m, x) => Math.max(m, x.order ?? 0), 0);
          item.order = maxOrder + 1;
        }
        saveTodoItems();
        renderTodos();
      });
    });

    // Tap text to show delete option
    els.todoList.querySelectorAll('.todo-card-content').forEach((el) => {
      el.addEventListener('click', () => {
        if (state.isDraggingTodo) return;
        const id = el.dataset.toggleDetail;
        state.expandedTodoId = state.expandedTodoId === id ? null : id;
        renderTodos();
      });
    });

    // Delete to-do
    els.todoList.querySelectorAll('.todo-del-btn').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const id = btn.dataset.todoDel;
        state.todoItems = state.todoItems.filter((t) => t.id !== id);
        state.expandedTodoId = null;
        saveTodoItems();
        renderTodos();
        showToast('Đã xóa to-do');
      });
    });

    // Hold ~0.85s to drag-reorder
    bindTodoHoldDrag();

    if (state.activeCard === 1) updateBottomStamp();
    requestAnimationFrame(updateTodoOverflowMask);
  }

  function bindTodoHoldDrag() {
    const listEl = els.todoList;
    let holdTimer = null;
    let draggingCard = null;
    let startX = 0;
    let startY = 0;

    function activateDrag(card) {
      draggingCard = card;
      state.isDraggingTodo = true;
      card.classList.add('is-dragging');
      if (navigator.vibrate) navigator.vibrate(14);
    }

    function moveDrag(clientY) {
      if (!draggingCard) return;
      const siblings = Array.from(listEl.querySelectorAll('.todo-card:not(.is-dragging)'));
      for (const sib of siblings) {
        const rect = sib.getBoundingClientRect();
        const mid = rect.top + rect.height / 2;
        if (clientY < mid && draggingCard.compareDocumentPosition(sib) & Node.DOCUMENT_POSITION_PRECEDING) {
          listEl.insertBefore(draggingCard, sib);
          break;
        } else if (clientY > mid && draggingCard.compareDocumentPosition(sib) & Node.DOCUMENT_POSITION_FOLLOWING) {
          listEl.insertBefore(draggingCard, sib.nextSibling);
          break;
        }
      }
    }

    function finishDrag() {
      clearTimeout(holdTimer);
      if (!draggingCard) return;
      draggingCard.classList.remove('is-dragging');
      draggingCard = null;
      const orderedIds = Array.from(listEl.querySelectorAll('.todo-card')).map((el) => el.dataset.todoId);
      normalizeTodayOrder(orderedIds);
      setTimeout(() => {
        state.isDraggingTodo = false;
        renderTodos();
      }, 40);
    }

    listEl.querySelectorAll('.todo-card').forEach((card) => {
      // Touch (iPhone)
      card.addEventListener('touchstart', (e) => {
        if (e.touches.length !== 1 || e.target.closest('.todo-check-btn') || e.target.closest('.todo-del-btn')) return;
        startX = e.touches[0].clientX;
        startY = e.touches[0].clientY;
        clearTimeout(holdTimer);
        holdTimer = setTimeout(() => activateDrag(card), 800);
      }, { passive: true });

      card.addEventListener('touchmove', (e) => {
        if (e.touches.length !== 1) return;
        const t = e.touches[0];
        if (!draggingCard) {
          if (Math.hypot(t.clientX - startX, t.clientY - startY) > 9) {
            clearTimeout(holdTimer);
          }
          return;
        }
        e.preventDefault();
        moveDrag(t.clientY);
      }, { passive: false });

      card.addEventListener('touchend', finishDrag);
      card.addEventListener('touchcancel', finishDrag);

      // Mouse (Desktop)
      card.addEventListener('mousedown', (e) => {
        if (e.button !== 0 || e.target.closest('.todo-check-btn') || e.target.closest('.todo-del-btn')) return;
        startX = e.clientX;
        startY = e.clientY;
        clearTimeout(holdTimer);
        holdTimer = setTimeout(() => activateDrag(card), 650);
      });
    });

    window.addEventListener('mousemove', (e) => {
      if (!draggingCard) return;
      moveDrag(e.clientY);
    });

    window.addEventListener('mouseup', finishDrag);
  }

  /* ==================== BOTTOM SHEETS ==================== */
  function openSheet(mode) {
    state.sheetMode = mode;
    const isTodoSheet = mode === 'add-todo' || (mode === 'menu' && state.activeCard === 1);
    els.sheetPanel.classList.toggle('is-todo-sheet', isTodoSheet);

    if (mode === 'income') {
      els.sheetBody.innerHTML = `
        <input id="amtInput" class="field-amount" type="text" inputmode="numeric" pattern="[0-9]*" placeholder="0" autocomplete="off" />
        <input id="noteInput" class="field-note" type="text" placeholder="note" autocomplete="off" />
        <div class="sheet-actions">
          <button type="button" id="cancelBtn" class="btn-icon-cancel" aria-label="Hủy">${ICON_CLOSE}</button>
          <button type="button" id="saveBtn" class="btn-icon-save is-income" aria-label="Thêm vào quỹ">${ICON_PLUS}</button>
        </div>
      `;
      bindBudgetSheetEvents();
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
      bindBudgetSheetEvents();
    } else if (mode === 'add-todo') {
      els.sheetBody.innerHTML = `
        <input id="todoInput" class="field-todo" type="text" placeholder="to-do" autocomplete="off" />
        <div class="time-row">
          <span class="time-label">bắt đầu (tùy chọn)</span>
          <input id="todoTimeInput" class="field-time" type="time" />
        </div>
        <div class="sheet-actions">
          <button type="button" id="cancelTodoBtn" class="btn-icon-cancel is-todo-cancel" aria-label="Hủy">${ICON_CLOSE}</button>
          <button type="button" id="saveTodoBtn" class="btn-icon-save is-todo-save" aria-label="Thêm to-do">${ICON_PLUS}</button>
        </div>
      `;
      bindAddTodoSheetEvents();
    } else if (mode === 'menu') {
      if (state.activeCard === 0) renderBudgetMenuSheet();
      else renderTodoMenuSheet();
    }

    els.overlay.classList.add('is-open');
    els.overlay.setAttribute('aria-hidden', 'false');
  }

  function closeSheet() {
    els.overlay.classList.remove('is-open');
    els.overlay.setAttribute('aria-hidden', 'true');
    state.sheetMode = null;
    resyncActiveCardStatusBar(260);
  }

  function bindBudgetSheetEvents() {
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
    document.getElementById('saveBtn').addEventListener('click', () => submitBudgetSheet(amtInput, noteInput));

    noteInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        submitBudgetSheet(amtInput, noteInput);
      }
    });

    setTimeout(() => amtInput.focus(), 140);
  }

  function submitBudgetSheet(amtInput, noteInput) {
    const amount = parseDigits(amtInput.value);
    if (!amount) {
      amtInput.focus();
      return;
    }

    const now = new Date();
    const dd = pad2(now.getDate());
    const mm = pad2(now.getMonth() + 1);
    const hh = pad2(now.getHours());
    const min = pad2(now.getMinutes());
    const { key: monthKey } = getCurrentMonthInfo();
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;

    if (state.sheetMode === 'income') {
      const note = noteInput.value.trim() || 'Thêm budget';
      state.budgetItems.unshift({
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
      state.budgetItems.unshift({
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

    saveBudgetItems();
    closeSheet();
    renderBudget();
  }

  function bindAddTodoSheetEvents() {
    const todoInput = document.getElementById('todoInput');
    const timeInput = document.getElementById('todoTimeInput');

    const save = () => {
      const text = todoInput.value.trim();
      if (!text) {
        todoInput.focus();
        return;
      }
      const todayKey = getTodayKey();
      const activeToday = getTodayTodos().filter((t) => !t.done);
      const minOrder = activeToday.reduce((m, t) => Math.min(m, t.order ?? 0), 0);

      state.todoItems.unshift({
        id: `td_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        text,
        time: timeInput.value || '',
        done: false,
        dateKey: todayKey,
        completedAt: null,
        order: minOrder - 1
      });
      state.todoFilterDoneOnly = false;
      saveTodoItems();
      closeSheet();
      renderTodos();
      showToast('Đã thêm to-do');
    };

    document.getElementById('cancelTodoBtn').addEventListener('click', closeSheet);
    document.getElementById('saveTodoBtn').addEventListener('click', save);
    todoInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        save();
      }
    });

    setTimeout(() => todoInput.focus(), 140);
  }

  /* ==================== CARD MENUS ==================== */
  function renderBudgetMenuSheet() {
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
      state.budgetItems = state.budgetItems.map((item) => {
        if (item.monthKey === key) return { ...item, countsTowardBudget: false };
        return item;
      });
      saveBudgetItems();
      closeSheet();
      renderBudget();
      showToast('Budget đã về 0');
    });

    document.getElementById('menuOblivion').addEventListener('click', renderOblivionConfirm);
    document.getElementById('menuStats').addEventListener('click', () => {
      closeSheet();
      openBudgetStats();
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

    document.getElementById('oblCancel').addEventListener('click', renderBudgetMenuSheet);
    document.getElementById('oblConfirm').addEventListener('click', () => {
      const { key } = getCurrentMonthInfo();
      state.budgetItems = state.budgetItems.filter((item) => item.monthKey !== key);
      state.expandedBudgetId = null;
      saveBudgetItems();
      closeSheet();
      renderBudget();
      showToast(`Đã xóa tháng ${month}`);
    });
  }

  function renderTodoMenuSheet() {
    const todayAll = getTodayTodos();
    const todayDone = todayAll.filter((t) => t.done).length;

    els.sheetBody.innerHTML = `
      <div class="menu-list">
        <button type="button" id="todoMenuAll" class="menu-item is-todo-menu">
          <span class="menu-item-name">to-all</span>
          <span class="menu-item-desc">${todayAll.length} việc</span>
        </button>
        <button type="button" id="todoMenuDone" class="menu-item is-todo-menu">
          <span class="menu-item-name">to-did</span>
          <span class="menu-item-desc">${todayDone} xong</span>
        </button>
        <button type="button" id="todoMenuStats" class="menu-item is-todo-menu">
          <span class="menu-item-name">to-done</span>
          <span class="menu-item-desc">ngày · tuần · tháng</span>
        </button>
        <button type="button" id="todoMenuAch" class="menu-item is-todo-menu">
          <span class="menu-item-name">Your Achievement</span>
          <span class="menu-item-desc">tổng thành tích</span>
        </button>
      </div>
    `;

    document.getElementById('todoMenuAll').addEventListener('click', () => {
      state.todoFilterDoneOnly = false;
      closeSheet();
      renderTodos();
    });

    document.getElementById('todoMenuDone').addEventListener('click', () => {
      state.todoFilterDoneOnly = true;
      closeSheet();
      renderTodos();
    });

    document.getElementById('todoMenuStats').addEventListener('click', () => {
      closeSheet();
      openTodoStats();
    });

    document.getElementById('todoMenuAch').addEventListener('click', () => {
      closeSheet();
      openYourAchievement();
    });
  }

  /* ==================== FULL-SCREEN MODALS ==================== */
  function showModal(title, isTodoTheme) {
    els.modalTitle.textContent = title;
    els.modalView.classList.toggle('is-todo-modal', Boolean(isTodoTheme));
    els.modalView.classList.add('is-open');
    els.modalView.setAttribute('aria-hidden', 'false');
    els.modalBody.scrollTop = 0;
    setIosStatusBarColor(isTodoTheme ? '#FBF6E2' : '#FFFFFF');
  }

  function closeModal() {
    els.modalView.classList.remove('is-open');
    els.modalView.setAttribute('aria-hidden', 'true');
    resyncActiveCardStatusBar(360);
  }

  /* --- Budget Monthly Stats (Only months with data) --- */
  function getAvailableBudgetMonths() {
    const set = new Set(state.budgetItems.map((it) => it.monthKey));
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }

  function openBudgetStats() {
    const months = getAvailableBudgetMonths();
    if (!state.statsMonthKey || !months.includes(state.statsMonthKey)) {
      state.statsMonthKey = months[0] || null;
    }
    renderBudgetStatsBody();
    showModal('Thống kê', false);
  }

  function renderBudgetStatsBody() {
    const months = getAvailableBudgetMonths();
    if (months.length === 0) {
      els.modalBody.innerHTML = `<div class="stats-empty">chưa có dữ liệu</div>`;
      return;
    }

    if (!months.includes(state.statsMonthKey)) {
      state.statsMonthKey = months[0];
    }

    const activeMonth = state.statsMonthKey;
    const items = state.budgetItems.filter((it) => it.monthKey === activeMonth);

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

    els.modalBody.innerHTML = `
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

    els.modalBody.querySelectorAll('.month-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.statsMonthKey = btn.dataset.month;
        renderBudgetStatsBody();
      });
    });
  }

  /* --- To-do Stats (Day / Week / Month) --- */
  function openTodoStats() {
    renderTodoStatsBody();
    showModal('to-done', true);
  }

  function renderTodoStatsBody() {
    const range = state.todoStatsRange;

    const tabsHtml = `
      <div class="month-tabs">
        ${[['day', 'Ngày'], ['week', 'Tuần'], ['month', 'Tháng']].map(([k, label]) => `
          <button type="button" class="month-tab ${range === k ? 'is-active' : ''}" data-range="${k}">${label}</button>
        `).join('')}
      </div>
    `;

    if (state.todoItems.length === 0) {
      els.modalBody.innerHTML = `${tabsHtml}<div class="stats-empty">chưa có dữ liệu</div>`;
      bindTodoStatsRangeTabs();
      return;
    }

    const buckets = new Map();
    state.todoItems.forEach((item) => {
      const dk = item.dateKey || getTodayKey();
      let bucketKey = dk;
      let label = formatDayLabel(dk);
      if (range === 'week') {
        bucketKey = getISOWeekKey(dk);
        label = formatWeekLabel(bucketKey);
      } else if (range === 'month') {
        bucketKey = dk.slice(0, 7);
        label = formatMonthLabel(bucketKey);
      }
      if (!buckets.has(bucketKey)) {
        buckets.set(bucketKey, { key: bucketKey, label, done: 0, total: 0 });
      }
      const b = buckets.get(bucketKey);
      b.total += 1;
      if (item.done) b.done += 1;
    });

    const rows = Array.from(buckets.values()).sort((a, b) => b.key.localeCompare(a.key));

    els.modalBody.innerHTML = `
      ${tabsHtml}
      <div class="cat-breakdown">
        ${rows.map((r) => {
          const pct = r.total > 0 ? Math.round((r.done / r.total) * 100) : 0;
          return `
            <div class="cat-stat-row">
              <div class="cat-stat-top">
                <span class="cat-stat-name">${escapeHtml(r.label)}</span>
                <span class="cat-stat-meta">${r.done}/${r.total} · <strong>${pct}%</strong></span>
              </div>
              <div class="cat-bar-track">
                <div class="cat-bar-fill" style="width:${pct}%"></div>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;

    bindTodoStatsRangeTabs();
  }

  function bindTodoStatsRangeTabs() {
    els.modalBody.querySelectorAll('.month-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.todoStatsRange = btn.dataset.range;
        renderTodoStatsBody();
      });
    });
  }

  /* --- Your Achievement (5 Giant Yellow-Tone Stacked Circles) --- */
  function openYourAchievement() {
    const todayKey = getTodayKey();
    const yesterdayDate = daysAgoStart(1);
    const yesterdayKey = toDateKey(yesterdayDate);
    const weekStart = daysAgoStart(6);   // 7 days including today
    const monthStart = daysAgoStart(29); // 30 days including today
    const yearStart = daysAgoStart(364); // 365 days including today

    let countToday = 0;
    let countYesterday = 0;
    let countWeek = 0;
    let countMonth = 0;
    let countYear = 0;

    state.todoItems.forEach((item) => {
      if (!item.done) return;
      const dk = item.dateKey || todayKey;
      const dt = parseDateKeyLocal(dk);
      if (dk === todayKey) countToday += 1;
      if (dk === yesterdayKey) countYesterday += 1;
      if (dt >= weekStart) countWeek += 1;
      if (dt >= monthStart) countMonth += 1;
      if (dt >= yearStart) countYear += 1;
    });

    const circles = [
      { label: 'hôm nay',       val: countToday,     bg: '#FFF5B8', num: '#3B3012', sub: 'rgba(59, 48, 18, 0.58)' },
      { label: 'hôm qua',       val: countYesterday, bg: '#FDE68A', num: '#3A2C0E', sub: 'rgba(58, 44, 14, 0.58)' },
      { label: '1 tuần trước',  val: countWeek,      bg: '#FCD34D', num: '#36270B', sub: 'rgba(54, 39, 11, 0.60)' },
      { label: '1 tháng trước', val: countMonth,     bg: '#F5B935', num: '#2E2008', sub: 'rgba(46, 32, 8, 0.62)' },
      { label: '1 năm trước',   val: countYear,      bg: '#DE9B24', num: '#FFFDF4', sub: 'rgba(255, 253, 244, 0.80)' }
    ];

    els.modalBody.innerHTML = `
      <div class="ach-stack">
        ${circles.map((c) => `
          <div class="ach-circle" style="background:${c.bg};">
            <div class="ach-num" style="color:${c.num};">${formatVND(c.val)}</div>
            <div class="ach-label" style="color:${c.sub};">${c.label}</div>
          </div>
        `).join('')}
      </div>
    `;

    showModal('Your Achievement', true);
  }

  /* ==================== SPLASH & INIT ==================== */
  function runSplashSequence() {
    setTimeout(() => {
      els.splash.classList.add('is-leaving');
      els.app.classList.add('is-ready');
      setTimeout(() => {
        els.splash.classList.add('is-gone');
      }, 720);
    }, 1250);
  }

  // Global bindings
  els.btnPlus.addEventListener('click', () => openSheet('income'));
  els.btnMinus.addEventListener('click', () => openSheet('expense'));
  els.btnAddTodo.addEventListener('click', () => openSheet('add-todo'));
  els.btnMenu.addEventListener('click', () => openSheet('menu'));
  els.btnCloseModal.addEventListener('click', closeModal);
  els.btnClearTodoFilter.addEventListener('click', () => {
    state.todoFilterDoneOnly = false;
    renderTodos();
  });
  els.todoList.addEventListener('scroll', updateTodoOverflowMask, { passive: true });
  els.overlay.addEventListener('click', (e) => {
    if (e.target === els.overlay) closeSheet();
  });

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
  }

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) resyncActiveCardStatusBar(100);
  });

  bindCardSwipe();
  renderDots();
  renderBudget();
  renderTodos();
  updateBottomStamp();
  resyncActiveCardStatusBar(0);
  runSplashSequence();
})();
