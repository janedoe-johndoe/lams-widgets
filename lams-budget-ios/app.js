(() => {
  'use strict';

  const BUDGET_STORAGE_KEY = 'lams_budget_v1';
  const TODO_STORAGE_KEY = 'lams_todos_v1';
  const PLACES_FALLBACK_KEY = 'lams_places_v1';
  const IDB_NAME = 'lams_widgets_media_db';
  const IDB_STORE = 'kv';

  const CARDS = [
    { id: 'budget', label: 'Budget',          elId: 'cardBudget', themeClass: '',            themeColor: '#FFFFFF', nudgeColor: '#FFFFFE', ink: '#141416' },
    { id: 'todo',   label: 'To-do',           elId: 'cardTodo',   themeClass: 'theme-todo',  themeColor: '#FBF6E2', nudgeColor: '#FBF6E1', ink: '#292316' },
    { id: 'eat',    label: 'All I Can Eat',   elId: 'cardEat',    themeClass: 'theme-eat',   themeColor: '#FDF0EC', nudgeColor: '#FDF0EB', ink: '#2B1814' },
    { id: 'drink',  label: 'All I Can Drink', elId: 'cardDrink',  themeClass: 'theme-drink', themeColor: '#EDF6FC', nudgeColor: '#EDF6FB', ink: '#142330' }
  ];

  const PLACE_THEMES = {
    eat: {
      title: 'All I Can Eat',
      helpLabel: 'Help-me IDK what to eat',
      bg: '#FDF0EC',
      sheetBg: '#FFFBF9',
      chip: '#F7E1D9',
      ink: '#2B1814',
      muted: 'rgba(43, 24, 20, 0.48)',
      accent: '#E25B64',
      btnGrad: 'linear-gradient(115deg, #F4835C 0%, #E75B6B 60%, #D94E7A 100%)',
      sheetClass: 'is-eat-sheet',
      modalClass: 'is-eat-modal',
      cancelClass: 'is-eat-cancel',
      saveClass: 'is-eat-save',
      menuClass: 'is-eat-menu'
    },
    drink: {
      title: 'All I Can Drink',
      helpLabel: 'Help-me IDK what to drink',
      bg: '#EDF6FC',
      sheetBg: '#F9FCFF',
      chip: '#DCECF8',
      ink: '#142330',
      muted: 'rgba(20, 35, 48, 0.48)',
      accent: '#2D8FD8',
      btnGrad: 'linear-gradient(115deg, #4BA3E8 0%, #2C8AD6 60%, #38B2C8 100%)',
      sheetClass: 'is-drink-sheet',
      modalClass: 'is-drink-modal',
      cancelClass: 'is-drink-cancel',
      saveClass: 'is-drink-save',
      menuClass: 'is-drink-menu'
    }
  };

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
  function pad2(n) { return String(n).padStart(2, '0'); }
  function toDateKey(d) { return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`; }
  function getTodayKey() { return toDateKey(new Date()); }
  function getCurrentMonthInfo() {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() + 1, key: `${now.getFullYear()}-${pad2(now.getMonth() + 1)}` };
  }
  function formatMonthLabel(mk) { const [y, m] = String(mk).split('-'); return `${parseInt(m, 10)}.${y}`; }
  function formatDayLabel(dk) { const [y, m, d] = String(dk).split('-'); return `${d}.${m}.${y}`; }
  function getISOWeekKey(dk) {
    const [y, m, d] = dk.split('-').map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d));
    const dayNum = dt.getUTCDay() || 7;
    dt.setUTCDate(dt.getUTCDate() + 4 - dayNum);
    const yearStart = new Date(Date.UTC(dt.getUTCFullYear(), 0, 1));
    const weekNo = Math.ceil((((dt - yearStart) / 86400000) + 1) / 7);
    return `${dt.getUTCFullYear()}-W${pad2(weekNo)}`;
  }
  function formatWeekLabel(wk) { const [y, w] = wk.split('-W'); return `Tuần ${parseInt(w, 10)} · ${y}`; }
  function daysAgoStart(days) { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - days); return d; }
  function parseDateKeyLocal(dk) { const [y, m, d] = String(dk).split('-').map(Number); return new Date(y, m - 1, d); }

  /* ==================== INDEXEDDB FOR MULTI-PHOTO STORAGE ==================== */
  function openDB() {
    return new Promise((resolve, reject) => {
      if (!window.indexedDB) { reject(new Error('no-idb')); return; }
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async function idbGet(key) {
    try {
      const db = await openDB();
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(IDB_STORE, 'readonly');
        const req = tx.objectStore(IDB_STORE).get(key);
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });
    } catch {
      try {
        const raw = localStorage.getItem(PLACES_FALLBACK_KEY);
        return raw ? JSON.parse(raw)[key] : null;
      } catch {
        return null;
      }
    }
  }

  async function idbSet(key, value) {
    try {
      const db = await openDB();
      await new Promise((resolve, reject) => {
        const tx = db.transaction(IDB_STORE, 'readwrite');
        tx.objectStore(IDB_STORE).put(value, key);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    } catch {
      try {
        const raw = localStorage.getItem(PLACES_FALLBACK_KEY);
        const obj = raw ? JSON.parse(raw) : {};
        obj[key] = value;
        localStorage.setItem(PLACES_FALLBACK_KEY, JSON.stringify(obj));
      } catch {
        // Ignore quota fallback error
      }
    }
  }

  /* ==================== CANVAS IMAGE COMPRESSOR ==================== */
  function compressImageFile(file, maxWidth = 900, quality = 0.78) {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = (ev) => {
        const img = new Image();
        img.onload = () => {
          let w = img.width;
          let h = img.height;
          if (w > maxWidth) {
            h = Math.round((h * maxWidth) / w);
            w = maxWidth;
          }
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, w, h);
          try {
            resolve(canvas.toDataURL('image/jpeg', quality));
          } catch {
            resolve(ev.target.result);
          }
        };
        img.onerror = () => resolve(ev.target.result);
        img.src = ev.target.result;
      };
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(file);
    });
  }

  /* ==================== STATE ==================== */
  let state = {
    activeCard: 0,
    budgetItems: loadBudgetItems(),
    todoItems: loadTodoItems(),
    places: { eat: [], drink: [] },
    expandedBudgetId: null,
    expandedTodoId: null,
    todoFilterDoneOnly: false,
    selectedCat: 'food',
    sheetMode: null,
    statsMonthKey: null,
    todoStatsRange: 'day',
    isDraggingTodo: false,
    isOverviewOpen: false,
    orbitKind: 'eat',
    orbitRotations: [0, 0, 0],
    isOrbitSpinning: false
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
    eatCount: document.getElementById('eatCount'),
    eatGrid: document.getElementById('eatGrid'),
    btnAddEat: document.getElementById('btnAddEat'),
    drinkCount: document.getElementById('drinkCount'),
    drinkGrid: document.getElementById('drinkGrid'),
    btnAddDrink: document.getElementById('btnAddDrink'),
    bottomStamp: document.getElementById('bottomStamp'),
    btnMenu: document.getElementById('btnMenu'),
    pageDots: document.getElementById('pageDots'),
    modalView: document.getElementById('modalView'),
    modalTitle: document.getElementById('modalTitle'),
    modalBody: document.getElementById('modalBody'),
    btnCloseModal: document.getElementById('btnCloseModal'),
    orbitView: document.getElementById('orbitView'),
    orbitSvg: document.getElementById('orbitSvg'),
    btnCloseOrbit: document.getElementById('btnCloseOrbit'),
    btnSurpriseMe: document.getElementById('btnSurpriseMe'),
    winnerOverlay: document.getElementById('winnerOverlay'),
    winnerCard: document.getElementById('winnerCard'),
    overviewScreen: document.getElementById('overviewScreen'),
    overviewGrid: document.getElementById('overviewGrid'),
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
    } catch { return []; }
  }

  function saveBudgetItems() {
    try { localStorage.setItem(BUDGET_STORAGE_KEY, JSON.stringify(state.budgetItems)); } catch {}
  }

  function loadTodoItems() {
    try {
      const raw = localStorage.getItem(TODO_STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch { return []; }
  }

  function saveTodoItems() {
    try { localStorage.setItem(TODO_STORAGE_KEY, JSON.stringify(state.todoItems)); } catch {}
  }

  async function initPlacesStorage() {
    const [eat, drink] = await Promise.all([idbGet('eat'), idbGet('drink')]);
    state.places.eat = Array.isArray(eat) ? eat : [];
    state.places.drink = Array.isArray(drink) ? drink : [];
    renderPlaces('eat');
    renderPlaces('drink');
  }

  function savePlaces(kind) {
    idbSet(kind, state.places[kind]);
  }

  /* ==================== UTILS ==================== */
  function formatVND(num) { return Math.round(num).toLocaleString('vi-VN'); }
  function parseDigits(str) { const clean = String(str).replace(/\D/g, ''); return clean ? parseInt(clean, 10) : 0; }
  function escapeHtml(str) {
    return String(str || '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  }
  function getPlaceThumb(place) {
    if (!place.photos || place.photos.length === 0) return null;
    return place.photos[place.thumbIndex] || place.photos[0];
  }

  let toastTimer = null;
  function showToast(message) {
    els.toast.textContent = message;
    els.toast.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => els.toast.classList.remove('is-visible'), 1700);
  }

  /* ==================== iOS STATUS BAR COLOR SYNC ==================== */
  let statusBarSyncTimer = null;
  function setIosStatusBarColor(hexColor, nudgeHex) {
    document.documentElement.style.backgroundColor = hexColor;
    document.body.style.backgroundColor = hexColor;
    if (els.statusBarTint) {
      els.statusBarTint.style.backgroundColor = hexColor;
    }

    let meta = document.querySelector('meta[name="theme-color"]');
    if (!meta) {
      meta = document.createElement('meta');
      meta.setAttribute('name', 'theme-color');
      meta.id = 'themeColorMeta';
      document.head.appendChild(meta);
    }
    meta.setAttribute('content', nudgeHex || (hexColor.toUpperCase() === '#FFFFFF' ? '#FFFFFE' : '#FBF6E1'));
    requestAnimationFrame(() => {
      meta.setAttribute('content', hexColor);
      els.themeColorMeta = meta;
    });
  }

  function resyncActiveCardStatusBar(delayMs = 0) {
    if (state.isOverviewOpen) {
      setIosStatusBarColor('#FFFFFF', '#FFFFFE');
      return;
    }
    const card = CARDS[state.activeCard];
    setIosStatusBarColor(card.themeColor, card.nudgeColor);
    if (delayMs > 0) {
      clearTimeout(statusBarSyncTimer);
      statusBarSyncTimer = setTimeout(() => {
        if (state.isOverviewOpen) {
          setIosStatusBarColor('#FFFFFF', '#FFFFFE');
        } else {
          const c = CARDS[state.activeCard];
          setIosStatusBarColor(c.themeColor, c.nudgeColor);
        }
      }, delayMs);
    }
  }

  /* ==================== CARD NAVIGATION (4-CARD CYCLIC BLUR) ==================== */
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
    const id = CARDS[state.activeCard].id;
    if (id === 'budget') {
      els.bottomStamp.textContent = String(getCurrentMonthInfo().month);
    } else if (id === 'todo') {
      const todayDone = getTodayTodos().filter((t) => t.done).length;
      els.bottomStamp.textContent = `To-Done: ${todayDone}`;
    } else {
      els.bottomStamp.textContent = '';
    }
  }

  function applyCardThemeClass(card) {
    const allThemes = ['theme-todo', 'theme-eat', 'theme-drink'];
    document.documentElement.classList.remove(...allThemes);
    document.body.classList.remove(...allThemes);
    if (card.themeClass) {
      document.documentElement.classList.add(card.themeClass);
      document.body.classList.add(card.themeClass);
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

    const activeObj = CARDS[next];
    applyCardThemeClass(activeObj);
    resyncActiveCardStatusBar(380);
    renderDots();
    updateBottomStamp();

    requestAnimationFrame(() => {
      if (activeObj.id === 'todo') updateTodoOverflowMask();
      if (activeObj.id === 'eat') updatePlacesOverflowMask('eat');
      if (activeObj.id === 'drink') updatePlacesOverflowMask('drink');
    });
  }

  /* ==================== PINCH-IN / PINCH-OUT OVERVIEW (2 FINGERS) ==================== */
  function openOverview() {
    if (state.isOverviewOpen) return;
    if (els.overlay.classList.contains('is-open') || els.modalView.classList.contains('is-open') || els.orbitView.classList.contains('is-open')) {
      return;
    }
    state.isOverviewOpen = true;
    renderOverviewGrid();
    els.overviewScreen.classList.add('is-open');
    els.overviewScreen.setAttribute('aria-hidden', 'false');
    setIosStatusBarColor('#FFFFFF', '#FFFFFE');
  }

  function closeOverview() {
    if (!state.isOverviewOpen) return;
    state.isOverviewOpen = false;
    els.overviewScreen.classList.remove('is-open');
    els.overviewScreen.setAttribute('aria-hidden', 'true');
    resyncActiveCardStatusBar(360);
  }

  function renderOverviewGrid() {
    els.overviewGrid.innerHTML = CARDS.map((card, idx) => `
      <button type="button" class="overview-tile ${idx === state.activeCard ? 'is-current' : ''}" data-ov-card="${idx}" style="background:${card.themeColor};color:${card.ink};">
        <span>${escapeHtml(card.label)}</span>
      </button>
    `).join('');

    els.overviewGrid.querySelectorAll('.overview-tile').forEach((tile) => {
      tile.addEventListener('click', () => {
        const idx = parseInt(tile.dataset.ovCard, 10);
        const dir = idx >= state.activeCard ? 1 : -1;
        state.isOverviewOpen = false;
        els.overviewScreen.classList.remove('is-open');
        els.overviewScreen.setAttribute('aria-hidden', 'true');
        if (idx !== state.activeCard) {
          switchCard(idx, dir);
        } else {
          resyncActiveCardStatusBar(360);
        }
      });
    });
  }

  function bindGlobalPinchGesture() {
    let pinchStartDist = null;
    let pinchHandled = false;

    const getDist = (t1, t2) => Math.hypot(t1.clientX - t2.clientX, t1.clientY - t2.clientY);

    // Prevent Safari native pinch-zoom so 2-finger gesture triggers Overview smoothly
    document.addEventListener('gesturestart', (e) => e.preventDefault(), { passive: false });
    document.addEventListener('gesturechange', (e) => e.preventDefault(), { passive: false });

    document.addEventListener('touchstart', (e) => {
      if (e.touches.length === 2) {
        pinchStartDist = getDist(e.touches[0], e.touches[1]);
        pinchHandled = false;
      } else {
        pinchStartDist = null;
      }
    }, { passive: true });

    document.addEventListener('touchmove', (e) => {
      if (e.touches.length !== 2 || pinchStartDist === null || pinchHandled) return;
      e.preventDefault();
      const curDist = getDist(e.touches[0], e.touches[1]);
      const delta = curDist - pinchStartDist;
      const ratio = curDist / Math.max(pinchStartDist, 1);

      if (!state.isOverviewOpen && (delta < -46 || ratio < 0.78)) {
        pinchHandled = true;
        openOverview();
      } else if (state.isOverviewOpen && (delta > 46 || ratio > 1.24)) {
        pinchHandled = true;
        closeOverview();
      }
    }, { passive: false });

    document.addEventListener('touchend', (e) => {
      if (e.touches.length < 2) {
        pinchStartDist = null;
        pinchHandled = false;
      }
    }, { passive: true });

    // Desktop shortcut: Escape closes overview
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && state.isOverviewOpen) closeOverview();
    });
  }

  /* ==================== HORIZONTAL SWIPE GESTURE ==================== */
  function bindCardSwipe() {
    let startX = null;
    let startY = null;

    const onStart = (x, y) => {
      if (state.isDraggingTodo || state.isOverviewOpen) return;
      startX = x;
      startY = y;
    };

    const onEnd = (x, y) => {
      if (startX === null || state.isDraggingTodo || state.isOverviewOpen) {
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

    els.cardDeck.addEventListener('touchstart', (e) => {
      if (e.touches.length !== 1) { startX = null; return; }
      onStart(e.touches[0].clientX, e.touches[0].clientY);
    }, { passive: true });

    els.cardDeck.addEventListener('touchend', (e) => {
      if (e.changedTouches.length !== 1) return;
      onEnd(e.changedTouches[0].clientX, e.changedTouches[0].clientY);
    }, { passive: true });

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

  /* ==================== CARD 1: BUDGET ==================== */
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

  /* ==================== CARD 2: TO-DO ==================== */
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
      if (orderMap.has(item.id)) item.order = orderMap.get(item.id);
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

    els.todoList.querySelectorAll('.todo-card-content').forEach((el) => {
      el.addEventListener('click', () => {
        if (state.isDraggingTodo) return;
        const id = el.dataset.toggleDetail;
        state.expandedTodoId = state.expandedTodoId === id ? null : id;
        renderTodos();
      });
    });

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
          if (Math.hypot(t.clientX - startX, t.clientY - startY) > 9) clearTimeout(holdTimer);
          return;
        }
        e.preventDefault();
        moveDrag(t.clientY);
      }, { passive: false });

      card.addEventListener('touchend', finishDrag);
      card.addEventListener('touchcancel', finishDrag);

      card.addEventListener('mousedown', (e) => {
        if (e.button !== 0 || e.target.closest('.todo-check-btn') || e.target.closest('.todo-del-btn')) return;
        startX = e.clientX;
        startY = e.clientY;
        clearTimeout(holdTimer);
        holdTimer = setTimeout(() => activateDrag(card), 650);
      });
    });

    window.addEventListener('mousemove', (e) => { if (draggingCard) moveDrag(e.clientY); });
    window.addEventListener('mouseup', finishDrag);
  }

  /* ==================== CARD 3 & 4: ALL I CAN EAT / DRINK ==================== */
  function updatePlacesOverflowMask(kind) {
    const el = kind === 'eat' ? els.eatGrid : els.drinkGrid;
    const overflows = el.scrollHeight > el.clientHeight + 8;
    const atBottom = el.scrollTop + el.clientHeight >= el.scrollHeight - 10;
    el.classList.toggle('has-overflow', overflows && !atBottom);
  }

  function renderPlaces(kind) {
    const cfg = PLACE_THEMES[kind];
    const items = state.places[kind];
    const countEl = kind === 'eat' ? els.eatCount : els.drinkCount;
    const gridEl = kind === 'eat' ? els.eatGrid : els.drinkGrid;

    countEl.textContent = String(items.length);

    if (items.length === 0) {
      gridEl.innerHTML = '';
      gridEl.classList.remove('has-overflow');
      return;
    }

    gridEl.innerHTML = items.map((p) => {
      const thumb = getPlaceThumb(p);
      const media = thumb
        ? `<img src="${thumb}" alt="${escapeHtml(p.name)}" loading="lazy" />`
        : `<div class="place-thumb-fallback" style="background:${cfg.chip};color:${cfg.muted};">${escapeHtml(p.name.slice(0, 1).toUpperCase())}</div>`;

      return `
        <button type="button" class="place-card" data-place-open="${p.id}">
          <div class="place-thumb-wrap">${media}</div>
          <div class="place-meta">
            <div class="place-name" style="color:${cfg.ink};">${escapeHtml(p.name)}</div>
            ${p.price ? `<div class="place-price" style="color:${cfg.accent};">${escapeHtml(p.price)}</div>` : ''}
            ${p.note ? `<div class="place-note" style="color:${cfg.muted};">${escapeHtml(p.note)}</div>` : ''}
          </div>
        </button>
      `;
    }).join('');

    gridEl.querySelectorAll('.place-card').forEach((btn) => {
      btn.addEventListener('click', () => openPlaceDetail(kind, btn.dataset.placeOpen));
    });

    requestAnimationFrame(() => updatePlacesOverflowMask(kind));
  }

  /* ==================== SHEETS (+, -, ADD TO-DO, ADD/EDIT PLACE, MENUS) ==================== */
  let activePasteHandler = null;

  function openSheet(mode, payload = null) {
    state.sheetMode = mode;
    els.sheetPanel.classList.remove('is-todo-sheet', 'is-eat-sheet', 'is-drink-sheet');

    const activeId = CARDS[state.activeCard].id;
    if (mode === 'add-todo' || (mode === 'menu' && activeId === 'todo')) {
      els.sheetPanel.classList.add('is-todo-sheet');
    } else if (mode === 'place-eat' || (mode === 'menu' && activeId === 'eat')) {
      els.sheetPanel.classList.add('is-eat-sheet');
    } else if (mode === 'place-drink' || (mode === 'menu' && activeId === 'drink')) {
      els.sheetPanel.classList.add('is-drink-sheet');
    }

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
            <button type="button" class="cat-pill ${key === state.selectedCat ? 'is-selected' : ''}" data-cat="${key}">${CATEGORIES[key]}</button>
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
    } else if (mode === 'place-eat' || mode === 'place-drink') {
      const kind = mode === 'place-eat' ? 'eat' : 'drink';
      renderPlaceFormSheet(kind, payload);
    } else if (mode === 'menu') {
      if (activeId === 'budget') renderBudgetMenuSheet();
      else if (activeId === 'todo') renderTodoMenuSheet();
      else renderPlacesMenuSheet(activeId);
    }

    els.overlay.classList.add('is-open');
    els.overlay.setAttribute('aria-hidden', 'false');
  }

  function closeSheet() {
    if (activePasteHandler) {
      window.removeEventListener('paste', activePasteHandler);
      activePasteHandler = null;
    }
    els.overlay.classList.remove('is-open');
    els.overlay.setAttribute('aria-hidden', 'true');
    state.sheetMode = null;
    resyncActiveCardStatusBar(260);
  }

  /* --- Place Add / Edit Sheet (2 Separate Photo Buttons: tải ảnh | chụp ảnh) --- */
  function renderPlaceFormSheet(kind, existingPlace = null) {
    const cfg = PLACE_THEMES[kind];
    let draftPhotos = existingPlace && Array.isArray(existingPlace.photos) ? [...existingPlace.photos] : [];
    let draftThumb = existingPlace ? (existingPlace.thumbIndex || 0) : 0;

    els.sheetBody.innerHTML = `
      <input id="pName" class="field-place" type="text" placeholder="tên quán" value="${escapeHtml(existingPlace?.name || '')}" autocomplete="off" style="background:${cfg.chip};color:${cfg.ink};font-weight:700;" />
      <input id="pAddr" class="field-place" type="text" placeholder="địa chỉ" value="${escapeHtml(existingPlace?.address || '')}" autocomplete="off" style="background:${cfg.chip};color:${cfg.ink};" />
      <input id="pPrice" class="field-place" type="text" placeholder="giá" value="${escapeHtml(existingPlace?.price || '')}" autocomplete="off" style="background:${cfg.chip};color:${cfg.ink};" />
      <textarea id="pNote" class="field-place" placeholder="note" style="background:${cfg.chip};color:${cfg.ink};">${escapeHtml(existingPlace?.note || '')}</textarea>

      <div class="photo-btn-row">
        <label class="photo-action-btn" style="background:${cfg.chip};color:${cfg.ink};">
          <span>tải ảnh</span>
          <input id="pUploadInput" type="file" accept="image/*" multiple />
        </label>
        <label class="photo-action-btn" style="background:${cfg.chip};color:${cfg.ink};">
          <span>chụp ảnh</span>
          <input id="pCameraInput" type="file" accept="image/*" capture="environment" />
        </label>
      </div>

      <div id="draftPhotosRow" class="draft-photos-row"></div>

      <div class="sheet-actions">
        <button type="button" id="cancelPlaceBtn" class="btn-icon-cancel ${cfg.cancelClass}" aria-label="Hủy">${ICON_CLOSE}</button>
        <button type="button" id="savePlaceBtn" class="btn-icon-save ${cfg.saveClass}" aria-label="Lưu quán">${ICON_PLUS}</button>
      </div>
    `;

    function renderDrafts() {
      const row = document.getElementById('draftPhotosRow');
      if (!row) return;
      if (draftPhotos.length === 0) {
        row.innerHTML = '';
        return;
      }
      row.innerHTML = draftPhotos.map((src, idx) => `
        <div class="draft-photo-item ${idx === draftThumb ? 'is-thumb' : ''}" data-pick-thumb="${idx}">
          <img src="${src}" alt="ảnh ${idx + 1}" />
          ${idx === draftThumb ? `<span class="draft-thumb-tag">thumb</span>` : ''}
          <button type="button" class="draft-rm-btn" data-rm-photo="${idx}" aria-label="Xóa ảnh">×</button>
        </div>
      `).join('');

      row.querySelectorAll('[data-pick-thumb]').forEach((el) => {
        el.addEventListener('click', (e) => {
          if (e.target.closest('[data-rm-photo]')) return;
          draftThumb = parseInt(el.dataset.pickThumb, 10);
          renderDrafts();
        });
      });

      row.querySelectorAll('[data-rm-photo]').forEach((btn) => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          const i = parseInt(btn.dataset.rmPhoto, 10);
          draftPhotos.splice(i, 1);
          if (draftThumb >= draftPhotos.length) draftThumb = Math.max(0, draftPhotos.length - 1);
          renderDrafts();
        });
      });
    }

    async function handleFiles(fileList) {
      const files = Array.from(fileList || []).filter((f) => f && f.type.startsWith('image/'));
      if (files.length === 0) return;
      for (const f of files) {
        const compressed = await compressImageFile(f);
        if (compressed) {
          draftPhotos.push(compressed);
          renderDrafts();
        }
      }
    }

    document.getElementById('pUploadInput').addEventListener('change', (e) => {
      handleFiles(e.target.files);
      e.target.value = '';
    });

    document.getElementById('pCameraInput').addEventListener('change', (e) => {
      handleFiles(e.target.files);
      e.target.value = '';
    });

    activePasteHandler = (e) => {
      const items = e.clipboardData?.items || [];
      const imgs = [];
      for (const it of items) {
        if (it.type && it.type.startsWith('image/')) {
          const f = it.getAsFile();
          if (f) imgs.push(f);
        }
      }
      if (imgs.length) handleFiles(imgs);
    };
    window.addEventListener('paste', activePasteHandler);

    document.getElementById('cancelPlaceBtn').addEventListener('click', closeSheet);
    document.getElementById('savePlaceBtn').addEventListener('click', () => {
      const nameEl = document.getElementById('pName');
      const name = nameEl.value.trim();
      if (!name) { nameEl.focus(); return; }

      const data = {
        name,
        address: document.getElementById('pAddr').value.trim(),
        price: document.getElementById('pPrice').value.trim(),
        note: document.getElementById('pNote').value.trim(),
        photos: draftPhotos,
        thumbIndex: draftThumb
      };

      if (existingPlace) {
        Object.assign(existingPlace, data);
        savePlaces(kind);
        closeSheet();
        renderPlaces(kind);
        showToast('Đã cập nhật');
        if (els.modalView.classList.contains('is-open')) {
          openPlaceDetail(kind, existingPlace.id);
        }
      } else {
        state.places[kind].unshift({
          id: `pl_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          ...data
        });
        savePlaces(kind);
        closeSheet();
        renderPlaces(kind);
        showToast('Đã lưu');
      }
    });

    renderDrafts();
    setTimeout(() => document.getElementById('pName')?.focus(), 140);
  }

  /* --- Budget Sheet Events --- */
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
      if (e.key === 'Enter') { e.preventDefault(); submitBudgetSheet(amtInput, noteInput); }
    });
    setTimeout(() => amtInput.focus(), 140);
  }

  function submitBudgetSheet(amtInput, noteInput) {
    const amount = parseDigits(amtInput.value);
    if (!amount) { amtInput.focus(); return; }

    const now = new Date();
    const { key: monthKey } = getCurrentMonthInfo();
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const date = `${pad2(now.getDate())}.${pad2(now.getMonth() + 1)}`;
    const time = `${pad2(now.getHours())}.${pad2(now.getMinutes())}`;

    if (state.sheetMode === 'income') {
      state.budgetItems.unshift({
        id, type: 'income', amount, note: noteInput.value.trim() || 'Thêm budget',
        cat: 'income', date, time, monthKey, countsTowardBudget: true
      });
      showToast(`+${formatVND(amount)}`);
    } else {
      state.budgetItems.unshift({
        id, type: 'expense', amount, note: noteInput.value.trim() || CATEGORIES[state.selectedCat],
        cat: state.selectedCat, date, time, monthKey, countsTowardBudget: true
      });
      showToast(`-${formatVND(amount)}`);
    }

    saveBudgetItems();
    closeSheet();
    renderBudget();
  }

  /* --- To-do Add Sheet Events --- */
  function bindAddTodoSheetEvents() {
    const todoInput = document.getElementById('todoInput');
    const timeInput = document.getElementById('todoTimeInput');

    const save = () => {
      const text = todoInput.value.trim();
      if (!text) { todoInput.focus(); return; }
      const todayKey = getTodayKey();
      const activeToday = getTodayTodos().filter((t) => !t.done);
      const minOrder = activeToday.reduce((m, t) => Math.min(m, t.order ?? 0), 0);

      state.todoItems.unshift({
        id: `td_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        text, time: timeInput.value || '', done: false,
        dateKey: todayKey, completedAt: null, order: minOrder - 1
      });
      state.todoFilterDoneOnly = false;
      saveTodoItems();
      closeSheet();
      renderTodos();
      showToast('Đã thêm to-do');
    };

    document.getElementById('cancelTodoBtn').addEventListener('click', closeSheet);
    document.getElementById('saveTodoBtn').addEventListener('click', save);
    todoInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); save(); } });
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
      state.budgetItems = state.budgetItems.map((item) => item.monthKey === key ? { ...item, countsTowardBudget: false } : item);
      saveBudgetItems();
      closeSheet();
      renderBudget();
      showToast('Budget đã về 0');
    });
    document.getElementById('menuOblivion').addEventListener('click', renderOblivionConfirm);
    document.getElementById('menuStats').addEventListener('click', () => { closeSheet(); openBudgetStats(); });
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
    document.getElementById('todoMenuAll').addEventListener('click', () => { state.todoFilterDoneOnly = false; closeSheet(); renderTodos(); });
    document.getElementById('todoMenuDone').addEventListener('click', () => { state.todoFilterDoneOnly = true; closeSheet(); renderTodos(); });
    document.getElementById('todoMenuStats').addEventListener('click', () => { closeSheet(); openTodoStats(); });
    document.getElementById('todoMenuAch').addEventListener('click', () => { closeSheet(); openYourAchievement(); });
  }

  function renderPlacesMenuSheet(kind) {
    const cfg = PLACE_THEMES[kind];
    els.sheetBody.innerHTML = `
      <div class="menu-list">
        <button type="button" id="placesMenuCol" class="menu-item ${cfg.menuClass}">
          <span class="menu-item-name">My Collections</span>
        </button>
        <button type="button" id="placesMenuWheel" class="menu-item ${cfg.menuClass}">
          <span class="menu-item-name">${cfg.helpLabel}</span>
        </button>
      </div>
    `;
    document.getElementById('placesMenuCol').addEventListener('click', () => { closeSheet(); openCollectionsModal(kind); });
    document.getElementById('placesMenuWheel').addEventListener('click', () => { closeSheet(); openOrbitSpinner(kind); });
  }

  /* ==================== FULL-SCREEN MODALS ==================== */
  function showModal(title, modalTheme = 'budget') {
    els.modalTitle.textContent = title;
    els.modalView.classList.remove('is-todo-modal', 'is-eat-modal', 'is-drink-modal');
    if (modalTheme === 'todo') {
      els.modalView.classList.add('is-todo-modal');
      setIosStatusBarColor('#FBF6E2', '#FBF6E1');
    } else if (modalTheme === 'eat') {
      els.modalView.classList.add('is-eat-modal');
      setIosStatusBarColor('#FDF0EC', '#FDF0EB');
    } else if (modalTheme === 'drink') {
      els.modalView.classList.add('is-drink-modal');
      setIosStatusBarColor('#EDF6FC', '#EDF6FB');
    } else {
      setIosStatusBarColor('#FFFFFF', '#FFFFFE');
    }
    els.modalView.classList.add('is-open');
    els.modalView.setAttribute('aria-hidden', 'false');
    els.modalBody.scrollTop = 0;
  }

  function closeModal() {
    els.modalView.classList.remove('is-open');
    els.modalView.setAttribute('aria-hidden', 'true');
    resyncActiveCardStatusBar(360);
  }

  /* --- My Collections (5 per row) --- */
  function openCollectionsModal(kind) {
    const cfg = PLACE_THEMES[kind];
    const items = state.places[kind];

    if (items.length === 0) {
      els.modalBody.innerHTML = `<div class="stats-empty">chưa có quán nào</div>`;
      showModal('My Collections', kind);
      return;
    }

    els.modalBody.innerHTML = `
      <div class="collections-grid">
        ${items.map((p) => {
          const thumb = getPlaceThumb(p);
          const media = thumb
            ? `<img src="${thumb}" alt="${escapeHtml(p.name)}" loading="lazy" />`
            : `<div class="place-thumb-fallback" style="background:${cfg.chip};color:${cfg.muted};font-size:12px;">${escapeHtml(p.name.slice(0, 1).toUpperCase())}</div>`;
          return `
            <button type="button" class="collection-card" data-col-open="${p.id}">
              <div class="collection-thumb">${media}</div>
              <div class="collection-name" style="color:${cfg.ink};">${escapeHtml(p.name)}</div>
            </button>
          `;
        }).join('')}
      </div>
    `;

    els.modalBody.querySelectorAll('.collection-card').forEach((btn) => {
      btn.addEventListener('click', () => openPlaceDetail(kind, btn.dataset.colOpen));
    });
    showModal('My Collections', kind);
  }

  /* --- Place Detail Modal --- */
  function openPlaceDetail(kind, id) {
    const p = state.places[kind].find((x) => x.id === id);
    if (!p) return;
    const cfg = PLACE_THEMES[kind];
    let activeIdx = p.thumbIndex || 0;

    function renderDetail() {
      const photos = Array.isArray(p.photos) ? p.photos : [];
      const curPhoto = photos[activeIdx] || null;
      els.modalBody.innerHTML = `
        <div class="detail-wrap">
          <div class="detail-photo-hero">
            ${curPhoto
              ? `<img src="${curPhoto}" alt="${escapeHtml(p.name)}" />`
              : `<div class="place-thumb-fallback" style="background:${cfg.chip};color:${cfg.muted};font-size:32px;">${escapeHtml(p.name.slice(0, 1).toUpperCase())}</div>`
            }
            ${photos.length > 1 ? `
              <button type="button" id="setThumbBtn" class="detail-thumb-btn ${activeIdx === p.thumbIndex ? 'is-current' : ''}">
                ${activeIdx === p.thumbIndex ? 'ảnh bìa ✓' : 'đặt làm bìa'}
              </button>
            ` : ''}
          </div>

          ${photos.length > 1 ? `
            <div class="detail-strip">
              ${photos.map((src, i) => `
                <button type="button" class="detail-strip-item ${i === activeIdx ? 'is-active' : ''}" data-photo-idx="${i}">
                  <img src="${src}" alt="ảnh ${i + 1}" />
                </button>
              `).join('')}
            </div>
          ` : ''}

          <div class="detail-info-card">
            <div class="detail-head-row">
              <span class="detail-name">${escapeHtml(p.name)}</span>
              ${p.price ? `<span class="detail-price" style="color:${cfg.accent};">${escapeHtml(p.price)}</span>` : ''}
            </div>
            ${p.address ? `<div class="detail-addr">${escapeHtml(p.address)}</div>` : ''}
            ${p.note ? `<div class="detail-note">${escapeHtml(p.note)}</div>` : ''}
          </div>

          <div class="detail-actions">
            <button type="button" id="editPlaceBtn" class="detail-btn" style="background:${cfg.chip};color:${cfg.ink};">Sửa</button>
            <button type="button" id="delPlaceBtn" class="detail-btn detail-btn-del">Xóa</button>
          </div>
        </div>
      `;

      els.modalBody.querySelectorAll('[data-photo-idx]').forEach((b) => {
        b.addEventListener('click', () => {
          activeIdx = parseInt(b.dataset.photoIdx, 10);
          renderDetail();
        });
      });

      const tb = document.getElementById('setThumbBtn');
      if (tb) {
        tb.addEventListener('click', () => {
          p.thumbIndex = activeIdx;
          savePlaces(kind);
          renderPlaces(kind);
          renderDetail();
          showToast('Đã đổi ảnh bìa');
        });
      }

      document.getElementById('editPlaceBtn').addEventListener('click', () => {
        openSheet(kind === 'eat' ? 'place-eat' : 'place-drink', p);
      });

      document.getElementById('delPlaceBtn').addEventListener('click', () => {
        state.places[kind] = state.places[kind].filter((x) => x.id !== p.id);
        savePlaces(kind);
        closeModal();
        renderPlaces(kind);
        showToast('Đã xóa');
      });
    }

    renderDetail();
    showModal(p.name, kind);
  }

  /* ==================== CONCENTRIC ORBIT SPINNER (SURPRISE ME) ==================== */
  function openOrbitSpinner(kind) {
    const items = state.places[kind];
    if (items.length === 0) {
      showToast('chưa lưu quán nào');
      return;
    }

    state.orbitKind = kind;
    state.isOrbitSpinning = false;
    const isDrink = kind === 'drink';
    els.orbitView.classList.toggle('is-drink-orbit', isDrink);

    const cfg = PLACE_THEMES[kind];
    setIosStatusBarColor(cfg.bg, isDrink ? '#EDF6FB' : '#FDF0EB');

    const names = items.map((p) => p.name.toUpperCase());
    function makeRingText(offset, targetLen) {
      const rot = [...names.slice(offset), ...names.slice(0, offset)];
      let str = rot.join(' | ') + ' | ';
      while (str.length < targetLen) str += rot.join(' | ') + ' | ';
      return str.slice(0, targetLen);
    }

    const rings = [
      { r: 152, size: 12.2, op: 0.92, text: makeRingText(0, 82), angle: -12 },
      { r: 124, size: 11.2, op: 0.70, text: makeRingText(Math.floor(names.length / 3), 68), angle: 34 },
      { r: 96,  size: 10.2, op: 0.50, text: makeRingText(Math.floor((names.length * 2) / 3), 52), angle: -42 }
    ];
    state.orbitRotations = rings.map((r) => r.angle);

    els.orbitSvg.innerHTML = `
      <defs>
        ${rings.map((ring, idx) => `
          <path id="orbitP${idx}" d="M 180, ${180 - ring.r} a ${ring.r},${ring.r} 0 1,1 -0.1,0 Z" />
        `).join('')}
      </defs>
      ${rings.map((ring, idx) => `
        <g id="orbitR${idx}" class="orbit-ring" style="transform: rotate(${ring.angle}deg)">
          <text fill="${cfg.ink}" fill-opacity="${ring.op}" font-family="'Courier New', Courier, monospace" font-size="${ring.size}" font-weight="700" letter-spacing="1.4">
            <textPath href="#orbitP${idx}" startOffset="0%">${escapeHtml(ring.text)}</textPath>
          </text>
        </g>
      `).join('')}
    `;

    els.orbitView.classList.add('is-open');
    els.orbitView.setAttribute('aria-hidden', 'false');
  }

  function closeOrbitSpinner() {
    els.orbitView.classList.remove('is-open');
    els.orbitView.setAttribute('aria-hidden', 'true');
    closeWinnerPopup();
    resyncActiveCardStatusBar(360);
  }

  function spinOrbit() {
    const kind = state.orbitKind;
    const items = state.places[kind];
    if (state.isOrbitSpinning || items.length === 0) return;
    state.isOrbitSpinning = true;

    const dirs = [1, -1, 1];
    const baseSpins = [1440, 1080, 1800];
    dirs.forEach((d, idx) => {
      state.orbitRotations[idx] += d * (baseSpins[idx] + Math.floor(Math.random() * 360));
      const g = document.getElementById(`orbitR${idx}`);
      if (g) g.style.transform = `rotate(${state.orbitRotations[idx]}deg)`;
    });

    const winner = items[Math.floor(Math.random() * items.length)];
    setTimeout(() => {
      state.isOrbitSpinning = false;
      if (!els.orbitView.classList.contains('is-open')) return;
      showWinnerPopup(kind, winner);
    }, 4050);
  }

  function showWinnerPopup(kind, place) {
    const cfg = PLACE_THEMES[kind];
    const thumb = getPlaceThumb(place);
    els.winnerCard.style.background = cfg.sheetBg;
    els.winnerCard.style.color = cfg.ink;

    els.winnerCard.innerHTML = `
      <button type="button" id="winnerOpenBtn" class="winner-open-btn">
        <div class="winner-photo">
          ${thumb
            ? `<img src="${thumb}" alt="${escapeHtml(place.name)}" />`
            : `<div class="place-thumb-fallback" style="background:${cfg.chip};color:${cfg.muted};font-size:28px;">${escapeHtml(place.name.slice(0, 1).toUpperCase())}</div>`
          }
        </div>
        <div class="winner-name" style="color:${cfg.ink};">${escapeHtml(place.name)}</div>
      </button>
      <div class="winner-actions">
        <button type="button" id="winnerCloseBtn" class="winner-btn" style="background:${cfg.chip};color:${cfg.muted};">đóng</button>
        <button type="button" id="winnerRespinBtn" class="winner-btn" style="background:${cfg.btnGrad};color:#FFFFFF;">quay lại</button>
      </div>
    `;

    document.getElementById('winnerOpenBtn').addEventListener('click', () => {
      closeWinnerPopup();
      els.orbitView.classList.remove('is-open');
      els.orbitView.setAttribute('aria-hidden', 'true');
      openPlaceDetail(kind, place.id);
    });
    document.getElementById('winnerCloseBtn').addEventListener('click', closeWinnerPopup);
    document.getElementById('winnerRespinBtn').addEventListener('click', () => {
      closeWinnerPopup();
      setTimeout(spinOrbit, 160);
    });

    els.winnerOverlay.classList.add('is-open');
    els.winnerOverlay.setAttribute('aria-hidden', 'false');
  }

  function closeWinnerPopup() {
    els.winnerOverlay.classList.remove('is-open');
    els.winnerOverlay.setAttribute('aria-hidden', 'true');
  }

  /* --- Budget Monthly Stats --- */
  function getAvailableBudgetMonths() {
    const set = new Set(state.budgetItems.map((it) => it.monthKey));
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }

  function openBudgetStats() {
    const months = getAvailableBudgetMonths();
    if (!state.statsMonthKey || !months.includes(state.statsMonthKey)) state.statsMonthKey = months[0] || null;
    renderBudgetStatsBody();
    showModal('Thống kê', 'budget');
  }

  function renderBudgetStatsBody() {
    const months = getAvailableBudgetMonths();
    if (months.length === 0) {
      els.modalBody.innerHTML = `<div class="stats-empty">chưa có dữ liệu</div>`;
      return;
    }
    if (!months.includes(state.statsMonthKey)) state.statsMonthKey = months[0];
    const activeMonth = state.statsMonthKey;
    const items = state.budgetItems.filter((it) => it.monthKey === activeMonth);

    let totalIn = 0;
    let totalOut = 0;
    const catTotals = { food: 0, fuel: 0, shopping: 0, other: 0 };
    items.forEach((it) => {
      if (it.type === 'income') totalIn += it.amount;
      else {
        totalOut += it.amount;
        catTotals[SPEND_CATS.includes(it.cat) ? it.cat : 'other'] += it.amount;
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
            <div class="cat-bar-track"><div class="cat-bar-fill" style="width:${pct}%"></div></div>
          </div>
        `;
      }).join('');

    const ledgerHtml = items.map((item) => `
      <div class="tx-item">
        <div class="tx-row" style="cursor:default;">
          <span class="tx-date">${escapeHtml(item.date)}</span>
          <span class="tx-pipe">|</span>
          <span class="tx-note">${escapeHtml(item.note)}</span>
          <span class="tx-pipe">|</span>
          <span class="tx-amt ${item.type === 'income' ? 'is-income' : 'is-expense'}">${item.type === 'income' ? '+' : '-'}${formatVND(item.amount)}</span>
        </div>
      </div>
    `).join('');

    els.modalBody.innerHTML = `
      <div class="month-tabs">
        ${months.map((mk) => `<button type="button" class="month-tab ${mk === activeMonth ? 'is-active' : ''}" data-month="${mk}">${formatMonthLabel(mk)}</button>`).join('')}
      </div>
      <div class="stats-summary">
        <div><div class="stat-col-label">Thu</div><div class="stat-col-val is-in">+${formatVND(totalIn)}</div></div>
        <div><div class="stat-col-label">Chi</div><div class="stat-col-val is-out">-${formatVND(totalOut)}</div></div>
      </div>
      <div class="stats-net">
        <span class="stats-net-label">Chênh lệch</span>
        <span class="stats-net-val" style="color:${netColor}">${netSign}${formatVND(Math.abs(net))}</span>
      </div>
      ${catRowsHtml ? `<div class="stats-section-label">Hạng mục chi</div><div class="cat-breakdown">${catRowsHtml}</div>` : ''}
      <div class="stats-section-label">Chi tiết (${items.length})</div>
      <div class="stats-ledger">${ledgerHtml}</div>
    `;

    els.modalBody.querySelectorAll('.month-tab').forEach((btn) => {
      btn.addEventListener('click', () => { state.statsMonthKey = btn.dataset.month; renderBudgetStatsBody(); });
    });
  }

  /* --- To-do Stats (to-done) --- */
  function openTodoStats() {
    renderTodoStatsBody();
    showModal('to-done', 'todo');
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
      if (range === 'week') { bucketKey = getISOWeekKey(dk); label = formatWeekLabel(bucketKey); }
      else if (range === 'month') { bucketKey = dk.slice(0, 7); label = formatMonthLabel(bucketKey); }
      if (!buckets.has(bucketKey)) buckets.set(bucketKey, { key: bucketKey, label, done: 0, total: 0 });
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
              <div class="cat-bar-track"><div class="cat-bar-fill" style="width:${pct}%"></div></div>
            </div>
          `;
        }).join('')}
      </div>
    `;
    bindTodoStatsRangeTabs();
  }

  function bindTodoStatsRangeTabs() {
    els.modalBody.querySelectorAll('.month-tab').forEach((btn) => {
      btn.addEventListener('click', () => { state.todoStatsRange = btn.dataset.range; renderTodoStatsBody(); });
    });
  }

  /* --- Your Achievement (5 Giant Yellow Circles) --- */
  function openYourAchievement() {
    const todayKey = getTodayKey();
    const yesterdayKey = toDateKey(daysAgoStart(1));
    const weekStart = daysAgoStart(6);
    const monthStart = daysAgoStart(29);
    const yearStart = daysAgoStart(364);

    let countToday = 0, countYesterday = 0, countWeek = 0, countMonth = 0, countYear = 0;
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
    showModal('Your Achievement', 'todo');
  }

  /* ==================== SPLASH & INIT ==================== */
  function runSplashSequence() {
    setTimeout(() => {
      els.splash.classList.add('is-leaving');
      els.app.classList.add('is-ready');
      setTimeout(() => els.splash.classList.add('is-gone'), 720);
    }, 1250);
  }

  els.btnPlus.addEventListener('click', () => openSheet('income'));
  els.btnMinus.addEventListener('click', () => openSheet('expense'));
  els.btnAddTodo.addEventListener('click', () => openSheet('add-todo'));
  els.btnAddEat.addEventListener('click', () => openSheet('place-eat', null));
  els.btnAddDrink.addEventListener('click', () => openSheet('place-drink', null));
  els.btnMenu.addEventListener('click', () => openSheet('menu'));
  els.btnCloseModal.addEventListener('click', closeModal);
  els.btnCloseOrbit.addEventListener('click', closeOrbitSpinner);
  els.btnSurpriseMe.addEventListener('click', spinOrbit);
  els.btnClearTodoFilter.addEventListener('click', () => { state.todoFilterDoneOnly = false; renderTodos(); });
  els.todoList.addEventListener('scroll', updateTodoOverflowMask, { passive: true });
  els.eatGrid.addEventListener('scroll', () => updatePlacesOverflowMask('eat'), { passive: true });
  els.drinkGrid.addEventListener('scroll', () => updatePlacesOverflowMask('drink'), { passive: true });
  els.overlay.addEventListener('click', (e) => { if (e.target === els.overlay) closeSheet(); });
  els.winnerOverlay.addEventListener('click', (e) => { if (e.target === els.winnerOverlay) closeWinnerPopup(); });

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
  }

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) resyncActiveCardStatusBar(100);
  });

  bindCardSwipe();
  bindGlobalPinchGesture();
  renderDots();
  renderBudget();
  renderTodos();
  initPlacesStorage();
  updateBottomStamp();
  resyncActiveCardStatusBar(0);
  runSplashSequence();
})();
