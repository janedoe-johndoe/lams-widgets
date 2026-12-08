(() => {
  'use strict';

  const APP_VERSION = 'V99';
  const LANG_STORAGE_KEY = 'lams_lang_v1';
  const PERMISSIONS_STORAGE_KEY = 'lams_permissions_v1';
  const DECKS_STORAGE_KEY = 'lams_decks_v1';
  const ACTIVE_DECK_KEY = 'lams_active_deck_v1';
  const ONBOARDING_SEEN_KEY = 'lams_onboarding_v1';
  const BUDGET_STORAGE_KEY = 'lams_budget_v1';
  const BUDGET_HISTORY_KEY = 'lams_budget_history_v1';
  const BUDGET_HISTORY_MAX = 60;
  const TODO_STORAGE_KEY = 'lams_todos_v1';
  const TODO_TRASH_KEY = 'lams_todo_trash_v1';
  const TODO_DAILY_KEY = 'lams_todos_daily_v1';
  const TODO_SCOPE_KEY = 'lams_todo_scope_v1';
  const TODO_SCOPES = ['all', 'work', 'personal', 'overview'];
  const SOUL_STORAGE_KEY = 'lams_soul_v1';
  const THINK_STORAGE_KEY = 'lams_thinks_v1';
  const GARDEN_STORAGE_KEY = 'lams_garden_v1';
  const GARDEN_SEED_KEY = 'lams_garden_seed_v1';
  const DEFINE_STORAGE_KEY = 'lams_define_v1';
  const DEFINE_META_KEY = 'lams_define_meta_v1';
  const DEFINE_SEED_KEY = 'lams_define_seed_v1';
  const DEFINE_ROTATE_MS = 3600000;
  const LOVE_RANK_STORAGE_KEY = 'lams_love_rank_v1';
  const CARD_ORDER_KEY = 'lams_card_order_v1';
  const PLACE_CATS_KEY = 'lams_place_cats_v1';
  const TMDB_KEY_STORAGE = 'lams_tmdb_key_v1';
  const PLACES_FALLBACK_KEY = 'lams_places_v1';
  const IDB_NAME = 'lams_widgets_media_db';
  const IDB_STORE = 'kv';

  const PLACE_KINDS = ['eat', 'drink', 'watch', 'listen', 'read', 'remember'];
  const UNKNOW_CAT = 'Unknow';
  const FAVORITE_CAT = 'My Favorite';

  function isReservedCatName(name) {
    const low = String(name || '').trim().toLowerCase();
    return low === UNKNOW_CAT.toLowerCase() || low === FAVORITE_CAT.toLowerCase();
  }

  function normalizeSearchText(str) {
    return String(str || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .trim();
  }

  const DEFAULT_CATS_BY_KIND = {
    eat: ['Ăn sáng', 'Ăn trưa', 'Ăn tối', 'Ăn vặt'],
    drink: ['Cà phê', 'Trà sữa', 'Trà trái cây', 'Bar / Chill'],
    watch: ['Phim lẻ', 'Phim bộ', 'Anime', 'Hài / Chill', 'Hành động'],
    listen: ['Chill', 'Pop', 'Ballad', 'Indie', 'Rap / Hip-hop'],
    read: ['Sách', 'Quote hay', 'Thơ', 'Tản văn', 'Tâm đắc'],
    remember: ['Du lịch', 'Bạn bè', 'Gia đình', 'Hẹn hò', 'Đời thường']
  };

  /* ==================== MODULAR CARD REGISTRY & ENGINES ==================== */
  const CARD_ENGINES = {
    ledger:     { id: 'ledger',     label: { bi: 'Ledger',     vi: 'Sổ thu chi',  en: 'Ledger',     zh: '账本' } },
    checklist:  { id: 'checklist',  label: { bi: 'Checklist',  vi: 'Danh sách',   en: 'Checklist',  zh: '清单' } },
    collection: { id: 'collection', label: { bi: 'Collection', vi: 'Bộ sưu tập',  en: 'Collection', zh: '收藏' } },
    ritual:     { id: 'ritual',     label: { bi: 'Ritual',     vi: 'Tâm hồn',     en: 'Ritual',     zh: '仪式' } },
    notes:      { id: 'notes',      label: { bi: 'Notes',      vi: 'Ghi chú',     en: 'Notes',      zh: '笔记' } },
    scheduler:  { id: 'scheduler',  label: { bi: 'Scheduler',  vi: 'Nhắc lịch',   en: 'Scheduler',  zh: '提醒' } },
    lexicon:    { id: 'lexicon',    label: { bi: 'Lexicon',    vi: 'Định nghĩa',  en: 'Lexicon',    zh: '词典' } }
  };

  const BASE_CARDS = [
    {
      id: 'budget', label: 'Budget', elId: 'cardBudget', themeClass: '', themeColor: '#FFFFFF', nudgeColor: '#FFFFFE', ink: '#141416',
      engine: 'ledger',
      tagline: { bi: 'Thu chi tối giản hàng tháng', vi: 'Thu chi tối giản hàng tháng', en: 'Minimal monthly cashflow', zh: '极简月度收支' },
      purpose: {
        bi: 'Ghi nhanh mọi khoản thu – chi chỉ với 1 chạm hoặc giọng nói, theo dõi số dư tháng tức thì mà không rườm rà.',
        vi: 'Ghi nhanh mọi khoản thu – chi chỉ với 1 chạm hoặc giọng nói, theo dõi số dư tháng tức thì mà không rườm rà.',
        en: 'Log income and expenses in one tap or with your voice, keeping monthly cashflow crystal clear.'
      },
      features: {
        bi: ['Nhập số tiền + ghi chú bằng giọng nói 1 lần', 'Hoàn tác (Undo / Redo) tức thì', 'Thống kê thu – chi trực quan theo từng tháng'],
        vi: ['Nhập số tiền + ghi chú bằng giọng nói 1 lần', 'Hoàn tác (Undo / Redo) tức thì', 'Thống kê thu – chi trực quan theo từng tháng'],
        en: ['Single-shot voice entry for amount + note', 'Instant Undo & Redo history', 'Clean monthly spending breakdown']
      },
      keywords: ['tiền', 'chi tiêu', 'thu chi', 'ngân sách', 'tài chính', 'money', 'finance', 'spend', 'expense', 'income', 'budget']
    },
    {
      id: 'todo', label: 'To-do', elId: 'cardTodo', themeClass: 'theme-todo', themeColor: '#FBF6E2', nudgeColor: '#FBF6E1', ink: '#292316',
      engine: 'checklist',
      tagline: { bi: 'Quản lý việc làm nhẹ nhàng mỗi ngày', vi: 'Quản lý việc làm nhẹ nhàng mỗi ngày', en: 'Calm daily task checklist', zh: '轻松每日待办' },
      purpose: {
        bi: 'Sắp xếp việc cần làm theo Work / Personal, đánh dấu sao ưu tiên, tách bước nhỏ và lên lịch từng ngày.',
        vi: 'Sắp xếp việc cần làm theo Work / Personal, đánh dấu sao ưu tiên, tách bước nhỏ và lên lịch từng ngày.',
        en: 'Organize work & personal tasks with star priorities, sub-steps, daily routines, and day-by-day planning.'
      },
      features: {
        bi: ['Đánh dấu sao ưu tiên & kéo thả đổi thứ tự', 'Chia phạm vi Work / Personal / Overview', 'Việc lặp Daily, Add-step, lịch tháng & Đã xóa gần đây'],
        vi: ['Đánh dấu sao ưu tiên & kéo thả đổi thứ tự', 'Chia phạm vi Work / Personal / Overview', 'Việc lặp Daily, Add-step, lịch tháng & Đã xóa gần đây'],
        en: ['Star priorities & liquid drag-to-reorder', 'Work / Personal / Overview scopes', 'Daily templates, sub-steps, calendar & Recently Deleted']
      },
      keywords: ['việc', 'công việc', 'nhiệm vụ', 'lịch', 'kế hoạch', 'work', 'personal', 'task', 'checklist', 'daily', 'plan', 'todo']
    },
    {
      id: 'eat', label: 'All I Can Eat', elId: 'cardEat', themeClass: 'theme-eat', themeColor: '#FDF0EC', nudgeColor: '#FDF0EB', ink: '#2B1814',
      engine: 'collection',
      tagline: { bi: 'Tủ quán ngon & vòng quay hôm nay ăn gì', vi: 'Tủ quán ngon & vòng quay hôm nay ăn gì', en: 'Food spots & meal decision wheel', zh: '美食清单与转盘' },
      purpose: {
        bi: 'Lưu lại mọi quán ăn ngon kèm ảnh, giá, địa chỉ và để vòng quay quyết định hộ những hôm không biết ăn gì.',
        vi: 'Lưu lại mọi quán ăn ngon kèm ảnh, giá, địa chỉ và để vòng quay quyết định hộ những hôm không biết ăn gì.',
        en: 'Save favorite restaurants with photos, prices & notes, and spin the wheel whenever you cannot decide what to eat.'
      },
      features: {
        bi: ['Phân loại theo bữa sáng / trưa / tối / ăn vặt', 'Vòng quay ngẫu nhiên Help-me IDK what to eat', 'Đấu hạng What I Love The Most & xuất thẻ ảnh chia sẻ'],
        vi: ['Phân loại theo bữa sáng / trưa / tối / ăn vặt', 'Vòng quay ngẫu nhiên chọn món theo hạng mục', 'Đấu hạng món yêu thích nhất & xuất thẻ ảnh chia sẻ'],
        en: ['Custom meal categories & favorites', 'Random Orbit decision wheel', 'Head-to-head Love Tournament & shareable cards']
      },
      keywords: ['ăn', 'đồ ăn', 'quán ăn', 'món ngon', 'nhà hàng', 'food', 'eat', 'restaurant', 'dinner', 'lunch', 'breakfast']
    },
    {
      id: 'drink', label: 'All I Can Drink', elId: 'cardDrink', themeClass: 'theme-drink', themeColor: '#EDF6FC', nudgeColor: '#EDF6FB', ink: '#142330',
      engine: 'collection',
      tagline: { bi: 'Bản đồ cà phê, trà sữa & quán chill', vi: 'Bản đồ cà phê, trà sữa & quán chill', en: 'Cafes, tea & chill drink spots', zh: '咖啡饮品清单' },
      purpose: {
        bi: 'Lưu giữ các quán cà phê, trà sữa, bar yêu thích cùng ảnh không gian, mức giá và đánh giá cá nhân.',
        vi: 'Lưu giữ các quán cà phê, trà sữa, bar yêu thích cùng ảnh không gian, mức giá và đánh giá cá nhân.',
        en: 'Curate your favorite coffee shops, milk tea spots, and bars with photos, prices, and quick randomizer.'
      },
      features: {
        bi: ['Bộ sưu tập phân loại Cà phê / Trà sữa / Bar', 'Vòng quay chọn quán nước nhanh', 'Đấu hạng & xuất thẻ ảnh chia sẻ đẹp mắt'],
        vi: ['Bộ sưu tập phân loại Cà phê / Trà sữa / Bar', 'Vòng quay chọn quán nước nhanh', 'Đấu hạng & xuất thẻ ảnh chia sẻ đẹp mắt'],
        en: ['Organized by Coffee / Tea / Bar categories', 'Orbit wheel to pick your next drink', 'Favorites ranking & shareable image cards']
      },
      keywords: ['uống', 'cà phê', 'cafe', 'trà sữa', 'bar', 'chill', 'drink', 'coffee', 'tea', 'cocktail']
    },
    {
      id: 'watch', label: 'All I Can Watch', elId: 'cardWatch', themeClass: 'theme-watch', themeColor: '#F3EFFC', nudgeColor: '#F3EFFB', ink: '#221836',
      engine: 'collection',
      tagline: { bi: 'Kho phim lẻ, phim bộ & anime cá nhân', vi: 'Kho phim lẻ, phim bộ & anime cá nhân', en: 'Personal movies, series & anime archive', zh: '影视动漫片单' },
      purpose: {
        bi: 'Tìm kiếm phim trực tuyến tự động lấy poster, lưu danh sách muốn xem hoặc đã xem và xếp hạng phim yêu thích.',
        vi: 'Tìm kiếm phim trực tuyến tự động lấy poster, lưu danh sách muốn xem hoặc đã xem và xếp hạng phim yêu thích.',
        en: 'Search films & anime with auto-fetched posters, organize your watchlist, and rank all-time favorites.'
      },
      features: {
        bi: ['Tìm phim & tự tải poster 4:5 trực tuyến', 'Vòng quay chọn phim xem tối nay', 'Đấu hạng tìm bộ phim yêu thích nhất'],
        vi: ['Tìm phim & tự tải poster 4:5 trực tuyến', 'Vòng quay chọn phim xem tối nay', 'Đấu hạng tìm bộ phim yêu thích nhất'],
        en: ['Online movie & anime search with auto posters', 'Tonight-watch randomizer wheel', 'Tournament bracket to crown your #1 film']
      },
      keywords: ['phim', 'xem phim', 'anime', 'series', 'movie', 'watch', 'cinema', 'film', 'netflix']
    },
    {
      id: 'listen', label: 'All I Can Listen', elId: 'cardListen', themeClass: 'theme-listen', themeColor: '#EEF8F2', nudgeColor: '#EEF8F1', ink: '#132A1F',
      engine: 'collection',
      tagline: { bi: 'Tủ đĩa nhạc, bài hát & album tâm đắc', vi: 'Tủ đĩa nhạc, bài hát & album tâm đắc', en: 'Curated songs & vinyl album shelf', zh: '音乐专辑收藏' },
      purpose: {
        bi: 'Lưu bài hát & album với bìa vuông như kệ đĩa than, hỗ trợ tìm nhạc online và chọn ngẫu nhiên theo mood.',
        vi: 'Lưu bài hát & album với bìa vuông như kệ đĩa than, hỗ trợ tìm nhạc online và chọn ngẫu nhiên theo mood.',
        en: 'Collect songs and albums with square cover art, online metadata lookup, and mood-based randomizer.'
      },
      features: {
        bi: ['Tìm bài hát / album online kèm bìa đĩa sắc nét', 'Chia theo mood Chill / Indie / Pop / Ballad', 'Đấu hạng bài hát & xuất thẻ chia sẻ'],
        vi: ['Tìm bài hát / album online kèm bìa đĩa sắc nét', 'Chia theo mood Chill / Indie / Pop / Ballad', 'Đấu hạng bài hát & xuất thẻ chia sẻ'],
        en: ['Online song & album search with cover art', 'Mood categories (Chill, Indie, Pop, Ballad)', 'Favorite track tournament & shareable cards']
      },
      keywords: ['nhạc', 'nghe nhạc', 'bài hát', 'album', 'ca sĩ', 'music', 'listen', 'song', 'playlist', 'chill']
    },
    {
      id: 'soul', label: 'Water My Soul', elId: 'cardSoul', themeClass: 'theme-soul', themeColor: '#F2F6EA', nudgeColor: '#F2F6E9', ink: '#22301C',
      engine: 'ritual',
      tagline: { bi: 'Tưới cây bằng những niềm vui nhỏ mỗi ngày', vi: 'Tưới cây bằng những niềm vui nhỏ mỗi ngày', en: 'Grow unique plants with daily happy moments', zh: '用小小快乐浇灌心灵' },
      purpose: {
        bi: 'Ghi lại những khoảnh khắc khiến bạn vui để tích giọt nước, kéo bình tưới nuôi lớn từng loài hoa độc bản 100%.',
        vi: 'Ghi lại những khoảnh khắc khiến bạn vui để tích giọt nước, kéo bình tưới nuôi lớn từng loài hoa độc bản 100%.',
        en: 'Capture little happy moments to earn water drops, drag the watering can, and bloom 100% unique hand-drawn plants.'
      },
      features: {
        bi: ['Kéo bình tưới nước tương tác & hiệu ứng nở hoa', 'Mỗi cây trồng ra đều độc bản 100% về dáng, lá & màu', 'Sổ tay thực vật Know Your Garden & Vườn kỷ niệm'],
        vi: ['Kéo bình tưới nước tương tác & hiệu ứng nở hoa', 'Mỗi cây trồng ra đều độc bản 100% về dáng, lá & màu', 'Sổ tay thực vật Know Your Garden & Vườn kỷ niệm'],
        en: ['Interactive drag-to-water ritual', '100% procedural unique botanical illustrations', 'Know Your Garden encyclopedia & My Garden gallery']
      },
      keywords: ['cây', 'hoa', 'tâm hồn', 'vui', 'hạnh phúc', 'biết ơn', 'chữa lành', 'soul', 'plant', 'garden', 'gratitude', 'happy', 'heal']
    },
    {
      id: 'read', label: 'All I Can Read', elId: 'cardRead', themeClass: 'theme-read', themeColor: '#F9F3E8', nudgeColor: '#F9F3E7', ink: '#2E2216',
      engine: 'collection',
      tagline: { bi: 'Lưu sách hay, đoạn thơ & trích dẫn tâm đắc', vi: 'Lưu sách hay, đoạn thơ & trích dẫn tâm đắc', en: 'Books, poetry & memorable quotes', zh: '书籍与摘录' },
      purpose: {
        bi: 'Cất giữ những cuốn sách đã đọc, câu quote ấn tượng và đoạn văn hay kèm trang sách, tác giả và ảnh bìa.',
        vi: 'Cất giữ những cuốn sách đã đọc, câu quote ấn tượng và đoạn văn hay kèm trang sách, tác giả và ảnh bìa.',
        en: 'Preserve books, literary passages, and favorite quotes with author, page notes, and elegant quote cards.'
      },
      features: {
        bi: ['Hiển thị bìa sách hoặc thẻ trích dẫn tinh tế', 'Phân loại Sách / Quote hay / Thơ / Tản văn', 'Xuất ảnh trích dẫn chia sẻ nhanh'],
        vi: ['Hiển thị bìa sách hoặc thẻ trích dẫn tinh tế', 'Phân loại Sách / Quote hay / Thơ / Tản văn', 'Xuất ảnh trích dẫn chia sẻ nhanh'],
        en: ['Automatic literary quote-card fallback tiles', 'Books, Quotes, Poetry & Essays categories', 'Instant shareable editorial cards']
      },
      keywords: ['sách', 'đọc sách', 'trích dẫn', 'quote', 'thơ', 'văn', 'book', 'read', 'poetry', 'literature']
    },
    {
      id: 'remember', label: 'All I Can Remember', elId: 'cardRemember', themeClass: 'theme-remember', themeColor: '#FAF0F4', nudgeColor: '#FAF0F3', ink: '#2F1A24',
      engine: 'collection',
      tagline: { bi: 'Hộp thời gian lưu ảnh kỷ niệm kiểu Polaroid', vi: 'Hộp thời gian lưu ảnh kỷ niệm kiểu Polaroid', en: 'Polaroid time capsule for cherished memories', zh: '拍立得回忆胶囊' },
      purpose: {
        bi: 'Chụp hoặc lưu những bức ảnh đáng nhớ trong khung Polaroid kèm ngày giờ và vài dòng cảm xúc nhỏ.',
        vi: 'Chụp hoặc lưu những bức ảnh đáng nhớ trong khung Polaroid kèm ngày giờ và vài dòng cảm xúc nhỏ.',
        en: 'Frame meaningful life moments as Polaroid snapshots with timestamps and heartfelt notes.'
      },
      features: {
        bi: ['Lưới ảnh khung Polaroid hoài niệm', 'Chụp ảnh nhanh & tự gắn ngày giờ hiện tại', 'Mở ngẫu nhiên kỷ niệm qua Time Capsule'],
        vi: ['Lưới ảnh khung Polaroid hoài niệm', 'Chụp ảnh nhanh & tự gắn ngày giờ hiện tại', 'Mở ngẫu nhiên kỷ niệm qua Time Capsule'],
        en: ['Minimal Polaroid gallery aesthetic', 'Quick camera capture with automatic timestamps', 'Revisit random memories via Time Capsule']
      },
      keywords: ['kỷ niệm', 'ảnh', 'nhật ký', 'du lịch', 'polaroid', 'memory', 'remember', 'photo', 'diary', 'capsule']
    },
    {
      id: 'think', label: 'All I Can Think', elId: 'cardThink', themeClass: 'theme-think', themeColor: '#F2F4F8', nudgeColor: '#F2F4F7', ink: '#1E2430',
      engine: 'notes',
      tagline: { bi: 'Ghi chú nhanh mọi ý tưởng chợt lóe lên', vi: 'Ghi chú nhanh mọi ý tưởng chợt lóe lên', en: 'Frictionless quick thought capture', zh: '随手灵感笔记' },
      purpose: {
        bi: 'Không gian thoáng nhẹ để thả nhanh suy nghĩ, ý tưởng bất chợt bằng phím hoặc giọng nói trước khi chúng trôi đi.',
        vi: 'Không gian thoáng nhẹ để thả nhanh suy nghĩ, ý tưởng bất chợt bằng phím hoặc giọng nói trước khi chúng trôi đi.',
        en: 'A quiet scratchpad to capture fleeting ideas and reflections by typing or voice before they slip away.'
      },
      features: {
        bi: ['Ghi nhanh 1 chạm & nhập giọng nói rảnh tay', 'Tự lưu mốc thời gian rõ ràng cho từng suy nghĩ', 'Xem toàn bộ dạng lưới All My Thoughts kèm tìm kiếm'],
        vi: ['Ghi nhanh 1 chạm & nhập giọng nói rảnh tay', 'Tự lưu mốc thời gian rõ ràng cho từng suy nghĩ', 'Xem toàn bộ dạng lưới All My Thoughts kèm tìm kiếm'],
        en: ['One-tap capture with voice dictation', 'Automatic timestamping for every note', 'Searchable gallery view of all thoughts']
      },
      keywords: ['suy nghĩ', 'ý tưởng', 'ghi chú', 'note', 'nháp', 'think', 'idea', 'brainstorm', 'journal', 'memo']
    },
    {
      id: 'garden', label: 'little reminder', elId: 'cardGarden', themeClass: 'theme-garden', themeColor: '#EAF3F0', nudgeColor: '#EAF3EF', ink: '#182B27',
      engine: 'scheduler',
      tagline: { bi: 'Những lời nhắc dịu dàng theo nhịp sinh hoạt', vi: 'Những lời nhắc dịu dàng theo nhịp sinh hoạt', en: 'Gentle recurring self-reminders', zh: '温柔的日常小提醒' },
      purpose: {
        bi: 'Đặt lịch nhắc bản thân uống nước, nghỉ ngơi hay làm điều nhỏ bé theo giờ, hàng ngày, hàng tuần hoặc hàng năm.',
        vi: 'Đặt lịch nhắc bản thân uống nước, nghỉ ngơi hay làm điều nhỏ bé theo giờ, hàng ngày, hàng tuần hoặc hàng năm.',
        en: 'Schedule gentle reminders by hour, day, weekday, month, or year with custom advance alerts.'
      },
      features: {
        bi: ['8 chế độ lặp linh hoạt + nhắc trước nhiều mốc', 'Kéo thả đổi thứ tự trong cùng nhóm lặp', 'Bật/tắt 1 chạm & gửi thông báo điện thoại'],
        vi: ['8 chế độ lặp linh hoạt + nhắc trước nhiều mốc', 'Kéo thả đổi thứ tự trong cùng nhóm lặp', 'Bật/tắt 1 chạm & gửi thông báo điện thoại'],
        en: ['8 repeat cycles plus advance notice alerts', 'Hold-and-drag reorder within each category', 'One-tap toggle & phone notifications']
      },
      keywords: ['nhắc', 'nhắc nhở', 'báo thức', 'lịch hẹn', 'uống nước', 'reminder', 'alert', 'habit', 'routine', 'notify']
    },
    {
      id: 'define', label: 'know your definition', elId: 'cardDefine', themeClass: 'theme-define', themeColor: '#F0EAD6', nudgeColor: '#F0EAD5', ink: '#231F1A',
      engine: 'lexicon',
      tagline: { bi: 'Từ điển sống lưu những định nghĩa của riêng bạn', vi: 'Từ điển sống lưu những định nghĩa của riêng bạn', en: 'Personal lexicon & hourly wisdom reminder', zh: '个人定义词典' },
      purpose: {
        bi: 'Viết lại cách bạn định nghĩa cuộc sống, tình yêu hay giá trị cốt lõi — tự động xoay vòng nhắc lại mỗi 1 giờ.',
        vi: 'Viết lại cách bạn định nghĩa cuộc sống, tình yêu hay giá trị cốt lõi — tự động xoay vòng nhắc lại mỗi 1 giờ.',
        en: 'Write and collect your own definitions of concepts that matter, randomly resurfacing one every hour.'
      },
      features: {
        bi: ['Gợi nhắc ngẫu nhiên mỗi 1 tiếng ở đầu thẻ', 'Chọn màu pastel bằng Hold & Drag tinh tế', 'Sao chép nhanh & xuất ảnh trích dẫn chuẩn 4:5'],
        vi: ['Gợi nhắc ngẫu nhiên mỗi 1 tiếng ở đầu thẻ', 'Chọn màu pastel bằng Hold & Drag tinh tế', 'Sao chép nhanh & xuất ảnh trích dẫn chuẩn 4:5'],
        en: ['Hourly randomized highlight reminder', 'Hold-and-drag pastel color swatch picker', 'One-tap copy & 4:5 editorial image share']
      },
      keywords: ['định nghĩa', 'triết lý', 'từ điển', 'câu nói', 'tác giả', 'define', 'definition', 'quote', 'philosophy', 'meaning', 'love']
    }
  ];

  const ALL_CARDS = BASE_CARDS;
  const CARD_REGISTRY = new Map(ALL_CARDS.map((c) => [c.id, c]));
  function getCardDef(cardId) { return CARD_REGISTRY.get(cardId) || null; }

  function getCardLocalizedField(card, field) {
    if (!card || !card[field]) return '';
    const lang = state?.lang || 'bi';
    const v = card[field];
    if (typeof v === 'string') return v;
    return v[lang] || v.bi || v.en || v.vi || '';
  }

  /* ==================== VINYL SKIN PRESET CATALOG (NO USER IMAGE UPLOAD) ==================== */
  const DECK_SKINS = [
    {
      id: 'ivory-edition',
      name: { bi: 'Ivory Edition', vi: 'Giấy Ngà', en: 'Ivory Edition', zh: '象牙白' },
      bg: '#F4EFE4',
      surface: '#EAE2D2',
      ink: '#231F1A',
      muted: 'rgba(35, 31, 26, 0.52)',
      accent: '#C85A45',
      border: 'rgba(35, 31, 26, 0.13)',
      disc: '#231F1A',
      discInner: '#C85A45',
      layout: 'editorial'
    },
    {
      id: 'obsidian-press',
      name: { bi: 'Obsidian Press', vi: 'Đĩa Than Đen', en: 'Obsidian Press', zh: '黑胶唱片' },
      bg: '#18181B',
      surface: '#25252A',
      ink: '#F7F4EC',
      muted: 'rgba(247, 244, 236, 0.54)',
      accent: '#E2B354',
      border: 'rgba(255, 255, 255, 0.12)',
      disc: '#0C0C0E',
      discInner: '#E2B354',
      layout: 'vinyl'
    },
    {
      id: 'sage-botanical',
      name: { bi: 'Botanical Sleeve', vi: 'Xanh Thảo Mộc', en: 'Botanical Sleeve', zh: '森系草木' },
      bg: '#E8F0E2',
      surface: '#DAE6D1',
      ink: '#1E2F1C',
      muted: 'rgba(30, 47, 28, 0.52)',
      accent: '#4A8849',
      border: 'rgba(30, 47, 28, 0.13)',
      disc: '#22331F',
      discInner: '#70A868',
      layout: 'framed'
    },
    {
      id: 'amber-sunset',
      name: { bi: 'Warm Amber', vi: 'Hổ Phách Ấm', en: 'Warm Amber', zh: '暖阳琥珀' },
      bg: '#F7E9C8',
      surface: '#EFE0B6',
      ink: '#2B200E',
      muted: 'rgba(43, 32, 14, 0.52)',
      accent: '#BE6C28',
      border: 'rgba(43, 32, 14, 0.14)',
      disc: '#2D2110',
      discInner: '#DF8B3B',
      layout: 'stripe'
    },
    {
      id: 'lavender-mist',
      name: { bi: 'Lavender Mist', vi: 'Sương Oải Hương', en: 'Lavender Mist', zh: '薰衣草雾' },
      bg: '#EFEAFA',
      surface: '#E3DBF6',
      ink: '#231938',
      muted: 'rgba(35, 25, 56, 0.52)',
      accent: '#7A59DF',
      border: 'rgba(35, 25, 56, 0.12)',
      disc: '#271C40',
      discInner: '#9D82F0',
      layout: 'minimal'
    },
    {
      id: 'cobalt-mono',
      name: { bi: 'Cobalt Mono', vi: 'Xanh Cô-ban', en: 'Cobalt Mono', zh: '钴蓝单色' },
      bg: '#1D3152',
      surface: '#284068',
      ink: '#F4F7FC',
      muted: 'rgba(244, 247, 252, 0.56)',
      accent: '#75BAF2',
      border: 'rgba(255, 255, 255, 0.14)',
      disc: '#101C30',
      discInner: '#75BAF2',
      layout: 'stripe'
    },
    {
      id: 'blush-velvet',
      name: { bi: 'Blush Velvet', vi: 'Hồng Phấn Nhung', en: 'Blush Velvet', zh: '柔雾玫瑰' },
      bg: '#FAEBF1',
      surface: '#F3DCE5',
      ink: '#311824',
      muted: 'rgba(49, 24, 36, 0.52)',
      accent: '#C45584',
      border: 'rgba(49, 24, 36, 0.12)',
      disc: '#331A26',
      discInner: '#DC75A0',
      layout: 'framed'
    },
    {
      id: 'slate-archive',
      name: { bi: 'Slate Archive', vi: 'Xám Lưu Trữ', en: 'Slate Archive', zh: '岩灰档案' },
      bg: '#E8EDF4',
      surface: '#DCE3EE',
      ink: '#1A2230',
      muted: 'rgba(26, 34, 48, 0.52)',
      accent: '#4C6287',
      border: 'rgba(26, 34, 48, 0.13)',
      disc: '#1B2332',
      discInner: '#6D85AD',
      layout: 'editorial'
    },
    // 5 Architectural Designer Vinyl Styles (V94)
    {
      id: 'tokyo-obi',
      name: { bi: 'Tokyo Obi', vi: 'Bìa Obi Nhật', en: 'Tokyo Obi', zh: '日系腰封' },
      bg: '#F5F1E8',
      surface: '#EAE3D4',
      ink: '#1E1A17',
      muted: 'rgba(30, 26, 23, 0.54)',
      accent: '#B83B2A',
      accent2: '#FAF6EE',
      border: 'rgba(30, 26, 23, 0.14)',
      disc: '#1B1917',
      discInner: '#B83B2A',
      layout: 'obi',
      isDesigner: true
    },
    {
      id: 'diecut-center',
      name: { bi: 'Die-Cut 7"', vi: 'Khoét Tròn 7"', en: 'Die-Cut 7"', zh: '镂空黑胶' },
      bg: '#23211E',
      surface: '#322F2A',
      ink: '#F4EFE6',
      muted: 'rgba(244, 239, 230, 0.56)',
      accent: '#DF8B49',
      accent2: '#111113',
      border: 'rgba(255, 255, 255, 0.13)',
      disc: '#111113',
      discInner: '#DF8B49',
      layout: 'diecut',
      isDesigner: true
    },
    {
      id: 'swiss-grid',
      name: { bi: 'Swiss Grid', vi: 'Lưới Thụy Sĩ', en: 'Swiss Grid', zh: '瑞士网格' },
      bg: '#F7F7F4',
      surface: '#EBEBE4',
      ink: '#121214',
      muted: 'rgba(18, 18, 20, 0.50)',
      accent: '#2353D0',
      accent2: '#121214',
      border: 'rgba(18, 18, 20, 0.16)',
      disc: '#121214',
      discInner: '#2353D0',
      layout: 'swiss',
      isDesigner: true
    },
    {
      id: 'bauhaus-duo',
      name: { bi: 'Bauhaus Duo', vi: 'Hình Học Bauhaus', en: 'Bauhaus Duo', zh: '包豪斯几何' },
      bg: '#F3E8D4',
      surface: '#E6D6BC',
      ink: '#171C1B',
      muted: 'rgba(23, 28, 27, 0.54)',
      accent: '#1C5B52',
      accent2: '#D99A2E',
      border: 'rgba(23, 28, 27, 0.14)',
      disc: '#171C1B',
      discInner: '#D99A2E',
      layout: 'bauhaus',
      isDesigner: true
    },
    {
      id: 'kraft-foil',
      name: { bi: 'Kraft Foil', vi: 'Kraft Ép Kim', en: 'Kraft Foil', zh: '牛皮纸烫金' },
      bg: '#CBB392',
      surface: '#BDA27E',
      ink: '#2C2014',
      muted: 'rgba(44, 32, 20, 0.58)',
      accent: '#FFF2CE',
      accent2: '#9E7843',
      border: 'rgba(44, 32, 20, 0.22)',
      disc: '#2C2014',
      discInner: '#E5C67E',
      layout: 'kraft',
      isDesigner: true
    }
  ];

  function getDeckSkin(skinId) {
    return DECK_SKINS.find((s) => s.id === skinId) || DECK_SKINS[0];
  }

  /* ==================== MODULAR 3-AXIS DECK STYLE STUDIO (COLOR × PATTERN × TITLE FONT) ==================== */
  const DECK_COLOR_PALETTES = [
    { id: 'ivory',     name: { bi: 'Giấy Ngà',    vi: 'Giấy Ngà',    en: 'Ivory',      zh: '象牙白' }, bg: '#F4EFE4', surface: '#EAE2D2', ink: '#231F1A', muted: 'rgba(35, 31, 26, 0.52)',   accent: '#C85A45', accent2: '#D99A2E', border: 'rgba(35, 31, 26, 0.13)',   disc: '#231F1A', discInner: '#C85A45' },
    { id: 'obsidian',  name: { bi: 'Đen Mực',     vi: 'Đen Mực',     en: 'Obsidian',   zh: '曜石黑' }, bg: '#18181B', surface: '#25252A', ink: '#F7F4EC', muted: 'rgba(247, 244, 236, 0.56)', accent: '#E2B354', accent2: '#C85A45', border: 'rgba(255, 255, 255, 0.13)', disc: '#0C0C0E', discInner: '#E2B354' },
    { id: 'sand',      name: { bi: 'Cát Ấm',      vi: 'Cát Ấm',      en: 'Warm Sand',  zh: '暖砂色' }, bg: '#F3E8D4', surface: '#E6D6BC', ink: '#171C1B', muted: 'rgba(23, 28, 27, 0.54)',    accent: '#1C5B52', accent2: '#D99A2E', border: 'rgba(23, 28, 27, 0.14)',    disc: '#171C1B', discInner: '#D99A2E' },
    { id: 'sage',      name: { bi: 'Thảo Mộc',    vi: 'Thảo Mộc',    en: 'Sage',       zh: '草木绿' }, bg: '#E8F0E2', surface: '#DAE6D1', ink: '#1E2F1C', muted: 'rgba(30, 47, 28, 0.52)',    accent: '#4A8849', accent2: '#89B57A', border: 'rgba(30, 47, 28, 0.13)',    disc: '#22331F', discInner: '#70A868' },
    { id: 'vermilion', name: { bi: 'Đỏ Son',      vi: 'Đỏ Son',      en: 'Vermilion',  zh: '朱砂红' }, bg: '#F5F1E8', surface: '#EAE3D4', ink: '#1E1A17', muted: 'rgba(30, 26, 23, 0.54)',    accent: '#B83B2A', accent2: '#FAF6EE', border: 'rgba(30, 26, 23, 0.14)',    disc: '#1B1917', discInner: '#B83B2A' },
    { id: 'cobalt',    name: { bi: 'Cô-ban',      vi: 'Cô-ban',      en: 'Cobalt',     zh: '钴蓝色' }, bg: '#1D3152', surface: '#284068', ink: '#F4F7FC', muted: 'rgba(244, 247, 252, 0.56)', accent: '#75BAF2', accent2: '#E2B354', border: 'rgba(255, 255, 255, 0.14)', disc: '#101C30', discInner: '#75BAF2' },
    { id: 'gallery',   name: { bi: 'Trắng Sứ',    vi: 'Trắng Sứ',    en: 'Gallery',    zh: '画廊白' }, bg: '#F7F7F4', surface: '#EBEBE4', ink: '#121214', muted: 'rgba(18, 18, 20, 0.50)',    accent: '#2353D0', accent2: '#121214', border: 'rgba(18, 18, 20, 0.15)',    disc: '#121214', discInner: '#2353D0' },
    { id: 'amber',     name: { bi: 'Hổ Phách',    vi: 'Hổ Phách',    en: 'Amber',      zh: '琥珀金' }, bg: '#F7E9C8', surface: '#EFE0B6', ink: '#2B200E', muted: 'rgba(43, 32, 14, 0.52)',    accent: '#BE6C28', accent2: '#E09A42', border: 'rgba(43, 32, 14, 0.14)',    disc: '#2D2110', discInner: '#DF8B3B' },
    { id: 'lavender',  name: { bi: 'Oải Hương',   vi: 'Oải Hương',   en: 'Lavender',   zh: '薰衣草' }, bg: '#EFEAFA', surface: '#E3DBF6', ink: '#231938', muted: 'rgba(35, 25, 56, 0.52)',    accent: '#7A59DF', accent2: '#B59CF0', border: 'rgba(35, 25, 56, 0.12)',    disc: '#271C40', discInner: '#9D82F0' },
    { id: 'blush',     name: { bi: 'Hồng Phấn',   vi: 'Hồng Phấn',   en: 'Blush',      zh: '柔雾粉' }, bg: '#FAEBF1', surface: '#F3DCE5', ink: '#311824', muted: 'rgba(49, 24, 36, 0.52)',    accent: '#C45584', accent2: '#E594B4', border: 'rgba(49, 24, 36, 0.12)',    disc: '#331A26', discInner: '#DC75A0' },
    { id: 'kraft',     name: { bi: 'Kraft',       vi: 'Kraft',       en: 'Kraft',      zh: '牛皮纸' }, bg: '#CBB392', surface: '#BDA27E', ink: '#2C2014', muted: 'rgba(44, 32, 20, 0.58)',    accent: '#FFF2CE', accent2: '#9E7843', border: 'rgba(44, 32, 20, 0.22)',    disc: '#2C2014', discInner: '#E5C67E' },
    { id: 'slate',     name: { bi: 'Xám Đá',      vi: 'Xám Đá',      en: 'Slate',      zh: '岩灰色' }, bg: '#E8EDF4', surface: '#DCE3EE', ink: '#1A2230', muted: 'rgba(26, 34, 48, 0.52)',    accent: '#4C6287', accent2: '#89A1C7', border: 'rgba(26, 34, 48, 0.13)',    disc: '#1B2332', discInner: '#6D85AD' }
  ];

  const DECK_PATTERNS = [
    { id: 'minimal',  name: { bi: 'Trơn',          vi: 'Trơn',          en: 'Plain',       zh: '纯色' } },
    { id: 'bauhaus',  name: { bi: 'Bauhaus',       vi: 'Bauhaus',       en: 'Bauhaus',     zh: '包豪斯' } },
    { id: 'obi',      name: { bi: 'Dải Obi',       vi: 'Dải Obi',       en: 'Obi Strip',   zh: '日系腰封' } },
    { id: 'swiss',    name: { bi: 'Lưới Thụy Sĩ',  vi: 'Lưới Thụy Sĩ',  en: 'Swiss Grid',  zh: '瑞士网格' } },
    { id: 'stripe',   name: { bi: 'Dải Ngang',     vi: 'Dải Ngang',     en: 'Horizon',     zh: '横纹' } },
    { id: 'kraft',    name: { bi: 'Khung Kép',     vi: 'Khung Kép',     en: 'Double Seal', zh: '双框印记' } },
    { id: 'diagonal', name: { bi: 'Cắt Chéo',      vi: 'Cắt Chéo',      en: 'Diagonal',    zh: '斜切面' } },
    { id: 'framed',   name: { bi: 'Viền Mảnh',     vi: 'Viền Mảnh',     en: 'Hairline',    zh: '细框' } }
  ];

  const DECK_FONTS = [
    { id: 'mono',    name: { bi: 'Mono',      vi: 'Mono',      en: 'Mono',      zh: '等宽体' }, css: 'ui-monospace, "SF Mono", Menlo, Monaco, Consolas, monospace', canvas: 'ui-monospace, "SF Mono", Menlo, Monaco, Consolas, monospace', weight: '700' },
    { id: 'serif',   name: { bi: 'Editorial', vi: 'Editorial', en: 'Editorial', zh: '杂志衬线' }, css: '"Playfair Display", Georgia, "Times New Roman", serif',       canvas: '"Playfair Display", Georgia, serif',                         weight: '700' },
    { id: 'sans',    name: { bi: 'Modern',    vi: 'Modern',    en: 'Modern',    zh: '现代无衬' }, css: '-apple-system, BlinkMacSystemFont, "SF Pro Display", "Helvetica Neue", sans-serif', canvas: '-apple-system, "Helvetica Neue", Arial, sans-serif', weight: '700' },
    { id: 'display', name: { bi: 'Poster',    vi: 'Poster',    en: 'Poster',    zh: '海报粗体' }, css: '"Anton", Impact, "Arial Narrow", sans-serif',                 canvas: '"Anton", Impact, sans-serif',                                weight: '400' },
    { id: 'book',    name: { bi: 'Classic',   vi: 'Classic',   en: 'Classic',   zh: '典雅书体' }, css: '"Cormorant Garamond", "Iowan Old Style", Palatino, Georgia, serif', canvas: '"Cormorant Garamond", Georgia, serif',                 weight: '700' }
  ];

  const LEGACY_SKIN_COLOR_MAP = {
    'ivory-edition': 'ivory',
    'obsidian-press': 'obsidian',
    'sage-botanical': 'sage',
    'amber-sunset': 'amber',
    'lavender-mist': 'lavender',
    'cobalt-mono': 'cobalt',
    'blush-velvet': 'blush',
    'slate-archive': 'slate',
    'tokyo-obi': 'vermilion',
    'diecut-center': 'obsidian',
    'swiss-grid': 'gallery',
    'bauhaus-duo': 'sand',
    'kraft-foil': 'kraft'
  };

  function getDeckColorPalette(colorId, fallbackSkinId = 'ivory-edition') {
    if (colorId) {
      const hit = DECK_COLOR_PALETTES.find((p) => p.id === colorId);
      if (hit) return hit;
    }
    const mappedId = LEGACY_SKIN_COLOR_MAP[fallbackSkinId] || 'ivory';
    return DECK_COLOR_PALETTES.find((p) => p.id === mappedId) || DECK_COLOR_PALETTES[0];
  }

  function getDeckPatternId(patternId, fallbackSkinId = 'ivory-edition') {
    if (patternId && DECK_PATTERNS.some((p) => p.id === patternId)) return patternId;
    const sk = getDeckSkin(fallbackSkinId);
    const l = sk?.layout || 'minimal';
    if (DECK_PATTERNS.some((p) => p.id === l)) return l;
    return 'minimal';
  }

  function getDeckFontDef(fontId) {
    return DECK_FONTS.find((f) => f.id === fontId) || DECK_FONTS[0];
  }

  function resolveDeckStyle(deck) {
    const pal = getDeckColorPalette(deck?.colorId, deck?.skinId);
    const patternId = getDeckPatternId(deck?.patternId, deck?.skinId);
    const fontDef = getDeckFontDef(deck?.fontId);
    return {
      ...pal,
      colorId: pal.id,
      patternId,
      layout: patternId,
      fontId: fontDef.id,
      fontDef
    };
  }

  /* ==================== RECOMMEND DECKS ==================== */
  const RECOMMEND_DECKS = [
    {
      id: 'rec_qol',
      name: 'Quality of Life Deck',
      subtitle: { bi: 'Nhịp sống cân bằng mỗi ngày', vi: 'Nhịp sống cân bằng mỗi ngày', en: 'Balanced daily essentials', zh: '日常品质生活' },
      description: {
        bi: 'Cân bằng nhịp sống hằng ngày với To-do, Budget, Water My Soul, All I Can Eat và little reminder — quản lý công việc, chi tiêu, bữa ăn, lời nhắc dịu dàng và nuôi dưỡng tâm hồn.',
        vi: 'Cân bằng nhịp sống hằng ngày với Việc cần làm, Ngân sách, Tưới mát tâm hồn, Hôm nay ăn gì và nhắc nhở nhỏ — gom gọn công việc, chi tiêu, bữa ăn và sự bình an mỗi ngày.',
        en: 'Balance your everyday rhythm with To-do, Budget, Water My Soul, All I Can Eat & little reminder — tasks, spending, meals, gentle alerts, and self-care.',
        zh: '用待办、预算、滋养心灵、美食和小提醒，轻松平衡每一天的生活节奏。'
      },
      skinId: 'sage-botanical',
      cardIds: ['todo', 'budget', 'soul', 'eat', 'garden'],
      isRecommend: true
    },
    {
      id: 'rec_collector',
      name: 'Collector Deck',
      subtitle: { bi: 'Ăn, uống, xem & nghe chọn lọc', vi: 'Ăn, uống, xem & nghe chọn lọc', en: 'Curated tastes & media', zh: '品味收藏家' },
      description: {
        bi: 'Tủ sưu tập cá nhân gồm All I Can Eat, Drink, Watch và Listen — lưu giữ mọi quán ngon, cà phê chill, phim hay và đĩa nhạc tâm đắc kèm vòng quay chọn nhanh.',
        vi: 'Tủ sưu tập cá nhân cho những tín đồ thích lưu giữ quán ăn ngon, cà phê chill, phim hay và âm nhạc yêu thích kèm vòng quay quyết định nhanh.',
        en: 'A curated archive uniting All I Can Eat, Drink, Watch & Listen — save favorite restaurants, cafes, films, and albums with instant randomizers.',
        zh: '专为收藏爱好者打造：吃、喝、看、听四大清单齐聚一堂。'
      },
      skinId: 'amber-sunset',
      cardIds: ['eat', 'drink', 'watch', 'listen'],
      isRecommend: true
    },
    {
      id: 'rec_dreamer',
      name: 'Dreamer Deck',
      subtitle: { bi: 'Tâm hồn, suy nghĩ & ký ức', vi: 'Tâm hồn, suy nghĩ & ký ức', en: 'Soul, thoughts & memories', zh: '造梦者清单' },
      description: {
        bi: 'Không gian tĩnh lặng cho người mộng mơ với Water My Soul, All I Can Think và All I Can Remember — nuôi cây cảm xúc, thả nhanh ý tưởng và lưu lại ảnh Polaroid kỷ niệm.',
        vi: 'Không gian tĩnh lặng cho người mộng mơ — tưới mát tâm hồn, ghi nhanh mọi suy nghĩ bất chợt và cất giữ từng bức ảnh kỷ niệm.',
        en: 'A quiet sanctuary uniting Water My Soul, All I Can Think & All I Can Remember — nurture happy moments, capture fleeting ideas, and keep Polaroid memories.',
        zh: '给造梦者的安静空间：浇灌心灵、捕捉灵感并珍藏拍立得回忆。'
      },
      skinId: 'lavender-mist',
      cardIds: ['soul', 'think', 'remember'],
      isRecommend: true
    }
  ];

  function sanitizeDeckCardIds(rawIds) {
    if (!Array.isArray(rawIds)) return [];
    const seen = new Set();
    const clean = [];
    rawIds.forEach((id) => {
      const k = String(id || '').trim();
      if (CARD_REGISTRY.has(k) && !seen.has(k)) {
        seen.add(k);
        clean.push(k);
      }
    });
    return clean;
  }

  function loadLegacyCardOrderIds() {
    try {
      const raw = localStorage.getItem(CARD_ORDER_KEY);
      if (!raw) return ALL_CARDS.map((c) => c.id);
      const ids = JSON.parse(raw);
      if (!Array.isArray(ids)) return ALL_CARDS.map((c) => c.id);
      const out = sanitizeDeckCardIds(ids);
      ALL_CARDS.forEach((c) => { if (!out.includes(c.id)) out.push(c.id); });
      return out;
    } catch {
      return ALL_CARDS.map((c) => c.id);
    }
  }

  function buildDefaultOriginalDeck() {
    return {
      id: 'deck_original',
      name: "Lam's Original",
      skinId: 'ivory-edition',
      cardIds: loadLegacyCardOrderIds(),
      isOriginal: true,
      createdAt: new Date().toISOString()
    };
  }

  function normalizeUserDecks(raw) {
    const out = [];
    const seen = new Set();
    if (Array.isArray(raw)) {
      raw.forEach((d) => {
        if (!d || typeof d !== 'object') return;
        const id = String(d.id || `dk_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`);
        if (seen.has(id)) return;
        seen.add(id);
        const cardIds = sanitizeDeckCardIds(d.cardIds);
        if (cardIds.length === 0) return;
        out.push({
          id,
          name: String(d.name || 'My Deck').trim() || 'My Deck',
          skinId: DECK_SKINS.some((s) => s.id === d.skinId) ? d.skinId : 'ivory-edition',
          colorId: DECK_COLOR_PALETTES.some((c) => c.id === d.colorId) ? d.colorId : undefined,
          patternId: DECK_PATTERNS.some((p) => p.id === d.patternId) ? d.patternId : undefined,
          fontId: DECK_FONTS.some((f) => f.id === d.fontId) ? d.fontId : undefined,
          sourceRecommendId: typeof d.sourceRecommendId === 'string' ? d.sourceRecommendId : undefined,
          cardIds,
          isOriginal: Boolean(d.isOriginal || id === 'deck_original'),
          createdAt: d.createdAt || new Date().toISOString()
        });
      });
    }
    if (out.length === 0) {
      out.push(buildDefaultOriginalDeck());
    }
    return out;
  }

  function loadUserDecks() {
    try {
      const raw = localStorage.getItem(DECKS_STORAGE_KEY);
      if (!raw) {
        const initial = [buildDefaultOriginalDeck()];
        localStorage.setItem(DECKS_STORAGE_KEY, JSON.stringify(initial));
        return initial;
      }
      const norm = normalizeUserDecks(JSON.parse(raw));
      return norm;
    } catch {
      return [buildDefaultOriginalDeck()];
    }
  }

  function saveUserDecks() {
    try { localStorage.setItem(DECKS_STORAGE_KEY, JSON.stringify(state.userDecks || [])); } catch {}
  }

  function loadActiveDeckId(userDecks) {
    try {
      const saved = localStorage.getItem(ACTIVE_DECK_KEY);
      if (saved) {
        if (userDecks.some((d) => d.id === saved) || RECOMMEND_DECKS.some((d) => d.id === saved)) {
          return saved;
        }
      }
    } catch {}
    return userDecks[0]?.id || 'deck_original';
  }

  function saveActiveDeckId() {
    try { localStorage.setItem(ACTIVE_DECK_KEY, state.activeDeckId || 'deck_original'); } catch {}
  }

  function hasSeenOnboarding() {
    try { return localStorage.getItem(ONBOARDING_SEEN_KEY) === '1'; } catch { return true; }
  }

  function markOnboardingSeen() {
    try { localStorage.setItem(ONBOARDING_SEEN_KEY, '1'); } catch {}
  }

  let CARDS = [...ALL_CARDS];

  function saveCardOrder() {
    try { localStorage.setItem(CARD_ORDER_KEY, JSON.stringify(CARDS.map((c) => c.id))); } catch {}
  }

  function loadPlaceCats() {
    const fallback = () => {
      const o = {};
      PLACE_KINDS.forEach((k) => { o[k] = [...DEFAULT_CATS_BY_KIND[k]]; });
      return o;
    };
    try {
      const raw = localStorage.getItem(PLACE_CATS_KEY);
      if (!raw) return fallback();
      const parsed = JSON.parse(raw);
      const out = {};
      PLACE_KINDS.forEach((k) => {
        if (parsed && Array.isArray(parsed[k])) {
          const clean = [];
          parsed[k].forEach((x) => {
            if (typeof x === 'string') {
              const t = x.trim();
              if (t && t.toLowerCase() !== UNKNOW_CAT.toLowerCase() && !clean.includes(t)) {
                clean.push(t);
              }
            }
          });
          out[k] = clean;
        } else {
          out[k] = [...DEFAULT_CATS_BY_KIND[k]];
        }
      });
      return out;
    } catch {
      return fallback();
    }
  }

  function savePlaceCats() {
    try { localStorage.setItem(PLACE_CATS_KEY, JSON.stringify(state.placeCats)); } catch {}
  }

  function loadLanguage() {
    try {
      const v = localStorage.getItem(LANG_STORAGE_KEY);
      return (v === 'vi' || v === 'en' || v === 'zh' || v === 'bi') ? v : 'bi';
    } catch { return 'bi'; }
  }

  function saveLanguage(lang) {
    try { localStorage.setItem(LANG_STORAGE_KEY, lang); } catch {}
  }

  const CARD_TITLES_I18N = {
    budget:   { bi: 'Budget',             vi: 'Ngân sách',        en: 'Budget',             zh: '预算' },
    todo:     { bi: 'To-do',              vi: 'Việc cần làm',     en: 'To-do',              zh: '待办事项' },
    eat:      { bi: 'All I Can Eat',      vi: 'Hôm nay ăn gì',    en: 'All I Can Eat',      zh: '今天吃什么' },
    drink:    { bi: 'All I Can Drink',    vi: 'Hôm nay uống gì',  en: 'All I Can Drink',    zh: '今天喝什么' },
    watch:    { bi: 'All I Can Watch',    vi: 'Phim muốn xem',    en: 'All I Can Watch',    zh: '想看的影视' },
    listen:   { bi: 'All I Can Listen',   vi: 'Nhạc muốn nghe',   en: 'All I Can Listen',   zh: '想听的音乐' },
    soul:     { bi: 'Water My Soul',      vi: 'Tưới mát tâm hồn', en: 'Water My Soul',      zh: '滋养心灵' },
    read:     { bi: 'All I Can Read',     vi: 'Sách & trích dẫn', en: 'All I Can Read',     zh: '阅读与摘录' },
    remember: { bi: 'All I Can Remember', vi: 'Lưu giữ kỷ niệm',  en: 'All I Can Remember', zh: '珍藏回忆' },
    think:    { bi: 'All I Can Think',    vi: 'Ghi chú suy nghĩ', en: 'All I Can Think',    zh: '随手笔记' },
    garden:   { bi: 'little reminder',    vi: 'nhắc nhở nhỏ',     en: 'little reminder',    zh: '小小提醒' },
    define:   { bi: 'know your definition', vi: 'định nghĩa của tôi', en: 'know your definition', zh: '我的定义本' }
  };

  function getCardLabel(cardId) {
    const entry = CARD_TITLES_I18N[cardId];
    if (!entry) return '';
    return entry[state?.lang || 'bi'] || entry.bi;
  }

  function getLanguageDisplayName(lang) {
    if (lang === 'vi') return 'Tiếng Việt';
    if (lang === 'en') return 'English';
    if (lang === 'zh') return '中文';
    return 'Bilingual';
  }

  // Exact UI dictionary: Bilingual ('bi') is the canonical baseline (returned untouched).
  // Keys are exact baseline strings; values are [Tiếng Việt, English, 中文].
  const I18N_EXACT = {
    // Card titles & modal headers
    'Budget': ['Ngân sách', 'Budget', '预算'],
    'To-do': ['Việc cần làm', 'To-do', '待办事项'],
    'All I Can Eat': ['Hôm nay ăn gì', 'All I Can Eat', '今天吃什么'],
    'All I Can Drink': ['Hôm nay uống gì', 'All I Can Drink', '今天喝什么'],
    'All I Can Watch': ['Phim muốn xem', 'All I Can Watch', '想看的影视'],
    'All I Can Listen': ['Nhạc muốn nghe', 'All I Can Listen', '想听的音乐'],
    'Water My Soul': ['Tưới mát tâm hồn', 'Water My Soul', '滋养心灵'],
    'All I Can Read': ['Sách & trích dẫn', 'All I Can Read', '阅读与摘录'],
    'All I Can Remember': ['Lưu giữ kỷ niệm', 'All I Can Remember', '珍藏回忆'],
    'All I Can Think': ['Ghi chú suy nghĩ', 'All I Can Think', '随手笔记'],
    'little reminder': ['nhắc nhở nhỏ', 'little reminder', '小小提醒'],
    'know your definition': ['định nghĩa của tôi', 'know your definition', '我的定义本'],
    'Hãy nhớ tưới nước cho Cây Hoa Tâm Hồn của bạn nhé': [
      'Hãy nhớ tưới nước cho Cây Hoa Tâm Hồn của bạn nhé',
      'Remember to water your Soul Flower',
      '别忘了给你的心灵之花浇浇水哦'
    ],
    'Khoảnh khắc': ['Khoảnh khắc', 'Moments', '回忆瞬间'],

    // Budget
    'Thêm budget': ['Thêm ngân sách', 'Add budget', '添加预算'],
    'Đồ ăn': ['Đồ ăn', 'Food', '餐饮'],
    'Xăng xe': ['Xăng xe', 'Fuel', '交通'],
    'Mua sắm': ['Mua sắm', 'Shopping', '购物'],
    'Khác': ['Khác', 'Other', '其他'],
    'Thêm quỹ': ['Thêm quỹ', 'Income', '收入'],
    'note': ['ghi chú', 'note', '备注'],
    'Reset': ['Đặt lại', 'Reset', '重置'],
    'đặt lại budget về 0': ['đặt lại ngân sách về 0', 'reset budget to 0', '将本月预算归零'],
    'Reset budget về 0?': ['Đặt lại ngân sách về 0?', 'Reset budget to 0?', '将本月预算归零？'],
    'lịch sử thu - chi vẫn được giữ lại': ['lịch sử thu - chi vẫn được giữ lại', 'transaction ledger will be kept', '收支明细仍会保留'],
    'Đã quay lại thao tác trước': ['Đã quay lại thao tác trước', 'Undid action', '已撤销上一步'],
    'Đã tiến tới thao tác sau': ['Đã tiến tới thao tác sau', 'Redid action', '已恢复下一步'],
    'Oblivion': ['Xóa sạch', 'Oblivion', '清空'],
    'toàn bộ data thu - chi tháng này sẽ bị xóa': ['toàn bộ dữ liệu thu - chi tháng này sẽ bị xóa', 'all income & expense entries this month will be deleted', '本月所有收支记录将被永久删除'],
    'Thống kê': ['Thống kê', 'Statistics', '统计'],
    'thu - chi theo tháng': ['thu - chi theo tháng', 'monthly income & expenses', '按月收支统计'],
    'Thu': ['Thu', 'Income', '收入'],
    'Chi': ['Chi', 'Expense', '支出'],
    'Chênh lệch': ['Chênh lệch', 'Net balance', '结余'],
    'Hạng mục chi': ['Hạng mục chi', 'Spending by category', '支出分类'],
    'chưa có dữ liệu': ['chưa có dữ liệu', 'no data yet', '暂无数据'],
    'Budget đã về 0': ['Ngân sách đã về 0', 'Budget reset to 0', '预算已归零'],

    // To-do
    'all': ['tất cả', 'all', '全部'],
    'work': ['công việc', 'work', '工作'],
    'personal': ['cá nhân', 'personal', '个人'],
    'overview': ['tổng quan', 'overview', '总览'],
    'Thiết bị chưa hỗ trợ nhập giọng nói trực tiếp — hãy dùng micro trên bàn phím': [
      'Thiết bị chưa hỗ trợ nhập giọng nói trực tiếp — hãy dùng micro trên bàn phím',
      'Direct voice input not supported — use the keyboard mic',
      '当前环境不支持直接语音输入，请使用键盘麦克风'
    ],
    'Chưa được cấp quyền micro': ['Chưa được cấp quyền micro', 'Microphone permission denied', '未授予麦克风权限'],
    'Lưu về thư viện ảnh': ['Lưu về thư viện ảnh', 'Save to Photo Library', '保存到相册'],
    'lưu về thư viện ảnh': ['lưu về thư viện ảnh', 'save to photos', '保存到相册'],
    'Tùy chọn ảnh': ['Tùy chọn ảnh', 'Photo options', '图片选项'],
    'Hủy': ['Hủy', 'Cancel', '取消'],
    'Đã tự động lưu ảnh về máy': ['Đã tự động lưu ảnh về máy', 'Photo saved to device', '已自动保存照片到设备'],
    'Đã lưu ảnh về máy': ['Đã lưu ảnh về máy', 'Saved photo to device', '已保存图片'],
    'Đang chuẩn bị ảnh...': ['Đang chuẩn bị ảnh...', 'Preparing photo...', '正在准备图片...'],
    'chọn ngày nhanh': ['chọn ngày nhanh', 'quick jump date', '快速跳至日期'],
    'nhắc trước': ['nhắc trước', 'remind early', '提前提醒'],
    'vẫn nhắc đúng giờ hẹn': ['vẫn nhắc đúng giờ hẹn', 'also reminds on time', '到点仍会提醒'],
    '1 tuần': ['1 tuần', '1 week', '1周'],
    '3 ngày': ['3 ngày', '3 days', '3天'],
    '1 ngày': ['1 ngày', '1 day', '1天'],
    '+ tùy chọn': ['+ tùy chọn', '+ custom', '+ 自定义'],
    'phút': ['phút', 'min', '分钟'],
    'giờ': ['giờ', 'hours', '小时'],
    'tuần': ['tuần', 'weeks', '周'],
    'Đã chuyển sang ngày kế tiếp': ['Đã chuyển sang ngày kế tiếp', 'Moved to next day', '已移至次日'],
    '→ work': ['→ công việc', '→ work', '→ 工作'],
    '→ personal': ['→ cá nhân', '→ personal', '→ 个人'],
    'add-step': ['thêm bước', 'add-step', '添加步骤'],
    'add-step...': ['thêm bước nhỏ...', 'add-step...', '添加小步骤...'],
    'Đã cập nhật to-do': ['Đã cập nhật việc cần làm', 'Updated to-do', '已更新待办'],
    'to-little': ['việc nhỏ', 'to-little', '小步骤'],
    'to-little...': ['thêm công đoạn nhỏ...', 'to-little...', '添加小步骤...'],
    'prior': ['ưu tiên', 'prior', '优先'],
    'Đã ưu tiên lên đầu': ['Đã ưu tiên lên đầu', 'Prioritized to top', '已置顶优先'],
    'Đã bỏ ưu tiên': ['Đã bỏ ưu tiên', 'Priority removed', '已取消优先'],
    'Đã chuyển sang work': ['Đã chuyển sang công việc', 'Moved to work', '已移至工作'],
    'Đã chuyển sang personal': ['Đã chuyển sang cá nhân', 'Moved to personal', '已移至个人'],
    'to-do': ['việc cần làm', 'to-do', '待办事项'],
    'to-all': ['tất cả', 'to-all', '全部'],
    'to-did': ['đã xong', 'to-did', '已完成'],
    'to-did ×': ['đã xong ×', 'to-did ×', '已完成 ×'],
    'to-plan': ['lịch trình', 'to-plan', '日程计划'],
    'to-done': ['tiến độ', 'to-done', '完成统计'],
    'Your Achievement': ['Thành tích của bạn', 'Your Achievement', '你的成就'],
    'to-doing': ['đang làm', 'to-doing', '进行中'],
    'daily': ['hàng ngày', 'daily', '每日'],
    'to-morrow': ['ngày mai', 'to-morrow', '移至明天'],
    'bắt đầu (tùy chọn)': ['bắt đầu (tùy chọn)', 'start time (optional)', '开始时间（可选）'],
    'lịch ngày · tháng': ['lịch ngày · tháng', 'day & month calendar', '按日 · 按月日历'],
    'ngày · tuần · tháng': ['ngày · tuần · tháng', 'day · week · month', '日 · 周 · 月'],
    'tổng thành tích': ['tổng thành tích', 'total achievements', '累计成就'],
    'Ngày': ['Ngày', 'Day', '日'],
    'Tuần': ['Tuần', 'Week', '周'],
    'Tháng': ['Tháng', 'Month', '月'],
    'hôm nay': ['hôm nay', 'today', '今天'],
    'hôm qua': ['hôm qua', 'yesterday', '昨天'],
    'ngày mai': ['ngày mai', 'tomorrow', '明天'],
    '1 tuần trước': ['1 tuần qua', 'past 7 days', '近 7 天'],
    '1 tháng trước': ['1 tháng qua', 'past 30 days', '近 30 天'],
    '1 năm trước': ['1 năm qua', 'past year', '近一年'],
    'chưa có to-do cho ngày này': ['chưa có việc nào cho ngày này', 'no tasks scheduled for this day', '这一天暂无待办'],
    'T2': ['T2', 'Mon', '周一'],
    'T3': ['T3', 'Tue', '周二'],
    'T4': ['T4', 'Wed', '周三'],
    'T5': ['T5', 'Thu', '周四'],
    'T6': ['T6', 'Fri', '周五'],
    'T7': ['T7', 'Sat', '周六'],
    'CN': ['CN', 'Sun', '周日'],
    'Đã thêm to-do': ['Đã thêm việc mới', 'Task added', '已添加待办'],
    'Đã xóa to-do': ['Đã xóa việc', 'Task deleted', '已删除待办'],
    'Đã bật daily': ['Đã bật lặp hàng ngày', 'Daily repeat enabled', '已开启每日重复'],
    'Đã tắt daily': ['Đã tắt lặp hàng ngày', 'Daily repeat disabled', '已关闭每日重复'],
    'Đã chuyển sang ngày mai': ['Đã chuyển sang ngày mai', 'Moved to tomorrow', '已移至明天'],

    // All I Can ... Shared
    'My Collections': ['Bộ sưu tập', 'My Collections', '我的收藏'],
    'My Favorite': ['Yêu thích', 'My Favorite', '最爱'],
    'My Favorite ♥': ['Yêu thích ♥', 'My Favorite ♥', '最爱 ♥'],
    'Unknow': ['Chưa rõ', 'Unknown', '未分类'],
    'Tất cả': ['Tất cả', 'All', '全部'],
    'surprise me': ['chọn giúp tôi', 'surprise me', '帮我随机选'],
    'Help-me IDK what to eat': ['Hôm nay ăn gì ngẫu nhiên?', 'Help me — IDK what to eat', '随机选今天吃什么'],
    'Help-me IDK what to drink': ['Hôm nay uống gì ngẫu nhiên?', 'Help me — IDK what to drink', '随机选今天喝什么'],
    'Help-me IDK what to watch': ['Hôm nay xem phim gì?', 'Help me — IDK what to watch', '随机选一部想看的片'],
    'Help-me IDK what to listen': ['Hôm nay nghe nhạc gì?', 'Help me — IDK what to listen', '随机选一首想听的歌'],
    'Bốc quote ngẫu nhiên': ['Bốc trích dẫn ngẫu nhiên', 'Pick a random quote', '随机抽取一句摘录'],
    'Time Capsule': ['Hộp ký ức ngẫu nhiên', 'Time Capsule', '随机时光胶囊'],
    'Đã xóa gần đây': ['Đã xóa gần đây', 'Recently Deleted', '最近删除'],
    'trống': ['trống', 'empty', '空'],
    'chưa có mục nào đã xóa gần đây': ['chưa có mục nào đã xóa gần đây', 'no recently deleted items', '最近没有删除的项目'],
    'khôi phục': ['khôi phục', 'restore', '恢复'],
    'xóa hẳn': ['xóa hẳn', 'delete forever', '彻底删除'],
    'bấm lần nữa để xóa tất cả vĩnh viễn': ['bấm lần nữa để xóa tất cả vĩnh viễn', 'tap again to permanently delete all', '再次点击以永久清空全部'],
    'Đã chuyển vào đã xóa gần đây': ['Đã chuyển vào đã xóa gần đây', 'Moved to Recently Deleted', '已移至最近删除'],
    'Đã khôi phục': ['Đã khôi phục', 'Restored', '已恢复'],
    'Đã xóa vĩnh viễn': ['Đã xóa vĩnh viễn', 'Permanently deleted', '已永久删除'],
    'Đã dọn sạch thùng rác': ['Đã dọn sạch thùng rác', 'Trash emptied', '已清空回收站'],

    // Place forms, search, photos, categories
    'tên quán': ['tên quán', 'place name', '店名'],
    'địa chỉ': ['địa chỉ', 'address', '地址'],
    'giá': ['giá', 'price', '价格'],
    'tên phim': ['tên phim', 'movie / show title', '影片 / 剧集名称'],
    'nền tảng / nơi xem': ['nền tảng / nơi xem', 'platform / where to watch', '观看平台'],
    'năm / thời lượng': ['năm / thời lượng', 'year / runtime', '年份 / 时长'],
    'note / cảm nhận': ['ghi chú / cảm nhận', 'notes / review', '备注 / 观后感'],
    'tên bài hát / album': ['tên bài hát / album', 'song / album title', '歌曲 / 专辑名'],
    'nghệ sĩ / ca sĩ': ['nghệ sĩ / ca sĩ', 'artist', '歌手 / 艺人'],
    'album / năm': ['album / năm', 'album / year', '专辑 / 年份'],
    'note / mood': ['ghi chú / tâm trạng', 'notes / mood', '备注 / 心情'],
    'tên sách / tiêu đề': ['tên sách / tiêu đề', 'book / title', '书名 / 标题'],
    'tác giả / nguồn': ['tác giả / nguồn', 'author / source', '作者 / 出处'],
    'trang / năm (tùy chọn)': ['trang / năm (tùy chọn)', 'page / year (optional)', '页码 / 年份（可选）'],
    'trích dẫn / câu quote / đoạn thơ...': ['trích dẫn / câu hay / đoạn thơ...', 'quote / passage / poem...', '摘录 / 金句 / 诗句...'],
    'tên khoảnh khắc': ['tên khoảnh khắc', 'memory title', '回忆标题'],
    'địa điểm (tùy chọn)': ['địa điểm (tùy chọn)', 'location (optional)', '地点（可选）'],
    'ngày · giờ': ['ngày · giờ', 'date · time', '日期 · 时间'],
    'tìm phim / anime trên mạng...': ['tìm phim / anime trên mạng...', 'search movies / anime online...', '在线搜索电影 / 动漫...'],
    'tìm bài hát / album trên mạng...': ['tìm bài hát / album trên mạng...', 'search songs / albums online...', '在线搜索歌曲 / 专辑...'],
    'tìm': ['tìm', 'search', '搜索'],
    'đang tìm kiếm...': ['đang tìm kiếm...', 'searching...', '搜索中...'],
    'không tìm thấy kết quả': ['không tìm thấy kết quả', 'no results found', '未找到结果'],
    'không tìm thấy kết quả phù hợp': ['không tìm thấy kết quả phù hợp', 'no matching results', '未找到匹配项'],
    'tìm theo tên hoặc ghi chú...': ['tìm theo tên hoặc ghi chú...', 'search by name or note...', '按名称或备注搜索...'],
    'tải ảnh': ['tải ảnh', 'upload photo', '选择照片'],
    'chụp ảnh': ['chụp ảnh', 'take photo', '拍照'],
    'chụp ảnh nhanh': ['chụp ảnh nhanh', 'quick snap', '快速拍照'],
    'thumb': ['bìa', 'cover', '封面'],
    'ảnh bìa ✓': ['ảnh bìa ✓', 'cover ✓', '已设封面 ✓'],
    'đặt làm bìa': ['đặt làm bìa', 'set as cover', '设为封面'],
    'tùy chỉnh hạng mục': ['tùy chỉnh hạng mục', 'manage categories', '管理分类'],
    'chưa có hạng mục nào': ['chưa có hạng mục nào', 'no categories yet', '暂无分类'],
    'tên hạng mục mới...': ['tên hạng mục mới...', 'new category name...', '新分类名称...'],
    'thêm hạng mục mới...': ['thêm hạng mục mới...', 'add new category...', '添加新分类...'],
    'thêm': ['thêm', 'add', '添加'],
    'Hạng mục đã tồn tại': ['Hạng mục đã tồn tại', 'Category already exists', '该分类已存在'],
    'Đã đổi tên hạng mục': ['Đã đổi tên hạng mục', 'Category renamed', '分类已重命名'],
    'chưa có quán nào': ['chưa có quán nào', 'no places saved yet', '还没有收藏的店铺'],
    'chưa lưu quán nào': ['chưa lưu quán nào', 'no places saved yet', '还没有收藏的店铺'],
    'chưa có phim nào': ['chưa có phim nào', 'no movies saved yet', '还没有收藏的影视'],
    'chưa lưu phim nào': ['chưa lưu phim nào', 'no movies saved yet', '还没有收藏的影视'],
    'chưa có bài nhạc nào': ['chưa có bài nhạc nào', 'no music saved yet', '还没有收藏的音乐'],
    'chưa lưu bài nhạc nào': ['chưa lưu bài nhạc nào', 'no music saved yet', '还没有收藏的音乐'],
    'chưa có sách hay quote nào': ['chưa có sách hay trích dẫn nào', 'no books or quotes yet', '还没有书籍或摘录'],
    'chưa lưu sách hay quote nào': ['chưa lưu sách hay trích dẫn nào', 'no books or quotes yet', '还没有书籍或摘录'],
    'chưa lưu kỷ niệm nào': ['chưa lưu kỷ niệm nào', 'no memories saved yet', '还没有珍藏的回忆'],

    // Common actions & popups
    'Sửa': ['Sửa', 'Edit', '编辑'],
    'sửa': ['sửa', 'edit', '编辑'],
    'Xóa': ['Xóa', 'Delete', '删除'],
    'xóa': ['xóa', 'delete', '删除'],
    'đóng': ['đóng', 'close', '关闭'],
    'chia sẻ': ['chia sẻ', 'share', '分享'],
    'quay lại': ['quay lại', 'spin again', '再抽一次'],
    'câu khác': ['câu khác', 'another quote', '换一句'],
    'ký ức khác': ['ký ức khác', 'another memory', '换一段回忆'],
    'lưu': ['lưu', 'save', '保存'],
    'Đã lưu': ['Đã lưu', 'Saved', '已保存'],
    'Đã cập nhật': ['Đã cập nhật', 'Updated', '已更新'],
    'Đã xóa': ['Đã xóa', 'Deleted', '已删除'],
    'Đã đổi ảnh bìa': ['Đã đổi ảnh bìa', 'Cover photo updated', '封面已更换'],
    'Đang tạo thẻ ảnh...': ['Đang tạo thẻ ảnh...', 'Creating share card...', '正在生成分享卡片...'],
    'Đã lưu ảnh thẻ': ['Đã lưu ảnh thẻ', 'Share card saved', '分享卡片已保存'],
    'Không tạo được ảnh chia sẻ': ['Không tạo được ảnh chia sẻ', 'Could not create share card', '无法生成分享卡片'],
    'Gốc': ['Gốc', 'Original', '原图'],
    'giữ nguyên': ['giữ nguyên', 'keep original', '保留原图'],
    'Đã cắt ảnh': ['Đã cắt ảnh', 'Photo cropped', '已裁剪照片'],

    // Water My Soul
    'water your soul': ['tưới mát tâm hồn', 'water your soul', '滋养心灵'],
    'water your soul with little happy moments': ['tưới mát tâm hồn bằng những niềm vui nhỏ', 'water your soul with little happy moments', '用微小幸福滋养心灵'],
    'trồng chậu mới': ['trồng chậu mới', 'plant a new pot', '种一盆新植物'],
    'hôm nay có điều gì khiến bạn mỉm cười hoặc trân trọng...': ['hôm nay có điều gì khiến bạn mỉm cười hoặc trân trọng...', 'what made you smile or feel grateful today...', '今天有什么让你微笑或心怀感激的小事...'],
    'chỉnh sửa khoảnh khắc': ['chỉnh sửa khoảnh khắc', 'edit moment', '编辑瞬间'],
    'tùy chỉnh lại mốc thời gian, ghi chú và hình ảnh': ['tùy chỉnh lại mốc thời gian, ghi chú và hình ảnh', 'adjust date, note, and photos', '修改时间、文字记录与照片'],
    'ghi chú khoảnh khắc...': ['ghi chú khoảnh khắc...', 'moment note...', '记录这一刻...'],
    'My Garden': ['Khu vườn của tôi', 'My Garden', '我的花园'],
    '← My Garden': ['← Khu vườn của tôi', '← My Garden', '← 我的花园'],
    'Check on My Plant': ['Xem chậu cây hiện tại', 'Check on My Plant', '查看当前盆栽'],
    'Plant Gallery': ['Khu vườn của tôi', 'My Garden', '我的花园'],
    'Nhật ký chậu hiện tại': ['Xem chậu cây hiện tại', 'Check on My Plant', '查看当前盆栽'],
    'cây trong vườn': ['cây trong vườn', 'plants grown', '盆已成长'],
    'happy moments': ['khoảnh khắc vui', 'happy moments', '快乐瞬间'],
    'chưa có cây trưởng thành nào · hãy tiếp tục tưới cho chậu hiện tại nhé': ['chưa có cây trưởng thành nào · hãy tiếp tục tưới cho chậu hiện tại nhé', 'no grown plants yet · keep watering your current pot', '还没有长成的植物 · 继续给现在这盆浇水吧'],
    'chưa có khoảnh khắc nào tưới cho chậu này': ['chưa có khoảnh khắc nào tưới cho chậu này', 'no moments watered for this plant yet', '这盆植物还没有浇灌过快乐瞬间'],
    'Tiếp tục chăm sóc': ['Tiếp tục chăm sóc', 'Keep caring', '继续照料'],
    'tưới tiếp cây này': ['Tiếp tục chăm sóc', 'Keep caring', '继续照料'],
    'Chậu cây đã xóa': ['Chậu cây đã xóa', 'Deleted Plants', '已删除的植物'],
    'Khoảnh khắc đã xóa': ['Khoảnh khắc đã xóa', 'Deleted Moments', '已删除的瞬间'],
    'chưa có chậu cây nào đã xóa': ['chưa có chậu cây nào đã xóa', 'no deleted plants', '没有已删除的植物'],
    'chưa có khoảnh khắc nào đã xóa': ['chưa có khoảnh khắc nào đã xóa', 'no deleted moments', '没有已删除的瞬间'],
    'Chậu chưa đặt tên': ['Chậu chưa đặt tên', 'Unnamed plant', '未命名盆栽'],
    'Đã chuyển vào mục đã xóa': ['Đã chuyển vào mục đã xóa', 'Moved to deleted items', '已移至已删除'],
    'Hướng dẫn chăm sóc': ['Hướng dẫn chăm sóc', 'Care Guide', '养护指南'],
    'Cây hoa Tâm hồn': ['Cây hoa Tâm hồn', 'Soul Plant', '心灵之花'],
    'Hướng dẫn chăm sóc Cây hoa Tâm hồn': ['Hướng dẫn chăm sóc Cây hoa Tâm hồn', 'Soul Plant Care Guide', '心灵之花养护指南'],
    'Hướng dẫn về từng công cụ': ['Hướng dẫn về từng công cụ', 'Guide to each tool', '各项工具使用指南'],
    'Bắt đầu hướng dẫn?': ['Bắt đầu hướng dẫn?', 'Start the guide?', '开始引导教程？'],
    'Đang nuôi dưỡng': ['Đang nuôi dưỡng', 'Nurturing', '培育中'],
    'Skip': ['Bỏ qua', 'Skip', '跳过'],
    'Mỗi ngày đi qua đều có những khoảnh khắc nhỏ bé khiến bạn mỉm cười, thấy biết ơn hoặc nhẹ lòng hơn một chút — dù chỉ là một ly cà phê ngon, một lời khen bất ngờ, hay vài phút bình yên cuối ngày.': [
      'Mỗi ngày đi qua đều có những khoảnh khắc nhỏ bé khiến bạn mỉm cười, thấy biết ơn hoặc nhẹ lòng hơn một chút — dù chỉ là một ly cà phê ngon, một lời khen bất ngờ, hay vài phút bình yên cuối ngày.',
      'Every day holds tiny moments that make you smile, feel grateful, or breathe a little easier — even just a great cup of coffee, an unexpected compliment, or a few quiet minutes at dusk.',
      '每一天都藏着许多微小的瞬间，让你微笑、心怀感激或感到片刻轻盈——也许只是一杯好喝的咖啡、一句意外的夸赞，或是傍晚几分钟的宁静。'
    ],
    'Ở đây, mỗi niềm vui nhỏ bạn ghi lại sẽ hóa thành một giọt nước để tưới cho chậu cây của riêng mình. Chăm sóc cây hoa cũng chính là cách bạn dừng lại, lắng nghe và nuôi dưỡng tâm hồn mỗi ngày.': [
      'Ở đây, mỗi niềm vui nhỏ bạn ghi lại sẽ hóa thành một giọt nước để tưới cho chậu cây của riêng mình. Chăm sóc cây hoa cũng chính là cách bạn dừng lại, lắng nghe và nuôi dưỡng tâm hồn mỗi ngày.',
      'Here, each small joy you record becomes a drop of water for your own plant. Tending to it is a gentle way to pause, listen, and nourish your soul every day.',
      '在这里，你记下的每一份小确幸都会化作一滴水，用来浇灌属于你的盆栽。悉心照料它，也是你每天停下脚步、倾听并滋养心灵的方式。'
    ],
    'Khi đủ đầy khoảnh khắc, cây sẽ nở thành một dáng hoa độc nhất và lưu lại trong khu vườn của bạn — như một cuốn nhật ký dịu dàng về những điều tử tế đã từng ghé qua.': [
      'Khi đủ đầy khoảnh khắc, cây sẽ nở thành một dáng hoa độc nhất và lưu lại trong khu vườn của bạn — như một cuốn nhật ký dịu dàng về những điều tử tế đã từng ghé qua.',
      'When enough moments gather, your plant blooms into a one-of-a-kind flower and stays in your garden — a quiet journal of all the kind things that passed through your life.',
      '当快乐的瞬间慢慢汇聚，盆栽会绽放出独一无二的花朵，珍藏在你的花园里——就像一本温柔的日记，记录着所有曾到访过你生活的美好。'
    ],
    'Bấm để lưu lại khoảnh khắc của bạn, và chuyển hóa nó thành sự sống cho cây hoa.': [
      'Bấm để lưu lại khoảnh khắc của bạn, và chuyển hóa nó thành sự sống cho cây hoa.',
      'Tap to save your happy moment and turn it into life for your plant.',
      '点击记录你的快乐瞬间，将它化作盆栽生长的养分。'
    ],
    'Nhấn giữ và kéo bình nghiêng về phía chậu để tưới những giọt niềm vui bạn vừa tích góp.': [
      'Nhấn giữ và kéo bình nghiêng về phía chậu để tưới những giọt niềm vui bạn vừa tích góp.',
      'Press, hold, and drag the watering can toward the pot to pour the drops of joy you collected.',
      '长按并拖动水壶移向花盆，将你收集的快乐水滴浇灌给植物。'
    ],
    'Mỗi lần tưới, cây sẽ lớn thêm một chút. Khi niềm vui đủ đầy, cây tâm hồn sẽ trưởng thành và nở hoa': [
      'Mỗi lần tưới, cây sẽ lớn thêm một chút. Khi niềm vui đủ đầy, cây tâm hồn sẽ trưởng thành và nở hoa',
      'With each pour, your plant grows a little more. When joy overflows, your soul plant matures and blooms.',
      '每次浇水，植物都会长大一点。当喜悦满溢时，心灵之花便会成长并绽放。'
    ],
    'Mở My Garden để xem những cây hoa bạn đã nuôi dưỡng': [
      'Mở My Garden để xem những cây hoa bạn đã nuôi dưỡng',
      'Open My Garden to view the flowers you have nurtured.',
      '打开“我的花园”，查看你悉心培育过的花朵。'
    ],
    'xóa chậu cây': ['xóa chậu cây', 'delete plant', '删除盆栽'],
    'đặt tên': ['đặt tên', 'name', '命名'],
    'đặt tên chậu cây': ['đặt tên chậu cây', 'name this plant', '给盆栽起个名字'],
    'tên riêng hiển thị trong My Garden (để trống nếu muốn bỏ tên)': ['tên riêng hiển thị trong khu vườn (để trống nếu muốn bỏ tên)', 'custom name shown in My Garden (leave blank to clear)', '显示在我的花园中的专属名称（留空则清除）'],
    'nhập tên chậu cây...': ['nhập tên chậu cây...', 'enter a plant name...', '输入盆栽名称...'],
    'Xóa chậu cây này?': ['Xóa chậu cây này?', 'Delete this plant?', '删除这盆植物？'],
    'toàn bộ ghi chú, hình ảnh và dữ liệu của chậu sẽ bị xóa vĩnh viễn': ['toàn bộ ghi chú, hình ảnh và dữ liệu của chậu sẽ bị xóa vĩnh viễn', 'all notes, photos, and data for this plant will be permanently deleted', '该盆栽的所有记录、照片和数据将被永久删除'],
    'Xóa khoảnh khắc này?': ['Xóa khoảnh khắc này?', 'Delete this moment?', '删除这个瞬间？'],
    'ghi chú và hình ảnh của khoảnh khắc này sẽ bị xóa vĩnh viễn': ['ghi chú và hình ảnh của khoảnh khắc này sẽ bị xóa vĩnh viễn', 'the note and photos of this moment will be permanently deleted', '该瞬间的文字和照片将被永久删除'],
    '+1 vạch nước vào bình': ['+1 vạch nước vào bình', '+1 water added to can', '水壶 +1 格水'],
    'Bấm nút giọt nước để thêm khoảnh khắc trước nhé': ['Bấm nút giọt nước để thêm khoảnh khắc trước nhé', 'Tap the water drop to log a happy moment first', '请先点击水滴按钮记录一个快乐瞬间'],
    'Đã gieo chậu cây mới': ['Đã gieo chậu cây mới', 'Planted a new seed', '已种下新的种子'],
    'Đã cập nhật khoảnh khắc': ['Đã cập nhật khoảnh khắc', 'Moment updated', '已更新瞬间'],
    'Đã xóa khoảnh khắc': ['Đã xóa khoảnh khắc', 'Moment deleted', '已删除瞬间'],
    'Đã chuyển sang tưới tiếp cây này': ['Đã chuyển sang tưới tiếp cây này', 'Switched to watering this plant', '已切换为继续照料这盆'],
    'Đã lưu tên chậu cây': ['Đã lưu tên chậu cây', 'Plant name saved', '已保存盆栽名称'],
    'Đã bỏ tên chậu cây': ['Đã bỏ tên chậu cây', 'Plant name cleared', '已清除盆栽名称'],
    'Đã xóa chậu cây': ['Đã xóa chậu cây', 'Plant deleted', '已删除盆栽'],

    // All I Can Think
    'All My Thoughts': ['Tất cả suy nghĩ', 'All My Thoughts', '所有想法'],
    '← All My Thoughts': ['← Tất cả suy nghĩ', '← All My Thoughts', '← 所有想法'],
    'đang nghĩ gì lúc này...': ['đang nghĩ gì lúc này...', 'what is on your mind right now...', '此刻在想些什么...'],
    'tìm ghi chú...': ['tìm ghi chú...', 'search notes...', '搜索笔记...'],
    'tìm kiếm thẻ...': ['tìm kiếm thẻ...', 'search cards...', '搜索卡片...'],
    'không tìm thấy thẻ phù hợp': ['không tìm thấy thẻ phù hợp', 'no matching cards', '未找到匹配的卡片'],
    'chưa có ghi chú nào': ['chưa có ghi chú nào', 'no notes yet', '还没有笔记'],
    'không tìm thấy ghi chú phù hợp': ['không tìm thấy ghi chú phù hợp', 'no matching notes found', '未找到匹配的笔记'],
    'Ghi chú': ['Ghi chú', 'Notes', '笔记'],
    'Đã xóa ghi chú': ['Đã xóa ghi chú', 'Note deleted', '已删除笔记'],

    // the Soul Gardenin'
    'bật thông báo điện thoại': ['bật thông báo điện thoại', 'enable phone notifications', '开启手机通知'],
    'chưa có lời nhắc nào': ['chưa có lời nhắc nào', 'no reminders yet', '还没有提醒'],
    'không tìm thấy lời nhắc phù hợp': ['không tìm thấy lời nhắc phù hợp', 'no matching reminders', '未找到匹配的提醒'],
    'Toàn bộ lời nhắc': ['Toàn bộ lời nhắc', 'All Reminders', '全部提醒'],
    'tìm lời nhắc...': ['tìm lời nhắc...', 'search reminders...', '搜索提醒...'],
    'Theo hạng mục': ['Theo hạng mục', 'By category', '按分类'],
    'Sắp đến giờ': ['Sắp đến giờ', 'Upcoming', '即将提醒'],
    'Mới nhất': ['Mới nhất', 'Newest', '最新创建'],
    'lời nhắc cho bản thân...': ['lời nhắc cho bản thân...', 'write a reminder to yourself...', '写给自己的提醒...'],
    '1 lần': ['1 lần', 'once', '仅一次'],
    'theo giờ': ['theo giờ', 'hourly', '按小时'],
    'hàng ngày': ['hàng ngày', 'daily', '每天'],
    'mỗi thứ X': ['mỗi thứ X', 'every weekday', '每周某天'],
    'hàng tuần': ['hàng tuần', 'weekly', '每周'],
    'mỗi ngày X': ['mỗi ngày X', 'every day X', '每月某日'],
    'hàng tháng': ['hàng tháng', 'monthly', '每月'],
    'hàng năm': ['hàng năm', 'yearly', '每年'],
    'giờ nhắc': ['giờ nhắc', 'time', '提醒时间'],
    'ngày nhắc': ['ngày nhắc', 'date', '提醒日期'],
    'mỗi (giờ)': ['mỗi (giờ)', 'every (hours)', '间隔（小时）'],
    'mỗi (ngày)': ['mỗi (ngày)', 'every (days)', '间隔（天）'],
    'ngày trong tháng': ['ngày trong tháng', 'day of month', '每月日期'],
    'tháng': ['tháng', 'month', '月份'],
    'ngày': ['ngày', 'day', '日期'],
    'lịch iPhone': ['lịch iPhone', 'iPhone calendar', 'iPhone 日历'],
    'Thông báo điện thoại': ['Thông báo điện thoại', 'Phone notifications', '手机通知'],
    'đã bật ✓': ['đã bật ✓', 'enabled ✓', '已开启 ✓'],
    'bị chặn trong Cài đặt iPhone': ['bị chặn trong Cài đặt iPhone', 'blocked in iPhone Settings', '已在手机设置中被阻止'],
    'chưa bật · chạm để cấp quyền': ['chưa bật · chạm để cấp quyền', 'off · tap to allow', '未开启 · 点击授权'],
    'cần thêm ra Màn hình chính (iOS 16.4+)': ['cần thêm ra Màn hình chính (iOS 16.4+)', 'add to Home Screen first (iOS 16.4+)', '请先添加到主屏幕 (iOS 16.4+)'],
    'Thử gửi thông báo ngay': ['Thử gửi thông báo ngay', 'Send test notification', '立即发送测试通知'],
    'kiểm tra thông báo trên điện thoại': ['kiểm tra thông báo trên điện thoại', 'test alert on your phone', '测试手机通知弹窗'],
    'Xuất sang Lịch iPhone (.ics)': ['Xuất sang Lịch iPhone (.ics)', 'Export to iPhone Calendar (.ics)', '导出到 iPhone 日历 (.ics)'],
    'báo chuẩn cả khi tắt hẳn app': ['báo chuẩn cả khi tắt hẳn app', 'fires even when app is closed', '即使关闭应用也能准时提醒'],
    'Đã bật thông báo điện thoại': ['Đã bật thông báo điện thoại', 'Phone notifications enabled', '已开启手机通知'],
    'Trình duyệt chưa hỗ trợ thông báo — hãy ghim ra Màn hình chính': ['Trình duyệt chưa hỗ trợ thông báo — hãy ghim ra Màn hình chính', 'Notifications require Home Screen PWA (iOS 16.4+)', '请先添加到主屏幕后再开启通知 (iOS 16.4+)'],
    'Thông báo đang bị chặn — bật lại trong Cài đặt điện thoại': ['Thông báo đang bị chặn — bật lại trong Cài đặt điện thoại', 'Notifications blocked — enable in phone Settings', '通知已被阻止 — 请在手机设置中重新开启'],
    'Đã gửi thông báo thử': ['Đã gửi thông báo thử', 'Test notification sent', '已发送测试通知'],
    'Chưa có lời nhắc nào đang bật': ['Chưa có lời nhắc nào đang bật', 'No active reminders', '暂无已开启的提醒'],
    'Đã tạo tệp Lịch (.ics)': ['Đã tạo tệp Lịch (.ics)', 'Calendar file (.ics) created', '已生成日历文件 (.ics)'],
    'Đã lưu lời nhắc': ['Đã lưu lời nhắc', 'Reminder saved', '已保存提醒'],
    'Đã xóa lời nhắc': ['Đã xóa lời nhắc', 'Reminder deleted', '已删除提醒'],
    'Đã bật lời nhắc': ['Đã bật lời nhắc', 'Reminder enabled', '已开启提醒'],
    'Đã tạm tắt lời nhắc': ['Đã tạm tắt lời nhắc', 'Reminder paused', '已暂停提醒'],
    'tạm tắt': ['tạm tắt', 'paused', '已暂停'],
    'đã qua': ['đã qua', 'passed', '已过期'],
    'Hít thở thật sâu nhé — lời nhắc đã hoạt động!': ['Hít thở thật sâu nhé — lời nhắc đã hoạt động!', 'Take a deep breath — your notifications are working!', '深呼吸一下 — 手机提醒已经正常工作啦！'],

    // Settings, Backup & Language
    'Language': ['Ngôn ngữ', 'Language', '语言'],
    'chọn ngôn ngữ hiển thị': ['chọn ngôn ngữ hiển thị', 'choose display language', '选择界面显示语言'],
    'bản song ngữ gốc mặc định': ['bản song ngữ gốc mặc định', 'original bilingual default', '默认原始双语界面'],
    'toàn bộ giao diện tiếng Việt': ['toàn bộ giao diện tiếng Việt', 'full Vietnamese interface', '全越南语界面'],
    'full English interface': ['toàn bộ giao diện tiếng Anh', 'full English interface', '全英文界面'],
    'toàn bộ giao diện tiếng Trung': ['toàn bộ giao diện tiếng Trung', 'full Chinese interface', '全简体中文界面'],
    'tải thông tin': ['tải thông tin', 'export backup', '导出备份'],
    'lưu tệp vào Tệp / iCloud': ['lưu tệp vào Tệp / iCloud', 'save file to Files / iCloud', '保存文件到“文件” / iCloud'],
    'dán thông tin': ['dán thông tin', 'import backup', '导入备份'],
    'chọn tệp khôi phục 100%': ['chọn tệp khôi phục 100%', 'pick file to restore 100%', '选择备份文件 100% 恢复'],
    'TMDB Key (phim)': ['Khóa TMDB (phim)', 'TMDB Key (movies)', 'TMDB 密钥（影视）'],
    'TMDB API Key (Phim)': ['Khóa TMDB API (Phim)', 'TMDB API Key (Movies)', 'TMDB API 密钥（影视）'],
    'dán API Key miễn phí từ themoviedb.org để tìm phim tiếng Việt đầy đủ hơn (bỏ trống sẽ dùng nguồn miễn phí mặc định)': [
      'dán API Key miễn phí từ themoviedb.org để tìm phim tiếng Việt đầy đủ hơn (bỏ trống sẽ dùng nguồn miễn phí mặc định)',
      'paste a free API key from themoviedb.org for richer movie search (leave blank to use built-in free sources)',
      '粘贴来自 themoviedb.org 的免费 API 密钥以获得更丰富的影视搜索（留空则使用内置免费源）'
    ],
    'dán TMDB API key...': ['dán TMDB API key...', 'paste TMDB API key...', '粘贴 TMDB API 密钥...'],
    'đã gắn ✓': ['đã gắn ✓', 'connected ✓', '已绑定 ✓'],
    'tùy chọn': ['tùy chọn', 'optional', '可选'],
    'cập nhật bản mới': ['cập nhật bản mới', 'check for updates', '检查更新'],
    'Khôi phục dữ liệu từ tệp?': ['Khôi phục dữ liệu từ tệp?', 'Restore data from file?', '从文件恢复数据？'],
    'đang chép...': ['đang chép...', 'restoring...', '恢复中...'],
    'Đã xuất tệp sao lưu': ['Đã xuất tệp sao lưu', 'Backup file exported', '已导出备份文件'],
    'Đã tải tệp sao lưu': ['Đã tải tệp sao lưu', 'Backup file downloaded', '已下载备份文件'],
    'Đã khôi phục 100% dữ liệu': ['Đã khôi phục 100% dữ liệu', '100% of data restored', '已 100% 恢复数据'],
    'Lỗi khi khôi phục dữ liệu': ['Lỗi khi khôi phục dữ liệu', 'Restore failed', '数据恢复失败'],
    'Tệp không đúng định dạng sao lưu': ['Tệp không đúng định dạng sao lưu', 'Invalid backup file format', '备份文件格式不正确'],
    'Không đọc được tệp sao lưu': ['Không đọc được tệp sao lưu', 'Could not read backup file', '无法读取备份文件'],
    'Đã lưu TMDB Key': ['Đã lưu khóa TMDB', 'TMDB Key saved', '已保存 TMDB 密钥'],
    'Đã xóa TMDB Key': ['Đã xóa khóa TMDB', 'TMDB Key removed', '已移除 TMDB 密钥'],
    'Đang tải bản mới nhất...': ['Đang tải bản mới nhất...', 'Loading latest version...', '正在加载最新版本...'],
    'Đã đổi ngôn ngữ': ['Đã chuyển sang Tiếng Việt', 'Switched to English', '已切换为中文'],
    'Phim bộ': ['Phim bộ', 'TV Series', '剧集'],
    'Phim lẻ': ['Phim lẻ', 'Movie', '电影'],
    'Nhạc': ['Nhạc', 'Music', '音乐'],
    'Album': ['Album', 'Album', '专辑'],
    'What I Love The Most': ['What I Love The Most', 'What I Love The Most', '我最喜欢的'],
    'Đấu hạng': ['Đấu hạng', 'Tournament', '对决'],
    'Bảng xếp hạng': ['Bảng xếp hạng', 'Leaderboard', '排行榜'],
    'Lịch sử': ['Lịch sử', 'History', '历史记录'],
    'Số lượng tham gia': ['Số lượng tham gia', 'Number of contenders', '参与数量'],
    'hoặc nhập số khác...': ['hoặc nhập số khác...', 'or enter a custom number...', '或输入其他数量...'],
    'Bắt đầu': ['Bắt đầu', 'Start', '开始'],
    'Chơi lại': ['Chơi lại', 'Play again', '再来一局'],
    'Xem chi tiết': ['Xem chi tiết', 'View details', '查看详情'],
    'Thoát vòng đấu': ['Thoát vòng đấu', 'Exit match', '退出对决'],
    'Champion': ['Champion', 'Champion', '冠军'],
    'cần ít nhất 2 mục đã lưu để bắt đầu': ['cần ít nhất 2 mục đã lưu để bắt đầu', 'need at least 2 saved items to start', '至少需要 2 个已保存项目才能开始'],
    'chưa có nhà vô địch nào': ['chưa có nhà vô địch nào', 'no champions yet', '暂无冠军记录'],
    'chưa có lịch sử đấu hạng nào': ['chưa có lịch sử đấu hạng nào', 'no tournament history yet', '暂无对决历史'],
    'Đã xóa khỏi lịch sử': ['Đã xóa khỏi lịch sử', 'Removed from history', '已从历史记录删除'],
    'chưa có định nghĩa nào': ['chưa có định nghĩa nào', 'no definitions saved yet', '暂无保存的定义'],
    'bấm dấu + để viết và lưu lại định nghĩa đầu tiên của bạn': [
      'bấm dấu + để viết và lưu lại định nghĩa đầu tiên của bạn',
      'tap + to write and save your first definition',
      '点击 + 写下并保存你的第一条定义'
    ],
    '✦ highlight · mỗi 1h': ['✦ nổi bật · mỗi 1h', '✦ highlight · hourly', '✦ 焦点提醒 · 每小时'],
    '✦ đang highlight': ['✦ đang nổi bật', '✦ highlighted', '✦ 当前焦点'],
    'mới nhất': ['mới nhất', 'newest', '最新'],
    'A → Z': ['A → Z', 'A → Z', 'A → Z'],
    'tổng hợp': ['tổng hợp', 'synthesize', '汇总总览'],
    'Tổng hợp định nghĩa': ['Tổng hợp định nghĩa', 'All Definitions', '全部定义汇总'],
    'xem, tìm kiếm & đọc toàn bộ theo A → Z': ['xem, tìm kiếm & đọc toàn bộ theo A → Z', 'browse, search & read all A → Z', '按字母检索并通读全部定义'],
    'Randomize highlight ngay': ['Đổi định nghĩa nổi bật ngay', 'Randomize highlight now', '立即随机切换焦点定义'],
    'tự động đổi ngẫu nhiên mỗi 1 tiếng': ['tự động đổi ngẫu nhiên mỗi 1 tiếng', 'auto-rotates randomly every 1 hour', '每 1 小时自动随机轮换'],
    'đưa lên highlight': ['đưa lên nổi bật', 'pin to highlight', '设为焦点'],
    'đổi màu': ['đổi màu', 'recolor', '换色'],
    'màu thẻ ngẫu nhiên': ['màu thẻ ngẫu nhiên', 'randomized card color', '随机柔和卡片色'],
    'chỉnh sửa định nghĩa': ['chỉnh sửa định nghĩa', 'edit definition', '编辑定义'],
    'đổi màu khác': ['đổi màu khác', 'shuffle color', '换个颜色'],
    'tên định nghĩa...': ['tên định nghĩa...', 'definition title...', '定义名称...'],
    'diễn giải định nghĩa...': ['diễn giải định nghĩa...', 'explain this definition...', '写下对这条定义的理解与阐释...'],
    'tìm tên hoặc diễn giải định nghĩa...': ['tìm tên hoặc diễn giải định nghĩa...', 'search title or explanation...', '搜索定义名称或内容...'],
    'không tìm thấy định nghĩa phù hợp': ['không tìm thấy định nghĩa phù hợp', 'no matching definitions', '未找到匹配的定义'],
    'đọc toàn bộ': ['đọc toàn bộ', 'expand all', '全部展开'],
    'thu gọn': ['thu gọn', 'compact', '收起预览'],
    'Đã lưu định nghĩa': ['Đã lưu định nghĩa', 'Definition saved', '已保存定义'],
    'Đã cập nhật định nghĩa': ['Đã cập nhật định nghĩa', 'Definition updated', '已更新定义'],
    'Đã xóa định nghĩa': ['Đã xóa định nghĩa', 'Definition deleted', '已删除定义'],
    'Đã đổi định nghĩa highlight': ['Đã đổi định nghĩa nổi bật', 'Shuffled highlight definition', '已随机切换焦点定义'],
    'Đã đưa lên highlight': ['Đã đưa lên nổi bật', 'Pinned to highlight', '已设为焦点定义'],
    'know your garden': ['sổ tay khu vườn', 'know your garden', '花园图鉴'],
    '← know your garden': ['← sổ tay khu vườn', '← know your garden', '← 花园图鉴'],
    '1/3 · Mầm non': ['1/3 · Mầm non', '1/3 · Sprout', '1/3 · 萌芽'],
    '2/3 · Kết nụ': ['2/3 · Kết nụ', '2/3 · Budding', '2/3 · 孕蕾'],
    '3/3 · Trưởng thành': ['3/3 · Trưởng thành', '3/3 · Full bloom', '3/3 · 盛放'],
    'Mầm non': ['Mầm non', 'Sprout', '萌芽'],
    'Kết nụ': ['Kết nụ', 'Budding', '孕蕾'],
    'Trưởng thành': ['Trưởng thành', 'Full bloom', '盛放'],
    'Ghi chú': ['Ghi chú', 'Botanical note', '植物小记'],
    'Tượng trưng cho': ['Tượng trưng cho', 'Symbolizes', '象征寓意'],
    'Fun fact': ['Fun fact', 'Fun fact', '趣味冷知识'],
    'maybe u’ll need to hear this again': ['có lẽ bạn cần được gợi nhắc rằng', 'maybe u’ll need to hear this again', '也许你需要再听一次'],
    'remember to drink your water': ['nhớ uống nước bạn nha', 'remember to drink your water', '记得喝水呀'],
    'copied': ['đã sao chép', 'copied', '已复制'],
    'thời gian bắt đầu (tùy chọn)': ['thời gian bắt đầu (tùy chọn)', 'start time (optional)', '开始时间（可选）'],

    // Deck & Card Architecture (V87)
    'Your Deck': ['Deck của bạn', 'Your Deck', '我的卡组'],
    'Currently Using': ['Đang sử dụng', 'Currently Using', '正在使用'],
    "Deck's Collection": ['Bộ sưu tập Deck', "Deck's Collection", '我的卡组库'],
    'Recommend Deck': ['Deck gợi ý', 'Recommend Deck', '推荐卡组'],
    'Explore': ['Khám phá', 'Explore', '探索全部卡片'],
    'Explore All Cards': ['Khám phá tất cả thẻ', 'Explore All Cards', '探索全部卡片'],
    'Khám phá toàn bộ thẻ lẻ': ['Khám phá toàn bộ thẻ lẻ', 'Browse every individual card', '浏览全部独立卡片'],
    'Tạo Deck mới': ['Tạo Deck mới', 'New Deck', '新建卡组'],
    'Use this Deck': ['Dùng Deck này', 'Use this Deck', '使用此卡组'],
    'TRY THIS DECK': ['DÙNG DECK NÀY', 'TRY THIS DECK', '试用此卡组'],
    'Đang dùng · Mở ngay': ['Đang dùng · Mở ngay', 'Active · Open Now', '使用中 · 立即打开'],
    'Edit Deck': ['Chỉnh sửa Deck', 'Edit Deck', '编辑卡组'],
    'Lưu & Tùy chỉnh': ['Lưu & Tùy chỉnh', 'Save & Customize', '保存并自定义'],
    'Share My Deck': ['Chia sẻ Deck', 'Share My Deck', '分享卡组'],
    'Use This Card': ['Dùng thử thẻ này', 'Use This Card', '立即试用卡片'],
    'Add to Deck': ['Thêm vào Deck', 'Add to Deck', '加入卡组'],
    'Chọn Deck muốn thêm': ['Chọn Deck muốn thêm', 'Choose Decks', '选择要加入的卡组'],
    'Tên Deck': ['Tên Deck', 'Deck Name', '卡组名称'],
    'Tùy chỉnh thiết kế Deck': ['Tùy chỉnh thiết kế Deck', 'Customize Deck Style', '自定义封面样式'],
    'Ngẫu nhiên': ['Ngẫu nhiên', 'Random', '随机'],
    'Màu sắc': ['Màu sắc', 'Color', '颜色'],
    'Họa tiết trên Deck': ['Họa tiết trên Deck', 'Deck Pattern', '封面图案'],
    'Font tiêu đề': ['Font tiêu đề', 'Title Font', '标题字体'],
    'Chọn thẻ bắt đầu': ['Chọn thẻ bắt đầu', 'Starter Cards', '初始卡片'],
    'Chạm để chọn · nhấn giữ để xem mô tả': ['Chạm để chọn · nhấn giữ để xem mô tả', 'Tap to select · hold to preview', '点击选择 · 长按查看介绍'],
    'Thả tay để đóng': ['Thả tay để đóng', 'Release to close', '松手关闭'],
    'Chọn bìa Vinyl (Skin Preset)': ['Chọn bìa Vinyl (Skin Preset)', 'Vinyl Cover Skin Preset', '选择黑胶封面皮肤'],
    'Thẻ trong Deck (giữ kéo để xếp thứ tự)': ['Thẻ trong Deck (giữ kéo để xếp thứ tự)', 'Cards in Deck (drag to reorder)', '卡组内的卡片（长按拖动排序）'],
    'Thêm thẻ khác vào Deck': ['Thêm thẻ khác vào Deck', 'Add more cards', '添加更多卡片'],
    'Lưu Deck': ['Lưu Deck', 'Save Deck', '保存卡组'],
    'Xóa Deck này': ['Xóa Deck này', 'Delete this Deck', '删除此卡组'],
    'Dữ liệu của các Card vẫn được giữ nguyên 100%': ['Dữ liệu của các Card vẫn được giữ nguyên 100%', 'All Card data remains 100% safe & untouched', '卡片中的所有数据将 100% 保留'],
    'Sao chép link cài Deck': ['Sao chép link cài Deck', 'Copy Deck Link', '复制卡组安装链接'],
    'Chia sẻ ảnh bìa 1:1': ['Chia sẻ ảnh bìa 1:1', 'Share 1:1 Vinyl Cover', '分享 1:1 黑胶封面图'],
    'Lưu Deck về máy': ['Lưu Deck về máy', 'Save to My Collection', '保存到我的卡组'],
    'Lưu & Dùng ngay': ['Lưu & Dùng ngay', 'Save & Use Now', '保存并立即使用'],
    'Deck được chia sẻ': ['Deck được chia sẻ', 'Shared Deck', '好友分享的卡组'],
    'Link chỉ chứa cấu trúc thẻ & bìa — không chứa dữ liệu cá nhân': ['Link chỉ chứa cấu trúc thẻ & bìa — không chứa dữ liệu cá nhân', 'Link shares Deck layout & skin only — zero personal data', '链接仅包含卡片排列与皮肤，不含任何个人数据'],
    'Xem lại hướng dẫn': ['Xem lại hướng dẫn', 'Replay Onboarding', '重看新手引导'],
    'giới thiệu Deck & Card lần đầu': ['giới thiệu Deck & Card lần đầu', 'Deck & Card intro walkthrough', 'Deck 与 Card 核心理念介绍'],
    'tìm Deck hoặc Card theo tên, nhu cầu...': ['tìm Deck hoặc Card theo tên, nhu cầu...', 'search Decks or Cards by name, need...', '按名称或需求搜索卡组与卡片...'],
    'không tìm thấy Deck hoặc Card phù hợp': ['không tìm thấy Deck hoặc Card phù hợp', 'no matching Decks or Cards', '未找到匹配的卡组或卡片'],
    'Bỏ qua': ['Bỏ qua', 'Skip', '跳过'],
    'Tiếp theo': ['Tiếp theo', 'Next', '下一步'],
    'Tính năng chính': ['Tính năng chính', 'Key Features', '核心功能'],
    'Đã chuyển sang Deck mới': ['Đã chuyển sang Deck mới', 'Switched active Deck', '已切换当前卡组'],
    'Đã lưu Deck': ['Đã lưu Deck', 'Deck saved', '已保存卡组'],
    'Đã xóa Deck (dữ liệu thẻ vẫn nguyên vẹn)': ['Đã xóa Deck (dữ liệu thẻ vẫn nguyên vẹn)', 'Deck removed (Card data untouched)', '已删除卡组（卡片数据完好无损）'],
    'Đã lưu vào Bộ sưu tập Deck': ['Đã lưu vào Bộ sưu tập Deck', 'Saved to Deck Collection', '已保存到我的卡组库'],
    'Cần ít nhất 1 thẻ trong Deck': ['Cần ít nhất 1 thẻ trong Deck', 'A Deck needs at least 1 Card', '卡组中至少需要保留 1 张卡片'],
    '+ add to deck': ['+ thêm vào Deck', '+ add to deck', '+ 加入卡组'],
    'thêm thẻ': ['thêm thẻ', 'add card', '添加卡片'],
    'bỏ khỏi Deck': ['bỏ khỏi Deck', 'remove from Deck', '移出卡组'],
    'Màn hình tổng Deck': ['Màn hình tổng Deck', 'Deck Hub', '卡组主页'],
    'Thêm thẻ vào Deck': ['Thêm thẻ vào Deck', 'Add Cards to Deck', '添加卡片到卡组'],
    'Deck này đã có đủ toàn bộ thẻ': ['Deck này đã có đủ toàn bộ thẻ', 'This Deck already includes all cards', '此卡组已包含全部卡片'],
    'Đã thêm thẻ vào Deck': ['Đã thêm thẻ vào Deck', 'Card added to Deck', '已将卡片加入卡组'],
    'Đã bỏ khỏi Deck (dữ liệu thẻ vẫn giữ nguyên)': ['Đã bỏ khỏi Deck (dữ liệu thẻ vẫn giữ nguyên)', 'Removed from Deck (Card data kept)', '已移出卡组（卡片数据保留）'],
    'giữ kéo để xếp hoặc thả × để bỏ': ['giữ kéo để xếp hoặc thả × để bỏ', 'hold & drag to reorder or drop on ×', '长按排序，拖至 × 移出']
  };

  const EN_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  function tr(str) {
    if (typeof str !== 'string') return str;
    const lang = state?.lang || 'bi';
    if (lang === 'bi') return str;
    const trimmed = str.trim();
    if (!trimmed) return str;

    const exact = I18N_EXACT[trimmed];
    if (exact) {
      const idx = lang === 'vi' ? 0 : (lang === 'zh' ? 2 : 1);
      const rep = exact[idx] ?? exact[1] ?? exact[0];
      return str.replace(trimmed, rep);
    }

    let out = trimmed;
    if (lang === 'vi') {
      out = out
        .replace(/^To-Done:\s*(\d+)$/, 'Đã xong: $1')
        .replace(/^Oblivion tháng (\d+)\?$/, 'Xóa sạch tháng $1?')
        .replace(/^(.*?) · water your soul with little happy moments$/, '$1 · tưới mát tâm hồn bằng những niềm vui nhỏ')
        .replace(/^sửa tên hoặc xóa · mục không có hạng mục sẽ tự xếp vào Unknow$/, 'sửa tên hoặc xóa · mục chưa phân loại sẽ tự xếp vào Chưa rõ')
        .replace(/^chưa chọn \(Unknow\)$/, 'chưa chọn (Chưa rõ)')
        .replace(/^Budget: (\d+) · To-do: (\d+) · Think: (\d+) · Cây: (\d+)$/, 'Ngân sách: $1 · Việc: $2 · Suy nghĩ: $3 · Cây: $4')
        .replace(/^Eat: (\d+) · Drink: (\d+) · Watch: (\d+) · Listen: (\d+)$/, 'Ăn: $1 · Uống: $2 · Phim: $3 · Nhạc: $4')
        .replace(/^Read: (\d+) · Remember: (\d+) · Garden: (\d+) · Define: (\d+)$/, 'Đọc: $1 · Kỷ niệm: $2 · Lời nhắc: $3 · Định nghĩa: $4')
        .replace(/^Read: (\d+) · Remember: (\d+) · Garden: (\d+)$/, 'Đọc: $1 · Kỷ niệm: $2 · Lời nhắc: $3')
        .replace(/^Read: (\d+) · Remember: (\d+)$/, 'Đọc: $1 · Kỷ niệm: $2');
    } else if (lang === 'en') {
      out = out
        .replace(/^(\d+) việc$/, (_, n) => `${n} ${n === '1' ? 'task' : 'tasks'}`)
        .replace(/^(\d+) xong$/, '$1 done')
        .replace(/^(\d+) ghi chú$/, (_, n) => `${n} ${n === '1' ? 'note' : 'notes'}`)
        .replace(/^(\d+) cây đã lưu$/, (_, n) => `${n} ${n === '1' ? 'plant' : 'plants'} saved`)
        .replace(/^(\d+) khoảnh khắc$/, (_, n) => `${n} ${n === '1' ? 'moment' : 'moments'}`)
        .replace(/^(\d+) khoảnh khắc đã tưới$/, (_, n) => `${n} ${n === '1' ? 'moment' : 'moments'} watered`)
        .replace(/^Nở hoa vào (\d{2}:\d{2}) ngày (\d{2}\.\d{2}\.\d{4}) nhờ (\d+) khoảnh khắc của bạn$/, (_, t, d, n) => `Bloomed at ${t} on ${d} thanks to your ${n} ${n === '1' ? 'moment' : 'moments'}`)
        .replace(/^nở hoa (.+) · (\d+) khoảnh khắc$/, (_, dt, n) => `bloomed ${dt} · ${n} ${n === '1' ? 'moment' : 'moments'}`)
        .replace(/^(\d+) giọt$/, (_, n) => `${n} ${n === '1' ? 'drop' : 'drops'}`)
        .replace(/^(\d+) mục$/, (_, n) => `${n} ${n === '1' ? 'item' : 'items'}`)
        .replace(/^xóa hẳn tất cả \((\d+)\)$/, 'delete all permanently ($1)')
        .replace(/^xóa lúc (.+)$/, 'deleted $1')
        .replace(/^(.+) · xóa lúc (.+)$/, '$1 · deleted $2')
        .replace(/^Tháng (\d+) · (\d{4})$/, (_, m, y) => `${EN_MONTHS[parseInt(m, 10) - 1] || `Month ${m}`} · ${y}`)
        .replace(/^Tháng (\d+)$/, (_, m) => EN_MONTHS[parseInt(m, 10) - 1] || `Month ${m}`)
        .replace(/^Tuần (\d+) · (\d{4})$/, 'Week $1 · $2')
        .replace(/^Chi tiết \((\d+)\)$/, 'Details ($1)')
        .replace(/^xóa toàn bộ tháng (\d+)$/, 'clear all of month $1')
        .replace(/^Oblivion tháng (\d+)\?$/, 'Oblivion month $1?')
        .replace(/^Đã xóa tháng (\d+)$/, 'Cleared month $1')
        .replace(/^Đã thêm: (.+)$/, 'Added: $1')
        .replace(/^Đã xóa: (.+)$/, 'Deleted: $1')
        .replace(/^Đã lên lịch (.+)$/, 'Scheduled for $1')
        .replace(/^"(.+)" là mục mặc định$/, '"$1" is a built-in category')
        .replace(/^sửa tên hoặc xóa · mục không có hạng mục sẽ tự xếp vào Unknow$/, 'rename or delete · uncategorized items go to Unknown')
        .replace(/^hạng mục:\s*$/, 'category: ')
        .replace(/^chưa chọn \(Unknow\)$/, 'none (Unknown)')
        .replace(/^lọc hạng mục:\s*$/, 'filter: ')
        .replace(/^(.+) · xuất lúc (.+)$/, '$1 · exported $2')
        .replace(/^xuất lúc (.+)$/, 'exported $1')
        .replace(/^(\S+) · làm mới ngay$/, '$1 · refresh now')
        .replace(/^\[Đồ ăn\](.*)$/, '[Food]$1')
        .replace(/^\[Xăng xe\](.*)$/, '[Fuel]$1')
        .replace(/^\[Mua sắm\](.*)$/, '[Shopping]$1')
        .replace(/^\[Khác\](.*)$/, '[Other]$1')
        .replace(/^\[Thêm quỹ\](.*)$/, '[Income]$1')
        .replace(/^Budget: (\d+) · To-do: (\d+) · Think: (\d+) · Cây: (\d+)$/, 'Budget: $1 · To-do: $2 · Think: $3 · Plants: $4')
        .replace(/^1 ảnh khoảnh khắc$/, '1 moment photo')
        .replace(/^(\d+) ảnh khoảnh khắc$/, '$1 moment photos')
        .replace(/^(\d+) lời nhắc$/, (_, n) => `${n} ${n === '1' ? 'reminder' : 'reminders'}`)
        .replace(/^(\d+) đang bật$/, '$1 active')
        .replace(/^mỗi (\d+) giờ · từ (\d{2}:\d{2})$/, 'every $1h · from $2')
        .replace(/^mỗi (\d+) ngày · (\d{2}:\d{2})$/, 'every $1 days · $2')
        .replace(/^mỗi ngày (\d+) · (\d{2}:\d{2})$/, 'every day $1 · $2')
        .replace(/^mỗi (Thứ [2-7]|Chủ Nhật) · (\d{2}:\d{2})$/, (_, wd, t) => {
          const map = { 'Thứ 2': 'Monday', 'Thứ 3': 'Tuesday', 'Thứ 4': 'Wednesday', 'Thứ 5': 'Thursday', 'Thứ 6': 'Friday', 'Thứ 7': 'Saturday', 'Chủ Nhật': 'Sunday' };
          return `every ${map[wd] || wd} · ${t}`;
        })
        .replace(/^mỗi ngày · (\d{2}:\d{2})$/, 'daily · $1')
        .replace(/^hàng tuần \((.+)\) · (\d{2}:\d{2})$/, (_, days, t) => {
          const map = { T2: 'Mon', T3: 'Tue', T4: 'Wed', T5: 'Thu', T6: 'Fri', T7: 'Sat', CN: 'Sun' };
          return `weekly (${days.split(', ').map((d) => map[d] || d).join(', ')}) · ${t}`;
        })
        .replace(/^ngày (\d+) hàng tháng · (\d{2}:\d{2})$/, 'monthly day $1 · $2')
        .replace(/^hàng năm (\d{2}\.\d{2}) · (\d{2}:\d{2})$/, 'yearly $1 · $2')
        .replace(/^1 lần · (.+)$/, 'once · $1')
        .replace(/^tiếp: (.+)$/, 'next: $1')
        .replace(/^Tất cả \((\d+)\)$/, 'All ($1)')
        .replace(/^(\d+) mục đã lưu$/, (_, n) => `${n} saved ${n === '1' ? 'item' : 'items'}`)
        .replace(/^Vòng (\d+) \/ (\d+)$/, 'Round $1 / $2')
        .replace(/^(\d+) thắng$/, (_, n) => `${n} ${n === '1' ? 'win' : 'wins'}`)
        .replace(/^(\d+) lần vô địch$/, (_, n) => `${n} ${n === '1' ? 'title' : 'titles'}`)
        .replace(/^Vượt qua (\d+) lựa chọn$/, (_, n) => `Beat ${n} ${n === '1' ? 'choice' : 'choices'}`)
        .replace(/^Á quân: (.+)$/, 'Runner-up: $1')
        .replace(/^(\d+) tham gia · (.+)$/, '$1 contenders · $2')
        .replace(/^(\d+) tham gia$/, '$1 contenders')
        .replace(/^(\d+) định nghĩa$/, (_, n) => `${n} ${n === '1' ? 'definition' : 'definitions'}`)
        .replace(/^Vui lòng nhập số từ 2 đến (\d+)$/, 'Please enter a number from 2 to $1');
    } else if (lang === 'zh') {
      out = out
        .replace(/^To-Done:\s*(\d+)$/, '已完成：$1')
        .replace(/^(\d+) việc$/, '$1 项待办')
        .replace(/^(\d+) xong$/, '$1 项已完成')
        .replace(/^(\d+) ghi chú$/, '$1 条笔记')
        .replace(/^(\d+) cây đã lưu$/, '已收藏 $1 盆植物')
        .replace(/^(\d+) khoảnh khắc$/, '$1 个瞬间')
        .replace(/^(\d+) khoảnh khắc đã tưới$/, '已浇灌 $1 个瞬间')
        .replace(/^Nở hoa vào (\d{2}:\d{2}) ngày (\d{2}\.\d{2}\.\d{4}) nhờ (\d+) khoảnh khắc của bạn$/, '于 $2 $1 绽放 · 凝聚了你的 $3 个瞬间')
        .replace(/^nở hoa (.+) · (\d+) khoảnh khắc$/, '开花于 $1 · $2 个瞬间')
        .replace(/^(.*?) · water your soul with little happy moments$/, '$1 · 用微小幸福滋养心灵')
        .replace(/^(\d+) giọt$/, '$1 滴')
        .replace(/^(\d+) mục$/, '$1 项')
        .replace(/^xóa hẳn tất cả \((\d+)\)$/, '永久清空全部 ($1)')
        .replace(/^xóa lúc (.+)$/, '删除于 $1')
        .replace(/^(.+) · xóa lúc (.+)$/, '$1 · 删除于 $2')
        .replace(/^Tháng (\d+) · (\d{4})$/, '$2年$1月')
        .replace(/^Tháng (\d+)$/, '$1月')
        .replace(/^Tuần (\d+) · (\d{4})$/, '$2年 第$1周')
        .replace(/^Chi tiết \((\d+)\)$/, '明细 ($1)')
        .replace(/^xóa toàn bộ tháng (\d+)$/, '清空 $1 月全部记录')
        .replace(/^Oblivion tháng (\d+)\?$/, '清空 $1 月记录？')
        .replace(/^Đã xóa tháng (\d+)$/, '已清空 $1 月记录')
        .replace(/^Đã thêm: (.+)$/, '已添加：$1')
        .replace(/^Đã xóa: (.+)$/, '已删除：$1')
        .replace(/^Đã lên lịch (.+)$/, '已安排于 $1')
        .replace(/^"(.+)" là mục mặc định$/, '“$1”为系统默认分类')
        .replace(/^sửa tên hoặc xóa · mục không có hạng mục sẽ tự xếp vào Unknow$/, '重命名或删除 · 未分类项将自动归入“未分类”')
        .replace(/^hạng mục:\s*$/, '分类：')
        .replace(/^chưa chọn \(Unknow\)$/, '未选择（未分类）')
        .replace(/^lọc hạng mục:\s*$/, '筛选分类：')
        .replace(/^(.+) · xuất lúc (.+)$/, '$1 · 导出于 $2')
        .replace(/^xuất lúc (.+)$/, '导出于 $1')
        .replace(/^(\S+) · làm mới ngay$/, '$1 · 立即更新')
        .replace(/^\[Đồ ăn\](.*)$/, '[餐饮]$1')
        .replace(/^\[Xăng xe\](.*)$/, '[交通]$1')
        .replace(/^\[Mua sắm\](.*)$/, '[购物]$1')
        .replace(/^\[Khác\](.*)$/, '[其他]$1')
        .replace(/^\[Thêm quỹ\](.*)$/, '[收入]$1')
        .replace(/^Budget: (\d+) · To-do: (\d+) · Think: (\d+) · Cây: (\d+)$/, '预算: $1 · 待办: $2 · 笔记: $3 · 植物: $4')
        .replace(/^Eat: (\d+) · Drink: (\d+) · Watch: (\d+) · Listen: (\d+)$/, '美食: $1 · 饮品: $2 · 影视: $3 · 音乐: $4')
        .replace(/^Read: (\d+) · Remember: (\d+) · Garden: (\d+) · Define: (\d+)$/, '阅读: $1 · 回忆: $2 · 提醒: $3 · 定义: $4')
        .replace(/^Read: (\d+) · Remember: (\d+) · Garden: (\d+)$/, '阅读: $1 · 回忆: $2 · 提醒: $3')
        .replace(/^Read: (\d+) · Remember: (\d+)$/, '阅读: $1 · 回忆: $2')
        .replace(/^1 ảnh khoảnh khắc$/, '1 张瞬间照片')
        .replace(/^(\d+) ảnh khoảnh khắc$/, '$1 张瞬间照片')
        .replace(/^(\d+) lời nhắc$/, '$1 条提醒')
        .replace(/^(\d+) đang bật$/, '$1 条已开启')
        .replace(/^mỗi (\d+) giờ · từ (\d{2}:\d{2})$/, '每 $1 小时 · 自 $2 起')
        .replace(/^mỗi (\d+) ngày · (\d{2}:\d{2})$/, '每 $1 天 · $2')
        .replace(/^mỗi ngày (\d+) · (\d{2}:\d{2})$/, '每月 $1 日 · $2')
        .replace(/^mỗi (Thứ [2-7]|Chủ Nhật) · (\d{2}:\d{2})$/, (_, wd, t) => {
          const map = { 'Thứ 2': '周一', 'Thứ 3': '周二', 'Thứ 4': '周三', 'Thứ 5': '周四', 'Thứ 6': '周五', 'Thứ 7': '周六', 'Chủ Nhật': '周日' };
          return `每${map[wd] || wd} · ${t}`;
        })
        .replace(/^mỗi ngày · (\d{2}:\d{2})$/, '每天 · $1')
        .replace(/^hàng tuần \((.+)\) · (\d{2}:\d{2})$/, (_, days, t) => {
          const map = { T2: '周一', T3: '周二', T4: '周三', T5: '周四', T6: '周五', T7: '周六', CN: '周日' };
          return `每周 (${days.split(', ').map((d) => map[d] || d).join('、')}) · ${t}`;
        })
        .replace(/^ngày (\d+) hàng tháng · (\d{2}:\d{2})$/, '每月 $1 日 · $2')
        .replace(/^hàng năm (\d{2})\.(\d{2}) · (\d{2}:\d{2})$/, '每年 $2月$1日 · $3')
        .replace(/^1 lần · (.+)$/, '仅一次 · $1')
        .replace(/^tiếp: (.+)$/, '下次：$1')
        .replace(/^Tất cả \((\d+)\)$/, '全部 ($1)')
        .replace(/^(\d+) mục đã lưu$/, '已保存 $1 项')
        .replace(/^Vòng (\d+) \/ (\d+)$/, '第 $1 / $2 轮')
        .replace(/^(\d+) thắng$/, '$1 连胜')
        .replace(/^(\d+) lần vô địch$/, '$1 次冠军')
        .replace(/^Vượt qua (\d+) lựa chọn$/, '击败 $1 个选项')
        .replace(/^Á quân: (.+)$/, '亚军：$1')
        .replace(/^(\d+) tham gia · (.+)$/, '$1 项参与 · $2')
        .replace(/^(\d+) tham gia$/, '$1 项参与')
        .replace(/^(\d+) định nghĩa$/, '$1 条定义')
        .replace(/^Vui lòng nhập số từ 2 đến (\d+)$/, '请输入 2 到 $1 之间的数字');
    }

    return out === trimmed ? str : str.replace(trimmed, out);
  }

  const I18N_SKIP_SELECTOR = [
    '.tx-note', '.todo-card-text', '.todo-little-text', '.plan-todo-text', '.place-name', '.place-price',
    '.detail-name', '.detail-addr', '.detail-note', '.think-text', '.thought-gal-text',
    '.thought-detail-text', '.garden-text', '.soul-moment-text', '.soul-gal-tile-name', '.soul-name-btn.has-name',
    '.soul-trash-text', '.soul-trash-plant-name',
    '.collection-name', '.trash-name', '.cat-mgr-name', '.orbit-ring', '.media-res-title',
    '.media-res-sub', '.capsule-quote-text', '.capsule-meta', '.winner-name',
    '.love-contender-name', '.love-contender-sub', '.love-contender-quote',
    '.love-champ-name', '.love-champ-sub', '.love-row-title',
    '.define-hl-title', '.define-hl-body', '.define-hl-source', '.define-card-title', '.define-card-body', '.define-card-source',
    '.kyg-tile-name', '.kyg-species-title', '.kyg-species-en', '.kyg-info-text'
  ].join(',');

  let isTranslatingDom = false;
  function translateDomTree(root) {
    if (!root || (state?.lang || 'bi') === 'bi' || isTranslatingDom) return;
    isTranslatingDom = true;
    try {
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      let node;
      while ((node = walker.nextNode())) {
        const parent = node.parentElement;
        if (!parent || parent.tagName === 'SCRIPT' || parent.tagName === 'STYLE' || parent.tagName === 'TEXTAREA') continue;
        if (parent.closest(I18N_SKIP_SELECTOR)) continue;
        const orig = node.nodeValue;
        if (!orig || !orig.trim()) continue;
        const next = tr(orig);
        if (next !== orig) node.nodeValue = next;
      }
      if (root.querySelectorAll) {
        root.querySelectorAll('input[placeholder], textarea[placeholder]').forEach((inp) => {
          const ph = inp.getAttribute('placeholder');
          if (!ph) return;
          const nextPh = tr(ph);
          if (nextPh !== ph) inp.setAttribute('placeholder', nextPh);
        });
      }
    } finally {
      isTranslatingDom = false;
    }
  }

  function applyStaticDomLanguage() {
    document.documentElement.lang = state.lang === 'en' ? 'en' : (state.lang === 'zh' ? 'zh-CN' : 'vi');
    BASE_CARDS.forEach((c) => {
      const pane = document.getElementById(c.elId);
      const h = pane?.querySelector('.hero-title');
      if (h) h.textContent = getCardLabel(c.id);
    });
    if (els.btnSurpriseMe) els.btnSurpriseMe.textContent = tr('surprise me');
    if (els.btnClearTodoFilter) els.btnClearTodoFilter.textContent = tr('to-did ×');
    if (els.btnGardenEnableNotif) els.btnGardenEnableNotif.textContent = tr('bật thông báo điện thoại');
    if (els.overviewSearchInput) els.overviewSearchInput.setAttribute('placeholder', tr('tìm kiếm thẻ...'));
  }

  function initLanguageObserver() {
    if (typeof MutationObserver === 'undefined') return;
    const targets = [
      els.sheetBody, els.modalBody, els.winnerCard, els.confirmPopupCard, els.photoSaveMenuCard, els.shareCard,
      els.orbitCatBar, els.ledger, els.todoList, els.soulStage, els.thinkList, els.gardenList, els.defineStage
    ].filter(Boolean);
    const observer = new MutationObserver((mutations) => {
      if ((state?.lang || 'bi') === 'bi' || isTranslatingDom) return;
      const roots = new Set();
      mutations.forEach((m) => {
        if (m.target && m.target.nodeType === 1) roots.add(m.target);
      });
      roots.forEach((r) => translateDomTree(r));
    });
    targets.forEach((el) => observer.observe(el, { childList: true, subtree: true }));
  }

  function loadTmdbKey() {
    try { return (localStorage.getItem(TMDB_KEY_STORAGE) || '').trim(); } catch { return ''; }
  }

  function saveTmdbKey(val) {
    try {
      const clean = String(val || '').trim();
      if (clean) localStorage.setItem(TMDB_KEY_STORAGE, clean);
      else localStorage.removeItem(TMDB_KEY_STORAGE);
    } catch {}
  }

  function getPlaceCategories(place) {
    if (!place) return [];
    if (Array.isArray(place.categories)) {
      const out = [];
      place.categories.forEach((c) => {
        if (typeof c === 'string') {
          const t = c.trim();
          if (t && t.toLowerCase() !== UNKNOW_CAT.toLowerCase() && !out.includes(t)) out.push(t);
        }
      });
      return out;
    }
    if (typeof place.category === 'string') {
      const t = place.category.trim();
      if (t && t.toLowerCase() !== UNKNOW_CAT.toLowerCase()) return [t];
    }
    return [];
  }

  const ICON_CLOSE = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>`;
  const ICON_PLUS = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>`;
  const ICON_CHECK = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 13l4 4L19 7"/></svg>`;
  const ICON_PENCIL = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>`;
  const ICON_CROP = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2v14a2 2 0 0 0 2 2h14"/><path d="M18 22V8a2 2 0 0 0-2-2H2"/></svg>`;
  const ICON_TRASH = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/></svg>`;
  const ICON_PLANE = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 2L11 13"/><path d="M22 2L15 22l-4-9-9-4 20-7Z"/></svg>`;
  const ICON_SEARCH = `<svg class="col-search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="6.8"/><path d="M20 20l-4.2-4.2"/></svg>`;
  const ICON_FOOD_PLACEHOLDER = `<svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M7 22h26a13 13 0 0 1-26 0Z"/><path d="M12 33h16"/><path d="M17.2 15.2a2.9 2.9 0 1 1 4.4 2.4c-.9.6-1.4 1.1-1.4 2.1"/><circle cx="20.2" cy="23.2" r="0.9" fill="currentColor" stroke="none"/></svg>`;
  const ICON_DRINK_PLACEHOLDER = `<svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M11 11h18l-2.2 21a2 2 0 0 1-2 1.8h-9.6a2 2 0 0 1-2-1.8L11 11Z"/><path d="M9 11h22"/><path d="M17.5 18.2a2.7 2.7 0 1 1 4.1 2.2c-.8.5-1.3 1-1.3 1.9"/><circle cx="20.3" cy="26.2" r="0.9" fill="currentColor" stroke="none"/></svg>`;
  const ICON_WATCH_PLACEHOLDER = `<svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="7" y="10" width="26" height="20" rx="3.5"/><path d="M7 15h26"/><path d="M13 10l2.5 5M21 10l2.5 5M29 10l2 4"/><path d="M17.8 20.4a2.4 2.4 0 1 1 3.7 2c-.7.45-1.1.85-1.1 1.65"/><circle cx="20.4" cy="27" r="0.85" fill="currentColor" stroke="none"/></svg>`;
  const ICON_LISTEN_PLACEHOLDER = `<svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="20" cy="20" r="13"/><path d="M11.5 16.5a9.2 9.2 0 0 1 5-5"/><path d="M28.5 23.5a9.2 9.2 0 0 1-5 5"/><path d="M17.5 17.6a2.7 2.7 0 1 1 4.1 2.2c-.8.5-1.3 1-1.3 1.9"/><circle cx="20.3" cy="25.2" r="0.9" fill="currentColor" stroke="none"/></svg>`;
  const ICON_READ_PLACEHOLDER = `<svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 11.5c0-1.4 1.1-2.5 2.5-2.5H20v22h-8.5A2.5 2.5 0 0 1 9 28.5v-17Z"/><path d="M31 11.5c0-1.4-1.1-2.5-2.5-2.5H20v22h8.5a2.5 2.5 0 0 0 2.5-2.5v-17Z"/><path d="M17.6 17.2a2.5 2.5 0 1 1 3.8 2c-.7.4-1.1.85-1.1 1.6"/><circle cx="20.3" cy="23.8" r="0.85" fill="currentColor" stroke="none"/></svg>`;
  const ICON_REMEMBER_PLACEHOLDER = `<svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="8" width="22" height="25" rx="2.5"/><rect x="12" y="11" width="16" height="14" rx="1.5"/><path d="M17.8 15.8a2.3 2.3 0 1 1 3.6 1.8c-.65.4-1 .8-1 1.45"/><circle cx="20.3" cy="21.8" r="0.8" fill="currentColor" stroke="none"/></svg>`;
  const ICON_WATER_DROP = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2.7C12 2.7 5.5 10.2 5.5 14.5a6.5 6.5 0 0 0 13 0C18.5 10.2 12 2.7 12 2.7Z"/><path d="M9.5 15.2a2.7 2.7 0 0 0 2.7 2.6" opacity="0.6"/></svg>`;
  const ICON_HEART_MINI = `<svg viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78Z"/></svg>`;
  const ICON_PENCIL_STAR = `<svg viewBox="0 0 28 28" fill="none"><path d="M14.1 3.1 L17.3 10.1 L24.6 10.9 L19.2 16.1 L20.9 23.6 L14.1 19.8 L7.3 23.8 L9.1 16.1 L3.4 11.1 L10.9 10.1 Z" fill="#F5C842" fill-opacity="0.76"/><path d="M9.5 13.4 L16.7 10.4 M8.8 16.8 L18.8 12.6 M10.3 19.7 L18.7 16.1" stroke="#C48910" stroke-width="1.05" stroke-linecap="round" opacity="0.58"/><path d="M13.8 2.4 Q15.6 6.2 17.1 9.8 Q21.2 10.1 25.2 10.6 Q22.0 13.4 19.1 16.0 Q20.2 20.1 21.0 24.1 Q17.4 21.9 14.0 19.9 Q10.3 22.2 6.8 24.3 Q7.9 20.1 8.8 16.1 Q5.7 13.4 2.7 10.8 Q6.8 10.2 10.7 9.9 Q12.3 6.1 13.8 2.4 Z" stroke="#3D2E10" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"/><path d="M13.5 3.0 Q15.3 6.5 16.9 10.0 L24.4 10.8 M19.0 16.2 L20.6 23.5 L14.0 19.7 L7.3 23.7" stroke="#5C4618" stroke-width="0.85" stroke-linecap="round" stroke-linejoin="round" opacity="0.52"/></svg>`;
  const ICON_TODO_STAR = `<svg viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2.6l2.9 5.9 6.5.95-4.7 4.58 1.1 6.47L12 17.45 6.2 20.5l1.1-6.47L2.6 9.45l6.5-.95L12 2.6Z"/></svg>`;
  const ICON_MIC_MINI = `<svg class="mic-icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="2.5" width="6" height="11.5" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0"/><path d="M12 17.5v4M8.5 21.5h7"/></svg>`;
  const ICON_DOWNLOAD_PHOTO = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12m0 0l-4.5-4.5M12 15l4.5-4.5"/><path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/></svg>`;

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
      lineColor: 'rgba(226, 91, 100, 0.24)',
      btnGrad: 'linear-gradient(115deg, #F4835C 0%, #E75B6B 60%, #D94E7A 100%)',
      sheetClass: 'is-eat-sheet',
      modalClass: 'is-eat-modal',
      orbitClass: '',
      cancelClass: 'is-eat-cancel',
      saveClass: 'is-eat-save',
      menuClass: 'is-eat-menu',
      placeholderIcon: ICON_FOOD_PLACEHOLDER,
      isSquare: false,
      namePlaceholder: 'tên quán',
      addrPlaceholder: 'địa chỉ',
      pricePlaceholder: 'giá',
      notePlaceholder: 'note',
      emptyColText: 'chưa có quán nào',
      emptyOrbitToast: 'chưa lưu quán nào',
      saveAriaLabel: 'Lưu quán'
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
      lineColor: 'rgba(45, 143, 216, 0.24)',
      btnGrad: 'linear-gradient(115deg, #4BA3E8 0%, #2C8AD6 60%, #38B2C8 100%)',
      sheetClass: 'is-drink-sheet',
      modalClass: 'is-drink-modal',
      orbitClass: 'is-drink-orbit',
      cancelClass: 'is-drink-cancel',
      saveClass: 'is-drink-save',
      menuClass: 'is-drink-menu',
      placeholderIcon: ICON_DRINK_PLACEHOLDER,
      isSquare: false,
      namePlaceholder: 'tên quán',
      addrPlaceholder: 'địa chỉ',
      pricePlaceholder: 'giá',
      notePlaceholder: 'note',
      emptyColText: 'chưa có quán nào',
      emptyOrbitToast: 'chưa lưu quán nào',
      saveAriaLabel: 'Lưu quán'
    },
    watch: {
      title: 'All I Can Watch',
      helpLabel: 'Help-me IDK what to watch',
      bg: '#F3EFFC',
      sheetBg: '#FAF8FF',
      chip: '#E6DDF8',
      ink: '#221836',
      muted: 'rgba(34, 24, 54, 0.48)',
      accent: '#7C5CE6',
      lineColor: 'rgba(124, 92, 230, 0.24)',
      btnGrad: 'linear-gradient(115deg, #9B72F2 0%, #7C5CE6 60%, #5E60CE 100%)',
      sheetClass: 'is-watch-sheet',
      modalClass: 'is-watch-modal',
      orbitClass: 'is-watch-orbit',
      cancelClass: 'is-watch-cancel',
      saveClass: 'is-watch-save',
      menuClass: 'is-watch-menu',
      placeholderIcon: ICON_WATCH_PLACEHOLDER,
      isSquare: false,
      namePlaceholder: 'tên phim',
      addrPlaceholder: 'nền tảng / nơi xem',
      pricePlaceholder: 'năm / thời lượng',
      notePlaceholder: 'note / cảm nhận',
      emptyColText: 'chưa có phim nào',
      emptyOrbitToast: 'chưa lưu phim nào',
      saveAriaLabel: 'Lưu phim'
    },
    listen: {
      title: 'All I Can Listen',
      helpLabel: 'Help-me IDK what to listen',
      bg: '#EEF8F2',
      sheetBg: '#F8FCF9',
      chip: '#D9F0E2',
      ink: '#132A1F',
      muted: 'rgba(19, 42, 31, 0.48)',
      accent: '#1FA866',
      lineColor: 'rgba(31, 168, 102, 0.24)',
      btnGrad: 'linear-gradient(115deg, #34C77B 0%, #1FA866 60%, #169B7B 100%)',
      sheetClass: 'is-listen-sheet',
      modalClass: 'is-listen-modal',
      orbitClass: 'is-listen-orbit',
      cancelClass: 'is-listen-cancel',
      saveClass: 'is-listen-save',
      menuClass: 'is-listen-menu',
      placeholderIcon: ICON_LISTEN_PLACEHOLDER,
      isSquare: true,
      namePlaceholder: 'tên bài hát / album',
      addrPlaceholder: 'nghệ sĩ / ca sĩ',
      pricePlaceholder: 'album / năm',
      notePlaceholder: 'note / mood',
      emptyColText: 'chưa có bài nhạc nào',
      emptyOrbitToast: 'chưa lưu bài nhạc nào',
      saveAriaLabel: 'Lưu nhạc'
    },
    read: {
      title: 'All I Can Read',
      helpLabel: 'Bốc quote ngẫu nhiên',
      bg: '#F9F3E8',
      sheetBg: '#FDFBF6',
      chip: '#EFE3CE',
      ink: '#2E2216',
      muted: 'rgba(46, 34, 22, 0.48)',
      accent: '#B86B2B',
      lineColor: 'rgba(184, 107, 43, 0.24)',
      btnGrad: 'linear-gradient(115deg, #D48A45 0%, #B86B2B 60%, #985220 100%)',
      sheetClass: 'is-read-sheet',
      modalClass: 'is-read-modal',
      orbitClass: '',
      cancelClass: 'is-read-cancel',
      saveClass: 'is-read-save',
      menuClass: 'is-read-menu',
      placeholderIcon: ICON_READ_PLACEHOLDER,
      isSquare: false,
      isQuoteCard: true,
      namePlaceholder: 'tên sách / tiêu đề',
      addrPlaceholder: 'tác giả / nguồn',
      pricePlaceholder: 'trang / năm (tùy chọn)',
      notePlaceholder: 'trích dẫn / câu quote / đoạn thơ...',
      emptyColText: 'chưa có sách hay quote nào',
      emptyOrbitToast: 'chưa lưu sách hay quote nào',
      saveAriaLabel: 'Lưu trích dẫn'
    },
    remember: {
      title: 'All I Can Remember',
      helpLabel: 'Time Capsule',
      bg: '#FAF0F4',
      sheetBg: '#FFF9FB',
      chip: '#F2DCE5',
      ink: '#2F1A24',
      muted: 'rgba(47, 26, 36, 0.48)',
      accent: '#C95B82',
      lineColor: 'rgba(201, 91, 130, 0.24)',
      btnGrad: 'linear-gradient(115deg, #E3789C 0%, #C95B82 60%, #A94B72 100%)',
      sheetClass: 'is-remember-sheet',
      modalClass: 'is-remember-modal',
      orbitClass: '',
      cancelClass: 'is-remember-cancel',
      saveClass: 'is-remember-save',
      menuClass: 'is-remember-menu',
      placeholderIcon: ICON_REMEMBER_PLACEHOLDER,
      isSquare: false,
      isPolaroid: true,
      namePlaceholder: 'tên khoảnh khắc',
      addrPlaceholder: 'địa điểm (tùy chọn)',
      pricePlaceholder: 'ngày · giờ',
      notePlaceholder: '…',
      emptyColText: 'chưa lưu kỷ niệm nào',
      emptyOrbitToast: 'chưa lưu kỷ niệm nào',
      saveAriaLabel: 'Lưu kỷ niệm'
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

  /* ==================== DATE HELPERS ==================== */
  function pad2(n) { return String(n).padStart(2, '0'); }
  function toDateKey(d) { return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`; }
  function getTodayKey() { return toDateKey(new Date()); }
  function getTomorrowKey() {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return toDateKey(d);
  }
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

  async function compressImageUrl(url, maxWidth = 900, quality = 0.8) {
    if (!url) return null;
    if (String(url).startsWith('data:')) return url;

    // 1) Simple CORS GET (no cache-control header so iOS Safari skips OPTIONS preflight!)
    try {
      const res = await fetch(url, { mode: 'cors' });
      if (res.ok) {
        const blob = await res.blob();
        if (blob && blob.size > 0 && (!blob.type || blob.type.startsWith('image/'))) {
          const dataUrl = await compressImageFile(blob, maxWidth, quality);
          if (dataUrl && String(dataUrl).startsWith('data:image/')) return dataUrl;
        }
      }
    } catch {
      // Fall through to canvas image loader
    }

    // 2) Fallback: load via Image(crossOrigin='anonymous') with cache-busting query param
    return new Promise((resolve) => {
      const sep = url.includes('?') ? '&' : '?';
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        try {
          let w = img.width;
          let h = img.height;
          if (w > maxWidth) {
            h = Math.round((h * maxWidth) / w);
            w = maxWidth;
          }
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          canvas.getContext('2d').drawImage(img, 0, 0, w, h);
          resolve(canvas.toDataURL('image/jpeg', quality));
        } catch {
          resolve(url);
        }
      };
      img.onerror = () => resolve(url);
      img.src = `${url}${sep}_agcors=1`;
    });
  }

  /* ==================== ONLINE MEDIA SEARCH (MUSIC: APPLE MUSIC JSONP · MOVIES: IMDb JSONP + ANILIST + TVMAZE + WIKI / TMDB) ==================== */
  let jsonpSeq = 0;

  function loadJsonp(url, callbackName, timeoutMs = 8000) {
    return new Promise((resolve) => {
      let settled = false;
      const script = document.createElement('script');
      script.async = true;

      const prevCb = window[callbackName];
      const cleanup = () => {
        if (window[callbackName] === handler) {
          if (typeof prevCb === 'function') window[callbackName] = prevCb;
          else { try { delete window[callbackName]; } catch { window[callbackName] = undefined; } }
        }
        script.remove();
      };

      const finish = (data) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        cleanup();
        resolve(data);
      };

      const handler = (data) => finish(data);
      window[callbackName] = handler;

      const timer = setTimeout(() => finish(null), timeoutMs);
      script.onerror = () => finish(null);
      script.src = url;
      document.head.appendChild(script);
    });
  }

  function stripHtmlTags(html) {
    return String(html || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  }

  async function lookupMusicCoverOnline(title, artist = '', album = '') {
    const qFull = [title, artist].filter(Boolean).join(' ').trim();
    if (!qFull) return null;

    // 1) Lightweight single iTunes lookup (simple GET, no preflight)
    try {
      const res = await fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(qFull)}&media=music&country=vn&limit=3`);
      if (res.ok) {
        const json = JSON.parse(await res.text());
        const hit = Array.isArray(json?.results) ? json.results.find((r) => r.artworkUrl100) : null;
        if (hit?.artworkUrl100) return hit.artworkUrl100.replace(/\/\d+x\d+bb\./, '/600x600bb.');
      }
    } catch {}

    // 2) Wikipedia pageimages (500px square covers, CORS *, works even when Apple is blocked)
    for (const lang of ['en', 'vi']) {
      try {
        const qWiki = [album || title, artist, lang === 'vi' ? 'album bài hát' : 'album song'].filter(Boolean).join(' ');
        const url = `https://${lang}.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(qWiki)}&gsrlimit=3&prop=pageimages&piprop=thumbnail&pithumbsize=500&format=json&origin=*`;
        const res = await fetch(url);
        if (res.ok) {
          const json = await res.json();
          const pages = Object.values(json?.query?.pages || {}).sort((a, b) => (a.index || 9) - (b.index || 9));
          const hit = pages.find((pg) => pg.thumbnail?.source);
          if (hit?.thumbnail?.source) return hit.thumbnail.source;
        }
      } catch {}
    }

    // 3) MusicBrainz + Cover Art Archive (official 500px album covers, CORS *)
    try {
      const mbTerm = [album || title, artist].filter(Boolean).join(' ');
      const mbRes = await fetch(`https://musicbrainz.org/ws/2/release/?query=${encodeURIComponent(mbTerm)}&fmt=json&limit=4`);
      if (mbRes.ok) {
        const mbJson = await mbRes.json();
        const rels = Array.isArray(mbJson?.releases) ? mbJson.releases : [];
        for (const rel of rels.slice(0, 3)) {
          if (!rel?.id) continue;
          const caaUrl = `https://coverartarchive.org/release/${rel.id}/front-500`;
          const probe = await fetch(caaUrl, { method: 'HEAD' }).catch(() => null);
          if (probe && probe.ok) return caaUrl;
        }
      }
    } catch {}

    return null;
  }

  async function searchMusicOnline(query) {
    const q = String(query || '').trim();
    if (!q) return [];

    // 0) Direct Spotify link support (open.spotify.com/track|album -> instant 640px official cover via oEmbed!)
    if (/open\.spotify\.com\/(track|album)/i.test(q)) {
      try {
        const res = await fetch(`https://open.spotify.com/oembed?url=${encodeURIComponent(q)}`);
        if (res.ok) {
          const j = await res.json();
          if (j?.title) {
            return [{
              title: j.title,
              address: j.author_name || '',
              price: '',
              note: '',
              thumbUrl: j.thumbnail_url || '',
              coverUrl: j.thumbnail_url || '',
              badge: 'Spotify',
              sub: j.author_name || 'Spotify',
              genreHints: []
            }];
          }
        }
      } catch {}
    }

    // 1) Primary: Clean simple CORS GET to Apple Music / iTunes (NO cache:'no-store' -> zero OPTIONS preflight;
    //    only 2 requests max so Apple never rate-limits on iPhone IP!)
    const fetchItunesSimple = async (country, entity, limit) => {
      const url = `https://itunes.apple.com/search?term=${encodeURIComponent(q)}&media=music&entity=${entity}&country=${country}&limit=${limit}`;
      try {
        const res = await fetch(url);
        if (!res.ok) return null;
        const text = await res.text();
        const json = JSON.parse(text);
        return Array.isArray(json?.results) ? json.results : [];
      } catch {
        return null;
      }
    };

    const [vnAlbums, vnSongs] = await Promise.all([
      fetchItunesSimple('vn', 'album', 6),
      fetchItunesSimple('vn', 'song', 8)
    ]);

    const allAlbums = Array.isArray(vnAlbums) ? vnAlbums : [];
    const allSongs = Array.isArray(vnSongs) ? vnSongs : [];
    const raw = [];
    const maxLen = Math.max(allAlbums.length, allSongs.length);
    for (let i = 0; i < maxLen; i++) {
      if (i < allAlbums.length) raw.push(allAlbums[i]);
      if (i < allSongs.length) raw.push(allSongs[i]);
    }

    const seen = new Set();
    const out = [];
    raw.forEach((r) => {
      const isAlbum = r.wrapperType === 'collection';
      const title = (isAlbum ? r.collectionName : r.trackName) || r.collectionName || '';
      const artist = r.artistName || '';
      if (!title) return;
      const key = `${normalizeSearchText(title)}|${normalizeSearchText(artist)}|${isAlbum ? 'a' : 's'}`;
      if (seen.has(key)) return;
      seen.add(key);

      const year = r.releaseDate ? String(r.releaseDate).slice(0, 4) : '';
      const album = r.collectionName && r.collectionName !== title ? r.collectionName : '';
      const priceStr = [album, year].filter(Boolean).join(' · ');
      const thumbUrl = r.artworkUrl100 || r.artworkUrl60 || '';
      const coverUrl = thumbUrl ? thumbUrl.replace(/\/\d+x\d+bb\./, '/600x600bb.') : '';
      const genre = r.primaryGenreName || '';

      out.push({
        title,
        address: artist,
        price: priceStr,
        note: '',
        thumbUrl,
        coverUrl,
        badge: isAlbum ? 'Album' : (year || 'Nhạc'),
        sub: [artist, year].filter(Boolean).join(' · '),
        genreHints: [genre, isAlbum ? 'Album' : '']
      });
    });

    // 2) Fallback when iTunes is unavailable/empty: Wikipedia Album Covers + LRCLIB tracks
    if (out.length === 0) {
      const [wikiRes, lrcRes] = await Promise.all([
        fetch(`https://en.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(`${q} album song`)}&gsrlimit=4&prop=pageimages|extracts&piprop=thumbnail&pithumbsize=500&exintro=1&explaintext=1&exsentences=1&format=json&origin=*`)
          .then((r) => (r.ok ? r.json() : null))
          .then((json) => Object.values(json?.query?.pages || {})
            .sort((a, b) => (a.index || 9) - (b.index || 9))
            .filter((pg) => pg.thumbnail?.source && /album|song|single|ep|singer|rapper|band|music/i.test(`${pg.title || ''} ${pg.extract || ''}`))
            .map((pg) => {
              const clean = String(pg.title || '').replace(/\s*\([^)]*\)\s*$/g, '').trim();
              const isAlb = /album|ep/i.test(`${pg.title || ''} ${pg.extract || ''}`);
              return {
                title: clean || pg.title,
                address: '',
                price: '',
                note: '',
                thumbUrl: pg.thumbnail.source,
                coverUrl: pg.thumbnail.source,
                badge: isAlb ? 'Album' : 'Nhạc',
                sub: pg.title,
                genreHints: []
              };
            })).catch(() => []),
        fetch(`https://lrclib.net/api/search?q=${encodeURIComponent(q)}`, { mode: 'cors' })
          .then((r) => (r.ok ? r.json() : []))
          .then((list) => (Array.isArray(list) ? list.slice(0, 8) : []).map((r) => ({
            title: r.trackName || r.name || '',
            address: r.artistName || '',
            price: r.albumName && r.albumName !== (r.trackName || r.name) ? r.albumName : '',
            note: '',
            thumbUrl: '',
            coverUrl: '',
            badge: 'Nhạc',
            sub: [r.artistName, r.albumName].filter(Boolean).join(' · '),
            genreHints: []
          }))).catch(() => [])
      ]);

      [...wikiRes, ...lrcRes].forEach((item) => {
        if (!item.title) return;
        const key = `${normalizeSearchText(item.title)}|${normalizeSearchText(item.address)}`;
        if (seen.has(key)) return;
        seen.add(key);
        out.push(item);
      });
    }

    return out.slice(0, 12);
  }

  async function searchMoviesWithImdbJsonp(query) {
    const slug = normalizeSearchText(query)
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 40);
    if (!slug || !/[a-z0-9]/.test(slug[0])) return [];

    const url = `https://sg.media-imdb.com/suggests/${slug[0]}/${slug}.json`;
    const json = await loadJsonp(url, `imdb$${slug}`, 8000);
    const list = Array.isArray(json?.d) ? json.d : [];

    return list
      .filter((item) => item && typeof item.id === 'string' && item.id.startsWith('tt') && item.l)
      .map((item) => {
        const qType = String(item.q || '');
        const isTv = /tv|series|mini/i.test(qType);
        const year = item.y ? String(item.y) : '';
        const rawImg = Array.isArray(item.i) && typeof item.i[0] === 'string' ? item.i[0] : '';
        const thumbUrl = rawImg ? rawImg.replace(/\._V1_[^.]*\./, '._V1_UX220_.') : '';
        const coverUrl = rawImg ? rawImg.replace(/\._V1_[^.]*\./, '._V1_UX640_.') : '';
        return {
          title: item.l,
          address: isTv ? 'Phim bộ' : 'Phim lẻ',
          price: year,
          note: '',
          thumbUrl,
          coverUrl,
          badge: isTv ? 'Phim bộ' : 'Phim lẻ',
          sub: [year, item.s || ''].filter(Boolean).join(' · '),
          genreHints: [isTv ? 'Phim bộ' : 'Phim lẻ']
        };
      });
  }

  async function searchMoviesWithTmdb(query, apiKey) {
    const url = `https://api.themoviedb.org/3/search/multi?api_key=${encodeURIComponent(apiKey)}&language=vi-VN&query=${encodeURIComponent(query)}&include_adult=false`;
    const res = await fetch(url);
    if (!res.ok) return [];
    const json = await res.json();
    const list = Array.isArray(json.results) ? json.results : [];
    return list
      .filter((r) => r.media_type === 'movie' || r.media_type === 'tv')
      .slice(0, 12)
      .map((r) => {
        const isTv = r.media_type === 'tv';
        const title = r.title || r.name || r.original_title || r.original_name || '';
        const date = r.release_date || r.first_air_date || '';
        const year = date ? date.slice(0, 4) : '';
        const poster = r.poster_path ? `https://image.tmdb.org/t/p/w500${r.poster_path}` : '';
        const thumb = r.poster_path ? `https://image.tmdb.org/t/p/w185${r.poster_path}` : '';
        const rating = r.vote_average ? `★ ${Number(r.vote_average).toFixed(1)}` : '';
        return {
          title,
          address: isTv ? 'Phim bộ' : 'Phim lẻ',
          price: [year, rating].filter(Boolean).join(' · '),
          note: '',
          thumbUrl: thumb,
          coverUrl: poster,
          badge: isTv ? 'Phim bộ' : 'Phim lẻ',
          sub: [year, rating].filter(Boolean).join(' · '),
          genreHints: [isTv ? 'Phim bộ' : 'Phim lẻ']
        };
      });
  }

  async function searchMoviesFree(query) {
    const imdbPromise = searchMoviesWithImdbJsonp(query).catch(() => []);

    const aniPromise = fetch('https://graphql.anilist.co', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        query: 'query($s:String){Page(perPage:4){media(search:$s,type:ANIME){title{romaji english} startDate{year} episodes format genres coverImage{medium large}}}}',
        variables: { s: query }
      })
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        const list = json?.data?.Page?.media || [];
        return list.map((m) => {
          const title = m.title?.english || m.title?.romaji || '';
          const year = m.startDate?.year ? String(m.startDate.year) : '';
          const eps = m.episodes ? `${m.episodes} tập` : '';
          const isMovie = m.format === 'MOVIE';
          return {
            title,
            address: 'Anime',
            price: [year, eps].filter(Boolean).join(' · '),
            note: '',
            thumbUrl: m.coverImage?.medium || '',
            coverUrl: m.coverImage?.large || m.coverImage?.medium || '',
            badge: 'Anime',
            sub: [year, eps].filter(Boolean).join(' · '),
            genreHints: ['Anime', isMovie ? 'Phim lẻ' : 'Phim bộ', ...(Array.isArray(m.genres) ? m.genres : [])]
          };
        });
      }).catch(() => []);

    const tvPromise = fetch(`https://api.tvmaze.com/search/shows?q=${encodeURIComponent(query)}`)
      .then((r) => (r.ok ? r.json() : []))
      .then((arr) => (Array.isArray(arr) ? arr.slice(0, 4) : []).map((entry) => {
        const s = entry.show || {};
        const year = s.premiered ? String(s.premiered).slice(0, 4) : '';
        const platform = s.webChannel?.name || s.network?.name || 'Phim bộ';
        const runtime = s.averageRuntime ? `${s.averageRuntime}p/tập` : '';
        return {
          title: s.name || '',
          address: platform,
          price: [year, runtime].filter(Boolean).join(' · '),
          note: '',
          thumbUrl: s.image?.medium || '',
          coverUrl: s.image?.original || s.image?.medium || '',
          badge: 'Series',
          sub: [platform, year].filter(Boolean).join(' · '),
          genreHints: ['Phim bộ', ...(Array.isArray(s.genres) ? s.genres : [])]
        };
      })).catch(() => []);

    const viWikiPromise = fetch(`https://vi.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(`${query} phim`)}&gsrlimit=4&prop=pageimages|extracts&piprop=thumbnail&pithumbsize=500&exintro=1&explaintext=1&exsentences=2&format=json&origin=*`)
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        const pages = Object.values(json?.query?.pages || {});
        return pages
          .filter((pg) => {
            const txt = `${pg.title || ''} ${pg.extract || ''}`.toLowerCase();
            return txt.includes('phim') || txt.includes('điện ảnh');
          })
          .map((pg) => {
            const cleanTitle = String(pg.title || '').replace(/\s*\([^)]*(?:phim|film|movie|series)[^)]*\)\s*$/i, '').trim();
            const extract = String(pg.extract || '').trim();
            const yearMatch = extract.match(/\b(19\d{2}|20\d{2})\b/);
            const year = yearMatch ? yearMatch[1] : '';
            const imgUrl = pg.thumbnail?.source || '';
            return {
              title: cleanTitle || pg.title || '',
              address: 'Phim lẻ',
              price: year,
              note: '',
              thumbUrl: imgUrl,
              coverUrl: imgUrl,
              badge: 'Phim VN',
              sub: [year, 'Wiki VN'].filter(Boolean).join(' · '),
              genreHints: ['Phim lẻ']
            };
          });
      }).catch(() => []);

    const [imdbRes, aniRes, tvRes, viWikiRes] = await Promise.all([
      imdbPromise,
      aniPromise,
      tvPromise,
      viWikiPromise
    ]);

    // Prioritize IMDb (covers virtually all global movies & series), then Anime, TVMaze, and Vietnamese Wiki
    const combined = [...imdbRes, ...aniRes, ...tvRes, ...viWikiRes];
    const seen = new Set();
    const out = [];
    combined.forEach((it) => {
      if (!it.title) return;
      const key = `${normalizeSearchText(it.title)}|${(it.price || '').slice(0, 4)}`;
      if (seen.has(key)) return;
      seen.add(key);
      out.push(it);
    });
    return out.slice(0, 12);
  }

  async function searchMoviesOnline(query) {
    const q = String(query || '').trim();
    if (!q) return [];
    const tmdbKey = loadTmdbKey();
    if (tmdbKey) {
      const tmdbRes = await searchMoviesWithTmdb(q, tmdbKey).catch(() => []);
      if (tmdbRes.length > 0) return tmdbRes;
    }
    return searchMoviesFree(q);
  }

  function matchCatsFromHints(kind, hints) {
    const available = state.placeCats[kind] || [];
    if (!hints || hints.length === 0 || available.length === 0) return [];
    const joined = normalizeSearchText(hints.join(' '));
    const matched = [];
    const checks = [
      { keys: ['anime'], match: ['anime'] },
      { keys: ['phim bo', 'series', 'tv'], match: ['phim bo'] },
      { keys: ['phim le', 'movie', 'film'], match: ['phim le'] },
      { keys: ['action', 'hanh dong', 'adventure', 'sci-fi'], match: ['hanh dong'] },
      { keys: ['comedy', 'hai', 'chill', 'slice of life'], match: ['hai', 'chill'] },
      { keys: ['horror', 'kinh di', 'thriller'], match: ['kinh di'] },
      { keys: ['romance', 'tinh cam', 'drama'], match: ['tinh cam'] },
      { keys: ['pop', 'v-pop', 'k-pop'], match: ['pop'] },
      { keys: ['hip-hop', 'rap'], match: ['rap', 'hip-hop'] },
      { keys: ['indie', 'alternative', 'singer/songwriter'], match: ['indie'] },
      { keys: ['ballad', 'r&b', 'soul', 'acoustic'], match: ['ballad'] },
      { keys: ['chill', 'lo-fi', 'lofi', 'electronic', 'ambient'], match: ['chill'] }
    ];
    available.forEach((cat) => {
      const nc = normalizeSearchText(cat);
      if (joined.includes(nc)) {
        if (!matched.includes(cat)) matched.push(cat);
        return;
      }
      checks.forEach((rule) => {
        if (rule.keys.some((k) => joined.includes(k)) && rule.match.some((m) => nc.includes(m))) {
          if (!matched.includes(cat)) matched.push(cat);
        }
      });
    });
    return matched;
  }

  /* ==================== PERSISTENT MEDIA & NOTIFICATION PERMISSION MEMORY ==================== */
  function loadRememberedPermissions() {
    try {
      const raw = localStorage.getItem(PERMISSIONS_STORAGE_KEY);
      if (!raw) return { mic: false, camera: false, photo: false, notif: false };
      const p = JSON.parse(raw);
      return {
        mic: Boolean(p && p.mic),
        camera: Boolean(p && p.camera),
        photo: Boolean(p && p.photo),
        notif: Boolean(p && p.notif)
      };
    } catch {
      return { mic: false, camera: false, photo: false, notif: false };
    }
  }

  function saveRememberedPermissions() {
    if (!state || !state.permissions) return;
    try {
      localStorage.setItem(PERMISSIONS_STORAGE_KEY, JSON.stringify(state.permissions));
    } catch {}
  }

  function markAppPermissionGranted(kind, granted = true) {
    if (!state || !state.permissions || !(kind in state.permissions)) return;
    const nextVal = Boolean(granted);
    if (state.permissions[kind] === nextVal) return;
    state.permissions[kind] = nextVal;
    saveRememberedPermissions();
  }

  let activeMediaPickerHandler = null;
  function bindGlobalMediaInputs(handler) {
    activeMediaPickerHandler = typeof handler === 'function' ? handler : null;
  }

  function initGlobalMediaPickers() {
    if (els.globalPhotoInput) {
      els.globalPhotoInput.addEventListener('change', (e) => {
        const files = e.target.files;
        if (files && files.length > 0) {
          markAppPermissionGranted('photo', true);
          if (typeof activeMediaPickerHandler === 'function') {
            activeMediaPickerHandler(files, false);
          }
        }
        e.target.value = '';
      });
    }
    if (els.globalCameraInput) {
      els.globalCameraInput.addEventListener('change', (e) => {
        const files = e.target.files;
        if (files && files.length > 0) {
          markAppPermissionGranted('camera', true);
          if (typeof activeMediaPickerHandler === 'function') {
            activeMediaPickerHandler(files, true);
          }
        }
        e.target.value = '';
      });
    }
  }

  function syncBrowserPermissionStatesSilently() {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      if (Notification.permission === 'granted') markAppPermissionGranted('notif', true);
      else if (Notification.permission === 'denied') markAppPermissionGranted('notif', false);
    }
    if (!navigator.permissions || typeof navigator.permissions.query !== 'function') return;
    [
      { apiName: 'microphone', key: 'mic' },
      { apiName: 'camera', key: 'camera' }
    ].forEach(({ apiName, key }) => {
      try {
        navigator.permissions.query({ name: apiName }).then((status) => {
          if (!status) return;
          if (status.state === 'granted') markAppPermissionGranted(key, true);
          else if (status.state === 'denied') markAppPermissionGranted(key, false);
          status.onchange = () => {
            if (status.state === 'granted') markAppPermissionGranted(key, true);
            else if (status.state === 'denied') markAppPermissionGranted(key, false);
          };
        }).catch(() => {});
      } catch {}
    });
  }

  /* ==================== STATE ==================== */
  let state = {
    lang: loadLanguage(),
    permissions: loadRememberedPermissions(),
    activeCard: 0,
    budgetItems: loadBudgetItems(),
    budgetHistory: null,
    todoItems: loadTodoItems(),
    todoTrash: loadTodoTrash(),
    dailyTemplates: loadDailyTemplates(),
    todoScope: loadTodoScope(),
    todoOverviewBucket: null,
    lastTodoAddScope: 'personal',
    isHoldingTodoScope: false,
    lastTodoScopeGestureEnd: 0,
    placeCats: loadPlaceCats(),
    places: { eat: [], drink: [], watch: [], listen: [], read: [], remember: [] },
    placeTrash: { eat: [], drink: [], watch: [], listen: [], read: [], remember: [] },
    loveRankings: loadLoveRankings(),
    soul: null,
    soulDetailFromGallery: false,
    thinkItems: [],
    thinkSearchQuery: '',
    isThinkSearchOpen: false,
    activeThinkDetailId: null,
    expandedThinkId: null,
    gardenItems: [],
    expandedGardenId: null,
    isGardenSearchOpen: false,
    gardenSearchQuery: '',
    gardenFilterCat: '__all__',
    isGardenFilterDdOpen: false,
    gardenSortBy: 'category',
    expandedGardenModalId: null,
    defineItems: [],
    defineMeta: { highlightId: '', rotatedAt: 0 },
    expandedDefineId: null,
    expandedDefineModalId: null,
    defineSortBy: 'recent',
    defineModalGroupBy: 'az',
    defineModalFullRead: true,
    isDefineSearchOpen: false,
    defineSearchQuery: '',
    justShuffledDefineHl: false,
    expandedBudgetId: null,
    expandedTodoId: null,
    addingLittleForId: null,
    justStarredTodoId: null,
    todoViewDateKey: getTodayKey(),
    lastTodoRolloverDateKey: '',
    todoFilterDoneOnly: false,
    selectedCat: 'food',
    sheetMode: null,
    statsMonthKey: null,
    todoStatsRange: 'day',
    isDraggingTodo: false,
    lastTodoDragEnd: 0,
    isDraggingGarden: false,
    lastGardenDragEnd: 0,
    isDraggingPlace: false,
    lastPlaceDragEnd: 0,
    isDraggingOverview: false,
    lastOverviewDragEnd: 0,
    isDeckCardsOpen: false,
    isOverviewOpen: false,
    isOverviewSearchOpen: false,
    overviewSearchQuery: '',
    userDecks: [],
    activeDeckId: 'deck_original',
    trialCardId: null,
    deckSubStack: [],
    hubRecShelfIndex: 1,
    isOnboardingOpen: false,
    onboardingStep: 0,
    onboardingPickedDeckId: 'rec_qol',
    activeModalType: null,
    activeCollectionsKind: null,
    activeDetailCtx: null,
    isColSearchOpen: false,
    colSearchQuery: '',
    colFilterCat: '__all__',
    isColFilterDdOpen: false,
    planYear: new Date().getFullYear(),
    planMonth: new Date().getMonth(),
    planSelectedDate: getTodayKey(),
    planViewMode: 'days',
    orbitKind: 'eat',
    orbitSelectedCats: [],
    isOrbitCatMenuOpen: false,
    orbitRotations: [0, 0, 0],
    isOrbitSpinning: false
  };

  const els = {
    bgLayer: document.getElementById('bgLayer'),
    topEdgeFill: document.getElementById('topEdgeFill'),
    fixedBottomSentinel: document.getElementById('fixedBottomSentinel'),
    iosFocusProxy: document.getElementById('iosFocusProxy'),
    globalPhotoInput: document.getElementById('globalPhotoInput'),
    globalCameraInput: document.getElementById('globalCameraInput'),
    splash: document.getElementById('splash'),
    cardSplash: document.getElementById('cardSplash'),
    cardSplashTint: document.getElementById('cardSplashTint'),
    cardSplashTitle: document.getElementById('cardSplashTitle'),
    app: document.getElementById('app'),
    btnBackToHub: document.getElementById('btnBackToHub'),
    btnTrialAddToDeck: document.getElementById('btnTrialAddToDeck'),
    themeColorMeta: document.getElementById('themeColorMeta'),
    cardDeck: document.getElementById('cardDeck'),
    budgetAmount: document.getElementById('budgetAmount'),
    ledger: document.getElementById('ledger'),
    btnPlus: document.getElementById('btnPlus'),
    btnMinus: document.getElementById('btnMinus'),
    btnBudgetUndo: document.getElementById('btnBudgetUndo'),
    btnBudgetRedo: document.getElementById('btnBudgetRedo'),
    btnTodoScope: document.getElementById('btnTodoScope'),
    todoScopeLabel: document.getElementById('todoScopeLabel'),
    todoScopeOverlay: document.getElementById('todoScopeOverlay'),
    todoScopeGuideSvg: document.getElementById('todoScopeGuideSvg'),
    todoScopeStage: document.getElementById('todoScopeStage'),
    todoStage: document.getElementById('todoStage'),
    todoOverviewStats: document.getElementById('todoOverviewStats'),
    todoAddWrap: document.getElementById('todoAddWrap'),
    btnAddTodo: document.getElementById('btnAddTodo'),
    todoFilterChipWrap: document.getElementById('todoFilterChipWrap'),
    btnClearTodoFilter: document.getElementById('btnClearTodoFilter'),
    todoList: document.getElementById('todoList'),
    todoDateNav: document.getElementById('todoDateNav'),
    btnTodoPrevDay: document.getElementById('btnTodoPrevDay'),
    btnTodoDateBox: document.getElementById('btnTodoDateBox'),
    todoDateBoxText: document.getElementById('todoDateBoxText'),
    btnTodoNextDay: document.getElementById('btnTodoNextDay'),
    eatCount: document.getElementById('eatCount'),
    eatGrid: document.getElementById('eatGrid'),
    btnAddEat: document.getElementById('btnAddEat'),
    drinkCount: document.getElementById('drinkCount'),
    drinkGrid: document.getElementById('drinkGrid'),
    btnAddDrink: document.getElementById('btnAddDrink'),
    watchCount: document.getElementById('watchCount'),
    watchGrid: document.getElementById('watchGrid'),
    btnAddWatch: document.getElementById('btnAddWatch'),
    listenCount: document.getElementById('listenCount'),
    listenGrid: document.getElementById('listenGrid'),
    btnAddListen: document.getElementById('btnAddListen'),
    soulSubMeta: document.getElementById('soulSubMeta'),
    soulStage: document.getElementById('soulStage'),
    readCount: document.getElementById('readCount'),
    readGrid: document.getElementById('readGrid'),
    btnAddRead: document.getElementById('btnAddRead'),
    rememberCount: document.getElementById('rememberCount'),
    rememberGrid: document.getElementById('rememberGrid'),
    btnAddRemember: document.getElementById('btnAddRemember'),
    btnAddThink: document.getElementById('btnAddThink'),
    thinkList: document.getElementById('thinkList'),
    btnAddGarden: document.getElementById('btnAddGarden'),
    gardenNotifWrap: document.getElementById('gardenNotifWrap'),
    btnGardenEnableNotif: document.getElementById('btnGardenEnableNotif'),
    gardenList: document.getElementById('gardenList'),
    btnAddDefine: document.getElementById('btnAddDefine'),
    defineStage: document.getElementById('defineStage'),
    bottomStamp: document.getElementById('bottomStamp'),
    btnMenu: document.getElementById('btnMenu'),
    pageDots: document.getElementById('pageDots'),
    modalView: document.getElementById('modalView'),
    modalTitle: document.getElementById('modalTitle'),
    modalBody: document.getElementById('modalBody'),
    btnSearchCollections: document.getElementById('btnSearchCollections'),
    btnManageCats: document.getElementById('btnManageCats'),
    btnSoulBook: document.getElementById('btnSoulBook'),
    btnTrashCollections: document.getElementById('btnTrashCollections'),
    btnDetailFav: document.getElementById('btnDetailFav'),
    btnDetailShare: document.getElementById('btnDetailShare'),
    btnCloseModal: document.getElementById('btnCloseModal'),
    orbitView: document.getElementById('orbitView'),
    orbitSvg: document.getElementById('orbitSvg'),
    orbitCatBar: document.getElementById('orbitCatBar'),
    btnCloseOrbit: document.getElementById('btnCloseOrbit'),
    btnSurpriseMe: document.getElementById('btnSurpriseMe'),
    winnerOverlay: document.getElementById('winnerOverlay'),
    winnerCard: document.getElementById('winnerCard'),
    confirmPopupOverlay: document.getElementById('confirmPopupOverlay'),
    confirmPopupCard: document.getElementById('confirmPopupCard'),
    shareOverlay: document.getElementById('shareOverlay'),
    shareCard: document.getElementById('shareCard'),
    deckCardsScreen: document.getElementById('deckCardsScreen'),
    deckCardsInner: document.getElementById('deckCardsInner'),
    deckCardsSwatch: document.getElementById('deckCardsSwatch'),
    deckCardsTitle: document.getElementById('deckCardsTitle'),
    deckCardsMeta: document.getElementById('deckCardsMeta'),
    deckCardsGrid: document.getElementById('deckCardsGrid'),
    deckCardsFooter: document.getElementById('deckCardsFooter'),
    btnDeckCardsToHub: document.getElementById('btnDeckCardsToHub'),
    deckCardsHubBtnLabel: document.getElementById('deckCardsHubBtnLabel'),
    deckCardsTrashZone: document.getElementById('deckCardsTrashZone'),
    deckCardsTrashLabel: document.getElementById('deckCardsTrashLabel'),
    overviewScreen: document.getElementById('overviewScreen'),
    overviewInner: document.getElementById('overviewInner'),
    deckHubRoot: document.getElementById('deckHubRoot'),
    overviewFooter: document.getElementById('overviewFooter'),
    overviewSearchBar: document.getElementById('overviewSearchBar'),
    overviewSearchInput: document.getElementById('overviewSearchInput'),
    overviewSearchClear: document.getElementById('overviewSearchClear'),
    overviewGrid: document.getElementById('overviewGrid'),
    appVersionTag: document.getElementById('appVersionTag'),
    btnOverviewSearch: document.getElementById('btnOverviewSearch'),
    btnOverviewSettings: document.getElementById('btnOverviewSettings'),
    deckSubView: document.getElementById('deckSubView'),
    btnDeckSubBack: document.getElementById('btnDeckSubBack'),
    deckSubTitle: document.getElementById('deckSubTitle'),
    deckSubRightSlot: document.getElementById('deckSubRightSlot'),
    deckSubBody: document.getElementById('deckSubBody'),
    onboardingOverlay: document.getElementById('onboardingOverlay'),
    onboardingInner: document.getElementById('onboardingInner'),
    overlay: document.getElementById('overlay'),
    sheetPanel: document.getElementById('sheetPanel'),
    sheetBody: document.getElementById('sheetBody'),
    pencilGuideOverlay: document.getElementById('pencilGuideOverlay'),
    pencilGuideSvg: document.getElementById('pencilGuideSvg'),
    pencilGuideTargetOverlay: document.getElementById('pencilGuideTargetOverlay'),
    pencilGuideCounter: document.getElementById('pencilGuideCounter'),
    btnPencilGuideSkip: document.getElementById('btnPencilGuideSkip'),
    pencilGuideNote: document.getElementById('pencilGuideNote'),
    photoFullOverlay: document.getElementById('photoFullOverlay'),
    photoFullCounter: document.getElementById('photoFullCounter'),
    btnPhotoFullSave: document.getElementById('btnPhotoFullSave'),
    btnPhotoFullClose: document.getElementById('btnPhotoFullClose'),
    photoFullStage: document.getElementById('photoFullStage'),
    photoFullImg: document.getElementById('photoFullImg'),
    photoFullStrip: document.getElementById('photoFullStrip'),
    photoSaveMenuOverlay: document.getElementById('photoSaveMenuOverlay'),
    photoSaveMenuCard: document.getElementById('photoSaveMenuCard'),
    cropOverlay: document.getElementById('cropOverlay'),
    cropStage: document.getElementById('cropStage'),
    cropFrame: document.getElementById('cropFrame'),
    cropImg: document.getElementById('cropImg'),
    cropRatios: document.getElementById('cropRatios'),
    cropZoomSlider: document.getElementById('cropZoomSlider'),
    btnCropCancel: document.getElementById('btnCropCancel'),
    btnCropOriginal: document.getElementById('btnCropOriginal'),
    btnCropApply: document.getElementById('btnCropApply'),
    soulRemindBanner: document.getElementById('soulRemindBanner'),
    btnSoulRemindOpen: document.getElementById('btnSoulRemindOpen'),
    soulRemindText: document.getElementById('soulRemindText'),
    btnSoulRemindClose: document.getElementById('btnSoulRemindClose'),
    toast: document.getElementById('toast')
  };

  /* ==================== STORAGE ==================== */
  function loadTodoTrash() {
    try {
      const raw = localStorage.getItem(TODO_TRASH_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.filter((x) => x && typeof x === 'object' && x.id) : [];
    } catch { return []; }
  }

  function saveTodoTrash() {
    try { localStorage.setItem(TODO_TRASH_KEY, JSON.stringify((state.todoTrash || []).slice(0, 80))); } catch {}
  }

  function moveTodoItemToTrash(item) {
    if (!item || !item.id) return;
    if (!Array.isArray(state.todoTrash)) state.todoTrash = [];
    const copy = { ...item, deletedAt: new Date().toISOString() };
    state.todoTrash = [copy, ...state.todoTrash.filter((x) => x.id !== item.id)].slice(0, 80);
    saveTodoTrash();
  }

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

  function cloneBudgetItems(items) {
    if (!Array.isArray(items)) return [];
    const fallbackMonth = getCurrentMonthInfo().key;
    return items.map((item) => ({
      ...item,
      monthKey: item.monthKey || fallbackMonth,
      countsTowardBudget: item.countsTowardBudget !== false
    }));
  }

  function budgetSnapshotsEqual(a, b) {
    if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) {
      const x = a[i];
      const y = b[i];
      if (
        x.id !== y.id ||
        x.type !== y.type ||
        x.amount !== y.amount ||
        x.note !== y.note ||
        x.cat !== y.cat ||
        x.monthKey !== y.monthKey ||
        (x.countsTowardBudget !== false) !== (y.countsTowardBudget !== false)
      ) {
        return false;
      }
    }
    return true;
  }

  function loadBudgetHistory(initialItems) {
    try {
      const raw = localStorage.getItem(BUDGET_HISTORY_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.stack) && parsed.stack.length > 0) {
          const stack = parsed.stack.map((entry) => ({
            items: cloneBudgetItems(entry?.items),
            label: String(entry?.label || '')
          }));
          let index = typeof parsed.index === 'number' ? parsed.index : (stack.length - 1);
          index = Math.max(0, Math.min(stack.length - 1, index));
          if (!budgetSnapshotsEqual(stack[index].items, initialItems)) {
            const trimmed = stack.slice(0, index + 1);
            trimmed.push({ items: cloneBudgetItems(initialItems), label: '' });
            while (trimmed.length > BUDGET_HISTORY_MAX) trimmed.shift();
            return { stack: trimmed, index: trimmed.length - 1 };
          }
          return { stack, index };
        }
      }
    } catch {}

    // First-time history seed: if the current month has items reset to 0 (countsTowardBudget === false),
    // seed snapshot 0 with pre-Reset active items so the user can immediately Undo that accidental Reset!
    const curMonthKey = getCurrentMonthInfo().key;
    const hasResetThisMonth = Array.isArray(initialItems) &&
      initialItems.some((it) => it.monthKey === curMonthKey && it.countsTowardBudget === false);
    if (hasResetThisMonth) {
      const preResetItems = cloneBudgetItems(initialItems).map((it) => (
        it.monthKey === curMonthKey ? { ...it, countsTowardBudget: true } : it
      ));
      const seeded = {
        stack: [
          { items: preResetItems, label: 'Trước Reset' },
          { items: cloneBudgetItems(initialItems), label: 'Reset' }
        ],
        index: 1
      };
      try { localStorage.setItem(BUDGET_HISTORY_KEY, JSON.stringify(seeded)); } catch {}
      return seeded;
    }

    const base = {
      stack: [{ items: cloneBudgetItems(initialItems), label: '' }],
      index: 0
    };
    try { localStorage.setItem(BUDGET_HISTORY_KEY, JSON.stringify(base)); } catch {}
    return base;
  }

  function saveBudgetHistory() {
    if (!state.budgetHistory) return;
    try { localStorage.setItem(BUDGET_HISTORY_KEY, JSON.stringify(state.budgetHistory)); } catch {}
  }

  function updateBudgetHistoryButtons() {
    const h = state.budgetHistory;
    const canUndo = Boolean(h && h.index > 0);
    const canRedo = Boolean(h && h.index < h.stack.length - 1);
    if (els.btnBudgetUndo) els.btnBudgetUndo.disabled = !canUndo;
    if (els.btnBudgetRedo) els.btnBudgetRedo.disabled = !canRedo;
  }

  function recordBudgetHistorySnapshot(label = '') {
    if (!state.budgetHistory || !Array.isArray(state.budgetHistory.stack)) {
      state.budgetHistory = { stack: [{ items: cloneBudgetItems(state.budgetItems), label }], index: 0 };
      saveBudgetHistory();
      updateBudgetHistoryButtons();
      return;
    }
    const nextStack = state.budgetHistory.stack.slice(0, state.budgetHistory.index + 1);
    nextStack.push({ items: cloneBudgetItems(state.budgetItems), label });
    while (nextStack.length > BUDGET_HISTORY_MAX) {
      nextStack.shift();
    }
    state.budgetHistory.stack = nextStack;
    state.budgetHistory.index = nextStack.length - 1;
    saveBudgetHistory();
    updateBudgetHistoryButtons();
  }

  function undoBudget() {
    const h = state.budgetHistory;
    if (!h || h.index <= 0) return;
    h.index -= 1;
    state.budgetItems = cloneBudgetItems(h.stack[h.index].items);
    state.expandedBudgetId = null;
    saveBudgetItems();
    saveBudgetHistory();
    renderBudget();
    if (els.modalView && els.modalView.classList.contains('is-open') && state.activeModalType === 'budget-stats') {
      renderBudgetStatsBody();
    }
    showToast('Đã quay lại thao tác trước');
  }

  function redoBudget() {
    const h = state.budgetHistory;
    if (!h || h.index >= h.stack.length - 1) return;
    h.index += 1;
    state.budgetItems = cloneBudgetItems(h.stack[h.index].items);
    state.expandedBudgetId = null;
    saveBudgetItems();
    saveBudgetHistory();
    renderBudget();
    if (els.modalView && els.modalView.classList.contains('is-open') && state.activeModalType === 'budget-stats') {
      renderBudgetStatsBody();
    }
    showToast('Đã tiến tới thao tác sau');
  }

  function saveBudgetItems() {
    try { localStorage.setItem(BUDGET_STORAGE_KEY, JSON.stringify(state.budgetItems)); } catch {}
  }

  function normalizeTodoScopeVal(val, allowAll = false) {
    if (allowAll && val === 'all') return 'all';
    return val === 'work' ? 'work' : 'personal';
  }

  function getTodoItemScope(item) {
    return item && item.scope === 'work' ? 'work' : 'personal';
  }

  function matchesTodoScope(item, scopeFilter = state.todoScope) {
    if (!scopeFilter || scopeFilter === 'all' || scopeFilter === 'overview') return true;
    return getTodoItemScope(item) === scopeFilter;
  }

  function isTopPinnedTodo(item) {
    return Boolean(item && !item.done && (item.doing || item.prior));
  }

  function compareActiveTodosWithPin(a, b) {
    const pa = isTopPinnedTodo(a) ? 1 : 0;
    const pb = isTopPinnedTodo(b) ? 1 : 0;
    if (pa !== pb) return pb - pa;
    return (a.order ?? 0) - (b.order ?? 0);
  }

  function loadTodoScope() {
    try {
      const raw = localStorage.getItem(TODO_SCOPE_KEY);
      return TODO_SCOPES.includes(raw) ? raw : 'all';
    } catch {
      return 'all';
    }
  }

  function saveTodoScope() {
    try { localStorage.setItem(TODO_SCOPE_KEY, state.todoScope); } catch {}
  }

  function normalizeTodoLittles(raw) {
    if (!Array.isArray(raw)) return [];
    return raw
      .filter((x) => x && typeof x === 'object' && String(x.text || '').trim())
      .map((x) => ({
        id: String(x.id || `tl_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`),
        text: String(x.text || '').trim(),
        done: Boolean(x.done)
      }));
  }

  function loadTodoItems() {
    try {
      const raw = localStorage.getItem(TODO_STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed.map((item) => ({
        ...item,
        scope: normalizeTodoScopeVal(item?.scope, false),
        prior: Boolean(item?.prior),
        littles: normalizeTodoLittles(item?.littles)
      }));
    } catch { return []; }
  }

  function saveTodoItems() {
    try { localStorage.setItem(TODO_STORAGE_KEY, JSON.stringify(state.todoItems)); } catch {}
  }

  function loadDailyTemplates() {
    try {
      const raw = localStorage.getItem(TODO_DAILY_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed.map((tpl) => ({
        ...tpl,
        scope: normalizeTodoScopeVal(tpl?.scope, false),
        prior: Boolean(tpl?.prior),
        littles: normalizeTodoLittles(tpl?.littles)
      }));
    } catch { return []; }
  }

  function saveDailyTemplates() {
    try { localStorage.setItem(TODO_DAILY_KEY, JSON.stringify(state.dailyTemplates)); } catch {}
  }

  function normalizeLoveRankings(raw) {
    const out = {};
    PLACE_KINDS.forEach((k) => {
      const arr = raw && Array.isArray(raw[k]) ? raw[k] : [];
      out[k] = arr
        .filter((r) => r && typeof r === 'object' && (r.championId || r.championName))
        .map((r) => ({
          id: String(r.id || `lr_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`),
          championId: r.championId ? String(r.championId) : '',
          championName: String(r.championName || ''),
          championSub: String(r.championSub || ''),
          runnerUpId: r.runnerUpId ? String(r.runnerUpId) : '',
          runnerUpName: String(r.runnerUpName || ''),
          totalEntrants: Math.max(2, parseInt(r.totalEntrants, 10) || 2),
          totalRounds: Math.max(1, parseInt(r.totalRounds, 10) || 1),
          createdAt: r.createdAt || new Date().toISOString()
        }));
    });
    return out;
  }

  function loadLoveRankings() {
    try {
      const raw = localStorage.getItem(LOVE_RANK_STORAGE_KEY);
      if (!raw) return normalizeLoveRankings(null);
      return normalizeLoveRankings(JSON.parse(raw));
    } catch {
      return normalizeLoveRankings(null);
    }
  }

  function saveLoveRankings() {
    try { localStorage.setItem(LOVE_RANK_STORAGE_KEY, JSON.stringify(state.loveRankings)); } catch {}
  }

  function addDaysToDateKey(dateKey, deltaDays) {
    const parts = String(dateKey || '').split('-').map((n) => parseInt(n, 10));
    const dt = (parts.length === 3 && !parts.some(Number.isNaN))
      ? new Date(parts[0], parts[1] - 1, parts[2] + deltaDays)
      : new Date(Date.now() + deltaDays * 86400000);
    return toDateKey(dt);
  }

  function getActiveTodoViewDateKey() {
    const dk = state.todoViewDateKey;
    return /^\d{4}-\d{2}-\d{2}$/.test(String(dk || '')) ? dk : getTodayKey();
  }

  function formatTodoDateBoxLabel(dateKey) {
    const parts = String(dateKey || '').split('-');
    if (parts.length !== 3) return dateKey || '';
    const nowYear = String(new Date().getFullYear());
    return parts[0] === nowYear ? `${parts[2]}.${parts[1]}` : `${parts[2]}.${parts[1]}.${parts[0].slice(-2)}`;
  }

  function rolloverUnfinishedPastTodos(forceRun = false) {
    const todayKey = getTodayKey();
    if (!forceRun && state.lastTodoRolloverDateKey === todayKey) return false;
    const prevRolloverKey = state.lastTodoRolloverDateKey;
    state.lastTodoRolloverDateKey = todayKey;

    // If the user's active To-do view was sitting on the previous "today" when midnight crossed, advance view to the new today!
    if (prevRolloverKey && prevRolloverKey !== todayKey && state.todoViewDateKey === prevRolloverKey) {
      state.todoViewDateKey = todayKey;
    }

    if (!Array.isArray(state.todoItems) || state.todoItems.length === 0) return false;

    let changed = false;
    const removeIds = new Set();

    state.todoItems.forEach((item) => {
      if (!item || item.done) return;
      const dk = item.dateKey || todayKey;
      if (dk >= todayKey) return;

      // Check if this is a recurring daily item that already has a spawned instance on todayKey
      if (item.dailyId) {
        const todayDup = state.todoItems.find(
          (t) => t && t.id !== item.id && !removeIds.has(t.id) && t.dailyId === item.dailyId && t.dateKey === todayKey
        );
        if (todayDup) {
          if (!todayDup.done) {
            if (item.doing) todayDup.doing = true;
            if (item.prior) todayDup.prior = true;
            if (Array.isArray(item.littles) && item.littles.some((s) => s.done)) {
              todayDup.littles = normalizeTodoLittles(item.littles);
            }
          }
          removeIds.add(item.id);
          changed = true;
          return;
        }
      }

      // Roll unfinished task forward to todayKey while preserving `doing`, `prior`, `littles`, `time`, and `scope`!
      item.dateKey = todayKey;
      changed = true;
    });

    if (removeIds.size > 0) {
      state.todoItems = state.todoItems.filter((t) => !removeIds.has(t.id));
    }

    if (changed) {
      // Re-normalize today's order so pinned (`prior` / `doing`) tasks stay cleanly on top
      const todayAll = state.todoItems.filter((t) => (t.dateKey || todayKey) === todayKey);
      const pinned = todayAll.filter((t) => !t.done && (t.doing || t.prior)).sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
      const normal = todayAll.filter((t) => !t.done && !t.doing && !t.prior).sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
      const done = todayAll.filter((t) => t.done).sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
      [...pinned, ...normal, ...done].forEach((it, idx) => { it.order = idx; });
      saveTodoItems();
    }

    return changed;
  }

  function ensureDailyTodosForToday(forceRollover = false) {
    const rolled = rolloverUnfinishedPastTodos(forceRollover);
    if (!state.dailyTemplates || state.dailyTemplates.length === 0) return rolled;
    const todayKey = getTodayKey();
    let changed = false;

    state.dailyTemplates.forEach((tpl) => {
      if (tpl.skipDateKey === todayKey) return;
      const tplScope = getTodoItemScope(tpl);
      const existingToday = state.todoItems.find((t) => t.dailyId === tpl.id && t.dateKey === todayKey);
      if (!existingToday) {
        const freshLittles = normalizeTodoLittles(tpl.littles).map((sub) => ({
          id: `tl_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          text: sub.text,
          done: false
        }));
        state.todoItems.unshift({
          id: `td_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          text: tpl.text,
          time: tpl.time || '',
          scope: tplScope,
          prior: Boolean(tpl.prior),
          littles: freshLittles,
          done: false,
          doing: false,
          dateKey: todayKey,
          completedAt: null,
          order: tpl.order ?? 0,
          dailyId: tpl.id
        });
        changed = true;
      } else if (existingToday.scope !== tplScope) {
        existingToday.scope = tplScope;
        changed = true;
      }
    });

    if (changed) saveTodoItems();
    return rolled || changed;
  }

  function keepFavoritesPinnedTop(kind) {
    const list = state.places[kind];
    if (!Array.isArray(list) || list.length <= 1) return;
    const favs = list.filter((x) => Boolean(x.favorite));
    const rest = list.filter((x) => !x.favorite);
    state.places[kind] = [...favs, ...rest];
  }

  async function initPlacesStorage() {
    const [results, trashResults] = await Promise.all([
      Promise.all(PLACE_KINDS.map((k) => idbGet(k))),
      Promise.all(PLACE_KINDS.map((k) => idbGet(`trash_${k}`)))
    ]);
    PLACE_KINDS.forEach((k, idx) => {
      state.places[k] = Array.isArray(results[idx]) ? results[idx] : [];
      state.placeTrash[k] = Array.isArray(trashResults[idx]) ? trashResults[idx] : [];
      keepFavoritesPinnedTop(k);
      renderPlaces(k);
    });
  }

  function savePlaces(kind) {
    idbSet(kind, state.places[kind]);
  }

  function savePlaceTrash(kind) {
    idbSet(`trash_${kind}`, state.placeTrash[kind]);
  }

  /* ==================== UTILS ==================== */
  function formatVND(num) { return Math.round(num).toLocaleString('vi-VN'); }
  function formatThousandsWithDots(digitsStr) {
    const clean = String(digitsStr || '').replace(/^0+(?=\d)/, '');
    return clean.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  }
  function formatPlacePriceDisplay(kind, rawVal) {
    const str = String(rawVal ?? '');
    if (!str.trim()) return '';
    const isPriceCard = kind === 'eat' || kind === 'drink';
    let out = str.replace(/(^|[^0-9.,])(\d{1,3}(?:,\d{3})+)(?![0-9.,])/g, (full, pre, grp) => {
      const digits = grp.replace(/,/g, '');
      if (isPriceCard || digits.length >= 5) {
        return `${pre}${formatThousandsWithDots(digits)}`;
      }
      return full;
    });
    out = out.replace(/(^|[^0-9.,])(\d{4,})(?![0-9.,])(\s*(?:đ|vnd|vnđ)\b)?/gi, (full, pre, digits, curSuffix) => {
      if (isPriceCard || digits.length >= 5 || curSuffix) {
        return `${pre}${formatThousandsWithDots(digits)}${curSuffix || ''}`;
      }
      return full;
    });
    return out;
  }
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
    els.toast.textContent = tr(String(message || ''));
    els.toast.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => els.toast.classList.remove('is-visible'), 1700);
  }

  /* ==================== iOS STATUS BAR COLOR SYNC (INSTANT FRAME-0 + ATOMIC META REPLACE + ANTI-COALESCE) ==================== */
  let lastStatusBarColor = null;
  let statusBarPostTimers = [];
  let overviewHideTimer = null;
  let cardSplashTimers = [];
  let isSplashActive = true;
  let isCardSplashActive = false;
  let isCardSplashHoldingWhite = false;
  const fixedLayerHideTimers = new WeakMap();

  function isStatusOverlayLayer(el) {
    return Boolean(
      el && (
        el === els.overlay ||
        el === els.winnerOverlay ||
        el === els.confirmPopupOverlay ||
        el === els.photoSaveMenuOverlay ||
        el === els.shareOverlay ||
        el === els.pencilGuideOverlay ||
        el === els.photoFullOverlay ||
        el === els.cropOverlay
      )
    );
  }

  function openFixedLayer(el) {
    if (!el) return;
    const prevTimer = fixedLayerHideTimers.get(el);
    if (prevTimer) {
      clearTimeout(prevTimer);
      fixedLayerHideTimers.delete(el);
    }
    if (el.classList.contains('is-gone')) {
      el.classList.remove('is-gone');
    }
    const bd = el.querySelector('.overlay-backdrop');
    if (bd) void bd.offsetWidth;
    void el.offsetWidth;
    el.classList.add('is-open');
    el.setAttribute('aria-hidden', 'false');
    if (isStatusOverlayLayer(el)) {
      resyncActiveCardStatusBar(true);
    }
  }

  function closeFixedLayer(el, delayMs = 260, onHidden = null) {
    if (!el) return;
    const prevTimer = fixedLayerHideTimers.get(el);
    if (prevTimer) {
      clearTimeout(prevTimer);
      fixedLayerHideTimers.delete(el);
    }
    el.classList.remove('is-open');
    el.setAttribute('aria-hidden', 'true');
    if (isStatusOverlayLayer(el)) {
      resyncActiveCardStatusBar(true);
    }
    const tid = setTimeout(() => {
      fixedLayerHideTimers.delete(el);
      if (!el.classList.contains('is-open')) {
        el.classList.add('is-gone');
        if (typeof onHidden === 'function') onHidden();
      }
    }, delayMs);
    fixedLayerHideTimers.set(el, tid);
  }

  function clearStatusBarTimers() {
    statusBarPostTimers.forEach((t) => clearTimeout(t));
    statusBarPostTimers = [];
  }

  function clearOverviewStatusTimers() {
    clearTimeout(overviewHideTimer);
    overviewHideTimer = null;
    clearStatusBarTimers();
  }

  function syncCanvasBackground(baseHex, notchHex = baseHex) {
    document.documentElement.style.setProperty('--active-bg', baseHex);
    document.documentElement.style.setProperty('--notch-bg', notchHex);
    document.documentElement.style.background = notchHex;
    document.documentElement.style.backgroundColor = notchHex;
    if (document.body) {
      document.body.style.background = notchHex;
      document.body.style.backgroundColor = notchHex;
    }
    if (els.bgLayer) els.bgLayer.style.backgroundColor = baseHex;
    if (els.topEdgeFill) els.topEdgeFill.style.backgroundColor = baseHex;
  }

  function updateThemeColorMeta(hexColor) {
    let meta = els.themeColorMeta || document.getElementById('themeColorMeta') || document.querySelector('meta[name="theme-color"]');
    if (!meta) {
      meta = document.createElement('meta');
      meta.setAttribute('name', 'theme-color');
      meta.id = 'themeColorMeta';
      document.head.appendChild(meta);
    }
    if (meta.getAttribute('content') !== hexColor) {
      meta.setAttribute('content', hexColor);
    }
    els.themeColorMeta = meta;
  }

  function blendHexOverBase(baseHex, overlayHex = '#000000', alpha = 0.32) {
    const b = String(baseHex || '#FFFFFF').trim();
    const o = String(overlayHex || '#000000').trim();
    if (!/^#[0-9a-fA-F]{6}$/.test(b) || !/^#[0-9a-fA-F]{6}$/.test(o)) return '#ADADAD';
    const a = Math.max(0, Math.min(1, alpha));
    const mix = (bs, os) => Math.round(parseInt(bs, 16) * (1 - a) + parseInt(os, 16) * a)
      .toString(16)
      .padStart(2, '0')
      .toUpperCase();
    return `#${mix(b.slice(1, 3), o.slice(1, 3))}${mix(b.slice(3, 5), o.slice(3, 5))}${mix(b.slice(5, 7), o.slice(5, 7))}`;
  }

  function getUnderlyingSurfaceHex() {
    if (state.isOnboardingOpen || (els.deckSubView && els.deckSubView.classList.contains('is-open'))) {
      return '#FFFFFF';
    }
    if (els.modalView && els.modalView.classList.contains('is-open')) {
      if (els.modalView.classList.contains('is-todo-modal')) return '#FBF6E2';
      if (els.modalView.classList.contains('is-soul-modal')) return '#F2F6EA';
      if (els.modalView.classList.contains('is-think-modal')) return '#F2F4F8';
      if (els.modalView.classList.contains('is-garden-modal')) return '#EAF3F0';
      if (els.modalView.classList.contains('is-define-modal')) return '#F0EAD6';
      for (const k of PLACE_KINDS) {
        if (els.modalView.classList.contains(PLACE_THEMES[k].modalClass)) return PLACE_THEMES[k].bg;
      }
      return '#FFFFFF';
    }
    if (els.orbitView && els.orbitView.classList.contains('is-open')) {
      return PLACE_THEMES[state.orbitKind]?.bg || '#FDF0EC';
    }
    if (state.isOverviewOpen || state.isDeckCardsOpen) return '#FFFFFF';
    return CARDS[state.activeCard]?.themeColor || '#FFFFFF';
  }

  function getActiveDimmingSpec() {
    if (els.pencilGuideOverlay && els.pencilGuideOverlay.classList.contains('is-open')) {
      return { color: '#121A11', alpha: 0.58 };
    }
    if (els.shareOverlay && els.shareOverlay.classList.contains('is-open')) {
      return { color: '#000000', alpha: 0.48 };
    }
    if (els.winnerOverlay && els.winnerOverlay.classList.contains('is-open')) {
      return { color: '#000000', alpha: 0.42 };
    }
    if (els.photoSaveMenuOverlay && els.photoSaveMenuOverlay.classList.contains('is-open')) {
      return { color: '#000000', alpha: 0.42 };
    }
    if (els.confirmPopupOverlay && els.confirmPopupOverlay.classList.contains('is-open')) {
      return { color: '#000000', alpha: 0.42 };
    }
    if (els.overlay && els.overlay.classList.contains('is-open')) {
      return { color: '#000000', alpha: 0.32 };
    }
    return null;
  }

  function computeNudgeHex(hexColor) {
    const clean = String(hexColor || '#FFFFFF').trim();
    if (!/^#[0-9a-fA-F]{6}$/.test(clean)) return '#FCFCFC';
    const shift = (ch) => {
      const v = parseInt(ch, 16);
      return (v >= 2 ? v - 2 : v + 2).toString(16).padStart(2, '0').toUpperCase();
    };
    return `#${shift(clean.slice(1, 3))}${shift(clean.slice(3, 5))}${shift(clean.slice(5, 7))}`;
  }

  function setIosStatusBarColor(hexColor, nudgeOrForce = false, allowDimBlend = true) {
    if (!hexColor) return;
    const baseNormalized = hexColor.toUpperCase();
    const dimSpec = (allowDimBlend && !isSplashActive && !isCardSplashActive) ? getActiveDimmingSpec() : null;
    const notchHex = dimSpec ? blendHexOverBase(baseNormalized, dimSpec.color, dimSpec.alpha) : baseNormalized;

    syncCanvasBackground(baseNormalized, notchHex);
    clearStatusBarTimers();

    if (lastStatusBarColor !== notchHex) {
      lastStatusBarColor = notchHex;
      updateThemeColorMeta(notchHex);
      return;
    }

    // Only force a meta nudge when waking from iOS background (`nudgeOrForce === 'hard'`),
    // never during active in-app transitions so iOS UIKit's native 0.28s cross-fade is never interrupted!
    if (nudgeOrForce === 'hard') {
      const nudge = computeNudgeHex(notchHex);
      updateThemeColorMeta(nudge);
      statusBarPostTimers.push(setTimeout(() => {
        if (lastStatusBarColor !== notchHex) return;
        syncCanvasBackground(baseNormalized, notchHex);
        updateThemeColorMeta(notchHex);
      }, 34));
    } else {
      updateThemeColorMeta(notchHex);
    }
  }

  function resyncActiveCardStatusBar(force = true) {
    if (els.cropOverlay && els.cropOverlay.classList.contains('is-open')) {
      setIosStatusBarColor('#0B0B0D', force, false);
      return;
    }
    if (els.photoFullOverlay && els.photoFullOverlay.classList.contains('is-open')) {
      setIosStatusBarColor('#08080A', force, false);
      return;
    }
    if (isSplashActive || isCardSplashHoldingWhite) {
      setIosStatusBarColor('#FFFFFF', false, false);
      return;
    }
    const baseHex = getUnderlyingSurfaceHex();
    if (baseHex) setIosStatusBarColor(baseHex, force, true);
  }

  /* ==================== CARD NAVIGATION (4-CARD CYCLIC BLUR) ==================== */
  function renderDots() {
    if (!els.pageDots) return;
    if (CARDS.length <= 1) {
      els.pageDots.innerHTML = '';
      els.pageDots.classList.add('is-hidden');
      return;
    }
    els.pageDots.classList.remove('is-hidden');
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
    const activeCardObj = CARDS[state.activeCard] || ALL_CARDS[0];
    const id = activeCardObj.id;
    if (id === 'budget') {
      els.bottomStamp.textContent = String(getCurrentMonthInfo().month);
    } else if (id === 'todo') {
      const todayDone = getTodayTodos().filter((t) => t.done).length;
      els.bottomStamp.textContent = tr(`To-Done: ${todayDone}`);
    } else if (id === 'soul') {
      els.bottomStamp.textContent = tr('water your soul with little happy moments');
    } else if (id === 'think') {
      els.bottomStamp.textContent = tr(`${state.thinkItems.length} ghi chú`);
    } else if (id === 'garden') {
      const activeCnt = (state.gardenItems || []).filter((r) => r.enabled).length;
      els.bottomStamp.textContent = tr(`${activeCnt} đang bật`);
    } else if (id === 'define') {
      els.bottomStamp.textContent = tr(`${(state.defineItems || []).length} định nghĩa`);
    } else {
      els.bottomStamp.textContent = '';
    }
  }

  function applyCardThemeClass(card) {
    const allThemes = ['theme-todo', 'theme-eat', 'theme-drink', 'theme-watch', 'theme-listen', 'theme-soul', 'theme-read', 'theme-remember', 'theme-think', 'theme-garden', 'theme-define'];
    document.documentElement.classList.remove(...allThemes);
    document.body.classList.remove(...allThemes);
    if (card && card.themeClass) {
      document.body.classList.add(card.themeClass);
    }
  }

  function switchCard(targetIndex, direction = 1, forceStatusBar = true, instant = false) {
    const count = CARDS.length || 1;
    const next = ((targetIndex % count) + count) % count;
    const prev = state.activeCard;
    state.activeCard = next;

    const activeIdsSet = new Set(CARDS.map((c) => c.id));
    const allPanes = ALL_CARDS.map((card) => document.getElementById(card.elId)).filter(Boolean);
    if (instant) {
      allPanes.forEach((p) => p.classList.add('is-instant'));
    }

    // Hide every pane not belonging to the currently active Deck (Single Source of Truth preserved)
    ALL_CARDS.forEach((card) => {
      const pane = document.getElementById(card.elId);
      if (!pane) return;
      if (!activeIdsSet.has(card.id)) {
        pane.classList.remove('is-active', 'is-hidden-left', 'is-hidden-right');
        pane.classList.add('is-off-deck');
      } else {
        pane.classList.remove('is-off-deck');
      }
    });

    CARDS.forEach((card, idx) => {
      const pane = document.getElementById(card.elId);
      if (!pane) return;
      pane.classList.remove('is-active', 'is-hidden-left', 'is-hidden-right');
      if (idx === next) {
        pane.classList.add('is-active');
      } else if (idx === prev) {
        pane.classList.add(direction > 0 ? 'is-hidden-left' : 'is-hidden-right');
      } else {
        pane.classList.add(direction > 0 ? 'is-hidden-right' : 'is-hidden-left');
      }
    });

    if (instant) {
      void els.cardDeck?.offsetWidth;
      requestAnimationFrame(() => allPanes.forEach((p) => p.classList.remove('is-instant')));
    }

    const activeObj = CARDS[next] || ALL_CARDS[0];
    if (!isSplashActive && !isCardSplashHoldingWhite) {
      applyCardThemeClass(activeObj);
    }
    resyncActiveCardStatusBar(forceStatusBar);
    renderDots();
    updateBottomStamp();

    requestAnimationFrame(() => {
      if (activeObj.id === 'todo') updateTodoOverflowMask();
      if (activeObj.id === 'think') updateThinkOverflowMask();
      if (activeObj.id === 'garden') updateGardenOverflowMask();
      if (activeObj.id === 'define') {
        if (checkHourlyDefineRotation()) renderDefines();
        else updateDefineOverflowMask();
      }
      if (PLACE_KINDS.includes(activeObj.id)) updatePlacesOverflowMask(activeObj.id);
    });
  }

  /* ==================== PINCH-IN / PINCH-OUT OVERVIEW (2 FINGERS) ==================== */
  function setOverviewSearchOpen(nextOpen, { clearQuery = true } = {}) {
    const isOpen = Boolean(nextOpen);
    state.isOverviewSearchOpen = isOpen;
    if (els.btnOverviewSearch) els.btnOverviewSearch.classList.toggle('is-active', isOpen);
    if (els.overviewFooter) els.overviewFooter.classList.toggle('is-search-open', isOpen);
    if (els.overviewSearchBar) {
      els.overviewSearchBar.classList.remove('is-hidden');
      els.overviewSearchBar.classList.toggle('is-open', isOpen);
      els.overviewSearchBar.setAttribute('aria-hidden', isOpen ? 'false' : 'true');
    }
    if (isOpen) {
      const isTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
      if (!isTouch) {
        setTimeout(() => els.overviewSearchInput?.focus({ preventScroll: true }), 50);
      }
    } else {
      if (activeVoiceSession && activeVoiceSession.field === els.overviewSearchInput) {
        stopActiveVoiceDictation();
      }
      if (els.iosFocusProxy && document.activeElement === els.iosFocusProxy) {
        els.iosFocusProxy.blur();
      }
      if (els.overviewSearchInput && document.activeElement === els.overviewSearchInput) {
        els.overviewSearchInput.blur();
      }
      if (clearQuery) {
        const hadQuery = Boolean(state.overviewSearchQuery);
        state.overviewSearchQuery = '';
        if (els.overviewSearchInput) els.overviewSearchInput.value = '';
        if (els.overviewSearchClear) els.overviewSearchClear.classList.add('is-hidden');
        if (hadQuery && state.isOverviewOpen) renderOverviewGrid();
      }
    }
  }

  function resetOverviewSearch() {
    state.overviewSearchQuery = '';
    if (els.overviewSearchInput) els.overviewSearchInput.value = '';
    if (els.overviewSearchClear) els.overviewSearchClear.classList.add('is-hidden');
    setOverviewSearchOpen(false, { clearQuery: false });
  }

  function clearCardSplashTimers() {
    cardSplashTimers.forEach((t) => clearTimeout(t));
    cardSplashTimers = [];
  }

  let resetKeyboardViewportState = () => {
    document.documentElement.classList.remove('is-kb-open');
    document.documentElement.style.setProperty('--kb-offset', '0px');
    document.documentElement.style.setProperty('--vv-top', '0px');
    if (window.scrollY !== 0 || document.documentElement.scrollTop !== 0) {
      window.scrollTo(0, 0);
    }
  };

  function playCardTransitionSplash(targetIdx) {
    const targetCard = CARDS[targetIdx];
    if (!targetCard || !els.cardSplash || !els.cardSplashTitle) return false;

    clearCardSplashTimers();
    clearOverviewStatusTimers();
    isCardSplashActive = true;
    isCardSplashHoldingWhite = false;

    // 1) Immediately unmount Overview & Deck Cards Overview on frame 0 so focusout never fires mid-transition
    state.isOverviewOpen = false;
    state.isDeckCardsOpen = false;
    resetOverviewSearch();
    resetKeyboardViewportState();
    [els.overviewScreen, els.deckCardsScreen].forEach((layerEl) => {
      if (!layerEl) return;
      const prevTimer = fixedLayerHideTimers.get(layerEl);
      if (prevTimer) {
        clearTimeout(prevTimer);
        fixedLayerHideTimers.delete(layerEl);
      }
      layerEl.classList.remove('is-open', 'is-dragging-card');
      layerEl.classList.add('is-gone');
      layerEl.setAttribute('aria-hidden', 'true');
    });

    // 2) Start cardSplash from #FFFFFF on frame 0 (matching Overview seamlessly) and cross-fade GPU tint layer
    //    over the exact same 0.28s cubic-bezier(0.42, 0, 0.58, 1) curve as iOS UIKit's native status bar!
    els.cardSplash.style.backgroundColor = '#FFFFFF';
    if (els.cardSplashTint) {
      els.cardSplashTint.classList.add('is-instant');
      els.cardSplashTint.style.backgroundColor = targetCard.themeColor;
    }
    els.cardSplashTitle.style.color = targetCard.ink;
    els.cardSplashTitle.textContent = getCardLabel(targetCard.id) || targetCard.label;
    els.cardSplash.classList.remove('is-leaving', 'is-title-leaving', 'is-shown', 'is-tinted', 'is-gone');
    els.cardSplash.setAttribute('aria-hidden', 'false');

    // 3) Sync backdrop, card theme class & iOS status bar ONCE synchronously on frame 0
    applyCardThemeClass(targetCard);
    setIosStatusBarColor(targetCard.themeColor, false);

    if (els.cardSplashTint) {
      void els.cardSplashTint.offsetWidth;
      els.cardSplashTint.classList.remove('is-instant');
      els.cardSplash.classList.add('is-tinted');
    } else {
      els.cardSplash.style.backgroundColor = targetCard.themeColor;
    }

    // Lock base splash background to targetCard.themeColor right after the 0.28s tint fade finishes
    cardSplashTimers.push(setTimeout(() => {
      if (isCardSplashActive) {
        els.cardSplash.style.backgroundColor = targetCard.themeColor;
      }
    }, 320));

    // 4) Reset app shell into pre-reveal blur state & snap card deck silently underneath (hides other 10 cards immediately)
    els.app.classList.add('is-instant-reset');
    els.app.classList.remove('is-ready');
    const dir = targetIdx >= state.activeCard ? 1 : -1;
    switchCard(targetIdx, dir, false, true);
    void els.app.offsetWidth;
    els.app.classList.remove('is-instant-reset');

    // 5) Trigger pure-CSS slow float-up fade-in (1.3s–1.38s) on next painted frame
    void els.cardSplash.offsetWidth;
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        if (isCardSplashActive) {
          els.cardSplash.classList.add('is-shown');
        }
      });
    });

    // 6a) Dissolve title out FIRST over solid matching backdrop (eliminates title/card overlap!)
    cardSplashTimers.push(setTimeout(() => {
      els.cardSplash.classList.remove('is-shown');
      els.cardSplash.classList.add('is-title-leaving');
    }, 1820));

    // 6b) Once title has melted away, dissolve veil & focus-unblur card UI cleanly at 60fps
    cardSplashTimers.push(setTimeout(() => {
      els.cardSplash.classList.add('is-leaving');
      els.app.classList.add('is-ready');
    }, 2080));

    // 7) Cleanly unmount splash overlay once reveal settles (status bar is already locked to targetCard.themeColor)
    cardSplashTimers.push(setTimeout(() => {
      els.cardSplash.classList.add('is-gone');
      els.cardSplash.classList.remove('is-leaving', 'is-title-leaving', 'is-tinted');
      els.cardSplash.setAttribute('aria-hidden', 'true');
      isCardSplashActive = false;
      resyncActiveCardStatusBar(false);
    }, 2600));

    return true;
  }

  function ensureEditableActiveDeck() {
    const active = getCurrentActiveDeck();
    const existingUser = (state.userDecks || []).find((d) => d.id === active.id);
    if (existingUser) return existingUser;

    // Auto-clone a Recommend Deck into User Decks on first customization (reorder / add / remove card)
    const alreadyCloned = (state.userDecks || []).find((d) => d.sourceRecommendId === active.id);
    if (alreadyCloned) {
      state.activeDeckId = alreadyCloned.id;
      saveActiveDeckId();
      return alreadyCloned;
    }

    const cloned = {
      id: `dk_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: active.name,
      skinId: active.skinId,
      cardIds: [...sanitizeDeckCardIds(active.cardIds)],
      isOriginal: false,
      sourceRecommendId: active.id,
      createdAt: new Date().toISOString()
    };
    state.userDecks.push(cloned);
    state.activeDeckId = cloned.id;
    saveUserDecks();
    saveActiveDeckId();
    return cloned;
  }

  function renderDeckCardsOverview() {
    if (!els.deckCardsGrid) return;
    const deck = getCurrentActiveDeck();
    const skin = resolveDeckStyle(deck);
    const activeCards = CARDS || [];

    if (els.deckCardsSwatch) {
      els.deckCardsSwatch.style.background = skin.bg;
      els.deckCardsSwatch.style.borderColor = skin.border;
      els.deckCardsSwatch.innerHTML = `<span class="deck-cards-swatch-dot" style="background:${skin.accent};"></span>`;
    }
    if (els.deckCardsTitle) {
      els.deckCardsTitle.textContent = deck?.name || "Lam's Widgets";
    }
    if (els.deckCardsMeta) {
      els.deckCardsMeta.textContent = formatDeckCountLabel(activeCards.length);
    }
    if (els.deckCardsHubBtnLabel) {
      els.deckCardsHubBtnLabel.textContent = tr('Màn hình tổng Deck');
    }
    if (els.deckCardsTrashLabel) {
      els.deckCardsTrashLabel.textContent = tr('bỏ khỏi Deck');
    }

    const cardsHtml = activeCards.map((card, idx) => `
      <button type="button" class="deck-ov-card ${idx === state.activeCard ? 'is-current' : ''}" data-deck-ov-card="${escapeHtml(card.id)}" data-deck-ov-idx="${idx}" style="background:${card.themeColor};color:${card.ink};">
        <span class="deck-ov-card-title">${escapeHtml(getCardLabel(card.id))}</span>
      </button>
    `).join('');

    const addTileHtml = `
      <button type="button" id="btnDeckCardsAdd" class="deck-ov-add-tile" aria-label="${escapeHtml(tr('Thêm thẻ vào Deck'))}">
        <span class="deck-ov-add-plus">${ICON_PLUS}</span>
        <span class="deck-ov-add-lbl">${escapeHtml(tr('thêm thẻ'))}</span>
      </button>
    `;

    els.deckCardsGrid.innerHTML = cardsHtml + addTileHtml;

    els.deckCardsGrid.querySelectorAll('.deck-ov-card').forEach((tile) => {
      tile.addEventListener('click', () => {
        if (state.isDraggingOverview || (Date.now() - state.lastOverviewDragEnd < 320)) return;
        const targetIdx = parseInt(tile.dataset.deckOvIdx, 10);
        if (!Number.isNaN(targetIdx)) closeDeckCardsOverview(targetIdx);
      });
    });

    document.getElementById('btnDeckCardsAdd')?.addEventListener('click', () => {
      if (state.isDraggingOverview || (Date.now() - state.lastOverviewDragEnd < 320)) return;
      openSheet('deck-add-cards');
    });
  }

  function openDeckCardsOverview({ fromHub = false } = {}) {
    if (!els.deckCardsScreen) {
      openOverview();
      return;
    }
    if (state.isDeckCardsOpen || isCardSplashActive || state.isHoldingTodoScope || state.isOnboardingOpen) return;
    if (!fromHub && (
      els.overlay.classList.contains('is-open') ||
      els.confirmPopupOverlay?.classList.contains('is-open') ||
      els.photoSaveMenuOverlay?.classList.contains('is-open') ||
      els.modalView.classList.contains('is-open') ||
      els.orbitView.classList.contains('is-open') ||
      els.pencilGuideOverlay?.classList.contains('is-open') ||
      els.cropOverlay?.classList.contains('is-open') ||
      els.photoFullOverlay?.classList.contains('is-open')
    )) {
      return;
    }
    if (!fromHub && state.trialCardId) {
      openOverview();
      return;
    }

    clearOverviewStatusTimers();
    state.isDeckCardsOpen = true;
    renderDeckCardsOverview();
    if (els.deckCardsInner) els.deckCardsInner.scrollTop = 0;
    els.deckCardsScreen.style.backgroundColor = '#FFFFFF';
    openFixedLayer(els.deckCardsScreen);
    setIosStatusBarColor('#FFFFFF', false);

    if (fromHub && state.isOverviewOpen) {
      state.isOverviewOpen = false;
      resetOverviewSearch();
      resetKeyboardViewportState();
      closeFixedLayer(els.overviewScreen, 280);
    }
  }

  function closeDeckCardsOverview(targetIdx = null) {
    stopActiveVoiceDictation();
    if (!state.isDeckCardsOpen && targetIdx === null) return;
    if (typeof targetIdx === 'number' && !Number.isNaN(targetIdx)) {
      if (playCardTransitionSplash(targetIdx)) return;
    }
    clearOverviewStatusTimers();
    state.isDeckCardsOpen = false;
    resetKeyboardViewportState();

    els.deckCardsScreen.style.backgroundColor = '#FFFFFF';
    const activeObj = CARDS[state.activeCard];
    if (activeObj) applyCardThemeClass(activeObj);
    resyncActiveCardStatusBar(false);

    closeFixedLayer(els.deckCardsScreen, 290, () => {
      if (!state.isDeckCardsOpen && !state.isOverviewOpen && !els.modalView.classList.contains('is-open') && !els.orbitView.classList.contains('is-open')) {
        resyncActiveCardStatusBar(false);
      }
    });
  }

  function initDeckCardsDragEngine() {
    const gridEl = els.deckCardsGrid;
    const screenEl = els.deckCardsScreen;
    const scrollEl = els.deckCardsInner;
    const trashEl = els.deckCardsTrashZone;
    if (!gridEl || !screenEl) return;

    let holdTimer = null;
    let pending = null;
    let drag = null;
    let autoScrollRaf = null;

    const clearPending = () => {
      clearTimeout(holdTimer);
      holdTimer = null;
      pending = null;
    };
    const stopAutoScroll = () => {
      if (autoScrollRaf) {
        cancelAnimationFrame(autoScrollRaf);
        autoScrollRaf = null;
      }
    };

    const applySiblingShifts = () => {
      if (!drag) return;
      const { items, slots, originIdx, targetIdx, isOverTrash } = drag;
      const effectiveTarget = isOverTrash ? originIdx : targetIdx;
      for (let i = 0; i < items.length; i++) {
        if (i === originIdx) continue;
        let visualSlotIdx = i;
        if (originIdx < effectiveTarget && i > originIdx && i <= effectiveTarget) {
          visualSlotIdx = i - 1;
        } else if (originIdx > effectiveTarget && i >= effectiveTarget && i < originIdx) {
          visualSlotIdx = i + 1;
        }
        const dx = slots[visualSlotIdx].left - slots[i].left;
        const dy = slots[visualSlotIdx].top - slots[i].top;
        items[i].el.style.transform = (dx === 0 && dy === 0)
          ? 'translate3d(0, 0, 0)'
          : `translate3d(${dx}px, ${dy}px, 0)`;
      }
    };

    const isPointOverTrash = (x, y) => {
      if (!trashEl) return false;
      const r = trashEl.getBoundingClientRect();
      const pad = 28;
      return x >= r.left - pad && x <= r.right + pad && y >= r.top - pad && y <= r.bottom + pad;
    };

    const updateFromPointer = (x, y) => {
      if (!drag || drag.finishing) return;
      drag.lastX = x;
      drag.lastY = y;

      const dx = x - drag.startX;
      const dy = y - drag.startY;
      drag.wrap.style.transform = `translate3d(${dx}px, ${dy}px, 0)`;

      const overTrash = isPointOverTrash(x, y);
      if (overTrash !== drag.isOverTrash) {
        drag.isOverTrash = overTrash;
        if (trashEl) trashEl.classList.toggle('is-over-trash', overTrash);
        drag.inner.classList.toggle('is-over-trash', overTrash);
        if (overTrash && navigator.vibrate) navigator.vibrate(12);
        applySiblingShifts();
      }

      if (overTrash) return;

      const scrollDelta = scrollEl ? (scrollEl.scrollTop - drag.initialScrollTop) : 0;
      const cx = drag.originRect.left + dx + drag.originRect.width / 2;
      const cy = drag.originRect.top + dy + drag.originRect.height / 2 + scrollDelta;

      let bestIdx = drag.targetIdx;
      let bestDist = Infinity;
      for (let k = 0; k < drag.slots.length; k++) {
        const s = drag.slots[k];
        const sx = s.left + s.width / 2;
        const sy = s.top + s.height / 2;
        const dist = Math.hypot(cx - sx, cy - sy);
        if (dist < bestDist) {
          bestDist = dist;
          bestIdx = k;
        }
      }

      if (bestIdx !== drag.targetIdx && bestDist < Math.max(drag.originRect.width, drag.originRect.height) * 0.92) {
        drag.targetIdx = bestIdx;
        applySiblingShifts();
        if (navigator.vibrate) navigator.vibrate(6);
      }
    };

    const runAutoScroll = () => {
      if (!drag || !scrollEl) { stopAutoScroll(); return; }
      const br = scrollEl.getBoundingClientRect();
      const edgeZone = 56;
      let step = 0;
      if (!drag.isOverTrash && scrollEl.scrollHeight > scrollEl.clientHeight + 4) {
        if (drag.lastY < br.top + edgeZone && scrollEl.scrollTop > 0) {
          step = -Math.ceil(Math.min(1, (br.top + edgeZone - drag.lastY) / edgeZone) * 7);
        } else if (drag.lastY > br.bottom - edgeZone - 64 && scrollEl.scrollTop + scrollEl.clientHeight < scrollEl.scrollHeight) {
          step = Math.ceil(Math.min(1, (drag.lastY - (br.bottom - edgeZone - 64)) / edgeZone) * 7);
        }
      }
      if (step !== 0) {
        scrollEl.scrollTop += step;
        updateFromPointer(drag.lastX, drag.lastY);
      }
      autoScrollRaf = requestAnimationFrame(runAutoScroll);
    };

    const activate = (tileEl, startX, startY) => {
      if (drag || !state.isDeckCardsOpen) return;
      clearPending();
      const itemEls = Array.from(gridEl.querySelectorAll('.deck-ov-card'));
      const originIdx = itemEls.indexOf(tileEl);
      if (originIdx === -1) return;

      const items = itemEls.map((el) => ({ el, rect: el.getBoundingClientRect() }));
      const slots = items.map((it) => ({
        left: it.rect.left,
        top: it.rect.top,
        width: it.rect.width,
        height: it.rect.height
      }));
      const originRect = items[originIdx].rect;

      const wrap = document.createElement('div');
      wrap.className = 'deck-ov-drag-wrap';
      wrap.style.left = `${originRect.left}px`;
      wrap.style.top = `${originRect.top}px`;
      wrap.style.width = `${originRect.width}px`;
      wrap.style.height = `${originRect.height}px`;
      wrap.style.transform = 'translate3d(0, 0, 0)';

      const inner = tileEl.cloneNode(true);
      inner.classList.add('deck-ov-drag-inner');
      inner.style.width = '100%';
      inner.style.height = '100%';
      inner.style.margin = '0';
      wrap.appendChild(inner);
      document.body.appendChild(wrap);

      tileEl.classList.add('is-drag-placeholder');
      items.forEach((it, idx) => {
        if (idx !== originIdx) {
          it.el.classList.add('is-drag-sibling');
          it.el.style.transform = 'translate3d(0, 0, 0)';
        }
      });

      state.isDraggingOverview = true;
      screenEl.classList.add('is-dragging-card');
      if (trashEl) {
        trashEl.classList.remove('is-over-trash');
        trashEl.setAttribute('aria-hidden', 'false');
      }

      drag = {
        items,
        slots,
        originIdx,
        targetIdx: originIdx,
        cardId: tileEl.dataset.deckOvCard,
        originRect,
        initialScrollTop: scrollEl ? scrollEl.scrollTop : 0,
        startX,
        startY,
        lastX: startX,
        lastY: startY,
        isOverTrash: false,
        wrap,
        inner,
        finishing: false
      };

      void inner.offsetWidth;
      requestAnimationFrame(() => {
        if (drag && drag.inner) drag.inner.classList.add('is-lifted');
      });

      if (navigator.vibrate) navigator.vibrate(14);
      autoScrollRaf = requestAnimationFrame(runAutoScroll);
    };

    const finish = (cancelled = false) => {
      clearPending();
      if (!drag || drag.finishing) return;
      drag.finishing = true;
      stopAutoScroll();

      const d = drag;
      const wantsDelete = !cancelled && d.isOverTrash;
      const canDelete = wantsDelete && CARDS.length > 1;
      const blockedLastCard = wantsDelete && CARDS.length <= 1;

      if (trashEl) {
        trashEl.classList.remove('is-over-trash');
        trashEl.setAttribute('aria-hidden', 'true');
      }
      screenEl.classList.remove('is-dragging-card');

      if (canDelete && trashEl) {
        const trRect = trashEl.getBoundingClientRect();
        const tx = (trRect.left + trRect.width / 2) - (d.originRect.left + d.originRect.width / 2);
        const ty = (trRect.top + trRect.height / 2) - (d.originRect.top + d.originRect.height / 2);
        d.wrap.classList.add('is-landing');
        d.inner.classList.add('is-deleting');
        d.wrap.style.transform = `translate3d(${tx}px, ${ty}px, 0)`;

        setTimeout(() => {
          d.wrap.remove();
          d.items.forEach((it) => {
            it.el.classList.remove('is-drag-placeholder', 'is-drag-sibling');
            it.el.style.transform = '';
          });
          drag = null;
          state.isDraggingOverview = false;
          state.lastOverviewDragEnd = Date.now();

          const editable = ensureEditableActiveDeck();
          const prevActiveId = CARDS[state.activeCard]?.id;
          const nextIds = sanitizeDeckCardIds(editable.cardIds).filter((id) => id !== d.cardId);
          if (nextIds.length > 0) {
            editable.cardIds = nextIds;
            saveUserDecks();
            const preferId = (prevActiveId === d.cardId) ? nextIds[0] : prevActiveId;
            rebuildActiveCards({ preferCardId: preferId });
            switchCard(state.activeCard, 1, false, true);
            renderDeckCardsOverview();
            if (navigator.vibrate) navigator.vibrate(18);
            showToast('Đã bỏ khỏi Deck (dữ liệu thẻ vẫn giữ nguyên)');
          }
        }, 230);
        return;
      }

      const scrollDelta = scrollEl ? (scrollEl.scrollTop - d.initialScrollTop) : 0;
      const finalIdx = (cancelled || blockedLastCard) ? d.originIdx : d.targetIdx;
      if (cancelled || blockedLastCard) {
        d.targetIdx = d.originIdx;
        d.isOverTrash = false;
        applySiblingShifts();
      }
      const targetSlot = d.slots[finalIdx];
      const landDx = targetSlot.left - d.originRect.left;
      const landDy = (targetSlot.top - scrollDelta) - d.originRect.top;

      d.wrap.classList.add('is-landing');
      d.inner.classList.remove('is-lifted', 'is-over-trash');
      d.wrap.style.transform = `translate3d(${landDx}px, ${landDy}px, 0)`;

      setTimeout(() => {
        d.wrap.remove();
        d.items.forEach((it) => {
          it.el.classList.remove('is-drag-placeholder', 'is-drag-sibling');
          it.el.style.transform = '';
        });

        const shouldReorder = !cancelled && !blockedLastCard && finalIdx !== d.originIdx;
        drag = null;
        state.isDraggingOverview = false;
        state.lastOverviewDragEnd = Date.now();

        if (blockedLastCard) {
          showToast('Cần ít nhất 1 thẻ trong Deck');
        } else if (shouldReorder) {
          const editable = ensureEditableActiveDeck();
          const prevActiveId = CARDS[state.activeCard]?.id;
          const nextIds = [...sanitizeDeckCardIds(editable.cardIds)];
          if (d.originIdx >= 0 && d.originIdx < nextIds.length && finalIdx >= 0 && finalIdx < nextIds.length) {
            const [moved] = nextIds.splice(d.originIdx, 1);
            nextIds.splice(finalIdx, 0, moved);
            editable.cardIds = nextIds;
            saveUserDecks();
            rebuildActiveCards({ preferCardId: prevActiveId });
            renderDeckCardsOverview();
          }
        }
      }, 260);
    };

    const beginHold = (tileEl, x, y, delayMs) => {
      clearPending();
      pending = { tileEl, x, y };
      holdTimer = setTimeout(() => {
        if (!pending) return;
        activate(pending.tileEl, pending.x, pending.y);
      }, delayMs);
    };

    gridEl.addEventListener('touchstart', (e) => {
      if (e.touches.length !== 1 || !state.isDeckCardsOpen) { clearPending(); return; }
      const tile = e.target.closest('.deck-ov-card');
      if (!tile) return;
      beginHold(tile, e.touches[0].clientX, e.touches[0].clientY, 260);
    }, { passive: true });

    window.addEventListener('touchmove', (e) => {
      if (!pending && !drag) return;
      if (e.touches.length !== 1) {
        if (pending) clearPending();
        if (drag) finish(true);
        return;
      }
      const t = e.touches[0];
      if (pending && !drag) {
        if (Math.hypot(t.clientX - pending.x, t.clientY - pending.y) > 9) clearPending();
        return;
      }
      if (drag && !drag.finishing) {
        e.preventDefault();
        updateFromPointer(t.clientX, t.clientY);
      }
    }, { passive: false });

    window.addEventListener('touchend', () => {
      if (drag) finish(false);
      else clearPending();
    }, { passive: true });

    window.addEventListener('touchcancel', () => {
      if (drag) finish(true);
      else clearPending();
    }, { passive: true });

    gridEl.addEventListener('mousedown', (e) => {
      if (e.button !== 0 || !state.isDeckCardsOpen) return;
      const tile = e.target.closest('.deck-ov-card');
      if (!tile) return;
      beginHold(tile, e.clientX, e.clientY, 220);
    });

    window.addEventListener('mousemove', (e) => {
      if (pending && !drag) {
        if (Math.hypot(e.clientX - pending.x, e.clientY - pending.y) > 9) clearPending();
        return;
      }
      if (drag && !drag.finishing) {
        e.preventDefault();
        updateFromPointer(e.clientX, e.clientY);
      }
    });

    window.addEventListener('mouseup', () => {
      if (drag) finish(false);
      else clearPending();
    });

    gridEl.addEventListener('contextmenu', (e) => {
      if (e.target.closest('.deck-ov-card')) e.preventDefault();
    });
  }

  function renderDeckAddCardsSheet() {
    const deck = getCurrentActiveDeck();
    const curIds = new Set(sanitizeDeckCardIds(deck?.cardIds || []));
    const available = ALL_CARDS.filter((c) => !curIds.has(c.id));

    els.sheetBody.innerHTML = `
      <div class="add-to-deck-sheet">
        <div class="cat-mgr-head" style="color:var(--ink);">
          <h3 class="cat-mgr-title">${escapeHtml(tr('Thêm thẻ vào Deck'))}</h3>
          <div class="cat-mgr-sub">${escapeHtml(deck?.name || 'Deck')} · ${escapeHtml(tr('Dữ liệu của các Card vẫn được giữ nguyên 100%'))}</div>
        </div>
        ${available.length === 0 ? `
          <div class="deck-add-empty">${escapeHtml(tr('Deck này đã có đủ toàn bộ thẻ'))}</div>
        ` : `
          <div class="deck-add-cards-grid">
            ${available.map((card) => `
              <button type="button" class="card-tile-45-item is-pick-add" data-add-card-to-active="${escapeHtml(card.id)}">
                <span class="card-tile-45-face" style="background:${card.themeColor};color:${card.ink};">
                  <span class="card-tile-45-title">${escapeHtml(getCardLabel(card.id))}</span>
                </span>
              </button>
            `).join('')}
          </div>
        `}
        <div class="sheet-actions" style="grid-template-columns:1fr;margin-top:14px;">
          <button type="button" id="btnDeckAddCardsDone" class="btn-icon-cancel" aria-label="Đóng">${ICON_CLOSE}</button>
        </div>
      </div>
    `;

    els.sheetBody.querySelectorAll('[data-add-card-to-active]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const cid = btn.dataset.addCardToActive;
        if (!CARD_REGISTRY.has(cid)) return;
        const editable = ensureEditableActiveDeck();
        if (!editable.cardIds.includes(cid)) {
          const prevActiveId = CARDS[state.activeCard]?.id;
          editable.cardIds.push(cid);
          saveUserDecks();
          rebuildActiveCards({ preferCardId: prevActiveId });
          if (state.isDeckCardsOpen) renderDeckCardsOverview();
          if (navigator.vibrate) navigator.vibrate(10);
          showToast('Đã thêm thẻ vào Deck');
          renderDeckAddCardsSheet();
        }
      });
    });

    document.getElementById('btnDeckAddCardsDone')?.addEventListener('click', closeSheet);
  }

  function openOverview() {
    if (state.isOverviewOpen || isCardSplashActive || state.isHoldingTodoScope || state.isOnboardingOpen) return;
    if (els.overlay.classList.contains('is-open') || els.confirmPopupOverlay?.classList.contains('is-open') || els.photoSaveMenuOverlay?.classList.contains('is-open') || els.modalView.classList.contains('is-open') || els.orbitView.classList.contains('is-open') || els.pencilGuideOverlay?.classList.contains('is-open') || els.cropOverlay?.classList.contains('is-open') || els.photoFullOverlay?.classList.contains('is-open')) {
      return;
    }
    const wasDeckCardsOpen = Boolean(state.isDeckCardsOpen);
    if (state.trialCardId) {
      state.trialCardId = null;
      rebuildActiveCards();
    }
    clearOverviewStatusTimers();
    state.isOverviewOpen = true;
    resetOverviewSearch();
    renderDeckHub();
    els.overviewScreen.style.backgroundColor = '#FFFFFF';
    openFixedLayer(els.overviewScreen);
    setIosStatusBarColor('#FFFFFF', false);

    // Keep #deckCardsScreen visible underneath while #overviewScreen fades in on top -> zero colored-card flash!
    if (wasDeckCardsOpen && els.deckCardsScreen) {
      state.isDeckCardsOpen = false;
      setTimeout(() => {
        if (!state.isDeckCardsOpen && els.deckCardsScreen) {
          els.deckCardsScreen.classList.remove('is-open', 'is-dragging-card');
          els.deckCardsScreen.classList.add('is-gone');
          els.deckCardsScreen.setAttribute('aria-hidden', 'true');
        }
      }, 300);
    }
  }

  function closeOverview(targetIdx = null) {
    stopActiveVoiceDictation();
    if (els.deckSubView?.classList.contains('is-open')) {
      closeDeckSubViewAll(true);
    }
    if (!state.isOverviewOpen && targetIdx === null) return;
    if (typeof targetIdx === 'number' && !Number.isNaN(targetIdx)) {
      if (playCardTransitionSplash(targetIdx)) return;
    }
    clearOverviewStatusTimers();
    state.isOverviewOpen = false;
    resetOverviewSearch();
    resetKeyboardViewportState();

    // Cross-fade white overview veil out over 0.28s in exact lockstep with iOS UIKit's status bar fade
    els.overviewScreen.style.backgroundColor = '#FFFFFF';
    const activeObj = CARDS[state.activeCard];
    if (activeObj) applyCardThemeClass(activeObj);
    resyncActiveCardStatusBar(false);

    closeFixedLayer(els.overviewScreen, 290, () => {
      if (!state.isOverviewOpen && !els.modalView.classList.contains('is-open') && !els.orbitView.classList.contains('is-open')) {
        resyncActiveCardStatusBar(false);
      }
    });
  }

  function getFilteredOverviewCards() {
    const q = normalizeSearchText(state.overviewSearchQuery);
    const list = ALL_CARDS.map((card, idx) => ({ card, idx }));
    if (!q) return list;
    return list.filter(({ card }) => {
      const i18n = CARD_TITLES_I18N[card.id] || {};
      const engineObj = CARD_ENGINES[card.engine];
      const pool = [
        card.id,
        card.label,
        i18n.bi, i18n.vi, i18n.en, i18n.zh,
        card.tagline?.bi, card.tagline?.vi, card.tagline?.en,
        card.purpose?.bi, card.purpose?.vi, card.purpose?.en,
        ...(card.features?.bi || []),
        ...(card.features?.en || []),
        ...(card.keywords || []),
        engineObj?.label?.bi, engineObj?.label?.vi, engineObj?.label?.en
      ].filter(Boolean).join(' ');
      return normalizeSearchText(pool).includes(q);
    });
  }

  function renderOverviewGrid() {
    renderDeckHub();
  }

  function bindGlobalPinchGesture() {
    let pinchStartDist = null;
    let pinchHandled = false;

    const getDist = (t1, t2) => Math.hypot(t1.clientX - t2.clientX, t1.clientY - t2.clientY);

    // Prevent Safari native pinch-zoom so 2-finger gesture triggers Overview / to-plan zoom smoothly
    document.addEventListener('gesturestart', (e) => e.preventDefault(), { passive: false });
    document.addEventListener('gesturechange', (e) => e.preventDefault(), { passive: false });

    document.addEventListener('touchstart', (e) => {
      if (e.touches.length === 2 && !state.isDraggingOverview && !state.isDraggingTodo && !state.isDraggingPlace) {
        pinchStartDist = getDist(e.touches[0], e.touches[1]);
        pinchHandled = false;
      } else {
        pinchStartDist = null;
      }
    }, { passive: true });

    document.addEventListener('touchmove', (e) => {
      if (els.cropOverlay?.classList.contains('is-open') || els.photoFullOverlay?.classList.contains('is-open') || els.photoSaveMenuOverlay?.classList.contains('is-open')) return;
      if (e.touches.length !== 2 || pinchStartDist === null || pinchHandled) return;
      e.preventDefault();
      const curDist = getDist(e.touches[0], e.touches[1]);
      const delta = curDist - pinchStartDist;
      const ratio = curDist / Math.max(pinchStartDist, 1);

      // Inside to-plan modal: pinch-in zooms out to 12-month grid, pinch-out zooms back to days
      if (els.modalView.classList.contains('is-open') && state.activeModalType === 'plan') {
        if (state.planViewMode === 'days' && (delta < -40 || ratio < 0.80)) {
          pinchHandled = true;
          state.planViewMode = 'months';
          renderTodoPlanBody();
        } else if (state.planViewMode === 'months' && (delta > 40 || ratio > 1.22)) {
          pinchHandled = true;
          state.planViewMode = 'days';
          renderTodoPlanBody();
        }
        return;
      }

      if (els.overlay.classList.contains('is-open') || els.deckSubView?.classList.contains('is-open') || state.isOnboardingOpen || state.isDraggingOverview) return;

      // 3-Level Spatial Pinch Navigation:
      // Pinch-IN:  Level 3 (Single Card) -> Level 2 (Deck Cards Overview) -> Level 1 (Deck Hub)
      // Pinch-OUT: Level 1 (Deck Hub)    -> Level 2 (Deck Cards Overview) -> Level 3 (Single Card)
      if (delta < -46 || ratio < 0.78) {
        if (!state.isOverviewOpen && !state.isDeckCardsOpen) {
          pinchHandled = true;
          if (state.trialCardId) openOverview();
          else openDeckCardsOverview();
        } else if (state.isDeckCardsOpen && !state.isOverviewOpen) {
          pinchHandled = true;
          openOverview();
        }
      } else if (delta > 46 || ratio > 1.24) {
        if (state.isOverviewOpen) {
          pinchHandled = true;
          openDeckCardsOverview({ fromHub: true });
        } else if (state.isDeckCardsOpen) {
          pinchHandled = true;
          closeDeckCardsOverview();
        }
      }
    }, { passive: false });

    document.addEventListener('touchend', (e) => {
      if (e.touches.length < 2) {
        pinchStartDist = null;
        pinchHandled = false;
      }
    }, { passive: true });

    // Desktop shortcut: Escape steps through Sub-View -> Sheet -> Deck Hub -> Deck Cards Overview -> Single Card
    window.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      if (els.deckSubView?.classList.contains('is-open')) {
        popDeckSubView();
      } else if (els.overlay.classList.contains('is-open')) {
        closeSheet();
      } else if (state.isOverviewOpen && !state.isOnboardingOpen) {
        openDeckCardsOverview({ fromHub: true });
      } else if (state.isDeckCardsOpen) {
        closeDeckCardsOverview();
      }
    });
  }

  /* ==================== HORIZONTAL SWIPE GESTURE ==================== */
  function bindCardSwipe() {
    let startX = null;
    let startY = null;

    const isAnyDragBlocking = () => (
      state.isDraggingTodo || state.isDraggingPlace || state.isDraggingOverview || state.isHoldingTodoScope ||
      (Date.now() - Math.max(state.lastTodoDragEnd, state.lastTodoScopeGestureEnd, state.lastPlaceDragEnd, state.lastOverviewDragEnd) < 320)
    );

    const onStart = (x, y) => {
      if (isAnyDragBlocking() || state.isOverviewOpen || state.isDeckCardsOpen) return;
      startX = x;
      startY = y;
    };

    const onEnd = (x, y) => {
      if (startX === null || isAnyDragBlocking() || state.isOverviewOpen || state.isDeckCardsOpen) {
        startX = null;
        startY = null;
        return;
      }
      const dx = x - startX;
      const dy = y - startY;
      startX = null;
      startY = null;
      if (Math.abs(dx) > 46 && Math.abs(dx) > Math.abs(dy) * 1.35) {
        if (CARDS.length <= 1) return;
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
    updateBudgetHistoryButtons();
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
              <div class="tx-actions">
                <button type="button" class="tx-icon-btn tx-edit" data-edit="${item.id}" aria-label="Chỉnh sửa">${ICON_PENCIL}</button>
                <button type="button" class="tx-icon-btn tx-del" data-del="${item.id}" aria-label="Xóa">${ICON_TRASH}</button>
              </div>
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

    els.ledger.querySelectorAll('.tx-edit').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const id = btn.dataset.edit;
        const target = state.budgetItems.find((x) => x.id === id);
        if (target) openSheet('edit-budget', target);
      });
    });

    els.ledger.querySelectorAll('.tx-del').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const id = btn.dataset.del;
        state.budgetItems = state.budgetItems.filter((x) => x.id !== id);
        state.expandedBudgetId = null;
        saveBudgetItems();
        recordBudgetHistorySnapshot('Xóa');
        renderBudget();
        showToast('Đã xóa');
      });
    });

    if (state.activeCard === 0) updateBottomStamp();
  }

  /* ==================== CARD 2: TO-DO ==================== */
  let todoScopeSwitchTimer = null;
  let todoScopeLabelTimer = null;

  function getTodosForDate(dateKey = getActiveTodoViewDateKey(), scopeFilter = state.todoScope) {
    const dk = dateKey || getTodayKey();
    const list = state.todoItems.filter((t) => (t.dateKey || getTodayKey()) === dk && matchesTodoScope(t, scopeFilter));
    const pinned = list.filter((t) => !t.done && (t.doing || t.prior)).sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    const normal = list.filter((t) => !t.done && !t.doing && !t.prior).sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    const done = list.filter((t) => t.done).sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    return [...pinned, ...normal, ...done];
  }

  function getTodayTodos(scopeFilter = state.todoScope) {
    return getTodosForDate(getActiveTodoViewDateKey(), scopeFilter);
  }

  function normalizeTodayOrder(orderedIds, dateKey = getActiveTodoViewDateKey()) {
    const targetDay = dateKey || getTodayKey();
    const allForDay = getTodosForDate(targetDay, 'all');
    const subsetSet = new Set(orderedIds);
    const targetSlots = [];
    allForDay.forEach((it, idx) => {
      if (subsetSet.has(it.id)) targetSlots.push(idx);
    });
    const orderMap = new Map();
    allForDay.forEach((it, idx) => orderMap.set(it.id, idx));
    orderedIds.forEach((id, i) => {
      if (i < targetSlots.length) orderMap.set(id, targetSlots[i]);
    });

    let dailyChanged = false;
    state.todoItems.forEach((item) => {
      if ((item.dateKey || getTodayKey()) === targetDay && orderMap.has(item.id)) {
        item.order = orderMap.get(item.id);
        if (item.dailyId) {
          const tpl = state.dailyTemplates.find((d) => d.id === item.dailyId);
          if (tpl && tpl.order !== item.order) {
            tpl.order = item.order;
            dailyChanged = true;
          }
        }
      }
    });
    saveTodoItems();
    if (dailyChanged) saveDailyTemplates();
  }

  function renderTodoDateNav() {
    if (!els.btnTodoDateBox || !els.todoDateBoxText) return;
    const viewKey = getActiveTodoViewDateKey();
    const todayKey = getTodayKey();
    els.todoDateBoxText.textContent = formatTodoDateBoxLabel(viewKey);
    els.btnTodoDateBox.classList.toggle('is-other-day', viewKey !== todayKey);
  }

  function setTodoViewDate(nextDateKey, animate = true) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(nextDateKey || ''))) return;
    const prevKey = getActiveTodoViewDateKey();
    const changed = prevKey !== nextDateKey;
    state.todoViewDateKey = nextDateKey;
    state.expandedTodoId = null;
    state.addingLittleForId = null;
    state.todoOverviewBucket = null;
    renderTodoDateNav();

    const stageEl = els.todoStage || els.todoList;
    if (!changed || !animate || !stageEl) {
      renderTodos();
      return;
    }

    clearTimeout(todoScopeSwitchTimer);
    stageEl.classList.add('is-scope-switching');
    todoScopeSwitchTimer = setTimeout(() => {
      renderTodos();
      if (els.todoList) els.todoList.scrollTop = 0;
      requestAnimationFrame(() => {
        stageEl.classList.remove('is-scope-switching');
      });
    }, 115);
  }

  function shiftTodoViewDate(deltaDays) {
    const nextKey = addDaysToDateKey(getActiveTodoViewDateKey(), deltaDays);
    setTodoViewDate(nextKey, true);
  }

  function renderTodoScopeButton(animateLabel = false) {
    const btn = els.btnTodoScope;
    const lbl = els.todoScopeLabel;
    if (!btn || !lbl) return;
    const cur = TODO_SCOPES.includes(state.todoScope) ? state.todoScope : 'all';
    btn.classList.remove('is-scope-all', 'is-scope-work', 'is-scope-personal', 'is-scope-overview');
    btn.classList.add(`is-scope-${cur}`);

    const nextText = tr(cur);
    clearTimeout(todoScopeLabelTimer);
    if (!animateLabel || lbl.textContent === nextText) {
      lbl.classList.remove('is-morphing');
      lbl.textContent = nextText;
      return;
    }

    lbl.classList.add('is-morphing');
    todoScopeLabelTimer = setTimeout(() => {
      lbl.textContent = nextText;
      requestAnimationFrame(() => lbl.classList.remove('is-morphing'));
    }, 125);
  }

  function setTodoScope(nextScope, animateTransition = true) {
    if (!TODO_SCOPES.includes(nextScope)) return;
    const changed = state.todoScope !== nextScope;
    state.todoScope = nextScope;
    if (nextScope === 'work' || nextScope === 'personal') {
      state.lastTodoAddScope = nextScope;
    }
    state.expandedTodoId = null;
    state.addingLittleForId = null;
    state.todoOverviewBucket = null;
    saveTodoScope();
    renderTodoScopeButton(changed && Boolean(animateTransition));

    const stageEl = els.todoStage || els.todoList;
    if (!changed || !animateTransition || !stageEl) {
      renderTodos();
      return;
    }

    clearTimeout(todoScopeSwitchTimer);

    // When selected from the Hold-and-Drag veil, swap DOM synchronously underneath the veil
    // so the veil lifts once in a single silky 60fps pass with zero double-fade flicker!
    if (animateTransition === 'veil') {
      stageEl.classList.add('is-instant-swap');
      stageEl.classList.remove('is-scope-switching');
      renderTodos();
      if (els.todoList) els.todoList.scrollTop = 0;
      requestAnimationFrame(() => {
        stageEl.classList.remove('is-instant-swap');
      });
      return;
    }

    stageEl.classList.add('is-scope-switching');
    todoScopeSwitchTimer = setTimeout(() => {
      renderTodos();
      if (els.todoList) els.todoList.scrollTop = 0;
      requestAnimationFrame(() => {
        stageEl.classList.remove('is-scope-switching');
      });
    }, 125);
  }

  function cycleTodoScope() {
    const idx = TODO_SCOPES.indexOf(state.todoScope);
    const next = TODO_SCOPES[(idx + 1 + TODO_SCOPES.length) % TODO_SCOPES.length];
    setTodoScope(next, true);
  }

  function initTodoScopeSwitcher() {
    const btn = els.btnTodoScope;
    const overlay = els.todoScopeOverlay;
    const guideSvg = els.todoScopeGuideSvg;
    if (!btn || !overlay) return;

    const boxEls = Array.from(overlay.querySelectorAll('.todo-scope-box'));
    let holdTimer = null;
    let closeOverlayTimer = null;
    let session = null;
    let lastTouchEndAt = 0;

    function clearHoldTimer() {
      if (holdTimer) {
        clearTimeout(holdTimer);
        holdTimer = null;
      }
    }

    function renderTetherSvg(anchorX, anchorY, tipX, tipY, hasTarget) {
      if (!guideSvg) return;
      const dividerY = anchorY + 100;
      const dividerLine = `<line x1="${anchorX - 76}" y1="${dividerY}" x2="${anchorX + 76}" y2="${dividerY}" stroke="rgba(41, 35, 22, 0.15)" stroke-width="1.2" stroke-dasharray="3 4" stroke-linecap="round" />`;
      if (tipX === null || tipY === null) {
        guideSvg.innerHTML = `
          ${dividerLine}
          <circle cx="${anchorX}" cy="${anchorY}" r="3.5" fill="rgba(41, 35, 22, 0.24)" />
        `;
        return;
      }
      const tipFill = hasTarget ? '#D4A017' : 'rgba(41, 35, 22, 0.34)';
      guideSvg.innerHTML = `
        ${dividerLine}
        <line x1="${anchorX}" y1="${anchorY}" x2="${tipX}" y2="${tipY}" stroke="rgba(41, 35, 22, 0.24)" stroke-width="1.8" stroke-dasharray="3.5 4.5" stroke-linecap="round" />
        <circle cx="${anchorX}" cy="${anchorY}" r="3.2" fill="rgba(41, 35, 22, 0.26)" />
        <circle cx="${tipX}" cy="${tipY}" r="4.8" fill="${tipFill}" />
      `;
    }

    function enterHoldPicker() {
      if (!session || session.mode === 'holding') return;
      clearHoldTimer();
      if (closeOverlayTimer) {
        clearTimeout(closeOverlayTimer);
        closeOverlayTimer = null;
      }

      session.mode = 'holding';
      session.targetedScope = null;
      state.isHoldingTodoScope = true;

      btn.classList.remove('is-pressing');
      btn.classList.add('is-hold-active');

      const r = btn.getBoundingClientRect();
      const anchorX = Math.round(r.left + r.width / 2);
      const anchorY = Math.round(r.top + r.height / 2);
      const vw = window.innerWidth || 390;
      const outerX = Math.max(98, Math.min(118, Math.round(vw * 0.285)));
      const row1Y = 66;
      const row2Y = 134;

      const offsetByScope = {
        all:      { dx: -outerX, dy: row1Y },
        work:     { dx: 0,       dy: row1Y },
        personal: { dx: outerX,  dy: row1Y },
        overview: { dx: 0,       dy: row2Y }
      };

      overlay.style.setProperty('--anchor-x', `${anchorX}px`);
      overlay.style.setProperty('--anchor-y', `${anchorY}px`);

      session.anchorX = anchorX;
      session.anchorY = anchorY;
      session.boxesMeta = boxEls.map((el) => {
        const key = el.dataset.scopeBox;
        const off = offsetByScope[key] || { dx: 0, dy: row1Y };
        const len = Math.hypot(off.dx, off.dy) || 1;
        const txtEl = el.querySelector('.todo-scope-box-text');
        if (txtEl) txtEl.textContent = tr(key);
        el.style.setProperty('--tx', `${off.dx}px`);
        el.style.setProperty('--ty', `${off.dy}px`);
        el.style.setProperty('--mx', '0px');
        el.style.setProperty('--my', '0px');
        el.classList.toggle('is-current', key === state.todoScope);
        el.classList.remove('is-targeted', 'is-dimmed');
        return {
          el,
          key,
          dx: off.dx,
          dy: off.dy,
          cx: anchorX + off.dx,
          cy: anchorY + off.dy,
          ux: off.dx / len,
          uy: off.dy / len
        };
      });

      renderTetherSvg(anchorX, anchorY, null, null, false);

      overlay.classList.remove('is-gone', 'is-closing', 'is-dragging');
      void overlay.offsetWidth;
      overlay.classList.add('is-open');
      overlay.setAttribute('aria-hidden', 'false');

      if (navigator.vibrate) navigator.vibrate(14);
    }

    function updateHoldDrag(clientX, clientY) {
      if (!session || session.mode !== 'holding') return;
      session.lastX = clientX;
      session.lastY = clientY;

      const vx = clientX - session.startX;
      const vy = clientY - session.startY;
      const dist = Math.hypot(vx, vy);
      const DEADZONE = 16;

      let nextTarget = null;
      if (dist >= DEADZONE && !(vy < -38 && Math.abs(vx) < 42)) {
        overlay.classList.add('is-dragging');
        const nx = vx / dist;
        const ny = vy / dist;
        const amp = Math.max(1, 72 / dist);
        const effX = session.anchorX + vx * amp;
        const effY = session.anchorY + vy;
        let bestDist = Infinity;

        session.boxesMeta.forEach((b) => {
          const d = Math.hypot((effX - b.cx) * 0.92, (effY - b.cy) * 1.08);
          if (d < bestDist) {
            bestDist = d;
            nextTarget = b.key;
          }
        });

        const clampDist = Math.min(dist, 142);
        const tipX = Math.round(session.anchorX + nx * clampDist);
        const tipY = Math.round(session.anchorY + ny * clampDist);
        renderTetherSvg(session.anchorX, session.anchorY, tipX, tipY, Boolean(nextTarget));
      } else {
        renderTetherSvg(session.anchorX, session.anchorY, null, null, false);
      }

      if (nextTarget !== session.targetedScope) {
        session.targetedScope = nextTarget;
        if (nextTarget && navigator.vibrate) navigator.vibrate(8);
      }

      session.boxesMeta.forEach((b) => {
        const isHit = b.key === nextTarget;
        b.el.classList.toggle('is-targeted', isHit);
        b.el.classList.toggle('is-dimmed', Boolean(nextTarget) && !isHit);
        if (isHit) {
          const pullX = Math.max(-7, Math.min(7, (clientX - b.cx) * 0.08));
          const pullY = Math.max(-7, Math.min(7, (clientY - b.cy) * 0.08));
          b.el.style.setProperty('--mx', `${pullX.toFixed(1)}px`);
          b.el.style.setProperty('--my', `${pullY.toFixed(1)}px`);
        } else {
          b.el.style.setProperty('--mx', '0px');
          b.el.style.setProperty('--my', '0px');
        }
      });
    }

    function finishSession(isCancel = false) {
      if (!session) return;
      const s = session;
      session = null;
      clearHoldTimer();
      btn.classList.remove('is-pressing', 'is-hold-active');

      if (s.mode === 'pending') {
        const moved = Math.hypot(s.lastX - s.startX, s.lastY - s.startY);
        if (!isCancel && moved < 18) {
          cycleTodoScope();
        }
        return;
      }

      const chosen = !isCancel ? s.targetedScope : null;
      state.isHoldingTodoScope = false;
      state.lastTodoScopeGestureEnd = Date.now();

      if (chosen && chosen !== state.todoScope) {
        if (navigator.vibrate) navigator.vibrate(12);
        setTodoScope(chosen, 'veil');
      }

      overlay.classList.remove('is-dragging');
      overlay.classList.add('is-closing');
      overlay.classList.remove('is-open');
      overlay.setAttribute('aria-hidden', 'true');

      closeOverlayTimer = setTimeout(() => {
        closeOverlayTimer = null;
        if (!state.isHoldingTodoScope) {
          overlay.classList.add('is-gone');
          overlay.classList.remove('is-closing');
          boxEls.forEach((el) => el.classList.remove('is-targeted', 'is-dimmed', 'is-current'));
        }
      }, 210);
    }

    function beginSession(x, y, pointerType) {
      if (session) return;
      session = {
        pointerType,
        mode: 'pending',
        startX: x,
        startY: y,
        lastX: x,
        lastY: y,
        startTime: Date.now(),
        targetedScope: null,
        anchorX: 0,
        anchorY: 0,
        boxesMeta: []
      };
      btn.classList.add('is-pressing');
      clearHoldTimer();
      holdTimer = setTimeout(() => {
        enterHoldPicker();
      }, 240);
    }

    btn.addEventListener('contextmenu', (e) => e.preventDefault());

    btn.addEventListener('touchstart', (e) => {
      if (e.touches.length !== 1) return;
      e.stopPropagation();
      const t = e.touches[0];
      beginSession(t.clientX, t.clientY, 'touch');
    }, { passive: true });

    window.addEventListener('touchmove', (e) => {
      if (!session || session.pointerType !== 'touch') return;
      if (e.touches.length !== 1) {
        finishSession(true);
        return;
      }
      const t = e.touches[0];
      session.lastX = t.clientX;
      session.lastY = t.clientY;
      if (session.mode === 'pending') {
        const dist = Math.hypot(t.clientX - session.startX, t.clientY - session.startY);
        if (dist >= 20 && (Date.now() - session.startTime) >= 75) {
          enterHoldPicker();
          updateHoldDrag(t.clientX, t.clientY);
        }
        return;
      }
      if (e.cancelable) e.preventDefault();
      updateHoldDrag(t.clientX, t.clientY);
    }, { passive: false });

    window.addEventListener('touchend', () => {
      if (!session || session.pointerType !== 'touch') return;
      lastTouchEndAt = Date.now();
      finishSession(false);
    }, { passive: true });

    window.addEventListener('touchcancel', () => {
      if (!session || session.pointerType !== 'touch') return;
      lastTouchEndAt = Date.now();
      finishSession(true);
    }, { passive: true });

    btn.addEventListener('mousedown', (e) => {
      if (e.button !== 0 || (Date.now() - lastTouchEndAt < 450)) return;
      e.stopPropagation();
      beginSession(e.clientX, e.clientY, 'mouse');
    });

    window.addEventListener('mousemove', (e) => {
      if (!session || session.pointerType !== 'mouse') return;
      session.lastX = e.clientX;
      session.lastY = e.clientY;
      if (session.mode === 'pending') {
        const dist = Math.hypot(e.clientX - session.startX, e.clientY - session.startY);
        if (dist >= 20 && (Date.now() - session.startTime) >= 75) {
          enterHoldPicker();
          updateHoldDrag(e.clientX, e.clientY);
        }
        return;
      }
      e.preventDefault();
      updateHoldDrag(e.clientX, e.clientY);
    });

    window.addEventListener('mouseup', () => {
      if (!session || session.pointerType !== 'mouse') return;
      finishSession(false);
    });

    btn.addEventListener('click', (e) => {
      // Only handle keyboard activation (Enter / Space where detail === 0)
      if (e.detail === 0) {
        cycleTodoScope();
      }
    });
  }

  function updateTodoOverflowMask() {
    const el = els.todoList;
    const overflows = el.scrollHeight > el.clientHeight + 8;
    const atBottom = el.scrollTop + el.clientHeight >= el.scrollHeight - 10;
    el.classList.toggle('has-overflow', overflows && !atBottom);
  }

  function moveTodoItemToTop(targetItem) {
    if (!targetItem) return;
    const dk = targetItem.dateKey || getTodayKey();
    const sameDay = state.todoItems.filter((t) => (t.dateKey || getTodayKey()) === dk);
    const pinned = sameDay
      .filter((t) => !t.done && (t.doing || t.prior) && t.id !== targetItem.id)
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    const normal = sameDay
      .filter((t) => !t.done && !t.doing && !t.prior && t.id !== targetItem.id)
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    const done = sameDay
      .filter((t) => t.done && t.id !== targetItem.id)
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

    let ordered;
    if (targetItem.done) {
      ordered = [...pinned, ...normal, targetItem, ...done];
    } else if (targetItem.doing || targetItem.prior) {
      ordered = [targetItem, ...pinned, ...normal, ...done];
    } else {
      ordered = [...pinned, targetItem, ...normal, ...done];
    }

    let dailyChanged = false;
    ordered.forEach((it, idx) => {
      it.order = idx;
      if (it.dailyId) {
        const tpl = state.dailyTemplates.find((d) => d.id === it.dailyId);
        if (tpl && tpl.order !== idx) {
          tpl.order = idx;
          dailyChanged = true;
        }
      }
    });
    if (dailyChanged) saveDailyTemplates();
  }

  function insertNewNormalTodoItem(newItem, targetDateKey) {
    const dk = targetDateKey || getTodayKey();
    const sameDay = state.todoItems.filter((t) => (t.dateKey || getTodayKey()) === dk);
    const pinned = sameDay
      .filter((t) => !t.done && (t.doing || t.prior))
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    const normal = sameDay
      .filter((t) => !t.done && !t.doing && !t.prior)
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    const done = sameDay
      .filter((t) => t.done)
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

    state.todoItems.unshift(newItem);
    const ordered = [...pinned, newItem, ...normal, ...done];

    let dailyChanged = false;
    ordered.forEach((it, idx) => {
      it.order = idx;
      if (it.dailyId) {
        const tpl = state.dailyTemplates.find((d) => d.id === it.dailyId);
        if (tpl && tpl.order !== idx) {
          tpl.order = idx;
          dailyChanged = true;
        }
      }
    });
    if (dailyChanged) saveDailyTemplates();
  }

  function renderTodos(focusLittleId = null) {
    ensureDailyTodosForToday();
    renderTodoScopeButton(false);
    renderTodoDateNav();

    const poppingStarId = state.justStarredTodoId;
    state.justStarredTodoId = null;

    const isOverviewMode = state.todoScope === 'overview';
    if (els.todoAddWrap) els.todoAddWrap.classList.toggle('is-hidden', isOverviewMode);
    if (els.todoOverviewStats) els.todoOverviewStats.classList.toggle('is-hidden', !isOverviewMode);
    if (els.todoList) els.todoList.classList.toggle('is-overview-mode', isOverviewMode);
    els.todoFilterChipWrap.classList.toggle('is-hidden', isOverviewMode || !state.todoFilterDoneOnly);

    const todayItems = getTodayTodos();
    if (isOverviewMode && els.todoOverviewStats) {
      const doneCnt = todayItems.filter((t) => t.done).length;
      const doingCnt = todayItems.filter((t) => !t.done && t.doing).length;
      const todoCnt = todayItems.filter((t) => !t.done && !t.doing).length;
      const b = state.todoOverviewBucket;

      els.todoOverviewStats.innerHTML = `
        <button type="button" class="todo-ov-stat-box is-done-stat ${b === 'done' ? 'is-active-filter' : ''}" data-ov-bucket="done">
          <span class="todo-ov-stat-num">${doneCnt}</span>
          <span class="todo-ov-stat-label">to-done</span>
        </button>
        <button type="button" class="todo-ov-stat-box is-doing-stat ${b === 'doing' ? 'is-active-filter' : ''}" data-ov-bucket="doing">
          <span class="todo-ov-stat-num">${doingCnt}</span>
          <span class="todo-ov-stat-label">to-doing</span>
        </button>
        <button type="button" class="todo-ov-stat-box is-todo-stat ${b === 'todo' ? 'is-active-filter' : ''}" data-ov-bucket="todo">
          <span class="todo-ov-stat-num">${todoCnt}</span>
          <span class="todo-ov-stat-label">to-do</span>
        </button>
      `;

      els.todoOverviewStats.querySelectorAll('[data-ov-bucket]').forEach((boxBtn) => {
        boxBtn.addEventListener('click', () => {
          const picked = boxBtn.dataset.ovBucket;
          state.todoOverviewBucket = state.todoOverviewBucket === picked ? null : picked;
          renderTodos();
        });
      });
    }

    let visible = todayItems;
    if (isOverviewMode) {
      if (state.todoOverviewBucket === 'done') visible = todayItems.filter((t) => t.done);
      else if (state.todoOverviewBucket === 'doing') visible = todayItems.filter((t) => !t.done && t.doing);
      else if (state.todoOverviewBucket === 'todo') visible = todayItems.filter((t) => !t.done && !t.doing);
    } else if (state.todoFilterDoneOnly) {
      visible = todayItems.filter((t) => t.done);
    }

    const showScopeTag = state.todoScope === 'all' || isOverviewMode;

    if (visible.length === 0) {
      els.todoList.innerHTML = '';
      els.todoList.classList.remove('has-overflow');
      if (CARDS[state.activeCard]?.id === 'todo') updateBottomStamp();
      return;
    }

    els.todoList.innerHTML = visible.map((item) => {
      const isExpanded = state.expandedTodoId === item.id;
      const isAddingLittle = state.addingLittleForId === item.id;
      const isStarred = Boolean((item.prior || item.doing) && !item.done);
      const isDaily = Boolean(item.dailyId);
      const itemScope = getTodoItemScope(item);
      const flipTarget = itemScope === 'work' ? 'personal' : 'work';
      const littles = Array.isArray(item.littles) ? item.littles : [];
      const hasMeta = Boolean(showScopeTag || item.time || isDaily);
      const dragGroup = item.done ? 'done' : ((item.doing || item.prior) ? 'pinned' : 'active');

      const littlesHtml = littles.length > 0 ? `
        <div class="todo-littles-list">
          ${littles.map((sub) => `
            <div class="todo-little-row ${sub.done ? 'is-done' : ''}">
              <button type="button" class="todo-little-toggle" data-little-toggle="${sub.id}" data-todo-id="${item.id}">
                <span class="todo-little-box">${sub.done ? ICON_CHECK : ''}</span>
                <span class="todo-little-text">${escapeHtml(sub.text)}</span>
              </button>
              <button type="button" class="todo-little-del" data-little-del="${sub.id}" data-todo-id="${item.id}" aria-label="Xóa công đoạn">×</button>
            </div>
          `).join('')}
        </div>
      ` : '';

      const composerHtml = isAddingLittle ? `
        <div class="todo-little-composer" data-little-composer="${item.id}">
          <textarea class="todo-little-input is-autogrow" rows="1" data-little-input="${item.id}" placeholder="add-step..."></textarea>
          <button type="button" class="todo-little-add-btn" data-little-add="${item.id}" aria-label="Thêm bước">${ICON_PLUS}</button>
          <button type="button" class="todo-little-close-btn" data-little-close="${item.id}" aria-label="Đóng">×</button>
        </div>
      ` : '';

      return `
        <div class="todo-card ${item.done ? 'is-done' : ''} ${isStarred ? 'is-starred' : ''}" data-todo-id="${item.id}" data-todo-group="${dragGroup}">
          <button type="button" class="todo-star-btn ${isStarred ? 'is-starred' : ''} ${poppingStarId === item.id ? 'is-popping' : ''}" data-star-todo="${item.id}" aria-label="Ưu tiên">${ICON_TODO_STAR}</button>
          <div class="todo-card-main">
            <div class="todo-card-content" data-toggle-detail="${item.id}">
              <div class="todo-card-text">${escapeHtml(item.text)}</div>
              ${hasMeta ? `
                <div class="todo-card-meta">
                  ${showScopeTag ? `<span class="todo-scope-tag is-${itemScope}">${itemScope}</span>` : ''}
                  ${item.time ? `<span class="todo-card-time">${escapeHtml(item.time)}</span>` : ''}
                  ${isDaily ? `<span class="todo-daily-tag">daily</span>` : ''}
                </div>
              ` : ''}
            </div>
            <div class="todo-side-btns">
              <button type="button" class="todo-edit-btn" data-edit-todo="${item.id}" aria-label="Chỉnh sửa">${ICON_PENCIL}</button>
              <button type="button" class="todo-check-btn" data-check="${item.id}" aria-label="Hoàn thành">
                <span class="todo-check-box">${item.done ? ICON_CHECK : ''}</span>
              </button>
            </div>
          </div>
          ${littlesHtml}
          ${composerHtml}
          ${isExpanded ? `
            <div class="todo-card-actions">
              <div class="todo-actions-row is-row-2">
                <button type="button" class="todo-opt-btn ${isDaily ? 'is-active-daily' : ''}" data-todo-opt="daily" data-todo-id="${item.id}">daily</button>
                <button type="button" class="todo-opt-btn" data-todo-opt="tomorrow" data-todo-id="${item.id}">to-morrow</button>
                <button type="button" class="todo-opt-btn ${isAddingLittle ? 'is-active-little' : ''}" data-todo-opt="little" data-todo-id="${item.id}">add-step</button>
              </div>
              <div class="todo-actions-row is-row-2-cols">
                <button type="button" class="todo-opt-btn" data-todo-opt="toggle-scope" data-todo-id="${item.id}">→ ${flipTarget}</button>
                <button type="button" class="todo-opt-btn is-delete" data-todo-opt="delete" data-todo-id="${item.id}">xóa</button>
              </div>
            </div>
          ` : ''}
        </div>
      `;
    }).join('');

    els.todoList.querySelectorAll('[data-star-todo]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const item = state.todoItems.find((t) => t.id === btn.dataset.starTodo);
        if (!item) return;
        const nextStar = !(item.prior || item.doing);
        item.prior = nextStar;
        item.doing = false;
        if (nextStar) {
          if (item.done) {
            item.done = false;
            item.completedAt = null;
          }
          state.justStarredTodoId = item.id;
          moveTodoItemToTop(item);
        }
        if (item.dailyId) {
          const tpl = state.dailyTemplates.find((d) => d.id === item.dailyId);
          if (tpl) {
            tpl.prior = nextStar;
            saveDailyTemplates();
          }
        }
        if (navigator.vibrate) navigator.vibrate(10);
        saveTodoItems();
        renderTodos();
      });
    });

    els.todoList.querySelectorAll('[data-edit-todo]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const item = state.todoItems.find((t) => t.id === btn.dataset.editTodo);
        if (item) openSheet('edit-todo', item);
      });
    });

    els.todoList.querySelectorAll('.todo-check-btn').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const id = btn.dataset.check;
        const item = state.todoItems.find((t) => t.id === id);
        if (!item) return;
        item.done = !item.done;
        if (item.done) item.doing = false;
        item.completedAt = item.done ? new Date().toISOString() : null;
        if (item.done) {
          const maxOrder = getTodayTodos('all').reduce((m, x) => Math.max(m, x.order ?? 0), 0);
          item.order = maxOrder + 1;
        }
        saveTodoItems();
        renderTodos();
      });
    });

    els.todoList.querySelectorAll('.todo-card-content').forEach((el) => {
      el.addEventListener('click', () => {
        if (state.isDraggingTodo || (Date.now() - state.lastTodoDragEnd < 320)) return;
        const id = el.dataset.toggleDetail;
        const closing = state.expandedTodoId === id;
        state.expandedTodoId = closing ? null : id;
        if (closing && state.addingLittleForId === id) {
          state.addingLittleForId = null;
        }
        renderTodos();
      });
    });

    els.todoList.querySelectorAll('[data-little-toggle]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const item = state.todoItems.find((t) => t.id === btn.dataset.todoId);
        if (!item || !Array.isArray(item.littles)) return;
        const sub = item.littles.find((s) => s.id === btn.dataset.littleToggle);
        if (!sub) return;
        sub.done = !sub.done;
        saveTodoItems();
        renderTodos();
      });
    });

    els.todoList.querySelectorAll('[data-little-del]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const item = state.todoItems.find((t) => t.id === btn.dataset.todoId);
        if (!item || !Array.isArray(item.littles)) return;
        item.littles = item.littles.filter((s) => s.id !== btn.dataset.littleDel);
        if (item.dailyId) {
          const tpl = state.dailyTemplates.find((d) => d.id === item.dailyId);
          if (tpl) {
            tpl.littles = normalizeTodoLittles(item.littles).map((s) => ({ ...s, done: false }));
            saveDailyTemplates();
          }
        }
        saveTodoItems();
        renderTodos();
      });
    });

    const commitNewLittle = (todoId) => {
      const inp = els.todoList.querySelector(`[data-little-input="${todoId}"]`);
      const item = state.todoItems.find((t) => t.id === todoId);
      if (!inp || !item) return;
      const text = inp.value.trim();
      if (!text) {
        state.addingLittleForId = null;
        renderTodos();
        return;
      }
      if (!Array.isArray(item.littles)) item.littles = [];
      item.littles.push({
        id: `tl_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        text,
        done: false
      });
      if (item.dailyId) {
        const tpl = state.dailyTemplates.find((d) => d.id === item.dailyId);
        if (tpl) {
          tpl.littles = normalizeTodoLittles(item.littles).map((s) => ({ ...s, done: false }));
          saveDailyTemplates();
        }
      }
      saveTodoItems();
      renderTodos(todoId);
    };

    els.todoList.querySelectorAll('[data-little-add]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        commitNewLittle(btn.dataset.littleAdd);
      });
    });

    els.todoList.querySelectorAll('[data-little-close]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        state.addingLittleForId = null;
        renderTodos();
      });
    });

    els.todoList.querySelectorAll('[data-little-input]').forEach((inp) => {
      inp.addEventListener('click', (e) => e.stopPropagation());
      inp.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
          e.preventDefault();
          commitNewLittle(inp.dataset.littleInput);
        } else if (e.key === 'Escape') {
          state.addingLittleForId = null;
          renderTodos();
        }
      });
    });

    els.todoList.querySelectorAll('.todo-opt-btn').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const opt = btn.dataset.todoOpt;
        const id = btn.dataset.todoId;
        const item = state.todoItems.find((t) => t.id === id);
        if (!item) return;

        if (opt === 'doing') {
          if (item.done) {
            item.done = false;
            item.completedAt = null;
            item.doing = true;
          } else {
            item.doing = !item.doing;
          }
          if (item.doing) {
            moveTodoItemToTop(item);
          }
          state.expandedTodoId = null;
          state.addingLittleForId = null;
          saveTodoItems();
          renderTodos();
        } else if (opt === 'prior') {
          item.prior = !item.prior;
          if (item.prior) {
            state.justStarredTodoId = item.id;
            if (!item.done) moveTodoItemToTop(item);
          }
          if (item.dailyId) {
            const tpl = state.dailyTemplates.find((d) => d.id === item.dailyId);
            if (tpl) {
              tpl.prior = item.prior;
              saveDailyTemplates();
            }
          }
          state.expandedTodoId = null;
          state.addingLittleForId = null;
          saveTodoItems();
          renderTodos();
          showToast(item.prior ? 'Đã ưu tiên lên đầu' : 'Đã bỏ ưu tiên');
        } else if (opt === 'little') {
          if (state.addingLittleForId === id) {
            state.addingLittleForId = null;
            renderTodos();
          } else {
            state.addingLittleForId = id;
            renderTodos(id);
          }
        } else if (opt === 'daily') {
          if (item.dailyId) {
            const oldDailyId = item.dailyId;
            state.dailyTemplates = state.dailyTemplates.filter((d) => d.id !== oldDailyId);
            item.dailyId = null;
            saveDailyTemplates();
            saveTodoItems();
            state.expandedTodoId = null;
            state.addingLittleForId = null;
            renderTodos();
            showToast('Đã tắt daily');
          } else {
            const dailyId = `dl_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
            item.dailyId = dailyId;
            state.dailyTemplates.push({
              id: dailyId,
              text: item.text,
              time: item.time || '',
              scope: getTodoItemScope(item),
              prior: Boolean(item.prior),
              littles: normalizeTodoLittles(item.littles).map((s) => ({ ...s, done: false })),
              order: item.order ?? 0,
              skipDateKey: null
            });
            saveDailyTemplates();
            saveTodoItems();
            state.expandedTodoId = null;
            state.addingLittleForId = null;
            renderTodos();
            showToast('Đã bật daily');
          }
        } else if (opt === 'toggle-scope') {
          const nextScope = getTodoItemScope(item) === 'work' ? 'personal' : 'work';
          item.scope = nextScope;
          if (item.dailyId) {
            const tpl = state.dailyTemplates.find((d) => d.id === item.dailyId);
            if (tpl) {
              tpl.scope = nextScope;
              saveDailyTemplates();
            }
          }
          state.expandedTodoId = null;
          state.addingLittleForId = null;
          saveTodoItems();
          renderTodos();
          showToast(nextScope === 'work' ? 'Đã chuyển sang work' : 'Đã chuyển sang personal');
        } else if (opt === 'tomorrow') {
          const todayKey = getTodayKey();
          const baseKey = item.dateKey || getActiveTodoViewDateKey();
          const nextDayKey = addDaysToDateKey(baseKey, 1);
          if (item.dailyId && baseKey === todayKey) {
            const tpl = state.dailyTemplates.find((d) => d.id === item.dailyId);
            if (tpl) {
              tpl.skipDateKey = todayKey;
              saveDailyTemplates();
            }
            state.todoItems = state.todoItems.filter((t) => t.id !== id);
          } else {
            item.dateKey = nextDayKey;
            item.doing = false;
            item.done = false;
            item.completedAt = null;
          }
          state.expandedTodoId = null;
          state.addingLittleForId = null;
          saveTodoItems();
          renderTodos();
          showToast(baseKey === todayKey ? 'Đã chuyển sang ngày mai' : 'Đã chuyển sang ngày kế tiếp');
        } else if (opt === 'delete') {
          moveTodoItemToTrash(item);
          if (item.dailyId) {
            const oldDailyId = item.dailyId;
            state.dailyTemplates = state.dailyTemplates.filter((d) => d.id !== oldDailyId);
            saveDailyTemplates();
          }
          state.todoItems = state.todoItems.filter((t) => t.id !== id);
          state.expandedTodoId = null;
          state.addingLittleForId = null;
          saveTodoItems();
          renderTodos();
          showToast('Đã chuyển vào mục đã xóa gần đây');
        }
      });
    });

    autoResizeTextboxesIn(els.todoList);
    if (focusLittleId) {
      const targetInp = els.todoList.querySelector(`[data-little-input="${focusLittleId}"]`);
      if (targetInp) {
        targetInp.focus({ preventScroll: true });
        requestAnimationFrame(() => ensureFocusedFieldAboveKeyboard(targetInp));
      }
    }

    if (CARDS[state.activeCard]?.id === 'todo') updateBottomStamp();
    requestAnimationFrame(updateTodoOverflowMask);
  }

  /* ==================== LIQUID HOLD-AND-DRAG TO-DO ENGINE ==================== */
  function initTodoDragEngine() {
    const listEl = els.todoList;
    const ITEM_GAP = 10;
    let holdTimer = null;
    let pendingCard = null;
    let drag = null;
    let autoScrollRaf = null;

    function clearPending() {
      clearTimeout(holdTimer);
      holdTimer = null;
      pendingCard = null;
    }

    function stopAutoScroll() {
      if (autoScrollRaf) {
        cancelAnimationFrame(autoScrollRaf);
        autoScrollRaf = null;
      }
    }

    function computeSlotTop(index, items, originIdx, dragHeight, scrollDelta) {
      let y = items[0].baseTop - scrollDelta;
      let slot = 0;
      for (let i = 0; i < items.length; i++) {
        if (i === originIdx) continue;
        if (slot === index) return y;
        y += items[i].height + ITEM_GAP;
        slot++;
      }
      return y;
    }

    function updateLayoutFromPointer(clientX, clientY) {
      if (!drag) return;
      const dx = clientX - drag.startX;
      const dy = clientY - drag.startY;
      drag.lastX = clientX;
      drag.lastY = clientY;
      drag.dx = dx;
      drag.dy = dy;

      // Floating card follows finger 1:1 in both X and Y
      drag.wrap.style.transform = `translate3d(${dx}px, ${dy}px, 0)`;

      // Check if dragged too far outside the valid list bounds
      const lr = drag.listRect;
      const maxHorizontalDrift = Math.max(lr.width * 0.40, 118);
      const isOutOfBounds =
        Math.abs(dx) > maxHorizontalDrift ||
        clientX < lr.left - 34 ||
        clientX > lr.right + 34 ||
        clientY < lr.top - 52 ||
        clientY > lr.bottom + 52;

      drag.isOutOfBounds = isOutOfBounds;
      drag.inner.classList.toggle('is-oob', isOutOfBounds);

      const scrollDelta = listEl.scrollTop - drag.initialScrollTop;
      const ghostCenterY = drag.originRect.top + dy + drag.originRect.height / 2 + scrollDelta;

      let newTargetIdx = drag.originIdx;
      if (!isOutOfBounds) {
        newTargetIdx = 0;
        let cursorY = drag.items[0].baseTop;
        let slot = 0;
        for (let i = 0; i < drag.items.length; i++) {
          if (i === drag.originIdx) continue;
          const item = drag.items[i];
          if (ghostCenterY > cursorY + item.height / 2) {
            slot++;
            newTargetIdx = slot;
            cursorY += item.height + ITEM_GAP;
          } else {
            break;
          }
        }
      }

      if (newTargetIdx !== drag.targetIdx) {
        drag.targetIdx = newTargetIdx;
        applySiblingShifts();
      }
    }

    function applySiblingShifts() {
      if (!drag) return;
      const { items, originIdx, targetIdx, dragSpan } = drag;
      for (let i = 0; i < items.length; i++) {
        if (i === originIdx) continue;
        let shiftY = 0;
        if (targetIdx > originIdx && i > originIdx && i <= targetIdx) {
          shiftY = -dragSpan;
        } else if (targetIdx < originIdx && i >= targetIdx && i < originIdx) {
          shiftY = dragSpan;
        }
        items[i].el.style.transform = shiftY === 0 ? 'translate3d(0, 0, 0)' : `translate3d(0, ${shiftY}px, 0)`;
      }
    }

    function runAutoScrollLoop() {
      if (!drag) { stopAutoScroll(); return; }
      const lr = drag.listRect;
      const edgeZone = 48;
      let scrollStep = 0;

      if (!drag.isOutOfBounds && listEl.scrollHeight > listEl.clientHeight + 4) {
        if (drag.lastY < lr.top + edgeZone && listEl.scrollTop > 0) {
          const ratio = Math.min(1, (lr.top + edgeZone - drag.lastY) / edgeZone);
          scrollStep = -Math.ceil(ratio * 7);
        } else if (drag.lastY > lr.bottom - edgeZone && listEl.scrollTop + listEl.clientHeight < listEl.scrollHeight) {
          const ratio = Math.min(1, (drag.lastY - (lr.bottom - edgeZone)) / edgeZone);
          scrollStep = Math.ceil(ratio * 7);
        }
      }

      if (scrollStep !== 0) {
        listEl.scrollTop += scrollStep;
        updateLayoutFromPointer(drag.lastX, drag.lastY);
      }

      autoScrollRaf = requestAnimationFrame(runAutoScrollLoop);
    }

    function activateDrag(card, startX, startY) {
      if (drag) return;
      clearPending();

      // Collapse any expanded action tray / composer cleanly before measuring
      if (state.expandedTodoId || state.addingLittleForId) {
        listEl.querySelectorAll('.todo-card-actions, .todo-little-composer').forEach((a) => a.remove());
        state.expandedTodoId = null;
        state.addingLittleForId = null;
      }

      const group = card.dataset.todoGroup || 'active';
      const groupEls = Array.from(listEl.querySelectorAll(`.todo-card[data-todo-group="${group}"]`));
      const originIdx = groupEls.indexOf(card);
      if (originIdx === -1) return;

      const listRect = listEl.getBoundingClientRect();
      const items = groupEls.map((el) => {
        const r = el.getBoundingClientRect();
        return { el, id: el.dataset.todoId, rect: r, height: r.height, baseTop: r.top };
      });
      const originRect = items[originIdx].rect;
      const dragSpan = originRect.height + ITEM_GAP;

      // Build floating clone mounted outside overflow/mask container
      const wrap = document.createElement('div');
      wrap.className = 'todo-drag-wrap';
      wrap.style.left = `${originRect.left}px`;
      wrap.style.top = `${originRect.top}px`;
      wrap.style.width = `${originRect.width}px`;
      wrap.style.transform = 'translate3d(0, 0, 0)';

      const inner = card.cloneNode(true);
      inner.classList.add('todo-drag-inner');
      inner.style.margin = '0';
      wrap.appendChild(inner);
      document.body.appendChild(wrap);

      // Hide original card as exact spacer + mark siblings for liquid glide
      card.classList.add('is-drag-placeholder');
      items.forEach((it, idx) => {
        if (idx !== originIdx) {
          it.el.classList.add('is-drag-sibling');
          it.el.style.transform = 'translate3d(0, 0, 0)';
        }
      });

      state.isDraggingTodo = true;
      drag = {
        group,
        items,
        originIdx,
        targetIdx: originIdx,
        originRect,
        dragSpan,
        listRect,
        initialScrollTop: listEl.scrollTop,
        startX,
        startY,
        lastX: startX,
        lastY: startY,
        dx: 0,
        dy: 0,
        isOutOfBounds: false,
        wrap,
        inner,
        finishing: false
      };

      // Force initial style commit so iOS Safari animates the spring popup smoothly
      void inner.offsetWidth;
      requestAnimationFrame(() => {
        if (drag && drag.inner) drag.inner.classList.add('is-lifted');
      });

      if (navigator.vibrate) navigator.vibrate(14);
      autoScrollRaf = requestAnimationFrame(runAutoScrollLoop);
    }

    function finishDrag() {
      clearPending();
      if (!drag || drag.finishing) return;
      drag.finishing = true;
      stopAutoScroll();

      const d = drag;
      const scrollDelta = listEl.scrollTop - d.initialScrollTop;
      const finalIdx = d.isOutOfBounds ? d.originIdx : d.targetIdx;

      if (d.isOutOfBounds) {
        d.targetIdx = d.originIdx;
        applySiblingShifts();
      }

      const destTop = computeSlotTop(finalIdx, d.items, d.originIdx, d.originRect.height, scrollDelta);
      const landDy = destTop - d.originRect.top;

      // Smooth spring landing into either the new slot or the original position
      d.wrap.classList.add('is-landing');
      d.inner.classList.remove('is-lifted', 'is-oob');
      d.wrap.style.transform = `translate3d(0px, ${landDy}px, 0)`;

      setTimeout(() => {
        d.wrap.remove();
        d.items.forEach((it) => {
          it.el.classList.remove('is-drag-placeholder', 'is-drag-sibling');
          it.el.style.transform = '';
        });

        const shouldCommit = !d.isOutOfBounds && finalIdx !== d.originIdx;
        if (shouldCommit) {
          const allCards = Array.from(listEl.querySelectorAll('.todo-card'));
          const pinnedIds = allCards.filter((el) => el.dataset.todoGroup === 'pinned').map((el) => el.dataset.todoId);
          const activeIds = allCards.filter((el) => el.dataset.todoGroup === 'active').map((el) => el.dataset.todoId);
          const doneIds = allCards.filter((el) => el.dataset.todoGroup === 'done').map((el) => el.dataset.todoId);
          const targetList = d.group === 'done' ? doneIds : (d.group === 'pinned' ? pinnedIds : activeIds);
          const [moved] = targetList.splice(d.originIdx, 1);
          targetList.splice(finalIdx, 0, moved);
          normalizeTodayOrder([...pinnedIds, ...activeIds, ...doneIds]);
        }

        drag = null;
        state.lastTodoDragEnd = Date.now();
        state.isDraggingTodo = false;
        renderTodos();
      }, 310);
    }

    function startHold(card, x, y, delayMs) {
      clearPending();
      pendingCard = { card, x, y };
      holdTimer = setTimeout(() => {
        if (!pendingCard) return;
        activateDrag(pendingCard.card, pendingCard.x, pendingCard.y);
      }, delayMs);
    }

    listEl.addEventListener('touchstart', (e) => {
      if (e.touches.length !== 1) { clearPending(); return; }
      const card = e.target.closest('.todo-card');
      if (!card || e.target.closest('.todo-check-btn') || e.target.closest('.todo-edit-btn') || e.target.closest('.todo-opt-btn') || e.target.closest('.todo-little-toggle') || e.target.closest('.todo-little-del') || e.target.closest('.todo-little-composer') || e.target.closest('.textbox-mic-btn')) return;
      const t = e.touches[0];
      startHold(card, t.clientX, t.clientY, 400);
    }, { passive: true });

    window.addEventListener('touchmove', (e) => {
      if (e.touches.length !== 1) {
        if (pendingCard) clearPending();
        if (drag) finishDrag();
        return;
      }
      const t = e.touches[0];
      if (pendingCard && !drag) {
        if (Math.hypot(t.clientX - pendingCard.x, t.clientY - pendingCard.y) > 8) {
          clearPending();
        }
        return;
      }
      if (drag && !drag.finishing) {
        e.preventDefault();
        updateLayoutFromPointer(t.clientX, t.clientY);
      }
    }, { passive: false });

    window.addEventListener('touchend', () => {
      if (drag) finishDrag();
      else clearPending();
    }, { passive: true });

    window.addEventListener('touchcancel', () => {
      if (drag) finishDrag();
      else clearPending();
    }, { passive: true });

    listEl.addEventListener('mousedown', (e) => {
      if (e.button !== 0) return;
      const card = e.target.closest('.todo-card');
      if (!card || e.target.closest('.todo-check-btn') || e.target.closest('.todo-edit-btn') || e.target.closest('.todo-opt-btn') || e.target.closest('.todo-little-toggle') || e.target.closest('.todo-little-del') || e.target.closest('.todo-little-composer') || e.target.closest('.textbox-mic-btn')) return;
      startHold(card, e.clientX, e.clientY, 300);
    });

    window.addEventListener('mousemove', (e) => {
      if (pendingCard && !drag) {
        if (Math.hypot(e.clientX - pendingCard.x, e.clientY - pendingCard.y) > 8) {
          clearPending();
        }
        return;
      }
      if (drag && !drag.finishing) {
        e.preventDefault();
        updateLayoutFromPointer(e.clientX, e.clientY);
      }
    });

    window.addEventListener('mouseup', () => {
      if (drag) finishDrag();
      else clearPending();
    });
  }

  /* ==================== PLACE-BASED CARDS (EAT / DRINK / WATCH / LISTEN / READ / REMEMBER) ==================== */
  function getPlaceRefs(kind) {
    if (kind === 'eat') return { countEl: els.eatCount, gridEl: els.eatGrid };
    if (kind === 'drink') return { countEl: els.drinkCount, gridEl: els.drinkGrid };
    if (kind === 'watch') return { countEl: els.watchCount, gridEl: els.watchGrid };
    if (kind === 'listen') return { countEl: els.listenCount, gridEl: els.listenGrid };
    if (kind === 'read') return { countEl: els.readCount, gridEl: els.readGrid };
    return { countEl: els.rememberCount, gridEl: els.rememberGrid };
  }

  function buildPlaceThumbMedia(kind, p, cfg, isMini = false) {
    const thumb = getPlaceThumb(p);
    if (thumb) return `<img src="${thumb}" alt="${escapeHtml(p.name)}" loading="lazy" />`;
    if (cfg.isQuoteCard && (p.note || p.name)) {
      const excerpt = (p.note || p.name || '').trim();
      return `
        <div class="place-thumb-quote" style="background:${cfg.chip};color:${cfg.ink};${isMini ? 'font-size:7px;padding:6px 5px;' : ''}">
          <span class="place-thumb-quote-mark" style="${isMini ? 'font-size:11px;margin-bottom:2px;' : ''}">“</span>
          <span class="place-thumb-quote-text">${escapeHtml(excerpt)}</span>
        </div>
      `;
    }
    return `<div class="place-thumb-fallback" style="background:${cfg.chip};color:${cfg.muted};${isMini ? 'font-size:12px;' : ''}">${escapeHtml((p.name || '?').slice(0, 1).toUpperCase())}</div>`;
  }

  function updatePlacesOverflowMask(kind) {
    const { gridEl: el } = getPlaceRefs(kind);
    if (!el) return;
    const overflows = el.scrollHeight > el.clientHeight + 8;
    const atBottom = el.scrollTop + el.clientHeight >= el.scrollHeight - 10;
    el.classList.toggle('has-overflow', overflows && !atBottom);
  }

  function renderPlaces(kind) {
    const cfg = PLACE_THEMES[kind];
    const items = state.places[kind] || [];
    const { countEl, gridEl } = getPlaceRefs(kind);
    if (!countEl || !gridEl) return;

    countEl.textContent = String(items.length);

    if (items.length === 0) {
      gridEl.innerHTML = '';
      gridEl.classList.remove('has-overflow');
      return;
    }

    gridEl.innerHTML = items.map((p) => {
      const media = buildPlaceThumbMedia(kind, p, cfg, false);
      const formattedPrice = formatPlacePriceDisplay(kind, p.price);
      const primarySub = (kind === 'listen' || kind === 'read') ? (p.address || formattedPrice) : formattedPrice;
      const thumbClasses = [
        'place-thumb-wrap',
        cfg.isSquare ? 'is-square' : '',
        cfg.isPolaroid ? 'is-polaroid' : ''
      ].filter(Boolean).join(' ');

      const favBadge = p.favorite ? `<span class="thumb-fav-badge" aria-hidden="true">${ICON_HEART_MINI}</span>` : '';

      return `
        <button type="button" class="place-card" data-place-open="${p.id}">
          <div class="${thumbClasses}">${media}${favBadge}</div>
          <div class="place-meta">
            <div class="place-name" style="color:${cfg.ink};">${escapeHtml(p.name)}</div>
            <div class="place-price" style="color:${cfg.accent};">${primarySub ? escapeHtml(primarySub) : '&nbsp;'}</div>
          </div>
        </button>
      `;
    }).join('');

    gridEl.querySelectorAll('.place-card').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (state.isDraggingPlace || (Date.now() - state.lastPlaceDragEnd < 320)) return;
        openPlaceDetail(kind, btn.dataset.placeOpen);
      });
    });

    requestAnimationFrame(() => updatePlacesOverflowMask(kind));
  }

  /* ==================== REUSABLE 2D LIQUID GRID DRAG ENGINE (EAT / DRINK / OVERVIEW) ==================== */
  function createGridDragEngine({ containerEl, itemSelector, isScrollable = true, onStateChange, onCommit }) {
    let holdTimer = null;
    let pending = null;
    let drag = null;
    let autoScrollRaf = null;

    function clearPending() {
      clearTimeout(holdTimer);
      holdTimer = null;
      pending = null;
    }

    function stopAutoScroll() {
      if (autoScrollRaf) {
        cancelAnimationFrame(autoScrollRaf);
        autoScrollRaf = null;
      }
    }

    function applyGridSiblingShifts() {
      if (!drag) return;
      const { items, slots, originIdx, targetIdx } = drag;
      for (let i = 0; i < items.length; i++) {
        if (i === originIdx) continue;
        let newSlot = i;
        if (targetIdx > originIdx && i > originIdx && i <= targetIdx) newSlot = i - 1;
        else if (targetIdx < originIdx && i >= targetIdx && i < originIdx) newSlot = i + 1;

        const tx = slots[newSlot].left - slots[i].left;
        const ty = slots[newSlot].top - slots[i].top;
        items[i].el.style.transform = (tx === 0 && ty === 0) ? 'translate3d(0, 0, 0)' : `translate3d(${tx}px, ${ty}px, 0)`;
      }
    }

    function updateFromPointer(clientX, clientY) {
      if (!drag) return;
      const dx = clientX - drag.startX;
      const dy = clientY - drag.startY;
      drag.lastX = clientX;
      drag.lastY = clientY;

      drag.wrap.style.transform = `translate3d(${dx}px, ${dy}px, 0)`;

      const br = drag.boundsRect;
      const isOutOfBounds =
        clientX < br.left - 44 ||
        clientX > br.right + 44 ||
        clientY < br.top - 58 ||
        clientY > br.bottom + 58;

      drag.isOutOfBounds = isOutOfBounds;
      drag.inner.classList.toggle('is-oob', isOutOfBounds);

      let newTargetIdx = drag.originIdx;
      if (!isOutOfBounds) {
        const scrollDelta = isScrollable ? (containerEl.scrollTop - drag.initialScrollTop) : 0;
        const cx = drag.originRect.left + dx + drag.originRect.width / 2;
        const cy = drag.originRect.top + dy + drag.originRect.height / 2 + scrollDelta;

        let bestDist = Infinity;
        for (let k = 0; k < drag.slots.length; k++) {
          const s = drag.slots[k];
          const scx = s.left + s.width / 2;
          const scy = s.top + s.height / 2;
          const dist = Math.hypot(cx - scx, cy - scy);
          if (dist < bestDist) {
            bestDist = dist;
            newTargetIdx = k;
          }
        }
      }

      if (newTargetIdx !== drag.targetIdx) {
        drag.targetIdx = newTargetIdx;
        applyGridSiblingShifts();
      }
    }

    function runAutoScroll() {
      if (!drag || !isScrollable) { stopAutoScroll(); return; }
      const br = drag.boundsRect;
      const edgeZone = 48;
      let step = 0;

      if (!drag.isOutOfBounds && containerEl.scrollHeight > containerEl.clientHeight + 4) {
        if (drag.lastY < br.top + edgeZone && containerEl.scrollTop > 0) {
          step = -Math.ceil(Math.min(1, (br.top + edgeZone - drag.lastY) / edgeZone) * 7);
        } else if (drag.lastY > br.bottom - edgeZone && containerEl.scrollTop + containerEl.clientHeight < containerEl.scrollHeight) {
          step = Math.ceil(Math.min(1, (drag.lastY - (br.bottom - edgeZone)) / edgeZone) * 7);
        }
      }

      if (step !== 0) {
        containerEl.scrollTop += step;
        updateFromPointer(drag.lastX, drag.lastY);
      }

      autoScrollRaf = requestAnimationFrame(runAutoScroll);
    }

    function activate(card, startX, startY) {
      if (drag) return;
      clearPending();

      const itemEls = Array.from(containerEl.querySelectorAll(itemSelector));
      const originIdx = itemEls.indexOf(card);
      if (originIdx === -1) return;

      const items = itemEls.map((el) => {
        const r = el.getBoundingClientRect();
        return { el, rect: r };
      });
      const slots = items.map((it) => ({
        left: it.rect.left,
        top: it.rect.top,
        width: it.rect.width,
        height: it.rect.height
      }));
      const originRect = items[originIdx].rect;
      const boundsRect = containerEl.getBoundingClientRect();

      const wrap = document.createElement('div');
      wrap.className = 'place-drag-wrap';
      wrap.style.left = `${originRect.left}px`;
      wrap.style.top = `${originRect.top}px`;
      wrap.style.width = `${originRect.width}px`;
      wrap.style.height = `${originRect.height}px`;
      wrap.style.transform = 'translate3d(0, 0, 0)';

      const inner = card.cloneNode(true);
      inner.classList.add('place-drag-inner');
      inner.style.width = '100%';
      inner.style.height = '100%';
      inner.style.margin = '0';
      wrap.appendChild(inner);
      document.body.appendChild(wrap);

      card.classList.add('is-drag-placeholder');
      items.forEach((it, idx) => {
        if (idx !== originIdx) {
          it.el.classList.add('is-drag-sibling');
          it.el.style.transform = 'translate3d(0, 0, 0)';
        }
      });

      onStateChange(true);
      drag = {
        items,
        slots,
        originIdx,
        targetIdx: originIdx,
        originRect,
        boundsRect,
        initialScrollTop: isScrollable ? containerEl.scrollTop : 0,
        startX,
        startY,
        lastX: startX,
        lastY: startY,
        isOutOfBounds: false,
        wrap,
        inner,
        finishing: false
      };

      void inner.offsetWidth;
      requestAnimationFrame(() => {
        if (drag && drag.inner) drag.inner.classList.add('is-lifted');
      });

      if (navigator.vibrate) navigator.vibrate(14);
      if (isScrollable) autoScrollRaf = requestAnimationFrame(runAutoScroll);
    }

    function finish() {
      clearPending();
      if (!drag || drag.finishing) return;
      drag.finishing = true;
      stopAutoScroll();

      const d = drag;
      const scrollDelta = isScrollable ? (containerEl.scrollTop - d.initialScrollTop) : 0;
      const finalIdx = d.isOutOfBounds ? d.originIdx : d.targetIdx;

      if (d.isOutOfBounds) {
        d.targetIdx = d.originIdx;
        applyGridSiblingShifts();
      }

      const targetSlot = d.slots[finalIdx];
      const landDx = targetSlot.left - d.originRect.left;
      const landDy = (targetSlot.top - scrollDelta) - d.originRect.top;

      d.wrap.classList.add('is-landing');
      d.inner.classList.remove('is-lifted', 'is-oob');
      d.wrap.style.transform = `translate3d(${landDx}px, ${landDy}px, 0)`;

      setTimeout(() => {
        d.wrap.remove();
        d.items.forEach((it) => {
          it.el.classList.remove('is-drag-placeholder', 'is-drag-sibling');
          it.el.style.transform = '';
        });

        const shouldCommit = !d.isOutOfBounds && finalIdx !== d.originIdx;
        drag = null;
        onStateChange(false);
        if (shouldCommit) onCommit(d.originIdx, finalIdx);
      }, 310);
    }

    function beginHold(card, x, y, delayMs) {
      clearPending();
      pending = { card, x, y };
      holdTimer = setTimeout(() => {
        if (!pending) return;
        activate(pending.card, pending.x, pending.y);
      }, delayMs);
    }

    containerEl.addEventListener('touchstart', (e) => {
      if (e.touches.length !== 1) { clearPending(); return; }
      const card = e.target.closest(itemSelector);
      if (!card) return;
      const t = e.touches[0];
      beginHold(card, t.clientX, t.clientY, 400);
    }, { passive: true });

    window.addEventListener('touchmove', (e) => {
      if (e.touches.length !== 1) {
        if (pending) clearPending();
        if (drag) finish();
        return;
      }
      const t = e.touches[0];
      if (pending && !drag) {
        if (Math.hypot(t.clientX - pending.x, t.clientY - pending.y) > 8) clearPending();
        return;
      }
      if (drag && !drag.finishing) {
        e.preventDefault();
        updateFromPointer(t.clientX, t.clientY);
      }
    }, { passive: false });

    window.addEventListener('touchend', () => {
      if (drag) finish();
      else clearPending();
    }, { passive: true });

    window.addEventListener('touchcancel', () => {
      if (drag) finish();
      else clearPending();
    }, { passive: true });

    containerEl.addEventListener('mousedown', (e) => {
      if (e.button !== 0) return;
      const card = e.target.closest(itemSelector);
      if (!card) return;
      beginHold(card, e.clientX, e.clientY, 300);
    });

    window.addEventListener('mousemove', (e) => {
      if (pending && !drag) {
        if (Math.hypot(e.clientX - pending.x, e.clientY - pending.y) > 8) clearPending();
        return;
      }
      if (drag && !drag.finishing) {
        e.preventDefault();
        updateFromPointer(e.clientX, e.clientY);
      }
    });

    window.addEventListener('mouseup', () => {
      if (drag) finish();
      else clearPending();
    });
  }

  function initPlacesAndOverviewDrag() {
    PLACE_KINDS.forEach((kind) => {
      const { gridEl } = getPlaceRefs(kind);
      if (!gridEl) return;
      createGridDragEngine({
        containerEl: gridEl,
        itemSelector: '.place-card',
        isScrollable: true,
        onStateChange: (active) => {
          state.isDraggingPlace = active;
          if (!active) state.lastPlaceDragEnd = Date.now();
        },
        onCommit: (fromIdx, toIdx) => {
          const list = state.places[kind];
          if (!list || fromIdx < 0 || toIdx < 0 || fromIdx >= list.length || toIdx >= list.length) return;
          const [moved] = list.splice(fromIdx, 1);
          list.splice(toIdx, 0, moved);
          keepFavoritesPinnedTop(kind);
          savePlaces(kind);
          renderPlaces(kind);
        }
      });
    });
  }

  /* ==================== SHEETS (+, -, ADD TO-DO, ADD/EDIT PLACE, MENUS) ==================== */
  let activePasteHandler = null;
  let activeSheetCleanup = null;
  let closeActiveSheetDropdown = null;

  function closeAllDropdownsExcept(eventOrTarget) {
    const isEv = eventOrTarget && typeof eventOrTarget === 'object' && 'target' in eventOrTarget;
    const targetEl = isEv ? eventOrTarget.target : eventOrTarget;
    const path = (isEv && typeof eventOrTarget.composedPath === 'function') ? eventOrTarget.composedPath() : null;
    const isInside = (el) => {
      if (!el) return false;
      if (path) return path.includes(el);
      return Boolean(targetEl && el.contains(targetEl));
    };

    const pCatWrap = document.getElementById('pCatWrap');
    if (pCatWrap && pCatWrap.classList.contains('is-open') && !isInside(pCatWrap)) {
      if (typeof closeActiveSheetDropdown === 'function') closeActiveSheetDropdown();
      else pCatWrap.classList.remove('is-open');
    }

    const colFilterWrap = document.getElementById('colFilterWrap');
    if (colFilterWrap && colFilterWrap.classList.contains('is-open') && !isInside(colFilterWrap)) {
      state.isColFilterDdOpen = false;
      state.isGardenFilterDdOpen = false;
      colFilterWrap.classList.remove('is-open');
    }

    const orbitBar = els.orbitCatBar;
    if (orbitBar && orbitBar.classList.contains('is-open') && !isInside(orbitBar)) {
      state.isOrbitCatMenuOpen = false;
      orbitBar.classList.remove('is-open');
      const trig = document.getElementById('orbitCatTrigger');
      if (trig) trig.setAttribute('aria-expanded', 'false');
    }

    document.querySelectorAll('[data-dropdown-root].is-open').forEach((dd) => {
      if (!isInside(dd)) dd.classList.remove('is-open');
    });
  }

  function buildMorphSaveIconHtml(initialChecked = false) {
    return `
      <span class="save-morph-stack ${initialChecked ? 'is-checked' : ''}" aria-hidden="true">
        <span class="save-morph-ic is-plus">${ICON_PLUS}</span>
        <span class="save-morph-ic is-check">${ICON_CHECK}</span>
      </span>
    `;
  }

  function setMorphSaveChecked(btnEl, isChecked) {
    if (!btnEl) return;
    const stack = btnEl.querySelector('.save-morph-stack');
    if (!stack) return;
    const next = Boolean(isChecked);
    const prev = stack.classList.contains('is-checked');
    if (prev === next) return;
    stack.classList.toggle('is-checked', next);
    btnEl.classList.toggle('is-dirty-ready', next);
    if (next) {
      btnEl.classList.remove('is-dirty-pop');
      void btnEl.offsetWidth;
      btnEl.classList.add('is-dirty-pop');
    } else {
      btnEl.classList.remove('is-dirty-pop');
    }
  }

  function openSheet(mode, payload = null) {
    state.sheetMode = mode;
    els.sheetPanel.classList.remove(
      'is-todo-sheet', 'is-eat-sheet', 'is-drink-sheet', 'is-watch-sheet', 'is-listen-sheet',
      'is-soul-sheet', 'is-read-sheet', 'is-remember-sheet', 'is-think-sheet', 'is-garden-sheet', 'is-define-sheet'
    );

    const activeId = CARDS[state.activeCard].id;
    const placeKindFromMode = mode.startsWith('place-') ? mode.slice(6) : (mode === 'manage-cats' ? payload?.kind : null);
    if (mode === 'add-todo' || mode === 'edit-todo' || mode === 'pick-todo-date' || (mode === 'menu' && activeId === 'todo')) {
      els.sheetPanel.classList.add('is-todo-sheet');
    } else if (mode === 'soul-moment' || mode === 'soul-edit-moment' || mode === 'soul-delete-moment' || mode === 'soul-delete-plant' || mode === 'soul-rename-plant' || mode === 'soul-guide-confirm' || (mode === 'menu' && activeId === 'soul')) {
      els.sheetPanel.classList.add('is-soul-sheet');
    } else if (mode === 'think-form' || (mode === 'menu' && activeId === 'think')) {
      els.sheetPanel.classList.add('is-think-sheet');
    } else if (mode === 'garden-form' || (mode === 'menu' && activeId === 'garden')) {
      els.sheetPanel.classList.add('is-garden-sheet');
    } else if (mode === 'define-form' || (mode === 'menu' && activeId === 'define')) {
      els.sheetPanel.classList.add('is-define-sheet');
    } else if (placeKindFromMode && PLACE_THEMES[placeKindFromMode]) {
      els.sheetPanel.classList.add(PLACE_THEMES[placeKindFromMode].sheetClass);
    } else if (mode === 'menu' && PLACE_THEMES[activeId]) {
      els.sheetPanel.classList.add(PLACE_THEMES[activeId].sheetClass);
    }

    if (mode === 'income') {
      els.sheetBody.innerHTML = `
        <input id="amtInput" class="field-amount" type="text" inputmode="numeric" pattern="[0-9]*" placeholder="0" autocomplete="off" />
        <textarea id="noteInput" class="field-note is-autogrow" rows="1" placeholder="note"></textarea>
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
        <textarea id="noteInput" class="field-note is-autogrow" rows="1" placeholder="note"></textarea>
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
    } else if (mode === 'edit-budget' && payload) {
      const isExpense = payload.type !== 'income';
      state.selectedCat = isExpense
        ? (SPEND_CATS.includes(payload.cat) ? payload.cat : 'other')
        : 'income';
      els.sheetBody.innerHTML = `
        <input id="amtInput" class="field-amount" type="text" inputmode="numeric" pattern="[0-9]*" placeholder="0" value="${formatVND(payload.amount)}" autocomplete="off" />
        <textarea id="noteInput" class="field-note is-autogrow" rows="1" placeholder="note">${escapeHtml(payload.note)}</textarea>
        ${isExpense ? `
          <div class="cat-grid">
            ${SPEND_CATS.map((key) => `
              <button type="button" class="cat-pill ${key === state.selectedCat ? 'is-selected' : ''}" data-cat="${key}">${CATEGORIES[key]}</button>
            `).join('')}
          </div>
        ` : ''}
        <div class="sheet-actions">
          <button type="button" id="cancelBtn" class="btn-icon-cancel" aria-label="Hủy">${ICON_CLOSE}</button>
          <button type="button" id="saveBtn" class="btn-icon-save ${isExpense ? 'is-expense' : 'is-income'}" aria-label="Lưu thay đổi">${buildMorphSaveIconHtml(false)}</button>
        </div>
      `;
      bindBudgetSheetEvents(payload);
    } else if (mode === 'add-todo') {
      const targetDateKey = (payload && payload.dateKey) ? payload.dateKey : getTodayKey();
      const isCustomDate = targetDateKey !== getTodayKey();
      const defaultScope = (payload && (payload.scope === 'work' || payload.scope === 'personal'))
        ? payload.scope
        : (state.todoScope === 'work' || state.todoScope === 'personal' ? state.todoScope : (state.lastTodoAddScope || 'personal'));
      els.sheetBody.innerHTML = `
        ${isCustomDate ? `<div class="plan-sheet-date">${formatDayLabel(targetDateKey)}</div>` : ''}
        <textarea id="todoInput" class="field-todo is-autogrow" rows="1" placeholder="to-do"></textarea>
        <div class="todo-scope-pick-row">
          <button type="button" class="todo-scope-pick-pill ${defaultScope === 'work' ? 'is-selected' : ''}" data-pick-todo-scope="work">work</button>
          <button type="button" class="todo-scope-pick-pill ${defaultScope === 'personal' ? 'is-selected' : ''}" data-pick-todo-scope="personal">personal</button>
        </div>
        <div class="time-row">
          <span class="time-label">thời gian bắt đầu (tùy chọn)</span>
          <input id="todoTimeInput" class="field-time" type="time" />
        </div>
        <div class="sheet-actions is-triple">
          <button type="button" id="cancelTodoBtn" class="btn-icon-cancel is-todo-cancel" aria-label="Hủy">${ICON_CLOSE}</button>
          <button type="button" id="saveTodoBtn" class="btn-icon-save is-todo-save" aria-label="Thêm to-do">${ICON_PLUS}</button>
          <button type="button" id="saveTodoPriorBtn" class="btn-icon-save is-todo-prior-save" aria-label="Thêm to-do ưu tiên">${ICON_PLUS}</button>
        </div>
      `;
      bindAddTodoSheetEvents(targetDateKey, defaultScope);
    } else if (mode === 'edit-todo' && payload) {
      const curScope = getTodoItemScope(payload);
      const isCustomDate = payload.dateKey && payload.dateKey !== getTodayKey();
      els.sheetBody.innerHTML = `
        ${isCustomDate ? `<div class="plan-sheet-date">${formatDayLabel(payload.dateKey)}</div>` : ''}
        <textarea id="todoInput" class="field-todo is-autogrow" rows="1" placeholder="to-do">${escapeHtml(payload.text || '')}</textarea>
        <div class="todo-scope-pick-row">
          <button type="button" class="todo-scope-pick-pill ${curScope === 'work' ? 'is-selected' : ''}" data-pick-todo-scope="work">work</button>
          <button type="button" class="todo-scope-pick-pill ${curScope === 'personal' ? 'is-selected' : ''}" data-pick-todo-scope="personal">personal</button>
        </div>
        <div class="time-row">
          <span class="time-label">thời gian bắt đầu (tùy chọn)</span>
          <input id="todoTimeInput" class="field-time" type="time" value="${escapeHtml(payload.time || '')}" />
        </div>
        <div class="sheet-actions">
          <button type="button" id="cancelTodoBtn" class="btn-icon-cancel is-todo-cancel" aria-label="Hủy">${ICON_CLOSE}</button>
          <button type="button" id="saveTodoBtn" class="btn-icon-save is-todo-save" aria-label="Lưu thay đổi">${buildMorphSaveIconHtml(false)}</button>
        </div>
      `;
      bindEditTodoSheetEvents(payload, curScope);
    } else if (mode.startsWith('place-') && PLACE_THEMES[mode.slice(6)]) {
      renderPlaceFormSheet(mode.slice(6), payload);
    } else if (mode === 'manage-cats' && payload?.kind && PLACE_THEMES[payload.kind]) {
      renderManageCategoriesSheet(payload.kind);
    } else if (mode === 'soul-moment') {
      renderSoulAddMomentSheet();
    } else if (mode === 'soul-edit-moment' && payload) {
      renderSoulEditMomentSheet(payload);
    } else if (mode === 'soul-delete-moment' && payload) {
      renderSoulDeleteMomentConfirmSheet(payload);
    } else if (mode === 'soul-delete-plant' && payload) {
      renderSoulDeletePlantConfirmSheet(payload);
    } else if (mode === 'soul-rename-plant' && payload) {
      renderSoulRenamePlantSheet(payload);
    } else if (mode === 'soul-guide-confirm') {
      renderSoulGuideConfirmSheet();
    } else if (mode === 'think-form') {
      renderThinkFormSheet(payload);
    } else if (mode === 'garden-form') {
      renderGardenFormSheet(payload);
    } else if (mode === 'define-form') {
      renderDefineFormSheet(payload);
    } else if (mode === 'pick-todo-date') {
      renderTodoDatePickerSheet();
    } else if (mode === 'card-preview' && payload) {
      renderCardPreviewSheet(payload);
    } else if (mode === 'add-card-to-deck' && payload) {
      renderAddCardToDeckSheet(payload);
    } else if (mode === 'deck-add-cards') {
      renderDeckAddCardsSheet();
    } else if (mode === 'backup') {
      renderBackupSheet();
    } else if (mode === 'menu') {
      if (activeId === 'budget') renderBudgetMenuSheet();
      else if (activeId === 'todo') renderTodoMenuSheet();
      else if (activeId === 'soul') renderSoulMenuSheet();
      else if (activeId === 'think') renderThinkMenuSheet();
      else if (activeId === 'garden') renderGardenMenuSheet();
      else if (activeId === 'define') renderDefineMenuSheet();
      else if (PLACE_THEMES[activeId]) renderPlacesMenuSheet(activeId);
    }

    if (els.sheetPanel) els.sheetPanel.scrollTop = 0;
    openFixedLayer(els.overlay);
    requestAnimationFrame(() => autoResizeTextboxesIn(els.sheetBody));
  }

  function closeSheet() {
    stopActiveVoiceDictation();
    if (document.activeElement && els.sheetPanel && els.sheetPanel.contains(document.activeElement)) {
      document.activeElement.blur();
    }
    document.documentElement.classList.remove('is-kb-open');
    document.documentElement.style.setProperty('--kb-offset', '0px');
    if (activePasteHandler) {
      window.removeEventListener('paste', activePasteHandler);
      activePasteHandler = null;
    }
    if (typeof activeSheetCleanup === 'function') {
      try { activeSheetCleanup(); } catch {}
      activeSheetCleanup = null;
    }
    activeMediaPickerHandler = null;
    closeActiveSheetDropdown = null;
    state.sheetMode = null;
    closeFixedLayer(els.overlay, 290, () => {
      if (!els.modalView.classList.contains('is-open') && !els.orbitView.classList.contains('is-open')) {
        resyncActiveCardStatusBar(true);
      }
    });
  }

  /* --- Place / Movie / Music Add & Edit Sheet (Multi-Category Dropdown + 2 Separate Photo Buttons) --- */
  function renderPlaceFormSheet(kind, existingPlace = null) {
    const cfg = PLACE_THEMES[kind];
    let draftPhotos = existingPlace && Array.isArray(existingPlace.photos) ? [...existingPlace.photos] : [];
    let draftThumb = existingPlace ? (existingPlace.thumbIndex || 0) : 0;
    let lastAutoPhotoSrc = null;
    let savedItemRef = existingPlace || null;
    let draftCategories = existingPlace ? getPlaceCategories(existingPlace) : [];
    let catsChanged = false;
    draftCategories.forEach((c) => {
      if (!state.placeCats[kind].includes(c)) {
        state.placeCats[kind].push(c);
        catsChanged = true;
      }
    });
    if (catsChanged) savePlaceCats();
    let isCatDdOpen = false;
    let isAddingCustomCat = false;
    const supportsOnlineSearch = (kind === 'watch' || kind === 'listen');
    const isRememberQuick = (kind === 'remember');
    const nowDt = new Date();
    const defaultRememberStamp = `${pad2(nowDt.getDate())}.${pad2(nowDt.getMonth() + 1)}.${nowDt.getFullYear()} · ${pad2(nowDt.getHours())}:${pad2(nowDt.getMinutes())}`;
    const initialPriceVal = existingPlace ? (existingPlace.price || '') : (isRememberQuick ? defaultRememberStamp : '');
    const searchPlaceholder = kind === 'listen'
      ? 'tìm bài hát / album trên mạng...'
      : 'tìm phim / anime trên mạng...';

    const photoButtonsHtml = `
      <div class="photo-btn-row" ${isRememberQuick ? 'style="margin-bottom:10px;margin-top:0;"' : ''}>
        <label for="${isRememberQuick ? 'globalCameraInput' : 'globalPhotoInput'}" class="photo-action-btn" style="background:${cfg.chip};color:${cfg.ink};">
          <span>${isRememberQuick ? 'chụp ảnh' : 'tải ảnh'}</span>
        </label>
        <label for="${isRememberQuick ? 'globalPhotoInput' : 'globalCameraInput'}" class="photo-action-btn" style="background:${cfg.chip};color:${cfg.ink};">
          <span>${isRememberQuick ? 'tải ảnh' : 'chụp ảnh'}</span>
        </label>
      </div>
    `;

    els.sheetBody.innerHTML = `
      ${supportsOnlineSearch ? `
        <div id="mediaSearchBox" class="media-search-box">
          <div class="media-search-row">
            <div class="media-search-input-wrap" style="background:${cfg.chip};color:${cfg.ink};">
              ${ICON_SEARCH}
              <input id="mediaSearchInput" class="media-search-input" type="search" placeholder="${searchPlaceholder}" autocomplete="off" />
            </div>
            <button type="button" id="mediaSearchGo" class="media-search-go" style="background:${cfg.btnGrad};">tìm</button>
          </div>
          <div id="mediaSearchResults" class="media-search-results"></div>
        </div>
      ` : ''}

      ${isRememberQuick ? `${photoButtonsHtml}<div id="draftPhotosRow" class="draft-photos-row"></div>` : ''}

      <textarea id="pName" class="field-place is-autogrow" rows="1" placeholder="${escapeHtml(cfg.namePlaceholder)}" style="background:${cfg.chip};color:${cfg.ink};font-weight:700;">${escapeHtml(existingPlace?.name || '')}</textarea>

      ${isRememberQuick ? '' : `
        <div id="pCatWrap" class="cat-dd-wrap" data-dropdown-root="place-cat">
          <button type="button" id="pCatTrigger" class="cat-dd-trigger" style="background:${cfg.chip};color:${cfg.ink};">
            <span id="pCatLabel" class="cat-dd-label"></span>
            <span class="cat-dd-caret">▾</span>
          </button>
          <div id="pCatPanel" class="cat-dd-panel" style="background:${cfg.sheetBg};color:${cfg.ink};"></div>
        </div>

        <textarea id="pAddr" class="field-place is-autogrow" rows="1" placeholder="${escapeHtml(cfg.addrPlaceholder)}" style="background:${cfg.chip};color:${cfg.ink};">${escapeHtml(existingPlace?.address || '')}</textarea>
      `}
      <textarea id="pPrice" class="field-place is-autogrow" rows="1" placeholder="${escapeHtml(cfg.pricePlaceholder)}" style="background:${cfg.chip};color:${cfg.ink};">${escapeHtml(initialPriceVal)}</textarea>
      <textarea id="pNote" class="field-place is-autogrow" placeholder="${escapeHtml(cfg.notePlaceholder)}" style="background:${cfg.chip};color:${cfg.ink};${kind === 'read' ? 'min-height:96px;' : ''}">${escapeHtml(existingPlace?.note || '')}</textarea>

      ${isRememberQuick ? '' : `${photoButtonsHtml}<div id="draftPhotosRow" class="draft-photos-row"></div>`}

      <div class="sheet-actions">
        <button type="button" id="cancelPlaceBtn" class="btn-icon-cancel ${cfg.cancelClass}" aria-label="Hủy">${ICON_CLOSE}</button>
        <button type="button" id="savePlaceBtn" class="btn-icon-save ${cfg.saveClass}" aria-label="${escapeHtml(cfg.saveAriaLabel)}">${existingPlace ? buildMorphSaveIconHtml(false) : ICON_PLUS}</button>
      </div>
    `;

    const origPlaceState = existingPlace ? {
      name: (existingPlace.name || '').trim(),
      addr: isRememberQuick ? '' : (existingPlace.address || '').trim(),
      price: (existingPlace.price || '').trim(),
      note: (existingPlace.note || '').trim(),
      catsSig: [...draftCategories].sort().join('\u0001'),
      photosSig: draftPhotos.join('\u0001'),
      thumb: draftThumb
    } : null;

    function syncPlaceDirtyState() {
      if (!origPlaceState) return;
      const saveBtnEl = document.getElementById('savePlaceBtn');
      if (!saveBtnEl) return;
      const curName = (document.getElementById('pName')?.value || '').trim();
      const curAddr = isRememberQuick ? '' : (document.getElementById('pAddr')?.value || '').trim();
      const curPrice = (document.getElementById('pPrice')?.value || '').trim();
      const curNote = (document.getElementById('pNote')?.value || '').trim();
      const curCatsSig = [...draftCategories].sort().join('\u0001');
      const curPhotosSig = draftPhotos.join('\u0001');
      const isDirty = (
        curName !== origPlaceState.name ||
        curAddr !== origPlaceState.addr ||
        curPrice !== origPlaceState.price ||
        curNote !== origPlaceState.note ||
        curCatsSig !== origPlaceState.catsSig ||
        curPhotosSig !== origPlaceState.photosSig ||
        draftThumb !== origPlaceState.thumb
      );
      setMorphSaveChecked(saveBtnEl, isDirty);
    }

    ['pName', 'pAddr', 'pPrice', 'pNote'].forEach((fid) => {
      document.getElementById(fid)?.addEventListener('input', syncPlaceDirtyState);
    });

    const catWrap = document.getElementById('pCatWrap');
    const catTrigger = document.getElementById('pCatTrigger');
    const catLabel = document.getElementById('pCatLabel');
    const catPanel = document.getElementById('pCatPanel');

    function renderCategoryDropdown() {
      if (!catWrap || !catLabel || !catPanel) return;
      catWrap.classList.toggle('is-open', isCatDdOpen);
      if (draftCategories.length === 0) {
        catLabel.innerHTML = `hạng mục: <span style="opacity:0.55;">chưa chọn (${UNKNOW_CAT})</span>`;
      } else {
        catLabel.innerHTML = `hạng mục: <strong>${escapeHtml(draftCategories.join(', '))}</strong>`;
      }
      const cats = state.placeCats[kind];

      catPanel.innerHTML = `
        ${cats.map((c) => {
          const isSel = draftCategories.includes(c);
          return `
            <button type="button" class="cat-dd-item ${isSel ? 'is-selected' : ''}" data-pick-cat="${escapeHtml(c)}">
              <span>${escapeHtml(c)}</span>
              <span>${isSel ? '✓' : ''}</span>
            </button>
          `;
        }).join('')}
        <button type="button" id="pCatOtherBtn" class="cat-dd-item cat-dd-item-other">
          ${ICON_PENCIL}
          <span>Khác</span>
        </button>
        ${isAddingCustomCat ? `
          <div class="cat-dd-custom-row">
            <input id="pCatCustomInput" class="cat-dd-custom-input" type="text" placeholder="tên hạng mục mới..." autocomplete="off" />
            <button type="button" id="pCatCustomAdd" class="cat-dd-custom-add" style="background:${cfg.btnGrad};">thêm</button>
          </div>
        ` : ''}
      `;

      catPanel.querySelectorAll('[data-pick-cat]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const picked = btn.dataset.pickCat;
          if (draftCategories.includes(picked)) {
            draftCategories = draftCategories.filter((x) => x !== picked);
          } else {
            draftCategories = [...draftCategories, picked];
          }
          renderCategoryDropdown();
          syncPlaceDirtyState();
        });
      });

      const otherBtn = document.getElementById('pCatOtherBtn');
      if (otherBtn) {
        otherBtn.addEventListener('click', () => {
          isAddingCustomCat = !isAddingCustomCat;
          renderCategoryDropdown();
          if (isAddingCustomCat) {
            setTimeout(() => document.getElementById('pCatCustomInput')?.focus(), 40);
          }
        });
      }

      const customInput = document.getElementById('pCatCustomInput');
      const customAdd = document.getElementById('pCatCustomAdd');
      const commitCustomCat = () => {
        const val = (customInput?.value || '').trim();
        if (!val) { customInput?.focus(); return; }
        if (isReservedCatName(val)) {
          showToast(`"${val}" là mục mặc định`);
          customInput?.focus();
          return;
        }
        if (!state.placeCats[kind].includes(val)) {
          state.placeCats[kind].push(val);
          savePlaceCats();
        }
        if (!draftCategories.includes(val)) {
          draftCategories = [...draftCategories, val];
        }
        isAddingCustomCat = false;
        renderCategoryDropdown();
        syncPlaceDirtyState();
        showToast(`Đã thêm: ${val}`);
      };
      if (customAdd) customAdd.addEventListener('click', commitCustomCat);
      if (customInput) {
        customInput.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') { e.preventDefault(); commitCustomCat(); }
        });
      }
    }

    if (catTrigger) {
      catTrigger.addEventListener('click', () => {
        isCatDdOpen = !isCatDdOpen;
        if (!isCatDdOpen) isAddingCustomCat = false;
        renderCategoryDropdown();
      });
      closeActiveSheetDropdown = () => {
        if (!isCatDdOpen) return;
        isCatDdOpen = false;
        isAddingCustomCat = false;
        renderCategoryDropdown();
      };
      renderCategoryDropdown();
    }

    function renderDrafts() {
      syncPlaceDirtyState();
      const row = document.getElementById('draftPhotosRow');
      if (!row) return;
      if (draftPhotos.length === 0) {
        row.innerHTML = '';
        return;
      }
      row.innerHTML = draftPhotos.map((src, idx) => `
        <div class="draft-photo-item ${cfg.isSquare ? 'is-square' : ''} ${idx === draftThumb ? 'is-thumb' : ''}" data-pick-thumb="${idx}">
          <img src="${src}" alt="ảnh ${idx + 1}" />
          ${idx === draftThumb ? `<span class="draft-thumb-tag">thumb</span>` : ''}
          <button type="button" class="draft-crop-btn" data-crop-photo="${idx}" aria-label="Cắt ảnh">${ICON_CROP}</button>
          <button type="button" class="draft-rm-btn" data-rm-photo="${idx}" aria-label="Xóa ảnh">×</button>
        </div>
      `).join('');

      row.querySelectorAll('[data-pick-thumb]').forEach((el) => {
        el.addEventListener('click', (e) => {
          if (e.target.closest('[data-rm-photo]') || e.target.closest('[data-crop-photo]')) return;
          draftThumb = parseInt(el.dataset.pickThumb, 10);
          renderDrafts();
        });
      });

      row.querySelectorAll('[data-crop-photo]').forEach((btn) => {
        btn.addEventListener('click', async (e) => {
          e.stopPropagation();
          const i = parseInt(btn.dataset.cropPhoto, 10);
          const src = draftPhotos[i];
          if (!src) return;
          const res = await openImageCropper(src, cfg.isSquare ? '1:1' : '4:5');
          if (res && res.dataUrl) {
            draftPhotos[i] = res.dataUrl;
            renderDrafts();
            if (res.cropped) showToast('Đã cắt ảnh');
          }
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

    async function handleFiles(fileList, isFromCamera = false) {
      const files = Array.from(fileList || []).filter((f) => f && f.type.startsWith('image/'));
      if (files.length === 0) return;
      if (files.length === 1) {
        const rawCameraFile = isFromCamera ? files[0] : null;
        const compressed = await compressImageFile(files[0]);
        if (!compressed) return;
        const res = await openImageCropper(compressed, cfg.isSquare ? '1:1' : '4:5', {
          isFromCamera,
          originalCameraFile: rawCameraFile
        });
        if (res && res.dataUrl) {
          draftPhotos.push(res.dataUrl);
          renderDrafts();
          if (res.cropped) showToast('Đã cắt ảnh');
        }
        return;
      }
      for (const f of files) {
        const compressed = await compressImageFile(f);
        if (compressed) {
          draftPhotos.push(compressed);
          renderDrafts();
          if (isFromCamera && !isIOSPlatform()) {
            const camFile = normalizeCameraFileForShare(f, compressed);
            if (camFile) triggerSaveImageFileToDevice(camFile, compressed, { isAutoCamera: true });
          }
        }
      }
    }

    bindGlobalMediaInputs((fileList, isFromCamera) => {
      handleFiles(fileList, isFromCamera);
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

      const cleanCats = isRememberQuick ? [] : [...draftCategories];
      const addrEl = document.getElementById('pAddr');
      const data = {
        name,
        categories: cleanCats,
        category: cleanCats[0] || '',
        address: isRememberQuick ? '' : (addrEl ? addrEl.value.trim() : ''),
        price: document.getElementById('pPrice').value.trim(),
        note: document.getElementById('pNote').value.trim(),
        photos: draftPhotos,
        thumbIndex: draftThumb
      };

      if (existingPlace) {
        Object.assign(existingPlace, data);
        savedItemRef = existingPlace;
        savePlaces(kind);
        closeSheet();
        renderPlaces(kind);
        showToast('Đã cập nhật');
        if (els.modalView.classList.contains('is-open')) {
          if (state.activeModalType === 'collections') openCollectionsModal(kind);
          else openPlaceDetail(kind, existingPlace.id);
        }
      } else {
        const newItem = {
          id: `pl_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          ...data
        };
        savedItemRef = newItem;
        const list = state.places[kind];
        const firstNonFav = list.findIndex((x) => !x.favorite);
        if (firstNonFav === -1) list.push(newItem);
        else list.splice(firstNonFav, 0, newItem);
        savePlaces(kind);
        closeSheet();
        renderPlaces(kind);
        showToast('Đã lưu');
      }
    });

    renderDrafts();

    if (supportsOnlineSearch) {
      const msInput = document.getElementById('mediaSearchInput');
      const msGo = document.getElementById('mediaSearchGo');
      const msResults = document.getElementById('mediaSearchResults');
      let searchSeq = 0;
      let debounceTimer = null;

      async function runOnlineSearch() {
        const q = (msInput?.value || '').trim();
        if (!q) {
          if (msResults) msResults.innerHTML = '';
          return;
        }
        const mySeq = ++searchSeq;
        if (msResults) msResults.innerHTML = `<div class="media-search-status" style="color:${cfg.ink};">đang tìm kiếm...</div>`;

        const results = kind === 'listen'
          ? await searchMusicOnline(q)
          : await searchMoviesOnline(q);

        if (mySeq !== searchSeq || !msResults) return;
        if (results.length === 0) {
          msResults.innerHTML = `<div class="media-search-status" style="color:${cfg.ink};">không tìm thấy kết quả</div>`;
          return;
        }

        const sqClass = cfg.isSquare ? 'is-square' : '';
        msResults.innerHTML = results.map((item, idx) => `
          <button type="button" class="media-res-item" data-ms-idx="${idx}" style="background:${cfg.chip};color:${cfg.ink};">
            <div class="media-res-thumb ${sqClass}">
              ${item.thumbUrl
                ? `<img src="${escapeHtml(item.thumbUrl)}" alt="" loading="lazy" />`
                : `<div class="place-thumb-fallback" style="background:rgba(0,0,0,0.06);color:${cfg.muted};font-size:13px;">${escapeHtml(item.title.slice(0, 1).toUpperCase())}</div>`
              }
            </div>
            <div class="media-res-info">
              <div class="media-res-title">${escapeHtml(item.title)}</div>
              ${item.sub ? `<div class="media-res-sub">${escapeHtml(item.sub)}</div>` : ''}
            </div>
            ${item.badge ? `<span class="media-res-badge">${escapeHtml(item.badge)}</span>` : ''}
          </button>
        `).join('');

        msResults.querySelectorAll('[data-ms-idx]').forEach((btn) => {
          btn.addEventListener('click', async () => {
            const picked = results[parseInt(btn.dataset.msIdx, 10)];
            if (!picked) return;

            document.getElementById('pName').value = picked.title || '';
            if (picked.address && document.getElementById('pAddr')) document.getElementById('pAddr').value = picked.address;
            if (picked.price && document.getElementById('pPrice')) document.getElementById('pPrice').value = picked.price;
            autoResizeTextboxesIn(els.sheetBody);
            syncPlaceDirtyState();

            const suggestedCats = matchCatsFromHints(kind, picked.genreHints);
            if (suggestedCats.length > 0 && draftCategories.length === 0) {
              draftCategories = suggestedCats;
              renderCategoryDropdown();
            }

            msResults.innerHTML = '';
            const attachPickedCover = (rawUrl) => {
              if (!rawUrl) return;
              if (document.getElementById('draftPhotosRow')) {
                if (lastAutoPhotoSrc) {
                  const prevIdx = draftPhotos.indexOf(lastAutoPhotoSrc);
                  if (prevIdx !== -1) draftPhotos.splice(prevIdx, 1);
                }
                draftPhotos.unshift(rawUrl);
                draftThumb = 0;
                lastAutoPhotoSrc = rawUrl;
                renderDrafts();
              } else if (savedItemRef) {
                if (!Array.isArray(savedItemRef.photos)) savedItemRef.photos = [];
                savedItemRef.photos.unshift(rawUrl);
                savedItemRef.thumbIndex = 0;
                savePlaces(kind);
                renderPlaces(kind);
              }

              // Silently upgrade remote URL to offline compressed base64 JPEG in the background
              compressImageUrl(rawUrl).then((dataUrl) => {
                if (!dataUrl || dataUrl === rawUrl) return;
                const dIdx = draftPhotos.indexOf(rawUrl);
                if (dIdx !== -1) {
                  draftPhotos[dIdx] = dataUrl;
                  if (lastAutoPhotoSrc === rawUrl) lastAutoPhotoSrc = dataUrl;
                  if (document.getElementById('draftPhotosRow')) renderDrafts();
                }
                if (savedItemRef && Array.isArray(savedItemRef.photos)) {
                  const sIdx = savedItemRef.photos.indexOf(rawUrl);
                  if (sIdx !== -1) {
                    savedItemRef.photos[sIdx] = dataUrl;
                    savePlaces(kind);
                    renderPlaces(kind);
                  }
                }
              });
            };

            const initialUrl = picked.coverUrl || picked.thumbUrl;
            if (initialUrl) {
              attachPickedCover(initialUrl);
            } else if (kind === 'listen') {
              // Auto-fetch album cover even for cover-less fallback results (e.g. LRCLIB)
              lookupMusicCoverOnline(picked.title, picked.address, picked.price).then((foundUrl) => {
                if (foundUrl) attachPickedCover(foundUrl);
              });
            }
          });
        });
      }

      if (msGo) msGo.addEventListener('click', runOnlineSearch);
      if (msInput) {
        msInput.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            clearTimeout(debounceTimer);
            runOnlineSearch();
          }
        });
        msInput.addEventListener('input', () => {
          clearTimeout(debounceTimer);
          const v = msInput.value.trim();
          if (!v) {
            if (msResults) msResults.innerHTML = '';
            return;
          }
          debounceTimer = setTimeout(runOnlineSearch, 650);
        });
      }
      setTimeout(() => (existingPlace ? document.getElementById('pName') : msInput)?.focus(), 140);
    } else {
      setTimeout(() => document.getElementById('pName')?.focus(), 140);
    }
  }

  /* --- Category Manager Sheet (Rename / Delete / Add Categories in My Collections) --- */
  function renderManageCategoriesSheet(kind) {
    const cfg = PLACE_THEMES[kind];
    let editingIdx = -1;

    function countItemsInCat(catName) {
      return (state.places[kind] || []).filter((p) => getPlaceCategories(p).includes(catName)).length;
    }

    function refreshCollectionsIfOpen() {
      if (els.modalView.classList.contains('is-open') && state.activeModalType === 'collections') {
        openCollectionsModal(kind);
      }
    }

    function renameCategory(idx, nextRaw) {
      const oldName = state.placeCats[kind][idx];
      const nextName = (nextRaw || '').trim();
      if (!oldName || !nextName) return;
      if (isReservedCatName(nextName)) {
        showToast(`"${nextName}" là mục mặc định`);
        return;
      }
      if (nextName === oldName) {
        editingIdx = -1;
        renderManager();
        return;
      }

      const duplicateIdx = state.placeCats[kind].findIndex((c, i) => i !== idx && c === nextName);
      if (duplicateIdx !== -1) {
        state.placeCats[kind].splice(idx, 1);
      } else {
        state.placeCats[kind][idx] = nextName;
      }

      let itemsModified = false;
      (state.places[kind] || []).forEach((p) => {
        const cats = getPlaceCategories(p);
        if (cats.includes(oldName)) {
          const updated = [];
          cats.forEach((c) => {
            const mapped = c === oldName ? nextName : c;
            if (!updated.includes(mapped)) updated.push(mapped);
          });
          p.categories = updated;
          p.category = updated[0] || '';
          itemsModified = true;
        }
      });

      savePlaceCats();
      if (itemsModified) savePlaces(kind);
      editingIdx = -1;
      renderManager();
      refreshCollectionsIfOpen();
      showToast('Đã đổi tên hạng mục');
    }

    function deleteCategory(idx) {
      const target = state.placeCats[kind][idx];
      if (!target) return;
      state.placeCats[kind].splice(idx, 1);

      let itemsModified = false;
      (state.places[kind] || []).forEach((p) => {
        const cats = getPlaceCategories(p);
        if (cats.includes(target)) {
          const remaining = cats.filter((c) => c !== target);
          p.categories = remaining;
          p.category = remaining[0] || '';
          itemsModified = true;
        }
      });

      savePlaceCats();
      if (itemsModified) savePlaces(kind);
      editingIdx = -1;
      renderManager();
      refreshCollectionsIfOpen();
      showToast(`Đã xóa: ${target}`);
    }

    function renderManager() {
      const cats = state.placeCats[kind];
      els.sheetBody.innerHTML = `
        <div class="cat-mgr-head" style="color:${cfg.ink};">
          <h3 class="cat-mgr-title">tùy chỉnh hạng mục</h3>
          <div class="cat-mgr-sub">sửa tên hoặc xóa · mục không có hạng mục sẽ tự xếp vào ${UNKNOW_CAT}</div>
        </div>
        <div class="cat-mgr-list" style="color:${cfg.ink};">
          ${cats.length === 0
            ? `<div class="cat-mgr-empty">chưa có hạng mục nào</div>`
            : cats.map((c, idx) => {
                if (idx === editingIdx) {
                  return `
                    <div class="cat-mgr-row" style="background:${cfg.chip};">
                      <input id="catMgrEditInput" class="cat-mgr-edit-input" type="text" value="${escapeHtml(c)}" autocomplete="off" />
                      <div class="cat-mgr-actions">
                        <button type="button" class="cat-mgr-icon-btn is-save" data-mgr-save="${idx}" style="background:${cfg.btnGrad};" aria-label="Lưu tên">${ICON_CHECK}</button>
                        <button type="button" class="cat-mgr-icon-btn" data-mgr-cancel aria-label="Hủy">${ICON_CLOSE}</button>
                      </div>
                    </div>
                  `;
                }
                const cnt = countItemsInCat(c);
                return `
                  <div class="cat-mgr-row" style="background:${cfg.chip};">
                    <div class="cat-mgr-name-wrap">
                      <span class="cat-mgr-name">${escapeHtml(c)}</span>
                      <span class="cat-mgr-count">(${cnt})</span>
                    </div>
                    <div class="cat-mgr-actions">
                      <button type="button" class="cat-mgr-icon-btn" data-mgr-edit="${idx}" aria-label="Sửa tên">${ICON_PENCIL}</button>
                      <button type="button" class="cat-mgr-icon-btn is-danger" data-mgr-del="${idx}" aria-label="Xóa hạng mục">${ICON_TRASH}</button>
                    </div>
                  </div>
                `;
              }).join('')
          }
        </div>
        <div class="cat-mgr-add-row">
          <input id="catMgrAddInput" class="cat-mgr-add-input" type="text" placeholder="thêm hạng mục mới..." autocomplete="off" style="background:${cfg.chip};color:${cfg.ink};" />
          <button type="button" id="catMgrAddBtn" class="cat-mgr-add-btn" style="background:${cfg.btnGrad};">thêm</button>
        </div>
      `;

      els.sheetBody.querySelectorAll('[data-mgr-edit]').forEach((btn) => {
        btn.addEventListener('click', () => {
          editingIdx = parseInt(btn.dataset.mgrEdit, 10);
          renderManager();
          setTimeout(() => {
            const inp = document.getElementById('catMgrEditInput');
            if (inp) { inp.focus(); inp.select(); }
          }, 30);
        });
      });

      els.sheetBody.querySelectorAll('[data-mgr-del]').forEach((btn) => {
        btn.addEventListener('click', () => {
          deleteCategory(parseInt(btn.dataset.mgrDel, 10));
        });
      });

      const saveEditBtn = els.sheetBody.querySelector('[data-mgr-save]');
      const cancelEditBtn = els.sheetBody.querySelector('[data-mgr-cancel]');
      const editInput = document.getElementById('catMgrEditInput');
      if (saveEditBtn && editInput) {
        const commitRename = () => renameCategory(parseInt(saveEditBtn.dataset.mgrSave, 10), editInput.value);
        saveEditBtn.addEventListener('click', commitRename);
        editInput.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') { e.preventDefault(); commitRename(); }
          else if (e.key === 'Escape') { editingIdx = -1; renderManager(); }
        });
      }
      if (cancelEditBtn) {
        cancelEditBtn.addEventListener('click', () => {
          editingIdx = -1;
          renderManager();
        });
      }

      const addInput = document.getElementById('catMgrAddInput');
      const addBtn = document.getElementById('catMgrAddBtn');
      const commitAdd = () => {
        const val = (addInput?.value || '').trim();
        if (!val) { addInput?.focus(); return; }
        if (isReservedCatName(val)) {
          showToast(`"${val}" là mục mặc định`);
          addInput?.focus();
          return;
        }
        if (state.placeCats[kind].includes(val)) {
          showToast('Hạng mục đã tồn tại');
          addInput?.focus();
          return;
        }
        state.placeCats[kind].push(val);
        savePlaceCats();
        renderManager();
        refreshCollectionsIfOpen();
        showToast(`Đã thêm: ${val}`);
      };
      if (addBtn) addBtn.addEventListener('click', commitAdd);
      if (addInput) {
        addInput.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') { e.preventDefault(); commitAdd(); }
        });
      }
    }

    renderManager();
  }

  /* --- Full Backup Export & Restore (iCloud Drive / Files .json) --- */
  function readFileAsText(file) {
    if (file && typeof file.text === 'function') return file.text();
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(reader.error || new Error('read-failed'));
      reader.readAsText(file, 'utf-8');
    });
  }

  function buildBackupPayload() {
    return {
      app: "Lam's Widgets",
      schemaVersion: 1,
      exportedAt: new Date().toISOString(),
      data: {
        budgetItems: state.budgetItems,
        budgetHistory: state.budgetHistory,
        todoItems: state.todoItems,
        todoTrash: state.todoTrash || [],
        dailyTemplates: state.dailyTemplates,
        todoScope: state.todoScope,
        cardOrder: CARDS.map((c) => c.id),
        userDecks: state.userDecks || [],
        activeDeckId: state.activeDeckId || 'deck_original',
        placeCats: state.placeCats,
        tmdbKey: loadTmdbKey(),
        language: state.lang,
        permissions: state.permissions,
        soul: state.soul,
        thinkItems: state.thinkItems,
        gardenItems: state.gardenItems,
        defineItems: state.defineItems,
        defineMeta: state.defineMeta,
        places: {
          eat: state.places.eat || [],
          drink: state.places.drink || [],
          watch: state.places.watch || [],
          listen: state.places.listen || [],
          read: state.places.read || [],
          remember: state.places.remember || []
        },
        placeTrash: {
          eat: state.placeTrash.eat || [],
          drink: state.placeTrash.drink || [],
          watch: state.placeTrash.watch || [],
          listen: state.placeTrash.listen || [],
          read: state.placeTrash.read || [],
          remember: state.placeTrash.remember || []
        },
        loveRankings: state.loveRankings || normalizeLoveRankings(null)
      }
    };
  }

  async function exportAllDataToFile() {
    const now = new Date();
    const stamp = `${now.getFullYear()}${pad2(now.getMonth() + 1)}${pad2(now.getDate())}-${pad2(now.getHours())}${pad2(now.getMinutes())}`;
    const filename = `lams-widgets-backup-${stamp}.json`;
    const jsonStr = JSON.stringify(buildBackupPayload());
    const blob = new Blob([jsonStr], { type: 'application/json' });

    // Prefer native iOS Share Sheet ("Lưu vào Tệp / iCloud Drive") when supported
    if (typeof File !== 'undefined' && navigator.share && navigator.canShare) {
      try {
        const file = new File([blob], filename, { type: 'application/json' });
        if (navigator.canShare({ files: [file] })) {
          await navigator.share({
            files: [file],
            title: "Lam's Widgets Backup"
          });
          closeSheet();
          showToast('Đã xuất tệp sao lưu');
          return;
        }
      } catch (err) {
        if (err && err.name === 'AbortError') return;
        // Fall through to standard download if share fails
      }
    }

    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    closeSheet();
    showToast('Đã tải tệp sao lưu');
  }

  function extractBackupData(rawObj) {
    if (!rawObj || typeof rawObj !== 'object') return null;
    const d = (rawObj.data && typeof rawObj.data === 'object') ? rawObj.data : rawObj;
    const hasKnownKey = (
      Array.isArray(d.budgetItems) ||
      Array.isArray(d.todoItems) ||
      Array.isArray(d.dailyTemplates) ||
      Array.isArray(d.cardOrder) ||
      (d.placeCats && typeof d.placeCats === 'object') ||
      (d.places && typeof d.places === 'object') ||
      (d.soul && typeof d.soul === 'object') ||
      Array.isArray(d.thinkItems) ||
      Array.isArray(d.gardenItems) ||
      Array.isArray(d.defineItems) ||
      (d.loveRankings && typeof d.loveRankings === 'object')
    );
    if (!hasKnownKey) return null;
    return { exportedAt: rawObj.exportedAt || null, data: d };
  }

  async function applyRestoredBackup(data) {
    const fallbackMonth = getCurrentMonthInfo().key;

    if (Array.isArray(data.budgetItems)) {
      state.budgetItems = data.budgetItems.map((item) => ({
        ...item,
        monthKey: item.monthKey || fallbackMonth,
        countsTowardBudget: item.countsTowardBudget !== false
      }));
      saveBudgetItems();
      if (data.budgetHistory && Array.isArray(data.budgetHistory.stack) && data.budgetHistory.stack.length > 0) {
        state.budgetHistory = {
          stack: data.budgetHistory.stack.map((e) => ({ items: cloneBudgetItems(e?.items), label: String(e?.label || '') })),
          index: Math.max(0, Math.min(data.budgetHistory.stack.length - 1, Number(data.budgetHistory.index) || 0))
        };
        saveBudgetHistory();
      } else {
        recordBudgetHistorySnapshot('Khôi phục');
      }
    }

    if (Array.isArray(data.todoItems)) {
      state.todoItems = data.todoItems.map((item) => ({
        ...item,
        scope: normalizeTodoScopeVal(item?.scope, false),
        prior: Boolean(item?.prior),
        littles: normalizeTodoLittles(item?.littles)
      }));
      saveTodoItems();
      state.lastTodoRolloverDateKey = '';
    }

    if (Array.isArray(data.dailyTemplates)) {
      state.dailyTemplates = data.dailyTemplates.map((tpl) => ({
        ...tpl,
        scope: normalizeTodoScopeVal(tpl?.scope, false),
        prior: Boolean(tpl?.prior),
        littles: normalizeTodoLittles(tpl?.littles)
      }));
      saveDailyTemplates();
    }

    if (TODO_SCOPES.includes(data.todoScope)) {
      state.todoScope = data.todoScope;
      saveTodoScope();
    }

    if (data.placeCats && typeof data.placeCats === 'object') {
      const nextCats = {};
      PLACE_KINDS.forEach((k) => {
        if (Array.isArray(data.placeCats[k])) {
          const clean = [];
          data.placeCats[k].forEach((x) => {
            if (typeof x === 'string') {
              const t = x.trim();
              if (t && t.toLowerCase() !== UNKNOW_CAT.toLowerCase() && !clean.includes(t)) clean.push(t);
            }
          });
          nextCats[k] = clean;
        } else {
          nextCats[k] = [...DEFAULT_CATS_BY_KIND[k]];
        }
      });
      state.placeCats = nextCats;
      savePlaceCats();
    }

    if (typeof data.tmdbKey === 'string') {
      saveTmdbKey(data.tmdbKey);
    }

    if (data.language === 'vi' || data.language === 'en' || data.language === 'zh' || data.language === 'bi') {
      state.lang = data.language;
      saveLanguage(state.lang);
      applyStaticDomLanguage();
    }

    if (data.permissions && typeof data.permissions === 'object') {
      state.permissions = {
        mic: Boolean(state.permissions?.mic || data.permissions.mic),
        camera: Boolean(state.permissions?.camera || data.permissions.camera),
        photo: Boolean(state.permissions?.photo || data.permissions.photo),
        notif: Boolean(state.permissions?.notif || data.permissions.notif)
      };
      saveRememberedPermissions();
    }

    if (data.soul && typeof data.soul === 'object') {
      state.soul = normalizeSoulState(data.soul);
      await saveSoulState();
    }

    if (Array.isArray(data.thinkItems)) {
      state.thinkItems = data.thinkItems;
      saveThinkItems();
    }

    if (Array.isArray(data.gardenItems)) {
      state.gardenItems = normalizeGardenItems(data.gardenItems);
      saveGardenItems();
    }

    if (Array.isArray(data.defineItems)) {
      state.defineItems = normalizeDefineItems(data.defineItems);
      saveDefineItems();
      if (data.defineMeta && typeof data.defineMeta === 'object') {
        state.defineMeta = {
          highlightId: String(data.defineMeta.highlightId || ''),
          rotatedAt: Number(data.defineMeta.rotatedAt) || Date.now()
        };
      }
      ensureDefinitionHighlight(false);
    }

    if (data.places && typeof data.places === 'object') {
      await Promise.all(PLACE_KINDS.map((k) => {
        state.places[k] = Array.isArray(data.places[k]) ? data.places[k] : [];
        keepFavoritesPinnedTop(k);
        return idbSet(k, state.places[k]);
      }));
    }

    if (data.placeTrash && typeof data.placeTrash === 'object') {
      await Promise.all(PLACE_KINDS.map((k) => {
        state.placeTrash[k] = Array.isArray(data.placeTrash[k]) ? data.placeTrash[k] : [];
        return idbSet(`trash_${k}`, state.placeTrash[k]);
      }));
    }

    if (data.loveRankings && typeof data.loveRankings === 'object') {
      state.loveRankings = normalizeLoveRankings(data.loveRankings);
      saveLoveRankings();
    }

    if (Array.isArray(data.userDecks) && data.userDecks.length > 0) {
      state.userDecks = normalizeUserDecks(data.userDecks);
      saveUserDecks();
      if (typeof data.activeDeckId === 'string' && getDeckById(data.activeDeckId)) {
        state.activeDeckId = data.activeDeckId;
      } else {
        state.activeDeckId = state.userDecks[0].id;
      }
      saveActiveDeckId();
      rebuildActiveCards();
    } else if (Array.isArray(data.cardOrder)) {
      const cleanIds = sanitizeDeckCardIds(data.cardOrder);
      ALL_CARDS.forEach((c) => { if (!cleanIds.includes(c.id)) cleanIds.push(c.id); });
      const origDeck = state.userDecks.find((d) => d.isOriginal || d.id === 'deck_original') || state.userDecks[0];
      if (origDeck) {
        origDeck.cardIds = cleanIds;
        saveUserDecks();
      }
      rebuildActiveCards();
    }

    state.expandedBudgetId = null;
    state.expandedTodoId = null;
    state.addingLittleForId = null;
    state.expandedGardenId = null;
    state.expandedDefineId = null;
    state.todoFilterDoneOnly = false;

    renderBudget();
    renderTodos();
    renderSoulCard();
    renderThinks();
    renderGarden();
    renderDefines();
    PLACE_KINDS.forEach((k) => renderPlaces(k));
    renderOverviewGrid();
    renderDots();
    updateBottomStamp();
  }

  function renderImportConfirmSheet(parsed, filename) {
    const d = parsed.data;
    const budgetCnt = Array.isArray(d.budgetItems) ? d.budgetItems.length : 0;
    const todoCnt = Array.isArray(d.todoItems) ? d.todoItems.length : 0;
    const pObj = (d.places && typeof d.places === 'object') ? d.places : {};
    const eatCnt = Array.isArray(pObj.eat) ? pObj.eat.length : 0;
    const drinkCnt = Array.isArray(pObj.drink) ? pObj.drink.length : 0;
    const watchCnt = Array.isArray(pObj.watch) ? pObj.watch.length : 0;
    const listenCnt = Array.isArray(pObj.listen) ? pObj.listen.length : 0;
    const readCnt = Array.isArray(pObj.read) ? pObj.read.length : 0;
    const remCnt = Array.isArray(pObj.remember) ? pObj.remember.length : 0;
    const thinkCnt = Array.isArray(d.thinkItems) ? d.thinkItems.length : 0;
    const gardenCnt = Array.isArray(d.gardenItems) ? d.gardenItems.length : 0;
    const defineCnt = Array.isArray(d.defineItems) ? d.defineItems.length : 0;
    const soulCnt = (d.soul && Array.isArray(d.soul.gallery)) ? d.soul.gallery.length : 0;

    let timeText = '';
    if (parsed.exportedAt) {
      const dt = new Date(parsed.exportedAt);
      if (!Number.isNaN(dt.getTime())) {
        timeText = `xuất lúc ${pad2(dt.getDate())}.${pad2(dt.getMonth() + 1)}.${dt.getFullYear()} ${pad2(dt.getHours())}:${pad2(dt.getMinutes())}`;
      }
    }

    els.sheetBody.innerHTML = `
      <div class="confirm-box">
        <p class="confirm-text">
          Khôi phục dữ liệu từ tệp?
          <span class="confirm-sub">${escapeHtml(filename || 'backup.json')}${timeText ? ` · ${escapeHtml(timeText)}` : ''}</span>
          <span class="backup-confirm-meta">
            Budget: ${budgetCnt} · To-do: ${todoCnt} · Think: ${thinkCnt} · Cây: ${soulCnt}<br/>
            Eat: ${eatCnt} · Drink: ${drinkCnt} · Watch: ${watchCnt} · Listen: ${listenCnt}<br/>
            Read: ${readCnt} · Remember: ${remCnt} · Garden: ${gardenCnt} · Define: ${defineCnt}
          </span>
        </p>
        <div class="sheet-actions">
          <button type="button" id="impCancelBtn" class="btn-icon-cancel" aria-label="Hủy">${ICON_CLOSE}</button>
          <button type="button" id="impConfirmBtn" class="btn-icon-save is-income" style="font-family: var(--font-mono); font-size: 12.5px; font-weight: 700;">khôi phục</button>
        </div>
      </div>
    `;

    document.getElementById('impCancelBtn').addEventListener('click', renderBackupSheet);
    document.getElementById('impConfirmBtn').addEventListener('click', async () => {
      const btn = document.getElementById('impConfirmBtn');
      if (btn) { btn.disabled = true; btn.textContent = 'đang chép...'; }
      try {
        await applyRestoredBackup(d);
        closeSheet();
        showToast('Đã khôi phục 100% dữ liệu');
      } catch {
        showToast('Lỗi khi khôi phục dữ liệu');
        renderBackupSheet();
      }
    });
  }

  function renderTmdbKeySheet() {
    const curKey = loadTmdbKey();
    els.sheetBody.innerHTML = `
      <div class="cat-mgr-head" style="color:var(--ink);">
        <h3 class="cat-mgr-title">TMDB API Key (Phim)</h3>
        <div class="cat-mgr-sub">dán API Key miễn phí từ themoviedb.org để tìm phim tiếng Việt đầy đủ hơn (bỏ trống sẽ dùng nguồn miễn phí mặc định)</div>
      </div>
      <textarea id="tmdbKeyInput" class="field-note is-autogrow" rows="1" placeholder="dán TMDB API key..." style="margin-top:0;">${escapeHtml(curKey)}</textarea>
      <div class="sheet-actions">
        <button type="button" id="tmdbCancelBtn" class="btn-icon-cancel" aria-label="Quay lại">${ICON_CLOSE}</button>
        <button type="button" id="tmdbSaveBtn" class="btn-icon-save is-watch-save" style="font-family:var(--font-mono);font-size:12.5px;font-weight:700;">lưu</button>
      </div>
    `;
    document.getElementById('tmdbCancelBtn').addEventListener('click', renderBackupSheet);
    document.getElementById('tmdbSaveBtn').addEventListener('click', () => {
      const val = document.getElementById('tmdbKeyInput')?.value || '';
      saveTmdbKey(val);
      renderBackupSheet();
      showToast(val.trim() ? 'Đã lưu TMDB Key' : 'Đã xóa TMDB Key');
    });
    setTimeout(() => document.getElementById('tmdbKeyInput')?.focus(), 80);
  }

  function applyLanguageChange(nextLang, { silent = false } = {}) {
    if (nextLang !== 'vi' && nextLang !== 'en' && nextLang !== 'zh' && nextLang !== 'bi') return;
    state.lang = nextLang;
    saveLanguage(nextLang);
    applyStaticDomLanguage();
    renderBudget();
    renderTodos();
    renderSoulCard(false);
    renderThinks();
    renderGarden();
    renderDefines();
    PLACE_KINDS.forEach((k) => renderPlaces(k));
    renderOverviewGrid();
    if (state.isDeckCardsOpen) renderDeckCardsOverview();
    if (els.deckSubView?.classList.contains('is-open')) renderTopDeckSubView();
    if (els.btnTrialAddToDeck) els.btnTrialAddToDeck.textContent = tr('+ add to deck');
    updateBottomStamp();
    if (!silent) {
      renderLanguageSheet();
      const toastMsg = nextLang === 'bi'
        ? 'Bilingual'
        : (nextLang === 'vi' ? 'Đã chuyển sang Tiếng Việt' : (nextLang === 'zh' ? '已切换为中文' : 'Switched to English'));
      showToast(toastMsg);
    }
  }

  function renderLanguageSheet() {
    const cur = state.lang || 'bi';
    const opts = [
      { id: 'vi', name: 'Tiếng Việt', desc: 'toàn bộ giao diện tiếng Việt' },
      { id: 'en', name: 'English',    desc: 'full English interface' },
      { id: 'zh', name: '中文',       desc: 'toàn bộ giao diện tiếng Trung' },
      { id: 'bi', name: 'Bilingual',  desc: 'bản song ngữ gốc mặc định' }
    ];
    els.sheetBody.innerHTML = `
      <div class="cat-mgr-head" style="color:var(--ink);">
        <h3 class="cat-mgr-title">Language</h3>
        <div class="cat-mgr-sub">chọn ngôn ngữ hiển thị</div>
      </div>
      <div class="menu-list">
        ${opts.map((o) => `
          <button type="button" class="menu-item" data-pick-lang="${o.id}" style="${cur === o.id ? 'border-color:#141416;background:#F3F3F5;' : ''}">
            <span class="menu-item-name">${o.name}${cur === o.id ? ' ✓' : ''}</span>
            <span class="menu-item-desc">${o.desc}</span>
          </button>
        `).join('')}
      </div>
      <div class="sheet-actions" style="grid-template-columns:1fr;margin-top:14px;">
        <button type="button" id="langBackBtn" class="btn-icon-cancel" aria-label="Quay lại">${ICON_CLOSE}</button>
      </div>
    `;
    els.sheetBody.querySelectorAll('[data-pick-lang]').forEach((btn) => {
      btn.addEventListener('click', () => applyLanguageChange(btn.dataset.pickLang));
    });
    document.getElementById('langBackBtn')?.addEventListener('click', renderBackupSheet);
  }

  function renderBackupSheet() {
    els.sheetBody.innerHTML = `
      <div class="menu-list">
        <button type="button" id="btnLangConfig" class="menu-item">
          <span class="menu-item-name">Language</span>
          <span class="menu-item-desc">${getLanguageDisplayName(state.lang)}</span>
        </button>
        <button type="button" id="btnExportBackup" class="menu-item">
          <span class="menu-item-name">tải thông tin</span>
          <span class="menu-item-desc">lưu tệp vào Tệp / iCloud</span>
        </button>
        <label class="menu-item">
          <span class="menu-item-name">dán thông tin</span>
          <span class="menu-item-desc">chọn tệp khôi phục 100%</span>
          <input id="backupImportInput" class="backup-file-input" type="file" accept=".json,application/json,text/plain" />
        </label>
        <button type="button" id="btnReplayOnboarding" class="menu-item">
          <span class="menu-item-name">${escapeHtml(tr('Xem lại hướng dẫn'))}</span>
          <span class="menu-item-desc">${escapeHtml(tr('giới thiệu Deck & Card lần đầu'))}</span>
        </button>
        <button type="button" id="btnForceUpdatePwa" class="menu-item">
          <span class="menu-item-name">cập nhật bản mới</span>
          <span class="menu-item-desc">${APP_VERSION} · làm mới ngay</span>
        </button>
      </div>
    `;

    document.getElementById('btnLangConfig').addEventListener('click', renderLanguageSheet);
    document.getElementById('btnReplayOnboarding')?.addEventListener('click', () => {
      closeSheet();
      setTimeout(() => openOnboardingSequence(true), 240);
    });

    document.getElementById('btnExportBackup').addEventListener('click', () => {
      exportAllDataToFile();
    });

    document.getElementById('btnForceUpdatePwa').addEventListener('click', async () => {
      showToast('Đang tải bản mới nhất...');
      try {
        if ('caches' in window) {
          const keys = await caches.keys();
          await Promise.all(keys.map((k) => caches.delete(k)));
        }
        if ('serviceWorker' in navigator) {
          const regs = await navigator.serviceWorker.getRegistrations();
          await Promise.all(regs.map((r) => r.update().catch(() => {})));
        }
      } catch {}
      window.location.reload();
    });

    document.getElementById('backupImportInput').addEventListener('change', async (e) => {
      const file = e.target.files && e.target.files[0];
      e.target.value = '';
      if (!file) return;
      try {
        const text = await readFileAsText(file);
        const raw = JSON.parse(text);
        const parsed = extractBackupData(raw);
        if (!parsed) {
          showToast('Tệp không đúng định dạng sao lưu');
          return;
        }
        renderImportConfirmSheet(parsed, file.name);
      } catch {
        showToast('Không đọc được tệp sao lưu');
      }
    });
  }

  /* --- Budget Sheet Events --- */
  function bindBudgetSheetEvents(editingItem = null) {
    const amtInput = document.getElementById('amtInput');
    const noteInput = document.getElementById('noteInput');
    const saveBtnEl = document.getElementById('saveBtn');
    const origBudgetState = (state.sheetMode === 'edit-budget' && editingItem) ? {
      amount: editingItem.amount,
      note: (editingItem.note || '').trim(),
      cat: state.selectedCat
    } : null;

    const syncBudgetDirty = () => {
      if (!origBudgetState || !saveBtnEl) return;
      const curAmt = parseDigits(amtInput.value);
      const curNote = noteInput.value.trim();
      const isDirty = (
        curAmt !== origBudgetState.amount ||
        curNote !== origBudgetState.note ||
        state.selectedCat !== origBudgetState.cat
      );
      setMorphSaveChecked(saveBtnEl, isDirty);
    };

    amtInput.addEventListener('input', () => {
      const val = parseDigits(amtInput.value);
      amtInput.value = val > 0 ? formatVND(val) : '';
      syncBudgetDirty();
    });
    noteInput.addEventListener('input', syncBudgetDirty);

    if (state.sheetMode === 'expense' || (state.sheetMode === 'edit-budget' && editingItem && editingItem.type !== 'income')) {
      els.sheetBody.querySelectorAll('.cat-pill').forEach((pill) => {
        pill.addEventListener('click', () => {
          state.selectedCat = pill.dataset.cat;
          els.sheetBody.querySelectorAll('.cat-pill').forEach((p) => {
            p.classList.toggle('is-selected', p.dataset.cat === state.selectedCat);
          });
          syncBudgetDirty();
        });
      });
    }

    document.getElementById('cancelBtn').addEventListener('click', closeSheet);
    document.getElementById('saveBtn').addEventListener('click', () => submitBudgetSheet(amtInput, noteInput, editingItem));
    noteInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); submitBudgetSheet(amtInput, noteInput, editingItem); }
    });
    const isTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    if (!isTouch) setTimeout(() => amtInput.focus({ preventScroll: true }), 260);
  }

  function submitBudgetSheet(amtInput, noteInput, editingItem = null) {
    const amount = parseDigits(amtInput.value);
    if (!amount) { amtInput.focus(); return; }

    if (state.sheetMode === 'edit-budget' && editingItem) {
      editingItem.amount = amount;
      if (editingItem.type === 'income') {
        editingItem.note = noteInput.value.trim() || 'Thêm budget';
      } else {
        editingItem.cat = state.selectedCat;
        editingItem.note = noteInput.value.trim() || CATEGORIES[state.selectedCat];
      }
      saveBudgetItems();
      recordBudgetHistorySnapshot('Sửa');
      closeSheet();
      renderBudget();
      showToast('Đã cập nhật');
      return;
    }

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
    recordBudgetHistorySnapshot(state.sheetMode === 'income' ? 'Thu' : 'Chi');
    closeSheet();
    renderBudget();
  }

  /* --- To-do Add Sheet Events --- */
  function bindAddTodoSheetEvents(targetDateKey = getTodayKey(), initialScope = 'personal') {
    const todoInput = document.getElementById('todoInput');
    const timeInput = document.getElementById('todoTimeInput');
    let pickedScope = normalizeTodoScopeVal(initialScope, false);

    els.sheetBody.querySelectorAll('[data-pick-todo-scope]').forEach((btn) => {
      btn.addEventListener('click', () => {
        pickedScope = normalizeTodoScopeVal(btn.dataset.pickTodoScope, false);
        els.sheetBody.querySelectorAll('[data-pick-todo-scope]').forEach((b) => {
          b.classList.toggle('is-selected', b.dataset.pickTodoScope === pickedScope);
        });
      });
    });

    const save = (asPrior = false) => {
      const text = todoInput.value.trim();
      if (!text) { todoInput.focus(); return; }

      state.lastTodoAddScope = pickedScope;
      const createdItem = {
        id: `td_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        text, time: timeInput.value || '', scope: pickedScope,
        prior: Boolean(asPrior), littles: [],
        done: false, doing: false, dailyId: null,
        dateKey: targetDateKey, completedAt: null, order: 0
      };
      if (asPrior) {
        state.todoItems.unshift(createdItem);
        moveTodoItemToTop(createdItem);
        state.justStarredTodoId = createdItem.id;
      } else {
        insertNewNormalTodoItem(createdItem, targetDateKey);
      }
      if (targetDateKey === getActiveTodoViewDateKey()) state.todoFilterDoneOnly = false;
      saveTodoItems();
      closeSheet();
      renderTodos();
      if (els.modalView.classList.contains('is-open') && state.activeModalType === 'plan') {
        renderTodoPlanBody();
      }
      showToast(targetDateKey === getTodayKey() ? (asPrior ? 'Đã thêm to-do ưu tiên' : 'Đã thêm to-do') : `Đã lên lịch ${formatDayLabel(targetDateKey)}`);
    };

    document.getElementById('cancelTodoBtn').addEventListener('click', closeSheet);
    document.getElementById('saveTodoBtn').addEventListener('click', () => save(false));
    document.getElementById('saveTodoPriorBtn')?.addEventListener('click', () => save(true));
    todoInput.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); save(false); } });
    const isTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    if (!isTouch) setTimeout(() => todoInput.focus({ preventScroll: true }), 260);
  }

  function renderTodoDatePickerSheet() {
    const todayKey = getTodayKey();
    const selectedKey = getActiveTodoViewDateKey();
    const selParts = selectedKey.split('-').map((n) => parseInt(n, 10));
    let viewYear = selParts.length === 3 && !Number.isNaN(selParts[0]) ? selParts[0] : new Date().getFullYear();
    let viewMonth = selParts.length === 3 && !Number.isNaN(selParts[1]) ? (selParts[1] - 1) : new Date().getMonth();

    function drawPicker() {
      const dayCounts = new Map();
      state.todoItems.forEach((t) => {
        if (!matchesTodoScope(t, state.todoScope)) return;
        const dk = t.dateKey || todayKey;
        dayCounts.set(dk, (dayCounts.get(dk) || 0) + 1);
      });

      const firstDay = new Date(viewYear, viewMonth, 1);
      const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
      const leadBlanks = (firstDay.getDay() + 6) % 7;

      const cells = [];
      for (let b = 0; b < leadBlanks; b++) {
        cells.push(`<div class="plan-day-cell is-empty"></div>`);
      }
      for (let d = 1; d <= daysInMonth; d++) {
        const dk = `${viewYear}-${pad2(viewMonth + 1)}-${pad2(d)}`;
        const isToday = dk === todayKey;
        const isSel = dk === selectedKey;
        const hasItems = (dayCounts.get(dk) || 0) > 0;
        cells.push(`
          <button type="button" class="plan-day-cell ${isToday ? 'is-today' : ''} ${isSel ? 'is-selected' : ''} ${hasItems ? 'has-items' : ''}" data-dp-day="${dk}">
            <span>${d}</span>
            <span class="plan-day-dot"></span>
          </button>
        `);
      }

      els.sheetBody.innerHTML = `
        <div class="todo-dp-wrap">
          <div class="todo-dp-top-bar">
            <button type="button" id="todoDpPrevM" class="plan-nav-btn" aria-label="Tháng trước">‹</button>
            <span class="todo-dp-month-label">Tháng ${viewMonth + 1} · ${viewYear}</span>
            <div style="display:flex;align-items:center;gap:6px;">
              <button type="button" id="todoDpToday" class="todo-dp-today-btn ${selectedKey === todayKey ? 'is-on-today' : ''}">hôm nay</button>
              <button type="button" id="todoDpNextM" class="plan-nav-btn" aria-label="Tháng sau">›</button>
            </div>
          </div>
          <div>
            <div class="plan-weekdays">
              ${['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map((w) => `<div class="plan-weekday">${w}</div>`).join('')}
            </div>
            <div class="plan-days-grid">${cells.join('')}</div>
          </div>
          <div class="todo-dp-jump-row">
            <span>chọn ngày nhanh</span>
            <input id="todoDpNativeInput" class="todo-dp-jump-input" type="date" value="${escapeHtml(selectedKey)}" />
          </div>
        </div>
      `;

      document.getElementById('todoDpPrevM')?.addEventListener('click', () => {
        viewMonth -= 1;
        if (viewMonth < 0) { viewMonth = 11; viewYear -= 1; }
        drawPicker();
      });
      document.getElementById('todoDpNextM')?.addEventListener('click', () => {
        viewMonth += 1;
        if (viewMonth > 11) { viewMonth = 0; viewYear += 1; }
        drawPicker();
      });
      document.getElementById('todoDpToday')?.addEventListener('click', () => {
        closeSheet();
        setTodoViewDate(todayKey, true);
      });
      els.sheetBody.querySelectorAll('[data-dp-day]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const picked = btn.dataset.dpDay;
          closeSheet();
          if (picked) setTodoViewDate(picked, true);
        });
      });
      document.getElementById('todoDpNativeInput')?.addEventListener('change', (e) => {
        const val = e.target.value;
        if (/^\d{4}-\d{2}-\d{2}$/.test(val)) {
          closeSheet();
          setTodoViewDate(val, true);
        }
      });
    }

    drawPicker();
  }

  function bindEditTodoSheetEvents(editingItem, initialScope = 'personal') {
    const todoInput = document.getElementById('todoInput');
    const timeInput = document.getElementById('todoTimeInput');
    const saveBtnEl = document.getElementById('saveTodoBtn');
    let pickedScope = normalizeTodoScopeVal(initialScope, false);
    const origText = (editingItem.text || '').trim();
    const origTime = editingItem.time || '';
    const origScope = pickedScope;

    const syncTodoDirty = () => {
      if (!saveBtnEl) return;
      const isDirty = (
        todoInput.value.trim() !== origText ||
        (timeInput.value || '') !== origTime ||
        pickedScope !== origScope
      );
      setMorphSaveChecked(saveBtnEl, isDirty);
    };

    todoInput.addEventListener('input', syncTodoDirty);
    timeInput.addEventListener('input', syncTodoDirty);
    timeInput.addEventListener('change', syncTodoDirty);

    els.sheetBody.querySelectorAll('[data-pick-todo-scope]').forEach((btn) => {
      btn.addEventListener('click', () => {
        pickedScope = normalizeTodoScopeVal(btn.dataset.pickTodoScope, false);
        els.sheetBody.querySelectorAll('[data-pick-todo-scope]').forEach((b) => {
          b.classList.toggle('is-selected', b.dataset.pickTodoScope === pickedScope);
        });
        syncTodoDirty();
      });
    });

    const save = () => {
      const text = todoInput.value.trim();
      if (!text) { todoInput.focus(); return; }

      editingItem.text = text;
      editingItem.time = timeInput.value || '';
      editingItem.scope = pickedScope;

      if (editingItem.dailyId) {
        const tpl = state.dailyTemplates.find((d) => d.id === editingItem.dailyId);
        if (tpl) {
          tpl.text = text;
          tpl.time = editingItem.time;
          tpl.scope = pickedScope;
          saveDailyTemplates();
        }
      }

      saveTodoItems();
      closeSheet();
      renderTodos();
      if (els.modalView.classList.contains('is-open') && state.activeModalType === 'plan') {
        renderTodoPlanBody();
      }
      showToast('Đã cập nhật to-do');
    };

    document.getElementById('cancelTodoBtn').addEventListener('click', closeSheet);
    document.getElementById('saveTodoBtn').addEventListener('click', save);
    todoInput.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); save(); } });
    const isTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    if (!isTouch) setTimeout(() => todoInput.focus({ preventScroll: true }), 260);
  }

  /* ==================== CARD MENUS ==================== */
  function closeConfirmPopup() {
    if (!els.confirmPopupOverlay) return;
    closeFixedLayer(els.confirmPopupOverlay, 260);
  }

  function openConfirmPopup({ titleHtml, subHtml = '', isDanger = false, onConfirm }) {
    if (!els.confirmPopupOverlay || !els.confirmPopupCard) return;
    els.confirmPopupCard.innerHTML = `
      <div class="confirm-box">
        <p class="confirm-text">
          ${titleHtml}
          ${subHtml ? `<span class="confirm-sub">${subHtml}</span>` : ''}
        </p>
        <div class="sheet-actions">
          <button type="button" id="popupConfirmNo" class="btn-icon-cancel" aria-label="Hủy">${ICON_CLOSE}</button>
          <button type="button" id="popupConfirmYes" class="btn-icon-save ${isDanger ? 'is-expense' : 'is-income'}" aria-label="Đồng ý">${ICON_CHECK}</button>
        </div>
      </div>
    `;
    document.getElementById('popupConfirmNo')?.addEventListener('click', closeConfirmPopup);
    document.getElementById('popupConfirmYes')?.addEventListener('click', () => {
      closeConfirmPopup();
      if (typeof onConfirm === 'function') onConfirm();
    });
    openFixedLayer(els.confirmPopupOverlay);
  }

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
      closeSheet();
      openConfirmPopup({
        titleHtml: 'Reset budget về 0?',
        subHtml: 'lịch sử thu - chi vẫn được giữ lại',
        isDanger: false,
        onConfirm: () => {
          const { key } = getCurrentMonthInfo();
          state.budgetItems = state.budgetItems.map((item) => item.monthKey === key ? { ...item, countsTowardBudget: false } : item);
          saveBudgetItems();
          recordBudgetHistorySnapshot('Reset');
          renderBudget();
          showToast('Budget đã về 0');
        }
      });
    });
    document.getElementById('menuOblivion').addEventListener('click', () => {
      closeSheet();
      openConfirmPopup({
        titleHtml: `Oblivion tháng ${month}?`,
        subHtml: 'toàn bộ data thu - chi tháng này sẽ bị xóa',
        isDanger: true,
        onConfirm: () => {
          const { key } = getCurrentMonthInfo();
          state.budgetItems = state.budgetItems.filter((item) => item.monthKey !== key);
          state.expandedBudgetId = null;
          saveBudgetItems();
          recordBudgetHistorySnapshot('Oblivion');
          renderBudget();
          showToast(`Đã xóa tháng ${month}`);
        }
      });
    });
    document.getElementById('menuStats').addEventListener('click', () => { closeSheet(); openBudgetStats(); });
  }

  function renderTodoMenuSheet() {
    const todayAll = getTodayTodos();
    const todayDone = todayAll.filter((t) => t.done).length;
    const trashCount = (state.todoTrash || []).length;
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
        <button type="button" id="todoMenuPlan" class="menu-item is-todo-menu">
          <span class="menu-item-name">to-plan</span>
          <span class="menu-item-desc">lịch ngày · tháng</span>
        </button>
        <button type="button" id="todoMenuStats" class="menu-item is-todo-menu">
          <span class="menu-item-name">to-done</span>
          <span class="menu-item-desc">ngày · tuần · tháng</span>
        </button>
        <button type="button" id="todoMenuAch" class="menu-item is-todo-menu">
          <span class="menu-item-name">Your Achievement</span>
          <span class="menu-item-desc">tổng thành tích</span>
        </button>
        <button type="button" id="todoMenuTrash" class="menu-item is-todo-menu">
          <span class="menu-item-name">Đã xóa gần đây</span>
          <span class="menu-item-desc">${trashCount} mục</span>
        </button>
      </div>
    `;
    document.getElementById('todoMenuAll').addEventListener('click', () => { state.todoFilterDoneOnly = false; closeSheet(); renderTodos(); });
    document.getElementById('todoMenuDone').addEventListener('click', () => { state.todoFilterDoneOnly = true; closeSheet(); renderTodos(); });
    document.getElementById('todoMenuPlan').addEventListener('click', () => { closeSheet(); openTodoPlan(); });
    document.getElementById('todoMenuStats').addEventListener('click', () => { closeSheet(); openTodoStats(); });
    document.getElementById('todoMenuAch').addEventListener('click', () => { closeSheet(); openYourAchievement(); });
    document.getElementById('todoMenuTrash').addEventListener('click', () => { closeSheet(); openTodoTrashModal(); });
  }

  function openTodoTrashModal() {
    state.activeModalType = 'todo-trash';
    state.activeDetailCtx = null;
    let armedClearAll = false;

    function renderTodoTrashBody() {
      const list = state.todoTrash || [];
      if (list.length === 0) {
        els.modalBody.innerHTML = `<div class="stats-empty">chưa có mục nào đã xóa gần đây</div>`;
        return;
      }

      els.modalBody.innerHTML = `
        <div class="trash-list">
          ${list.map((item) => {
            const scopeTag = getTodoItemScope(item);
            const dateTag = item.dateKey ? formatDayLabel(item.dateKey) : '';
            const delStamp = item.deletedAt ? `xóa lúc ${formatIsoStamp(item.deletedAt)}` : '';
            const subLine = [scopeTag, dateTag, item.time || '', delStamp].filter(Boolean).join(' · ');
            return `
              <div class="trash-row">
                <div class="trash-info">
                  <div class="trash-name">${escapeHtml(item.text || '')}</div>
                  ${subLine ? `<div class="trash-meta">${escapeHtml(subLine)}</div>` : ''}
                </div>
                <div class="trash-actions">
                  <button type="button" class="trash-btn" data-td-trash-restore="${escapeHtml(item.id)}" style="background:#F3E8C4;color:var(--ink-todo);">khôi phục</button>
                  <button type="button" class="trash-btn trash-btn-del" data-td-trash-purge="${escapeHtml(item.id)}">xóa hẳn</button>
                </div>
              </div>
            `;
          }).join('')}
          ${list.length >= 2 ? `
            <button type="button" id="btnTodoTrashEmptyAll" class="trash-empty-all-btn">
              ${armedClearAll ? 'bấm lần nữa để xóa tất cả vĩnh viễn' : `xóa hẳn tất cả (${list.length})`}
            </button>
          ` : ''}
        </div>
      `;

      els.modalBody.querySelectorAll('[data-td-trash-restore]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const id = btn.dataset.tdTrashRestore;
          const idx = (state.todoTrash || []).findIndex((x) => x.id === id);
          if (idx === -1) return;
          const [restored] = state.todoTrash.splice(idx, 1);
          delete restored.deletedAt;
          if (!restored.dateKey) restored.dateKey = getActiveTodoViewDateKey();
          if (restored.prior) {
            state.todoItems.unshift(restored);
            moveTodoItemToTop(restored);
          } else {
            insertNewNormalTodoItem(restored, restored.dateKey);
          }
          saveTodoTrash();
          saveTodoItems();
          renderTodos();
          renderTodoTrashBody();
          showToast('Đã khôi phục to-do');
        });
      });

      els.modalBody.querySelectorAll('[data-td-trash-purge]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const id = btn.dataset.tdTrashPurge;
          state.todoTrash = (state.todoTrash || []).filter((x) => x.id !== id);
          saveTodoTrash();
          renderTodoTrashBody();
          showToast('Đã xóa vĩnh viễn');
        });
      });

      const emptyBtn = document.getElementById('btnTodoTrashEmptyAll');
      if (emptyBtn) {
        emptyBtn.addEventListener('click', () => {
          if (!armedClearAll) {
            armedClearAll = true;
            renderTodoTrashBody();
            return;
          }
          state.todoTrash = [];
          armedClearAll = false;
          saveTodoTrash();
          renderTodoTrashBody();
          showToast('Đã dọn sạch thùng rác');
        });
      }
    }

    renderTodoTrashBody();
    showModal('Đã xóa gần đây', 'todo');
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
        <button type="button" id="placesMenuLove" class="menu-item ${cfg.menuClass}">
          <span class="menu-item-name">What I Love The Most</span>
        </button>
      </div>
    `;
    document.getElementById('placesMenuCol').addEventListener('click', () => { closeSheet(); openCollectionsModal(kind); });
    document.getElementById('placesMenuWheel').addEventListener('click', () => {
      closeSheet();
      if (kind === 'read') openRandomQuotePopup();
      else if (kind === 'remember') openTimeCapsulePopup();
      else openOrbitSpinner(kind);
    });
    document.getElementById('placesMenuLove').addEventListener('click', () => {
      closeSheet();
      openLoveTournamentModal(kind);
    });
  }

  /* ==================== WHAT I LOVE THE MOST (KING-OF-THE-HILL TOURNAMENT) ==================== */
  function openLoveTournamentModal(kind) {
    const cfg = PLACE_THEMES[kind];
    if (!cfg) return;
    state.activeModalType = 'love-rank';
    state.activeCollectionsKind = kind;
    state.activeDetailCtx = null;

    const ICON_CROWN = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 18h18l-1.5-10-4.5 4-3-6-3 6-4.5-4L3 18Z"/></svg>`;

    let activeTab = 'play'; // 'play' | 'leaderboard' | 'history'
    const initialTotal = (state.places[kind] || []).length;
    let selectedMode = initialTotal >= 10 ? 'preset' : 'all'; // 'preset' | 'all' | 'custom'
    let selectedPreset = 10;
    let customInputVal = '';
    let match = null;
    let championResult = null;

    function getPrimarySub(item) {
      if (!item) return '';
      const fPrice = formatPlacePriceDisplay(kind, item.price || '');
      return (kind === 'listen' || kind === 'read')
        ? (item.address || fPrice || '')
        : (fPrice || item.address || '');
    }

    function resolveLiveItem(id) {
      if (!id) return null;
      const live = (state.places[kind] || []).find((p) => p.id === id);
      if (live) return { item: live, alive: true };
      const trashed = (state.placeTrash[kind] || []).find((p) => p.id === id);
      if (trashed) return { item: trashed, alive: false };
      return null;
    }

    function buildContenderMedia(item) {
      const thumb = getPlaceThumb(item);
      if (thumb) {
        return `<img src="${thumb}" alt="${escapeHtml(item.name)}" />`;
      }
      if (cfg.isQuoteCard && item.note) {
        return `<div class="love-contender-quote">“${escapeHtml(item.note)}”</div>`;
      }
      return `<div class="love-contender-fallback">${escapeHtml((item.name || '?').slice(0, 1).toUpperCase())}</div>`;
    }

    function shufflePool(arr) {
      const copy = [...arr];
      for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      return copy;
    }

    function startTournament(count) {
      const items = state.places[kind] || [];
      if (items.length < 2) {
        showToast('cần ít nhất 2 mục đã lưu để bắt đầu');
        return;
      }
      const clamped = Math.max(2, Math.min(items.length, count));
      const pool = shufflePool(items).slice(0, clamped);
      championResult = null;
      match = {
        left: pool[0],
        right: pool[1],
        queue: pool.slice(2),
        leftStreak: 0,
        rightStreak: 0,
        round: 1,
        totalRounds: pool.length - 1,
        totalEntrants: pool.length,
        enteringSide: null,
        isAdvancing: false
      };
      renderBody();
    }

    function handlePick(side) {
      if (!match || match.isAdvancing) return;
      match.isAdvancing = true;

      const leftCard = els.modalBody.querySelector('[data-love-side="left"]');
      const rightCard = els.modalBody.querySelector('[data-love-side="right"]');
      const pickedEl = side === 'left' ? leftCard : rightCard;
      const knockedEl = side === 'left' ? rightCard : leftCard;

      if (pickedEl) pickedEl.classList.add('is-picked');
      if (knockedEl) knockedEl.classList.add('is-knocked');

      const winner = side === 'left' ? match.left : match.right;
      const loser = side === 'left' ? match.right : match.left;

      setTimeout(() => {
        if (!match) return;
        if (match.queue.length === 0) {
          const rec = {
            id: `lr_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            championId: winner.id,
            championName: winner.name || '',
            championSub: getPrimarySub(winner),
            runnerUpId: loser ? loser.id : '',
            runnerUpName: loser ? (loser.name || '') : '',
            totalEntrants: match.totalEntrants,
            totalRounds: match.totalRounds,
            createdAt: new Date().toISOString()
          };
          if (!state.loveRankings || typeof state.loveRankings !== 'object') {
            state.loveRankings = normalizeLoveRankings(null);
          }
          if (!Array.isArray(state.loveRankings[kind])) state.loveRankings[kind] = [];
          state.loveRankings[kind].unshift(rec);
          saveLoveRankings();

          championResult = {
            winner,
            runnerUp: loser,
            totalEntrants: match.totalEntrants,
            totalRounds: match.totalRounds,
            recordId: rec.id
          };
          match = null;
          renderBody();
          return;
        }

        const nextChallenger = match.queue.shift();
        if (side === 'left') {
          match.leftStreak += 1;
          match.right = nextChallenger;
          match.rightStreak = 0;
          match.enteringSide = 'right';
        } else {
          match.rightStreak += 1;
          match.left = nextChallenger;
          match.leftStreak = 0;
          match.enteringSide = 'left';
        }
        match.round += 1;
        match.isAdvancing = false;
        renderBody();
      }, 260);
    }

    function buildLeaderboardEntries() {
      const history = (state.loveRankings && Array.isArray(state.loveRankings[kind])) ? state.loveRankings[kind] : [];
      const map = new Map();
      history.forEach((rec) => {
        const key = rec.championId || `name:${rec.championName}`;
        const existing = map.get(key);
        if (existing) {
          existing.wins += 1;
          if (rec.createdAt && (!existing.lastWonAt || rec.createdAt > existing.lastWonAt)) {
            existing.lastWonAt = rec.createdAt;
          }
        } else {
          map.set(key, {
            key,
            championId: rec.championId,
            championName: rec.championName,
            championSub: rec.championSub,
            wins: 1,
            lastWonAt: rec.createdAt || ''
          });
        }
      });
      return Array.from(map.values()).sort((a, b) => {
        if (b.wins !== a.wins) return b.wins - a.wins;
        return String(b.lastWonAt).localeCompare(String(a.lastWonAt));
      });
    }

    function renderPlayTab() {
      const items = state.places[kind] || [];

      if (match) {
        const pct = Math.min(100, Math.round(((match.round - 1) / Math.max(1, match.totalRounds)) * 100));
        const sqClass = cfg.isSquare ? 'is-square' : '';
        const renderContender = (item, side, streak) => {
          const sub = getPrimarySub(item);
          const enterCls = match.enteringSide === side ? 'is-entering' : '';
          return `
            <button type="button" class="love-contender ${enterCls}" data-love-side="${side}">
              <div class="love-contender-photo ${sqClass}">
                ${streak > 0 ? `<span class="love-streak-badge">${streak} thắng</span>` : ''}
                ${buildContenderMedia(item)}
              </div>
              <div class="love-contender-body">
                <div class="love-contender-name">${escapeHtml(item.name)}</div>
                ${sub ? `<div class="love-contender-sub">${escapeHtml(sub)}</div>` : ''}
              </div>
            </button>
          `;
        };
        return `
          <div class="love-arena">
            <div class="love-arena-head">
              <span class="love-round-label">Vòng ${match.round} / ${match.totalRounds}</span>
              <button type="button" id="btnLoveExit" class="love-exit-btn">Thoát vòng đấu</button>
            </div>
            <div class="love-progress-track">
              <div class="love-progress-fill" style="width:${pct}%;"></div>
            </div>
            <div class="love-battle-stage">
              ${renderContender(match.left, 'left', match.leftStreak)}
              <div class="love-vs-badge" aria-hidden="true">VS</div>
              ${renderContender(match.right, 'right', match.rightStreak)}
            </div>
          </div>
        `;
      }

      if (championResult) {
        const w = championResult.winner;
        const sub = getPrimarySub(w);
        const liveExists = (state.places[kind] || []).some((p) => p.id === w.id);
        return `
          <div class="love-champ-card">
            <div class="love-champ-pill">${ICON_CROWN}<span>#1 · Champion</span></div>
            <div class="love-champ-photo">${buildContenderMedia(w)}</div>
            <div class="love-champ-name">${escapeHtml(w.name)}</div>
            ${sub ? `<div class="love-champ-sub">${escapeHtml(sub)}</div>` : ''}
            <div class="love-champ-meta">
              <div>Vượt qua ${championResult.totalRounds} lựa chọn</div>
              ${championResult.runnerUp ? `<div>Á quân: ${escapeHtml(championResult.runnerUp.name)}</div>` : ''}
            </div>
            <div class="love-champ-actions ${liveExists ? '' : 'is-single'}">
              ${liveExists ? `<button type="button" id="btnLoveChampDetail" class="love-champ-btn is-secondary">Xem chi tiết</button>` : ''}
              <button type="button" id="btnLovePlayAgain" class="love-champ-btn is-primary">Chơi lại</button>
            </div>
          </div>
        `;
      }

      if (items.length < 2) {
        return `<div class="stats-empty">cần ít nhất 2 mục đã lưu để bắt đầu</div>`;
      }

      if (selectedMode === 'preset' && items.length < selectedPreset) {
        selectedMode = 'all';
      }

      const presets = [10, 20, 30];
      return `
        <div class="love-setup-card">
          <div class="love-setup-head">
            <span class="love-setup-label">Số lượng tham gia</span>
            <span class="love-setup-total">${items.length} mục đã lưu</span>
          </div>
          <div class="love-count-grid">
            ${presets.map((n) => {
              const disabled = items.length < n;
              const active = !disabled && selectedMode === 'preset' && selectedPreset === n;
              return `
                <button type="button" class="love-count-pill ${active ? 'is-active' : ''}" data-love-preset="${n}" ${disabled ? 'disabled' : ''}>${n}</button>
              `;
            }).join('')}
            <button type="button" class="love-count-pill ${selectedMode === 'all' ? 'is-active' : ''}" data-love-preset="all">Tất cả (${items.length})</button>
          </div>
          <div class="love-custom-row">
            <input type="number" inputmode="numeric" id="loveCustomCount" class="love-custom-input" min="2" max="${items.length}" value="${escapeHtml(customInputVal)}" placeholder="hoặc nhập số khác..." />
          </div>
          <button type="button" id="btnLoveStart" class="love-start-btn">Bắt đầu</button>
        </div>
      `;
    }

    function renderLeaderboardTab() {
      const entries = buildLeaderboardEntries();
      if (entries.length === 0) {
        return `<div class="stats-empty">chưa có nhà vô địch nào</div>`;
      }
      return `
        <div class="love-list">
          ${entries.map((e, idx) => {
            const rank = idx + 1;
            const rankCls = rank === 1 ? 'is-r1' : (rank === 2 ? 'is-r2' : (rank === 3 ? 'is-r3' : ''));
            const resolved = resolveLiveItem(e.championId);
            const liveItem = resolved ? resolved.item : null;
            const displayName = liveItem ? liveItem.name : e.championName;
            const thumb = liveItem ? getPlaceThumb(liveItem) : null;
            const rawSub = (liveItem ? getPrimarySub(liveItem) : formatPlacePriceDisplay(kind, e.championSub)) || (e.lastWonAt ? formatIsoStamp(e.lastWonAt) : '');
            const sub = rawSub;
            const clickable = Boolean(resolved && resolved.alive);
            return `
              <div class="love-rank-row ${clickable ? 'is-clickable' : ''}" ${clickable ? `data-love-open="${escapeHtml(e.championId)}"` : ''}>
                <div class="love-rank-num ${rankCls}">${rank}</div>
                <div class="love-row-thumb">
                  ${thumb
                    ? `<img src="${thumb}" alt="${escapeHtml(displayName)}" />`
                    : `<span style="font-size:15px;font-weight:700;opacity:0.45;">${escapeHtml((displayName || '?').slice(0, 1).toUpperCase())}</span>`
                  }
                </div>
                <div class="love-row-info">
                  <div class="love-row-title">${escapeHtml(displayName)}</div>
                  ${sub ? `<div class="love-row-sub">${escapeHtml(sub)}</div>` : ''}
                </div>
                <div class="love-wins-pill">${e.wins} lần vô địch</div>
              </div>
            `;
          }).join('')}
        </div>
      `;
    }

    function renderHistoryTab() {
      const history = (state.loveRankings && Array.isArray(state.loveRankings[kind])) ? state.loveRankings[kind] : [];
      if (history.length === 0) {
        return `<div class="stats-empty">chưa có lịch sử đấu hạng nào</div>`;
      }
      return `
        <div class="love-list">
          ${history.map((rec) => {
            const resolved = resolveLiveItem(rec.championId);
            const liveItem = resolved ? resolved.item : null;
            const displayName = liveItem ? liveItem.name : rec.championName;
            const thumb = liveItem ? getPlaceThumb(liveItem) : null;
            const clickable = Boolean(resolved && resolved.alive);
            const stamp = rec.createdAt ? formatIsoStamp(rec.createdAt) : '';
            const metaLine = `${rec.totalEntrants} tham gia${stamp ? ` · ${stamp}` : ''}`;
            return `
              <div class="love-rank-row ${clickable ? 'is-clickable' : ''}" ${clickable ? `data-love-open="${escapeHtml(rec.championId)}"` : ''}>
                <div class="love-row-thumb">
                  ${thumb
                    ? `<img src="${thumb}" alt="${escapeHtml(displayName)}" />`
                    : `<span style="font-size:15px;font-weight:700;opacity:0.45;">${escapeHtml((displayName || '?').slice(0, 1).toUpperCase())}</span>`
                  }
                </div>
                <div class="love-row-info">
                  <div class="love-row-title">${escapeHtml(displayName)}</div>
                  ${rec.runnerUpName ? `<div class="love-row-sub">Á quân: ${escapeHtml(rec.runnerUpName)}</div>` : ''}
                  <div class="love-row-sub">${escapeHtml(metaLine)}</div>
                </div>
                <button type="button" class="love-hist-del" data-love-del="${escapeHtml(rec.id)}" aria-label="Xóa">${ICON_TRASH}</button>
              </div>
            `;
          }).join('')}
        </div>
      `;
    }

    function renderBody() {
      const styleVars = `--love-accent:${cfg.accent};--love-chip:${cfg.chip};--love-grad:${cfg.btnGrad};`;
      const contentHtml = activeTab === 'leaderboard'
        ? renderLeaderboardTab()
        : (activeTab === 'history' ? renderHistoryTab() : renderPlayTab());

      els.modalBody.innerHTML = `
        <div class="love-wrap" style="${styleVars}">
          <div class="love-tabs">
            <button type="button" class="love-tab ${activeTab === 'play' ? 'is-active' : ''}" data-love-tab="play">Đấu hạng</button>
            <button type="button" class="love-tab ${activeTab === 'leaderboard' ? 'is-active' : ''}" data-love-tab="leaderboard">Bảng xếp hạng</button>
            <button type="button" class="love-tab ${activeTab === 'history' ? 'is-active' : ''}" data-love-tab="history">Lịch sử</button>
          </div>
          ${contentHtml}
        </div>
      `;

      // Bind tabs
      els.modalBody.querySelectorAll('[data-love-tab]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const nextTab = btn.dataset.loveTab;
          if (nextTab === activeTab) return;
          activeTab = nextTab;
          renderBody();
        });
      });

      // Bind setup controls
      els.modalBody.querySelectorAll('[data-love-preset]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (btn.disabled) return;
          const val = btn.dataset.lovePreset;
          customInputVal = '';
          const inp = document.getElementById('loveCustomCount');
          if (inp) inp.value = '';
          if (val === 'all') {
            selectedMode = 'all';
          } else {
            selectedMode = 'preset';
            selectedPreset = parseInt(val, 10) || 10;
          }
          els.modalBody.querySelectorAll('[data-love-preset]').forEach((p) => {
            p.classList.toggle('is-active', p === btn);
          });
        });
      });

      const customInp = document.getElementById('loveCustomCount');
      if (customInp) {
        customInp.addEventListener('input', () => {
          customInputVal = customInp.value;
          if (customInputVal.trim() !== '') {
            selectedMode = 'custom';
            els.modalBody.querySelectorAll('[data-love-preset]').forEach((p) => p.classList.remove('is-active'));
          } else {
            selectedMode = (state.places[kind] || []).length >= 10 ? 'preset' : 'all';
            selectedPreset = 10;
            els.modalBody.querySelectorAll('[data-love-preset]').forEach((p) => {
              const matchActive = (selectedMode === 'all' && p.dataset.lovePreset === 'all')
                || (selectedMode === 'preset' && parseInt(p.dataset.lovePreset, 10) === selectedPreset);
              p.classList.toggle('is-active', matchActive);
            });
          }
        });
      }

      const startBtn = document.getElementById('btnLoveStart');
      if (startBtn) {
        startBtn.addEventListener('click', () => {
          const total = (state.places[kind] || []).length;
          if (total < 2) {
            showToast('cần ít nhất 2 mục đã lưu để bắt đầu');
            return;
          }
          let count = total;
          if (customInputVal.trim() !== '') {
            const parsed = parseInt(customInputVal.trim(), 10);
            if (Number.isNaN(parsed) || parsed < 2 || parsed > total) {
              showToast(`Vui lòng nhập số từ 2 đến ${total}`);
              document.getElementById('loveCustomCount')?.focus();
              return;
            }
            count = parsed;
          } else if (selectedMode === 'preset') {
            count = Math.min(total, selectedPreset);
          } else {
            count = total;
          }
          startTournament(count);
        });
      }

      // Bind live A vs B arena contenders
      els.modalBody.querySelectorAll('[data-love-side]').forEach((btn) => {
        btn.addEventListener('click', () => handlePick(btn.dataset.loveSide));
      });
      const exitBtn = document.getElementById('btnLoveExit');
      if (exitBtn) {
        exitBtn.addEventListener('click', () => {
          match = null;
          renderBody();
        });
      }

      // Bind Champion screen actions
      const champDetailBtn = document.getElementById('btnLoveChampDetail');
      if (champDetailBtn && championResult?.winner?.id) {
        champDetailBtn.addEventListener('click', () => openPlaceDetail(kind, championResult.winner.id));
      }
      const playAgainBtn = document.getElementById('btnLovePlayAgain');
      if (playAgainBtn) {
        playAgainBtn.addEventListener('click', () => {
          championResult = null;
          renderBody();
        });
      }

      // Bind Leaderboard / History row clicks & delete buttons
      els.modalBody.querySelectorAll('[data-love-open]').forEach((row) => {
        row.addEventListener('click', (e) => {
          if (e.target.closest('[data-love-del]')) return;
          openPlaceDetail(kind, row.dataset.loveOpen);
        });
      });
      els.modalBody.querySelectorAll('[data-love-del]').forEach((btn) => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          const delId = btn.dataset.loveDel;
          if (state.loveRankings && Array.isArray(state.loveRankings[kind])) {
            state.loveRankings[kind] = state.loveRankings[kind].filter((r) => r.id !== delId);
            saveLoveRankings();
            renderBody();
            showToast('Đã xóa khỏi lịch sử');
          }
        });
      });
    }

    renderBody();
    showModal('What I Love The Most', kind);
  }

  function openPlaceTrashModal(kind) {
    const cfg = PLACE_THEMES[kind];
    if (!cfg) return;
    state.activeModalType = 'trash';
    state.activeCollectionsKind = kind;
    state.activeDetailCtx = null;

    let armedClearAll = false;

    function renderTrashBody() {
      const list = state.placeTrash[kind] || [];
      if (list.length === 0) {
        els.modalBody.innerHTML = `<div class="stats-empty">chưa có mục nào đã xóa gần đây</div>`;
        return;
      }

      const sqClass = cfg.isSquare ? 'is-square' : '';
      els.modalBody.innerHTML = `
        <div class="trash-list">
          ${list.map((item) => {
            const thumb = getPlaceThumb(item);
            const delStamp = item.deletedAt ? `xóa lúc ${formatIsoStamp(item.deletedAt)}` : '';
            const subLine = [formatPlacePriceDisplay(kind, item.price) || item.address, delStamp].filter(Boolean).join(' · ');
            return `
              <div class="trash-row">
                <div class="trash-thumb ${sqClass}">
                  ${thumb
                    ? `<img src="${thumb}" alt="${escapeHtml(item.name)}" />`
                    : `<div class="place-thumb-fallback" style="background:${cfg.chip};color:${cfg.muted};font-size:15px;">${escapeHtml((item.name || '?').slice(0, 1).toUpperCase())}</div>`
                  }
                </div>
                <div class="trash-info">
                  <div class="trash-name">${escapeHtml(item.name)}</div>
                  ${subLine ? `<div class="trash-meta">${escapeHtml(subLine)}</div>` : ''}
                </div>
                <div class="trash-actions">
                  <button type="button" class="trash-btn" data-trash-restore="${item.id}" style="background:${cfg.chip};color:${cfg.ink};">khôi phục</button>
                  <button type="button" class="trash-btn trash-btn-del" data-trash-purge="${item.id}">xóa hẳn</button>
                </div>
              </div>
            `;
          }).join('')}
          ${list.length >= 2 ? `
            <button type="button" id="btnTrashEmptyAll" class="trash-empty-all-btn">
              ${armedClearAll ? 'bấm lần nữa để xóa tất cả vĩnh viễn' : `xóa hẳn tất cả (${list.length})`}
            </button>
          ` : ''}
        </div>
      `;

      els.modalBody.querySelectorAll('[data-trash-restore]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const id = btn.dataset.trashRestore;
          const idx = state.placeTrash[kind].findIndex((x) => x.id === id);
          if (idx === -1) return;
          const [restored] = state.placeTrash[kind].splice(idx, 1);
          delete restored.deletedAt;
          const targetList = state.places[kind];
          if (restored.favorite) {
            targetList.unshift(restored);
          } else {
            const firstNonFav = targetList.findIndex((x) => !x.favorite);
            if (firstNonFav === -1) targetList.push(restored);
            else targetList.splice(firstNonFav, 0, restored);
          }
          savePlaces(kind);
          savePlaceTrash(kind);
          renderPlaces(kind);
          armedClearAll = false;
          renderTrashBody();
          showToast('Đã khôi phục');
        });
      });

      els.modalBody.querySelectorAll('[data-trash-purge]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const id = btn.dataset.trashPurge;
          state.placeTrash[kind] = state.placeTrash[kind].filter((x) => x.id !== id);
          savePlaceTrash(kind);
          armedClearAll = false;
          renderTrashBody();
          showToast('Đã xóa vĩnh viễn');
        });
      });

      const emptyBtn = document.getElementById('btnTrashEmptyAll');
      if (emptyBtn) {
        emptyBtn.addEventListener('click', () => {
          if (!armedClearAll) {
            armedClearAll = true;
            renderTrashBody();
            return;
          }
          state.placeTrash[kind] = [];
          savePlaceTrash(kind);
          armedClearAll = false;
          renderTrashBody();
          showToast('Đã dọn sạch thùng rác');
        });
      }
    }

    renderTrashBody();
    showModal('Đã xóa gần đây', kind);
  }

  /* ==================== FULL-SCREEN MODALS ==================== */
  function showModal(title, modalTheme = 'budget', options = {}) {
    els.modalTitle.textContent = tr(title);
    els.modalView.classList.remove(
      'is-todo-modal', 'is-eat-modal', 'is-drink-modal', 'is-watch-modal', 'is-listen-modal',
      'is-soul-modal', 'is-read-modal', 'is-remember-modal', 'is-think-modal', 'is-garden-modal', 'is-define-modal'
    );
    const showColTools = Boolean(options.showCollectionsTools || options.showManageCats);
    const showThinkTools = Boolean(options.showThinkTools);
    const showGardenTools = Boolean(options.showGardenTools);
    const showDefineTools = Boolean(options.showDefineTools);
    const showSoulTrash = Boolean(options.showSoulTrash);
    const showSoulBook = Boolean(options.showSoulBook);
    const hideManageCats = Boolean(options.hideManageCats);
    const showDetTools = Boolean(options.showDetailTools);
    if (els.btnSearchCollections) {
      const showSearchBtn = showColTools || showThinkTools || showGardenTools || showDefineTools;
      const isSearchActive = showThinkTools
        ? state.isThinkSearchOpen
        : (showGardenTools ? state.isGardenSearchOpen : (showDefineTools ? state.isDefineSearchOpen : state.isColSearchOpen));
      els.btnSearchCollections.classList.toggle('is-hidden', !showSearchBtn);
      els.btnSearchCollections.classList.toggle('is-active-tool', showSearchBtn && isSearchActive);
    }
    if (els.btnManageCats) {
      els.btnManageCats.classList.toggle('is-hidden', !showColTools || hideManageCats);
    }
    if (els.btnSoulBook) {
      els.btnSoulBook.classList.toggle('is-hidden', !showSoulBook);
    }
    if (els.btnTrashCollections) {
      els.btnTrashCollections.classList.toggle('is-hidden', !(showColTools || showSoulTrash));
    }
    if (els.btnDetailFav) {
      els.btnDetailFav.classList.toggle('is-hidden', !showDetTools);
    }
    if (els.btnDetailShare) {
      els.btnDetailShare.classList.toggle('is-hidden', !showDetTools);
    }
    if (modalTheme === 'todo') {
      els.modalView.classList.add('is-todo-modal');
      setIosStatusBarColor('#FBF6E2', true);
    } else if (modalTheme === 'soul') {
      els.modalView.classList.add('is-soul-modal');
      setIosStatusBarColor('#F2F6EA', true);
    } else if (modalTheme === 'think') {
      els.modalView.classList.add('is-think-modal');
      setIosStatusBarColor('#F2F4F8', true);
    } else if (modalTheme === 'garden') {
      els.modalView.classList.add('is-garden-modal');
      setIosStatusBarColor('#EAF3F0', true);
    } else if (modalTheme === 'define') {
      els.modalView.classList.add('is-define-modal');
      setIosStatusBarColor('#F6F3EC', true);
    } else if (PLACE_THEMES[modalTheme]) {
      els.modalView.classList.add(PLACE_THEMES[modalTheme].modalClass);
      setIosStatusBarColor(PLACE_THEMES[modalTheme].bg, true);
    } else {
      setIosStatusBarColor('#FFFFFF', true);
    }
    openFixedLayer(els.modalView);
    if (!options.preserveScroll) els.modalBody.scrollTop = 0;
  }

  function closeModal() {
    stopActiveVoiceDictation();
    stopKnowYourGardenGifTimer();
    state.activeModalType = null;
    state.activeCollectionsKind = null;
    state.activeDetailCtx = null;
    state.activeThinkDetailId = null;
    state.isColSearchOpen = false;
    state.isColFilterDdOpen = false;
    state.isThinkSearchOpen = false;
    state.isGardenSearchOpen = false;
    state.isGardenFilterDdOpen = false;
    state.expandedGardenModalId = null;
    state.isDefineSearchOpen = false;
    state.expandedDefineModalId = null;
    if (els.btnSearchCollections) els.btnSearchCollections.classList.add('is-hidden');
    if (els.btnManageCats) els.btnManageCats.classList.add('is-hidden');
    if (els.btnSoulBook) els.btnSoulBook.classList.add('is-hidden');
    if (els.btnTrashCollections) els.btnTrashCollections.classList.add('is-hidden');
    if (els.btnDetailFav) els.btnDetailFav.classList.add('is-hidden');
    if (els.btnDetailShare) els.btnDetailShare.classList.add('is-hidden');
    closeSharePopup();
    closeFixedLayer(els.modalView, 400, () => {
      if (!els.modalView.classList.contains('is-open') && !state.isOverviewOpen && !state.isDeckCardsOpen && !els.orbitView.classList.contains('is-open')) {
        resyncActiveCardStatusBar(true);
      }
    });
    resyncActiveCardStatusBar(true);
  }

  /* --- My Collections (My Favorite + Multi-Category + Search Bar + Category Filter + Unknow) --- */
  function buildCollectionsGrouped(kind) {
    const items = state.places[kind] || [];
    const grouped = new Map();

    const favList = items.filter((p) => Boolean(p.favorite));
    if (favList.length > 0) {
      grouped.set(FAVORITE_CAT, favList);
    }

    if (kind === 'remember') {
      if (items.length > 0) {
        grouped.set('Khoảnh khắc', items);
      }
      return grouped;
    }

    (state.placeCats[kind] || []).forEach((c) => {
      if (!grouped.has(c)) grouped.set(c, []);
    });

    const unknowList = [];
    items.forEach((p) => {
      const cats = getPlaceCategories(p);
      if (cats.length === 0) {
        unknowList.push(p);
      } else {
        cats.forEach((cat) => {
          if (!grouped.has(cat)) grouped.set(cat, []);
          grouped.get(cat).push(p);
        });
      }
    });

    if (unknowList.length > 0) {
      grouped.set(UNKNOW_CAT, unknowList);
    }
    return grouped;
  }

  function renderCollectionsFilterDropdown(kind) {
    const filterWrap = document.getElementById('colFilterWrap');
    const filterLabel = document.getElementById('colFilterLabel');
    const filterPanel = document.getElementById('colFilterPanel');
    if (!filterWrap || !filterLabel || !filterPanel) return;

    const grouped = buildCollectionsGrouped(kind);
    const availableCats = Array.from(grouped.entries())
      .filter(([, list]) => list.length > 0)
      .map(([name]) => name);

    if (state.colFilterCat !== '__all__' && !availableCats.includes(state.colFilterCat)) {
      state.colFilterCat = '__all__';
    }

    filterWrap.classList.toggle('is-open', state.isColFilterDdOpen);
    filterLabel.innerHTML = state.colFilterCat === '__all__'
      ? `lọc hạng mục: <strong>Tất cả</strong>`
      : `lọc hạng mục: <strong>${escapeHtml(state.colFilterCat)}</strong>`;

    filterPanel.innerHTML = `
      <button type="button" class="col-filter-opt ${state.colFilterCat === '__all__' ? 'is-selected' : ''}" data-col-fcat="__all__">
        <span>Tất cả</span>
        <span>${state.colFilterCat === '__all__' ? '✓' : ''}</span>
      </button>
      ${availableCats.map((c) => `
        <button type="button" class="col-filter-opt ${state.colFilterCat === c ? 'is-selected' : ''}" data-col-fcat="${escapeHtml(c)}">
          <span>${c === FAVORITE_CAT ? `${escapeHtml(c)} ♥` : escapeHtml(c)}</span>
          <span>${state.colFilterCat === c ? '✓' : ''}</span>
        </button>
      `).join('')}
    `;

    filterPanel.querySelectorAll('[data-col-fcat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.colFilterCat = btn.dataset.colFcat;
        state.isColFilterDdOpen = false;
        renderCollectionsFilterDropdown(kind);
        renderCollectionsResults(kind);
      });
    });
  }

  function renderCollectionsResults(kind) {
    const resultsEl = document.getElementById('collectionsResults');
    if (!resultsEl) return;
    const cfg = PLACE_THEMES[kind];
    const items = state.places[kind] || [];

    if (items.length === 0) {
      resultsEl.innerHTML = `<div class="stats-empty">${escapeHtml(cfg.emptyColText)}</div>`;
      return;
    }

    const grouped = buildCollectionsGrouped(kind);
    const q = normalizeSearchText(state.colSearchQuery);
    const sqClass = cfg.isSquare ? 'is-square' : '';

    const entries = Array.from(grouped.entries()).filter(([catName, list]) => {
      if (list.length === 0) return false;
      if (state.colFilterCat !== '__all__' && catName !== state.colFilterCat) return false;
      return true;
    }).map(([catName, list]) => {
      if (!q) return [catName, list];
      const matched = list.filter((p) => (
        normalizeSearchText(p.name).includes(q) ||
        normalizeSearchText(p.note).includes(q)
      ));
      return [catName, matched];
    }).filter(([, list]) => list.length > 0);

    if (entries.length === 0) {
      resultsEl.innerHTML = `<div class="stats-empty">không tìm thấy kết quả phù hợp</div>`;
      return;
    }

    const sectionsHtml = entries.map(([catName, list]) => {
      const rem = list.length % 5;
      const placeholderCount = rem === 0 ? 0 : (5 - rem);

      const realCards = list.map((p) => {
        const media = buildPlaceThumbMedia(kind, p, cfg, true);
        const favBadge = p.favorite ? `<span class="thumb-fav-badge" aria-hidden="true">${ICON_HEART_MINI}</span>` : '';
        return `
          <button type="button" class="collection-card" data-col-open="${p.id}">
            <div class="collection-thumb ${sqClass}">${media}${favBadge}</div>
            <div class="collection-name" style="color:${cfg.ink};">${escapeHtml(p.name)}</div>
          </button>
        `;
      }).join('');

      const emptyCards = Array.from({ length: placeholderCount }).map(() => `
        <div class="collection-placeholder" aria-hidden="true">
          <div class="collection-placeholder-box ${sqClass}">${cfg.placeholderIcon}</div>
        </div>
      `).join('');

      const titleLabel = catName === FAVORITE_CAT
        ? `${escapeHtml(catName)} <span style="color:#F43F7A;">♥</span>`
        : escapeHtml(catName);

      return `
        <section class="col-section">
          <div class="col-sec-head">
            <div class="col-sec-title" style="color:${cfg.ink};">${titleLabel}</div>
            <div class="col-sec-line" style="background:${cfg.lineColor};"></div>
          </div>
          <div class="collections-grid">${realCards}${emptyCards}</div>
        </section>
      `;
    }).join('');

    resultsEl.innerHTML = `<div class="collections-sections">${sectionsHtml}</div>`;

    resultsEl.querySelectorAll('.collection-card').forEach((btn) => {
      btn.addEventListener('click', () => openPlaceDetail(kind, btn.dataset.colOpen));
    });
  }

  function openCollectionsModal(kind) {
    const cfg = PLACE_THEMES[kind];
    const wasSameCollections = els.modalView.classList.contains('is-open') &&
      state.activeModalType === 'collections' && state.activeCollectionsKind === kind;

    if (!wasSameCollections) {
      state.isColSearchOpen = false;
      state.colSearchQuery = '';
      state.colFilterCat = '__all__';
      state.isColFilterDdOpen = false;
    }

    state.activeModalType = 'collections';
    state.activeCollectionsKind = kind;
    state.activeDetailCtx = null;

    const hideCatsForKind = kind === 'remember';
    els.modalBody.innerHTML = `
      <div id="colSearchBar" class="col-search-bar ${state.isColSearchOpen ? '' : 'is-hidden'}">
        <div class="col-search-input-wrap" style="background:${cfg.chip};color:${cfg.ink};">
          ${ICON_SEARCH}
          <input id="colSearchInput" class="col-search-input" type="search" placeholder="tìm theo tên hoặc ghi chú..." value="${escapeHtml(state.colSearchQuery)}" autocomplete="off" />
          <button type="button" id="colSearchClear" class="col-search-clear ${state.colSearchQuery ? '' : 'is-hidden'}" aria-label="Xóa từ khóa">×</button>
        </div>
        ${hideCatsForKind ? '' : `
          <div id="colFilterWrap" class="col-filter-wrap" data-dropdown-root="col-filter">
            <button type="button" id="colFilterTrigger" class="col-filter-trigger" style="background:${cfg.chip};color:${cfg.ink};">
              <span id="colFilterLabel" class="cat-dd-label"></span>
              <span class="col-filter-caret">▾</span>
            </button>
            <div id="colFilterPanel" class="col-filter-panel" style="background:${cfg.sheetBg};color:${cfg.ink};"></div>
          </div>
        `}
      </div>
      <div id="collectionsResults"></div>
    `;

    const searchInput = document.getElementById('colSearchInput');
    const clearBtn = document.getElementById('colSearchClear');
    const filterTrigger = document.getElementById('colFilterTrigger');

    searchInput.addEventListener('input', () => {
      state.colSearchQuery = searchInput.value;
      clearBtn.classList.toggle('is-hidden', !state.colSearchQuery);
      renderCollectionsResults(kind);
    });

    clearBtn.addEventListener('click', () => {
      state.colSearchQuery = '';
      searchInput.value = '';
      clearBtn.classList.add('is-hidden');
      renderCollectionsResults(kind);
      searchInput.focus();
    });

    if (filterTrigger) {
      filterTrigger.addEventListener('click', () => {
        state.isColFilterDdOpen = !state.isColFilterDdOpen;
        renderCollectionsFilterDropdown(kind);
      });
      renderCollectionsFilterDropdown(kind);
    }
    renderCollectionsResults(kind);
    showModal('My Collections', kind, { showCollectionsTools: true, hideManageCats: hideCatsForKind, preserveScroll: wasSameCollections });
  }

  /* --- Favorite Heart Toggle + Pop-up Animation --- */
  function spawnHeartBurst(anchorEl) {
    if (!anchorEl) return;
    const rect = anchorEl.getBoundingClientRect();
    const burst = document.createElement('div');
    burst.className = 'heart-burst-pop';
    burst.textContent = '♥';
    burst.style.left = `${rect.left + rect.width / 2}px`;
    burst.style.top = `${rect.top + rect.height / 2}px`;
    document.body.appendChild(burst);
    setTimeout(() => burst.remove(), 680);
  }

  function toggleDetailFavorite() {
    const ctx = state.activeDetailCtx;
    if (!ctx) return;
    const list = state.places[ctx.kind];
    if (!Array.isArray(list)) return;
    const idx = list.findIndex((x) => x.id === ctx.id);
    if (idx === -1) return;

    const p = list[idx];
    p.favorite = !p.favorite;

    if (p.favorite) {
      if (idx > 0) {
        list.splice(idx, 1);
        list.unshift(p);
      }
    } else {
      keepFavoritesPinnedTop(ctx.kind);
    }

    savePlaces(ctx.kind);
    renderPlaces(ctx.kind);

    if (els.btnDetailFav) {
      els.btnDetailFav.classList.toggle('is-favorited', Boolean(p.favorite));
      els.btnDetailFav.classList.remove('is-popping');
      void els.btnDetailFav.offsetWidth;
      els.btnDetailFav.classList.add('is-popping');
      if (p.favorite) spawnHeartBurst(els.btnDetailFav);
    }
    if (navigator.vibrate) navigator.vibrate(14);
  }

  /* --- Shareable PNG Card Generator & Pop-up (Messenger, IG, TikTok, Save Image) --- */
  function drawRoundedRectPath(ctx, x, y, w, h, r) {
    const radius = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + w, y, x + w, y + h, radius);
    ctx.arcTo(x + w, y + h, x, y + h, radius);
    ctx.arcTo(x, y + h, x, y, radius);
    ctx.arcTo(x, y, x + w, y, radius);
    ctx.closePath();
  }

  function wrapCanvasText(ctx, text, maxWidth) {
    const lines = [];
    const paragraphs = String(text || '').split(/\r?\n/);
    paragraphs.forEach((para) => {
      if (!para.trim()) { lines.push(''); return; }
      const words = para.split(/\s+/);
      let cur = '';
      words.forEach((word) => {
        const test = cur ? `${cur} ${word}` : word;
        if (ctx.measureText(test).width <= maxWidth) {
          cur = test;
        } else {
          if (cur) lines.push(cur);
          if (ctx.measureText(word).width <= maxWidth) {
            cur = word;
          } else {
            let chunk = '';
            for (const ch of word) {
              if (ctx.measureText(chunk + ch).width > maxWidth && chunk) {
                lines.push(chunk);
                chunk = ch;
              } else {
                chunk += ch;
              }
            }
            cur = chunk;
          }
        }
      });
      if (cur) lines.push(cur);
    });
    return lines;
  }

  async function loadImageEl(src) {
    if (!src) return null;
    const safeSrc = String(src).startsWith('data:') ? src : (await compressImageUrl(src));
    return new Promise((resolve) => {
      if (!safeSrc) { resolve(null); return; }
      const img = new Image();
      if (!String(safeSrc).startsWith('data:')) img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = safeSrc;
    });
  }

  async function generatePlaceShareCard(kind, p, photoIdx = 0) {
    const cfg = PLACE_THEMES[kind];
    const photos = Array.isArray(p.photos) ? p.photos : [];
    const photoSrc = photos[photoIdx] || getPlaceThumb(p);
    const img = await loadImageEl(photoSrc);

    const W = 1080;
    const outerPad = 56;
    const cardX = outerPad;
    const cardY = outerPad;
    const cardW = W - outerPad * 2;
    const innerPad = 52;
    const contentW = cardW - innerPad * 2;
    const photoW = contentW;
    const photoH = cfg.isSquare ? photoW : Math.round(photoW * 1.18);

    const measureCanvas = document.createElement('canvas');
    const mctx = measureCanvas.getContext('2d');
    const mono = "'Courier New', Courier, monospace";

    mctx.font = `700 46px ${mono}`;
    const nameLines = wrapCanvasText(mctx, p.name || '', contentW);

    const formattedSharePrice = formatPlacePriceDisplay(kind, p.price || '');
    const primaryMeta = kind === 'listen' ? (p.address || '') : formattedSharePrice;
    const secondaryMeta = kind === 'listen' ? formattedSharePrice : (p.address || '');

    mctx.font = `700 32px ${mono}`;
    const primaryLines = primaryMeta ? wrapCanvasText(mctx, primaryMeta, contentW) : [];

    mctx.font = `400 28px ${mono}`;
    const secondaryLines = secondaryMeta ? wrapCanvasText(mctx, secondaryMeta, contentW) : [];

    const cats = kind === 'remember' ? [] : getPlaceCategories(p);
    const pillCats = kind === 'remember' ? [] : (cats.length > 0 ? cats : [UNKNOW_CAT]);
    mctx.font = `700 25px ${mono}`;
    const pillH = 48;
    const pillGapX = 14;
    const pillGapY = 14;
    const pillRows = [];
    let curRow = [];
    let curRowW = 0;
    pillCats.forEach((c) => {
      const tw = Math.ceil(mctx.measureText(c).width);
      const pw = Math.min(contentW, tw + 40);
      if (curRow.length > 0 && curRowW + pillGapX + pw > contentW) {
        pillRows.push(curRow);
        curRow = [{ label: c, w: pw }];
        curRowW = pw;
      } else {
        curRow.push({ label: c, w: pw });
        curRowW += (curRow.length > 1 ? pillGapX : 0) + pw;
      }
    });
    if (curRow.length > 0) pillRows.push(curRow);
    const pillsBlockH = pillRows.length > 0 ? (pillRows.length * pillH + Math.max(0, pillRows.length - 1) * pillGapY) : 0;

    mctx.font = `400 29px ${mono}`;
    const noteLines = p.note ? wrapCanvasText(mctx, p.note, contentW) : [];

    // Compute exact dynamic height
    let cursorY = cardY + innerPad;
    cursorY += 34 + 26; // Top header label + gap
    cursorY += photoH + 40; // Photo + gap
    cursorY += nameLines.length * 56;
    if (primaryLines.length > 0) cursorY += 14 + primaryLines.length * 42;
    if (secondaryLines.length > 0) cursorY += 12 + secondaryLines.length * 38;
    if (pillsBlockH > 0) cursorY += 26 + pillsBlockH;
    if (noteLines.length > 0) cursorY += 32 + 24 + noteLines.length * 42;
    cursorY += 44 + 28 + innerPad; // Footer watermark + bottom pad

    const cardH = cursorY - cardY;
    const H = cardH + outerPad * 2;

    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    // Outer pastel backdrop
    ctx.fillStyle = cfg.bg;
    ctx.fillRect(0, 0, W, H);

    // Main rounded card surface
    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.08)';
    ctx.shadowBlur = 42;
    ctx.shadowOffsetY = 16;
    drawRoundedRectPath(ctx, cardX, cardY, cardW, cardH, 48);
    ctx.fillStyle = cfg.sheetBg;
    ctx.fill();
    ctx.restore();

    drawRoundedRectPath(ctx, cardX, cardY, cardW, cardH, 48);
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.06)';
    ctx.lineWidth = 2;
    ctx.stroke();

    const leftX = cardX + innerPad;
    let y = cardY + innerPad;

    // Header tag + optional favorite heart
    ctx.font = `700 24px ${mono}`;
    ctx.fillStyle = cfg.muted;
    ctx.textBaseline = 'top';
    ctx.fillText(getCardLabel(kind).toUpperCase(), leftX, y + 4);
    if (p.favorite) {
      ctx.font = `700 32px -apple-system, BlinkMacSystemFont, sans-serif`;
      ctx.fillStyle = '#F43F7A';
      ctx.textAlign = 'right';
      ctx.fillText('♥', leftX + contentW, y - 2);
      ctx.textAlign = 'left';
    }
    y += 34 + 26;

    // Hero photo with cover crop & rounded corners
    ctx.save();
    drawRoundedRectPath(ctx, leftX, y, photoW, photoH, 34);
    ctx.clip();
    if (img && img.width > 0 && img.height > 0) {
      const imgRatio = img.width / img.height;
      const boxRatio = photoW / photoH;
      let sx = 0, sy = 0, sw = img.width, sh = img.height;
      if (imgRatio > boxRatio) {
        sw = img.height * boxRatio;
        sx = (img.width - sw) / 2;
      } else {
        sh = img.width / boxRatio;
        sy = (img.height - sh) / 2;
      }
      ctx.drawImage(img, sx, sy, sw, sh, leftX, y, photoW, photoH);
    } else {
      ctx.fillStyle = cfg.chip;
      ctx.fillRect(leftX, y, photoW, photoH);
      ctx.font = `700 140px ${mono}`;
      ctx.fillStyle = cfg.muted;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText((p.name || '?').slice(0, 1).toUpperCase(), leftX + photoW / 2, y + photoH / 2);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
    }
    ctx.restore();

    drawRoundedRectPath(ctx, leftX, y, photoW, photoH, 34);
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.06)';
    ctx.lineWidth = 2;
    ctx.stroke();
    y += photoH + 40;

    // Name
    ctx.font = `700 46px ${mono}`;
    ctx.fillStyle = cfg.ink;
    nameLines.forEach((line) => {
      ctx.fillText(line, leftX, y);
      y += 56;
    });

    // Primary accent meta (price / artist)
    if (primaryLines.length > 0) {
      y += 14;
      ctx.font = `700 32px ${mono}`;
      ctx.fillStyle = cfg.accent;
      primaryLines.forEach((line) => {
        ctx.fillText(line, leftX, y);
        y += 42;
      });
    }

    // Secondary muted meta (address / platform / album)
    if (secondaryLines.length > 0) {
      y += 12;
      ctx.font = `400 28px ${mono}`;
      ctx.fillStyle = cfg.muted;
      secondaryLines.forEach((line) => {
        ctx.fillText(line, leftX, y);
        y += 38;
      });
    }

    // Category pills
    if (pillRows.length > 0) {
      y += 26;
      ctx.font = `700 25px ${mono}`;
      pillRows.forEach((row) => {
        let px = leftX;
        row.forEach((pill) => {
          drawRoundedRectPath(ctx, px, y, pill.w, pillH, 24);
          ctx.fillStyle = cfg.chip;
          ctx.fill();
          ctx.fillStyle = cfg.ink;
          ctx.textBaseline = 'middle';
          ctx.fillText(pill.label, px + 20, y + pillH / 2 + 1);
          ctx.textBaseline = 'top';
          px += pill.w + pillGapX;
        });
        y += pillH + pillGapY;
      });
      y -= pillGapY;
    }

    // Note block
    if (noteLines.length > 0) {
      y += 32;
      ctx.fillStyle = cfg.lineColor;
      ctx.fillRect(leftX, y, contentW, 2);
      y += 24;
      ctx.font = `400 29px ${mono}`;
      ctx.fillStyle = cfg.ink;
      noteLines.forEach((line) => {
        ctx.fillText(line, leftX, y);
        y += 42;
      });
    }

    // Footer watermark
    y += 44;
    ctx.font = `400 22px ${mono}`;
    ctx.fillStyle = cfg.muted;
    ctx.textAlign = 'right';
    ctx.fillText("Lam's Widgets", leftX + contentW, y);
    ctx.textAlign = 'left';

    const dataUrl = canvas.toDataURL('image/png');
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
    return { dataUrl, blob };
  }

  async function openShareCardPopup() {
    const ctx = state.activeDetailCtx;
    if (!ctx) return;
    const p = (state.places[ctx.kind] || []).find((x) => x.id === ctx.id);
    if (!p) return;

    const cfg = PLACE_THEMES[ctx.kind];
    showToast('Đang tạo thẻ ảnh...');

    try {
      const { dataUrl, blob } = await generatePlaceShareCard(ctx.kind, p, ctx.activeIdx || 0);
      const filename = buildPhotoFileName(p.name || 'lams-card', 'png');

      els.shareCard.style.background = cfg.sheetBg;
      els.shareCard.style.color = cfg.ink;
      els.shareCard.innerHTML = `
        <div class="share-preview-frame">
          <img class="share-preview-img" src="${dataUrl}" alt="${escapeHtml(p.name)}" />
        </div>
        <div class="share-actions">
          <button type="button" id="shareCloseBtn" class="share-btn" style="background:${cfg.chip};color:${cfg.ink};">đóng</button>
          <button type="button" id="shareSendBtn" class="share-btn" style="background:${cfg.btnGrad};color:#FFFFFF;">
            ${ICON_PLANE}
            <span>chia sẻ</span>
          </button>
        </div>
      `;

      document.getElementById('shareCloseBtn').addEventListener('click', closeSharePopup);
      document.getElementById('shareSendBtn').addEventListener('click', async () => {
        if (blob && typeof File !== 'undefined' && navigator.share && navigator.canShare) {
          try {
            const file = new File([blob], filename, { type: 'image/png' });
            if (navigator.canShare({ files: [file] })) {
              await navigator.share({ files: [file] });
              return;
            }
          } catch (err) {
            if (err && err.name === 'AbortError') return;
          }
        }
        const a = document.createElement('a');
        a.href = dataUrl;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        showToast('Đã lưu ảnh thẻ');
      });

      openFixedLayer(els.shareOverlay);
    } catch {
      showToast('Không tạo được ảnh chia sẻ');
    }
  }

  function closeSharePopup() {
    if (!els.shareOverlay) return;
    closeFixedLayer(els.shareOverlay, 380);
  }

  /* ==================== PHOTO SAVE TO LIBRARY & AUTO-SAVE CAMERA ENGINE ==================== */
  function isIOSPlatform() {
    return /iPad|iPhone|iPod/.test(navigator.userAgent) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  }

  function sanitizeShareSlug(rawName, fallback = 'lams-photo') {
    const clean = String(rawName || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/gi, 'd')
      .replace(/[^a-zA-Z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .toLowerCase();
    return clean || fallback;
  }

  function buildPhotoFileName(prefix = 'lams-photo', ext = 'jpg') {
    const d = new Date();
    const safePrefix = sanitizeShareSlug(prefix, 'lams-photo');
    const timePart = `${pad2(d.getHours())}h${pad2(d.getMinutes())}`;
    const datePart = `${pad2(d.getDate())}-${pad2(d.getMonth() + 1)}-${d.getFullYear()}`;
    return `${safePrefix}-${timePart}-${datePart}.${ext}`;
  }

  function extFromMimeType(mime) {
    const m = String(mime || '').toLowerCase();
    if (m.includes('png')) return 'png';
    if (m.includes('webp')) return 'webp';
    if (m.includes('heic')) return 'heic';
    if (m.includes('heif')) return 'heif';
    return 'jpg';
  }

  function dataUrlToImageFile(dataUrl, prefix = 'lams-photo') {
    if (!dataUrl || typeof dataUrl !== 'string' || !dataUrl.startsWith('data:image/')) return null;
    try {
      const commaIdx = dataUrl.indexOf(',');
      if (commaIdx === -1) return null;
      const meta = dataUrl.slice(0, commaIdx);
      const b64 = dataUrl.slice(commaIdx + 1);
      const mimeMatch = /^data:(image\/[a-zA-Z0-9.+-]+);base64$/i.exec(meta);
      const mime = mimeMatch ? mimeMatch[1].toLowerCase() : 'image/jpeg';
      const bin = atob(b64);
      const len = bin.length;
      const bytes = new Uint8Array(len);
      for (let i = 0; i < len; i++) {
        bytes[i] = bin.charCodeAt(i);
      }
      const ext = extFromMimeType(mime);
      return new File([bytes], buildPhotoFileName(prefix, ext), { type: mime });
    } catch {
      return null;
    }
  }

  function normalizeCameraFileForShare(rawFile, fallbackDataUrl = null) {
    if (rawFile && typeof File !== 'undefined' && (rawFile instanceof File || rawFile instanceof Blob) && rawFile.size > 0) {
      const mime = (rawFile.type && rawFile.type.startsWith('image/')) ? rawFile.type : 'image/jpeg';
      const ext = extFromMimeType(mime);
      try {
        const wrapped = new File([rawFile], buildPhotoFileName('lams-camera', ext), { type: mime });
        if (!isIOSPlatform() || !navigator.canShare || navigator.canShare({ files: [wrapped] })) {
          return wrapped;
        }
      } catch {}
    }
    if (fallbackDataUrl) {
      return dataUrlToImageFile(fallbackDataUrl, 'lams-camera');
    }
    return null;
  }

  function tryExtractFileFromLoadedImgEl(imgEl, prefix = 'lams-photo') {
    if (!imgEl || imgEl.tagName !== 'IMG' || !imgEl.complete || !imgEl.naturalWidth || !imgEl.naturalHeight) {
      return null;
    }
    try {
      const maxEdge = 1600;
      const scale = Math.min(1, maxEdge / Math.max(imgEl.naturalWidth, imgEl.naturalHeight));
      const w = Math.max(1, Math.round(imgEl.naturalWidth * scale));
      const h = Math.max(1, Math.round(imgEl.naturalHeight * scale));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(imgEl, 0, 0, w, h);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
      return dataUrlToImageFile(dataUrl, prefix);
    } catch {
      return null;
    }
  }

  async function prepareImageFileFromSrcAsync(src, imgEl = null, prefix = 'lams-photo') {
    if (!src) return null;
    if (String(src).startsWith('data:image/')) {
      return dataUrlToImageFile(src, prefix);
    }
    const fromDomImg = tryExtractFileFromLoadedImgEl(imgEl, prefix);
    if (fromDomImg) return fromDomImg;

    try {
      const res = await fetch(src, { mode: 'cors' });
      if (res.ok) {
        const blob = await res.blob();
        if (blob && blob.size > 0) {
          const mime = (blob.type && blob.type.startsWith('image/')) ? blob.type : 'image/jpeg';
          return new File([blob], buildPhotoFileName(prefix, extFromMimeType(mime)), { type: mime });
        }
      }
    } catch {}

    try {
      const convertedDataUrl = await compressImageUrl(src, 1400, 0.92);
      if (convertedDataUrl && String(convertedDataUrl).startsWith('data:image/')) {
        return dataUrlToImageFile(convertedDataUrl, prefix);
      }
    } catch {}
    return null;
  }

  function triggerSaveImageFileToDevice(file, fallbackSrc = '', { isAutoCamera = false } = {}) {
    if (!file) {
      if (fallbackSrc) openPhotoSaveMenuPopup(fallbackSrc, null);
      return;
    }

    // On iOS (Safari & Standalone Home Screen PWA), pass ONLY `{ files: [file] }` (omit title/text/url)
    // so Apple's native media sheet shows "Lưu hình ảnh" ("Save Image") directly into Photos / Camera Roll,
    // without ever triggering the standalone PWA `<a download>` blob navigation trap!
    if (isIOSPlatform()) {
      if (navigator.share && navigator.canShare) {
        try {
          const sharePayload = { files: [file] };
          if (navigator.canShare(sharePayload)) {
            navigator.share(sharePayload).catch((err) => {
              if (err && err.name === 'NotAllowedError' && fallbackSrc) {
                openPhotoSaveMenuPopup(fallbackSrc, null, file);
              }
            });
            return;
          }
        } catch {}
      }
      if (fallbackSrc) {
        openPhotoSaveMenuPopup(fallbackSrc, null, file);
      }
      return;
    }

    // Desktop / Android: silent automatic direct download
    try {
      const blobUrl = URL.createObjectURL(file);
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = file.name || buildPhotoFileName(isAutoCamera ? 'lams-camera' : 'lams-photo', 'jpg');
      a.rel = 'noopener';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(blobUrl), 10000);
      showToast(isAutoCamera ? 'Đã tự động lưu ảnh về máy' : 'Đã lưu ảnh về máy');
    } catch {
      if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
        navigator.share({ files: [file] }).catch(() => {});
      }
    }
  }

  let activePhotoSaveCtx = null;

  function closePhotoSaveMenuPopup() {
    activePhotoSaveCtx = null;
    if (!els.photoSaveMenuOverlay) return;
    closeFixedLayer(els.photoSaveMenuOverlay, 240);
  }

  function openPhotoSaveMenuPopup(src, imgEl = null, prebuiltFile = null) {
    if (!src || !els.photoSaveMenuOverlay || !els.photoSaveMenuCard) return;

    const namePrefix = (imgEl && imgEl.alt && imgEl.alt.trim()) ? imgEl.alt.trim() : 'lams-photo';
    const syncFile = prebuiltFile ||
      (String(src).startsWith('data:image/') ? dataUrlToImageFile(src, namePrefix) : tryExtractFileFromLoadedImgEl(imgEl, namePrefix));

    const ctx = {
      src,
      readyFile: syncFile || null,
      loadingPromise: null
    };
    activePhotoSaveCtx = ctx;

    if (!ctx.readyFile) {
      ctx.loadingPromise = prepareImageFileFromSrcAsync(src, imgEl, namePrefix).then((f) => {
        if (activePhotoSaveCtx === ctx && f) {
          ctx.readyFile = f;
        }
        return f;
      });
    }

    els.photoSaveMenuCard.innerHTML = `
      <div class="photo-save-preview-row">
        <div class="photo-save-thumb">
          <img src="${escapeHtml(src)}" alt="" />
        </div>
        <div class="photo-save-meta">
          <div class="photo-save-title">${escapeHtml(tr('Tùy chọn ảnh'))}</div>
        </div>
      </div>
      <div class="photo-save-btns">
        <button type="button" id="btnConfirmSavePhotoLib" class="photo-save-action-btn is-primary">
          ${ICON_DOWNLOAD_PHOTO}
          <span>${escapeHtml(tr('Lưu về thư viện ảnh'))}</span>
        </button>
        <button type="button" id="btnCancelSavePhotoLib" class="photo-save-action-btn is-cancel">${escapeHtml(tr('Hủy'))}</button>
      </div>
    `;

    document.getElementById('btnCancelSavePhotoLib')?.addEventListener('click', closePhotoSaveMenuPopup);
    document.getElementById('btnConfirmSavePhotoLib')?.addEventListener('click', async () => {
      const cur = activePhotoSaveCtx;
      if (!cur) { closePhotoSaveMenuPopup(); return; }

      // Fast synchronous path (preserves 100% of iOS transient user activation!)
      if (cur.readyFile) {
        const fileToSave = cur.readyFile;
        closePhotoSaveMenuPopup();
        triggerSaveImageFileToDevice(fileToSave, cur.src, { isAutoCamera: false });
        return;
      }

      showToast('Đang chuẩn bị ảnh...');
      const fetched = cur.loadingPromise ? await cur.loadingPromise : await prepareImageFileFromSrcAsync(cur.src, imgEl, 'lams-photo');
      if (fetched) {
        cur.readyFile = fetched;
        if (!isIOSPlatform()) {
          closePhotoSaveMenuPopup();
          triggerSaveImageFileToDevice(fetched, cur.src, { isAutoCamera: false });
        } else {
          // File is now cached synchronously on `cur.readyFile`; try share immediately, or let user tap once more if activation expired
          try {
            if (navigator.share && navigator.canShare && navigator.canShare({ files: [fetched] })) {
              await navigator.share({ files: [fetched] });
              closePhotoSaveMenuPopup();
              return;
            }
          } catch (err) {
            if (err && err.name === 'AbortError') {
              closePhotoSaveMenuPopup();
              return;
            }
            showToast('Ảnh đã sẵn sàng — bấm Lưu về thư viện ảnh thêm 1 lần');
            return;
          }
        }
      } else {
        closePhotoSaveMenuPopup();
        showToast('Không tải được tệp ảnh này');
      }
    });

    openFixedLayer(els.photoSaveMenuOverlay);
  }

  /* ==================== FULL-SCREEN PHOTO LIGHTBOX ==================== */
  let fullPhotoCtx = null;

  function renderFullPhotoView() {
    if (!fullPhotoCtx || !els.photoFullImg) return;
    const { photos, index } = fullPhotoCtx;
    const src = photos[index];
    if (!src) return;
    els.photoFullImg.classList.remove('is-zoomed');
    els.photoFullImg.src = src;
    fullPhotoCtx.readyFile = String(src).startsWith('data:image/') ? dataUrlToImageFile(src, 'lams-photo') : null;
    if (!fullPhotoCtx.readyFile) {
      const targetIdx = index;
      prepareImageFileFromSrcAsync(src, null, 'lams-photo').then((f) => {
        if (fullPhotoCtx && fullPhotoCtx.index === targetIdx && f) {
          fullPhotoCtx.readyFile = f;
        }
      });
    }
    if (els.photoFullCounter) {
      els.photoFullCounter.textContent = photos.length > 1 ? `${index + 1} / ${photos.length}` : '';
    }
    if (els.photoFullStrip) {
      if (photos.length <= 1) {
        els.photoFullStrip.innerHTML = '';
      } else {
        els.photoFullStrip.innerHTML = photos.map((p, i) => `
          <button type="button" class="photo-full-thumb ${i === index ? 'is-active' : ''}" data-pf-idx="${i}">
            <img src="${p}" alt="ảnh ${i + 1}" />
          </button>
        `).join('');
        els.photoFullStrip.querySelectorAll('[data-pf-idx]').forEach((btn) => {
          btn.addEventListener('click', (e) => {
            e.stopPropagation();
            fullPhotoCtx.index = parseInt(btn.dataset.pfIdx, 10);
            renderFullPhotoView();
          });
        });
      }
    }
  }

  function openFullScreenPhotoViewer(photos, startIdx = 0) {
    if (!els.photoFullOverlay || !Array.isArray(photos) || photos.length === 0) return;
    fullPhotoCtx = {
      photos: [...photos],
      index: Math.max(0, Math.min(startIdx, photos.length - 1))
    };
    renderFullPhotoView();
    openFixedLayer(els.photoFullOverlay);
  }

  function closeFullScreenPhotoViewer() {
    if (!els.photoFullOverlay) return;
    fullPhotoCtx = null;
    if (els.photoFullImg) els.photoFullImg.classList.remove('is-zoomed');
    closeFixedLayer(els.photoFullOverlay, 240);
  }

  /* ==================== INTERACTIVE IMAGE CROPPER (PAN + PINCH/SLIDER ZOOM + ASPECT RATIOS) ==================== */
  let cropSession = null;

  function openImageCropper(src, defaultRatio = '4:5', opts = {}) {
    if (!els.cropOverlay || !els.cropStage || !els.cropFrame || !els.cropImg) {
      return Promise.resolve({ dataUrl: src, cropped: false });
    }
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        const natW = img.naturalWidth || img.width || 1;
        const natH = img.naturalHeight || img.height || 1;

        const ratioDefs = [
          { id: '4:5', label: '4:5', val: 4 / 5 },
          { id: '1:1', label: '1:1', val: 1 },
          { id: '3:4', label: '3:4', val: 3 / 4 },
          { id: '16:9', label: '16:9', val: 16 / 9 },
          { id: 'orig', label: 'Gốc', val: natW / natH }
        ];

        const session = {
          src,
          img,
          natW,
          natH,
          isFromCamera: Boolean(opts && opts.isFromCamera),
          originalCameraFile: (opts && opts.originalCameraFile) || null,
          ratioId: ratioDefs.some((r) => r.id === defaultRatio) ? defaultRatio : '4:5',
          ratioDefs,
          frameW: 260,
          frameH: 260,
          baseScale: 1,
          zoom: 1,
          panX: 0,
          panY: 0,
          resolve
        };
        cropSession = session;

        els.cropImg.src = src;
        if (els.btnCropOriginal) els.btnCropOriginal.textContent = tr('giữ nguyên');

        function renderRatioPills() {
          if (!els.cropRatios) return;
          els.cropRatios.innerHTML = session.ratioDefs.map((r) => `
            <button type="button" class="crop-ratio-pill ${session.ratioId === r.id ? 'is-active' : ''}" data-crop-ratio="${r.id}">${escapeHtml(tr(r.label))}</button>
          `).join('');
          els.cropRatios.querySelectorAll('[data-crop-ratio]').forEach((btn) => {
            btn.addEventListener('click', () => {
              session.ratioId = btn.dataset.cropRatio;
              session.zoom = 1;
              session.panX = 0;
              session.panY = 0;
              if (els.cropZoomSlider) els.cropZoomSlider.value = '1';
              renderRatioPills();
              layoutCropFrame();
            });
          });
        }

        function clampCropPan() {
          const dispW = session.natW * session.baseScale * session.zoom;
          const dispH = session.natH * session.baseScale * session.zoom;
          const maxX = Math.max(0, (dispW - session.frameW) / 2);
          const maxY = Math.max(0, (dispH - session.frameH) / 2);
          session.panX = Math.max(-maxX, Math.min(maxX, session.panX));
          session.panY = Math.max(-maxY, Math.min(maxY, session.panY));
        }

        function applyCropTransform() {
          clampCropPan();
          els.cropImg.style.transform = `translate3d(${session.panX}px, ${session.panY}px, 0) scale(${session.zoom})`;
          if (els.cropZoomSlider) els.cropZoomSlider.value = String(session.zoom.toFixed(2));
        }

        function layoutCropFrame() {
          const stRect = els.cropStage.getBoundingClientRect();
          const availW = Math.max(180, Math.min(stRect.width - 44, 380));
          const availH = Math.max(180, stRect.height - 44);
          const def = session.ratioDefs.find((r) => r.id === session.ratioId) || session.ratioDefs[0];
          const aspect = Math.max(0.4, Math.min(2.4, def.val || 1));

          let fw = availW;
          let fh = fw / aspect;
          if (fh > availH) {
            fh = availH;
            fw = fh * aspect;
          }
          session.frameW = Math.round(fw);
          session.frameH = Math.round(fh);
          session.baseScale = Math.max(session.frameW / session.natW, session.frameH / session.natH);

          els.cropFrame.style.width = `${session.frameW}px`;
          els.cropFrame.style.height = `${session.frameH}px`;
          els.cropImg.style.width = `${session.natW * session.baseScale}px`;
          els.cropImg.style.height = `${session.natH * session.baseScale}px`;
          applyCropTransform();
        }

        session.applyCropTransform = applyCropTransform;
        session.layoutCropFrame = layoutCropFrame;

        renderRatioPills();
        openFixedLayer(els.cropOverlay);
        requestAnimationFrame(() => layoutCropFrame());
      };
      img.onerror = () => resolve({ dataUrl: src, cropped: false });
      if (/^https?:\/\//i.test(src)) img.crossOrigin = 'anonymous';
      img.src = src;
    });
  }

  function finishImageCropper(result) {
    const s = cropSession;
    cropSession = null;
    if (els.cropOverlay) closeFixedLayer(els.cropOverlay, 240);
    if (s && typeof s.resolve === 'function') s.resolve(result);
  }

  function exportCroppedImage() {
    if (!cropSession) return;
    const s = cropSession;
    const scale = s.baseScale * s.zoom;
    const dispW = s.natW * scale;
    const dispH = s.natH * scale;
    const leftDisp = (dispW - s.frameW) / 2 - s.panX;
    const topDisp = (dispH - s.frameH) / 2 - s.panY;

    const srcX = Math.max(0, Math.min(s.natW - 1, leftDisp / scale));
    const srcY = Math.max(0, Math.min(s.natH - 1, topDisp / scale));
    const srcW = Math.max(1, Math.min(s.natW - srcX, s.frameW / scale));
    const srcH = Math.max(1, Math.min(s.natH - srcY, s.frameH / scale));

    const maxEdge = 1200;
    const outScale = Math.min(1, maxEdge / Math.max(srcW, srcH));
    const outW = Math.max(1, Math.round(srcW * outScale));
    const outH = Math.max(1, Math.round(srcH * outScale));

    const canvas = document.createElement('canvas');
    canvas.width = outW;
    canvas.height = outH;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(s.img, srcX, srcY, srcW, srcH, 0, 0, outW, outH);
    let finalDataUrl = s.src;
    try {
      finalDataUrl = canvas.toDataURL('image/jpeg', 0.86);
      finishImageCropper({ dataUrl: finalDataUrl, cropped: true });
    } catch {
      finishImageCropper({ dataUrl: s.src, cropped: false });
    }
    if (s.isFromCamera) {
      const camFile = normalizeCameraFileForShare(s.originalCameraFile, finalDataUrl);
      if (camFile) triggerSaveImageFileToDevice(camFile, finalDataUrl, { isAutoCamera: true });
    }
  }

  /* --- Place / Movie / Music Detail Modal --- */
  function openPlaceDetail(kind, id) {
    const p = (state.places[kind] || []).find((x) => x.id === id);
    if (!p) return;
    const cfg = PLACE_THEMES[kind];
    const sqClass = cfg.isSquare ? 'is-square' : '';
    let activeIdx = p.thumbIndex || 0;
    state.activeModalType = 'detail';
    state.activeDetailCtx = { kind, id, activeIdx };

    if (els.btnDetailFav) {
      els.btnDetailFav.classList.toggle('is-favorited', Boolean(p.favorite));
      els.btnDetailFav.classList.remove('is-popping');
    }

    function renderDetail() {
      if (state.activeDetailCtx && state.activeDetailCtx.id === p.id) {
        state.activeDetailCtx.activeIdx = activeIdx;
      }
      const photos = Array.isArray(p.photos) ? p.photos : [];
      const curPhoto = photos[activeIdx] || null;
      const cats = getPlaceCategories(p);
      const displayCats = cats.length > 0 ? cats : [UNKNOW_CAT];

      els.modalBody.innerHTML = `
        <div class="detail-wrap">
          <div id="detailPhotoHero" class="detail-photo-hero ${sqClass} ${curPhoto ? 'is-zoomable' : ''}">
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
                <button type="button" class="detail-strip-item ${sqClass} ${i === activeIdx ? 'is-active' : ''}" data-photo-idx="${i}">
                  <img src="${src}" alt="ảnh ${i + 1}" />
                </button>
              `).join('')}
            </div>
          ` : ''}

          <div class="detail-info-card">
            <div class="detail-head-row">
              <span class="detail-name">${escapeHtml(p.name)}</span>
              ${p.price ? `<span class="detail-price" style="color:${cfg.accent};">${escapeHtml(formatPlacePriceDisplay(kind, p.price))}</span>` : ''}
            </div>
            ${kind === 'remember' ? '' : `
              <div class="detail-cat-list">
                ${displayCats.map((c) => `<span class="detail-cat-badge" style="background:${cfg.chip};color:${cfg.ink};">${escapeHtml(c)}</span>`).join('')}
              </div>
              ${p.address ? `<div class="detail-addr">${escapeHtml(p.address)}</div>` : ''}
            `}
            ${p.note ? `<div class="detail-note">${escapeHtml(p.note)}</div>` : ''}
          </div>

          <div class="detail-actions">
            <button type="button" id="editPlaceBtn" class="detail-btn" style="background:${cfg.chip};color:${cfg.ink};">Sửa</button>
            <button type="button" id="delPlaceBtn" class="detail-btn detail-btn-del">Xóa</button>
          </div>
        </div>
      `;

      const heroBox = document.getElementById('detailPhotoHero');
      if (heroBox && curPhoto) {
        heroBox.addEventListener('click', (e) => {
          if (e.target.closest('#setThumbBtn')) return;
          openFullScreenPhotoViewer(photos, activeIdx);
        });
      }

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
        openSheet(`place-${kind}`, p);
      });

      document.getElementById('delPlaceBtn').addEventListener('click', () => {
        state.places[kind] = state.places[kind].filter((x) => x.id !== p.id);
        state.placeTrash[kind].unshift({ ...p, deletedAt: new Date().toISOString() });
        savePlaces(kind);
        savePlaceTrash(kind);
        closeModal();
        renderPlaces(kind);
        showToast('Đã chuyển vào đã xóa gần đây');
      });
    }

    renderDetail();
    showModal(cfg.title, kind, { showDetailTools: true });
  }

  /* ==================== CONCENTRIC ORBIT SPINNER (SURPRISE ME + MULTI-CATEGORY FILTER) ==================== */
  function getOrbitFilteredPlaces(kind) {
    const all = state.places[kind] || [];
    if (!state.orbitSelectedCats || state.orbitSelectedCats.length === 0) return all;
    return all.filter((p) => {
      if (p.favorite && state.orbitSelectedCats.includes(FAVORITE_CAT)) return true;
      const cats = getPlaceCategories(p);
      if (cats.length === 0) return state.orbitSelectedCats.includes(UNKNOW_CAT);
      return cats.some((c) => state.orbitSelectedCats.includes(c));
    });
  }

  function renderOrbitRings(kind) {
    const cfg = PLACE_THEMES[kind];
    const items = getOrbitFilteredPlaces(kind);
    const names = (items.length > 0 ? items : state.places[kind]).map((p) => p.name.toUpperCase());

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
  }

  function getOrbitTriggerLabel() {
    if (!state.orbitSelectedCats || state.orbitSelectedCats.length === 0) return 'Tất cả';
    if (state.orbitSelectedCats.length <= 2) return state.orbitSelectedCats.join(', ');
    return `${state.orbitSelectedCats.slice(0, 2).join(', ')} +${state.orbitSelectedCats.length - 2}`;
  }

  function renderOrbitCatBar(kind) {
    if (!els.orbitCatBar) return;
    const all = state.places[kind] || [];
    const presentCats = [];
    let hasUnknow = false;

    if (all.some((p) => Boolean(p.favorite))) {
      presentCats.push(FAVORITE_CAT);
    }

    state.placeCats[kind].forEach((c) => {
      if (all.some((p) => getPlaceCategories(p).includes(c))) presentCats.push(c);
    });
    all.forEach((p) => {
      const cats = getPlaceCategories(p);
      if (cats.length === 0) {
        hasUnknow = true;
      } else {
        cats.forEach((c) => {
          if (!presentCats.includes(c)) presentCats.push(c);
        });
      }
    });
    if (hasUnknow && !presentCats.includes(UNKNOW_CAT)) {
      presentCats.push(UNKNOW_CAT);
    }

    const isAll = state.orbitSelectedCats.length === 0;
    const labelText = getOrbitTriggerLabel();
    const chevronUpSvg = `<svg class="orbit-cat-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 15l6-6 6 6"/></svg>`;

    els.orbitCatBar.classList.toggle('is-open', state.isOrbitCatMenuOpen);
    els.orbitCatBar.innerHTML = `
      <div class="orbit-cat-menu" role="listbox" aria-multiselectable="true">
        <button type="button" class="orbit-cat-option ${isAll ? 'is-selected' : ''}" data-orbit-cat="__all__">
          <span>Tất cả</span>
          <span class="orbit-cat-check">✓</span>
        </button>
        ${presentCats.length > 0 ? `<div class="orbit-cat-sep"></div>` : ''}
        ${presentCats.map((c) => `
          <button type="button" class="orbit-cat-option ${state.orbitSelectedCats.includes(c) ? 'is-selected' : ''}" data-orbit-cat="${escapeHtml(c)}">
            <span>${escapeHtml(c)}</span>
            <span class="orbit-cat-check">✓</span>
          </button>
        `).join('')}
      </div>
      <button type="button" id="orbitCatTrigger" class="orbit-cat-trigger" aria-expanded="${state.isOrbitCatMenuOpen ? 'true' : 'false'}">
        <span class="orbit-cat-trigger-label">${escapeHtml(labelText)}</span>
        ${chevronUpSvg}
      </button>
    `;

    const triggerBtn = document.getElementById('orbitCatTrigger');
    if (triggerBtn) {
      triggerBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (state.isOrbitSpinning) return;
        state.isOrbitCatMenuOpen = !state.isOrbitCatMenuOpen;
        els.orbitCatBar.classList.toggle('is-open', state.isOrbitCatMenuOpen);
        triggerBtn.setAttribute('aria-expanded', state.isOrbitCatMenuOpen ? 'true' : 'false');
      });
    }

    els.orbitCatBar.querySelectorAll('.orbit-cat-option').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (state.isOrbitSpinning) return;
        const val = btn.dataset.orbitCat;
        if (val === '__all__') {
          state.orbitSelectedCats = [];
        } else {
          if (state.orbitSelectedCats.includes(val)) {
            state.orbitSelectedCats = state.orbitSelectedCats.filter((x) => x !== val);
          } else {
            state.orbitSelectedCats = [...state.orbitSelectedCats, val];
          }
        }
        renderOrbitCatBar(kind);
        renderOrbitRings(kind);
      });
    });
  }

  function openOrbitSpinner(kind) {
    const cfg = PLACE_THEMES[kind];
    const items = state.places[kind] || [];
    if (items.length === 0) {
      showToast(cfg.emptyOrbitToast);
      return;
    }

    state.orbitKind = kind;
    state.orbitSelectedCats = [];
    state.isOrbitCatMenuOpen = false;
    state.isOrbitSpinning = false;
    els.orbitView.classList.remove('is-drink-orbit', 'is-watch-orbit', 'is-listen-orbit');
    if (cfg.orbitClass) els.orbitView.classList.add(cfg.orbitClass);

    setIosStatusBarColor(cfg.bg, true);

    renderOrbitCatBar(kind);
    renderOrbitRings(kind);

    openFixedLayer(els.orbitView);
  }

  function closeOrbitSpinner() {
    state.isOrbitCatMenuOpen = false;
    if (els.orbitCatBar) els.orbitCatBar.classList.remove('is-open');
    closeWinnerPopup();
    closeFixedLayer(els.orbitView, 400, () => {
      if (!els.orbitView.classList.contains('is-open') && !state.isOverviewOpen && !state.isDeckCardsOpen && !els.modalView.classList.contains('is-open')) {
        resyncActiveCardStatusBar(true);
      }
    });
    resyncActiveCardStatusBar(true);
  }

  function spinOrbit() {
    const kind = state.orbitKind;
    const items = getOrbitFilteredPlaces(kind);
    if (state.isOrbitSpinning || items.length === 0) return;
    if (state.isOrbitCatMenuOpen) {
      state.isOrbitCatMenuOpen = false;
      if (els.orbitCatBar) els.orbitCatBar.classList.remove('is-open');
    }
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
        <div class="winner-photo ${cfg.isSquare ? 'is-square' : ''}">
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
      closeFixedLayer(els.orbitView, 260);
      openPlaceDetail(kind, place.id);
    });
    document.getElementById('winnerCloseBtn').addEventListener('click', closeWinnerPopup);
    document.getElementById('winnerRespinBtn').addEventListener('click', () => {
      closeWinnerPopup();
      setTimeout(spinOrbit, 160);
    });

    openFixedLayer(els.winnerOverlay);
  }

  function closeWinnerPopup() {
    closeFixedLayer(els.winnerOverlay, 380);
  }

  /* --- Budget Monthly Stats --- */
  function getAvailableBudgetMonths() {
    const set = new Set(state.budgetItems.map((it) => it.monthKey));
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }

  function openBudgetStats() {
    state.activeModalType = 'budget-stats';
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

    const scopedTodos = state.todoItems.filter((item) => matchesTodoScope(item, state.todoScope));
    if (scopedTodos.length === 0) {
      els.modalBody.innerHTML = `${tabsHtml}<div class="stats-empty">chưa có dữ liệu</div>`;
      bindTodoStatsRangeTabs();
      return;
    }

    const todayKey = getTodayKey();
    const buckets = new Map();
    scopedTodos.forEach((item) => {
      const dk = item.dateKey || todayKey;
      if (dk > todayKey) return;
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
      if (!item.done || !matchesTodoScope(item, state.todoScope)) return;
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

  /* --- To-do Plan Calendar (Day / Month Zoom + Pre-Schedule) --- */
  function openTodoPlan() {
    const now = new Date();
    state.planYear = now.getFullYear();
    state.planMonth = now.getMonth();
    state.planSelectedDate = getTodayKey();
    state.planViewMode = 'days';
    state.activeModalType = 'plan';
    renderTodoPlanBody();
    showModal('to-plan', 'todo');
  }

  function renderTodoPlanBody() {
    const todayKey = getTodayKey();
    const tomorrowKey = getTomorrowKey();
    const y = state.planYear;
    const m = state.planMonth; // 0-11
    const selKey = state.planSelectedDate;

    // Collect count of todos per dateKey and per YYYY-MM (scoped to active view)
    const dayCounts = new Map();
    const monthCounts = new Map();
    state.todoItems.forEach((t) => {
      if (!matchesTodoScope(t, state.todoScope)) return;
      const dk = t.dateKey || todayKey;
      dayCounts.set(dk, (dayCounts.get(dk) || 0) + 1);
      const mk = dk.slice(0, 7);
      monthCounts.set(mk, (monthCounts.get(mk) || 0) + 1);
    });

    let calendarStageHtml = '';
    let headerLabel = '';

    if (state.planViewMode === 'days') {
      headerLabel = `Tháng ${m + 1} · ${y}`;
      const firstDay = new Date(y, m, 1);
      const daysInMonth = new Date(y, m + 1, 0).getDate();
      // Monday-first offset: Mon=0 ... Sun=6
      const leadBlanks = (firstDay.getDay() + 6) % 7;

      const cells = [];
      for (let b = 0; b < leadBlanks; b++) {
        cells.push(`<div class="plan-day-cell is-empty"></div>`);
      }
      for (let d = 1; d <= daysInMonth; d++) {
        const dk = `${y}-${pad2(m + 1)}-${pad2(d)}`;
        const isToday = dk === todayKey;
        const isSel = dk === selKey;
        const hasItems = (dayCounts.get(dk) || 0) > 0;
        cells.push(`
          <button type="button" class="plan-day-cell ${isToday ? 'is-today' : ''} ${isSel ? 'is-selected' : ''} ${hasItems ? 'has-items' : ''}" data-plan-day="${dk}">
            <span>${d}</span>
            <span class="plan-day-dot"></span>
          </button>
        `);
      }

      calendarStageHtml = `
        <div class="plan-stage">
          <div class="plan-weekdays">
            ${['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map((w) => `<div class="plan-weekday">${w}</div>`).join('')}
          </div>
          <div class="plan-days-grid">${cells.join('')}</div>
        </div>
      `;
    } else {
      headerLabel = `${y}`;
      const now = new Date();
      const tiles = [];
      for (let mo = 0; mo < 12; mo++) {
        const mk = `${y}-${pad2(mo + 1)}`;
        const cnt = monthCounts.get(mk) || 0;
        const isCur = (y === now.getFullYear() && mo === now.getMonth());
        const isActive = mo === m;
        tiles.push(`
          <button type="button" class="plan-month-tile ${isCur ? 'is-current-month' : ''} ${isActive ? 'is-active-month' : ''}" data-plan-month="${mo}">
            <span>Tháng ${mo + 1}</span>
            <span class="plan-month-sub">${cnt > 0 ? `${cnt} việc` : '—'}</span>
          </button>
        `);
      }
      calendarStageHtml = `
        <div class="plan-stage is-months">
          <div class="plan-months-grid">${tiles.join('')}</div>
        </div>
      `;
    }

    // Selected day's to-dos (+ daily preview for future dates)
    const showScopeTag = state.todoScope === 'all' || state.todoScope === 'overview';
    const savedForDay = state.todoItems
      .filter((t) => t.dateKey === selKey && matchesTodoScope(t, state.todoScope))
      .sort((a, b) => {
        if (a.done !== b.done) return a.done ? 1 : -1;
        if (!a.done) return compareActiveTodosWithPin(a, b);
        return (a.order ?? 0) - (b.order ?? 0);
      });

    const futureDailyPreviews = selKey > todayKey
      ? state.dailyTemplates.filter((tpl) => matchesTodoScope(tpl, state.todoScope) && !savedForDay.some((t) => t.dailyId === tpl.id))
      : [];

    const dayTag = selKey === todayKey ? 'hôm nay' : (selKey === tomorrowKey ? 'ngày mai' : '');

    const rowsHtml = [
      ...savedForDay.map((item) => {
        const itemScope = getTodoItemScope(item);
        const isPrior = Boolean(item.prior);
        const littles = Array.isArray(item.littles) ? item.littles : [];
        return `
        <div class="plan-todo-row ${item.done ? 'is-done' : ''} ${item.doing && !item.done ? 'is-doing' : ''}">
          ${isPrior ? `<span class="todo-prior-star" aria-hidden="true">${ICON_PENCIL_STAR}</span>` : ''}
          <button type="button" class="todo-check-btn" data-plan-check="${item.id}" aria-label="Hoàn thành">
            <span class="todo-check-box">${item.done ? ICON_CHECK : ''}</span>
          </button>
          <div class="plan-todo-info">
            <div class="plan-todo-text">${escapeHtml(item.text)}</div>
            ${(showScopeTag || item.time || item.dailyId) ? `
              <div class="todo-card-meta">
                ${showScopeTag ? `<span class="todo-scope-tag is-${itemScope}">${itemScope}</span>` : ''}
                ${item.time ? `<span class="todo-card-time">${escapeHtml(item.time)}</span>` : ''}
                ${item.dailyId ? `<span class="todo-daily-tag">daily</span>` : ''}
              </div>
            ` : ''}
            ${littles.length > 0 ? `
              <div class="todo-littles-list" style="margin-top:4px;">
                ${littles.map((s) => `
                  <div class="todo-little-row ${s.done ? 'is-done' : ''}">
                    <span class="todo-little-text">· ${escapeHtml(s.text)}</span>
                  </div>
                `).join('')}
              </div>
            ` : ''}
          </div>
          <button type="button" class="todo-edit-btn is-plan-edit" data-plan-edit="${item.id}" aria-label="Chỉnh sửa">${ICON_PENCIL}</button>
          <button type="button" class="plan-todo-del" data-plan-del="${item.id}">xóa</button>
        </div>
      `;
      }),
      ...futureDailyPreviews.map((tpl) => {
        const tplScope = getTodoItemScope(tpl);
        return `
        <div class="plan-todo-row is-daily-preview">
          <div class="plan-todo-info">
            <div class="plan-todo-text">${escapeHtml(tpl.text)}</div>
            <div class="todo-card-meta">
              ${showScopeTag ? `<span class="todo-scope-tag is-${tplScope}">${tplScope}</span>` : ''}
              ${tpl.time ? `<span class="todo-card-time">${escapeHtml(tpl.time)}</span>` : ''}
              <span class="todo-daily-tag">daily</span>
            </div>
          </div>
        </div>
      `;
      })
    ].join('');

    els.modalBody.innerHTML = `
      <div class="plan-wrap">
        <div class="plan-cal-box">
          <div class="plan-cal-head">
            <button type="button" id="planPrevBtn" class="plan-nav-btn" aria-label="Trước">‹</button>
            <button type="button" id="planZoomBtn" class="plan-zoom-btn">
              <span>${escapeHtml(headerLabel)}</span>
              <span class="plan-zoom-caret">${state.planViewMode === 'days' ? '▾' : '▴'}</span>
            </button>
            <button type="button" id="planNextBtn" class="plan-nav-btn" aria-label="Sau">›</button>
          </div>
          ${calendarStageHtml}
        </div>

        <div class="plan-day-panel">
          <div class="plan-day-bar">
            <div class="plan-day-heading">
              <span>${formatDayLabel(selKey)}</span>
              ${dayTag ? `<span class="plan-day-badge">${dayTag}</span>` : ''}
            </div>
            <button type="button" id="planAddBtn" class="plan-add-btn" aria-label="Thêm to-do cho ngày này">${ICON_PLUS}</button>
          </div>
          <div class="plan-day-list">
            ${rowsHtml || `<div class="plan-day-empty">chưa có to-do cho ngày này</div>`}
          </div>
        </div>
      </div>
    `;

    document.getElementById('planPrevBtn').addEventListener('click', () => {
      if (state.planViewMode === 'days') {
        state.planMonth -= 1;
        if (state.planMonth < 0) { state.planMonth = 11; state.planYear -= 1; }
      } else {
        state.planYear -= 1;
      }
      renderTodoPlanBody();
    });

    document.getElementById('planNextBtn').addEventListener('click', () => {
      if (state.planViewMode === 'days') {
        state.planMonth += 1;
        if (state.planMonth > 11) { state.planMonth = 0; state.planYear += 1; }
      } else {
        state.planYear += 1;
      }
      renderTodoPlanBody();
    });

    document.getElementById('planZoomBtn').addEventListener('click', () => {
      state.planViewMode = state.planViewMode === 'days' ? 'months' : 'days';
      renderTodoPlanBody();
    });

    els.modalBody.querySelectorAll('[data-plan-day]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.planSelectedDate = btn.dataset.planDay;
        renderTodoPlanBody();
      });
    });

    els.modalBody.querySelectorAll('[data-plan-month]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.planMonth = parseInt(btn.dataset.planMonth, 10);
        state.planViewMode = 'days';
        renderTodoPlanBody();
      });
    });

    document.getElementById('planAddBtn').addEventListener('click', () => {
      openSheet('add-todo', { dateKey: state.planSelectedDate });
    });

    els.modalBody.querySelectorAll('[data-plan-check]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.planCheck;
        const item = state.todoItems.find((t) => t.id === id);
        if (!item) return;
        item.done = !item.done;
        if (item.done) item.doing = false;
        item.completedAt = item.done ? new Date().toISOString() : null;
        saveTodoItems();
        renderTodos();
        renderTodoPlanBody();
      });
    });

    els.modalBody.querySelectorAll('[data-plan-edit]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const item = state.todoItems.find((t) => t.id === btn.dataset.planEdit);
        if (item) openSheet('edit-todo', item);
      });
    });

    els.modalBody.querySelectorAll('[data-plan-del]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.planDel;
        const item = state.todoItems.find((t) => t.id === id);
        if (item && item.dailyId) {
          state.dailyTemplates = state.dailyTemplates.filter((d) => d.id !== item.dailyId);
          saveDailyTemplates();
        }
        state.todoItems = state.todoItems.filter((t) => t.id !== id);
        saveTodoItems();
        renderTodos();
        renderTodoPlanBody();
        showToast('Đã xóa to-do');
      });
    });
  }

  /* ==================== CARD 7: WATER MY SOUL (HAND-DRAWN CRAYON PLANT) ==================== */
  const SOUL_POT_SHAPES = ['terracotta', 'round', 'striped', 'tall', 'scallop', 'teacup', 'hex', 'footed', 'amphora', 'basket', 'bonsai_tray'];
  const SOUL_POT_PATTERNS = ['plain', 'stripes', 'dots', 'waves', 'checkers', 'hearts', 'stars', 'terrazzo'];
  const SOUL_POT_COLORS = [
    '#D98A6C', '#C89B6E', '#8EA89C', '#B98EA7', '#D6AE68', '#7E9EB8', '#C27D78',
    '#9CA87D', '#EAE0CE', '#EED286', '#E9B4A6', '#9BA9D4', '#B4C89E', '#B87856'
  ];
  const SOUL_FORMS = [
    'single_tall', 'twin_arch', 'bouquet', 'bushy', 'weeping', 'spiral_vine',
    'bonsai_tree', 'bonsai_cascade', 'bonsai_windswept',
    'lotus_pond', 'sakura_tree', 'bell_arch',
    'iris_fan', 'gerbera_crown', 'rose_bush',
    'rosette', 'cactus_family', 'bamboo_stalks', 'fern_fountain', 'umbrella_tree'
  ];
  const SOUL_LEAF_STYLES = [
    'oval', 'heart', 'monstera', 'needle', 'round', 'maple', 'teardrop', 'clover', 'fern', 'succulent',
    'iris_blade', 'rose_leaf', 'gerbera_leaf', 'lotus_pad', 'sakura_leaf'
  ];
  const SOUL_BLOOM_STYLES = [
    'daisy', 'sunflower', 'iris', 'gerbera', 'rose', 'tulip', 'sakura', 'bell', 'lavender',
    'lotus', 'starflower', 'hydrangea', 'dandelion', 'berries', 'poppy', 'lantern'
  ];
  const SOUL_ACCENTS = ['sparkles', 'butterflies', 'fireflies', 'floating_petals', 'mini_mushroom', 'dew_drops'];
  const SOUL_SPECIES = ['sunflower', 'iris', 'gerbera', 'rose', 'bonsai', 'tulip', 'monstera', 'daisy', 'bellflower', 'cactus', 'lavender'];
  const SOUL_LEAF_COLORS = [
    '#5A9B57', '#4A8B6F', '#74A84E', '#3E7F5B', '#6C9E64', '#82A653', '#4E927E',
    '#7FA688', '#6FB59A', '#929D54', '#3E8E6E', '#9BB55B', '#5D8E92', '#7A9E8E',
    '#4D8E53', '#68A357', '#558B6E', '#88AB75'
  ];
  const SOUL_BLOOM_COLORS = [
    '#F28482', '#F6BD60', '#C782D9', '#6FA8DC', '#F29E4C', '#EC739C', '#E66B5B', '#80B9AD', '#F4D35E',
    '#A58AD9', '#F7A889', '#FFF8E7', '#8BA4F0', '#D95980', '#94D9B5', '#F5B17B', '#D7A8E8', '#D65A64',
    '#F6C324', '#6B4DE6', '#F05A4F', '#DC354B', '#59B2E8', '#E87EA1'
  ];

  function soulDnaSignature(dna) {
    if (dna.v2 || dna.form) {
      return `${dna.potShape}|${dna.potPattern}|${dna.potColor}|${dna.form}|${dna.leafStyle}|${dna.bloomStyle}|${dna.leafColor}|${dna.bloomColor}`;
    }
    return `${dna.potShape}|${dna.potColor}|${dna.species}|${dna.leafColor}|${dna.bloomColor}`;
  }

  function generateUniquePlantDna(existingPlants = []) {
    const used = new Set(existingPlants.filter((p) => p && p.dna).map((p) => soulDnaSignature(p.dna)));
    const recentForms = existingPlants.slice(0, 4).map((p) => p?.dna?.form).filter(Boolean);
    const recentLeaves = existingPlants.slice(0, 3).map((p) => p?.dna?.leafStyle).filter(Boolean);
    const recentBlooms = existingPlants.slice(0, 4).map((p) => p?.dna?.bloomStyle).filter(Boolean);
    const recentBloomCols = existingPlants.slice(0, 3).map((p) => p?.dna?.bloomColor).filter(Boolean);
    const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
    const pickFresh = (arr, avoid) => {
      const pool = arr.filter((x) => !avoid.includes(x));
      return pick(pool.length > 0 ? pool : arr);
    };
    const makeDna = (preferFresh) => {
      const leafColor = pick(SOUL_LEAF_COLORS);
      const leafColor2 = pick(SOUL_LEAF_COLORS.filter((c) => c !== leafColor));
      const bloomColor = preferFresh ? pickFresh(SOUL_BLOOM_COLORS, recentBloomCols) : pick(SOUL_BLOOM_COLORS);
      const bloomColor2 = pick(SOUL_BLOOM_COLORS.filter((c) => c !== bloomColor));
      const form = preferFresh ? pickFresh(SOUL_FORMS, recentForms) : pick(SOUL_FORMS);
      const leafStyle = preferFresh ? pickFresh(SOUL_LEAF_STYLES, recentLeaves) : pick(SOUL_LEAF_STYLES);
      const bloomStyle = preferFresh ? pickFresh(SOUL_BLOOM_STYLES, recentBlooms) : pick(SOUL_BLOOM_STYLES);
      const potShape = pick(SOUL_POT_SHAPES);
      const potPattern = pick(SOUL_POT_PATTERNS);
      return {
        v2: true,
        isCanonical: false,
        potShape,
        potPattern,
        potColor: pick(SOUL_POT_COLORS),
        form,
        leafStyle,
        bloomStyle,
        accent: pick(SOUL_ACCENTS),
        species: pick(SOUL_SPECIES),
        leafColor,
        leafColor2,
        bloomColor,
        bloomColor2,
        seed: Math.floor(Math.random() * 99999) + 1
      };
    };
    for (let attempt = 0; attempt < 90; attempt++) {
      const dna = makeDna(attempt < 50);
      if (!used.has(soulDnaSignature(dna))) return dna;
    }
    return makeDna(false);
  }

  function createNewSoulPlant(number, existingPlants = []) {
    return {
      id: `sp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      number,
      name: `Cây #${number}`,
      customName: '',
      dna: generateUniquePlantDna(existingPlants),
      targetWaters: 6 + Math.floor(Math.random() * 3), // random 6..8 waters
      waterCount: 0,
      canWater: 0,
      pendingMoments: [],
      moments: [],
      createdAt: new Date().toISOString(),
      grownAt: null
    };
  }

  function normalizeSoulMoments(list) {
    if (!Array.isArray(list)) return [];
    return list.map((m) => ({
      id: m?.id || `sm_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      text: typeof m?.text === 'string' ? m.text : '',
      photos: Array.isArray(m?.photos) ? m.photos.filter((x) => typeof x === 'string' && x) : [],
      createdAt: m?.createdAt || new Date().toISOString()
    }));
  }

  function normalizeSoulPlant(pl, fallbackNum, existingPlants = []) {
    if (!pl || !pl.dna) return createNewSoulPlant(fallbackNum, existingPlants);
    return {
      ...pl,
      customName: typeof pl.customName === 'string' ? pl.customName.trim() : '',
      targetWaters: Number(pl.targetWaters) || 7,
      waterCount: Number(pl.waterCount) || 0,
      canWater: Number(pl.canWater) || 0,
      pendingMoments: normalizeSoulMoments(pl.pendingMoments),
      moments: normalizeSoulMoments(pl.moments)
    };
  }

  const SOUL_WATER_REMINDER_MS = 3 * 24 * 60 * 60 * 1000;
  const SOUL_WATER_REMINDER_MESSAGES = [
    'Hãy nhớ tưới nước cho Cây Hoa Tâm Hồn của bạn nhé'
  ];

  function inferSoulLastWateredAt(currentPlant, gallery = []) {
    let latestMs = 0;
    const scanPlant = (pl) => {
      if (!pl || !Array.isArray(pl.moments)) return;
      pl.moments.forEach((m) => {
        const ts = new Date(m?.createdAt || 0).getTime();
        if (!Number.isNaN(ts) && ts > latestMs) latestMs = ts;
      });
    };
    scanPlant(currentPlant);
    (gallery || []).forEach(scanPlant);
    if (latestMs > 0) return new Date(latestMs).toISOString();
    return currentPlant?.createdAt || new Date().toISOString();
  }

  function normalizeSoulState(raw) {
    if (!raw || typeof raw !== 'object') {
      const first = createNewSoulPlant(1, []);
      return {
        plantCounter: 1,
        currentPlant: first,
        gallery: [],
        plantTrash: [],
        momentTrash: [],
        lastWateredAt: new Date().toISOString(),
        lastWaterRemindAt: null
      };
    }
    const gallery = Array.isArray(raw.gallery)
      ? raw.gallery.filter((g) => g && g.dna).map((g, i) => normalizeSoulPlant(g, i + 1, []))
      : [];
    const plantTrash = Array.isArray(raw.plantTrash)
      ? raw.plantTrash.filter((g) => g && g.dna).map((g, i) => ({
          ...normalizeSoulPlant(g, i + 1, []),
          deletedAt: g.deletedAt || new Date().toISOString()
        }))
      : [];
    const momentTrash = Array.isArray(raw.momentTrash)
      ? raw.momentTrash.filter((m) => m && typeof m === 'object').map((m) => ({
          id: m.id || `sm_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
          text: typeof m.text === 'string' ? m.text : '',
          photos: Array.isArray(m.photos) ? m.photos.filter((x) => typeof x === 'string' && x) : [],
          createdAt: m.createdAt || new Date().toISOString(),
          plantId: m.plantId || null,
          plantName: typeof m.plantName === 'string' ? m.plantName : '',
          deletedAt: m.deletedAt || new Date().toISOString()
        }))
      : [];
    const plantCounter = Number(raw.plantCounter) || Math.max(1, gallery.length + 1);
    const currentPlant = normalizeSoulPlant(raw.currentPlant, plantCounter, gallery);
    const rawWaterMs = raw.lastWateredAt ? new Date(raw.lastWateredAt).getTime() : NaN;
    const lastWateredAt = !Number.isNaN(rawWaterMs)
      ? raw.lastWateredAt
      : inferSoulLastWateredAt(currentPlant, gallery);
    const rawRemMs = raw.lastWaterRemindAt ? new Date(raw.lastWaterRemindAt).getTime() : NaN;
    const lastWaterRemindAt = !Number.isNaN(rawRemMs) ? raw.lastWaterRemindAt : null;
    return { plantCounter, currentPlant, gallery, plantTrash, momentTrash, lastWateredAt, lastWaterRemindAt };
  }

  function loadSoulState() {
    try {
      const raw = localStorage.getItem(SOUL_STORAGE_KEY);
      if (!raw) return normalizeSoulState(null);
      return normalizeSoulState(JSON.parse(raw));
    } catch {
      return normalizeSoulState(null);
    }
  }

  async function initSoulStorage() {
    const saved = await idbGet('soul');
    if (saved && typeof saved === 'object' && saved.currentPlant) {
      state.soul = normalizeSoulState(saved);
      renderSoulCard(false);
      updateBottomStamp();
      if (!isSplashActive) checkSoulWateringReminder();
      return;
    }
    // Seamless first-time migration from localStorage -> IndexedDB (for multi-photo support)
    if (!state.soul) state.soul = loadSoulState();
    await idbSet('soul', state.soul);
    if (!isSplashActive) checkSoulWateringReminder();
  }

  function saveSoulState() {
    return idbSet('soul', state.soul);
  }

  let soulRemindAutoHideTimer = null;
  function dismissSoulWaterReminderBanner() {
    clearTimeout(soulRemindAutoHideTimer);
    soulRemindAutoHideTimer = null;
    if (!els.soulRemindBanner) return;
    closeFixedLayer(els.soulRemindBanner, 280);
  }

  function showSoulWaterReminderBanner(message) {
    if (!els.soulRemindBanner || !els.soulRemindText) return;
    els.soulRemindText.textContent = message;
    openFixedLayer(els.soulRemindBanner);
    clearTimeout(soulRemindAutoHideTimer);
    soulRemindAutoHideTimer = setTimeout(() => dismissSoulWaterReminderBanner(), 9000);
  }

  async function fireSoulWaterPhoneNotification(message) {
    const title = getCardLabel('soul') || 'Water My Soul';
    if (getNotifPermissionState() !== 'granted') return false;
    const opts = {
      body: message,
      icon: './icons/icon-192.png',
      badge: './icons/icon-192.png',
      tag: 'soul-water-3d',
      renotify: true,
      data: { cardId: 'soul', card: 'soul' }
    };
    try {
      const reg = activeSwReg || ('serviceWorker' in navigator ? await navigator.serviceWorker.ready : null);
      if (reg && typeof reg.showNotification === 'function') {
        await reg.showNotification(title, opts);
        return true;
      }
    } catch {}
    try {
      new Notification(title, opts);
      return true;
    } catch {}
    return false;
  }

  function checkSoulWateringReminder() {
    if (!state.soul || SOUL_WATER_REMINDER_MESSAGES.length === 0) return;
    const now = Date.now();
    const lastWaterMs = new Date(state.soul.lastWateredAt || 0).getTime();
    if (Number.isNaN(lastWaterMs) || lastWaterMs <= 0) {
      state.soul.lastWateredAt = new Date(now).toISOString();
      saveSoulState();
      return;
    }
    if (now - lastWaterMs < SOUL_WATER_REMINDER_MS) return;

    const lastRemMs = state.soul.lastWaterRemindAt ? new Date(state.soul.lastWaterRemindAt).getTime() : 0;
    if (!Number.isNaN(lastRemMs) && lastRemMs > 0 && (now - lastRemMs < SOUL_WATER_REMINDER_MS)) {
      return;
    }

    const pickedRaw = SOUL_WATER_REMINDER_MESSAGES[Math.floor(Math.random() * SOUL_WATER_REMINDER_MESSAGES.length)];
    const msg = tr(pickedRaw);
    state.soul.lastWaterRemindAt = new Date(now).toISOString();
    saveSoulState();

    fireSoulWaterPhoneNotification(msg);
    if (!isSplashActive && !document.hidden) {
      showSoulWaterReminderBanner(msg);
    }
  }

  function formatSoulMomentPreview(m) {
    if (!m) return '';
    const txt = String(m.text || '').trim();
    const photoCnt = Array.isArray(m.photos) ? m.photos.length : 0;
    if (txt) return `“${txt}”`;
    if (photoCnt > 0) return photoCnt === 1 ? '1 ảnh khoảnh khắc' : `${photoCnt} ảnh khoảnh khắc`;
    return '';
  }

  function getSoulTotalMoments() {
    if (!state.soul) return 0;
    const seenIds = new Set();
    let total = 0;
    const addPlant = (pl) => {
      if (!pl || seenIds.has(pl.id)) return;
      seenIds.add(pl.id);
      total += Array.isArray(pl.moments) ? pl.moments.length : 0;
      total += Array.isArray(pl.pendingMoments) ? pl.pendingMoments.length : 0;
    };
    addPlant(state.soul.currentPlant);
    (state.soul.gallery || []).forEach(addPlant);
    return total;
  }

  function formatIsoStamp(isoStr) {
    const dt = new Date(isoStr);
    if (Number.isNaN(dt.getTime())) return '';
    return `${pad2(dt.getDate())}.${pad2(dt.getMonth() + 1)}.${dt.getFullYear()} · ${pad2(dt.getHours())}:${pad2(dt.getMinutes())}`;
  }

  function toDatetimeLocalValue(isoStr) {
    const dt = new Date(isoStr);
    if (Number.isNaN(dt.getTime())) return '';
    return `${dt.getFullYear()}-${pad2(dt.getMonth() + 1)}-${pad2(dt.getDate())}T${pad2(dt.getHours())}:${pad2(dt.getMinutes())}`;
  }

  function makeSeededRand(seed) {
    let a = (Number(seed) || 1337) >>> 0;
    return () => {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function resolveSoulDna(rawDna) {
    const dna = rawDna || {};
    const seed = Number(dna.seed) || 101;
    const legacyMap = {
      sunflower:  { form: 'single_tall',   leafStyle: 'oval',        bloomStyle: 'sunflower' },
      tulip:      { form: 'bouquet',       leafStyle: 'needle',      bloomStyle: 'tulip' },
      monstera:   { form: 'bushy',         leafStyle: 'monstera',    bloomStyle: 'berries' },
      cactus:     { form: 'cactus_family', leafStyle: 'succulent',   bloomStyle: 'lotus' },
      bonsai:     { form: 'bonsai_tree',   leafStyle: 'round',       bloomStyle: 'sakura' },
      sakura:     { form: 'sakura_tree',   leafStyle: 'sakura_leaf', bloomStyle: 'sakura' },
      lotus:      { form: 'lotus_pond',    leafStyle: 'lotus_pad',   bloomStyle: 'lotus' },
      bellflower: { form: 'bell_arch',     leafStyle: 'heart',       bloomStyle: 'bell' },
      lavender:   { form: 'bouquet',       leafStyle: 'needle',      bloomStyle: 'lavender' },
      iris:       { form: 'iris_fan',      leafStyle: 'iris_blade',  bloomStyle: 'iris' },
      gerbera:    { form: 'gerbera_crown', leafStyle: 'gerbera_leaf',bloomStyle: 'gerbera' },
      rose:       { form: 'rose_bush',     leafStyle: 'rose_leaf',   bloomStyle: 'rose' },
      daisy:      { form: 'bushy',         leafStyle: 'oval',        bloomStyle: 'daisy' }
    };
    const mapped = legacyMap[dna.species] || legacyMap.daisy;
    return {
      isCanonical: Boolean(dna.isCanonical),
      potShape: dna.potShape || 'terracotta',
      potPattern: dna.potPattern || (dna.potShape === 'striped' ? 'stripes' : (dna.potShape === 'tall' ? 'dots' : 'plain')),
      potColor: dna.potColor || '#D98A6C',
      form: dna.form || mapped.form,
      leafStyle: dna.leafStyle || mapped.leafStyle,
      bloomStyle: dna.bloomStyle || mapped.bloomStyle,
      accent: dna.accent || SOUL_ACCENTS[seed % SOUL_ACCENTS.length],
      leafColor: dna.leafColor || '#5A9B57',
      leafColor2: dna.leafColor2 || SOUL_LEAF_COLORS[(seed + 3) % SOUL_LEAF_COLORS.length],
      bloomColor: dna.bloomColor || '#F28482',
      bloomColor2: dna.bloomColor2 || SOUL_BLOOM_COLORS[(seed + 5) % SOUL_BLOOM_COLORS.length],
      seed
    };
  }

  function buildSoulPlantSvg(rawDna, waterCount, targetWaters, uid = 'main', opts = {}) {
    const dna = resolveSoulDna(rawDna);
    const rng = makeSeededRand(dna.seed);
    const stroke = '#2D2A24';
    const layer = opts.layer || 'all';
    const ratio = Math.min(1, waterCount / Math.max(1, targetWaters));
    const stage = waterCount === 0 ? 0 : (ratio >= 1 ? 4 : (ratio >= 0.68 ? 3 : (ratio >= 0.36 ? 2 : 1)));
    const tilt = (rng() - 0.5) * 14;
    const leaf = dna.leafColor;
    const leaf2 = dna.leafColor2;
    const bloom = dna.bloomColor;
    const bloom2 = dna.bloomColor2;
    const pot = dna.potColor;
    const isBonsaiForm = dna.form === 'bonsai_tree' || dna.form === 'bonsai_cascade' || dna.form === 'bonsai_windswept';

    // 1) 10 Hand-drawn pot shapes + 8 independent pattern overlays
    const potPatternMarkup = () => {
      if (dna.potPattern === 'stripes') {
        return `<path d="M 65 170 L 135 170 M 67 184 L 133 184 M 70 197 L 130 197" stroke="rgba(255,255,255,0.52)" stroke-width="3" stroke-linecap="round" />`;
      }
      if (dna.potPattern === 'dots') {
        return `
          <circle cx="84" cy="174" r="3" fill="rgba(255,255,255,0.55)" />
          <circle cx="100" cy="182" r="3.2" fill="rgba(255,255,255,0.55)" />
          <circle cx="116" cy="174" r="3" fill="rgba(255,255,255,0.55)" />
          <circle cx="91" cy="195" r="2.6" fill="rgba(255,255,255,0.48)" />
          <circle cx="110" cy="195" r="2.6" fill="rgba(255,255,255,0.48)" />
        `;
      }
      if (dna.potPattern === 'waves') {
        return `
          <path d="M 66 176 Q 76 168 86 176 T 106 176 T 126 176 T 136 176" fill="none" stroke="rgba(255,255,255,0.54)" stroke-width="2.6" stroke-linecap="round" />
          <path d="M 68 192 Q 78 184 88 192 T 108 192 T 128 192" fill="none" stroke="rgba(255,255,255,0.42)" stroke-width="2.3" stroke-linecap="round" />
        `;
      }
      if (dna.potPattern === 'checkers') {
        return `
          <rect x="76" y="168" width="11" height="10" rx="2" fill="rgba(255,255,255,0.34)" />
          <rect x="98" y="168" width="11" height="10" rx="2" fill="rgba(255,255,255,0.34)" />
          <rect x="119" y="168" width="10" height="10" rx="2" fill="rgba(255,255,255,0.34)" />
          <rect x="87" y="180" width="11" height="10" rx="2" fill="rgba(255,255,255,0.34)" />
          <rect x="109" y="180" width="11" height="10" rx="2" fill="rgba(255,255,255,0.34)" />
        `;
      }
      if (dna.potPattern === 'hearts') {
        return `
          <path d="M 100 189 C 93 183 89 178 93 174 C 96 171 99 174 100 176 C 101 174 104 171 107 174 C 111 178 107 183 100 189 Z" fill="rgba(255,255,255,0.62)" stroke="${stroke}" stroke-width="1.2" />
          <circle cx="81" cy="182" r="2.2" fill="rgba(255,255,255,0.48)" />
          <circle cx="119" cy="182" r="2.2" fill="rgba(255,255,255,0.48)" />
        `;
      }
      if (dna.potPattern === 'stars') {
        return `
          <path d="M 100 172 L 102.5 178 L 109 180.5 L 102.5 183 L 100 189 L 97.5 183 L 91 180.5 L 97.5 178 Z" fill="rgba(255,255,255,0.65)" />
          <circle cx="82" cy="176" r="2" fill="rgba(255,255,255,0.55)" />
          <circle cx="118" cy="188" r="2" fill="rgba(255,255,255,0.55)" />
        `;
      }
      if (dna.potPattern === 'terrazzo') {
        return `
          <polygon points="78,174 85,171 83,179" fill="rgba(255,255,255,0.52)" />
          <polygon points="96,184 105,180 103,189" fill="${bloom}" opacity="0.45" />
          <polygon points="113,173 121,176 116,182" fill="rgba(45,42,36,0.20)" />
          <polygon points="84,193 92,190 90,198" fill="rgba(255,255,255,0.45)" />
          <polygon points="109,192 117,196 111,199" fill="rgba(255,255,255,0.48)" />
        `;
      }
      return `<path d="M 73 176 Q 100 184 127 176" fill="none" stroke="rgba(255,255,255,0.34)" stroke-width="2.6" stroke-linecap="round" />`;
    };

    let potBodyPath = 'M 64 158 L 73 208 L 127 208 L 136 158 Z';
    let potExtra = `
      <rect x="58" y="149" width="84" height="12" rx="4" fill="${pot}" stroke="${stroke}" stroke-width="2.6" />
      <ellipse cx="100" cy="151" rx="35" ry="5.5" fill="#7D5D46" stroke="${stroke}" stroke-width="1.9" />
    `;
    let potBehind = '';

    if (dna.potShape === 'round') {
      potBodyPath = 'M 63 156 C 53 176 61 204 82 208 L 118 208 C 139 204 147 176 137 156 Z';
      potExtra = `<ellipse cx="100" cy="156" rx="37" ry="7.5" fill="#7D5D46" stroke="${stroke}" stroke-width="2.3" />`;
    } else if (dna.potShape === 'striped') {
      potBodyPath = 'M 65 156 L 74 208 L 126 208 L 135 156 Z';
      potExtra = `
        <rect x="60" y="148" width="80" height="11" rx="4.5" fill="${pot}" stroke="${stroke}" stroke-width="2.6" />
        <ellipse cx="100" cy="151" rx="35" ry="6" fill="#7D5D46" stroke="${stroke}" stroke-width="2" />
      `;
    } else if (dna.potShape === 'tall') {
      potBodyPath = 'M 70 148 L 76 208 L 124 208 L 130 148 Z';
      potExtra = `<ellipse cx="100" cy="148" rx="30" ry="6.5" fill="#7D5D46" stroke="${stroke}" stroke-width="2.3" />`;
    } else if (dna.potShape === 'scallop') {
      potBodyPath = 'M 62 158 C 64 188 72 208 100 208 C 128 208 136 188 138 158 Z';
      potExtra = `
        <path d="M 60 158 Q 70 149 80 158 Q 90 149 100 158 Q 110 149 120 158 Q 130 149 140 158" fill="${pot}" stroke="${stroke}" stroke-width="2.4" stroke-linecap="round" />
        <ellipse cx="100" cy="156" rx="34" ry="5.5" fill="#7D5D46" stroke="${stroke}" stroke-width="1.9" />
      `;
    } else if (dna.potShape === 'teacup') {
      potBehind = `<path d="M 134 166 C 154 164 155 190 133 192" fill="none" stroke="${stroke}" stroke-width="4.2" stroke-linecap="round" />
                   <path d="M 134 166 C 154 164 155 190 133 192" fill="none" stroke="${pot}" stroke-width="2" stroke-linecap="round" />`;
      potBodyPath = 'M 61 157 C 61 188 74 206 100 206 C 126 206 139 188 139 157 Z';
      potExtra = `
        <ellipse cx="100" cy="207" rx="32" ry="4.5" fill="${pot}" stroke="${stroke}" stroke-width="2.1" />
        <ellipse cx="100" cy="157" rx="39" ry="7" fill="#7D5D46" stroke="${stroke}" stroke-width="2.2" />
      `;
    } else if (dna.potShape === 'hex') {
      potBodyPath = 'M 62 156 L 71 208 L 129 208 L 138 156 Z';
      potExtra = `
        <path d="M 85 158 L 89 208 M 115 158 L 111 208" stroke="rgba(45,42,36,0.22)" stroke-width="1.8" />
        <ellipse cx="100" cy="156" rx="38" ry="6.5" fill="#7D5D46" stroke="${stroke}" stroke-width="2.2" />
      `;
    } else if (dna.potShape === 'footed') {
      potBehind = `
        <path d="M 78 199 L 74 210 L 84 210 L 87 201 Z" fill="${pot}" stroke="${stroke}" stroke-width="2.3" stroke-linejoin="round" />
        <path d="M 122 199 L 126 210 L 116 210 L 113 201 Z" fill="${pot}" stroke="${stroke}" stroke-width="2.3" stroke-linejoin="round" />
      `;
      potBodyPath = 'M 60 156 C 60 186 73 203 100 203 C 127 203 140 186 140 156 Z';
      potExtra = `<ellipse cx="100" cy="156" rx="40" ry="7" fill="#7D5D46" stroke="${stroke}" stroke-width="2.2" />`;
    } else if (dna.potShape === 'amphora') {
      potBodyPath = 'M 68 156 C 55 170 58 194 78 208 L 122 208 C 142 194 145 170 132 156 Z';
      potExtra = `
        <rect x="65" y="148" width="70" height="10" rx="5" fill="${pot}" stroke="${stroke}" stroke-width="2.5" />
        <ellipse cx="100" cy="151" rx="31" ry="5.5" fill="#7D5D46" stroke="${stroke}" stroke-width="1.9" />
      `;
    } else if (dna.potShape === 'basket') {
      potBodyPath = 'M 61 158 C 63 185 69 208 100 208 C 131 208 137 185 139 158 Z';
      potExtra = `
        <path d="M 65 172 Q 100 180 135 172 M 68 186 Q 100 194 132 186 M 80 160 L 84 205 M 100 161 L 100 207 M 120 160 L 116 205" fill="none" stroke="rgba(45,42,36,0.24)" stroke-width="1.8" stroke-linecap="round" />
        <ellipse cx="100" cy="158" rx="39" ry="7" fill="#7D5D46" stroke="${stroke}" stroke-width="2.2" />
      `;
    } else if (dna.potShape === 'bonsai_tray') {
      potBehind = `
        <path d="M 59 197 L 56 208 L 72 208 L 75 198 Z" fill="${pot}" stroke="${stroke}" stroke-width="2.3" stroke-linejoin="round" />
        <path d="M 141 197 L 144 208 L 128 208 L 125 198 Z" fill="${pot}" stroke="${stroke}" stroke-width="2.3" stroke-linejoin="round" />
        <path d="M 48 162 C 64 147 136 147 152 162 C 134 167 66 167 48 162 Z" fill="#7B5E47" stroke="${stroke}" stroke-width="2.1" stroke-linejoin="round" />
        <path d="M 55 159 C 70 150 93 149 107 156 C 90 161 68 162 55 159 Z" fill="#7EA65C" opacity="0.88" />
        <path d="M 96 157 C 110 150 132 151 146 159 C 131 162 109 162 96 157 Z" fill="#8FB56C" opacity="0.84" />
        <ellipse cx="70" cy="158" rx="4.6" ry="2.6" fill="#C9C3B4" stroke="${stroke}" stroke-width="1.3" />
        <ellipse cx="132" cy="157.5" rx="3.4" ry="2" fill="#D4CFC2" stroke="${stroke}" stroke-width="1.2" />
      `;
      potBodyPath = 'M 47 166 L 55 199 L 145 199 L 153 166 Z';
      potExtra = `
        <rect x="61" y="174" width="78" height="17" rx="4" fill="none" stroke="rgba(45,42,36,0.18)" stroke-width="1.5" />
        <path d="M 55 193 L 145 193" stroke="rgba(45,42,36,0.14)" stroke-width="2" />
        <rect x="42" y="160" width="116" height="8.5" rx="3.5" fill="${pot}" stroke="${stroke}" stroke-width="2.5" />
        <path d="M 50 163.5 L 150 163.5" stroke="rgba(255,255,255,0.34)" stroke-width="1.8" stroke-linecap="round" />
      `;
    }

    const potClipId = `potClip_${uid}`;
    const potMarkup = `
      ${potBehind}
      <path d="${potBodyPath}" fill="${pot}" stroke="${stroke}" stroke-width="2.6" stroke-linejoin="round" />
      <g clip-path="url(#${potClipId})">${potPatternMarkup()}</g>
      <path d="${potBodyPath}" fill="none" stroke="${stroke}" stroke-width="2.6" stroke-linejoin="round" />
      ${potExtra}
    `;

    // 2) Reusable hand-drawn leaf primitive (10 styles!)
    const drawLeaf = (x, y, ang, sc = 1, col = leaf, style = dna.leafStyle) => {
      let inner = '';
      if (style === 'heart') {
        inner = `<path d="M 0 0 C -11 -4 -14 -16 -5 -20 C -2 -21 0 -17 0 -15 C 0 -17 2 -21 5 -20 C 14 -16 11 -4 0 0 Z" fill="${col}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round" />`;
      } else if (style === 'monstera') {
        inner = `<path d="M 0 0 C -14 -4 -16 -22 -6 -26 L -3 -20 L -1 -27 C 4 -28 15 -22 14 -10 L 8 -10 L 13 -5 C 10 0 4 1 0 0 Z" fill="${col}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round" />`;
      } else if (style === 'needle') {
        inner = `<path d="M 0 0 Q -5 -16 0 -30 Q 5 -16 0 0 Z" fill="${col}" stroke="${stroke}" stroke-width="1.9" stroke-linejoin="round" />`;
      } else if (style === 'round') {
        inner = `<line x1="0" y1="0" x2="0" y2="-8" stroke="${stroke}" stroke-width="2" /><circle cx="0" cy="-15" r="9.5" fill="${col}" stroke="${stroke}" stroke-width="2" />`;
      } else if (style === 'maple') {
        inner = `<path d="M 0 0 L -12 -10 L -7 -13 L -10 -22 L -3 -19 L 0 -27 L 3 -19 L 10 -22 L 7 -13 L 12 -10 Z" fill="${col}" stroke="${stroke}" stroke-width="1.9" stroke-linejoin="round" />`;
      } else if (style === 'teardrop') {
        inner = `<path d="M 0 0 C -9 -8 -9 -22 0 -28 C 9 -22 9 -8 0 0 Z" fill="${col}" stroke="${stroke}" stroke-width="2" />
                 <path d="M 0 -2 L 0 -22" stroke="rgba(45,42,36,0.26)" stroke-width="1.2" />`;
      } else if (style === 'clover') {
        inner = `
          <circle cx="-6" cy="-12" r="6.5" fill="${col}" stroke="${stroke}" stroke-width="1.8" />
          <circle cx="6" cy="-12" r="6.5" fill="${col}" stroke="${stroke}" stroke-width="1.8" />
          <circle cx="0" cy="-20" r="6.5" fill="${col}" stroke="${stroke}" stroke-width="1.8" />
        `;
      } else if (style === 'fern') {
        inner = `
          <path d="M 0 0 Q 2 -14 0 -28" fill="none" stroke="${stroke}" stroke-width="1.8" stroke-linecap="round" />
          <ellipse cx="-6" cy="-8" rx="5.5" ry="2.6" transform="rotate(-24 -6 -8)" fill="${col}" stroke="${stroke}" stroke-width="1.5" />
          <ellipse cx="6" cy="-10" rx="5.5" ry="2.6" transform="rotate(24 6 -10)" fill="${col}" stroke="${stroke}" stroke-width="1.5" />
          <ellipse cx="-5" cy="-17" rx="4.8" ry="2.3" transform="rotate(-20 -5 -17)" fill="${col}" stroke="${stroke}" stroke-width="1.5" />
          <ellipse cx="5" cy="-19" rx="4.8" ry="2.3" transform="rotate(20 5 -19)" fill="${col}" stroke="${stroke}" stroke-width="1.5" />
          <ellipse cx="0" cy="-27" rx="3.2" ry="4.2" fill="${col}" stroke="${stroke}" stroke-width="1.5" />
        `;
      } else if (style === 'succulent') {
        inner = `<path d="M 0 0 C -10 -4 -10 -19 0 -24 C 10 -19 10 -4 0 0 Z" fill="${col}" stroke="${stroke}" stroke-width="2.1" />
                 <path d="M 0 -21 L 0 -17" stroke="${bloom}" stroke-width="2.4" stroke-linecap="round" opacity="0.7" />`;
      } else if (style === 'iris_blade') {
        inner = `<path d="M 0 0 C -5.5 -11 -5.2 -25 0 -36 C 5.2 -25 5.5 -11 0 0 Z" fill="${col}" stroke="${stroke}" stroke-width="1.95" stroke-linejoin="round" />
                 <path d="M 0 -2 L 0 -30" stroke="rgba(45,42,36,0.26)" stroke-width="1.2" stroke-linecap="round" />`;
      } else if (style === 'rose_leaf') {
        inner = `
          <path d="M 0 0 L -5 -4 L -3.5 -6.5 L -8.5 -10.5 L -5.5 -13 L -9 -18 L -4.5 -20 L 0 -26 L 4.5 -20 L 9 -18 L 5.5 -13 L 8.5 -10.5 L 3.5 -6.5 L 5 -4 Z" fill="${col}" stroke="${stroke}" stroke-width="1.85" stroke-linejoin="round" />
          <path d="M 0 -2 L 0 -21 M 0 -9 L -4.5 -13 M 0 -11 L 4.5 -15 M 0 -16 L -3.5 -19" fill="none" stroke="rgba(45,42,36,0.28)" stroke-width="1.15" stroke-linecap="round" />
        `;
      } else if (style === 'gerbera_leaf') {
        inner = `
          <path d="M 0 0 C -6 -3 -9 -7 -6 -11 C -11 -14 -10 -20 -5 -22 C -6 -26 -2 -29 0 -29 C 2 -29 6 -26 5 -22 C 10 -20 11 -14 6 -11 C 9 -7 6 -3 0 0 Z" fill="${col}" stroke="${stroke}" stroke-width="1.9" stroke-linejoin="round" />
          <path d="M 0 -2 L 0 -24" stroke="rgba(45,42,36,0.26)" stroke-width="1.25" stroke-linecap="round" />
        `;
      } else if (style === 'lotus_pad') {
        inner = `
          <line x1="0" y1="0" x2="0" y2="-11" stroke="${stroke}" stroke-width="2" stroke-linecap="round" />
          <path d="M -13 -15 C -14 -18 -9 -21 -4 -20.5 C 0 -22.5 5 -22 9 -20 C 14 -18.5 14.5 -14.5 11 -12 C 7 -9.5 2 -9.5 -3 -10 C -8 -9.5 -12.5 -11.5 -13 -15 Z" fill="${col}" stroke="${stroke}" stroke-width="1.85" stroke-linejoin="round" />
          <ellipse cx="0" cy="-15" rx="1.7" ry="1" fill="#DCE8A8" />
          <path d="M 0 -15 L -9 -16 M 0 -15 L 9 -16 M 0 -15 L -5 -19.5 M 0 -15 L 5 -19.5 M 0 -15 L 0 -11" fill="none" stroke="rgba(255,255,255,0.34)" stroke-width="1" stroke-linecap="round" />
        `;
      } else if (style === 'sakura_leaf') {
        inner = `
          <path d="M 0 0 L 0 -3 L -3.8 -6.5 L -2.8 -8.2 L -6.2 -12 L -4.8 -13.8 L -6.2 -17.8 L -3.8 -19.5 L 0 -25.5 L 3.8 -19.5 L 6.2 -17.8 L 4.8 -13.8 L 6.2 -12 L 2.8 -8.2 L 3.8 -6.5 L 0 -3 Z" fill="${col}" stroke="${stroke}" stroke-width="1.75" stroke-linejoin="round" />
          <path d="M 0 -3 L 0 -21.5 M 0 -8.5 L -3.2 -11.5 M 0 -10.5 L 3.2 -13.5 M 0 -14.5 L -3 -17.2 M 0 -16 L 2.8 -18.5" fill="none" stroke="rgba(45,42,36,0.28)" stroke-width="1.1" stroke-linecap="round" />
        `;
      } else {
        inner = `<path d="M 0 0 C -11 -6 -11 -20 0 -25 C 11 -20 11 -6 0 0 Z" fill="${col}" stroke="${stroke}" stroke-width="2.1" />
                 <path d="M 0 -3 L 0 -19" stroke="rgba(45,42,36,0.28)" stroke-width="1.3" stroke-linecap="round" />`;
      }
      return `<g transform="translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${ang.toFixed(1)}) scale(${sc.toFixed(2)})">${inner}</g>`;
    };

    const drawBellCorolla = (ox, oy, bCol = bloom, bCol2 = bloom2) => `
      <path d="M ${(ox - 4.8).toFixed(1)} ${(oy - 0.5).toFixed(1)} Q ${ox.toFixed(1)} ${(oy - 5).toFixed(1)} ${(ox + 4.8).toFixed(1)} ${(oy - 0.5).toFixed(1)} L ${(ox + 3.2).toFixed(1)} ${(oy + 2.5).toFixed(1)} L ${ox.toFixed(1)} ${(oy + 0.8).toFixed(1)} L ${(ox - 3.2).toFixed(1)} ${(oy + 2.5).toFixed(1)} Z" fill="${leaf}" stroke="${stroke}" stroke-width="1.45" stroke-linejoin="round" />
      <path d="M ${(ox - 4.5).toFixed(1)} ${(oy + 1.2).toFixed(1)} C ${(ox - 5.4).toFixed(1)} ${(oy + 8).toFixed(1)} ${(ox - 9.2).toFixed(1)} ${(oy + 12.5).toFixed(1)} ${(ox - 10.2).toFixed(1)} ${(oy + 14.8).toFixed(1)} C ${(ox - 7.4).toFixed(1)} ${(oy + 17.6).toFixed(1)} ${(ox - 4.6).toFixed(1)} ${(oy + 16.8).toFixed(1)} ${(ox - 3.1).toFixed(1)} ${(oy + 15.0).toFixed(1)} C ${(ox - 1.4).toFixed(1)} ${(oy + 18.0).toFixed(1)} ${(ox + 1.4).toFixed(1)} ${(oy + 18.0).toFixed(1)} ${(ox + 3.1).toFixed(1)} ${(oy + 15.0).toFixed(1)} C ${(ox + 4.6).toFixed(1)} ${(oy + 16.8).toFixed(1)} ${(ox + 7.4).toFixed(1)} ${(oy + 17.6).toFixed(1)} ${(ox + 10.2).toFixed(1)} ${(oy + 14.8).toFixed(1)} C ${(ox + 9.2).toFixed(1)} ${(oy + 12.5).toFixed(1)} ${(ox + 5.4).toFixed(1)} ${(oy + 8).toFixed(1)} ${(ox + 4.5).toFixed(1)} ${(oy + 1.2).toFixed(1)} C ${(ox + 2.8).toFixed(1)} ${(oy - 1.2).toFixed(1)} ${(ox - 2.8).toFixed(1)} ${(oy - 1.2).toFixed(1)} ${(ox - 4.5).toFixed(1)} ${(oy + 1.2).toFixed(1)} Z" fill="${bCol}" stroke="${stroke}" stroke-width="1.9" stroke-linejoin="round" />
      <path d="M ${(ox - 2.2).toFixed(1)} ${(oy + 3.2).toFixed(1)} Q ${(ox - 2.8).toFixed(1)} ${(oy + 9.5).toFixed(1)} ${(ox - 3.1).toFixed(1)} ${(oy + 14.6).toFixed(1)} M ${(ox + 2.2).toFixed(1)} ${(oy + 3.2).toFixed(1)} Q ${(ox + 2.8).toFixed(1)} ${(oy + 9.5).toFixed(1)} ${(ox + 3.1).toFixed(1)} ${(oy + 14.6).toFixed(1)}" fill="none" stroke="rgba(255,255,255,0.44)" stroke-width="1.15" stroke-linecap="round" />
      <line x1="${ox.toFixed(1)}" y1="${(oy + 16.4).toFixed(1)}" x2="${ox.toFixed(1)}" y2="${(oy + 18.9).toFixed(1)}" stroke="${stroke}" stroke-width="1.35" stroke-linecap="round" />
      <circle cx="${ox.toFixed(1)}" cy="${(oy + 19.8).toFixed(1)}" r="2.2" fill="${bCol2}" stroke="${stroke}" stroke-width="1.3" />
    `;

    // 3) Reusable hand-drawn bloom/fruit primitive (16 styles!)
    const drawBloom = (x, y, sc = 1, rot = 0, col = bloom, col2 = bloom2, style = dna.bloomStyle) => {
      let inner = '';
      if (style === 'sunflower') {
        const backPetals = Array.from({ length: 8 }).map((_, i) =>
          `<path d="M 0 -7 C -4.2 -13 -3.8 -21 0 -24.5 C 3.8 -21 4.2 -13 0 -7 Z" fill="${col2}" stroke="${stroke}" stroke-width="1.5" stroke-linejoin="round" transform="rotate(${i * 45 + 22.5})" />`
        ).join('');
        const frontPetals = Array.from({ length: 8 }).map((_, i) =>
          `<path d="M 0 -7 C -4.8 -13.5 -4.4 -22.5 0 -26 C 4.4 -22.5 4.8 -13.5 0 -7 Z" fill="${col}" stroke="${stroke}" stroke-width="1.65" stroke-linejoin="round" transform="rotate(${i * 45})" />`
        ).join('');
        const discFill = dna.isCanonical ? '#563922' : '#5D422A';
        inner = `
          ${backPetals}
          ${frontPetals}
          <circle cx="0" cy="0" r="10.6" fill="${discFill}" stroke="${stroke}" stroke-width="2.05" />
          <circle cx="0" cy="0" r="7.2" fill="none" stroke="rgba(246,211,88,0.42)" stroke-width="1.2" stroke-dasharray="2.2 2.6" />
          <circle cx="-3.2" cy="-2.2" r="1.35" fill="#F4D35E" />
          <circle cx="3.2" cy="-1.6" r="1.35" fill="#F4D35E" />
          <circle cx="0" cy="3.2" r="1.35" fill="#F4D35E" />
          <circle cx="-2.4" cy="2.6" r="1.15" fill="#E9B84A" />
          <circle cx="2.6" cy="2.4" r="1.15" fill="#E9B84A" />
        `;
      } else if (style === 'iris') {
        const beardCol = dna.isCanonical ? '#F6C844' : '#F6D365';
        inner = `
          <!-- Side & upper arched standards -->
          <path d="M -2 -1 C -13 -6 -15 -18 -5 -21 C -1 -22 1 -14 -2 -1 Z" fill="${col2}" stroke="${stroke}" stroke-width="1.8" stroke-linejoin="round" />
          <path d="M 2 -1 C 13 -6 15 -18 5 -21 C 1 -22 -1 -14 2 -1 Z" fill="${col2}" stroke="${stroke}" stroke-width="1.8" stroke-linejoin="round" />
          <path d="M 0 0 C -9 -8 -8 -23 0 -25 C 8 -23 9 -8 0 0 Z" fill="${col2}" stroke="${stroke}" stroke-width="1.95" stroke-linejoin="round" />
          <!-- 3 Drooping ruffled falls -->
          <path d="M -2 1 C -12 1 -20 9 -16 16 C -12 20 -4 14 -1 4 Z" fill="${col}" stroke="${stroke}" stroke-width="1.9" stroke-linejoin="round" />
          <path d="M 2 1 C 12 1 20 9 16 16 C 12 20 4 14 1 4 Z" fill="${col}" stroke="${stroke}" stroke-width="1.9" stroke-linejoin="round" />
          <path d="M 0 1 C -9 6 -10 19 0 22 C 10 19 9 6 0 1 Z" fill="${col}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round" />
          <!-- Signature golden Iris beards -->
          <path d="M -3 3 Q -9 7 -11 11" fill="none" stroke="${beardCol}" stroke-width="2.4" stroke-linecap="round" />
          <path d="M 3 3 Q 9 7 11 11" fill="none" stroke="${beardCol}" stroke-width="2.4" stroke-linecap="round" />
          <path d="M 0 3 L 0 12" fill="none" stroke="${beardCol}" stroke-width="2.8" stroke-linecap="round" />
        `;
      } else if (style === 'gerbera') {
        const outerRays = Array.from({ length: 14 }).map((_, i) =>
          `<path d="M 0 -5 C -3.1 -11 -2.9 -19.5 0 -22 C 2.9 -19.5 3.1 -11 0 -5 Z" fill="${col}" stroke="${stroke}" stroke-width="1.45" stroke-linejoin="round" transform="rotate(${(i * 360 / 14).toFixed(1)})" />`
        ).join('');
        const innerRays = Array.from({ length: 10 }).map((_, i) =>
          `<path d="M 0 -4 C -2.4 -8.5 -2.2 -14 0 -15.8 C 2.2 -14 2.4 -8.5 0 -4 Z" fill="${col2}" stroke="${stroke}" stroke-width="1.3" stroke-linejoin="round" transform="rotate(${(i * 36 + 18).toFixed(1)})" />`
        ).join('');
        inner = `
          ${outerRays}
          ${innerRays}
          <circle cx="0" cy="0" r="6.4" fill="#F6C94C" stroke="${stroke}" stroke-width="1.7" />
          <circle cx="0" cy="0" r="3.8" fill="#52341E" stroke="${stroke}" stroke-width="1.3" />
        `;
      } else if (style === 'tulip') {
        inner = `<path d="M -12 4 C -14 -11 -5 -19 0 -9 C 5 -19 14 -11 12 4 C 10 13 -10 13 -12 4 Z" fill="${col}" stroke="${stroke}" stroke-width="2.1" stroke-linejoin="round" />
                 <path d="M 0 -9 L 0 7" stroke="${stroke}" stroke-width="1.4" opacity="0.4" />`;
      } else if (style === 'rose') {
        inner = `
          <!-- Green calyx sepals -->
          <path d="M -9 10 Q -14 13 -16 9 Q -11 6 -6 8 M 9 10 Q 14 13 16 9 Q 11 6 6 8" fill="${leaf}" stroke="${stroke}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" />
          <!-- Outer cupped rose guard petals -->
          <path d="M -13 2 C -17 -8 -9 -17 0 -15 C 9 -17 17 -8 13 2 C 15 11 7 15 0 14 C -7 15 -15 11 -13 2 Z" fill="${col}" stroke="${stroke}" stroke-width="2.05" stroke-linejoin="round" />
          <!-- Layered velvet inner petals -->
          <path d="M -10 -2 C -10 -11 2 -13 8 -6 C 12 0 7 10 -1 10 C -8 10 -12 4 -10 -2 Z" fill="${col2}" fill-opacity="0.42" stroke="${stroke}" stroke-width="1.7" />
          <!-- Classic hand-drawn spiral rose heart -->
          <path d="M -6 -2 C -7 -8 4 -9 6 -3 C 8 4 -3 8 -7 2 C -4 -4 3 -4 3 0 C 3 2 0 3 -1 1" fill="none" stroke="${stroke}" stroke-width="1.85" stroke-linecap="round" />
        `;
      } else if (style === 'sakura') {
        const eyeCol = dna.isCanonical ? '#DF6186' : col2;
        const antherCol = dna.isCanonical ? '#F7D365' : col2;
        const petals = [0, 72, 144, 216, 288].map((a) =>
          `<path d="M 0 -1.2 C -7.4 -5.5 -8.4 -14.2 -2.3 -17.4 L 0 -14.2 L 2.3 -17.4 C 8.4 -14.2 7.4 -5.5 0 -1.2 Z" fill="${col}" stroke="${stroke}" stroke-width="1.55" stroke-linejoin="round" transform="rotate(${a})" />`
        ).join('');
        const throatBlush = [0, 72, 144, 216, 288].map((a) =>
          `<path d="M 0 -1.4 C -2.3 -4.2 -2.1 -7.6 0 -9.2 C 2.1 -7.6 2.3 -4.2 0 -1.4 Z" fill="${eyeCol}" opacity="0.48" transform="rotate(${a})" />`
        ).join('');
        const stamens = Array.from({ length: 10 }).map((_, i) => {
          const rad = (i * 36 * Math.PI) / 180;
          const len = i % 2 === 0 ? 6.1 : 4.7;
          const sx = (Math.sin(rad) * len).toFixed(1);
          const sy = (-Math.cos(rad) * len).toFixed(1);
          return `<line x1="0" y1="0" x2="${sx}" y2="${sy}" stroke="#7C364A" stroke-width="1.0" stroke-linecap="round" />
                  <circle cx="${sx}" cy="${sy}" r="1.05" fill="${antherCol}" stroke="${stroke}" stroke-width="0.65" />`;
        }).join('');
        inner = `${petals}${throatBlush}${stamens}<circle cx="0" cy="0" r="1.8" fill="${eyeCol}" stroke="${stroke}" stroke-width="0.9" />`;
      } else if (style === 'bell') {
        inner = `
          <path d="M 0 2 C 0 -8.5 9 -10.5 9 -4.5" fill="none" stroke="${stroke}" stroke-width="2.0" stroke-linecap="round" />
          ${drawBellCorolla(9, -4.5, col, col2)}
        `;
      } else if (style === 'lavender') {
        const florets = Array.from({ length: 5 }).map((_, i) => `
          <ellipse cx="-4.3" cy="${-i * 6.2}" rx="4.2" ry="2.8" fill="${col}" stroke="${stroke}" stroke-width="1.4" />
          <ellipse cx="4.3" cy="${-i * 6.2 + 2.2}" rx="4.2" ry="2.8" fill="${i % 2 ? col2 : col}" stroke="${stroke}" stroke-width="1.4" />
        `).join('');
        inner = `
          <path d="M 0 5 L 0 -28" fill="none" stroke="${stroke}" stroke-width="2.2" stroke-linecap="round" />
          <ellipse cx="0" cy="-28.5" rx="3.3" ry="4.3" fill="${col2}" stroke="${stroke}" stroke-width="1.4" />
          ${florets}
        `;
      } else if (style === 'lotus') {
        inner = `
          <!-- Layer 1: Back pointed lotus petals -->
          <path d="M -2 6 C -15 3 -23 -4 -22 -11 C -15 -11 -7 -5 -2 2 Z" fill="${col2}" stroke="${stroke}" stroke-width="1.65" stroke-linejoin="round" />
          <path d="M 2 6 C 15 3 23 -4 22 -11 C 15 -11 7 -5 2 2 Z" fill="${col2}" stroke="${stroke}" stroke-width="1.65" stroke-linejoin="round" />
          <path d="M -1 5 C -11 -2 -15 -14 -10 -21 C -4 -17 -1 -8 -1 5 Z" fill="${col2}" stroke="${stroke}" stroke-width="1.7" stroke-linejoin="round" />
          <path d="M 1 5 C 11 -2 15 -14 10 -21 C 4 -17 1 -8 1 5 Z" fill="${col2}" stroke="${stroke}" stroke-width="1.7" stroke-linejoin="round" />
          <path d="M 0 5 C -7.2 -4 -7.6 -17 0 -24 C 7.6 -17 7.2 -4 0 5 Z" fill="${col}" stroke="${stroke}" stroke-width="1.85" stroke-linejoin="round" />
          <path d="M 0 -20 L 0 -7" stroke="rgba(255,255,255,0.44)" stroke-width="1.15" stroke-linecap="round" />
          <!-- Layer 2: Sacred golden receptacle (gương sen) & golden stamens -->
          <path d="M -6 -3 L -7.5 -8.5 M -3.2 -3.5 L -4.2 -9.6 M 0 -3.8 L 0 -10.2 M 3.2 -3.5 L 4.2 -9.6 M 6 -3 L 7.5 -8.5" stroke="#E2A41E" stroke-width="1.35" stroke-linecap="round" />
          <circle cx="-7.5" cy="-8.8" r="1.05" fill="#FFF0A6" /><circle cx="-4.2" cy="-9.9" r="1.05" fill="#FFF0A6" /><circle cx="0" cy="-10.5" r="1.1" fill="#FFF0A6" /><circle cx="4.2" cy="-9.9" r="1.05" fill="#FFF0A6" /><circle cx="7.5" cy="-8.8" r="1.05" fill="#FFF0A6" />
          <ellipse cx="0" cy="-3.2" rx="6.2" ry="2.6" fill="#F2BE38" stroke="${stroke}" stroke-width="1.4" />
          <circle cx="-2.3" cy="-3.3" r="0.75" fill="#8C6414" /><circle cx="0" cy="-2.8" r="0.75" fill="#8C6414" /><circle cx="2.3" cy="-3.3" r="0.75" fill="#8C6414" />
          <!-- Layer 3: Spreading lateral & cupped front boat-shaped petals -->
          <path d="M -1 7 C -14 7.5 -24 2 -24 -4 C -16 -6 -8 -1 -1 4 Z" fill="${col}" stroke="${stroke}" stroke-width="1.75" stroke-linejoin="round" />
          <path d="M 1 7 C 14 7.5 24 2 24 -4 C 16 -6 8 -1 1 4 Z" fill="${col}" stroke="${stroke}" stroke-width="1.75" stroke-linejoin="round" />
          <path d="M -1 8 C -11 6 -15 -4 -9 -11.5 C -3.8 -7.5 -1 -1 -1 8 Z" fill="${col}" stroke="${stroke}" stroke-width="1.8" stroke-linejoin="round" />
          <path d="M 1 8 C 11 6 15 -4 9 -11.5 C 3.8 -7.5 1 -1 1 8 Z" fill="${col}" stroke="${stroke}" stroke-width="1.8" stroke-linejoin="round" />
          <path d="M 0 8.8 C -7.4 7.6 -8.2 -1.8 0 -9.2 C 8.2 -1.8 7.4 7.6 0 8.8 Z" fill="${col2}" stroke="${stroke}" stroke-width="1.85" stroke-linejoin="round" />
          <path d="M 0 7.2 C -4.6 5.8 -5.2 -0.8 0 -7.2 C 5.2 -0.8 4.6 5.8 0 7.2 Z" fill="${col}" opacity="0.56" />
          <!-- Layer 4: Basal guard petals & green receptacle cup -->
          <path d="M -2.5 8.2 C -8.5 11.2 -13.5 11 -15.5 8 C -10.5 6.2 -5.5 6.4 -1.8 7.6 Z" fill="${col2}" stroke="${stroke}" stroke-width="1.45" stroke-linejoin="round" />
          <path d="M 2.5 8.2 C 8.5 11.2 13.5 11 15.5 8 C 10.5 6.2 5.5 6.4 1.8 7.6 Z" fill="${col2}" stroke="${stroke}" stroke-width="1.45" stroke-linejoin="round" />
          <path d="M -3.8 8.4 Q 0 11.4 3.8 8.4 Z" fill="${leaf}" stroke="${stroke}" stroke-width="1.5" stroke-linejoin="round" />
        `;
      } else if (style === 'starflower') {
        const pts = [0, 72, 144, 216, 288].map((a) =>
          `<path d="M 0 0 L -4.2 -7 L 0 -17 L 4.2 -7 Z" fill="${col}" stroke="${stroke}" stroke-width="1.6" stroke-linejoin="round" transform="rotate(${a})" />`
        ).join('');
        inner = `${pts}<circle cx="0" cy="0" r="4" fill="${col2}" stroke="${stroke}" stroke-width="1.6" />`;
      } else if (style === 'hydrangea') {
        const florets = [
          [-8, -5, col], [8, -5, col], [0, -10, col2], [-9, 4, col2], [9, 4, col2], [0, 2, col], [0, 8, col]
        ];
        inner = florets.map(([fx, fy, fc]) =>
          `<circle cx="${fx}" cy="${fy}" r="6.2" fill="${fc}" stroke="${stroke}" stroke-width="1.6" />`
        ).join('') + `<circle cx="0" cy="0" r="2" fill="#FFF8E7" />`;
      } else if (style === 'dandelion') {
        const spokes = Array.from({ length: 10 }).map((_, i) => {
          const a = (i * 36 * Math.PI) / 180;
          const x2 = Math.cos(a) * 14;
          const y2 = Math.sin(a) * 14;
          return `<line x1="0" y1="0" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${stroke}" stroke-width="1.3" opacity="0.55" />
                  <circle cx="${x2.toFixed(1)}" cy="${y2.toFixed(1)}" r="2.2" fill="#FFFDF7" stroke="${stroke}" stroke-width="1.1" />`;
        }).join('');
        inner = `<circle cx="0" cy="0" r="14" fill="${col}" opacity="0.28" />${spokes}<circle cx="0" cy="0" r="4.2" fill="${col2}" stroke="${stroke}" stroke-width="1.6" />`;
      } else if (style === 'berries') {
        inner = `
          <circle cx="-7" cy="4" r="6.5" fill="${col}" stroke="${stroke}" stroke-width="1.9" />
          <circle cx="7" cy="3" r="6.5" fill="${col}" stroke="${stroke}" stroke-width="1.9" />
          <circle cx="0" cy="-5" r="7" fill="${col2}" stroke="${stroke}" stroke-width="1.9" />
          <circle cx="-2" cy="-7" r="1.8" fill="rgba(255,255,255,0.75)" />
          <circle cx="5" cy="1" r="1.5" fill="rgba(255,255,255,0.7)" />
        `;
      } else if (style === 'poppy') {
        const p = [0, 90, 180, 270].map((a) =>
          `<circle cx="0" cy="-8" r="8.5" fill="${col}" stroke="${stroke}" stroke-width="1.8" transform="rotate(${a})" />`
        ).join('');
        inner = `${p}<circle cx="0" cy="0" r="5.2" fill="#3B312B" stroke="${stroke}" stroke-width="1.6" />
                 <circle cx="-1.5" cy="-1.5" r="1.2" fill="#F4D35E" /><circle cx="2" cy="1" r="1.2" fill="#F4D35E" />`;
      } else if (style === 'lantern') {
        inner = `
          <path d="M 0 -10 C -11 -4 -12 8 0 15 C 12 8 11 -4 0 -10 Z" fill="${col}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round" />
          <path d="M 0 -10 C -5 -3 -5 7 0 14 M 0 -10 C 5 -3 5 7 0 14" fill="none" stroke="${stroke}" stroke-width="1.2" opacity="0.45" />
          <circle cx="0" cy="2" r="3.5" fill="${col2}" opacity="0.85" />
        `;
      } else {
        // daisy
        const p = [0, 60, 120, 180, 240, 300].map((a) =>
          `<ellipse cx="0" cy="-10" rx="4.8" ry="7.4" fill="${col}" stroke="${stroke}" stroke-width="1.7" transform="rotate(${a})" />`
        ).join('');
        inner = `${p}<circle cx="0" cy="0" r="4.8" fill="${col2}" stroke="${stroke}" stroke-width="1.7" />`;
      }
      return `<g transform="translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${rot.toFixed(1)}) scale(${sc.toFixed(2)})">${inner}</g>`;
    };

    // 4) Finishing magical accents for fully grown Stage 4 plants (6 styles!)
    const drawAccent = () => {
      if (dna.accent === 'none') return '';
      if (dna.accent === 'butterflies') {
        return `
          <g transform="translate(152,52) rotate(-14)">
            <ellipse cx="-6" cy="-4" rx="6.5" ry="4.5" fill="${bloom2}" stroke="${stroke}" stroke-width="1.5" />
            <ellipse cx="6" cy="-4" rx="6.5" ry="4.5" fill="${bloom2}" stroke="${stroke}" stroke-width="1.5" />
            <ellipse cx="-4.5" cy="3" rx="4.5" ry="3.2" fill="${bloom}" stroke="${stroke}" stroke-width="1.4" />
            <ellipse cx="4.5" cy="3" rx="4.5" ry="3.2" fill="${bloom}" stroke="${stroke}" stroke-width="1.4" />
            <line x1="0" y1="-6" x2="0" y2="6" stroke="${stroke}" stroke-width="1.8" stroke-linecap="round" />
          </g>
        `;
      }
      if (dna.accent === 'fireflies') {
        return `
          <circle cx="48" cy="64" r="5" fill="#F4D35E" opacity="0.32" /><circle cx="48" cy="64" r="2.3" fill="#FFF7C2" stroke="${stroke}" stroke-width="0.9" />
          <circle cx="154" cy="48" r="5.5" fill="#F4D35E" opacity="0.30" /><circle cx="154" cy="48" r="2.4" fill="#FFF7C2" stroke="${stroke}" stroke-width="0.9" />
          <circle cx="144" cy="96" r="4" fill="#F4D35E" opacity="0.28" /><circle cx="144" cy="96" r="1.9" fill="#FFF7C2" />
        `;
      }
      if (dna.accent === 'floating_petals') {
        return `
          <ellipse cx="48" cy="72" rx="4.5" ry="2.6" transform="rotate(-32 48 72)" fill="${bloom}" stroke="${stroke}" stroke-width="1.2" opacity="0.88" />
          <ellipse cx="152" cy="62" rx="4.2" ry="2.4" transform="rotate(28 152 62)" fill="${bloom2}" stroke="${stroke}" stroke-width="1.2" opacity="0.88" />
          <ellipse cx="60" cy="40" rx="3.4" ry="2" transform="rotate(18 60 40)" fill="${bloom}" opacity="0.78" />
        `;
      }
      if (dna.accent === 'mini_mushroom') {
        return `
          <g transform="translate(120,148)">
            <rect x="-2.8" y="-8" width="5.6" height="9" rx="2.5" fill="#FFF5E4" stroke="${stroke}" stroke-width="1.6" />
            <path d="M -9 -7 C -9 -17 9 -17 9 -7 Z" fill="${bloom}" stroke="${stroke}" stroke-width="1.7" />
            <circle cx="-3" cy="-11" r="1.4" fill="#FFFFFF" /><circle cx="3" cy="-10" r="1.2" fill="#FFFFFF" />
          </g>
        `;
      }
      if (dna.accent === 'dew_drops') {
        return `
          <path d="M 46 54 L 49 48 L 52 54 L 58 57 L 52 60 L 49 66 L 46 60 L 40 57 Z" fill="#89C9F2" stroke="${stroke}" stroke-width="1.1" opacity="0.85" />
          <ellipse cx="80" cy="151" rx="5.5" ry="3.2" fill="#C7C2B6" stroke="${stroke}" stroke-width="1.5" />
          <circle cx="152" cy="54" r="3" fill="${bloom2}" opacity="0.72" />
        `;
      }
      return `
        <path d="M 46 56 L 50 48 L 54 56 L 62 60 L 54 64 L 50 72 L 46 64 L 38 60 Z" fill="#F4D35E" stroke="${stroke}" stroke-width="1.3" opacity="0.88" />
        <circle cx="152" cy="52" r="3.5" fill="${bloom}" opacity="0.72" />
        <circle cx="144" cy="36" r="2.2" fill="#F4D35E" opacity="0.85" />
      `;
    };

    // 4b) Artistic Hand-Drawn Bonsai Primitives (Cloud foliage pads, blossom buds, tapered woody trunks & all 3 styles!)
    const drawBonsaiCloud = (cx, cy, rx, ry, colMain, colLight, rot = 0) => {
      const px = (u) => (u * rx).toFixed(1);
      const py = (v) => (v * ry).toFixed(1);
      const outer = `M ${px(-0.92)} ${py(0.32)} C ${px(-1.08)} ${py(0.04)} ${px(-0.94)} ${py(-0.46)} ${px(-0.58)} ${py(-0.52)} C ${px(-0.48)} ${py(-0.92)} ${px(-0.08)} ${py(-1.06)} ${px(0.14)} ${py(-0.84)} C ${px(0.36)} ${py(-1.02)} ${px(0.76)} ${py(-0.80)} ${px(0.74)} ${py(-0.44)} C ${px(1.06)} ${py(-0.34)} ${px(1.08)} ${py(0.14)} ${px(0.86)} ${py(0.36)} C ${px(0.56)} ${py(0.56)} ${px(0.20)} ${py(0.50)} ${px(0)} ${py(0.46)} C ${px(-0.24)} ${py(0.54)} ${px(-0.68)} ${py(0.54)} ${px(-0.92)} ${py(0.32)} Z`;
      const hi = `M ${px(-0.66)} ${py(-0.20)} C ${px(-0.54)} ${py(-0.72)} ${px(-0.10)} ${py(-0.88)} ${px(0.13)} ${py(-0.64)} C ${px(0.35)} ${py(-0.80)} ${px(0.64)} ${py(-0.58)} ${px(0.60)} ${py(-0.24)} C ${px(0.32)} ${py(-0.36)} ${px(-0.28)} ${py(-0.36)} ${px(-0.66)} ${py(-0.20)} Z`;
      const shade = `M ${px(-0.82)} ${py(0.24)} C ${px(-0.46)} ${py(0.16)} ${px(0.44)} ${py(0.16)} ${px(0.78)} ${py(0.26)} C ${px(0.50)} ${py(0.48)} ${px(-0.50)} ${py(0.48)} ${px(-0.82)} ${py(0.24)} Z`;
      const tex = `<path d="M ${px(-0.48)} ${py(-0.08)} Q ${px(-0.34)} ${py(-0.26)} ${px(-0.19)} ${py(-0.08)} M ${px(0.08)} ${py(-0.22)} Q ${px(0.24)} ${py(-0.40)} ${px(0.40)} ${py(-0.20)} M ${px(-0.14)} ${py(0.12)} Q ${px(0.02)} ${py(-0.04)} ${px(0.18)} ${py(0.12)}" fill="none" stroke="rgba(30,46,26,0.28)" stroke-width="1.35" stroke-linecap="round" />`;
      return `
        <g transform="translate(${cx.toFixed(1)},${cy.toFixed(1)}) rotate(${rot})">
          <path d="${outer}" fill="${colMain}" stroke="${stroke}" stroke-width="2.15" stroke-linejoin="round" />
          <path d="${hi}" fill="${colLight}" opacity="0.58" />
          <path d="${shade}" fill="rgba(24,42,24,0.18)" />
          ${tex}
          <path d="${outer}" fill="none" stroke="${stroke}" stroke-width="2.15" stroke-linejoin="round" />
        </g>
      `;
    };

    const drawBonsaiBud = (x, y, ang = 0, col = bloom) => `
      <g transform="translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${ang})">
        <path d="M 0 3 C -3.6 0.8 -3.6 -5.2 0 -8.2 C 3.6 -5.2 3.6 0.8 0 3 Z" fill="${col}" stroke="${stroke}" stroke-width="1.45" stroke-linejoin="round" />
        <path d="M -2.5 2.4 Q 0 0.5 2.5 2.4" fill="none" stroke="${leaf}" stroke-width="1.5" stroke-linecap="round" />
      </g>
    `;

    const buildBonsaiStageMarkup = (st) => {
      const bark = '#8D6445';
      const barkShade = '#67462E';
      const barkLine = '#432D1D';
      const soilY = (dna.potShape === 'tall') ? 149 : (['terracotta', 'striped', 'amphora'].includes(dna.potShape) ? 152 : 156);
      const dy = soilY - 156;
      const rootMoss = (rx, ry, rw) => `
        <ellipse cx="${rx}" cy="${ry + 1}" rx="${rw}" ry="4.5" fill="#7CA35A" stroke="${stroke}" stroke-width="1.4" opacity="0.92" />
      `;
      let inner = '';

      if (dna.form === 'bonsai_cascade') {
        // Kengai / Semi-Cascade Bonsai
        if (st === 1) {
          inner = `
            ${rootMoss(88, 156, 11)}
            <path d="M 83 157 C 84 146 86 135 90 126 C 93 120 96 117 99 115 L 101.5 117.5 C 98 121 95.5 126 94 133 C 92 142 93 150 95 157 C 91 158.5 86.5 158.5 83 157 Z" fill="${bark}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round" />
            <path d="M 92 133 Q 102 128 108 131" fill="none" stroke="${stroke}" stroke-width="2.1" stroke-linecap="round" />
            ${drawBonsaiCloud(99, 110, 17, 10.5, leaf, leaf2, -6)}
            ${drawBonsaiCloud(111, 130, 10, 6.5, leaf2, leaf, 12)}
            ${drawBonsaiBud(105, 102, 16, bloom)}
          `;
        } else if (st === 2) {
          inner = `
            ${rootMoss(86, 156, 15)}
            <path d="M 74 157 C 79 152 81 143 80 130 C 79 116 82 103 86 94 L 93 95 C 91 103 91 107 95 107 C 106 105 117 104 126 109 L 124 114 C 115 110 105 112 96 116 C 92 120 90 132 92 144 C 94 151 98 154 101 157 C 94 158.5 81 158.5 74 157 Z" fill="${bark}" stroke="${stroke}" stroke-width="2.2" stroke-linejoin="round" />
            <path d="M 85 148 C 85 134 86 121 89 108 M 96 110 Q 108 108 119 111" fill="none" stroke="${barkLine}" stroke-width="1.3" stroke-linecap="round" opacity="0.65" />
            ${drawBonsaiCloud(86, 87, 24, 14, leaf, leaf2, -4)}
            ${drawBonsaiCloud(128, 109, 21, 12.5, leaf2, leaf, 12)}
            ${drawBonsaiBud(79, 78, -14, bloom)}
            ${drawBonsaiBud(94, 80, 12, bloom2)}
            ${drawBonsaiBud(134, 101, 20, bloom)}
          `;
        } else if (st === 3) {
          inner = `
            ${rootMoss(85, 156, 17)}
            <path d="M 71 157 C 77 151 79 140 77 125 C 75 109 78 93 82 81 L 90 83 C 88 94 88 100 94 99 C 110 95 128 98 144 122 L 138 126 C 125 108 110 105 97 110 C 90 113 89 128 92 142 C 94 150 98 154 102 157 C 93 158.8 78 158.8 71 157 Z" fill="${bark}" stroke="${stroke}" stroke-width="2.25" stroke-linejoin="round" />
            <path d="M 83 149 C 82 132 83 115 86 96 M 95 103 C 111 99 124 104 136 119" fill="none" stroke="${barkLine}" stroke-width="1.35" stroke-linecap="round" opacity="0.65" />
            ${drawBonsaiCloud(114, 92, 22, 13, leaf2, leaf, 6)}
            ${drawBonsaiCloud(82, 74, 27, 15.5, leaf, leaf2, -4)}
            ${drawBonsaiCloud(142, 124, 24, 14, leaf, leaf2, 18)}
            ${drawBonsaiBud(73, 64, -14, bloom)}
            ${drawBonsaiBud(91, 66, 12, bloom2)}
            ${drawBonsaiBud(118, 84, 8, bloom)}
            ${drawBonsaiBud(148, 115, 22, bloom)}
            ${drawBonsaiBud(138, 128, 30, bloom2)}
          `;
        } else {
          inner = `
            ${rootMoss(84, 156, 19)}
            <path d="M 68 157 C 75 151 77 139 74 122 C 71 104 75 86 80 73 L 89 75 C 86 87 87 95 94 93 C 113 88 134 96 146 119 C 151 129 154 139 156 146 L 149 147 C 146 138 142 128 137 120 C 125 103 109 101 96 107 C 89 111 88 128 91 142 C 94 150 98 154 103 157 C 93 159 76 159 68 157 Z" fill="${bark}" stroke="${stroke}" stroke-width="2.3" stroke-linejoin="round" />
            <path d="M 88 106 C 89 124 91 141 96 153 C 99 155 101 156 103 157 C 98 157.5 93 157.5 89 156 C 85 144 84 126 86 108 Z" fill="${barkShade}" opacity="0.44" />
            <path d="M 81 149 C 80 130 81 110 85 88 M 94 98 C 112 94 128 101 141 120" fill="none" stroke="${barkLine}" stroke-width="1.35" stroke-linecap="round" opacity="0.65" />
            <path d="M 76 156 Q 71 158 66 157 M 96 155 Q 102 158 107 156" fill="none" stroke="${stroke}" stroke-width="1.9" stroke-linecap="round" />
            ${drawBonsaiCloud(116, 86, 25, 14, leaf2, leaf, 6)}
            ${drawBonsaiCloud(79, 66, 30, 17, leaf, leaf2, -4)}
            ${drawBonsaiCloud(144, 114, 26, 15, leaf, leaf2, 16)}
            ${drawBonsaiCloud(154, 145, 21, 12.5, leaf2, leaf, 20)}
            ${drawBloom(68, 60, 0.56, -12, bloom, bloom2)}
            ${drawBloom(88, 63, 0.52, 10, bloom2, bloom)}
            ${drawBloom(118, 82, 0.52, 8, bloom, bloom2)}
            ${drawBloom(144, 109, 0.56, 16, bloom, bloom2)}
            ${drawBloom(156, 141, 0.50, 22, bloom2, bloom)}
            <ellipse cx="116" cy="155" rx="3.4" ry="2" transform="rotate(-14 116 155)" fill="${bloom}" stroke="${stroke}" stroke-width="1" />
          `;
        }
      } else if (dna.form === 'bonsai_windswept') {
        // Fukinagashi Windswept Bonsai
        if (st === 1) {
          inner = `
            ${rootMoss(88, 156, 11)}
            <path d="M 83 157 C 87 146 93 136 100 126 C 104 121 107 118 110 116 L 112 119 C 107 123 103 129 99 136 C 95 144 94 150 95 157 C 91 158.5 86 158.5 83 157 Z" fill="${bark}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round" />
            ${drawBonsaiCloud(112, 111, 18, 10.5, leaf, leaf2, -12)}
            ${drawBonsaiBud(120, 104, 24, bloom)}
          `;
        } else if (st === 2) {
          inner = `
            ${rootMoss(85, 156, 15)}
            <path d="M 73 157 C 79 151 84 141 90 128 C 97 112 110 99 124 89 L 128 94 C 116 103 106 115 100 130 C 96 141 97 151 100 157 C 92 158.5 80 158.5 73 157 Z" fill="${bark}" stroke="${stroke}" stroke-width="2.2" stroke-linejoin="round" />
            <path d="M 96 120 Q 84 114 78 110 M 109 106 Q 124 102 135 103" fill="none" stroke="${stroke}" stroke-width="2.4" stroke-linecap="round" />
            <path d="M 87 148 C 93 132 103 114 118 98" fill="none" stroke="${barkLine}" stroke-width="1.3" stroke-linecap="round" opacity="0.65" />
            ${drawBonsaiCloud(82, 107, 19, 11.5, leaf2, leaf, -10)}
            ${drawBonsaiCloud(135, 102, 20, 11.5, leaf, leaf2, -8)}
            ${drawBonsaiCloud(125, 82, 24, 14, leaf, leaf2, -12)}
            ${drawBonsaiBud(118, 74, -8, bloom)}
            ${drawBonsaiBud(134, 74, 18, bloom2)}
            ${drawBonsaiBud(142, 96, 22, bloom)}
          `;
        } else if (st === 3) {
          inner = `
            ${rootMoss(84, 156, 17)}
            <path d="M 70 157 C 78 150 84 139 91 124 C 100 105 116 88 134 75 L 138 80 C 122 93 109 109 101 128 C 97 139 98 150 102 157 C 92 158.8 78 158.8 70 157 Z" fill="${bark}" stroke="${stroke}" stroke-width="2.25" stroke-linejoin="round" />
            <path d="M 95 120 Q 80 112 73 107 M 112 102 Q 130 96 146 95" fill="none" stroke="${stroke}" stroke-width="2.6" stroke-linecap="round" />
            ${drawBonsaiCloud(76, 104, 21, 12.5, leaf2, leaf, -10)}
            ${drawBonsaiCloud(110, 86, 24, 13.5, leaf, leaf2, -10)}
            ${drawBonsaiCloud(146, 92, 24, 13.5, leaf2, leaf, -8)}
            ${drawBonsaiCloud(132, 66, 28, 16, leaf, leaf2, -12)}
            ${drawBonsaiBud(124, 57, -6, bloom)}
            ${drawBonsaiBud(140, 58, 18, bloom2)}
            ${drawBonsaiBud(152, 84, 20, bloom)}
            ${drawBonsaiBud(108, 78, 8, bloom)}
          `;
        } else {
          inner = `
            ${rootMoss(82, 156, 19)}
            <path d="M 67 157 C 76 150 83 138 91 120 C 101 99 118 81 135 66 L 140 71 C 125 85 111 103 103 124 C 98 138 99 150 104 157 C 93 159 75 159 67 157 Z" fill="${bark}" stroke="${stroke}" stroke-width="2.3" stroke-linejoin="round" />
            <path d="M 101 122 C 97 136 98 148 103 157 C 98 157.8 93 157.5 89 156 C 90 143 93 130 98 119 Z" fill="${barkShade}" opacity="0.45" />
            <path d="M 94 118 Q 78 109 70 104 M 112 98 Q 134 90 150 91" fill="none" stroke="${stroke}" stroke-width="7.4" stroke-linecap="round" />
            <path d="M 94 118 Q 78 109 70 104 M 112 98 Q 134 90 150 91" fill="none" stroke="${bark}" stroke-width="3.4" stroke-linecap="round" />
            <path d="M 85 148 C 93 130 106 108 126 83" fill="none" stroke="${barkLine}" stroke-width="1.35" stroke-linecap="round" opacity="0.65" />
            ${drawBonsaiCloud(75, 102, 22, 13, leaf2, leaf, -10)}
            ${drawBonsaiCloud(110, 82, 27, 15, leaf, leaf2, -10)}
            ${drawBonsaiCloud(148, 88, 26, 14.5, leaf2, leaf, -8)}
            ${drawBonsaiCloud(132, 54, 32, 17.5, leaf, leaf2, -12)}
            ${drawBloom(70, 97, 0.48, -14, bloom2, bloom)}
            ${drawBloom(104, 77, 0.54, -8, bloom, bloom2)}
            ${drawBloom(150, 83, 0.54, 14, bloom, bloom2)}
            ${drawBloom(123, 49, 0.60, -10, bloom, bloom2)}
            ${drawBloom(142, 51, 0.54, 14, bloom2, bloom)}
            <ellipse cx="164" cy="66" rx="4" ry="2.2" transform="rotate(-18 164 66)" fill="${bloom}" stroke="${stroke}" stroke-width="1.1" opacity="0.88" />
            <ellipse cx="172" cy="78" rx="3.4" ry="1.9" transform="rotate(-10 172 78)" fill="${bloom2}" opacity="0.82" />
            <ellipse cx="122" cy="155" rx="3.4" ry="2" transform="rotate(14 122 155)" fill="${bloom}" stroke="${stroke}" stroke-width="1" />
          `;
        }
      } else {
        // Classic Moyogi Informal Upright S-Curve Bonsai (signature style + Care Guide star!)
        if (st === 1) {
          inner = `
            ${rootMoss(100, 156, 12)}
            <path d="M 94.5 157 C 93.5 147 91.5 137 95 127 C 97 121 98.5 117 100 113 L 103.5 114.5 C 102 120 100.5 125 99.5 131 C 99 140 102 148 105.5 157 C 102 158.5 97.5 158.5 94.5 157 Z" fill="${bark}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round" />
            <path d="M 95 135 Q 86 131 82 126" fill="none" stroke="${stroke}" stroke-width="2.1" stroke-linecap="round" />
            ${drawBonsaiCloud(80, 123, 11.5, 7.5, leaf2, leaf, -10)}
            ${drawBonsaiCloud(102, 108, 18.5, 11.5, leaf, leaf2, 4)}
            ${drawBonsaiBud(108, 100, 14, bloom)}
            <path d="M 96 100 Q 94 94 98 93 Q 100 97 96 100 Z" fill="${leaf2}" stroke="${stroke}" stroke-width="1.3" />
          `;
        } else if (st === 2) {
          inner = `
            ${rootMoss(100, 156, 16)}
            <path d="M 86 157 C 92 151 94 142 89 131 C 85 122 93 111 98 101 C 100 95 97 90 95 85 L 101 84 C 104 91 108 98 106 107 C 103 116 97 123 99 132 C 101 142 106 151 114 157 C 106 159 94 159 86 157 Z" fill="${bark}" stroke="${stroke}" stroke-width="2.2" stroke-linejoin="round" />
            <path d="M 91 124 Q 78 117 71 111 M 104 105 Q 116 99 124 96" fill="none" stroke="${stroke}" stroke-width="6.6" stroke-linecap="round" />
            <path d="M 91 124 Q 78 117 71 111 M 104 105 Q 116 99 124 96" fill="none" stroke="${bark}" stroke-width="2.8" stroke-linecap="round" />
            <path d="M 96 149 C 93 137 94 125 99 112" fill="none" stroke="${barkLine}" stroke-width="1.3" stroke-linecap="round" opacity="0.65" />
            ${drawBonsaiCloud(69, 107, 22, 13, leaf, leaf2, -4)}
            ${drawBonsaiCloud(127, 92, 21.5, 12.5, leaf2, leaf, 5)}
            ${drawBonsaiCloud(98, 75, 25.5, 14.5, leaf, leaf2, 0)}
            ${drawBonsaiBud(63, 98, -14, bloom)}
            ${drawBonsaiBud(132, 83, 14, bloom2)}
            ${drawBonsaiBud(90, 66, -10, bloom)}
            ${drawBonsaiBud(107, 67, 12, bloom)}
          `;
        } else if (st === 3) {
          inner = `
            ${rootMoss(100, 156, 19)}
            <path d="M 83 157 C 90 150 92 140 86 128 C 82 118 93 107 103 96 C 108 90 104 79 97 69 L 103 67 C 111 77 116 89 111 101 C 106 111 96 119 99 130 C 102 141 108 150 117 157 C 108 159.2 92 159.2 83 157 Z" fill="${bark}" stroke="${stroke}" stroke-width="2.25" stroke-linejoin="round" />
            <path d="M 89 122 Q 73 114 64 107 M 108 102 Q 123 95 133 90 M 100 84 Q 87 77 79 73" fill="none" stroke="${stroke}" stroke-width="7.0" stroke-linecap="round" />
            <path d="M 89 122 Q 73 114 64 107 M 108 102 Q 123 95 133 90 M 100 84 Q 87 77 79 73" fill="none" stroke="${bark}" stroke-width="3.2" stroke-linecap="round" />
            <path d="M 94 150 C 90 137 92 123 102 108" fill="none" stroke="${barkLine}" stroke-width="1.35" stroke-linecap="round" opacity="0.65" />
            ${drawBonsaiCloud(78, 70, 22, 13, leaf2, leaf, -5)}
            ${drawBonsaiCloud(62, 102, 25, 14.5, leaf, leaf2, -4)}
            ${drawBonsaiCloud(136, 87, 25, 14.5, leaf2, leaf, 5)}
            ${drawBonsaiCloud(103, 55, 30, 17, leaf, leaf2, 0)}
            ${drawBonsaiBud(54, 93, -16, bloom)}
            ${drawBonsaiBud(70, 94, 10, bloom2)}
            ${drawBonsaiBud(130, 78, -8, bloom)}
            ${drawBonsaiBud(144, 80, 16, bloom2)}
            ${drawBonsaiBud(74, 62, -12, bloom)}
            ${drawBonsaiBud(94, 46, -10, bloom)}
            ${drawBonsaiBud(112, 47, 12, bloom)}
          `;
        } else {
          inner = `
            ${rootMoss(100, 156, 22)}
            <!-- Sculpted tapered Moyogi woody trunk with splayed nebari roots -->
            <path d="M 80 157 C 89 150 91 139 85 126 C 80 115 92 104 103 93 C 109 86 104 74 96 62 L 103 59 C 112 72 118 85 113 98 C 108 110 97 119 100 130 C 103 141 110 150 120 157 C 113 159 106 157 100 158.5 C 94 157 87 159 80 157 Z" fill="${bark}" stroke="${stroke}" stroke-width="2.3" stroke-linejoin="round" />
            <!-- Cylindrical bark shading on underside of curve -->
            <path d="M 101 124 C 103 137 108 148 117 156 C 112 157.5 107 157 103 156 C 98 146 95 135 97 124 C 98 116 106 108 111 98 C 112 106 104 115 101 124 Z" fill="${barkShade}" opacity="0.45" />
            <!-- Tapered woody boughs supporting each foliage cloud pad -->
            <path d="M 88 122 C 77 116 66 111 58 104 L 61 100 C 70 105 80 110 91 115 Z" fill="${bark}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round" />
            <path d="M 111 103 C 122 97 132 92 140 87 L 137 83 C 128 87 118 92 108 96 Z" fill="${bark}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round" />
            <path d="M 101 82 C 91 77 82 73 75 69 L 78 65 C 86 68 95 72 104 76 Z" fill="${bark}" stroke="${stroke}" stroke-width="1.9" stroke-linejoin="round" />
            <!-- Fine hand-drawn bark grain strokes & root toes -->
            <path d="M 93 150 C 89 138 91 125 99 112 M 106 98 C 110 89 108 80 103 71" fill="none" stroke="${barkLine}" stroke-width="1.35" stroke-linecap="round" opacity="0.65" />
            <path d="M 85 156 Q 80 158 75 156.5 M 115 156 Q 120 158 125 156.5 M 100 153 L 100 158" fill="none" stroke="${stroke}" stroke-width="1.8" stroke-linecap="round" />
            <!-- 4 Tiered Sculpted Bonsai Cloud Foliage Pads (back to front) -->
            ${drawBonsaiCloud(76, 67, 24.5, 14, leaf2, leaf, -5)}
            ${drawBonsaiCloud(58, 99, 27.5, 15.5, leaf, leaf2, -4)}
            ${drawBonsaiCloud(140, 84, 27.5, 15.5, leaf2, leaf, 5)}
            ${drawBonsaiCloud(105, 48, 34.5, 19.5, leaf, leaf2, 0)}
            <!-- Delicate Clustered Blossoms tucked into every cloud tier -->
            ${drawBloom(48, 95, 0.54, -14, bloom, bloom2)}
            ${drawBloom(66, 91, 0.46, 12, bloom2, bloom)}
            ${drawBloom(132, 77, 0.54, -8, bloom, bloom2)}
            ${drawBloom(150, 82, 0.48, 16, bloom2, bloom)}
            ${drawBloom(70, 62, 0.48, -12, bloom, bloom2)}
            ${drawBloom(93, 42, 0.62, -10, bloom, bloom2)}
            ${drawBloom(116, 45, 0.56, 12, bloom, bloom2)}
            ${drawBloom(105, 53, 0.44, 4, bloom2, bloom)}
            ${drawBonsaiBud(83, 48, -18, bloom)}
            ${drawBonsaiBud(126, 48, 20, bloom)}
            ${!dna.isCanonical ? `${drawLeaf(79, 117, -64, 0.56, leaf2)}${drawLeaf(121, 98, 62, 0.56, leaf)}` : ''}
            <!-- Fallen blossom petal resting softly on the moss -->
            <ellipse cx="124" cy="155" rx="3.6" ry="2.1" transform="rotate(-16 124 155)" fill="${bloom}" stroke="${stroke}" stroke-width="1" />
          `;
        }
      }

      return `<g transform="translate(0,${dy.toFixed(1)})">${inner}</g>`;
    };

    // 4c) True-to-life Sacred Lotus, Sakura Tree & Arching Bellflower Stage Builders + Bezier helper
    const qBezPt = (x0, y0, cx, cy, x1, y1, t) => {
      const u = 1 - t;
      return {
        x: u * u * x0 + 2 * u * t * cx + t * t * x1,
        y: u * u * y0 + 2 * u * t * cy + t * t * y1
      };
    };

    const getPotOpeningSpec = () => {
      switch (dna.potShape) {
        case 'tall':        return { y: 148, rx: 28.2, ry: 5.2 };
        case 'amphora':     return { y: 151, rx: 29.2, ry: 4.4 };
        case 'terracotta':  return { y: 151, rx: 33.2, ry: 4.5 };
        case 'striped':     return { y: 151, rx: 33.2, ry: 4.9 };
        case 'scallop':     return { y: 156, rx: 32.2, ry: 4.5 };
        case 'round':       return { y: 156, rx: 35.2, ry: 6.2 };
        case 'hex':         return { y: 156, rx: 36.2, ry: 5.3 };
        case 'footed':      return { y: 156, rx: 38.2, ry: 5.8 };
        case 'teacup':      return { y: 157, rx: 37.2, ry: 5.8 };
        case 'basket':      return { y: 158, rx: 37.2, ry: 5.8 };
        case 'bonsai_tray': return { y: 156, rx: 42.0, ry: 3.4 };
        default:            return { y: 154, rx: 33.0, ry: 5.0 };
      }
    };

    const drawSakuraBud = (x, y, ang = 0, col = bloom) => `
      <g transform="translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${ang})">
        <line x1="0" y1="0" x2="0" y2="-4.2" stroke="#5E4039" stroke-width="1.6" stroke-linecap="round" />
        <path d="M -2.2 -3.6 L 0 -5.8 L 2.2 -3.6 Q 0 -2.5 -2.2 -3.6 Z" fill="#783D4A" stroke="${stroke}" stroke-width="1.15" stroke-linejoin="round" />
        <path d="M 0 -4.0 C -3.4 -5.0 -3.5 -9.5 0 -11.8 C 3.5 -9.5 3.4 -5.0 0 -4.0 Z" fill="${col}" stroke="${stroke}" stroke-width="1.4" stroke-linejoin="round" />
      </g>
    `;

    const buildSakuraTreeStageMarkup = (st) => {
      const bark = '#5E4039';
      const barkShade = '#422B26';
      const lenticel = '#A58379';
      const sLeaf = dna.isCanonical ? 'sakura_leaf' : dna.leafStyle;
      const openSpec = getPotOpeningSpec();
      const dy = openSpec.y - 156;
      let inner = '';

      if (st === 1) {
        inner = `
          <path d="M 95.5 156.5 C 96.5 145 97.5 133 98.5 122 L 101.8 122 C 102.5 133 103.5 145 104.8 156.5 C 101.8 157.8 98.2 157.8 95.5 156.5 Z" fill="${bark}" stroke="${stroke}" stroke-width="1.95" stroke-linejoin="round" />
          <path d="M 98 144 L 102 144 M 98.5 133 L 101.5 133" stroke="${lenticel}" stroke-width="1.2" stroke-linecap="round" />
          <path d="M 99 125 Q 92 118 88 113 M 101 124 Q 108 117 112 112 M 100 122 L 100 112" fill="none" stroke="${stroke}" stroke-width="2.05" stroke-linecap="round" />
          ${drawLeaf(88, 113, -48, 0.68, leaf, sLeaf)}
          ${drawLeaf(112, 112, 48, 0.68, leaf2, sLeaf)}
          ${drawSakuraBud(100, 112, 4, bloom)}
        `;
      } else if (st === 2) {
        inner = `
          <path d="M 92.5 156.5 C 94.5 142 96 125 97 108 L 103 108 C 104 125 105.5 142 107.8 156.5 C 103 158.2 97 158.2 92.5 156.5 Z" fill="${bark}" stroke="${stroke}" stroke-width="2.1" stroke-linejoin="round" />
          <path d="M 96.5 144 L 103 144 M 97.5 131 L 102.5 131 M 98 119 L 102 119" stroke="${lenticel}" stroke-width="1.25" stroke-linecap="round" />
          <path d="M 98 114 Q 84 103 75 96 M 102 111 Q 116 100 125 93 M 100 108 Q 98 94 96 84" fill="none" stroke="${stroke}" stroke-width="2.5" stroke-linecap="round" />
          ${drawLeaf(84, 103, -58, 0.72, leaf, sLeaf)}
          ${drawLeaf(116, 100, 58, 0.72, leaf2, sLeaf)}
          ${drawLeaf(98, 94, 34, 0.68, leaf, sLeaf)}
          ${drawSakuraBud(75, 96, -46, bloom)}
          ${drawSakuraBud(125, 93, 46, bloom2)}
          ${drawSakuraBud(96, 84, -8, bloom)}
        `;
      } else if (st === 3) {
        inner = `
          <path d="M 90 156.5 C 93 141 95 122 96 104 L 103.5 104 C 104.5 122 106.5 141 110 156.5 C 104 158.5 96 158.5 90 156.5 Z" fill="${bark}" stroke="${stroke}" stroke-width="2.2" stroke-linejoin="round" />
          <path d="M 95.5 145 L 103.5 145 M 96.5 133 L 103 133 M 97 121 L 102.5 121" stroke="${lenticel}" stroke-width="1.3" stroke-linecap="round" />
          <path d="M 97 112 Q 78 100 58 95 M 103 108 Q 122 96 142 90 M 99 104 Q 93 84 85 64 M 99 94 Q 109 79 116 66" fill="none" stroke="${stroke}" stroke-width="4.8" stroke-linecap="round" />
          <path d="M 97 112 Q 78 100 58 95 M 103 108 Q 122 96 142 90 M 99 104 Q 93 84 85 64 M 99 94 Q 109 79 116 66" fill="none" stroke="${bark}" stroke-width="2.1" stroke-linecap="round" />
          <path d="M 76 101 Q 68 89 64 80 M 123 96 Q 131 84 135 76" fill="none" stroke="${stroke}" stroke-width="2.2" stroke-linecap="round" />
          ${drawLeaf(74, 100, -112, 0.72, leaf, sLeaf)}
          ${drawLeaf(125, 95, 110, 0.72, leaf2, sLeaf)}
          ${drawLeaf(93, 84, -48, 0.70, leaf2, sLeaf)}
          ${drawLeaf(109, 78, 48, 0.70, leaf, sLeaf)}
          ${drawSakuraBud(58, 95, -64, bloom)}
          ${drawSakuraBud(64, 80, -24, bloom2)}
          ${drawSakuraBud(142, 90, 64, bloom)}
          ${drawSakuraBud(135, 76, 24, bloom2)}
          ${drawSakuraBud(85, 64, -18, bloom)}
          ${drawSakuraBud(116, 66, 20, bloom)}
          ${drawBloom(95, 76, 0.68, -6, bloom, bloom2)}
        `;
      } else {
        inner = `
          <!-- Sculpted dark mahogany cherry trunk with horizontal bark lenticels -->
          <path d="M 88 156.5 C 92.5 142 94.5 123 95.5 104 L 104 104 C 105 123 107.5 142 112 156.5 C 105 158.8 95 158.8 88 156.5 Z" fill="${bark}" stroke="${stroke}" stroke-width="2.25" stroke-linejoin="round" />
          <path d="M 100.5 105 C 101.5 123 104 141 109.5 156 C 106 157.4 102.5 157.5 100 156.8 C 98.5 141 98 123 98.5 105 Z" fill="${barkShade}" opacity="0.42" />
          <path d="M 94.5 146 L 103.5 146 M 95.5 135 L 103 135 M 96.5 124 L 102.5 124 M 97 114 L 102 114" stroke="${lenticel}" stroke-width="1.35" stroke-linecap="round" />
          <!-- Spreading woody cherry boughs -->
          <path d="M 96.5 112 C 84 103 73 97 64 95 L 65.5 91.5 C 75 93.5 86 99 98 107 Z" fill="${bark}" stroke="${stroke}" stroke-width="1.95" stroke-linejoin="round" />
          <path d="M 103 108 C 115 99 125 92 134 89 L 132.5 85.5 C 123 88.5 113 95 101.5 103 Z" fill="${bark}" stroke="${stroke}" stroke-width="1.95" stroke-linejoin="round" />
          <path d="M 96.5 105 C 95 94 93.5 85 92.5 77 L 97 76.5 C 98 85 99.5 94 102 105 Z" fill="${bark}" stroke="${stroke}" stroke-width="1.95" stroke-linejoin="round" />
          <!-- Fine slender cherry twigs connecting every blossom & outer bud -->
          <path d="M 65 93.5 Q 51 92 39 97 M 75 98 Q 64 86 57 75 M 84 103 Q 78 93 75 86" fill="none" stroke="${stroke}" stroke-width="2.2" stroke-linecap="round" />
          <path d="M 133 87.5 Q 146 86 158 90 M 123 93 Q 133 80 140 69 M 115 98 Q 121 87 123 80" fill="none" stroke="${stroke}" stroke-width="2.2" stroke-linecap="round" />
          <path d="M 94.5 77 Q 88 65 82 55 M 88 66 Q 79 63 71 61 M 95 77 Q 99 61 102 47 M 99 88 Q 110 72 118 57 M 112 66 Q 121 61 129 57" fill="none" stroke="${stroke}" stroke-width="2.25" stroke-linecap="round" />
          <!-- Tender serrated spring cherry leaves tucked at branch forks -->
          ${drawLeaf(66, 94, -118, 0.72, leaf, sLeaf)}
          ${drawLeaf(132, 88, 115, 0.72, leaf2, sLeaf)}
          ${drawLeaf(88, 68, -54, 0.72, leaf2, sLeaf)}
          ${drawLeaf(111, 70, 52, 0.72, leaf, sLeaf)}
          ${drawLeaf(98, 61, 24, 0.68, leaf, sLeaf)}
          <!-- Unopened pink cherry buds at outer twig tips -->
          ${drawSakuraBud(39, 97, -68, bloom)}
          ${drawSakuraBud(158, 90, 68, bloom2)}
          ${drawSakuraBud(71, 61, -54, bloom2)}
          ${drawSakuraBud(129, 57, 54, bloom)}
          <!-- Lush clustered blossoms seated directly on the branches & twigs -->
          ${drawBloom(51, 93.5, 0.70, -18, bloom2, bloom)}
          ${drawBloom(75, 86, 0.68, -8, bloom2, bloom)}
          ${drawBloom(65, 93.5, 0.84, 8, bloom, bloom2)}
          ${drawBloom(57, 75, 0.78, -12, bloom, bloom2)}
          ${drawBloom(147, 87.5, 0.70, 18, bloom2, bloom)}
          ${drawBloom(123, 80, 0.68, 10, bloom2, bloom)}
          ${drawBloom(133, 87.5, 0.84, -10, bloom, bloom2)}
          ${drawBloom(140, 69, 0.78, 14, bloom, bloom2)}
          ${drawBloom(94.5, 77, 0.76, 6, bloom2, bloom)}
          ${drawBloom(82, 55, 0.86, -12, bloom, bloom2)}
          ${drawBloom(118, 57, 0.86, 12, bloom, bloom2)}
          ${drawBloom(102, 47, 0.96, 0, bloom, bloom2)}
          <!-- Fallen sakura petals resting softly on the pot soil -->
          <ellipse cx="82" cy="155.2" rx="3.5" ry="1.9" transform="rotate(-14 82 155.2)" fill="${bloom}" stroke="${stroke}" stroke-width="0.95" />
          <ellipse cx="119" cy="155.5" rx="3.2" ry="1.8" transform="rotate(16 119 155.5)" fill="${bloom2}" stroke="${stroke}" stroke-width="0.95" />
        `;
      }
      return `<g transform="translate(0,${dy.toFixed(1)})">${inner}</g>`;
    };

    const drawLotusPad = (cx, cy, rx, ry, rotDeg, colMain, colLight) => {
      if (!dna.isCanonical && dna.leafStyle !== 'lotus_pad') {
        return drawLeaf(cx, cy + 3, rotDeg * 2.2, Math.max(0.68, rx / 18), colMain);
      }
      const px = (u) => (u * rx).toFixed(1);
      const py = (v) => (v * ry).toFixed(1);
      const rim = `M ${px(-1.0)} ${py(0.05)} C ${px(-1.04)} ${py(-0.36)} ${px(-0.78)} ${py(-0.76)} ${px(-0.42)} ${py(-0.84)} C ${px(-0.20)} ${py(-1.06)} ${px(0.20)} ${py(-1.06)} ${px(0.42)} ${py(-0.84)} C ${px(0.78)} ${py(-0.76)} ${px(1.04)} ${py(-0.36)} ${px(1.0)} ${py(0.05)} C ${px(0.98)} ${py(0.48)} ${px(0.68)} ${py(0.86)} ${px(0.32)} ${py(0.92)} C ${px(0.10)} ${py(1.06)} ${px(-0.14)} ${py(1.04)} ${px(-0.34)} ${py(0.90)} C ${px(-0.70)} ${py(0.86)} ${px(-0.98)} ${py(0.48)} ${px(-1.0)} ${py(0.05)} Z`;
      const veins = `M 0 ${py(0.08)} L ${px(-0.78)} ${py(-0.14)} M 0 ${py(0.08)} L ${px(0.78)} ${py(-0.14)} M 0 ${py(0.08)} L ${px(-0.44)} ${py(-0.68)} M 0 ${py(0.08)} L ${px(0.44)} ${py(-0.68)} M 0 ${py(0.08)} L 0 ${py(-0.82)} M 0 ${py(0.08)} L ${px(-0.46)} ${py(0.66)} M 0 ${py(0.08)} L ${px(0.46)} ${py(0.66)}`;
      return `
        <g transform="translate(${cx.toFixed(1)},${cy.toFixed(1)}) rotate(${rotDeg})">
          <path d="${rim}" fill="${colMain}" stroke="${stroke}" stroke-width="1.95" stroke-linejoin="round" />
          <path d="M ${px(-0.66)} ${py(-0.36)} C ${px(-0.34)} ${py(-0.86)} ${px(0.34)} ${py(-0.86)} ${px(0.66)} ${py(-0.36)} C ${px(0.28)} ${py(-0.52)} ${px(-0.28)} ${py(-0.52)} ${px(-0.66)} ${py(-0.36)} Z" fill="${colLight}" opacity="0.45" />
          <path d="${veins}" fill="none" stroke="rgba(255,255,255,0.34)" stroke-width="1.05" stroke-linecap="round" />
          <ellipse cx="0" cy="${py(0.08)}" rx="2.0" ry="1.15" fill="#E3EDA8" stroke="${stroke}" stroke-width="0.85" />
        </g>
      `;
    };

    const drawLotusBud = (x, y, sc = 1, rotDeg = 0, colMain = bloom, colLight = bloom2) => `
      <g transform="translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${rotDeg}) scale(${sc.toFixed(2)})">
        <path d="M 0 6 C -7.8 4.8 -9.2 -4.8 0 -16.5 C 9.2 -4.8 7.8 4.8 0 6 Z" fill="${colLight}" stroke="${stroke}" stroke-width="1.8" stroke-linejoin="round" />
        <path d="M 0 6 C -8.2 4.2 -8.2 -5.5 -1.6 -14.2 C -1.0 -5.5 -0.8 1.2 0 6 Z" fill="${colMain}" stroke="${stroke}" stroke-width="1.55" stroke-linejoin="round" />
        <path d="M 0 6 C 8.2 4.2 8.2 -5.5 1.6 -14.2 C 1.0 -5.5 0.8 1.2 0 6 Z" fill="${colMain}" fill-opacity="0.88" stroke="${stroke}" stroke-width="1.55" stroke-linejoin="round" />
        <path d="M -4.2 5.2 Q 0 8.2 4.2 5.2 L 2.2 2.6 Q 0 4.2 -2.2 2.6 Z" fill="${leaf}" stroke="${stroke}" stroke-width="1.4" stroke-linejoin="round" />
      </g>
    `;

    const drawLotusPod = (x, y, sc = 1, rotDeg = 0) => `
      <g transform="translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${rotDeg}) scale(${sc.toFixed(2)})">
        <path d="M 0 6.5 C -2.8 5.4 -7.5 -0.6 -9.4 -5.0 L 9.4 -5.0 C 7.5 -0.6 2.8 5.4 0 6.5 Z" fill="${leaf}" stroke="${stroke}" stroke-width="1.75" stroke-linejoin="round" />
        <ellipse cx="0" cy="-5.2" rx="9.4" ry="3.5" fill="#CEDE82" stroke="${stroke}" stroke-width="1.65" />
        <circle cx="-4.4" cy="-5.2" r="0.95" fill="#5D6E2E" /><circle cx="0" cy="-6.1" r="0.95" fill="#5D6E2E" /><circle cx="4.4" cy="-5.2" r="0.95" fill="#5D6E2E" /><circle cx="-2.0" cy="-4.1" r="0.9" fill="#5D6E2E" /><circle cx="2.2" cy="-4.1" r="0.9" fill="#5D6E2E" />
      </g>
    `;

    const buildLotusPondStageMarkup = (st) => {
      const openSpec = getPotOpeningSpec();
      const sy = openSpec.y;
      const dy = sy - 156;
      const waterSurface = `
        <ellipse cx="100" cy="${sy}" rx="${openSpec.rx.toFixed(1)}" ry="${openSpec.ry.toFixed(1)}" fill="#7BB5AE" opacity="0.88" />
        <path d="M ${(100 - openSpec.rx * 0.58).toFixed(1)} ${(sy - 0.6).toFixed(1)} Q 96 ${(sy - 2.2).toFixed(1)} ${(100 + openSpec.rx * 0.48).toFixed(1)} ${(sy - 0.4).toFixed(1)}" fill="none" stroke="rgba(255,255,255,0.48)" stroke-width="1.2" stroke-linecap="round" />
      `;
      const ripple = (rxX) => `<ellipse cx="${rxX}" cy="156.2" rx="4.2" ry="1.2" fill="none" stroke="rgba(255,255,255,0.52)" stroke-width="1.0" />`;

      let inner = '';
      if (st === 1) {
        inner = `
          ${ripple(94)}${ripple(106)}
          <path d="M 94 156.2 Q 89 141 86 128 M 106 156.2 Q 110 140 113 124" fill="none" stroke="${stroke}" stroke-width="2.3" stroke-linecap="round" />
          ${drawLotusPad(86, 126, 13.5, 6.0, -7, leaf, leaf2)}
          ${drawLotusPad(113, 122, 11.2, 5.0, 9, leaf2, leaf)}
        `;
      } else if (st === 2) {
        inner = `
          ${ripple(91)}${ripple(100)}${ripple(109)}
          <path d="M 91 156.2 Q 82 135 76 115 M 109 156.2 Q 117 137 123 119 M 100 156.2 Q 99 125 100 96" fill="none" stroke="${stroke}" stroke-width="2.5" stroke-linecap="round" />
          ${drawLotusPad(76, 113, 17.5, 7.6, -8, leaf2, leaf)}
          ${drawLotusPad(123, 117, 16.5, 7.2, 8, leaf, leaf2)}
          ${dna.bloomStyle === 'lotus' ? drawLotusBud(100, 93, 0.88, 0, bloom, bloom2) : `<circle cx="100" cy="94" r="6.5" fill="${bloom}" stroke="${stroke}" stroke-width="2" />`}
        `;
      } else if (st === 3) {
        inner = `
          ${ripple(89)}${ripple(96)}${ripple(100)}${ripple(105)}${ripple(111)}
          <path d="M 89 156.2 Q 77 129 69 104 M 111 156.2 Q 122 132 131 109 M 96 156.2 Q 90 144 85 134" fill="none" stroke="${stroke}" stroke-width="2.5" stroke-linecap="round" />
          <path d="M 105 156.2 Q 113 120 118 85 M 100 156.2 Q 99 112 100 69" fill="none" stroke="${stroke}" stroke-width="2.8" stroke-linecap="round" />
          ${drawLotusPad(69, 102, 19.5, 8.5, -8, leaf2, leaf)}
          ${drawLotusPad(131, 107, 18.5, 8.0, 9, leaf, leaf2)}
          ${drawLotusPad(85, 132, 16.5, 7.0, -4, leaf, leaf2)}
          ${dna.bloomStyle === 'lotus' ? drawLotusBud(118, 82, 0.84, 9, bloom2, bloom) : `<ellipse cx="118" cy="83" rx="6.2" ry="8.5" fill="${bloom2}" stroke="${stroke}" stroke-width="1.9" />`}
          ${dna.bloomStyle === 'lotus' ? drawLotusBud(100, 65, 1.06, 0, bloom, bloom2) : `<ellipse cx="100" cy="66" rx="8.0" ry="11.0" fill="${bloom}" stroke="${stroke}" stroke-width="2.1" />`}
        `;
      } else {
        inner = `
          ${ripple(89)}${ripple(95)}${ripple(97)}${ripple(100)}${ripple(105)}${ripple(111)}
          <!-- Floating baby coin lotus pad resting right on the water surface -->
          ${dna.isCanonical || dna.leafStyle === 'lotus_pad' ? `<ellipse cx="114" cy="155.2" rx="8.2" ry="2.7" fill="${leaf2}" stroke="${stroke}" stroke-width="1.35" />` : ''}
          <!-- Independent continuous petioles for all 3 peltate lotus pads -->
          <path d="M 89 156.2 Q 76 126 66 98 M 111 156.2 Q 123 130 134 107 M 97 156.2 Q 90 144 84 134" fill="none" stroke="${leaf}" stroke-width="3.6" stroke-linecap="round" />
          <path d="M 89 156.2 Q 76 126 66 98 M 111 156.2 Q 123 130 134 107 M 97 156.2 Q 90 144 84 134" fill="none" stroke="${stroke}" stroke-width="2.05" stroke-linecap="round" />
          ${drawLotusPad(66, 95, 21.0, 9.2, -8, leaf2, leaf)}
          ${drawLotusPad(134, 104, 19.8, 8.6, 9, leaf, leaf2)}
          <!-- Independent scapes for lotus seedpod, pointed lotus bud, and main Sacred Lotus -->
          <path d="M 105 156.2 Q 113 118 119 83 M 95 156.2 Q 84 112 78 69 M 100 156.2 Q 98.5 106 100 57" fill="none" stroke="${leaf}" stroke-width="3.9" stroke-linecap="round" />
          <path d="M 105 156.2 Q 113 118 119 83 M 95 156.2 Q 84 112 78 69 M 100 156.2 Q 98.5 106 100 57" fill="none" stroke="${stroke}" stroke-width="2.2" stroke-linecap="round" />
          ${drawLotusPad(84, 131.5, 17.8, 7.5, -4, leaf, leaf2)}
          ${dna.isCanonical || dna.bloomStyle === 'lotus' ? drawLotusPod(119, 80, 0.92, 10) : drawBloom(119, 80, 0.72, 10, bloom2, bloom)}
          ${dna.bloomStyle === 'lotus' ? drawLotusBud(78, 65, 1.0, -8, bloom, bloom2) : drawBloom(78, 66, 0.78, -10, bloom2, bloom)}
          ${drawBloom(100, 50, 1.08, 0, bloom, bloom2)}
        `;
      }
      return `${waterSurface}<g transform="translate(0,${dy.toFixed(1)})">${inner}</g>`;
    };

    const drawHangingBellAt = (x, y, sc = 1, rotDeg = 0, c1 = bloom, c2 = bloom2) => {
      if (dna.bloomStyle !== 'bell') {
        return drawBloom(x, y + 4, sc * 0.84, rotDeg, c1, c2);
      }
      return `<g transform="translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${rotDeg}) scale(${sc.toFixed(2)})">${drawBellCorolla(0, 0, c1, c2)}</g>`;
    };

    const drawBellBudAt = (x, y, sc = 1, rotDeg = 0, c1 = bloom) => `
      <g transform="translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${rotDeg}) scale(${sc.toFixed(2)})">
        <path d="M -3.5 -0.4 Q 0 -3.8 3.5 -0.4 L 2.2 1.8 L 0 0.6 L -2.2 1.8 Z" fill="${leaf}" stroke="${stroke}" stroke-width="1.35" stroke-linejoin="round" />
        <path d="M -3.2 1.0 C -4.6 5.5 -4.2 10.5 0 12.2 C 4.2 10.5 4.6 5.5 3.2 1.0 Z" fill="${c1}" stroke="${stroke}" stroke-width="1.75" stroke-linejoin="round" />
      </g>
    `;

    const buildBellArchStageMarkup = (st) => {
      if (st === 1) {
        return `
          ${drawLeaf(96, 151, -38, 0.76, leaf2)}
          ${drawLeaf(104, 151, 38, 0.76, leaf)}
          <path d="M 100 152 Q 98 134 91 122" fill="none" stroke="${stroke}" stroke-width="2.5" stroke-linecap="round" />
          ${drawBellBudAt(91, 122, 0.74, 8, bloom)}
        `;
      }
      if (st === 2) {
        return `
          ${drawLeaf(93, 152, -46, 0.94, leaf2)}
          ${drawLeaf(107, 152, 46, 0.94, leaf)}
          ${drawLeaf(100, 152, -12, 0.88, leaf)}
          <path d="M 99 152 C 98 118 89 86 70 86 M 91 109 Q 83 109 81 116 M 70 86 Q 66 88 66 94" fill="none" stroke="${stroke}" stroke-width="2.7" stroke-linecap="round" />
          ${drawBellBudAt(81, 116, 0.84, 6, bloom)}
          ${drawBellBudAt(66, 94, 0.76, 10, bloom2)}
        `;
      }
      if (st === 3) {
        return `
          ${drawLeaf(90, 152, -54, 1.06, leaf2)}
          ${drawLeaf(110, 152, 54, 1.06, leaf2)}
          ${drawLeaf(96, 152, -22, 1.08, leaf)}
          ${drawLeaf(104, 152, 22, 1.04, leaf)}
          <path d="M 98 152 C 97 108 85 62 56 64 M 102 152 C 104 122 113 86 134 88" fill="none" stroke="${stroke}" stroke-width="2.9" stroke-linecap="round" />
          <path d="M 88 96 Q 79 96 77 104 M 76 72 Q 67 72 65 80 M 56 64 Q 51 66 51 73 M 134 88 Q 138 90 138 97" fill="none" stroke="${stroke}" stroke-width="2.2" stroke-linecap="round" />
          ${drawHangingBellAt(77, 104, 0.78, 4, bloom, bloom2)}
          ${drawBellBudAt(65, 80, 0.86, 8, bloom)}
          ${drawBellBudAt(51, 73, 0.74, 12, bloom2)}
          ${drawBellBudAt(138, 97, 0.80, -8, bloom)}
        `;
      }
      return `
        ${drawLeaf(88, 152, -58, 1.16, leaf2)}
        ${drawLeaf(112, 152, 58, 1.16, leaf2)}
        ${drawLeaf(95, 152, -26, 1.20, leaf)}
        ${drawLeaf(105, 152, 26, 1.18, leaf)}
        <!-- Two graceful arching raceme stalks + mathematically locked drooping pedicels -->
        <path d="M 98 153 C 96 106 84 52 52 54 M 102 153 C 104 114 116 68 142 70" fill="none" stroke="${stroke}" stroke-width="3.0" stroke-linecap="round" />
        <path d="M 89 95 Q 79 95 77 103 M 77 67 Q 67 67 65 75 M 52 54 Q 47 56 47 63 M 114 94 Q 123 94 125 102 M 142 70 Q 146 72 146 79" fill="none" stroke="${stroke}" stroke-width="2.25" stroke-linecap="round" />
        ${drawHangingBellAt(77, 103, 0.92, 4, bloom, bloom2)}
        ${drawHangingBellAt(65, 75, 0.84, 7, bloom, bloom2)}
        ${drawHangingBellAt(47, 63, 0.70, 10, bloom, bloom2)}
        ${drawHangingBellAt(125, 102, 0.88, -5, bloom, bloom2)}
        ${drawHangingBellAt(146, 79, 0.74, -8, bloom, bloom2)}
      `;
    };

    const isOverPotForm = isBonsaiForm || dna.form === 'sakura_tree' || dna.form === 'lotus_pond';

    // 5) Render growth stages 0..4 (all stages reflect the plant's unique DNA!)
    let plantMarkup = '';
    if (stage === 0) {
      const seedY = dna.potShape === 'bonsai_tray' ? 152 : 148;
      plantMarkup = `
        <ellipse cx="100" cy="${seedY}" rx="9" ry="5.5" fill="#9E7652" stroke="${stroke}" stroke-width="2" />
        <path d="M 96 ${seedY - 2} Q 100 ${seedY - 6} 104 ${seedY - 2}" fill="none" stroke="${stroke}" stroke-width="1.5" stroke-linecap="round" />
      `;
    } else if (isBonsaiForm) {
      plantMarkup = buildBonsaiStageMarkup(stage);
      if (stage === 4) plantMarkup += drawAccent();
    } else if (dna.form === 'sakura_tree') {
      plantMarkup = buildSakuraTreeStageMarkup(stage);
      if (stage === 4) plantMarkup += drawAccent();
    } else if (dna.form === 'lotus_pond') {
      plantMarkup = buildLotusPondStageMarkup(stage);
      if (stage === 4) plantMarkup += drawAccent();
    } else if (dna.form === 'bell_arch') {
      plantMarkup = buildBellArchStageMarkup(stage);
      if (stage === 4) plantMarkup += drawAccent();
    } else if (stage === 1) {
      if (dna.form === 'cactus_family') {
        plantMarkup = `<rect x="89" y="122" width="22" height="30" rx="11" fill="${leaf}" stroke="${stroke}" stroke-width="2.3" />
                       <circle cx="100" cy="120" r="4" fill="${bloom}" stroke="${stroke}" stroke-width="1.5" />`;
      } else if (dna.form === 'bamboo_stalks') {
        plantMarkup = `
          <rect x="96" y="120" width="8" height="32" rx="3.5" fill="${leaf}" stroke="${stroke}" stroke-width="2.1" />
          <path d="M 94.5 135 L 105.5 135" stroke="${stroke}" stroke-width="2" stroke-linecap="round" />
          ${drawLeaf(98, 123, -46, 0.62, leaf, dna.isCanonical ? 'needle' : dna.leafStyle)}
          ${drawLeaf(102, 123, 46, 0.62, leaf2, dna.isCanonical ? 'needle' : dna.leafStyle)}
        `;
      } else if (dna.form === 'fern_fountain') {
        plantMarkup = `
          ${drawLeaf(97, 149, -38, 0.72, leaf2, dna.isCanonical ? 'fern' : dna.leafStyle)}
          ${drawLeaf(103, 149, 38, 0.72, leaf, dna.isCanonical ? 'fern' : dna.leafStyle)}
          ${drawLeaf(100, 149, 0, 0.82, leaf, dna.isCanonical ? 'fern' : dna.leafStyle)}
        `;
      } else if (dna.form === 'iris_fan' || dna.form === 'gerbera_crown') {
        plantMarkup = `
          ${drawLeaf(96, 150, -42, 0.72, leaf2)}
          ${drawLeaf(104, 150, 42, 0.72, leaf2)}
          ${drawLeaf(100, 150, 0, 0.82, leaf)}
        `;
      } else {
        plantMarkup = `
          <path d="M 100 150 Q ${100 + tilt * 0.6} 136 100 124" fill="none" stroke="${stroke}" stroke-width="2.6" stroke-linecap="round" />
          ${drawLeaf(100, 124, -54, 0.65, leaf)}
          ${drawLeaf(100, 124, 54, 0.65, leaf2)}
        `;
      }
    } else if (stage === 2) {
      if (dna.form === 'cactus_family') {
        plantMarkup = `
          <rect x="85" y="96" width="30" height="56" rx="15" fill="${leaf}" stroke="${stroke}" stroke-width="2.5" />
          <path d="M 96 104 L 96 144 M 104 104 L 104 144" stroke="rgba(45,42,36,0.24)" stroke-width="1.6" stroke-dasharray="4 5" />
          <circle cx="100" cy="93" r="6.5" fill="${bloom}" stroke="${stroke}" stroke-width="2" />
        `;
      } else if (dna.form === 'rosette') {
        const rLeaf = dna.isCanonical ? 'succulent' : dna.leafStyle;
        plantMarkup = `
          <path d="M 100 148 L 100 116" fill="none" stroke="${stroke}" stroke-width="2.4" stroke-linecap="round" />
          ${drawLeaf(98, 148, -68, 0.9, leaf2, rLeaf)}
          ${drawLeaf(102, 148, 68, 0.9, leaf2, rLeaf)}
          ${drawLeaf(100, 148, -32, 0.95, leaf, rLeaf)}
          ${drawLeaf(100, 148, 32, 0.95, leaf, rLeaf)}
          ${drawLeaf(100, 148, 0, 1.0, leaf, rLeaf)}
          <circle cx="100" cy="116" r="6" fill="${bloom}" stroke="${stroke}" stroke-width="2" />
        `;
      } else {
        const p1 = qBezPt(100, 150, 100 + tilt, 122, 100, 96, 0.32);
        const p2 = qBezPt(100, 150, 100 + tilt, 122, 100, 96, 0.52);
        const p3 = qBezPt(100, 150, 100 + tilt, 122, 100, 96, 0.76);
        plantMarkup = `
          <path d="M 100 150 Q ${100 + tilt} 122 100 96" fill="none" stroke="${stroke}" stroke-width="3.1" stroke-linecap="round" />
          ${drawLeaf(p1.x, p1.y, -62, 0.85, leaf)}
          ${drawLeaf(p2.x, p2.y, 60, 0.85, leaf2)}
          ${drawLeaf(p3.x, p3.y, -48, 0.78, leaf)}
          <circle cx="100" cy="94" r="7" fill="${bloom}" stroke="${stroke}" stroke-width="2.1" />
        `;
      }
    } else if (stage === 3) {
      if (dna.form === 'cactus_family') {
        plantMarkup = `
          <rect x="83" y="76" width="34" height="76" rx="17" fill="${leaf}" stroke="${stroke}" stroke-width="2.5" />
          <path d="M 83 114 L 71 114 C 65 114 65 98 71 98 L 76 98 L 76 107 L 83 107" fill="${leaf2}" stroke="${stroke}" stroke-width="2.3" stroke-linejoin="round" />
          <circle cx="96" cy="72" r="8" fill="${bloom}" stroke="${stroke}" stroke-width="2" />
          <circle cx="108" cy="74" r="6" fill="${bloom2}" stroke="${stroke}" stroke-width="1.8" />
        `;
      } else if (dna.form === 'bamboo_stalks') {
        const bLeaf = dna.isCanonical ? 'needle' : dna.leafStyle;
        plantMarkup = `
          <rect x="82" y="92" width="9" height="60" rx="4" fill="${leaf2}" stroke="${stroke}" stroke-width="2.1" />
          <path d="M 80.5 112 L 92.5 112 M 80.5 132 L 92.5 132" stroke="${stroke}" stroke-width="2" stroke-linecap="round" />
          <rect x="96" y="74" width="9.5" height="78" rx="4" fill="${leaf}" stroke="${stroke}" stroke-width="2.2" />
          <path d="M 94.5 96 L 107 96 M 94.5 118 L 107 118 M 94.5 138 L 107 138" stroke="${stroke}" stroke-width="2.1" stroke-linecap="round" />
          ${drawLeaf(81, 96, -54, 0.78, leaf, bLeaf)}
          ${drawLeaf(104, 80, 48, 0.80, leaf2, bLeaf)}
          <circle cx="101" cy="70" r="6.2" fill="${bloom}" stroke="${stroke}" stroke-width="1.9" />
        `;
      } else if (dna.form === 'fern_fountain') {
        const fLeaf = dna.isCanonical ? 'fern' : dna.leafStyle;
        plantMarkup = `
          ${drawLeaf(96, 148, -56, 1.05, leaf2, fLeaf)}
          ${drawLeaf(104, 148, 56, 1.05, leaf2, fLeaf)}
          ${drawLeaf(98, 148, -26, 1.18, leaf, fLeaf)}
          ${drawLeaf(102, 148, 26, 1.18, leaf, fLeaf)}
          <path d="M 100 148 Q 92 110 88 86" fill="none" stroke="${stroke}" stroke-width="2.1" stroke-linecap="round" />
          <circle cx="88" cy="84" r="6.5" fill="${bloom}" stroke="${stroke}" stroke-width="1.9" />
        `;
      } else if (dna.form === 'umbrella_tree') {
        plantMarkup = `
          <path d="M 100 152 C 92 132 110 112 98 92" fill="none" stroke="#7A563C" stroke-width="7.5" stroke-linecap="round" />
          <path d="M 100 152 C 92 132 110 112 98 92" fill="none" stroke="${stroke}" stroke-width="2.2" stroke-linecap="round" />
          <path d="M 98 95 L 82 92 M 98 93 L 116 86 M 98 92 L 98 78" fill="none" stroke="#7A563C" stroke-width="4.2" stroke-linecap="round" />
          <path d="M 98 95 L 82 92 M 98 93 L 116 86 M 98 92 L 98 78" fill="none" stroke="${stroke}" stroke-width="1.9" stroke-linecap="round" />
          <ellipse cx="82" cy="92" rx="18" ry="12" fill="${leaf}" stroke="${stroke}" stroke-width="2.2" />
          <ellipse cx="116" cy="86" rx="18" ry="12" fill="${leaf2}" stroke="${stroke}" stroke-width="2.2" />
          <circle cx="98" cy="78" r="8" fill="${bloom}" stroke="${stroke}" stroke-width="2" />
        `;
      } else if (dna.form === 'iris_fan' || dna.form === 'gerbera_crown') {
        plantMarkup = `
          ${drawLeaf(90, 151, -54, 0.96, leaf2)}
          ${drawLeaf(110, 151, 54, 0.96, leaf2)}
          ${drawLeaf(96, 151, -24, 1.04, leaf)}
          ${drawLeaf(104, 151, 24, 1.04, leaf)}
          <path d="M 100 150 Q 98 112 100 74 M 98 150 Q 82 118 76 90" fill="none" stroke="${stroke}" stroke-width="2.9" stroke-linecap="round" />
          <ellipse cx="100" cy="72" rx="8.2" ry="11.5" fill="${bloom}" stroke="${stroke}" stroke-width="2.1" />
          <ellipse cx="76" cy="89" rx="6.5" ry="9.2" fill="${bloom2}" stroke="${stroke}" stroke-width="1.9" />
        `;
      } else {
        const b1 = qBezPt(100, 150, 100 + tilt, 112, 100, 72, 0.31);
        const b2 = qBezPt(100, 150, 100 + tilt, 112, 100, 72, 0.42);
        const l1 = qBezPt(100, 150, 100 + tilt, 112, 100, 72, 0.20);
        const l2 = qBezPt(100, 150, 100 + tilt, 112, 100, 72, 0.28);
        const sl1 = qBezPt(b1.x, b1.y, 82, 110, 74, 94, 0.50);
        const sl2 = qBezPt(b2.x, b2.y, 118, 102, 126, 86, 0.50);
        plantMarkup = `
          <path d="M 100 150 Q ${100 + tilt} 112 100 72" fill="none" stroke="${stroke}" stroke-width="3.3" stroke-linecap="round" />
          <path d="M ${b1.x.toFixed(1)} ${b1.y.toFixed(1)} Q 82 110 74 94" fill="none" stroke="${stroke}" stroke-width="2.5" stroke-linecap="round" />
          <path d="M ${b2.x.toFixed(1)} ${b2.y.toFixed(1)} Q 118 102 126 86" fill="none" stroke="${stroke}" stroke-width="2.5" stroke-linecap="round" />
          ${drawLeaf(l1.x, l1.y, -68, 0.92, leaf)}
          ${drawLeaf(l2.x, l2.y, 66, 0.92, leaf2)}
          ${drawLeaf(sl1.x, sl1.y, -56, 0.84, leaf2)}
          ${drawLeaf(sl2.x, sl2.y, 54, 0.84, leaf)}
          <ellipse cx="100" cy="69" rx="9.5" ry="11.5" fill="${bloom}" stroke="${stroke}" stroke-width="2.2" />
          <circle cx="74" cy="94" r="7" fill="${bloom2}" stroke="${stroke}" stroke-width="2" />
          <circle cx="126" cy="86" r="7" fill="${bloom}" stroke="${stroke}" stroke-width="2" />
        `;
      }
    } else {
      // Stage 4: Full Bloom — 20 distinct modular botanical architectures × 15 leaf styles × 16 bloom styles!
      if (dna.form === 'single_tall') {
        const cxTop = 100 + tilt * 0.9;
        const ctrlX = 100 + tilt * 1.4;
        const sb = qBezPt(100, 152, ctrlX, 105, cxTop, 58, 0.22);
        const l1 = qBezPt(100, 152, ctrlX, 105, cxTop, 58, 0.18);
        const l2 = qBezPt(100, 152, ctrlX, 105, cxTop, 58, 0.35);
        const l3 = qBezPt(100, 152, ctrlX, 105, cxTop, 58, 0.56);
        const l4 = qBezPt(100, 152, ctrlX, 105, cxTop, 58, 0.70);
        plantMarkup = `
          <path d="M 100 152 Q ${ctrlX.toFixed(1)} 105 ${cxTop.toFixed(1)} 58" fill="none" stroke="${stroke}" stroke-width="3.8" stroke-linecap="round" />
          <path d="M ${sb.x.toFixed(1)} ${sb.y.toFixed(1)} Q 76 112 68 88" fill="none" stroke="${stroke}" stroke-width="2.5" stroke-linecap="round" />
          ${drawLeaf(l1.x, l1.y, -68, 1.15, leaf)}
          ${drawLeaf(l2.x, l2.y, 64, 1.15, leaf2)}
          ${drawLeaf(l3.x, l3.y, -56, 0.95, leaf2)}
          ${drawLeaf(l4.x, l4.y, 52, 0.90, leaf)}
          ${drawBloom(68, 88, 0.78, -18, bloom2, bloom)}
          ${drawBloom(cxTop, 58, 1.22, tilt * 0.6, bloom, bloom2)}
        `;
      } else if (dna.form === 'twin_arch') {
        plantMarkup = `
          <path d="M 98 152 C 88 112 68 78 68 58" fill="none" stroke="${stroke}" stroke-width="3.2" stroke-linecap="round" />
          <path d="M 102 152 C 114 106 134 74 132 54" fill="none" stroke="${stroke}" stroke-width="3.2" stroke-linecap="round" />
          <path d="M 100 152 Q 97 114 99 76" fill="none" stroke="${stroke}" stroke-width="2.8" stroke-linecap="round" />
          ${drawLeaf(89, 123, -66, 1.05, leaf)}
          ${drawLeaf(111.5, 120, 66, 1.05, leaf2)}
          ${drawLeaf(77.5, 93, -54, 0.96, leaf2)}
          ${drawLeaf(124, 89, 54, 0.96, leaf)}
          ${drawLeaf(100, 148, -18, 0.85, leaf)}
          ${drawBloom(68, 58, 0.98, -16, bloom, bloom2)}
          ${drawBloom(132, 54, 1.04, 16, bloom2, bloom)}
          ${drawBloom(99, 76, 0.82, 0, bloom, bloom2)}
        `;
      } else if (dna.form === 'bouquet') {
        plantMarkup = `
          <path d="M 100 152 Q 98 104 100 54" fill="none" stroke="${stroke}" stroke-width="3.2" stroke-linecap="round" />
          <path d="M 96 152 Q 74 114 64 76" fill="none" stroke="${stroke}" stroke-width="2.9" stroke-linecap="round" />
          <path d="M 104 152 Q 126 112 136 74" fill="none" stroke="${stroke}" stroke-width="2.9" stroke-linecap="round" />
          <path d="M 98 152 Q 86 118 82 94" fill="none" stroke="${stroke}" stroke-width="2.4" stroke-linecap="round" />
          ${drawLeaf(93, 146, -54, 1.12, leaf)}
          ${drawLeaf(107, 146, 54, 1.12, leaf2)}
          ${drawLeaf(80.5, 122, -68, 0.92, leaf2)}
          ${drawLeaf(119.5, 120, 68, 0.92, leaf)}
          ${drawBloom(64, 76, 0.88, -18, bloom2, bloom)}
          ${drawBloom(136, 74, 0.88, 18, bloom2, bloom)}
          ${drawBloom(82, 94, 0.72, -8, bloom, bloom2)}
          ${drawBloom(100, 54, 1.06, 0, bloom, bloom2)}
        `;
      } else if (dna.form === 'bushy') {
        plantMarkup = `
          <path d="M 100 152 Q 99 106 100 56 M 100 140 Q 74 116 62 90 M 100 138 Q 126 114 138 88 M 100 124 Q 82 94 76 70 M 100 122 Q 118 92 124 68" fill="none" stroke="${stroke}" stroke-width="2.8" stroke-linecap="round" />
          ${drawLeaf(88.5, 129, -72, 1.12, leaf)}
          ${drawLeaf(111.5, 127, 72, 1.12, leaf2)}
          ${drawLeaf(77.5, 115, -56, 1.02, leaf2)}
          ${drawLeaf(122.5, 113, 56, 1.02, leaf)}
          ${drawLeaf(99.5, 102, -32, 0.95, leaf)}
          ${drawLeaf(99.5, 98, 32, 0.95, leaf2)}
          ${drawBloom(62, 90, 0.78, -16, bloom2, bloom)}
          ${drawBloom(138, 88, 0.78, 16, bloom2, bloom)}
          ${drawBloom(76, 70, 0.84, -10, bloom, bloom2)}
          ${drawBloom(124, 68, 0.84, 10, bloom, bloom2)}
          ${drawBloom(100, 56, 0.96, 0, bloom, bloom2)}
        `;
      } else if (dna.form === 'weeping') {
        plantMarkup = `
          <path d="M 100 152 C 92 106 72 64 58 84 C 48 100 50 134 52 164" fill="none" stroke="${stroke}" stroke-width="2.8" stroke-linecap="round" />
          <path d="M 100 152 C 108 104 128 62 142 82 C 152 98 150 132 148 166" fill="none" stroke="${stroke}" stroke-width="2.8" stroke-linecap="round" />
          <path d="M 100 152 Q 98 106 100 58 M 74 82 Q 74 76 74 72 M 126 80 Q 126 74 126 70" fill="none" stroke="${stroke}" stroke-width="2.6" stroke-linecap="round" />
          ${drawLeaf(66, 81, -135, 0.88, leaf)}
          ${drawLeaf(51, 112, -160, 0.85, leaf2)}
          ${drawLeaf(51, 140, -172, 0.80, leaf)}
          ${drawLeaf(134, 79, 135, 0.88, leaf2)}
          ${drawLeaf(149, 110, 160, 0.85, leaf)}
          ${drawLeaf(149, 138, 172, 0.80, leaf2)}
          ${drawLeaf(99, 112, -42, 0.9, leaf)}
          ${drawLeaf(99.5, 106, 42, 0.9, leaf2)}
          ${drawBloom(52, 164, 0.72, -12, bloom2, bloom)}
          ${drawBloom(148, 166, 0.72, 12, bloom2, bloom)}
          ${drawBloom(74, 72, 0.82, -14, bloom, bloom2)}
          ${drawBloom(126, 70, 0.82, 14, bloom, bloom2)}
          ${drawBloom(100, 58, 0.94, 0, bloom, bloom2)}
        `;
      } else if (dna.form === 'spiral_vine') {
        plantMarkup = `
          <path d="M 100 152 C 74 134 128 112 86 90 C 66 78 122 60 100 48" fill="none" stroke="${stroke}" stroke-width="3.2" stroke-linecap="round" />
          <path d="M 86 90 C 73 94 68 102 74 100 M 100.3 63.6 C 114 60 120 62 124 66" fill="none" stroke="${stroke}" stroke-width="2.2" stroke-linecap="round" />
          ${drawLeaf(90.4, 136.6, -68, 1.0, leaf)}
          ${drawLeaf(101.4, 115.4, 62, 1.0, leaf2)}
          ${drawLeaf(83.5, 79.5, -58, 0.94, leaf2)}
          ${drawLeaf(102.9, 56.6, 54, 0.92, leaf)}
          ${drawBloom(74, 100, 0.74, -20, bloom2, bloom)}
          ${drawBloom(124, 66, 0.76, 18, bloom2, bloom)}
          ${drawBloom(100, 48, 1.02, 0, bloom, bloom2)}
        `;
      } else if (dna.form === 'iris_fan') {
        plantMarkup = `
          ${drawLeaf(88, 152, -52, 1.18, leaf2)}
          ${drawLeaf(112, 152, 52, 1.18, leaf2)}
          ${drawLeaf(93, 152, -28, 1.28, leaf)}
          ${drawLeaf(107, 152, 28, 1.28, leaf)}
          ${drawLeaf(100, 152, -6, 1.24, leaf2)}
          <path d="M 100 152 Q 99 102 100 50 M 96 152 Q 78 112 68 74 M 104 152 Q 122 110 132 70" fill="none" stroke="${stroke}" stroke-width="3.1" stroke-linecap="round" />
          ${drawBloom(68, 74, 0.82, -14, bloom, bloom2)}
          ${drawBloom(132, 70, 0.84, 14, bloom, bloom2)}
          ${drawBloom(100, 50, 1.06, 0, bloom, bloom2)}
        `;
      } else if (dna.form === 'gerbera_crown') {
        plantMarkup = `
          ${drawLeaf(84, 152, -74, 1.14, leaf2)}
          ${drawLeaf(116, 152, 74, 1.14, leaf2)}
          ${drawLeaf(90, 152, -46, 1.18, leaf)}
          ${drawLeaf(110, 152, 46, 1.18, leaf)}
          ${drawLeaf(97, 152, -18, 1.08, leaf2)}
          ${drawLeaf(103, 152, 18, 1.08, leaf)}
          <path d="M 99 150 Q 95 100 101 50 M 94 150 Q 74 112 66 72 M 106 150 Q 126 110 134 68" fill="none" stroke="${leaf}" stroke-width="4.4" stroke-linecap="round" />
          <path d="M 99 150 Q 95 100 101 50 M 94 150 Q 74 112 66 72 M 106 150 Q 126 110 134 68" fill="none" stroke="${stroke}" stroke-width="2.2" stroke-linecap="round" />
          ${drawBloom(66, 72, 0.84, -14, bloom, bloom2)}
          ${drawBloom(134, 68, 0.86, 14, bloom2, bloom)}
          ${drawBloom(101, 50, 1.12, 0, bloom, bloom2)}
        `;
      } else if (dna.form === 'rose_bush') {
        plantMarkup = `
          <path d="M 100 152 C 98 118 99 84 100 52 M 99 138 C 82 118 70 96 66 72 M 101 134 C 118 114 130 92 134 68 M 99 108 Q 84 94 78 81" fill="none" stroke="${stroke}" stroke-width="3.2" stroke-linecap="round" />
          <!-- Delicate rose thorns -->
          <path d="M 99 124 L 94 121 L 99 119 M 101 98 L 106 95 L 101 93 M 81 114 L 76 113 L 79 109 M 120 110 L 125 109 L 122 105" fill="${stroke}" />
          ${drawLeaf(99, 138, -64, 1.05, leaf)}
          ${drawLeaf(101, 134, 64, 1.05, leaf2)}
          ${drawLeaf(77.5, 107, -56, 0.96, leaf2)}
          ${drawLeaf(122.5, 103, 56, 0.96, leaf)}
          ${drawLeaf(99, 86, -46, 0.88, leaf)}
          ${drawLeaf(99.5, 80, 46, 0.88, leaf2)}
          ${drawBonsaiBud(78, 81, -18, bloom)}
          ${drawBloom(66, 72, 0.88, -14, bloom2, bloom)}
          ${drawBloom(134, 68, 0.88, 14, bloom, bloom2)}
          ${drawBloom(100, 52, 1.10, 0, bloom, bloom2)}
        `;
      } else if (dna.form === 'rosette') {
        const rLeaf = dna.isCanonical ? 'succulent' : dna.leafStyle;
        plantMarkup = `
          <path d="M 96 146 Q 80 100 72 66 M 104 146 Q 120 96 128 64 M 100 148 L 100 128" fill="none" stroke="${stroke}" stroke-width="2.6" stroke-linecap="round" />
          ${drawLeaf(92, 152, -78, 1.12, leaf2, rLeaf)}
          ${drawLeaf(108, 152, 78, 1.12, leaf2, rLeaf)}
          ${drawLeaf(94, 152, -48, 1.15, leaf, rLeaf)}
          ${drawLeaf(106, 152, 48, 1.15, leaf, rLeaf)}
          ${drawLeaf(98, 152, -18, 1.08, leaf2, rLeaf)}
          ${drawLeaf(102, 152, 18, 1.08, leaf, rLeaf)}
          ${drawLeaf(100, 152, 0, 0.96, leaf2, rLeaf)}
          ${drawBloom(72, 66, 0.92, -16, bloom, bloom2)}
          ${drawBloom(128, 64, 0.92, 16, bloom2, bloom)}
          ${drawBloom(100, 128, 0.76, 0, bloom, bloom2)}
        `;
      } else if (dna.form === 'cactus_family') {
        const variant = dna.seed % 3;
        if (variant === 0) {
          plantMarkup = `
            <ellipse cx="100" cy="122" rx="22" ry="30" fill="${leaf}" stroke="${stroke}" stroke-width="2.5" />
            <ellipse cx="72" cy="96" rx="15" ry="20" transform="rotate(-24 72 96)" fill="${leaf2}" stroke="${stroke}" stroke-width="2.4" />
            <ellipse cx="128" cy="94" rx="15" ry="20" transform="rotate(24 128 94)" fill="${leaf2}" stroke="${stroke}" stroke-width="2.4" />
            <ellipse cx="102" cy="76" rx="14" ry="18" fill="${leaf}" stroke="${stroke}" stroke-width="2.4" />
            ${drawBloom(66, 77, 0.72, -16, bloom2, bloom)}
            ${drawBloom(134, 75, 0.72, 16, bloom2, bloom)}
            ${drawBloom(102, 58, 0.88, 0, bloom, bloom2)}
          `;
        } else if (variant === 1) {
          plantMarkup = `
            <circle cx="74" cy="130" r="18" fill="${leaf2}" stroke="${stroke}" stroke-width="2.4" />
            <circle cx="126" cy="130" r="17" fill="${leaf2}" stroke="${stroke}" stroke-width="2.4" />
            <circle cx="100" cy="116" r="28" fill="${leaf}" stroke="${stroke}" stroke-width="2.6" />
            <path d="M 100 88 L 100 144 M 86 92 Q 82 116 86 140 M 114 92 Q 118 116 114 140" fill="none" stroke="rgba(45,42,36,0.24)" stroke-width="1.7" stroke-dasharray="3 5" />
            ${drawBloom(74, 112, 0.68, -14, bloom2, bloom)}
            ${drawBloom(126, 113, 0.68, 14, bloom2, bloom)}
            ${drawBloom(100, 88, 0.94, 0, bloom, bloom2)}
          `;
        } else {
          plantMarkup = `
            <rect x="82" y="64" width="36" height="88" rx="18" fill="${leaf}" stroke="${stroke}" stroke-width="2.6" />
            <path d="M 82 108 L 68 108 C 60 108 60 88 68 88 L 74 88 L 74 100 L 82 100" fill="${leaf2}" stroke="${stroke}" stroke-width="2.4" stroke-linejoin="round" />
            <path d="M 118 98 L 132 98 C 140 98 140 76 132 76 L 126 76 L 126 90 L 118 90" fill="${leaf2}" stroke="${stroke}" stroke-width="2.4" stroke-linejoin="round" />
            <path d="M 94 74 L 94 144 M 106 74 L 106 144" stroke="rgba(45,42,36,0.26)" stroke-width="1.8" stroke-dasharray="4 5" stroke-linecap="round" />
            ${drawBloom(95, 63, 0.84, -8, bloom, bloom2)}
            ${drawBloom(109, 65, 0.64, 12, bloom2, bloom)}
          `;
        }
      } else if (dna.form === 'bamboo_stalks') {
        const bLeaf = dna.isCanonical ? 'needle' : dna.leafStyle;
        const stalk = (x, topY, col) => {
          let s = `<rect x="${x - 5}" y="${topY}" width="10" height="${152 - topY}" rx="4" fill="${col}" stroke="${stroke}" stroke-width="2.2" />`;
          for (let y = topY + 20; y < 146; y += 22) {
            s += `<path d="M ${x - 6.5} ${y} L ${x + 6.5} ${y}" stroke="${stroke}" stroke-width="2.2" stroke-linecap="round" />`;
          }
          return s;
        };
        plantMarkup = `
          ${stalk(84, 68, leaf2)}
          ${stalk(116, 76, leaf2)}
          ${stalk(100, 52, leaf)}
          <path d="M 82 88 Q 78 87 76 86 M 100 54 L 100 48" fill="none" stroke="${stroke}" stroke-width="2.2" stroke-linecap="round" />
          ${drawLeaf(80, 82, -58, 0.92, leaf, bLeaf)}
          ${drawLeaf(86, 70, -28, 0.85, leaf2, bLeaf)}
          ${drawLeaf(120, 90, 58, 0.92, leaf, bLeaf)}
          ${drawLeaf(114, 78, 28, 0.85, leaf2, bLeaf)}
          ${drawLeaf(98, 56, -42, 0.88, leaf, bLeaf)}
          ${drawLeaf(102, 56, 42, 0.88, leaf2, bLeaf)}
          ${drawBloom(100, 48, 0.84, 0, bloom, bloom2)}
          ${drawBloom(76, 86, 0.62, -16, bloom2, bloom)}
        `;
      } else if (dna.form === 'fern_fountain') {
        const fLeaf = dna.isCanonical ? 'fern' : dna.leafStyle;
        const fScale = fLeaf === 'fern' ? 1 : 0.82;
        plantMarkup = `
          <path d="M 100 148 Q 86 98 80 66 M 100 148 Q 116 96 122 64 M 100 148 Q 99 98 100 52" fill="none" stroke="${stroke}" stroke-width="2.3" stroke-linecap="round" />
          ${drawLeaf(96, 148, -68, 1.35 * fScale, leaf2, fLeaf)}
          ${drawLeaf(104, 148, 68, 1.35 * fScale, leaf2, fLeaf)}
          ${drawLeaf(98, 148, -36, 1.48 * fScale, leaf, fLeaf)}
          ${drawLeaf(102, 148, 36, 1.48 * fScale, leaf, fLeaf)}
          ${drawLeaf(100, 148, 0, 1.56 * fScale, leaf2, fLeaf)}
          ${drawBloom(80, 66, 0.84, -14, bloom, bloom2)}
          ${drawBloom(122, 64, 0.84, 14, bloom2, bloom)}
          ${drawBloom(100, 52, 0.90, 0, bloom, bloom2)}
        `;
      } else {
        plantMarkup = `
          <path d="M 100 152 Q ${100 + tilt * 0.6} 114 100 74" fill="none" stroke="#855E42" stroke-width="7.5" stroke-linecap="round" />
          <path d="M 100 152 Q ${100 + tilt * 0.6} 114 100 74" fill="none" stroke="${stroke}" stroke-width="2.3" stroke-linecap="round" />
          <path d="M 100 96 Q 82 82 70 62 M 100 94 Q 118 82 130 62 M 100 76 L 100 48" fill="none" stroke="${stroke}" stroke-width="5.2" stroke-linecap="round" />
          <path d="M 100 96 Q 82 82 70 62 M 100 94 Q 118 82 130 62 M 100 76 L 100 48" fill="none" stroke="#855E42" stroke-width="2.6" stroke-linecap="round" />
          ${drawLeaf(76, 76, -78, 1.08, leaf2)}
          ${drawLeaf(124, 76, 78, 1.08, leaf2)}
          ${drawLeaf(84, 74, -44, 1.12, leaf)}
          ${drawLeaf(116, 74, 44, 1.12, leaf)}
          ${drawLeaf(100, 72, -20, 1.10, leaf2)}
          ${drawLeaf(100, 72, 20, 1.10, leaf)}
          ${drawBloom(70, 62, 0.78, -14, bloom2, bloom)}
          ${drawBloom(130, 62, 0.78, 14, bloom2, bloom)}
          ${drawBloom(100, 48, 0.96, 0, bloom, bloom2)}
        `;
      }

      plantMarkup += drawAccent();
    }

    const shadowRx = dna.potShape === 'bonsai_tray' ? 54 : 46;
    const shadowMarkup = `<ellipse cx="100" cy="211" rx="${shadowRx}" ry="5.5" fill="rgba(34,48,28,0.11)" />`;
    let bodyContent = '';
    if (layer === 'pot') {
      bodyContent = `${shadowMarkup}${potMarkup}`;
    } else if (layer === 'plant') {
      bodyContent = `${plantMarkup}`;
    } else if ((isOverPotForm && stage > 0) || dna.potShape === 'bonsai_tray') {
      // Bonsai, Sakura roots & Lotus water basin sit organically atop the pot opening / moss mound
      bodyContent = `${shadowMarkup}${potMarkup}${plantMarkup}`;
    } else {
      bodyContent = `${shadowMarkup}${plantMarkup}${potMarkup}`;
    }

    return `
      <svg class="soul-plant-svg" viewBox="0 0 200 220" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <filter id="crayon_${uid}" x="-12%" y="-12%" width="124%" height="124%">
            <feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves="3" seed="${dna.seed % 99}" result="noise" />
            <feDisplacementMap in="SourceGraphic" in2="noise" scale="2.1" xChannelSelector="R" yChannelSelector="G" />
          </filter>
          <clipPath id="${potClipId}"><path d="${potBodyPath}" /></clipPath>
        </defs>
        <g filter="url(#crayon_${uid})">
          ${bodyContent}
        </g>
      </svg>
    `;
  }

  function buildWateringCanSvg(canWater) {
    const stroke = '#2D2A24';
    const fillRatio = Math.min(1, Math.max(0, canWater) / 4);
    const waterH = Math.round(fillRatio * 28);
    const waterY = 66 - waterH;
    const bodyPath = 'M 47 35 C 44 47 45 62 49 72 C 61 76 78 76 90 71 C 94 60 94 46 90 35 C 79 32 58 32 47 35 Z';
    return `
      <svg class="soul-can-svg" viewBox="0 0 120 90" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <filter id="crayonCan" x="-20%" y="-20%" width="140%" height="140%" color-interpolation-filters="sRGB">
            <feTurbulence type="fractalNoise" baseFrequency="0.052" numOctaves="3" seed="17" result="noise" />
            <feDisplacementMap in="SourceGraphic" in2="noise" scale="1.9" xChannelSelector="R" yChannelSelector="G" />
          </filter>
          <clipPath id="soulCanClip"><path d="${bodyPath}" /></clipPath>
        </defs>
        <g filter="url(#crayonCan)">
          <!-- Vintage curved back & top handle (colored-pencil style) -->
          <path d="M 55 34 C 55 18 76 15 88 26 C 103 38 111 54 102 65 C 98 70 92 69 89 65" fill="none" stroke="${stroke}" stroke-width="5.2" stroke-linecap="round" stroke-linejoin="round" />
          <path d="M 55 34 C 55 18 76 15 88 26 C 103 38 111 54 102 65 C 98 70 92 69 89 65" fill="none" stroke="#9EC8E4" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" />

          <!-- Hand-sketched tapered spout -->
          <path d="M 48 56 C 36 50 26 43 17 36 L 12 43 C 22 52 34 60 47 66 Z" fill="#9EC8E4" stroke="${stroke}" stroke-width="2.3" stroke-linejoin="round" />
          <path d="M 22 43 L 43 58" stroke="rgba(255,253,246,0.58)" stroke-width="2.1" stroke-linecap="round" />
          <!-- Rose sprinkler head with hand-drawn holes -->
          <path d="M 18 33 C 12 31 7 37 9 43 C 11 49 17 50 20 45 C 22 41 21 35 18 33 Z" fill="#C4E1F4" stroke="${stroke}" stroke-width="2.2" stroke-linejoin="round" />
          <circle cx="12.5" cy="38.5" r="1" fill="${stroke}" opacity="0.65" />
          <circle cx="15.5" cy="37" r="0.95" fill="${stroke}" opacity="0.65" />
          <circle cx="14" cy="42" r="1" fill="${stroke}" opacity="0.65" />
          <circle cx="17" cy="41.5" r="0.9" fill="${stroke}" opacity="0.65" />

          <!-- Organic watering-can body + colored-pencil hatching & dynamic water level -->
          <path d="${bodyPath}" fill="#DCEEF9" stroke="${stroke}" stroke-width="2.4" stroke-linejoin="round" />
          <g clip-path="url(#soulCanClip)">
            <!-- Soft colored-pencil diagonal shading strokes -->
            <path d="M 44 46 L 62 33 M 45 55 L 74 33 M 47 64 L 86 34 M 53 74 L 94 42 M 66 75 L 95 52 M 79 75 L 95 62" stroke="rgba(128,179,214,0.28)" stroke-width="2.4" stroke-linecap="round" />
            <!-- Live water fill level -->
            <rect id="soulCanWaterRect" x="42" y="${waterY}" width="54" height="${waterH > 0 ? waterH + 10 : 0}" fill="#59B2E8" opacity="0.72" />
            <!-- Chalky colored-pencil highlight + subtle shadow side -->
            <path d="M 52 40 C 51 50 51 60 54 68" fill="none" stroke="rgba(255,253,246,0.78)" stroke-width="3.2" stroke-linecap="round" />
            <path d="M 57 42 C 56 49 56 56 58 63" fill="none" stroke="rgba(255,253,246,0.44)" stroke-width="1.8" stroke-linecap="round" />
            <path d="M 86 38 C 89 48 88 60 85 70" fill="none" stroke="rgba(45,42,36,0.12)" stroke-width="4" stroke-linecap="round" />
            <!-- Cute tiny hand-drawn cream-pencil band & heart motif -->
            <path d="M 46 53 Q 69 57 93 52" fill="none" stroke="rgba(255,253,246,0.52)" stroke-width="2.2" stroke-linecap="round" />
          </g>

          <!-- Top opening lip + half-cover guard -->
          <ellipse cx="69" cy="34.5" rx="21.5" ry="5" fill="#B5D8EE" stroke="${stroke}" stroke-width="2.2" />
          <path d="M 48 34.5 C 53 38 64 39.5 72 39 C 72 34.5 66 30.5 55 31 C 51 31.3 48.5 32.8 48 34.5 Z" fill="#9EC8E4" stroke="${stroke}" stroke-width="1.9" stroke-linejoin="round" />
          <ellipse cx="77" cy="34.5" rx="9" ry="2.6" fill="#6F9AB8" opacity="0.58" />

          <!-- Hand-drawn pencil double-outline finish -->
          <path d="${bodyPath}" fill="none" stroke="${stroke}" stroke-width="2.4" stroke-linejoin="round" />
          <path d="M 48 36 C 46 48 47 61 50 71 C 62 75 77 75 89 70" fill="none" stroke="${stroke}" stroke-width="1" opacity="0.34" stroke-linecap="round" />
        </g>
      </svg>
    `;
  }

  function syncSoulGalleryEntry(plant) {
    if (!plant || !state.soul) return;
    const idx = state.soul.gallery.findIndex((g) => g.id === plant.id);
    if (idx !== -1) {
      state.soul.gallery[idx] = { ...plant, moments: [...(plant.moments || [])] };
    } else if (plant.waterCount >= plant.targetWaters) {
      state.soul.gallery.unshift({ ...plant, moments: [...(plant.moments || [])] });
    }
  }

  let soulPourRaf = null;
  let activeSoulDragMove = null;
  let activeSoulDragEnd = null;
  window.addEventListener('touchmove', (e) => {
    if (activeSoulDragMove && e.touches.length === 1) {
      e.preventDefault();
      activeSoulDragMove(e.touches[0].clientX, e.touches[0].clientY);
    }
  }, { passive: false });
  window.addEventListener('touchend', () => { if (activeSoulDragEnd) activeSoulDragEnd(); }, { passive: true });
  window.addEventListener('touchcancel', () => { if (activeSoulDragEnd) activeSoulDragEnd(); }, { passive: true });
  window.addEventListener('mousemove', (e) => {
    if (activeSoulDragMove) {
      e.preventDefault();
      activeSoulDragMove(e.clientX, e.clientY);
    }
  });
  window.addEventListener('mouseup', () => { if (activeSoulDragEnd) activeSoulDragEnd(); });

  function renderSoulCard(playGrowAnim = false) {
    if (!state.soul) state.soul = loadSoulState();
    cancelAnimationFrame(soulPourRaf);
    activeSoulDragMove = null;
    activeSoulDragEnd = null;

    const plant = state.soul.currentPlant;
    const isGrown = plant.waterCount >= plant.targetWaters;

    els.soulStage.innerHTML = `
      <div id="soulCanvasArea" class="soul-canvas-area">
        <canvas id="soulStreamCanvas" class="soul-stream-canvas" aria-hidden="true"></canvas>
        <div class="soul-can-zone">
          <div id="soulCanMover" class="soul-can-mover">
            <button type="button" id="soulCanBtn" class="soul-can-btn" aria-label="Nhấn giữ và kéo bình nước tưới cây">
              ${buildWateringCanSvg(plant.canWater)}
              <span id="soulSpoutTip" class="soul-spout-tip" aria-hidden="true"></span>
              <span id="soulCanBadge" class="soul-can-badge ${plant.canWater > 0 ? '' : 'is-empty'}">${plant.canWater}</span>
            </button>
          </div>
        </div>

        <div class="soul-plant-stage">
          <div id="soulHeartsLayer" class="soul-hearts-layer" aria-hidden="true"></div>
          <div id="soulPlantWrap" class="soul-plant-wrap ${playGrowAnim ? 'is-growing' : ''}">
            ${buildSoulPlantSvg(plant.dna, plant.waterCount, plant.targetWaters, 'active')}
          </div>
        </div>
      </div>

      <div class="soul-controls">
        <div id="soulActionRow" class="soul-action-row">
          <button type="button" id="btnSoulAddMoment" class="soul-drop-btn" aria-label="Ghi lại khoảnh khắc hạnh phúc">${ICON_WATER_DROP}</button>
          <button type="button" id="btnSoulNewPot" class="soul-new-pot-btn ${isGrown ? '' : 'is-hidden'}">trồng chậu mới</button>
        </div>
      </div>
    `;

    const addBtn = document.getElementById('btnSoulAddMoment');
    if (addBtn) {
      addBtn.addEventListener('click', () => openSheet('soul-moment'));
    }

    const newPotBtn = document.getElementById('btnSoulNewPot');
    if (newPotBtn) {
      newPotBtn.addEventListener('click', () => {
        syncSoulGalleryEntry(plant);
        const carryWater = plant.canWater || 0;
        const carryPending = Array.isArray(plant.pendingMoments) ? [...plant.pendingMoments] : [];
        plant.canWater = 0;
        plant.pendingMoments = [];
        syncSoulGalleryEntry(plant);

        state.soul.plantCounter += 1;
        const nextPlant = createNewSoulPlant(state.soul.plantCounter, [plant, ...state.soul.gallery]);
        nextPlant.canWater = carryWater;
        nextPlant.pendingMoments = carryPending;
        state.soul.currentPlant = nextPlant;
        saveSoulState();
        renderSoulCard(true);
        updateBottomStamp();
        showToast('Đã gieo chậu cây mới');
      });
    }

    const canvasArea = document.getElementById('soulCanvasArea');
    const streamCanvas = document.getElementById('soulStreamCanvas');
    const canMover = document.getElementById('soulCanMover');
    const canBtn = document.getElementById('soulCanBtn');
    const spoutTip = document.getElementById('soulSpoutTip');
    const canBadge = document.getElementById('soulCanBadge');
    const heartsLayer = document.getElementById('soulHeartsLayer');
    const plantWrap = document.getElementById('soulPlantWrap');

    if (canvasArea && streamCanvas && canMover && canBtn && spoutTip && plantWrap) {
      const POUR_UNIT_MS = 3000;
      const HEART_COLORS = ['#F4698B', '#F28482', '#EC739C', '#F699A6'];
      const ctx = streamCanvas.getContext('2d');
      let canvasW = 0;
      let canvasH = 0;
      let isDragging = false;
      let startX = 0;
      let startY = 0;
      let curDx = 0;
      let curDy = 0;
      let pourElapsedMs = 0;
      let lastFrameTs = 0;
      let lastHeartTs = 0;
      let lastHitTs = 0;
      let emitCarry = 0;
      let particles = [];

      const resizeStreamCanvas = () => {
        const rect = streamCanvas.getBoundingClientRect();
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvasW = Math.max(1, rect.width);
        canvasH = Math.max(1, rect.height);
        streamCanvas.width = Math.round(canvasW * dpr);
        streamCanvas.height = Math.round(canvasH * dpr);
        if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      };

      const updateCanWaterVisual = () => {
        const liveUnits = Math.max(0, plant.canWater - (pourElapsedMs / POUR_UNIT_MS));
        const waterRect = document.getElementById('soulCanWaterRect');
        if (waterRect) {
          const ratio = Math.min(1, liveUnits / 4);
          const h = Math.round(ratio * 28);
          waterRect.setAttribute('y', String(66 - h));
          waterRect.setAttribute('height', String(h > 0 ? h + 6 : 0));
        }
        if (canBadge) {
          canBadge.textContent = String(plant.canWater);
          canBadge.classList.toggle('is-empty', plant.canWater <= 0);
        }
      };

      const spawnSoulHeart = () => {
        if (!heartsLayer) return;
        const h = document.createElement('span');
        h.className = 'soul-float-heart';
        h.textContent = '♥';
        const rx = Math.round((Math.random() - 0.5) * 76);
        const sway = Math.round((Math.random() - 0.5) * 20);
        const size = 12 + Math.floor(Math.random() * 6);
        const topPct = 28 + Math.floor(Math.random() * 34);
        h.style.setProperty('--hx', `${rx}px`);
        h.style.setProperty('--hsway', `${sway}px`);
        h.style.top = `${topPct}%`;
        h.style.fontSize = `${size}px`;
        h.style.color = HEART_COLORS[Math.floor(Math.random() * HEART_COLORS.length)];
        heartsLayer.appendChild(h);
        setTimeout(() => h.remove(), 1500);
      };

      const spawnBigSoulCompleteHeart = () => {
        if (!heartsLayer) return;
        const wrap = document.createElement('div');
        wrap.className = 'soul-big-heart-pop';
        wrap.innerHTML = `
          <svg viewBox="0 0 80 80" xmlns="http://www.w3.org/2000/svg">
            <path d="M 40 67 C 21 53 10 40 10 26 C 10 16 18 10 27 10 C 33 10 38 13.5 40 18.5 C 42 13.5 47 10 53 10 C 62 10 70 16 70 26 C 70 40 59 53 40 67 Z" fill="#F45B7A" stroke="#2D2A24" stroke-width="3.1" stroke-linejoin="round" />
            <path d="M 21 21 C 18 24 18 30 21 35" fill="none" stroke="rgba(255,253,246,0.82)" stroke-width="3.2" stroke-linecap="round" />
            <circle cx="25" cy="18" r="1.9" fill="#FFFDF6" opacity="0.86" />
            <path d="M 11 11 L 13 6 L 15 11 L 20 13 L 15 15 L 13 20 L 11 15 L 6 13 Z" fill="#F6D358" stroke="#2D2A24" stroke-width="1.3" stroke-linejoin="round" />
            <path d="M 68 13 L 69.6 9.2 L 71.2 13 L 75 14.6 L 71.2 16.2 L 69.6 20 L 68 16.2 L 64.2 14.6 Z" fill="#FF9EB2" stroke="#2D2A24" stroke-width="1.2" stroke-linejoin="round" />
            <circle cx="67" cy="54" r="2.6" fill="#F6D358" stroke="#2D2A24" stroke-width="1.2" />
          </svg>
        `;
        heartsLayer.appendChild(wrap);
        setTimeout(() => wrap.remove(), 1280);
      };

      const consumeOneWaterUnit = () => {
        if (plant.canWater <= 0) return;
        const prevRatio = Math.min(1, plant.waterCount / Math.max(1, plant.targetWaters));
        const prevStage = plant.waterCount === 0 ? 0 : (prevRatio >= 1 ? 4 : (prevRatio >= 0.68 ? 3 : (prevRatio >= 0.36 ? 2 : 1)));

        plant.canWater -= 1;
        plant.waterCount += 1;

        const nextMoment = plant.pendingMoments.shift();
        if (nextMoment) {
          plant.moments.push(nextMoment);
        } else {
          plant.moments.push({
            id: `sm_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
            text: 'water your soul with little happy moments',
            photos: [],
            createdAt: new Date().toISOString()
          });
        }

        if (plant.waterCount >= plant.targetWaters && !plant.grownAt) {
          plant.grownAt = new Date().toISOString();
          if (newPotBtn) newPotBtn.classList.remove('is-hidden');
        }
        state.soul.lastWateredAt = new Date().toISOString();
        state.soul.lastWaterRemindAt = null;
        dismissSoulWaterReminderBanner();
        syncSoulGalleryEntry(plant);
        saveSoulState();

        const nextRatio = Math.min(1, plant.waterCount / Math.max(1, plant.targetWaters));
        const nextStage = plant.waterCount === 0 ? 0 : (nextRatio >= 1 ? 4 : (nextRatio >= 0.68 ? 3 : (nextRatio >= 0.36 ? 2 : 1)));

        // Update plant SVG in-place without interrupting active drag, and always pop a giant bouncing heart!
        plantWrap.innerHTML = buildSoulPlantSvg(plant.dna, plant.waterCount, plant.targetWaters, 'active');
        spawnBigSoulCompleteHeart();
        plantWrap.classList.remove('is-growing', 'is-watered-bounce');
        void plantWrap.offsetWidth;
        if (nextStage > prevStage || plant.waterCount === plant.targetWaters) {
          plantWrap.classList.add('is-growing');
        } else {
          plantWrap.classList.add('is-watered-bounce');
        }
        if (navigator.vibrate) navigator.vibrate(18);
      };

      const getSceneGeometry = () => {
        const areaRect = streamCanvas.getBoundingClientRect();
        const spoutRect = spoutTip.getBoundingClientRect();
        const plantRect = plantWrap.getBoundingClientRect();
        const ratio = Math.min(1, plant.waterCount / Math.max(1, plant.targetWaters));
        const stage = plant.waterCount === 0 ? 0 : (ratio >= 1 ? 4 : (ratio >= 0.68 ? 3 : (ratio >= 0.36 ? 2 : 1)));

        const spoutX = (spoutRect.left + spoutRect.width * 0.5) - areaRect.left;
        const spoutY = (spoutRect.top + spoutRect.height * 0.5) - areaRect.top;
        const floorY = (plantRect.bottom - areaRect.top) - 6;

        // Pot soil / rim coordinates (SVG y≈154/220 -> 0.70, x≈58..142/200 -> 0.28..0.72)
        const potRimLeft = (plantRect.left - areaRect.left) + plantRect.width * 0.28;
        const potRimRight = (plantRect.left - areaRect.left) + plantRect.width * 0.72;
        const potSoilY = (plantRect.top - areaRect.top) + plantRect.height * 0.70;

        // Generous plant + pot hit zone: any water particle touching plant leaves, stem, or pot counts!
        const hitLeft = (plantRect.left - areaRect.left) + plantRect.width * 0.20;
        const hitRight = (plantRect.left - areaRect.left) + plantRect.width * 0.80;
        const hitTopRatio = stage === 0 ? 0.58 : (stage === 1 ? 0.48 : (stage === 2 ? 0.34 : 0.16));
        const hitTop = (plantRect.top - areaRect.top) + plantRect.height * hitTopRatio;

        return { spoutX, spoutY, floorY, potRimLeft, potRimRight, potSoilY, hitLeft, hitRight, hitTop };
      };

      const pourLoop = (now) => {
        const dt = lastFrameTs ? Math.min(50, now - lastFrameTs) : 16;
        const dtSec = dt / 1000;
        lastFrameTs = now;

        const isPouringActive = isDragging && plant.canWater > 0;
        canBtn.classList.toggle('is-pouring', isPouringActive);

        const geo = getSceneGeometry();

        // Emit light, airy stream of water droplets directly from the spout tip
        if (isPouringActive) {
          emitCarry += dtSec * 34; // ~34 droplets/sec -> gentle, airy watering-can shower
          while (emitCarry >= 1) {
            emitCarry -= 1;
            const spread = (Math.random() - 0.5) * 2;
            particles.push({
              x: geo.spoutX + spread * 3.4,
              y: geo.spoutY + (Math.random() - 0.5) * 3.2,
              vx: -52 + spread * 18,
              vy: 46 + Math.random() * 32,
              r: 1.55 + Math.random() * 1.1,
              alpha: 0.64 + Math.random() * 0.24,
              soilJitter: (Math.random() - 0.5) * 8,
              fadeAge: 0,
              fading: false
            });
          }
        } else {
          emitCarry = 0;
        }

        // Update particles, detect water-to-plant/pot hits, and render stream with floor fadeout
        let frameHitPlant = false;
        if (ctx) ctx.clearRect(0, 0, canvasW, canvasH);

        const nextParticles = [];
        for (let i = 0; i < particles.length; i++) {
          const pt = particles[i];
          const overPot = pt.x >= geo.potRimLeft && pt.x <= geo.potRimRight;
          const stopY = overPot ? (geo.potSoilY + (pt.soilJitter || 0)) : geo.floorY;

          if (!pt.fading) {
            pt.vy += 680 * dtSec;
            pt.x += pt.vx * dtSec;
            pt.y += pt.vy * dtSec;

            // Check if water particle touches the plant or pot soil/rim
            if (
              pt.x >= geo.hitLeft &&
              pt.x <= geo.hitRight &&
              pt.y >= geo.hitTop &&
              pt.y <= geo.floorY
            ) {
              frameHitPlant = true;
            }

            // Reached the soil/pot rim (if over pot) or floor (if outside pot) -> fade out smoothly
            if (pt.y >= stopY) {
              pt.y = stopY;
              pt.fading = true;
              pt.fadeAge = 0;
              pt.vx *= 0.22;
              if (overPot) frameHitPlant = true;
            }
          } else {
            pt.fadeAge += dtSec;
            pt.x += pt.vx * dtSec;
          }

          // Smooth fadeout over last 24px approaching soil/floor and for 0.14s upon touching
          let drawAlpha = pt.alpha;
          if (pt.fading) {
            const t = pt.fadeAge / 0.14;
            if (t >= 1) continue;
            drawAlpha *= (1 - t);
          } else if (pt.y > stopY - 24) {
            const near = Math.max(0, (stopY - pt.y) / 24);
            drawAlpha *= (0.35 + 0.65 * near);
          }

          if (ctx && drawAlpha > 0.02) {
            ctx.save();
            ctx.translate(pt.x, pt.y);
            if (!pt.fading) {
              const ang = Math.atan2(pt.vy, pt.vx);
              ctx.rotate(ang);
              const len = Math.min(7.6, 3.1 + Math.hypot(pt.vx, pt.vy) * 0.011);
              ctx.fillStyle = `rgba(74, 168, 232, ${drawAlpha.toFixed(3)})`;
              ctx.beginPath();
              ctx.ellipse(0, 0, len, pt.r, 0, 0, Math.PI * 2);
              ctx.fill();

              ctx.fillStyle = `rgba(186, 232, 255, ${(drawAlpha * 0.58).toFixed(3)})`;
              ctx.beginPath();
              ctx.ellipse(len * 0.18, -pt.r * 0.22, len * 0.45, pt.r * 0.42, 0, 0, Math.PI * 2);
              ctx.fill();
            } else {
              const spreadR = pt.r * (1.2 + (pt.fadeAge / 0.14) * 1.9);
              ctx.fillStyle = `rgba(92, 178, 236, ${(drawAlpha * 0.65).toFixed(3)})`;
              ctx.beginPath();
              ctx.ellipse(0, 0, spreadR, pt.r * 0.55, 0, 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.restore();
          }

          if (pt.y <= canvasH + 40) nextParticles.push(pt);
        }
        particles = nextParticles;

        if (isPouringActive && frameHitPlant) {
          lastHitTs = now;
        }
        const isHittingNow = isPouringActive && (now - lastHitTs <= 240);

        // Only advance 3-second water timer and float hearts when the stream actually hits the plant/pot!
        if (isHittingNow) {
          pourElapsedMs += dt;
          if (now - lastHeartTs >= 420) {
            lastHeartTs = now;
            spawnSoulHeart();
          }
          while (pourElapsedMs >= POUR_UNIT_MS && plant.canWater > 0) {
            pourElapsedMs -= POUR_UNIT_MS;
            consumeOneWaterUnit();
          }
          if (plant.canWater <= 0) {
            pourElapsedMs = 0;
            canBtn.classList.remove('is-pouring');
          }
        }

        updateCanWaterVisual();

        if (isDragging || particles.length > 0) {
          soulPourRaf = requestAnimationFrame(pourLoop);
        } else {
          soulPourRaf = null;
          if (ctx) ctx.clearRect(0, 0, canvasW, canvasH);
        }
      };

      const onMove = (x, y) => {
        if (!isDragging) return;
        curDx = x - startX;
        curDy = y - startY;
        canMover.style.transform = `translate3d(${curDx}px, ${curDy}px, 0)`;
      };

      const onEnd = () => {
        if (!isDragging) return;
        isDragging = false;
        curDx = 0;
        curDy = 0;
        activeSoulDragMove = null;
        activeSoulDragEnd = null;
        canBtn.classList.remove('is-dragging', 'is-pouring');
        canMover.classList.add('is-returning');
        canMover.style.transform = 'translate3d(0px, 0px, 0)';
        setTimeout(() => canMover.classList.remove('is-returning'), 380);
      };

      const onStart = (x, y, e) => {
        e.stopPropagation();
        if (e.cancelable) e.preventDefault();
        if (plant.canWater <= 0) {
          canBtn.classList.remove('is-shake');
          void canBtn.offsetWidth;
          canBtn.classList.add('is-shake');
          showToast('Bấm nút giọt nước để thêm khoảnh khắc trước nhé');
          return;
        }
        resizeStreamCanvas();
        isDragging = true;
        startX = x - curDx;
        startY = y - curDy;
        lastFrameTs = performance.now();
        lastHeartTs = 0;
        lastHitTs = 0;
        canMover.classList.remove('is-returning');
        canBtn.classList.add('is-dragging', 'is-pouring');
        activeSoulDragMove = onMove;
        activeSoulDragEnd = onEnd;
        cancelAnimationFrame(soulPourRaf);
        soulPourRaf = requestAnimationFrame(pourLoop);
      };

      canBtn.addEventListener('touchstart', (e) => {
        if (e.touches.length !== 1) return;
        onStart(e.touches[0].clientX, e.touches[0].clientY, e);
      }, { passive: false });

      canBtn.addEventListener('mousedown', (e) => {
        if (e.button !== 0) return;
        onStart(e.clientX, e.clientY, e);
      });
    }

    if (CARDS[state.activeCard]?.id === 'soul') updateBottomStamp();
  }

  function bindSoulMomentPhotoPicker(draftPhotos, rowId, uploadId, cameraId, onChange = null) {
    function renderDrafts() {
      if (typeof onChange === 'function') onChange();
      const row = document.getElementById(rowId);
      if (!row) return;
      if (draftPhotos.length === 0) {
        row.innerHTML = '';
        return;
      }
      row.innerHTML = draftPhotos.map((src, idx) => `
        <div class="draft-photo-item is-square is-soul-draft">
          <img src="${src}" alt="ảnh ${idx + 1}" />
          <button type="button" class="draft-crop-btn" data-soul-crop-photo="${idx}" aria-label="Cắt ảnh">${ICON_CROP}</button>
          <button type="button" class="draft-rm-btn" data-soul-rm-photo="${idx}" aria-label="Xóa ảnh">×</button>
        </div>
      `).join('');

      row.querySelectorAll('[data-soul-crop-photo]').forEach((btn) => {
        btn.addEventListener('click', async (e) => {
          e.stopPropagation();
          const i = parseInt(btn.dataset.soulCropPhoto, 10);
          const src = draftPhotos[i];
          if (!src) return;
          const res = await openImageCropper(src, '1:1');
          if (res && res.dataUrl) {
            draftPhotos[i] = res.dataUrl;
            renderDrafts();
            if (res.cropped) showToast('Đã cắt ảnh');
          }
        });
      });

      row.querySelectorAll('[data-soul-rm-photo]').forEach((btn) => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          const i = parseInt(btn.dataset.soulRmPhoto, 10);
          draftPhotos.splice(i, 1);
          renderDrafts();
        });
      });
    }

    async function handleFiles(fileList, isFromCamera = false) {
      const files = Array.from(fileList || []).filter((f) => f && f.type.startsWith('image/'));
      if (files.length === 0) return;
      if (files.length === 1) {
        const rawCameraFile = isFromCamera ? files[0] : null;
        const compressed = await compressImageFile(files[0]);
        if (!compressed) return;
        const res = await openImageCropper(compressed, '1:1', {
          isFromCamera,
          originalCameraFile: rawCameraFile
        });
        if (res && res.dataUrl) {
          draftPhotos.push(res.dataUrl);
          renderDrafts();
          if (res.cropped) showToast('Đã cắt ảnh');
        }
        return;
      }
      for (const f of files) {
        const compressed = await compressImageFile(f);
        if (compressed) {
          draftPhotos.push(compressed);
          renderDrafts();
          if (isFromCamera && !isIOSPlatform()) {
            const camFile = normalizeCameraFileForShare(f, compressed);
            if (camFile) triggerSaveImageFileToDevice(camFile, compressed, { isAutoCamera: true });
          }
        }
      }
    }

    bindGlobalMediaInputs((fileList, isFromCamera) => {
      handleFiles(fileList, isFromCamera);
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

    renderDrafts();
  }

  function openSoulPhotoViewer(photos, startIdx = 0) {
    if (!els.shareOverlay || !els.shareCard || !Array.isArray(photos) || photos.length === 0) return;
    let idx = Math.max(0, Math.min(startIdx, photos.length - 1));

    function renderViewer() {
      const src = photos[idx];
      const readyFile = String(src).startsWith('data:image/') ? dataUrlToImageFile(src, 'lams-soul') : null;
      els.shareCard.style.background = '#F8FBF4';
      els.shareCard.style.color = 'var(--ink-soul)';
      els.shareCard.innerHTML = `
        <div class="soul-lightbox-img-wrap">
          <img src="${src}" alt="ảnh khoảnh khắc" />
        </div>
        ${photos.length > 1 ? `
          <div class="soul-lightbox-strip">
            ${photos.map((p, i) => `
              <button type="button" class="soul-lightbox-thumb ${i === idx ? 'is-active' : ''}" data-slb-idx="${i}">
                <img src="${p}" alt="ảnh ${i + 1}" />
              </button>
            `).join('')}
          </div>
        ` : ''}
        <div class="share-modal-actions" style="grid-template-columns:1fr 1.35fr;gap:8px;">
          <button type="button" id="soulLbClose" class="winner-btn" style="background:var(--chip-soul);color:var(--ink-soul);">đóng</button>
          <button type="button" id="soulLbSave" class="winner-btn" style="background:var(--ink-soul);color:#F2F6EA;">lưu về thư viện ảnh</button>
        </div>
      `;

      document.getElementById('soulLbClose')?.addEventListener('click', closeSharePopup);
      document.getElementById('soulLbSave')?.addEventListener('click', () => {
        const f = readyFile || dataUrlToImageFile(src, 'lams-soul');
        if (f) triggerSaveImageFileToDevice(f, src, { isAutoCamera: false });
        else openPhotoSaveMenuPopup(src, els.shareCard.querySelector('.soul-lightbox-img-wrap img'));
      });
      els.shareCard.querySelectorAll('[data-slb-idx]').forEach((btn) => {
        btn.addEventListener('click', () => {
          idx = parseInt(btn.dataset.slbIdx, 10);
          renderViewer();
        });
      });
    }

    renderViewer();
    openFixedLayer(els.shareOverlay);
  }

  function renderSoulAddMomentSheet() {
    const nowStamp = formatIsoStamp(new Date().toISOString());
    const draftPhotos = [];
    els.sheetBody.innerHTML = `
      <div class="cat-mgr-head" style="color:var(--ink-soul);">
        <h3 class="cat-mgr-title">water your soul</h3>
        <div class="cat-mgr-sub">${nowStamp} · water your soul with little happy moments</div>
      </div>
      <textarea id="soulMomentInput" class="field-place is-autogrow" placeholder="hôm nay có điều gì khiến bạn mỉm cười hoặc trân trọng..." style="background:var(--chip-soul);color:var(--ink-soul);min-height:92px;"></textarea>
      <div class="photo-btn-row">
        <label for="globalPhotoInput" class="photo-action-btn" style="background:var(--chip-soul);color:var(--ink-soul);">
          <span>tải ảnh</span>
        </label>
        <label for="globalCameraInput" class="photo-action-btn" style="background:var(--chip-soul);color:var(--ink-soul);">
          <span>chụp ảnh</span>
        </label>
      </div>
      <div id="soulDraftPhotosRow" class="draft-photos-row"></div>
      <div class="sheet-actions">
        <button type="button" id="soulCancelBtn" class="btn-icon-cancel is-soul-cancel" aria-label="Hủy">${ICON_CLOSE}</button>
        <button type="button" id="soulSaveBtn" class="btn-icon-save is-soul-save" aria-label="Thêm nước">${ICON_WATER_DROP}</button>
      </div>
    `;
    bindSoulMomentPhotoPicker(draftPhotos, 'soulDraftPhotosRow');
    document.getElementById('soulCancelBtn').addEventListener('click', closeSheet);
    document.getElementById('soulSaveBtn').addEventListener('click', () => {
      const inp = document.getElementById('soulMomentInput');
      const text = (inp?.value || '').trim();
      if (!text && draftPhotos.length === 0) { inp?.focus(); return; }
      const plant = state.soul.currentPlant;
      plant.pendingMoments.push({
        id: `sm_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        text,
        photos: [...draftPhotos],
        createdAt: new Date().toISOString()
      });
      plant.canWater += 1;
      saveSoulState();
      closeSheet();
      renderSoulCard(false);
      updateBottomStamp();
      showToast('+1 vạch nước vào bình');
    });
    setTimeout(() => document.getElementById('soulMomentInput')?.focus(), 140);
  }

  function formatSoulBloomedLine(plant) {
    const count = (plant.moments || []).length;
    if (!plant.grownAt) return `${count} khoảnh khắc đã tưới`;
    const dt = new Date(plant.grownAt);
    if (Number.isNaN(dt.getTime())) return `${count} khoảnh khắc đã tưới`;
    const timeStr = `${pad2(dt.getHours())}:${pad2(dt.getMinutes())}`;
    const dateStr = `${pad2(dt.getDate())}.${pad2(dt.getMonth() + 1)}.${dt.getFullYear()}`;
    return `Nở hoa vào ${timeStr} ngày ${dateStr} nhờ ${count} khoảnh khắc của bạn`;
  }

  function fitDatetimeInputFont(inp) {
    if (!inp) return;
    let sz = 14;
    inp.style.fontSize = `${sz}px`;
    while (sz > 10 && inp.scrollWidth > inp.clientWidth + 1) {
      sz -= 0.5;
      inp.style.fontSize = `${sz}px`;
    }
  }

  async function moveSoulMomentToTrash(plantId, momentId) {
    const targets = [];
    if (state.soul.currentPlant && state.soul.currentPlant.id === plantId) {
      targets.push(state.soul.currentPlant);
    }
    const galItem = (state.soul.gallery || []).find((g) => g.id === plantId);
    if (galItem && !targets.includes(galItem)) {
      targets.push(galItem);
    }
    if (targets.length === 0) return;

    const sourcePlant = targets[0];
    const targetMoment = (sourcePlant.moments || []).find((m) => m.id === momentId);
    if (targetMoment) {
      if (!Array.isArray(state.soul.momentTrash)) state.soul.momentTrash = [];
      state.soul.momentTrash.unshift({
        id: targetMoment.id,
        text: targetMoment.text || '',
        photos: Array.isArray(targetMoment.photos) ? [...targetMoment.photos] : [],
        createdAt: targetMoment.createdAt || new Date().toISOString(),
        plantId,
        plantName: sourcePlant.customName || '',
        deletedAt: new Date().toISOString()
      });
    }

    targets.forEach((pl) => {
      const beforeLen = Array.isArray(pl.moments) ? pl.moments.length : 0;
      pl.moments = (pl.moments || []).filter((m) => m.id !== momentId);
      if (pl.moments.length < beforeLen) {
        if (!pl.grownAt) {
          pl.waterCount = Math.max(0, (pl.waterCount || 0) - 1);
        } else {
          pl.waterCount = Math.max(pl.targetWaters || 4, (pl.waterCount || 0) - 1);
        }
      }
    });

    await saveSoulState();
    closeSheet();
    if (state.soul.currentPlant && state.soul.currentPlant.id === plantId) {
      renderSoulCard(false);
    }
    updateBottomStamp();
    openSoulPlantDetail(plantId, state.soulDetailFromGallery);
    showToast('Đã chuyển vào mục đã xóa');
  }

  function renderSoulEditMomentSheet({ plantId, momentId }) {
    const plant = (state.soul.currentPlant.id === plantId)
      ? state.soul.currentPlant
      : state.soul.gallery.find((g) => g.id === plantId);
    if (!plant) { closeSheet(); return; }
    const moment = (plant.moments || []).find((m) => m.id === momentId);
    if (!moment) { closeSheet(); return; }
    const draftPhotos = Array.isArray(moment.photos) ? [...moment.photos] : [];

    els.sheetBody.innerHTML = `
      <div class="soul-dt-box">
        <input id="soulEditDt" class="soul-dt-input" type="datetime-local" value="${toDatetimeLocalValue(moment.createdAt)}" />
      </div>
      <textarea id="soulEditNote" class="field-place is-autogrow" placeholder="ghi chú khoảnh khắc..." style="background:var(--chip-soul);color:var(--ink-soul);min-height:84px;">${escapeHtml(moment.text || '')}</textarea>
      <div class="photo-btn-row">
        <label for="globalPhotoInput" class="photo-action-btn" style="background:var(--chip-soul);color:var(--ink-soul);">
          <span>tải ảnh</span>
        </label>
        <label for="globalCameraInput" class="photo-action-btn" style="background:var(--chip-soul);color:var(--ink-soul);">
          <span>chụp ảnh</span>
        </label>
      </div>
      <div id="soulEditDraftPhotosRow" class="draft-photos-row"></div>
      <div class="sheet-actions is-triple">
        <button type="button" id="soulEditCancel" class="btn-icon-cancel is-soul-cancel" aria-label="Hủy">${ICON_CLOSE}</button>
        <button type="button" id="soulEditDelete" class="btn-icon-delete" aria-label="Xóa khoảnh khắc">${ICON_TRASH}</button>
        <button type="button" id="soulEditSave" class="btn-icon-save is-soul-save" aria-label="Lưu">${buildMorphSaveIconHtml(false)}</button>
      </div>
    `;

    const dtInput = document.getElementById('soulEditDt');
    const noteInput = document.getElementById('soulEditNote');
    const saveBtnEl = document.getElementById('soulEditSave');
    const origDt = toDatetimeLocalValue(moment.createdAt);
    const origText = (moment.text || '').trim();
    const origPhotosSig = draftPhotos.join('\u0001');

    const syncSoulMomentDirty = () => {
      if (!saveBtnEl) return;
      const isDirty = (
        (dtInput?.value || '') !== origDt ||
        (noteInput?.value || '').trim() !== origText ||
        draftPhotos.join('\u0001') !== origPhotosSig
      );
      setMorphSaveChecked(saveBtnEl, isDirty);
    };

    requestAnimationFrame(() => fitDatetimeInputFont(dtInput));
    dtInput?.addEventListener('input', syncSoulMomentDirty);
    dtInput?.addEventListener('change', () => {
      fitDatetimeInputFont(dtInput);
      syncSoulMomentDirty();
    });
    noteInput?.addEventListener('input', syncSoulMomentDirty);

    bindSoulMomentPhotoPicker(draftPhotos, 'soulEditDraftPhotosRow', null, null, syncSoulMomentDirty);
    document.getElementById('soulEditCancel').addEventListener('click', closeSheet);
    document.getElementById('soulEditDelete').addEventListener('click', () => {
      moveSoulMomentToTrash(plantId, momentId);
    });
    document.getElementById('soulEditSave').addEventListener('click', () => {
      const nextText = (document.getElementById('soulEditNote')?.value || '').trim();
      const dtVal = dtInput?.value;
      if (!nextText && draftPhotos.length === 0) return;
      moment.text = nextText;
      moment.photos = [...draftPhotos];
      if (dtVal) {
        const parsed = new Date(dtVal);
        if (!Number.isNaN(parsed.getTime())) moment.createdAt = parsed.toISOString();
      }
      const mirror = state.soul.gallery.find((g) => g.id === plantId);
      if (mirror && mirror !== plant) {
        const mm = (mirror.moments || []).find((m) => m.id === momentId);
        if (mm) {
          mm.text = moment.text;
          mm.photos = [...draftPhotos];
          mm.createdAt = moment.createdAt;
        }
      }
      if (state.soul.currentPlant.id === plantId && state.soul.currentPlant !== plant) {
        const cm = (state.soul.currentPlant.moments || []).find((m) => m.id === momentId);
        if (cm) {
          cm.text = moment.text;
          cm.photos = [...draftPhotos];
          cm.createdAt = moment.createdAt;
        }
      }
      saveSoulState();
      closeSheet();
      if (state.soul.currentPlant.id === plantId) renderSoulCard(false);
      openSoulPlantDetail(plantId, state.soulDetailFromGallery);
      showToast('Đã cập nhật khoảnh khắc');
    });
  }

  function renderSoulDeleteMomentConfirmSheet({ plantId, momentId }) {
    moveSoulMomentToTrash(plantId, momentId);
  }

  /* ==================== REUSABLE HAND-DRAWN PENCIL SPOTLIGHT GUIDE ENGINE ==================== */
  let activePencilGuide = null;
  let hiddenGuideTargetEl = null;

  function clearPencilGuideTargetOverlay() {
    if (hiddenGuideTargetEl) {
      hiddenGuideTargetEl.style.visibility = '';
      hiddenGuideTargetEl = null;
    }
    if (els.pencilGuideTargetOverlay) {
      els.pencilGuideTargetOverlay.innerHTML = '';
      els.pencilGuideTargetOverlay.classList.add('is-hidden');
    }
  }

  function stopPencilGuide() {
    clearPencilGuideTargetOverlay();
    if (!activePencilGuide) return;
    activePencilGuide = null;
    if (els.pencilGuideOverlay) {
      closeFixedLayer(els.pencilGuideOverlay, 250, () => {
        if (els.pencilGuideSvg) els.pencilGuideSvg.innerHTML = '';
      });
    }
  }

  function renderCurrentPencilGuideStep() {
    clearPencilGuideTargetOverlay();
    if (!activePencilGuide || !els.pencilGuideOverlay || !els.pencilGuideSvg || !els.pencilGuideNote) return;
    const { steps, index } = activePencilGuide;
    const step = steps[index];
    if (!step) {
      stopPencilGuide();
      return;
    }

    const targetEl = typeof step.getTarget === 'function' ? step.getTarget() : document.querySelector(step.selector);
    if (!targetEl) {
      advancePencilGuide();
      return;
    }

    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const rect = targetEl.getBoundingClientRect();
    const pad = step.pad ?? 11;

    if (typeof step.getTargetOverlayHtml === 'function' && els.pencilGuideTargetOverlay) {
      targetEl.style.visibility = 'hidden';
      hiddenGuideTargetEl = targetEl;
      els.pencilGuideTargetOverlay.style.left = `${rect.left}px`;
      els.pencilGuideTargetOverlay.style.top = `${rect.top}px`;
      els.pencilGuideTargetOverlay.style.width = `${rect.width}px`;
      els.pencilGuideTargetOverlay.style.height = `${rect.height}px`;
      els.pencilGuideTargetOverlay.innerHTML = step.getTargetOverlayHtml();
      els.pencilGuideTargetOverlay.classList.remove('is-hidden');
    }

    let sx, sy, sw, sh, sr;
    if (step.shape === 'circle') {
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const side = Math.max(rect.width, rect.height) + pad * 2;
      sx = cx - side / 2;
      sy = cy - side / 2;
      sw = side;
      sh = side;
      sr = side / 2;
    } else {
      sx = rect.left - pad;
      sy = rect.top - pad;
      sw = rect.width + pad * 2;
      sh = rect.height + pad * 2;
      sr = step.radius ?? 22;
    }

    const tcx = sx + sw / 2;
    const tcy = sy + sh / 2;

    if (els.pencilGuideCounter) {
      els.pencilGuideCounter.textContent = `${index + 1}/${steps.length}`;
    }
    if (els.btnPencilGuideSkip) {
      els.btnPencilGuideSkip.textContent = tr('Skip');
    }

    // Measure note box height & width first
    const noteEl = els.pencilGuideNote;
    noteEl.textContent = tr(step.text);
    noteEl.style.left = '22px';
    noteEl.style.top = '0px';
    noteEl.style.opacity = '0';
    const noteW = noteEl.offsetWidth || 248;
    const noteH = noteEl.offsetHeight || 74;

    const topBarRect = els.pencilGuideOverlay.querySelector('.pencil-guide-top')?.getBoundingClientRect();
    const topSafeLimit = topBarRect && topBarRect.bottom > 0 ? Math.ceil(topBarRect.bottom + 16) : 118;
    const arrowSpan = step.arrowSpan ?? 72;
    let place = step.placement || (tcy > vh * 0.5 ? 'top' : 'bottom');
    if (place === 'top' && (sy - topSafeLimit - noteH) < 42 && (vh - 36 - (sy + sh) - noteH) >= 48) {
      place = 'bottom';
    } else if (place === 'bottom' && (vh - 36 - (sy + sh) - noteH) < 42 && (sy - topSafeLimit - noteH) >= 48) {
      place = 'top';
    }

    let noteTop;
    if (place === 'top') {
      noteTop = sy - arrowSpan - noteH;
      if (noteTop < topSafeLimit) noteTop = topSafeLimit;
    } else {
      noteTop = sy + sh + arrowSpan;
      if (noteTop + noteH > vh - 36) noteTop = Math.max(topSafeLimit, vh - 36 - noteH);
    }

    const offsetX = step.offsetX ?? (tcx < vw * 0.45 ? 36 : (tcx > vw * 0.55 ? -36 : 16));
    let noteLeft = tcx - noteW / 2 + offsetX;
    noteLeft = Math.max(20, Math.min(vw - noteW - 20, noteLeft));

    noteEl.style.left = `${Math.round(noteLeft)}px`;
    noteEl.style.top = `${Math.round(noteTop)}px`;
    noteEl.style.opacity = '1';

    // Compute hand-drawn curved arrow with breathing gap at BOTH ends (13px from note & 13px from spotlight)
    const gapNote = 13;
    const gapSpot = 13;
    const ncx = noteLeft + noteW / 2;
    const noteBelowTarget = noteTop >= sy + sh * 0.5;

    let x1, y1, x2, y2;
    if (noteBelowTarget) {
      x1 = Math.max(noteLeft + 26, Math.min(noteLeft + noteW - 26, ncx + (tcx - ncx) * 0.25));
      y1 = noteTop - gapNote;
      if (step.shape === 'circle') {
        const angToNote = Math.atan2(y1 - tcy, x1 - tcx);
        x2 = tcx + Math.cos(angToNote) * (sr + gapSpot);
        y2 = tcy + Math.sin(angToNote) * (sr + gapSpot);
      } else {
        x2 = Math.max(sx + 24, Math.min(sx + sw - 24, tcx + (x1 - tcx) * 0.25));
        y2 = sy + sh + gapSpot;
      }
    } else {
      x1 = Math.max(noteLeft + 26, Math.min(noteLeft + noteW - 26, ncx + (tcx - ncx) * 0.25));
      y1 = noteTop + noteH + gapNote;
      if (step.shape === 'circle') {
        const angToNote = Math.atan2(y1 - tcy, x1 - tcx);
        x2 = tcx + Math.cos(angToNote) * (sr + gapSpot);
        y2 = tcy + Math.sin(angToNote) * (sr + gapSpot);
      } else {
        x2 = Math.max(sx + 24, Math.min(sx + sw - 24, tcx + (x1 - tcx) * 0.25));
        y2 = sy - gapSpot;
      }
    }

    const dx = x2 - x1;
    const dy = y2 - y1;
    const dist = Math.hypot(dx, dy) || 1;
    const bendSign = (x1 <= x2) ? -1 : 1;
    const bendAmt = Math.min(28, Math.max(12, dist * 0.24)) * bendSign;
    const ctrlX = (x1 + x2) / 2 + (-dy / dist) * bendAmt;
    const ctrlY = (y1 + y2) / 2 + (dx / dist) * bendAmt;

    const endAng = Math.atan2(y2 - ctrlY, x2 - ctrlX);
    const barb1X = x2 + Math.cos(endAng + 2.52) * 13;
    const barb1Y = y2 + Math.sin(endAng + 2.52) * 13;
    const barb2X = x2 + Math.cos(endAng - 2.62) * 11.5;
    const barb2Y = y2 + Math.sin(endAng - 2.62) * 11.5;

    const shaftD = `M ${x1.toFixed(1)} ${y1.toFixed(1)} Q ${ctrlX.toFixed(1)} ${ctrlY.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`;
    const headD = `M ${barb1X.toFixed(1)} ${barb1Y.toFixed(1)} L ${x2.toFixed(1)} ${y2.toFixed(1)} L ${barb2X.toFixed(1)} ${barb2Y.toFixed(1)}`;

    els.pencilGuideSvg.setAttribute('viewBox', `0 0 ${vw} ${vh}`);
    els.pencilGuideSvg.innerHTML = `
      <defs>
        <mask id="pgSpotlightMask">
          <rect x="0" y="0" width="${vw}" height="${vh}" fill="#FFFFFF" />
          <rect x="${sx.toFixed(1)}" y="${sy.toFixed(1)}" width="${sw.toFixed(1)}" height="${sh.toFixed(1)}" rx="${sr.toFixed(1)}" ry="${sr.toFixed(1)}" fill="#000000" />
        </mask>
        <filter id="pgPencilFilter" x="-30%" y="-30%" width="160%" height="160%" color-interpolation-filters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency="0.065" numOctaves="2" seed="7" result="noise" />
          <feDisplacementMap in="SourceGraphic" in2="noise" scale="1.75" xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </defs>
      <rect x="0" y="0" width="${vw}" height="${vh}" fill="rgba(18, 26, 17, 0.58)" mask="url(#pgSpotlightMask)" />
      <rect x="${(sx - 2).toFixed(1)}" y="${(sy - 2).toFixed(1)}" width="${(sw + 4).toFixed(1)}" height="${(sh + 4).toFixed(1)}" rx="${(sr + 2).toFixed(1)}" ry="${(sr + 2).toFixed(1)}" fill="none" stroke="rgba(255, 253, 245, 0.62)" stroke-width="1.6" stroke-dasharray="5 5" filter="url(#pgPencilFilter)" />
      <g filter="url(#pgPencilFilter)">
        <path id="pgArrowShaft" class="pencil-guide-arrow-shaft" d="${shaftD}" fill="none" stroke="#FFFDF5" stroke-width="2.3" stroke-linecap="round" />
        <path id="pgArrowHead" class="pencil-guide-arrow-head" d="${headD}" fill="none" stroke="#FFFDF5" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" />
      </g>
    `;

    const shaftEl = document.getElementById('pgArrowShaft');
    const headEl = document.getElementById('pgArrowHead');
    if (shaftEl && typeof shaftEl.getTotalLength === 'function') {
      const len = Math.ceil(shaftEl.getTotalLength());
      shaftEl.style.strokeDasharray = `${len}`;
      shaftEl.style.strokeDashoffset = `${len}`;
      shaftEl.getBoundingClientRect();
      requestAnimationFrame(() => {
        shaftEl.style.strokeDashoffset = '0';
        if (headEl) headEl.classList.add('is-drawn');
      });
    } else if (headEl) {
      headEl.classList.add('is-drawn');
    }
  }

  function advancePencilGuide() {
    if (!activePencilGuide) return;
    activePencilGuide.index += 1;
    if (activePencilGuide.index >= activePencilGuide.steps.length) {
      stopPencilGuide();
    } else {
      renderCurrentPencilGuideStep();
    }
  }

  function startPencilGuide(steps) {
    if (!Array.isArray(steps) || steps.length === 0 || !els.pencilGuideOverlay) return;
    activePencilGuide = { steps, index: 0 };
    openFixedLayer(els.pencilGuideOverlay);
    requestAnimationFrame(() => renderCurrentPencilGuideStep());
  }

  function buildSoulGrowthOverlayHtml() {
    const guideBonsaiDna = {
      v2: true,
      potShape: 'bonsai_tray',
      potPattern: 'plain',
      potColor: '#C97F62',
      form: 'bonsai_tree',
      leafStyle: 'round',
      bloomStyle: 'sakura',
      accent: 'floating_petals',
      species: 'bonsai',
      leafColor: '#4E8C57',
      leafColor2: '#75AE62',
      bloomColor: '#F497A9',
      bloomColor2: '#F8D46B',
      seed: 24
    };
    return `
      <div class="pg-growth-overlay" aria-hidden="true">
        <div class="pg-growth-pot">${buildSoulPlantSvg(guideBonsaiDna, 6, 6, 'gd_pot', { layer: 'pot' })}</div>
        <div class="pg-growth-frame is-f1">${buildSoulPlantSvg(guideBonsaiDna, 1, 6, 'gd_f1', { layer: 'plant' })}</div>
        <div class="pg-growth-frame is-f2">${buildSoulPlantSvg(guideBonsaiDna, 3, 6, 'gd_f2', { layer: 'plant' })}</div>
        <div class="pg-growth-frame is-f3">${buildSoulPlantSvg(guideBonsaiDna, 6, 6, 'gd_f3', { layer: 'plant' })}</div>
      </div>
    `;
  }

  function getSoulGuideSteps() {
    return [
      {
        selector: '#btnSoulAddMoment',
        shape: 'circle',
        pad: 11,
        placement: 'top',
        arrowSpan: 76,
        offsetX: -18,
        text: 'Bấm để lưu lại khoảnh khắc của bạn, và chuyển hóa nó thành sự sống cho cây hoa.'
      },
      {
        selector: '#soulCanBtn',
        shape: 'circle',
        pad: 10,
        placement: 'bottom',
        arrowSpan: 68,
        offsetX: 34,
        text: 'Nhấn giữ và kéo bình nghiêng về phía chậu để tưới những giọt niềm vui bạn vừa tích góp.'
      },
      {
        selector: '#soulPlantWrap',
        shape: 'rect',
        pad: 8,
        radius: 26,
        placement: 'top',
        arrowSpan: 56,
        offsetX: 14,
        getTargetOverlayHtml: buildSoulGrowthOverlayHtml,
        text: 'Mỗi lần tưới, cây sẽ lớn thêm một chút. Khi niềm vui đủ đầy, cây tâm hồn sẽ trưởng thành và nở hoa'
      },
      {
        selector: '#btnMenu',
        shape: 'circle',
        pad: 10,
        placement: 'top',
        arrowSpan: 76,
        offsetX: 16,
        text: 'Mở My Garden để xem những cây hoa bạn đã nuôi dưỡng'
      }
    ];
  }

  function openSoulCareGuideModal() {
    state.activeModalType = 'soul-care-guide';
    els.modalBody.innerHTML = `
      <div class="soul-guide-wrap">
        <div class="soul-guide-card">
          <h3 class="soul-guide-title"><span>Hướng dẫn chăm sóc</span><br /><span>Cây hoa Tâm hồn</span></h3>
          <div class="soul-guide-essay">
            <p>Mỗi ngày đi qua đều có những khoảnh khắc nhỏ bé khiến bạn mỉm cười, thấy biết ơn hoặc nhẹ lòng hơn một chút — dù chỉ là một ly cà phê ngon, một lời khen bất ngờ, hay vài phút bình yên cuối ngày.</p>
            <p>Ở đây, mỗi niềm vui nhỏ bạn ghi lại sẽ hóa thành một giọt nước để tưới cho chậu cây của riêng mình. Chăm sóc cây hoa cũng chính là cách bạn dừng lại, lắng nghe và nuôi dưỡng tâm hồn mỗi ngày.</p>
            <p>Khi đủ đầy khoảnh khắc, cây sẽ nở thành một dáng hoa độc nhất và lưu lại trong khu vườn của bạn — như một cuốn nhật ký dịu dàng về những điều tử tế đã từng ghé qua.</p>
          </div>
        </div>
        <button type="button" id="btnSoulToolGuide" class="soul-guide-cta-btn">Hướng dẫn về từng công cụ</button>
      </div>
    `;
    document.getElementById('btnSoulToolGuide')?.addEventListener('click', () => {
      openSheet('soul-guide-confirm');
    });
    showModal('Water My Soul', 'soul');
  }

  function renderSoulGuideConfirmSheet() {
    els.sheetBody.innerHTML = `
      <div class="confirm-box">
        <p class="confirm-text" style="color:var(--ink-soul);">Bắt đầu hướng dẫn?</p>
        <div class="sheet-actions">
          <button type="button" id="soulGuideNo" class="btn-icon-cancel is-soul-cancel" aria-label="Hủy">${ICON_CLOSE}</button>
          <button type="button" id="soulGuideYes" class="btn-icon-save is-soul-save" aria-label="Bắt đầu">${ICON_CHECK}</button>
        </div>
      </div>
    `;
    document.getElementById('soulGuideNo')?.addEventListener('click', closeSheet);
    document.getElementById('soulGuideYes')?.addEventListener('click', () => {
      closeSheet();
      closeModal();
      setTimeout(() => {
        const soulIdx = CARDS.findIndex((c) => c.id === 'soul');
        if (soulIdx !== -1 && state.activeCard !== soulIdx) {
          switchCard(soulIdx, 1, true);
        }
        startPencilGuide(getSoulGuideSteps());
      }, 280);
    });
  }

  function renderSoulMenuSheet() {
    els.sheetBody.innerHTML = `
      <div class="menu-list">
        <button type="button" id="soulMenuGallery" class="menu-item is-soul-menu">
          <span class="menu-item-name">My Garden</span>
        </button>
        <button type="button" id="soulMenuCurrent" class="menu-item is-soul-menu">
          <span class="menu-item-name">Check on My Plant</span>
          <span class="menu-item-desc">${state.soul.currentPlant.moments.length} khoảnh khắc</span>
        </button>
        <button type="button" id="soulMenuGuide" class="menu-item is-soul-menu">
          <span class="menu-item-name">Hướng dẫn chăm sóc</span>
        </button>
      </div>
    `;
    document.getElementById('soulMenuGallery').addEventListener('click', () => { closeSheet(); openSoulGalleryModal(); });
    document.getElementById('soulMenuCurrent').addEventListener('click', () => { closeSheet(); openSoulPlantDetail(state.soul.currentPlant.id, false); });
    document.getElementById('soulMenuGuide').addEventListener('click', () => { closeSheet(); openSoulCareGuideModal(); });
  }

  let kygGifTimer = null;
  function stopKnowYourGardenGifTimer() {
    if (kygGifTimer) {
      clearInterval(kygGifTimer);
      kygGifTimer = null;
    }
  }

  const KNOW_YOUR_GARDEN_SPECIES = [
    {
      id: 'bonsai',
      name: 'Bonsai',
      enName: 'Bonsai · Cây cảnh nghệ thuật',
      dna: {
        isCanonical: true,
        potShape: 'bonsai_tray',
        potPattern: 'plain',
        potColor: '#7E9EB8',
        form: 'bonsai_tree',
        leafStyle: 'round',
        bloomStyle: 'sakura',
        leafColor: '#4D8E53',
        leafColor2: '#78B46D',
        bloomColor: '#F59CAE',
        bloomColor2: '#FAD2DC',
        accent: 'none',
        seed: 24
      },
      note: 'Một dáng đại thụ thu nhỏ sống trong khay gốm cạn, được uốn nắn tỉ mỉ qua thời gian với từng tầng tán mây và rễ nổi trên thảm rêu xanh.',
      symbolism: 'Sự kiên nhẫn, bình an nội tâm, trí tuệ điềm tĩnh và sự hòa hợp giữa con người với thiên nhiên.',
      funFact: 'Có những chậu Bonsai tại Nhật Bản đã sống hơn 800–1.000 năm tuổi, được truyền qua nhiều thế hệ nghệ nhân như báu vật sống của gia tộc.'
    },
    {
      id: 'sunflower',
      name: 'Hoa hướng dương',
      enName: 'Sunflower · Helianthus annuus',
      dna: {
        isCanonical: true,
        potShape: 'terracotta',
        potPattern: 'plain',
        potColor: '#D98A6C',
        form: 'single_tall',
        leafStyle: 'heart',
        bloomStyle: 'sunflower',
        leafColor: '#5A9B57',
        leafColor2: '#74A84E',
        bloomColor: '#F6C324',
        bloomColor2: '#E59A18',
        accent: 'none',
        seed: 50
      },
      note: 'Loài hoa vươn thân thẳng kiêu hãnh với vòng cánh vàng rực rỡ ôm lấy nhụy nâu sẫm tựa như một mặt trời nhỏ trong khu vườn.',
      symbolism: 'Niềm lạc quan, sức sống ấm áp, lòng trung thành và tinh thần luôn hướng về phía ánh sáng.',
      funFact: 'Một bông hướng dương thực ra không phải 1 bông hoa đơn lẻ mà là cụm gồm tới 1.000–2.000 bông hoa tí hon xếp theo đường xoắn ốc vàng Fibonacci!'
    },
    {
      id: 'iris',
      name: 'Hoa diên vĩ',
      enName: 'Bearded Iris · Iris germanica',
      dna: {
        isCanonical: true,
        potShape: 'amphora',
        potPattern: 'plain',
        potColor: '#EAE0CE',
        form: 'iris_fan',
        leafStyle: 'iris_blade',
        bloomStyle: 'iris',
        leafColor: '#4A8B6F',
        leafColor2: '#6C9E64',
        bloomColor: '#6B4DE6',
        bloomColor2: '#9A82F5',
        accent: 'none',
        seed: 33
      },
      note: 'Nổi bật với 3 cánh đài vươn cao thanh thoát và 3 cánh rủ mềm điểm vệt nhụy vàng óng, mọc trên cụm lá dẹt thẳng như lưỡi kiếm.',
      symbolism: 'Trí tuệ sâu sắc, lòng dũng cảm, niềm hy vọng và những tin lành được gửi gắm từ bầu trời.',
      funFact: 'Tên tiếng Anh "Iris" bắt nguồn từ Nữ thần Cầu vồng trong thần thoại Hy Lạp, và bức tranh "Irises" của danh họa Van Gogh là một trong những kiệt tác đắt giá nhất lịch sử.'
    },
    {
      id: 'gerbera',
      name: 'Hoa đồng tiền',
      enName: 'Gerbera Daisy · Gerbera jamesonii',
      dna: {
        isCanonical: true,
        potShape: 'round',
        potPattern: 'plain',
        potColor: '#EED286',
        form: 'gerbera_crown',
        leafStyle: 'gerbera_leaf',
        bloomStyle: 'gerbera',
        leafColor: '#5A9B57',
        leafColor2: '#74A84E',
        bloomColor: '#F05A4F',
        bloomColor2: '#FF9275',
        accent: 'none',
        seed: 42
      },
      note: 'Những tầng cánh thon dài xếp tròn trịa tỏa đều quanh tâm nhụy, vươn lên từ tán lá uốn lượn sát gốc đầy tươi tắn.',
      symbolism: 'Niềm vui thuần khiết, sự may mắn, thịnh vượng và nguồn năng lượng rạng rỡ cho những khởi đầu mới.',
      funFact: 'Hoa đồng tiền là loài hoa cắt cành được yêu thích thứ 5 trên toàn thế giới và còn được NASA ghi nhận có khả năng lọc không khí, nhả oxy ngay cả vào ban đêm.'
    },
    {
      id: 'rose',
      name: 'Hoa hồng',
      enName: 'Garden Rose · Rosa',
      dna: {
        isCanonical: true,
        potShape: 'footed',
        potPattern: 'plain',
        potColor: '#C89B6E',
        form: 'rose_bush',
        leafStyle: 'rose_leaf',
        bloomStyle: 'rose',
        leafColor: '#3E7F5B',
        leafColor2: '#5A9B57',
        bloomColor: '#DC354B',
        bloomColor2: '#F58293',
        accent: 'none',
        seed: 18
      },
      note: 'Đóa hoa xếp lớp cánh cuộn xoắn mềm như nhung đỏ thẫm trên cành gai cứng cáp cùng những chiếc lá khía răng cưa duyên dáng.',
      symbolism: 'Tình yêu nồng nàn, lòng biết ơn trân quý, vẻ đẹp kiêu hãnh đi cùng bản lĩnh mạnh mẽ.',
      funFact: 'Hóa thạch hoa hồng cổ nhất từng được tìm thấy có niên đại tới 35 triệu năm tuổi, và cây hồng già nhất thế giới ở Đức vẫn nở hoa suốt hơn 1.000 năm qua.'
    },
    {
      id: 'daisy',
      name: 'Cúc họa mi',
      enName: 'White Daisy · Bellis perennis',
      dna: {
        isCanonical: true,
        potShape: 'basket',
        potPattern: 'plain',
        potColor: '#D6AE68',
        form: 'bushy',
        leafStyle: 'oval',
        bloomStyle: 'daisy',
        leafColor: '#5A9B57',
        leafColor2: '#74A84E',
        bloomColor: '#FFFDF7',
        bloomColor2: '#F4C430',
        accent: 'none',
        seed: 50
      },
      note: 'Cụm hoa nhỏ nhắn với cánh trắng tinh khôi xòe quanh nhụy vàng ấm, mộc mạc như nắng sớm đầu mùa.',
      symbolism: 'Sự trong trẻo, chân thành, bình yên giản dị và những niềm vui nhỏ bé thường ngày.',
      funFact: 'Từ "Daisy" đến từ tiếng Anh cổ "Day\'s Eye" (đôi mắt ban ngày) vì hoa khép cánh đi ngủ khi hoàng hôn xuống và mở bừng ngay khi mặt trời mọc.'
    },
    {
      id: 'tulip',
      name: 'Hoa tulip',
      enName: 'Tulip · Tulipa',
      dna: {
        isCanonical: true,
        potShape: 'scallop',
        potPattern: 'plain',
        potColor: '#E9B4A6',
        form: 'bouquet',
        leafStyle: 'needle',
        bloomStyle: 'tulip',
        leafColor: '#4A8B6F',
        leafColor2: '#6FB59A',
        bloomColor: '#EC6A86',
        bloomColor2: '#F6A1B2',
        accent: 'none',
        seed: 29
      },
      note: 'Búp hoa khum tròn thanh lịch như chiếc cốc nhỏ đón sương mai, vươn lên giữa những phiến lá mướt xanh.',
      symbolism: 'Tình cảm trọn vẹn, sự thanh lịch, ấm áp và hơi thở tươi mới của mùa xuân.',
      funFact: 'Vào thế kỷ 17 tại Hà Lan ("Cơn sốt hoa Tulip"), một củ giống Tulip quý hiếm từng có giá ngang cả một căn biệt thự bên bờ kênh Amsterdam!'
    },
    {
      id: 'sakura',
      name: 'Hoa anh đào',
      enName: 'Cherry Blossom · Sakura',
      dna: {
        isCanonical: true,
        potShape: 'round',
        potPattern: 'plain',
        potColor: '#8EA89C',
        form: 'sakura_tree',
        leafStyle: 'sakura_leaf',
        bloomStyle: 'sakura',
        leafColor: '#5B8F52',
        leafColor2: '#82AD6B',
        bloomColor: '#F7A8BE',
        bloomColor2: '#FFE6EE',
        accent: 'none',
        seed: 50
      },
      note: 'Thân gỗ nâu trầm điểm vân ngang đặc trưng, vươn những nhánh mảnh mang từng chùm hoa năm cánh hồng phấn khẽ chẻ chữ V ở đầu cánh và nhị mảnh tỏa tia.',
      symbolism: 'Trân trọng khoảnh khắc hiện tại, vẻ đẹp mong manh thanh khiết và sự tái sinh đầy hy vọng.',
      funFact: 'Một cây anh đào chỉ nở rộ rực rỡ nhất trong khoảng 7 ngày mỗi năm, tạo nên truyền thống ngắm hoa "Hanami" hàng thế kỷ tại Nhật Bản.'
    },
    {
      id: 'lotus',
      name: 'Hoa sen',
      enName: 'Sacred Lotus · Nelumbo nucifera',
      dna: {
        isCanonical: true,
        potShape: 'footed',
        potPattern: 'plain',
        potColor: '#9BB7A4',
        form: 'lotus_pond',
        leafStyle: 'lotus_pad',
        bloomStyle: 'lotus',
        leafColor: '#438A6E',
        leafColor2: '#69AD8C',
        bloomColor: '#F286AA',
        bloomColor2: '#FCD4E2',
        accent: 'none',
        seed: 50
      },
      note: 'Những tán lá sen tròn gợn sóng vươn cuống thẳng từ chậu gốm, nâng niu đóa sen hồng nhiều tầng cánh bầu nhọn ôm gương sen vàng, búp sen e ấp và đài sen xanh.',
      symbolism: 'Sự thanh tịnh của tâm hồn, nghị lực vượt nghịch cảnh và vẻ đẹp thuần khiết không vướng bận.',
      funFact: 'Lá và cánh sen có cấu trúc nano siêu kỵ nước ("hiệu ứng lá sen"), và hạt sen cổ đại hơn 1.300 năm tuổi vẫn có thể nảy mầm nở hoa!'
    },
    {
      id: 'lavender',
      name: 'Hoa oải hương',
      enName: 'Lavender · Lavandula',
      dna: {
        isCanonical: true,
        potShape: 'tall',
        potPattern: 'plain',
        potColor: '#EAE0CE',
        form: 'bouquet',
        leafStyle: 'needle',
        bloomStyle: 'lavender',
        leafColor: '#6E9987',
        leafColor2: '#88AB9A',
        bloomColor: '#9678DC',
        bloomColor2: '#C1ADF2',
        accent: 'none',
        seed: 50
      },
      note: 'Những chuỗi nụ tím nhỏ li ti xếp dọc đầu cành mảnh, gợi cảm giác thư thái như cánh đồng gió miền Nam nước Pháp.',
      symbolism: 'Sự tĩnh lặng, chữa lành, chung thủy bền lâu và giấc ngủ êm đềm.',
      funFact: 'Hoa oải hương thực chất thuộc họ Bạc hà (Lamiaceae), và tên gọi "Lavender" bắt nguồn từ tiếng Latin "lavare" nghĩa là gội rửa, thanh lọc.'
    },
    {
      id: 'bell',
      name: 'Hoa chuông',
      enName: 'Bellflower · Campanula',
      dna: {
        isCanonical: true,
        potShape: 'scallop',
        potPattern: 'plain',
        potColor: '#9BA9D4',
        form: 'bell_arch',
        leafStyle: 'heart',
        bloomStyle: 'bell',
        leafColor: '#529457',
        leafColor2: '#73AC62',
        bloomColor: '#74A6E8',
        bloomColor2: '#F6D365',
        accent: 'none',
        seed: 50
      },
      note: 'Những chiếc chuông hoa xanh biếc ba thùy rủ nhẹ từ cuống nhỏ trên cành cong mềm mại như đang ngân vang khúc nhạc trong gió.',
      symbolism: 'Lời cảm ơn dịu dàng, sự khiêm nhường, gắn kết bền chặt và những điều lành sắp gõ cửa.',
      funFact: 'Trong chuyện cổ tích châu Âu, hoa chuông rừng được tin là chiếc chuông nhỏ đánh thức các nàng tiên thức dậy mỗi buổi bình minh.'
    },
    {
      id: 'hydrangea',
      name: 'Hoa cẩm tú cầu',
      enName: 'Hydrangea · Hydrangea macrophylla',
      dna: {
        isCanonical: true,
        potShape: 'round',
        potPattern: 'plain',
        potColor: '#B98EA7',
        form: 'bushy',
        leafStyle: 'teardrop',
        bloomStyle: 'hydrangea',
        leafColor: '#4A8B6F',
        leafColor2: '#6C9E64',
        bloomColor: '#78ACE8',
        bloomColor2: '#B79CED',
        accent: 'none',
        seed: 50
      },
      note: 'Chùm cầu tròn đầy đặn kết từ hàng chục cánh hoa nhỏ chuyển sắc xanh - tím dịu mát giữa tán lá xanh mướt.',
      symbolism: 'Lòng biết ơn chân thành, sự thấu hiểu sâu sắc và cảm xúc tròn đầy.',
      funFact: 'Cẩm tú cầu là "giấy quỳ tự nhiên" của khu vườn: đất chua cho hoa màu xanh lam, đất kiềm cho hoa màu hồng, còn trung tính sẽ chuyển sắc tím mơ màng!'
    },
    {
      id: 'poppy',
      name: 'Hoa anh túc',
      enName: 'Red Poppy · Papaver rhoeas',
      dna: {
        isCanonical: true,
        potShape: 'terracotta',
        potPattern: 'plain',
        potColor: '#C27D78',
        form: 'spiral_vine',
        leafStyle: 'fern',
        bloomStyle: 'poppy',
        leafColor: '#5A9B57',
        leafColor2: '#74A84E',
        bloomColor: '#E84D3D',
        bloomColor2: '#F4846E',
        accent: 'none',
        seed: 50
      },
      note: 'Bốn cánh mỏng tang mềm như lụa đỏ thắm ôm lấy nhụy đen huyền điểm những hạt phấn vàng rực.',
      symbolism: 'Trí tưởng tượng bay bổng, sự an ủi dịu êm, ký ức sâu lắng và giấc mơ bình yên.',
      funFact: 'Hạt hoa anh túc có thể nằm ngủ yên dưới lòng đất suốt hơn 80 năm và lập tức nảy mầm rực rỡ ngay khi đất được xới lên đón nắng.'
    },
    {
      id: 'dandelion',
      name: 'Bồ công anh',
      enName: 'Dandelion · Taraxacum',
      dna: {
        isCanonical: true,
        potShape: 'hex',
        potPattern: 'plain',
        potColor: '#9CA87D',
        form: 'single_tall',
        leafStyle: 'gerbera_leaf',
        bloomStyle: 'dandelion',
        leafColor: '#6C9E64',
        leafColor2: '#88AB75',
        bloomColor: '#FFFDF5',
        bloomColor2: '#F4D35E',
        accent: 'none',
        seed: 50
      },
      note: 'Quả cầu tơ trắng tinh mịn màng nâng niu những chiếc dù nhỏ sẵn sàng bay xa theo làn gió nhẹ.',
      symbolism: 'Điều ước thành hiện thực, tự do khám phá và sức sống bền bỉ ở bất cứ nơi đâu.',
      funFact: 'Mỗi chiếc "dù" hạt bồ công anh tạo ra một xoáy không khí vô hình phía trên giúp hạt có thể bay xa tới hàng kilomet chỉ nhờ một cơn gió thoảng.'
    },
    {
      id: 'starflower',
      name: 'Hoa sao',
      enName: 'Starflower · Borago officinalis',
      dna: {
        isCanonical: true,
        potShape: 'teacup',
        potPattern: 'plain',
        potColor: '#7E9EB8',
        form: 'bouquet',
        leafStyle: 'clover',
        bloomStyle: 'starflower',
        leafColor: '#5A9B57',
        leafColor2: '#74A84E',
        bloomColor: '#F5CC4D',
        bloomColor2: '#F28F3B',
        accent: 'none',
        seed: 50
      },
      note: 'Năm cánh nhọn cân đối tỏa sáng như những ngôi sao nhỏ lấp lánh giữa vòm lá ba thùy xinh xắn.',
      symbolism: 'Ánh sáng dẫn đường, lòng can đảm và niềm cảm hứng lấp lánh giữa đêm tối.',
      funFact: 'Trong văn hóa dân gian thời Trung cổ, hoa sao (Borage) được mệnh danh là loài hoa mang lại dũng khí và niềm vui cho trái tim người lữ hành.'
    },
    {
      id: 'lantern',
      name: 'Hoa lồng đèn',
      enName: 'Lantern Flower · Abutilon',
      dna: {
        isCanonical: true,
        potShape: 'amphora',
        potPattern: 'plain',
        potColor: '#B87856',
        form: 'weeping',
        leafStyle: 'maple',
        bloomStyle: 'lantern',
        leafColor: '#4E927E',
        leafColor2: '#6FB59A',
        bloomColor: '#F28A3C',
        bloomColor2: '#F9D26A',
        accent: 'none',
        seed: 50
      },
      note: 'Những búp hoa cam ấm áp buông rủ từ cành cong như dãy đèn lồng nhỏ thắp sáng góc vườn chiều.',
      symbolism: 'Sự ấm cúng sum vầy, may mắn dẫn lối và sự chở che dịu dàng.',
      funFact: 'Đài hoa lồng đèn bao bọc trái bên trong mỏng nhẹ như giấy lụa nhưng lại bền bỉ bảo vệ hạt giống vượt qua cả mưa gió mùa đông.'
    },
    {
      id: 'cactus',
      name: 'Xương rồng hoa',
      enName: 'Blooming Cactus · Cactaceae',
      dna: {
        isCanonical: true,
        potShape: 'terracotta',
        potPattern: 'plain',
        potColor: '#D98A6C',
        form: 'cactus_family',
        leafStyle: 'succulent',
        bloomStyle: 'lotus',
        leafColor: '#4E9A67',
        leafColor2: '#6CB380',
        bloomColor: '#E85D88',
        bloomColor2: '#F7A1B8',
        accent: 'none',
        seed: 2
      },
      note: 'Thân xanh mọng nước vững chãi bất chấp nắng hạn, âm thầm tích nhựa sống để bung nở đóa hoa hồng rực trên đỉnh.',
      symbolism: 'Nội lực kiên cường, vẻ đẹp ẩn giấu sau vẻ ngoài gai góc và tình cảm bền bỉ không đổi thay.',
      funFact: 'Nhiều loài xương rồng sa mạc dành hàng năm trời tích lũy năng lượng chỉ để nở rộ một đóa hoa lộng lẫy duy nhất trong vòng 24 giờ!'
    },
    {
      id: 'monstera',
      name: 'Trầu bà lá xẻ',
      enName: 'Monstera · Monstera deliciosa',
      dna: {
        isCanonical: true,
        potShape: 'striped',
        potPattern: 'plain',
        potColor: '#EAE0CE',
        form: 'bushy',
        leafStyle: 'monstera',
        bloomStyle: 'berries',
        leafColor: '#3E7F5B',
        leafColor2: '#62A375',
        bloomColor: '#E05353',
        bloomColor2: '#F48B6E',
        accent: 'none',
        seed: 50
      },
      note: 'Tán lá xanh thẫm xẻ thùy nghệ thuật đặc trưng của rừng nhiệt đới, điểm xuyết chùm quả mọng căng tràn sức sống.',
      symbolism: 'Sự sinh sôi dồi dào, trường thọ, phóng khoáng và không gian sống tràn ngập sinh khí.',
      funFact: 'Những khe xẻ tự nhiên trên lá Monstera không chỉ đẹp mà còn là tuyệt tác tiến hóa giúp lá chịu được gió bão rừng mưa và nhường ánh nắng cho tầng lá dưới!'
    },
    {
      id: 'bamboo',
      name: 'Trúc quân tử',
      enName: 'Lucky Bamboo · Bambusoideae',
      dna: {
        isCanonical: true,
        potShape: 'tall',
        potPattern: 'plain',
        potColor: '#8EA89C',
        form: 'bamboo_stalks',
        leafStyle: 'needle',
        bloomStyle: 'sakura',
        leafColor: '#68A357',
        leafColor2: '#88BD6E',
        bloomColor: '#FFF8E7',
        bloomColor2: '#F4D35E',
        accent: 'none',
        seed: 50
      },
      note: 'Những đốt thân xanh thanh mảnh mọc thẳng tắp từng gióng ngay ngắn cùng chồi lá thanh thoát.',
      symbolism: 'Khí chất chính trực, mềm dẻo mà bất khuất, bình an và may mắn bền lâu.',
      funFact: 'Tre trúc là loài thực vật lớn nhanh nhất hành tinh — một số loài có thể cao thêm tới gần 90cm chỉ trong vòng 1 ngày đêm!'
    },
    {
      id: 'fern',
      name: 'Dương xỉ xanh',
      enName: 'Forest Fern · Polypodiopsida',
      dna: {
        isCanonical: true,
        potShape: 'footed',
        potPattern: 'plain',
        potColor: '#9CA87D',
        form: 'fern_fountain',
        leafStyle: 'fern',
        bloomStyle: 'dandelion',
        leafColor: '#4D8F59',
        leafColor2: '#73B071',
        bloomColor: '#94D9B5',
        bloomColor2: '#FFF8E7',
        accent: 'none',
        seed: 50
      },
      note: 'Những tàu lá kép xanh mướt bung xòe mềm mại từ gốc như đài phun nước xanh mát giữa khu rừng sương.',
      symbolism: 'Sự chân thành, bình yên sâu thẳm, sức sống nguyên sơ và tâm hồn tươi mới.',
      funFact: 'Dương xỉ đã xanh tươi trên Trái Đất từ hơn 360 triệu năm trước — cổ xưa hơn cả loài khủng long hàng trăm triệu năm!'
    }
  ];

  function openKnowYourGardenModal() {
    stopKnowYourGardenGifTimer();
    state.activeModalType = 'soul-know-garden';

    els.modalBody.innerHTML = `
      <div class="kyg-top-bar">
        <button type="button" id="btnBackKygToGarden" class="soul-back-btn">← My Garden</button>
      </div>
      <div class="kyg-grid">
        ${KNOW_YOUR_GARDEN_SPECIES.map((sp, idx) => `
          <button type="button" class="kyg-tile" data-kyg-sp="${escapeHtml(sp.id)}">
            <div class="kyg-svg-box">${buildSoulPlantSvg(sp.dna, 8, 8, `kyg_${idx}`)}</div>
            <div class="kyg-tile-name">${escapeHtml(sp.name)}</div>
          </button>
        `).join('')}
      </div>
    `;

    document.getElementById('btnBackKygToGarden')?.addEventListener('click', openSoulGalleryModal);
    els.modalBody.querySelectorAll('[data-kyg-sp]').forEach((btn) => {
      btn.addEventListener('click', () => openKnowYourGardenSpeciesModal(btn.dataset.kygSp));
    });

    showModal('know your garden', 'soul');
  }

  function openKnowYourGardenSpeciesModal(speciesId) {
    stopKnowYourGardenGifTimer();
    const sp = KNOW_YOUR_GARDEN_SPECIES.find((x) => x.id === speciesId);
    if (!sp) return;
    state.activeModalType = 'soul-know-garden-detail';

    // 3 maturation frames for the animated GIF showcase:
    // Frame 0: Stage 1 (Sprout / Mầm non -> waterCount=1, targetWaters=4)
    // Frame 1: Stage 3 (Budding / Kết nụ -> waterCount=3, targetWaters=4)
    // Frame 2: Stage 4 (Full Mature Bloom / Trưởng thành -> waterCount=4, targetWaters=4)
    const frames = [
      { water: 1, target: 4, badge: '1/3 · Mầm non', short: 'Mầm non' },
      { water: 3, target: 4, badge: '2/3 · Kết nụ', short: 'Kết nụ' },
      { water: 4, target: 4, badge: '3/3 · Trưởng thành', short: 'Trưởng thành' }
    ];

    els.modalBody.innerHTML = `
      <div class="kyg-detail-wrap">
        <button type="button" id="btnBackToKnowGarden" class="soul-back-btn">${escapeHtml(tr('← know your garden'))}</button>

        <div class="kyg-gif-card">
          <div class="kyg-gif-head">
            <span class="kyg-gif-badge"><span class="kyg-gif-dot"></span><span>GIF · 3 STAGES</span></span>
            <span id="kygStageLabel" class="kyg-gif-stage-lbl">${escapeHtml(tr(frames[0].badge))}</span>
          </div>

          <div class="kyg-gif-stage-viewport">
            ${frames.map((f, idx) => `
              <div class="kyg-gif-frame ${idx === 0 ? 'is-active' : ''}" data-kyg-frame="${idx}">
                ${buildSoulPlantSvg(sp.dna, f.water, f.target, `kygd_${sp.id}_${idx}`)}
              </div>
            `).join('')}
          </div>

          <div class="kyg-gif-steps">
            ${frames.map((f, idx) => `
              <button type="button" class="kyg-step-btn ${idx === 0 ? 'is-active' : ''}" data-kyg-step="${idx}">
                <span class="kyg-step-mini-svg">${buildSoulPlantSvg(sp.dna, f.water, f.target, `kygm_${sp.id}_${idx}`)}</span>
                <span>${idx + 1}. ${escapeHtml(tr(f.short))}</span>
              </button>
            `).join('')}
          </div>
        </div>

        <div class="kyg-species-head">
          <div class="kyg-species-title">${escapeHtml(sp.name)}</div>
          <div class="kyg-species-en">${escapeHtml(sp.enName)}</div>
        </div>

        <div class="kyg-info-card">
          <div class="kyg-info-label">${escapeHtml(tr('Ghi chú'))}</div>
          <div class="kyg-info-text">${escapeHtml(sp.note)}</div>
        </div>

        <div class="kyg-info-card">
          <div class="kyg-info-label">${escapeHtml(tr('Tượng trưng cho'))}</div>
          <div class="kyg-info-text">${escapeHtml(sp.symbolism)}</div>
        </div>

        <div class="kyg-info-card">
          <div class="kyg-info-label">${escapeHtml(tr('Fun fact'))}</div>
          <div class="kyg-info-text">${escapeHtml(sp.funFact)}</div>
        </div>
      </div>
    `;

    let curFrameIdx = 0;
    const frameEls = Array.from(els.modalBody.querySelectorAll('[data-kyg-frame]'));
    const stepBtns = Array.from(els.modalBody.querySelectorAll('[data-kyg-step]'));
    const stageLblEl = document.getElementById('kygStageLabel');

    const applyFrame = (nextIdx) => {
      curFrameIdx = ((nextIdx % frames.length) + frames.length) % frames.length;
      frameEls.forEach((el, i) => el.classList.toggle('is-active', i === curFrameIdx));
      stepBtns.forEach((btn, i) => btn.classList.toggle('is-active', i === curFrameIdx));
      if (stageLblEl) stageLblEl.textContent = tr(frames[curFrameIdx].badge);
    };

    const restartLoop = () => {
      stopKnowYourGardenGifTimer();
      kygGifTimer = setInterval(() => {
        if (!els.modalView.classList.contains('is-open') || state.activeModalType !== 'soul-know-garden-detail') {
          stopKnowYourGardenGifTimer();
          return;
        }
        applyFrame(curFrameIdx + 1);
      }, 1180);
    };

    stepBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = parseInt(btn.dataset.kygStep, 10) || 0;
        applyFrame(idx);
        restartLoop();
      });
    });

    document.getElementById('btnBackToKnowGarden')?.addEventListener('click', openKnowYourGardenModal);

    showModal('know your garden', 'soul');
    restartLoop();
  }

  function openSoulGalleryModal() {
    stopKnowYourGardenGifTimer();
    state.activeModalType = 'soul-gallery';
    state.soulDetailFromGallery = false;
    const gallery = state.soul.gallery || [];
    const curPlant = state.soul.currentPlant;
    const otherPlants = curPlant ? gallery.filter((g) => g.id !== curPlant.id) : gallery;
    const totalMoments = getSoulTotalMoments();

    const curTileHtml = curPlant ? `
      <button type="button" class="soul-gal-tile is-nurturing" data-soul-plant="${curPlant.id}">
        <div class="soul-gal-svg-box">${buildSoulPlantSvg(curPlant.dna, curPlant.waterCount, curPlant.targetWaters, 'gal_cur')}</div>
        <div class="soul-gal-tile-name">${curPlant.customName ? escapeHtml(curPlant.customName) : '&nbsp;'}</div>
        <div class="soul-gal-tile-date"><span class="soul-nurturing-tag">Đang nuôi dưỡng</span></div>
      </button>
    ` : '';

    const gridHtml = `
      <div class="soul-gal-grid">
        ${curTileHtml}
        ${otherPlants.map((pl, idx) => `
          <button type="button" class="soul-gal-tile" data-soul-plant="${pl.id}">
            <div class="soul-gal-svg-box">${buildSoulPlantSvg(pl.dna, pl.waterCount, pl.targetWaters, `gal_${idx}`)}</div>
            <div class="soul-gal-tile-name">${pl.customName ? escapeHtml(pl.customName) : '&nbsp;'}</div>
            <div class="soul-gal-tile-date">${pl.grownAt ? formatIsoStamp(pl.grownAt).slice(0, 10) : `${pl.moments?.length || 0} giọt`}</div>
          </button>
        `).join('')}
      </div>
    `;

    els.modalBody.innerHTML = `
      <div class="soul-gal-summary">
        <div class="soul-gal-stat">
          <div class="soul-gal-stat-num">${gallery.length}</div>
          <div class="soul-gal-stat-lbl">cây trong vườn</div>
        </div>
        <div class="soul-gal-stat">
          <div class="soul-gal-stat-num">${totalMoments}</div>
          <div class="soul-gal-stat-lbl">happy moments</div>
        </div>
      </div>
      ${gridHtml}
    `;

    els.modalBody.querySelectorAll('[data-soul-plant]').forEach((btn) => {
      btn.addEventListener('click', () => openSoulPlantDetail(btn.dataset.soulPlant, true));
    });
    showModal('My Garden', 'soul', { showSoulTrash: true, showSoulBook: true });
  }

  function openSoulTrashModal(initialTab = 'plants') {
    state.activeModalType = 'soul-trash';
    let activeTab = initialTab === 'moments' ? 'moments' : 'plants';
    let armedClearAll = false;

    function renderSoulTrashBody() {
      const plantTrash = Array.isArray(state.soul.plantTrash) ? state.soul.plantTrash : [];
      const momentTrash = Array.isArray(state.soul.momentTrash) ? state.soul.momentTrash : [];

      let listHtml = '';
      if (activeTab === 'plants') {
        if (plantTrash.length === 0) {
          listHtml = `<div class="stats-empty">chưa có chậu cây nào đã xóa</div>`;
        } else {
          listHtml = `
            <div class="trash-list">
              ${plantTrash.map((pl, idx) => {
                const delStamp = pl.deletedAt ? `xóa lúc ${formatIsoStamp(pl.deletedAt)}` : '';
                const countText = `${(pl.moments || []).length} khoảnh khắc`;
                const subLine = [countText, delStamp].filter(Boolean).join(' · ');
                return `
                  <div class="trash-row">
                    <div class="soul-trash-svg">${buildSoulPlantSvg(pl.dna, pl.waterCount, pl.targetWaters, `trp_${idx}`)}</div>
                    <div class="trash-info">
                      <div class="${pl.customName ? 'soul-trash-plant-name' : 'trash-name'}">${pl.customName ? escapeHtml(pl.customName) : escapeHtml(tr('Chậu chưa đặt tên'))}</div>
                      <div class="trash-meta">${escapeHtml(subLine)}</div>
                    </div>
                    <div class="trash-actions">
                      <button type="button" class="trash-btn" data-sp-restore="${pl.id}" style="background:var(--chip-soul);color:var(--ink-soul);">khôi phục</button>
                      <button type="button" class="trash-btn trash-btn-del" data-sp-purge="${pl.id}">xóa hẳn</button>
                    </div>
                  </div>
                `;
              }).join('')}
              ${plantTrash.length >= 2 ? `
                <button type="button" id="btnSoulTrashClearAll" class="trash-empty-all-btn">
                  ${armedClearAll ? 'bấm lần nữa để xóa tất cả vĩnh viễn' : `xóa hẳn tất cả (${plantTrash.length})`}
                </button>
              ` : ''}
            </div>
          `;
        }
      } else {
        if (momentTrash.length === 0) {
          listHtml = `<div class="stats-empty">chưa có khoảnh khắc nào đã xóa</div>`;
        } else {
          listHtml = `
            <div class="trash-list">
              ${momentTrash.map((m) => {
                const thumb = Array.isArray(m.photos) && m.photos.length > 0 ? m.photos[0] : null;
                const delStamp = m.deletedAt ? `xóa lúc ${formatIsoStamp(m.deletedAt)}` : '';
                const subLine = [m.plantName, delStamp].filter(Boolean).join(' · ');
                const bodyLabel = m.text
                  ? `<div class="soul-trash-text">${escapeHtml(m.text)}</div>`
                  : `<div class="trash-meta" style="opacity:0.8;">${(m.photos?.length || 1) === 1 ? '1 ảnh khoảnh khắc' : `${m.photos.length} ảnh khoảnh khắc`}</div>`;
                return `
                  <div class="trash-row">
                    ${thumb ? `<div class="trash-thumb is-square"><img src="${thumb}" alt="ảnh" /></div>` : ''}
                    <div class="trash-info">
                      ${bodyLabel}
                      ${subLine ? `<div class="trash-meta">${escapeHtml(subLine)}</div>` : ''}
                    </div>
                    <div class="trash-actions">
                      <button type="button" class="trash-btn" data-sm-restore="${m.id}" style="background:var(--chip-soul);color:var(--ink-soul);">khôi phục</button>
                      <button type="button" class="trash-btn trash-btn-del" data-sm-purge="${m.id}">xóa hẳn</button>
                    </div>
                  </div>
                `;
              }).join('')}
              ${momentTrash.length >= 2 ? `
                <button type="button" id="btnSoulTrashClearAll" class="trash-empty-all-btn">
                  ${armedClearAll ? 'bấm lần nữa để xóa tất cả vĩnh viễn' : `xóa hẳn tất cả (${momentTrash.length})`}
                </button>
              ` : ''}
            </div>
          `;
        }
      }

      els.modalBody.innerHTML = `
        <div class="detail-wrap" style="gap:12px;">
          <button type="button" id="btnBackFromSoulTrash" class="soul-back-btn">← My Garden</button>
          <div class="soul-trash-tabs">
            <button type="button" class="soul-trash-tab ${activeTab === 'plants' ? 'is-active' : ''}" data-st-tab="plants">Chậu cây đã xóa</button>
            <button type="button" class="soul-trash-tab ${activeTab === 'moments' ? 'is-active' : ''}" data-st-tab="moments">Khoảnh khắc đã xóa</button>
          </div>
          ${listHtml}
        </div>
      `;

      document.getElementById('btnBackFromSoulTrash')?.addEventListener('click', openSoulGalleryModal);

      els.modalBody.querySelectorAll('[data-st-tab]').forEach((btn) => {
        btn.addEventListener('click', () => {
          activeTab = btn.dataset.stTab;
          armedClearAll = false;
          renderSoulTrashBody();
        });
      });

      els.modalBody.querySelectorAll('[data-sp-restore]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const id = btn.dataset.spRestore;
          const idx = state.soul.plantTrash.findIndex((p) => p.id === id);
          if (idx === -1) return;
          const [restored] = state.soul.plantTrash.splice(idx, 1);
          delete restored.deletedAt;
          if (!state.soul.gallery.some((g) => g.id === restored.id)) {
            state.soul.gallery.unshift(restored);
          }
          await saveSoulState();
          armedClearAll = false;
          renderSoulTrashBody();
          showToast('Đã khôi phục');
        });
      });

      els.modalBody.querySelectorAll('[data-sp-purge]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const id = btn.dataset.spPurge;
          state.soul.plantTrash = state.soul.plantTrash.filter((p) => p.id !== id);
          await saveSoulState();
          armedClearAll = false;
          renderSoulTrashBody();
          showToast('Đã xóa vĩnh viễn');
        });
      });

      els.modalBody.querySelectorAll('[data-sm-restore]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const id = btn.dataset.smRestore;
          const idx = state.soul.momentTrash.findIndex((m) => m.id === id);
          if (idx === -1) return;
          const [entry] = state.soul.momentTrash.splice(idx, 1);
          const cleanMoment = {
            id: entry.id,
            text: entry.text || '',
            photos: Array.isArray(entry.photos) ? [...entry.photos] : [],
            createdAt: entry.createdAt || new Date().toISOString()
          };

          const targets = [];
          if (entry.plantId && state.soul.currentPlant && state.soul.currentPlant.id === entry.plantId) {
            targets.push(state.soul.currentPlant);
          }
          const galMatch = entry.plantId ? (state.soul.gallery || []).find((g) => g.id === entry.plantId) : null;
          if (galMatch && !targets.includes(galMatch)) {
            targets.push(galMatch);
          }
          if (targets.length === 0 && state.soul.currentPlant) {
            targets.push(state.soul.currentPlant);
          }

          targets.forEach((pl) => {
            if (!Array.isArray(pl.moments)) pl.moments = [];
            if (!pl.moments.some((m) => m.id === cleanMoment.id)) {
              pl.moments.unshift({ ...cleanMoment, photos: [...cleanMoment.photos] });
              pl.moments.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
              if (!pl.grownAt) pl.waterCount = (pl.waterCount || 0) + 1;
            }
          });

          await saveSoulState();
          renderSoulCard(false);
          updateBottomStamp();
          armedClearAll = false;
          renderSoulTrashBody();
          showToast('Đã khôi phục');
        });
      });

      els.modalBody.querySelectorAll('[data-sm-purge]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const id = btn.dataset.smPurge;
          state.soul.momentTrash = state.soul.momentTrash.filter((m) => m.id !== id);
          await saveSoulState();
          armedClearAll = false;
          renderSoulTrashBody();
          showToast('Đã xóa vĩnh viễn');
        });
      });

      document.getElementById('btnSoulTrashClearAll')?.addEventListener('click', async () => {
        if (!armedClearAll) {
          armedClearAll = true;
          renderSoulTrashBody();
          return;
        }
        if (activeTab === 'plants') state.soul.plantTrash = [];
        else state.soul.momentTrash = [];
        await saveSoulState();
        armedClearAll = false;
        renderSoulTrashBody();
        showToast('Đã dọn sạch thùng rác');
      });
    }

    renderSoulTrashBody();
    showModal('Chậu cây đã xóa', 'soul');
  }

  function resumeWateringPlantFromGallery(plantId) {
    const target = state.soul.gallery.find((g) => g.id === plantId);
    if (!target) return;
    const prev = state.soul.currentPlant;

    if (prev && prev.id !== target.id) {
      const carryWater = prev.canWater || 0;
      const carryPending = Array.isArray(prev.pendingMoments) ? [...prev.pendingMoments] : [];
      prev.canWater = 0;
      prev.pendingMoments = [];

      // Keep previous plant in gallery if it was watered or grown so nothing is lost
      if (prev.waterCount > 0 || (prev.moments && prev.moments.length > 0)) {
        const pIdx = state.soul.gallery.findIndex((g) => g.id === prev.id);
        if (pIdx !== -1) state.soul.gallery[pIdx] = { ...prev, moments: [...(prev.moments || [])] };
        else state.soul.gallery.unshift({ ...prev, moments: [...(prev.moments || [])] });
      }

      target.canWater = (target.canWater || 0) + carryWater;
      target.pendingMoments = [...(target.pendingMoments || []), ...carryPending];
      state.soul.currentPlant = target;
      saveSoulState();
    }

    closeModal();
    renderSoulCard(true);
    updateBottomStamp();
    showToast('Đã chuyển sang tưới tiếp cây này');
  }

  function renderSoulRenamePlantSheet({ plantId }) {
    const plant = (state.soul.currentPlant.id === plantId)
      ? state.soul.currentPlant
      : state.soul.gallery.find((g) => g.id === plantId);
    if (!plant) { closeSheet(); return; }

    els.sheetBody.innerHTML = `
      <div class="cat-mgr-head" style="color:var(--ink-soul);">
        <h3 class="cat-mgr-title">đặt tên chậu cây</h3>
        <div class="cat-mgr-sub">tên riêng hiển thị trong My Garden (để trống nếu muốn bỏ tên)</div>
      </div>
      <textarea id="soulPlantNameInput" class="field-place is-autogrow" rows="1" maxlength="40" placeholder="nhập tên chậu cây..." style="background:var(--chip-soul);color:var(--ink-soul);font-weight:700;">${escapeHtml(plant.customName || '')}</textarea>
      <div class="sheet-actions">
        <button type="button" id="soulRenameCancel" class="btn-icon-cancel is-soul-cancel" aria-label="Hủy">${ICON_CLOSE}</button>
        <button type="button" id="soulRenameSave" class="btn-icon-save is-soul-save" aria-label="Lưu tên">${buildMorphSaveIconHtml(false)}</button>
      </div>
    `;

    const inp = document.getElementById('soulPlantNameInput');
    const saveBtnEl = document.getElementById('soulRenameSave');
    const origPlantName = (plant.customName || '').trim();
    inp?.addEventListener('input', () => {
      setMorphSaveChecked(saveBtnEl, (inp.value || '').trim() !== origPlantName);
    });
    const commitRename = () => {
      const nextName = (inp?.value || '').trim();
      plant.customName = nextName;
      const mirror = state.soul.gallery.find((g) => g.id === plantId);
      if (mirror && mirror !== plant) mirror.customName = nextName;
      if (state.soul.currentPlant && state.soul.currentPlant.id === plantId && state.soul.currentPlant !== plant) {
        state.soul.currentPlant.customName = nextName;
      }
      saveSoulState();
      closeSheet();
      openSoulPlantDetail(plantId, state.soulDetailFromGallery);
      showToast(nextName ? 'Đã lưu tên chậu cây' : 'Đã bỏ tên chậu cây');
    };

    document.getElementById('soulRenameCancel').addEventListener('click', closeSheet);
    document.getElementById('soulRenameSave').addEventListener('click', commitRename);
    inp?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); commitRename(); }
    });
    setTimeout(() => { inp?.focus(); inp?.select(); }, 120);
  }

  function renderSoulDeletePlantConfirmSheet({ plantId }) {
    els.sheetBody.innerHTML = `
      <div class="confirm-box">
        <p class="confirm-text" style="color:var(--ink-soul);">Xóa chậu cây này?</p>
        <div class="sheet-actions">
          <button type="button" id="soulDelCancel" class="btn-icon-cancel is-soul-cancel" aria-label="Hủy">${ICON_CLOSE}</button>
          <button type="button" id="soulDelConfirm" class="btn-icon-save is-expense" style="font-family:var(--font-mono);font-size:12.5px;font-weight:700;">xóa</button>
        </div>
      </div>
    `;
    document.getElementById('soulDelCancel').addEventListener('click', closeSheet);
    document.getElementById('soulDelConfirm').addEventListener('click', async () => {
      const targetPlant = (state.soul.currentPlant && state.soul.currentPlant.id === plantId)
        ? state.soul.currentPlant
        : (state.soul.gallery || []).find((g) => g.id === plantId);

      if (targetPlant) {
        if (!Array.isArray(state.soul.plantTrash)) state.soul.plantTrash = [];
        const snapshot = {
          ...targetPlant,
          canWater: 0,
          pendingMoments: [],
          moments: Array.isArray(targetPlant.moments) ? targetPlant.moments.map((m) => ({ ...m, photos: Array.isArray(m.photos) ? [...m.photos] : [] })) : [],
          deletedAt: new Date().toISOString()
        };
        state.soul.plantTrash = state.soul.plantTrash.filter((p) => p.id !== plantId);
        state.soul.plantTrash.unshift(snapshot);
      }

      state.soul.gallery = (state.soul.gallery || []).filter((g) => g.id !== plantId);
      if (state.soul.currentPlant && state.soul.currentPlant.id === plantId) {
        state.soul.plantCounter += 1;
        state.soul.currentPlant = createNewSoulPlant(state.soul.plantCounter, state.soul.gallery);
      }
      await saveSoulState();
      closeSheet();
      renderSoulCard(false);
      updateBottomStamp();
      openSoulGalleryModal();
      showToast('Đã chuyển vào mục đã xóa');
    });
  }

  function openSoulPlantDetail(plantId, fromGallery = state.soulDetailFromGallery) {
    const plant = (state.soul.currentPlant.id === plantId)
      ? state.soul.currentPlant
      : state.soul.gallery.find((g) => g.id === plantId);
    if (!plant) return;
    state.activeModalType = 'soul-detail';
    state.soulDetailFromGallery = Boolean(fromGallery);
    const isCurrent = state.soul.currentPlant.id === plant.id;

    const moments = plant.moments || [];
    const momentsHtml = moments.length === 0
      ? `<div class="stats-empty" style="padding:28px 12px;">chưa có khoảnh khắc nào tưới cho chậu này</div>`
      : `
        <div class="soul-moment-list">
          ${moments.map((m) => {
            const mPhotos = Array.isArray(m.photos) ? m.photos : [];
            return `
              <div class="soul-moment-row">
                <div class="soul-moment-body">
                  ${m.text ? `<div class="soul-moment-text">${escapeHtml(m.text)}</div>` : ''}
                  ${mPhotos.length > 0 ? `
                    <div class="soul-moment-photos">
                      ${mPhotos.map((src, pIdx) => `
                        <button type="button" class="soul-moment-photo-btn" data-soul-view-m="${m.id}" data-soul-view-idx="${pIdx}" aria-label="Xem ảnh ${pIdx + 1}">
                          <img src="${src}" alt="ảnh ${pIdx + 1}" />
                        </button>
                      `).join('')}
                    </div>
                  ` : ''}
                  <div class="soul-moment-time">${formatIsoStamp(m.createdAt)}</div>
                </div>
                <button type="button" class="cat-mgr-icon-btn" data-soul-edit-m="${m.id}" aria-label="Sửa khoảnh khắc">${ICON_PENCIL}</button>
              </div>
            `;
          }).join('')}
        </div>
      `;

    els.modalBody.innerHTML = `
      <div class="detail-wrap">
        ${state.soulDetailFromGallery ? `<button type="button" id="btnBackSoulGallery" class="soul-back-btn">← My Garden</button>` : ''}
        <div style="width:186px;height:198px;margin:0 auto;">
          ${buildSoulPlantSvg(plant.dna, plant.waterCount, plant.targetWaters, 'detail')}
        </div>
        <div style="text-align:center;font-family:var(--font-mono);">
          <button type="button" id="btnRenameSoulPlant" class="soul-name-btn ${plant.customName ? 'has-name' : ''}">
            <span>${plant.customName ? escapeHtml(plant.customName) : 'đặt tên'}</span>
            ${ICON_PENCIL}
          </button>
          <div class="soul-bloom-meta">${escapeHtml(formatSoulBloomedLine(plant))}</div>
        </div>
        ${!isCurrent ? `<button type="button" id="btnResumeSoulPlant" class="soul-resume-btn">Tiếp tục chăm sóc</button>` : ''}
        ${momentsHtml}
        <button type="button" id="btnDeleteSoulPlant" class="soul-del-plant-btn">xóa chậu cây</button>
      </div>
    `;

    const backGalBtn = document.getElementById('btnBackSoulGallery');
    if (backGalBtn) {
      backGalBtn.addEventListener('click', openSoulGalleryModal);
    }

    const renameBtn = document.getElementById('btnRenameSoulPlant');
    if (renameBtn) {
      renameBtn.addEventListener('click', () => {
        openSheet('soul-rename-plant', { plantId: plant.id });
      });
    }

    const resumeBtn = document.getElementById('btnResumeSoulPlant');
    if (resumeBtn) {
      resumeBtn.addEventListener('click', () => resumeWateringPlantFromGallery(plant.id));
    }

    const delPlantBtn = document.getElementById('btnDeleteSoulPlant');
    if (delPlantBtn) {
      delPlantBtn.addEventListener('click', () => {
        openSheet('soul-delete-plant', { plantId: plant.id });
      });
    }

    els.modalBody.querySelectorAll('[data-soul-view-m]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const m = moments.find((x) => x.id === btn.dataset.soulViewM);
        const pIdx = parseInt(btn.dataset.soulViewIdx || '0', 10);
        if (m && Array.isArray(m.photos) && m.photos.length > 0) {
          openSoulPhotoViewer(m.photos, pIdx);
        }
      });
    });

    els.modalBody.querySelectorAll('[data-soul-edit-m]').forEach((btn) => {
      btn.addEventListener('click', () => {
        openSheet('soul-edit-moment', { plantId: plant.id, momentId: btn.dataset.soulEditM });
      });
    });

    showModal(state.soulDetailFromGallery ? 'My Garden' : 'Check on My Plant', 'soul');
  }

  /* ==================== CARD 8 & 9 SPECIALS: RANDOM QUOTE (READ) & TIME CAPSULE (REMEMBER) ==================== */
  function openRandomQuotePopup(excludeId = null) {
    const cfg = PLACE_THEMES.read;
    const items = state.places.read || [];
    if (items.length === 0) {
      showToast(cfg.emptyOrbitToast);
      return;
    }
    const pool = (items.length > 1 && excludeId) ? items.filter((x) => x.id !== excludeId) : items;
    const picked = pool[Math.floor(Math.random() * pool.length)];
    const quoteText = (picked.note || picked.name || '').trim();
    const sourceLine = [picked.name && picked.note ? picked.name : '', picked.address].filter(Boolean).join(' — ');

    els.winnerCard.style.background = cfg.sheetBg;
    els.winnerCard.style.color = cfg.ink;
    els.winnerCard.innerHTML = `
      <div class="capsule-quote-box" style="background:${cfg.chip};color:${cfg.ink};">
        <div class="capsule-quote-mark">“</div>
        <div class="capsule-quote-text">${escapeHtml(quoteText)}</div>
        ${sourceLine ? `<div class="capsule-meta">${escapeHtml(sourceLine)}</div>` : ''}
      </div>
      <div class="winner-actions">
        <button type="button" id="capCloseBtn" class="winner-btn" style="background:${cfg.chip};color:${cfg.ink};">đóng</button>
        <button type="button" id="capNextBtn" class="winner-btn" style="background:${cfg.btnGrad};color:#FFFFFF;">câu khác</button>
      </div>
    `;

    document.getElementById('capCloseBtn').addEventListener('click', closeWinnerPopup);
    document.getElementById('capNextBtn').addEventListener('click', () => openRandomQuotePopup(picked.id));
    openFixedLayer(els.winnerOverlay);
  }

  function openTimeCapsulePopup(excludeId = null) {
    const cfg = PLACE_THEMES.remember;
    const items = state.places.remember || [];
    if (items.length === 0) {
      showToast(cfg.emptyOrbitToast);
      return;
    }
    const pool = (items.length > 1 && excludeId) ? items.filter((x) => x.id !== excludeId) : items;
    const picked = pool[Math.floor(Math.random() * pool.length)];
    const thumb = getPlaceThumb(picked);

    els.winnerCard.style.background = cfg.sheetBg;
    els.winnerCard.style.color = cfg.ink;
    els.winnerCard.innerHTML = `
      <button type="button" id="capOpenDetail" class="winner-open-btn">
        <div class="capsule-polaroid">
          <div class="capsule-polaroid-img">
            ${thumb
              ? `<img src="${thumb}" alt="${escapeHtml(picked.name)}" />`
              : `<div class="place-thumb-fallback" style="background:${cfg.chip};color:${cfg.muted};font-size:28px;">${escapeHtml(picked.name.slice(0, 1).toUpperCase())}</div>`
            }
          </div>
          ${picked.price ? `<div class="capsule-polaroid-date">${escapeHtml(picked.price)}</div>` : ''}
        </div>
        <div class="winner-name" style="color:${cfg.ink};margin-top:8px;">${escapeHtml(picked.name)}</div>
        ${picked.note ? `<div class="capsule-meta" style="color:${cfg.ink};opacity:0.74;margin-top:6px;">${escapeHtml(picked.note.slice(0, 140))}</div>` : ''}
      </button>
      <div class="winner-actions">
        <button type="button" id="capCloseBtn" class="winner-btn" style="background:${cfg.chip};color:${cfg.ink};">đóng</button>
        <button type="button" id="capNextBtn" class="winner-btn" style="background:${cfg.btnGrad};color:#FFFFFF;">ký ức khác</button>
      </div>
    `;

    document.getElementById('capOpenDetail').addEventListener('click', () => {
      closeWinnerPopup();
      openPlaceDetail('remember', picked.id);
    });
    document.getElementById('capCloseBtn').addEventListener('click', closeWinnerPopup);
    document.getElementById('capNextBtn').addEventListener('click', () => openTimeCapsulePopup(picked.id));
    openFixedLayer(els.winnerOverlay);
  }

  /* ==================== CARD 10: ALL I CAN THINK (TEXT-ONLY NOTES & ALL MY THOUGHTS GALLERY) ==================== */
  function loadThinkItems() {
    try {
      const raw = localStorage.getItem(THINK_STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch { return []; }
  }

  function saveThinkItems() {
    try { localStorage.setItem(THINK_STORAGE_KEY, JSON.stringify(state.thinkItems)); } catch {}
  }

  function updateThinkOverflowMask() {
    const el = els.thinkList;
    if (!el) return;
    const overflows = el.scrollHeight > el.clientHeight + 8;
    const atBottom = el.scrollTop + el.clientHeight >= el.scrollHeight - 10;
    el.classList.toggle('has-overflow', overflows && !atBottom);
  }

  function renderThinks() {
    if (!els.thinkList) return;
    const visible = state.thinkItems || [];

    if (visible.length === 0) {
      els.thinkList.innerHTML = '';
      els.thinkList.classList.remove('has-overflow');
      if (CARDS[state.activeCard]?.id === 'think') updateBottomStamp();
      return;
    }

    els.thinkList.innerHTML = visible.map((item) => {
      const isExp = state.expandedThinkId === item.id;
      return `
        <div class="think-card" data-think-id="${item.id}">
          <div class="think-text">${escapeHtml(item.text)}</div>
          <div class="think-foot">
            <span>${formatIsoStamp(item.createdAt)}</span>
          </div>
          ${isExp ? `
            <div class="think-actions">
              <button type="button" class="todo-opt-btn" data-think-edit="${item.id}" style="background:rgba(30,36,48,0.08);border-color:transparent;color:var(--ink-think);">sửa</button>
              <button type="button" class="todo-opt-btn is-delete" data-think-del="${item.id}">xóa</button>
            </div>
          ` : ''}
        </div>
      `;
    }).join('');

    els.thinkList.querySelectorAll('.think-card').forEach((card) => {
      card.addEventListener('click', (e) => {
        if (e.target.closest('[data-think-edit]') || e.target.closest('[data-think-del]')) return;
        const id = card.dataset.thinkId;
        state.expandedThinkId = state.expandedThinkId === id ? null : id;
        renderThinks();
      });
    });

    els.thinkList.querySelectorAll('[data-think-edit]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const item = state.thinkItems.find((x) => x.id === btn.dataset.thinkEdit);
        if (item) openSheet('think-form', item);
      });
    });

    els.thinkList.querySelectorAll('[data-think-del]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        state.thinkItems = state.thinkItems.filter((x) => x.id !== btn.dataset.thinkDel);
        state.expandedThinkId = null;
        saveThinkItems();
        renderThinks();
        showToast('Đã xóa ghi chú');
      });
    });

    if (CARDS[state.activeCard]?.id === 'think') updateBottomStamp();
    requestAnimationFrame(updateThinkOverflowMask);
  }

  function renderThinkFormSheet(existing = null) {
    els.sheetBody.innerHTML = `
      <textarea id="thinkInput" class="field-place is-autogrow" placeholder="đang nghĩ gì lúc này..." style="background:var(--chip-think);color:var(--ink-think);min-height:132px;margin-bottom:4px;">${escapeHtml(existing?.text || '')}</textarea>
      <div class="sheet-actions">
        <button type="button" id="cancelThinkBtn" class="btn-icon-cancel is-think-cancel" aria-label="Hủy">${ICON_CLOSE}</button>
        <button type="button" id="saveThinkBtn" class="btn-icon-save is-think-save" aria-label="Lưu ghi chú">${existing ? buildMorphSaveIconHtml(false) : ICON_PLUS}</button>
      </div>
    `;

    if (existing) {
      const origThinkText = (existing.text || '').trim();
      const thinkInpEl = document.getElementById('thinkInput');
      const saveThinkBtnEl = document.getElementById('saveThinkBtn');
      thinkInpEl?.addEventListener('input', () => {
        setMorphSaveChecked(saveThinkBtnEl, (thinkInpEl.value || '').trim() !== origThinkText);
      });
    }

    document.getElementById('cancelThinkBtn').addEventListener('click', closeSheet);
    document.getElementById('saveThinkBtn').addEventListener('click', () => {
      const inp = document.getElementById('thinkInput');
      const text = (inp?.value || '').trim();
      if (!text) { inp?.focus(); return; }
      if (existing) {
        existing.text = text;
      } else {
        state.thinkItems.unshift({
          id: `th_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          text,
          createdAt: new Date().toISOString()
        });
      }
      saveThinkItems();
      closeSheet();
      renderThinks();
      if (els.modalView.classList.contains('is-open')) {
        if (state.activeModalType === 'think-detail' && existing) {
          openThinkDetailModal(existing.id);
        } else if (state.activeModalType === 'think-gallery') {
          openThoughtsGalleryModal();
        }
      }
    });

    setTimeout(() => document.getElementById('thinkInput')?.focus(), 100);
  }

  function renderThinkMenuSheet() {
    els.sheetBody.innerHTML = `
      <div class="menu-list">
        <button type="button" id="thinkMenuGallery" class="menu-item is-think-menu">
          <span class="menu-item-name">All My Thoughts</span>
          <span class="menu-item-desc">${state.thinkItems.length} ghi chú</span>
        </button>
      </div>
    `;
    document.getElementById('thinkMenuGallery').addEventListener('click', () => {
      closeSheet();
      openThoughtsGalleryModal();
    });
  }

  function renderThoughtsGalleryResults() {
    const resultsEl = document.getElementById('thoughtsGalleryResults');
    if (!resultsEl) return;
    const all = state.thinkItems || [];
    if (all.length === 0) {
      resultsEl.innerHTML = `<div class="stats-empty">chưa có ghi chú nào</div>`;
      return;
    }

    const q = normalizeSearchText(state.thinkSearchQuery);
    const filtered = q
      ? all.filter((item) => normalizeSearchText(item.text).includes(q))
      : all;

    if (filtered.length === 0) {
      resultsEl.innerHTML = `<div class="stats-empty">không tìm thấy ghi chú phù hợp</div>`;
      return;
    }

    const grouped = new Map();
    filtered.forEach((item) => {
      const dt = new Date(item.createdAt);
      const isValid = !Number.isNaN(dt.getTime());
      const groupTitle = isValid ? `Tháng ${dt.getMonth() + 1} · ${dt.getFullYear()}` : 'Ghi chú';
      if (!grouped.has(groupTitle)) grouped.set(groupTitle, []);
      grouped.get(groupTitle).push(item);
    });

    const sectionsHtml = Array.from(grouped.entries()).map(([monthTitle, list]) => {
      const tilesHtml = list.map((item) => {
        const dt = new Date(item.createdAt);
        const shortDate = !Number.isNaN(dt.getTime())
          ? `${pad2(dt.getDate())}.${pad2(dt.getMonth() + 1)}`
          : '';
        return `
          <button type="button" class="thought-gal-tile" data-thought-open="${item.id}">
            <div class="thought-gal-text">${escapeHtml(item.text)}</div>
            <div class="thought-gal-date">${shortDate}</div>
          </button>
        `;
      }).join('');

      return `
        <section class="col-section">
          <div class="col-sec-head">
            <div class="col-sec-title" style="color:var(--ink-think);">${escapeHtml(monthTitle)}</div>
            <div class="col-sec-line" style="background:rgba(85, 107, 141, 0.22);"></div>
          </div>
          <div class="thoughts-gal-grid">${tilesHtml}</div>
        </section>
      `;
    }).join('');

    resultsEl.innerHTML = `<div class="collections-sections">${sectionsHtml}</div>`;
    resultsEl.querySelectorAll('[data-thought-open]').forEach((btn) => {
      btn.addEventListener('click', () => openThinkDetailModal(btn.dataset.thoughtOpen));
    });
  }

  function openThoughtsGalleryModal() {
    const wasSame = els.modalView.classList.contains('is-open') && state.activeModalType === 'think-gallery';
    if (!wasSame) {
      state.isThinkSearchOpen = false;
      state.thinkSearchQuery = '';
    }
    state.activeModalType = 'think-gallery';
    state.activeThinkDetailId = null;

    els.modalBody.innerHTML = `
      <div id="colSearchBar" class="col-search-bar ${state.isThinkSearchOpen ? '' : 'is-hidden'}">
        <div class="col-search-input-wrap" style="background:var(--chip-think);color:var(--ink-think);">
          ${ICON_SEARCH}
          <input id="colSearchInput" class="col-search-input" type="search" placeholder="tìm ghi chú..." value="${escapeHtml(state.thinkSearchQuery)}" autocomplete="off" />
          <button type="button" id="colSearchClear" class="col-search-clear ${state.thinkSearchQuery ? '' : 'is-hidden'}" aria-label="Xóa từ khóa">×</button>
        </div>
      </div>
      <div id="thoughtsGalleryResults"></div>
    `;

    const searchInput = document.getElementById('colSearchInput');
    const clearBtn = document.getElementById('colSearchClear');
    searchInput.addEventListener('input', () => {
      state.thinkSearchQuery = searchInput.value;
      clearBtn.classList.toggle('is-hidden', !state.thinkSearchQuery);
      renderThoughtsGalleryResults();
    });
    clearBtn.addEventListener('click', () => {
      state.thinkSearchQuery = '';
      searchInput.value = '';
      clearBtn.classList.add('is-hidden');
      renderThoughtsGalleryResults();
      searchInput.focus();
    });

    renderThoughtsGalleryResults();
    showModal('All My Thoughts', 'think', { showThinkTools: true, preserveScroll: wasSame });
  }

  function openThinkDetailModal(id) {
    const item = (state.thinkItems || []).find((x) => x.id === id);
    if (!item) return;
    state.activeModalType = 'think-detail';
    state.activeThinkDetailId = id;

    els.modalBody.innerHTML = `
      <div class="detail-wrap">
        <button type="button" id="btnBackThoughtsGal" class="thought-detail-back">← All My Thoughts</button>
        <div class="thought-detail-card">
          <div class="thought-detail-text">${escapeHtml(item.text)}</div>
          <div class="thought-detail-time">${formatIsoStamp(item.createdAt)}</div>
        </div>
        <div class="detail-actions">
          <button type="button" id="editThoughtDetailBtn" class="detail-btn" style="background:var(--chip-think);color:var(--ink-think);">Sửa</button>
          <button type="button" id="delThoughtDetailBtn" class="detail-btn detail-btn-del">Xóa</button>
        </div>
      </div>
    `;

    document.getElementById('btnBackThoughtsGal').addEventListener('click', openThoughtsGalleryModal);
    document.getElementById('editThoughtDetailBtn').addEventListener('click', () => openSheet('think-form', item));
    document.getElementById('delThoughtDetailBtn').addEventListener('click', () => {
      state.thinkItems = state.thinkItems.filter((x) => x.id !== item.id);
      state.expandedThinkId = null;
      saveThinkItems();
      renderThinks();
      openThoughtsGalleryModal();
      showToast('Đã xóa ghi chú');
    });

    showModal('All My Thoughts', 'think');
  }

  /* ==================== CARD 11: LITTLE REMINDER (SELF REMINDERS & PHONE NOTIFICATIONS) ==================== */
  const GARDEN_WEEKDAYS = [
    { d: 1, label: 'T2', full: 'Thứ 2' },
    { d: 2, label: 'T3', full: 'Thứ 3' },
    { d: 3, label: 'T4', full: 'Thứ 4' },
    { d: 4, label: 'T5', full: 'Thứ 5' },
    { d: 5, label: 'T6', full: 'Thứ 6' },
    { d: 6, label: 'T7', full: 'Thứ 7' },
    { d: 0, label: 'CN', full: 'Chủ Nhật' }
  ];

  function parseTimeParts(timeStr) {
    const m = /^(\d{1,2}):(\d{2})$/.exec(String(timeStr || '').trim());
    if (!m) return { h: 9, min: 0 };
    return {
      h: Math.max(0, Math.min(23, parseInt(m[1], 10))),
      min: Math.max(0, Math.min(59, parseInt(m[2], 10)))
    };
  }

  const GARDEN_PRESET_ADVANCE_MINS = [10080, 4320, 1440]; // 1 tuần, 3 ngày, 1 ngày

  function normalizeGardenAdvanceOffsets(raw) {
    if (!Array.isArray(raw)) return [];
    const set = new Set();
    raw.forEach((v) => {
      const n = parseInt(v, 10);
      if (!Number.isNaN(n) && n > 0 && n <= 525600) {
        set.add(n);
      }
    });
    return Array.from(set).sort((a, b) => b - a);
  }

  function formatAdvanceOffsetLabel(mins) {
    const m = Math.max(1, parseInt(mins, 10) || 0);
    if (m === 10080) return tr('1 tuần');
    if (m === 4320) return tr('3 ngày');
    if (m === 1440) return tr('1 ngày');
    if (m % 10080 === 0) return `${m / 10080} ${tr('tuần')}`;
    if (m % 1440 === 0) return `${m / 1440} ${tr('ngày')}`;
    if (m % 60 === 0) return `${m / 60} ${tr('giờ')}`;
    return `${m} ${tr('phút')}`;
  }

  function computeSingleMainGardenOccurrence(rem, fromMs = Date.now()) {
    if (!rem || rem.enabled === false) return null;
    const { h, min } = parseTimeParts(rem.time);
    const repeat = rem.repeat || 'daily';
    const base = new Date(fromMs);

    if (repeat === 'once') {
      const dk = rem.date || getTodayKey();
      const parts = dk.split('-').map((n) => parseInt(n, 10));
      if (parts.length !== 3 || parts.some(Number.isNaN)) return null;
      const dt = new Date(parts[0], parts[1] - 1, parts[2], h, min, 0, 0);
      return dt.getTime() > fromMs ? dt.getTime() : null;
    }

    if (repeat === 'hourly') {
      const iv = Math.max(1, Math.min(24, parseInt(rem.intervalHours, 10) || 2));
      const stepMs = iv * 3600000;
      const anchor = new Date(base.getFullYear(), base.getMonth(), base.getDate(), h, min, 0, 0).getTime();
      const k = Math.floor((fromMs - anchor) / stepMs) + 1;
      return anchor + k * stepMs;
    }

    if (repeat === 'daily') {
      const ivDays = Math.max(1, Math.min(30, parseInt(rem.intervalDays, 10) || 1));
      if (ivDays <= 1) {
        const cand = new Date(base.getFullYear(), base.getMonth(), base.getDate(), h, min, 0, 0);
        if (cand.getTime() <= fromMs) cand.setDate(cand.getDate() + 1);
        return cand.getTime();
      }
      const createdDt = rem.createdAt ? new Date(rem.createdAt) : base;
      const anchorDay = Number.isNaN(createdDt.getTime())
        ? new Date(base.getFullYear(), base.getMonth(), base.getDate(), h, min, 0, 0)
        : new Date(createdDt.getFullYear(), createdDt.getMonth(), createdDt.getDate(), h, min, 0, 0);
      const dayMs = 86400000;
      const diffDays = Math.floor((new Date(base.getFullYear(), base.getMonth(), base.getDate(), h, min, 0, 0) - anchorDay) / dayMs);
      let steps = Math.max(0, Math.floor(diffDays / ivDays));
      for (let guard = 0; guard < 40; guard++) {
        const cand = new Date(anchorDay.getFullYear(), anchorDay.getMonth(), anchorDay.getDate() + steps * ivDays, h, min, 0, 0);
        if (cand.getTime() > fromMs) return cand.getTime();
        steps++;
      }
      return null;
    }

    if (repeat === 'every_weekday') {
      const targetWd = (typeof rem.weekday === 'number' && rem.weekday >= 0 && rem.weekday <= 6)
        ? rem.weekday
        : base.getDay();
      for (let off = 0; off <= 8; off++) {
        const cand = new Date(base.getFullYear(), base.getMonth(), base.getDate() + off, h, min, 0, 0);
        if (cand.getDay() === targetWd && cand.getTime() > fromMs) return cand.getTime();
      }
      return null;
    }

    if (repeat === 'weekly') {
      const days = (Array.isArray(rem.weekdays) && rem.weekdays.length > 0)
        ? rem.weekdays.map((n) => parseInt(n, 10)).filter((n) => n >= 0 && n <= 6)
        : [base.getDay()];
      for (let off = 0; off <= 8; off++) {
        const cand = new Date(base.getFullYear(), base.getMonth(), base.getDate() + off, h, min, 0, 0);
        if (days.includes(cand.getDay()) && cand.getTime() > fromMs) return cand.getTime();
      }
      return null;
    }

    if (repeat === 'monthly' || repeat === 'every_day_of_month') {
      const targetDay = Math.max(1, Math.min(31, parseInt(rem.monthDay, 10) || 1));
      for (let mOff = 0; mOff <= 14; mOff++) {
        const y = base.getFullYear();
        const m = base.getMonth() + mOff;
        const maxDay = new Date(y, m + 1, 0).getDate();
        const cand = new Date(y, m, Math.min(targetDay, maxDay), h, min, 0, 0);
        if (cand.getTime() > fromMs) return cand.getTime();
      }
      return null;
    }

    if (repeat === 'yearly') {
      const ym = Math.max(1, Math.min(12, parseInt(rem.yearMonth, 10) || (base.getMonth() + 1)));
      const yd = Math.max(1, Math.min(31, parseInt(rem.yearDay, 10) || base.getDate()));
      for (let yOff = 0; yOff <= 3; yOff++) {
        const y = base.getFullYear() + yOff;
        const maxDay = new Date(y, ym, 0).getDate();
        const cand = new Date(y, ym - 1, Math.min(yd, maxDay), h, min, 0, 0);
        if (cand.getTime() > fromMs) return cand.getTime();
      }
      return null;
    }

    return null;
  }

  function computeNextGardenTriggerInfo(rem, fromMs = Date.now()) {
    if (!rem || rem.enabled === false) return null;
    const adv = normalizeGardenAdvanceOffsets(rem.advanceOffsets);
    if (adv.length === 0) {
      const mainAt = computeSingleMainGardenOccurrence(rem, fromMs);
      return mainAt ? { triggerAt: mainAt, offsetMin: 0, eventAt: mainAt } : null;
    }

    // Collect the next few main event occurrences > fromMs and evaluate both advance offsets & main time (0)
    const mainOccurrences = [];
    let cursor = fromMs;
    const maxLookahead = rem.repeat === 'once' ? 1 : 4;
    for (let i = 0; i < maxLookahead; i++) {
      const nextMain = computeSingleMainGardenOccurrence(rem, cursor);
      if (!nextMain) break;
      mainOccurrences.push(nextMain);
      cursor = nextMain + 1000;
    }
    if (mainOccurrences.length === 0) return null;

    const allOffsets = [...adv, 0];
    let best = null;
    mainOccurrences.forEach((evMs) => {
      allOffsets.forEach((offMin) => {
        const trig = evMs - offMin * 60000;
        if (trig > fromMs) {
          if (!best || trig < best.triggerAt || (trig === best.triggerAt && offMin < best.offsetMin)) {
            best = { triggerAt: trig, offsetMin: offMin, eventAt: evMs };
          }
        }
      });
    });
    return best;
  }

  function computeNextGardenTrigger(rem, fromMs = Date.now()) {
    const info = computeNextGardenTriggerInfo(rem, fromMs);
    return info ? info.triggerAt : null;
  }

  function normalizeGardenItems(list) {
    if (!Array.isArray(list)) return [];
    const now = Date.now();
    const validRepeats = ['once', 'hourly', 'daily', 'every_weekday', 'weekly', 'every_day_of_month', 'monthly', 'yearly'];
    return list
      .filter((x) => x && typeof x === 'object' && String(x.text || '').trim())
      .map((x) => {
        const rawWd = parseInt(x.weekday, 10);
        const clean = {
          id: x.id || `gd_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          text: String(x.text || '').trim(),
          repeat: validRepeats.includes(x.repeat) ? x.repeat : 'daily',
          time: /^\d{1,2}:\d{2}$/.test(String(x.time || '')) ? String(x.time) : '09:00',
          date: /^\d{4}-\d{2}-\d{2}$/.test(String(x.date || '')) ? String(x.date) : getTodayKey(),
          intervalHours: Math.max(1, Math.min(24, parseInt(x.intervalHours, 10) || 2)),
          intervalDays: Math.max(1, Math.min(30, parseInt(x.intervalDays, 10) || 1)),
          weekday: (!Number.isNaN(rawWd) && rawWd >= 0 && rawWd <= 6) ? rawWd : 1,
          weekdays: Array.isArray(x.weekdays) && x.weekdays.length > 0 ? x.weekdays : [1, 2, 3, 4, 5],
          monthDay: Math.max(1, Math.min(31, parseInt(x.monthDay, 10) || 1)),
          yearMonth: Math.max(1, Math.min(12, parseInt(x.yearMonth, 10) || 1)),
          yearDay: Math.max(1, Math.min(31, parseInt(x.yearDay, 10) || 1)),
          advanceOffsets: normalizeGardenAdvanceOffsets(x.advanceOffsets),
          enabled: x.enabled !== false,
          lastFiredAt: x.lastFiredAt || null,
          nextTriggerAt: typeof x.nextTriggerAt === 'number' ? x.nextTriggerAt : null,
          nextTriggerOffsetMin: typeof x.nextTriggerOffsetMin === 'number' ? x.nextTriggerOffsetMin : 0,
          createdAt: x.createdAt || new Date().toISOString()
        };
        if (clean.enabled && (!clean.nextTriggerAt || Number.isNaN(clean.nextTriggerAt))) {
          const info = computeNextGardenTriggerInfo(clean, now);
          clean.nextTriggerAt = info ? info.triggerAt : null;
          clean.nextTriggerOffsetMin = info ? info.offsetMin : 0;
        }
        return clean;
      });
  }

  const DEFAULT_GARDEN_ITEMS = [
    {
      id: 'gd_default_water',
      text: 'remember to drink your water',
      repeat: 'daily',
      time: '08:00',
      intervalDays: 1,
      enabled: true
    }
  ];

  function loadGardenItems() {
    let list = [];
    try {
      const raw = localStorage.getItem(GARDEN_STORAGE_KEY);
      if (raw) list = normalizeGardenItems(JSON.parse(raw));
    } catch {
      list = [];
    }
    let seeded = false;
    try {
      seeded = localStorage.getItem(GARDEN_SEED_KEY) === '1';
    } catch {}
    if (!seeded) {
      let changed = false;
      const now = Date.now();
      const nowIso = new Date(now).toISOString();
      DEFAULT_GARDEN_ITEMS.forEach((def) => {
        const exists = list.some(
          (x) => x.id === def.id ||
            normalizeSearchText(x.text) === normalizeSearchText(def.text) ||
            normalizeSearchText(x.text) === normalizeSearchText('nhớ uống nước bạn nha')
        );
        if (!exists) {
          const seededItem = normalizeGardenItems([{ ...def, createdAt: nowIso }])[0];
          if (seededItem) {
            list.push(seededItem);
            changed = true;
          }
        }
      });
      try { localStorage.setItem(GARDEN_SEED_KEY, '1'); } catch {}
      if (changed) {
        try { localStorage.setItem(GARDEN_STORAGE_KEY, JSON.stringify(list)); } catch {}
      }
    }
    return list;
  }

  function saveGardenItems() {
    try { localStorage.setItem(GARDEN_STORAGE_KEY, JSON.stringify(state.gardenItems)); } catch {}
  }

  function getNotifPermissionState() {
    if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
    return Notification.permission || 'default';
  }

  async function requestGardenNotificationPermission() {
    const cur = getNotifPermissionState();
    if (cur === 'unsupported') {
      showToast('Trình duyệt chưa hỗ trợ thông báo — hãy ghim ra Màn hình chính');
      return 'unsupported';
    }
    if (cur === 'denied') {
      markAppPermissionGranted('notif', false);
      showToast('Thông báo đang bị chặn — bật lại trong Cài đặt điện thoại');
      return 'denied';
    }
    if (cur === 'granted') {
      markAppPermissionGranted('notif', true);
      updateGardenNotifBanner();
      return 'granted';
    }
    try {
      const res = await Notification.requestPermission();
      markAppPermissionGranted('notif', res === 'granted');
      updateGardenNotifBanner();
      if (res === 'granted') {
        showToast('Đã bật thông báo điện thoại');
      } else if (res === 'denied') {
        showToast('Thông báo đang bị chặn — bật lại trong Cài đặt điện thoại');
      }
      return res;
    } catch {
      return getNotifPermissionState();
    }
  }

  async function fireGardenPhoneNotification(rem, isTest = false, advanceOffsetMin = 0) {
    const title = getCardLabel('garden') || 'little reminder';
    const advPrefix = (!isTest && advanceOffsetMin > 0)
      ? `[Nhắc trước ${formatAdvanceOffsetLabel(advanceOffsetMin)}] `
      : '';
    const remDisplayText = rem && rem.text === 'remember to drink your water' ? tr(rem.text) : (rem?.text || '');
    const body = isTest
      ? tr('Hít thở thật sâu nhé — lời nhắc đã hoạt động!')
      : `${advPrefix}${remDisplayText}`;
    const perm = getNotifPermissionState();
    if (perm === 'granted') {
      const opts = {
        body,
        icon: './icons/icon-192.png',
        badge: './icons/icon-192.png',
        tag: isTest ? 'garden-test' : `garden-${rem.id}`,
        renotify: true,
        data: { cardId: 'garden', card: 'garden', reminderId: rem?.id || '' }
      };
      try {
        const reg = activeSwReg || ('serviceWorker' in navigator ? await navigator.serviceWorker.ready : null);
        if (reg && typeof reg.showNotification === 'function') {
          await reg.showNotification(title, opts);
          return true;
        }
      } catch {}
      try {
        new Notification(title, opts);
        return true;
      } catch {}
    }
    if (!isTest && !document.hidden) {
      showToast(body.length > 44 ? `${body.slice(0, 44)}…` : body);
    }
    return false;
  }

  let gardenSchedulerTimer = null;
  function checkDueGardenReminders() {
    const items = state.gardenItems || [];
    if (items.length === 0) return;
    const now = Date.now();
    let changed = false;

    items.forEach((rem) => {
      if (!rem.enabled) return;
      if (!rem.nextTriggerAt) {
        const info = computeNextGardenTriggerInfo(rem, now);
        rem.nextTriggerAt = info ? info.triggerAt : null;
        rem.nextTriggerOffsetMin = info ? info.offsetMin : 0;
        changed = true;
        return;
      }
      if (rem.nextTriggerAt <= now) {
        const firedOffsetMin = typeof rem.nextTriggerOffsetMin === 'number' ? rem.nextTriggerOffsetMin : 0;
        fireGardenPhoneNotification(rem, false, firedOffsetMin);
        rem.lastFiredAt = new Date(now).toISOString();

        // Only turn off a 'once' reminder AFTER its actual scheduled time (offsetMin === 0) has fired;
        // if an advance reminder (offsetMin > 0) just fired, keep it enabled so the upcoming stages & main event still fire!
        const nextInfo = computeNextGardenTriggerInfo(rem, Math.max(now, rem.nextTriggerAt) + 1000);
        if (rem.repeat === 'once' && (firedOffsetMin === 0 || !nextInfo)) {
          rem.enabled = false;
          rem.nextTriggerAt = null;
          rem.nextTriggerOffsetMin = 0;
        } else {
          rem.nextTriggerAt = nextInfo ? nextInfo.triggerAt : null;
          rem.nextTriggerOffsetMin = nextInfo ? nextInfo.offsetMin : 0;
        }
        changed = true;
      }
    });

    if (changed) {
      saveGardenItems();
      renderGarden();
    }
  }

  function startGardenScheduler() {
    clearInterval(gardenSchedulerTimer);
    checkDueGardenReminders();
    gardenSchedulerTimer = setInterval(() => {
      if (state.lastTodoRolloverDateKey !== getTodayKey()) {
        if (ensureDailyTodosForToday()) renderTodos();
        else renderTodoDateNav();
      }
      checkDueGardenReminders();
      checkSoulWateringReminder();
      if (checkHourlyDefineRotation()) renderDefines();
    }, 15000);
  }

  function formatGardenScheduleSummary(rem) {
    const t = rem.time || '09:00';
    if (rem.repeat === 'once') {
      const p = String(rem.date || '').split('-');
      const dStr = p.length === 3 ? `${p[2]}.${p[1]}.${p[0]}` : rem.date;
      return `1 lần · ${dStr} ${t}`;
    }
    if (rem.repeat === 'hourly') {
      return `mỗi ${rem.intervalHours || 2} giờ · từ ${t}`;
    }
    if (rem.repeat === 'daily') {
      const ivDays = Math.max(1, parseInt(rem.intervalDays, 10) || 1);
      return ivDays > 1 ? `mỗi ${ivDays} ngày · ${t}` : `mỗi ngày · ${t}`;
    }
    if (rem.repeat === 'every_weekday') {
      const wd = GARDEN_WEEKDAYS.find((w) => w.d === rem.weekday) || GARDEN_WEEKDAYS[0];
      return `mỗi ${wd.full} · ${t}`;
    }
    if (rem.repeat === 'weekly') {
      const days = GARDEN_WEEKDAYS
        .filter((w) => (rem.weekdays || []).includes(w.d))
        .map((w) => w.label);
      return `hàng tuần (${days.join(', ') || 'T2'}) · ${t}`;
    }
    if (rem.repeat === 'every_day_of_month') {
      return `mỗi ngày ${rem.monthDay || 1} · ${t}`;
    }
    if (rem.repeat === 'monthly') {
      return `ngày ${rem.monthDay || 1} hàng tháng · ${t}`;
    }
    if (rem.repeat === 'yearly') {
      return `hàng năm ${pad2(rem.yearDay || 1)}.${pad2(rem.yearMonth || 1)} · ${t}`;
    }
    return t;
  }

  function formatGardenNextLabel(rem) {
    if (!rem.enabled) return 'tạm tắt';
    const info = rem.nextTriggerAt
      ? { triggerAt: rem.nextTriggerAt, offsetMin: rem.nextTriggerOffsetMin || 0 }
      : computeNextGardenTriggerInfo(rem, Date.now());
    const ts = info ? info.triggerAt : null;
    if (!ts) return 'đã qua';
    const dt = new Date(ts);
    const dk = toDateKey(dt);
    const timeStr = `${pad2(dt.getHours())}:${pad2(dt.getMinutes())}`;
    const advNote = (info && info.offsetMin > 0) ? ` (trước ${formatAdvanceOffsetLabel(info.offsetMin)})` : '';
    if (dk === getTodayKey()) return `tiếp: ${tr('hôm nay')} ${timeStr}${advNote}`;
    if (dk === getTomorrowKey()) return `tiếp: ${tr('ngày mai')} ${timeStr}${advNote}`;
    return `tiếp: ${pad2(dt.getDate())}.${pad2(dt.getMonth() + 1)} ${timeStr}${advNote}`;
  }

  function updateGardenNotifBanner() {
    if (!els.gardenNotifWrap) return;
    const hasItems = (state.gardenItems || []).length > 0;
    const perm = getNotifPermissionState();
    if (perm === 'granted') markAppPermissionGranted('notif', true);
    const alreadyGranted = perm === 'granted' || (Boolean(state.permissions?.notif) && perm !== 'denied');
    const shouldShow = hasItems && !alreadyGranted;
    els.gardenNotifWrap.classList.toggle('is-hidden', !shouldShow);
  }

  function updateGardenOverflowMask() {
    const el = els.gardenList;
    if (!el) return;
    const overflows = el.scrollHeight > el.clientHeight + 8;
    const atBottom = el.scrollTop + el.clientHeight >= el.scrollHeight - 10;
    el.classList.toggle('has-overflow', overflows && !atBottom);
  }

  const GARDEN_REPEAT_ORDER = ['once', 'hourly', 'daily', 'every_weekday', 'weekly', 'every_day_of_month', 'monthly', 'yearly'];
  const GARDEN_REPEAT_META = {
    once:               { label: '1 lần',       dot: '#D96852', ink: '#A84432', line: 'rgba(217, 104, 82, 0.24)' },
    hourly:             { label: 'theo giờ',    dot: '#348AC2', ink: '#1F6B99', line: 'rgba(52, 138, 194, 0.24)' },
    daily:              { label: 'hàng ngày',   dot: '#2B926B', ink: '#1E7051', line: 'rgba(43, 146, 107, 0.24)' },
    every_weekday:      { label: 'mỗi thứ X',   dot: '#2A969E', ink: '#1A6E75', line: 'rgba(42, 150, 158, 0.24)' },
    weekly:             { label: 'hàng tuần',   dot: '#7558C2', ink: '#5E43A6', line: 'rgba(117, 88, 194, 0.24)' },
    every_day_of_month: { label: 'mỗi ngày X',  dot: '#6E9B3B', ink: '#4A6E24', line: 'rgba(110, 155, 59, 0.24)' },
    monthly:            { label: 'hàng tháng',  dot: '#C2882A', ink: '#966418', line: 'rgba(194, 136, 42, 0.24)' },
    yearly:             { label: 'hàng năm',    dot: '#CA5688', ink: '#A13E68', line: 'rgba(202, 86, 136, 0.24)' }
  };

  function getGardenRepeatKey(rem) {
    return GARDEN_REPEAT_META[rem?.repeat] ? rem.repeat : 'daily';
  }

  function buildGardenCardHtml(rem, expandedId) {
    const rep = getGardenRepeatKey(rem);
    const isExp = expandedId === rem.id;
    const schedLabel = formatGardenScheduleSummary(rem);
    const displayText = rem.text === 'remember to drink your water' ? tr(rem.text) : rem.text;
    const advList = normalizeGardenAdvanceOffsets(rem.advanceOffsets);
    const advSummary = advList.length > 0
      ? `<span class="garden-adv-tag">trước: ${escapeHtml(advList.map(formatAdvanceOffsetLabel).join(', '))}</span>`
      : '';
    return `
      <div class="garden-card ${rem.enabled ? '' : 'is-off'}" data-garden-id="${rem.id}" data-garden-cat="${rep}">
        <div class="garden-card-top">
          <div class="garden-card-info">
            <div class="garden-text">${escapeHtml(displayText)}</div>
            <div class="garden-meta">
              <span class="garden-badge is-rep-${rep}">${escapeHtml(schedLabel)}</span>
              ${advSummary}
            </div>
          </div>
          <button type="button" class="garden-switch ${rem.enabled ? 'is-on' : ''}" data-garden-toggle="${rem.id}" aria-label="Bật tắt lời nhắc">
            <span class="garden-switch-knob"></span>
          </button>
        </div>
        ${isExp ? `
          <div class="garden-actions">
            <button type="button" class="todo-opt-btn" data-garden-edit="${rem.id}" style="background:rgba(24,43,39,0.08);border-color:transparent;color:var(--ink-garden);">sửa</button>
            <button type="button" class="todo-opt-btn is-delete" data-garden-del="${rem.id}">xóa</button>
          </div>
        ` : ''}
      </div>
    `;
  }

  function bindGardenCardEvents(containerEl, { isModal = false } = {}) {
    if (!containerEl) return;
    const refresh = () => {
      renderGarden();
      if (isModal || (els.modalView.classList.contains('is-open') && state.activeModalType === 'garden-collections')) {
        renderGardenCollectionsFilterDropdown();
        renderGardenCollectionsResults();
      }
    };

    containerEl.querySelectorAll('.garden-card').forEach((card) => {
      card.addEventListener('click', (e) => {
        if (state.isDraggingGarden || (Date.now() - (state.lastGardenDragEnd || 0) < 320)) return;
        if (e.target.closest('[data-garden-toggle]') || e.target.closest('[data-garden-edit]') || e.target.closest('[data-garden-del]')) return;
        const id = card.dataset.gardenId;
        if (isModal) {
          state.expandedGardenModalId = state.expandedGardenModalId === id ? null : id;
          renderGardenCollectionsResults();
        } else {
          state.expandedGardenId = state.expandedGardenId === id ? null : id;
          renderGarden();
        }
      });
    });

    containerEl.querySelectorAll('[data-garden-toggle]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const rem = state.gardenItems.find((x) => x.id === btn.dataset.gardenToggle);
        if (!rem) return;
        rem.enabled = !rem.enabled;
        if (rem.enabled) {
          let info = computeNextGardenTriggerInfo(rem, Date.now());
          if (rem.repeat === 'once' && !info) {
            rem.date = getTomorrowKey();
            info = computeNextGardenTriggerInfo(rem, Date.now());
          }
          rem.nextTriggerAt = info ? info.triggerAt : null;
          rem.nextTriggerOffsetMin = info ? info.offsetMin : 0;
        } else {
          rem.nextTriggerAt = null;
          rem.nextTriggerOffsetMin = 0;
        }
        saveGardenItems();
        refresh();
        showToast(rem.enabled ? 'Đã bật lời nhắc' : 'Đã tạm tắt lời nhắc');
      });
    });

    containerEl.querySelectorAll('[data-garden-edit]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const rem = state.gardenItems.find((x) => x.id === btn.dataset.gardenEdit);
        if (rem) openSheet('garden-form', rem);
      });
    });

    containerEl.querySelectorAll('[data-garden-del]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const delId = btn.dataset.gardenDel;
        state.gardenItems = state.gardenItems.filter((x) => x.id !== delId);
        if (state.expandedGardenId === delId) state.expandedGardenId = null;
        if (state.expandedGardenModalId === delId) state.expandedGardenModalId = null;
        saveGardenItems();
        refresh();
        showToast('Đã xóa lời nhắc');
      });
    });
  }

  function renderGarden() {
    if (!els.gardenList) return;
    updateGardenNotifBanner();
    const items = state.gardenItems || [];

    if (items.length === 0) {
      els.gardenList.innerHTML = '';
      els.gardenList.classList.remove('has-overflow');
      if (CARDS[state.activeCard]?.id === 'garden') updateBottomStamp();
      return;
    }

    const grouped = new Map();
    GARDEN_REPEAT_ORDER.forEach((k) => grouped.set(k, []));
    items.forEach((rem) => {
      const k = getGardenRepeatKey(rem);
      grouped.get(k).push(rem);
    });

    els.gardenList.innerHTML = GARDEN_REPEAT_ORDER
      .filter((k) => grouped.get(k).length > 0)
      .map((k) => {
        const meta = GARDEN_REPEAT_META[k];
        const list = grouped.get(k);
        return `
          <section class="garden-section">
            <div class="garden-sec-head">
              <div class="garden-sec-title-row">
                <span class="garden-sec-dot" style="background:${meta.dot};"></span>
                <span class="garden-sec-title" style="color:${meta.ink};">${escapeHtml(meta.label)}</span>
                <span class="garden-sec-count">${list.length}</span>
              </div>
              <div class="garden-sec-line" style="background:${meta.line};"></div>
            </div>
            <div class="garden-sec-cards" data-garden-cat="${k}">
              ${list.map((rem) => buildGardenCardHtml(rem, state.expandedGardenId)).join('')}
            </div>
          </section>
        `;
      }).join('');

    bindGardenCardEvents(els.gardenList, { isModal: false });

    if (CARDS[state.activeCard]?.id === 'garden') updateBottomStamp();
    requestAnimationFrame(updateGardenOverflowMask);
  }

  function renderGardenCollectionsFilterDropdown() {
    const filterWrap = document.getElementById('colFilterWrap');
    const filterLabel = document.getElementById('colFilterLabel');
    const filterPanel = document.getElementById('colFilterPanel');
    if (!filterWrap || !filterLabel || !filterPanel) return;

    const items = state.gardenItems || [];
    const availableCats = GARDEN_REPEAT_ORDER.filter((k) => items.some((r) => getGardenRepeatKey(r) === k));

    if (state.gardenFilterCat !== '__all__' && !availableCats.includes(state.gardenFilterCat)) {
      state.gardenFilterCat = '__all__';
    }

    filterWrap.classList.toggle('is-open', state.isGardenFilterDdOpen);
    const activeMeta = GARDEN_REPEAT_META[state.gardenFilterCat];
    filterLabel.innerHTML = state.gardenFilterCat === '__all__'
      ? `lọc hạng mục: <strong>Tất cả</strong>`
      : `lọc hạng mục: <strong>${escapeHtml(activeMeta ? activeMeta.label : state.gardenFilterCat)}</strong>`;

    filterPanel.innerHTML = `
      <button type="button" class="col-filter-opt ${state.gardenFilterCat === '__all__' ? 'is-selected' : ''}" data-gd-fcat="__all__">
        <span>Tất cả</span>
        <span>${state.gardenFilterCat === '__all__' ? '✓' : ''}</span>
      </button>
      ${availableCats.map((k) => {
        const meta = GARDEN_REPEAT_META[k];
        return `
          <button type="button" class="col-filter-opt ${state.gardenFilterCat === k ? 'is-selected' : ''}" data-gd-fcat="${k}">
            <span class="garden-filter-opt-label">
              <span class="garden-sec-dot" style="background:${meta.dot};"></span>
              <span>${escapeHtml(meta.label)}</span>
            </span>
            <span>${state.gardenFilterCat === k ? '✓' : ''}</span>
          </button>
        `;
      }).join('')}
    `;

    filterPanel.querySelectorAll('[data-gd-fcat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.gardenFilterCat = btn.dataset.gdFcat;
        state.isGardenFilterDdOpen = false;
        renderGardenCollectionsFilterDropdown();
        renderGardenCollectionsResults();
      });
    });
  }

  function renderGardenCollectionsResults() {
    const resultsEl = document.getElementById('gardenCollectionResults');
    if (!resultsEl) return;
    const all = state.gardenItems || [];

    if (all.length === 0) {
      resultsEl.innerHTML = `<div class="stats-empty">chưa có lời nhắc nào</div>`;
      return;
    }

    const q = normalizeSearchText(state.gardenSearchQuery);
    const filtered = all.filter((rem) => {
      const rep = getGardenRepeatKey(rem);
      if (state.gardenFilterCat !== '__all__' && rep !== state.gardenFilterCat) return false;
      if (!q) return true;
      const meta = GARDEN_REPEAT_META[rep];
      const pool = `${rem.text} ${formatGardenScheduleSummary(rem)} ${meta?.label || ''}`;
      return normalizeSearchText(pool).includes(q);
    });

    if (filtered.length === 0) {
      resultsEl.innerHTML = `<div class="stats-empty">không tìm thấy lời nhắc phù hợp</div>`;
      return;
    }

    const sortByNext = (a, b) => {
      if (a.enabled !== b.enabled) return a.enabled ? -1 : 1;
      const ta = a.nextTriggerAt || computeNextGardenTrigger(a, Date.now()) || Number.MAX_SAFE_INTEGER;
      const tb = b.nextTriggerAt || computeNextGardenTrigger(b, Date.now()) || Number.MAX_SAFE_INTEGER;
      return ta - tb;
    };

    if (state.gardenSortBy === 'category') {
      const sectionsHtml = GARDEN_REPEAT_ORDER.map((k) => {
        const list = filtered.filter((r) => getGardenRepeatKey(r) === k);
        if (list.length === 0) return '';
        const meta = GARDEN_REPEAT_META[k];
        return `
          <section class="col-section">
            <div class="col-sec-head">
              <div class="garden-sec-title-row">
                <span class="garden-sec-dot" style="background:${meta.dot};"></span>
                <span class="col-sec-title" style="color:${meta.ink};margin-bottom:0;">${escapeHtml(meta.label)}</span>
                <span class="garden-sec-count">${list.length}</span>
              </div>
              <div class="col-sec-line" style="background:${meta.line};width:100%;"></div>
            </div>
            <div class="garden-sec-cards">
              ${list.map((rem) => buildGardenCardHtml(rem, state.expandedGardenModalId)).join('')}
            </div>
          </section>
        `;
      }).filter(Boolean).join('');

      resultsEl.innerHTML = `<div class="collections-sections">${sectionsHtml}</div>`;
    } else {
      const ordered = [...filtered];
      if (state.gardenSortBy === 'next') {
        ordered.sort(sortByNext);
      } else {
        ordered.sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
      }
      resultsEl.innerHTML = `
        <div class="garden-col-list">
          ${ordered.map((rem) => buildGardenCardHtml(rem, state.expandedGardenModalId)).join('')}
        </div>
      `;
    }

    bindGardenCardEvents(resultsEl, { isModal: true });
  }

  function openGardenCollectionsModal() {
    const wasSame = els.modalView.classList.contains('is-open') && state.activeModalType === 'garden-collections';
    if (!wasSame) {
      state.isGardenSearchOpen = false;
      state.gardenSearchQuery = '';
      state.gardenFilterCat = '__all__';
      state.isGardenFilterDdOpen = false;
      state.gardenSortBy = 'category';
      state.expandedGardenModalId = null;
    }
    state.activeModalType = 'garden-collections';

    const sortOptions = [
      { id: 'category', label: 'Theo hạng mục' },
      { id: 'next', label: 'Sắp đến giờ' },
      { id: 'newest', label: 'Mới nhất' }
    ];

    els.modalBody.innerHTML = `
      <div id="colSearchBar" class="col-search-bar ${state.isGardenSearchOpen ? '' : 'is-hidden'}">
        <div class="col-search-input-wrap" style="background:var(--chip-garden);color:var(--ink-garden);">
          ${ICON_SEARCH}
          <input id="colSearchInput" class="col-search-input" type="search" placeholder="tìm lời nhắc..." value="${escapeHtml(state.gardenSearchQuery)}" autocomplete="off" />
          <button type="button" id="colSearchClear" class="col-search-clear ${state.gardenSearchQuery ? '' : 'is-hidden'}" aria-label="Xóa từ khóa">×</button>
        </div>
        <div id="colFilterWrap" class="col-filter-wrap" data-dropdown-root="col-filter">
          <button type="button" id="colFilterTrigger" class="col-filter-trigger" style="background:var(--chip-garden);color:var(--ink-garden);">
            <span id="colFilterLabel" class="cat-dd-label"></span>
            <span class="col-filter-caret">▾</span>
          </button>
          <div id="colFilterPanel" class="col-filter-panel" style="background:#F5FBF8;color:var(--ink-garden);"></div>
        </div>
        <div class="garden-sort-row">
          ${sortOptions.map((opt) => `
            <button type="button" class="garden-sort-pill ${state.gardenSortBy === opt.id ? 'is-active' : ''}" data-gd-sort="${opt.id}">${opt.label}</button>
          `).join('')}
        </div>
      </div>
      <div id="gardenCollectionResults"></div>
    `;

    const searchInput = document.getElementById('colSearchInput');
    const clearBtn = document.getElementById('colSearchClear');
    const filterTrigger = document.getElementById('colFilterTrigger');

    searchInput?.addEventListener('input', () => {
      state.gardenSearchQuery = searchInput.value;
      clearBtn?.classList.toggle('is-hidden', !state.gardenSearchQuery);
      renderGardenCollectionsResults();
    });
    clearBtn?.addEventListener('click', () => {
      state.gardenSearchQuery = '';
      if (searchInput) {
        searchInput.value = '';
        searchInput.focus();
      }
      clearBtn.classList.add('is-hidden');
      renderGardenCollectionsResults();
    });
    filterTrigger?.addEventListener('click', () => {
      state.isGardenFilterDdOpen = !state.isGardenFilterDdOpen;
      renderGardenCollectionsFilterDropdown();
    });

    els.modalBody.querySelectorAll('[data-gd-sort]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.gardenSortBy = btn.dataset.gdSort;
        els.modalBody.querySelectorAll('[data-gd-sort]').forEach((b) => {
          b.classList.toggle('is-active', b.dataset.gdSort === state.gardenSortBy);
        });
        renderGardenCollectionsResults();
      });
    });

    renderGardenCollectionsFilterDropdown();
    renderGardenCollectionsResults();
    showModal('Toàn bộ lời nhắc', 'garden', { showGardenTools: true, preserveScroll: wasSame });
  }

  function renderGardenFormSheet(existing = null) {
    const now = new Date();
    const defaultTime = `${pad2((now.getHours() + 1) % 24)}:00`;
    let draft = {
      text: existing?.text || '',
      repeat: existing?.repeat || 'daily',
      time: existing?.time || defaultTime,
      date: existing?.date || getTodayKey(),
      intervalHours: existing?.intervalHours || 2,
      intervalDays: existing?.intervalDays || 1,
      weekday: typeof existing?.weekday === 'number' ? existing.weekday : now.getDay(),
      weekdays: Array.isArray(existing?.weekdays) && existing.weekdays.length > 0 ? [...existing.weekdays] : [1, 2, 3, 4, 5],
      monthDay: existing?.monthDay || now.getDate(),
      yearMonth: existing?.yearMonth || (now.getMonth() + 1),
      yearDay: existing?.yearDay || now.getDate(),
      advanceOffsets: normalizeGardenAdvanceOffsets(existing?.advanceOffsets)
    };
    let isCustomAdvOpen = false;
    let customAdvVal = 2;
    let customAdvUnit = 'day';

    const repeatModes = [
      { id: 'once', label: '1 lần' },
      { id: 'hourly', label: 'theo giờ' },
      { id: 'daily', label: 'hàng ngày' },
      { id: 'weekly', label: 'hàng tuần' },
      { id: 'monthly', label: 'hàng tháng' },
      { id: 'yearly', label: 'hàng năm' },
      { id: 'every_weekday', label: 'mỗi thứ X', wide: true },
      { id: 'every_day_of_month', label: 'mỗi ngày X', wide: true }
    ];

    function renderDynamicFields() {
      const wrap = document.getElementById('gardenDynFields');
      if (!wrap) return;
      let html = '';

      if (draft.repeat === 'once') {
        html += `
          <div class="garden-field-row">
            <span>ngày nhắc</span>
            <input id="gdDateInput" type="date" value="${escapeHtml(draft.date)}" />
          </div>
        `;
      } else if (draft.repeat === 'hourly') {
        html += `
          <div class="garden-field-row">
            <span>mỗi (giờ)</span>
            <select id="gdIntervalSel">
              ${[1, 2, 3, 4, 6, 8, 12].map((n) => `<option value="${n}" ${draft.intervalHours === n ? 'selected' : ''}>${n}h</option>`).join('')}
            </select>
          </div>
        `;
      } else if (draft.repeat === 'daily') {
        html += `
          <div class="garden-field-row">
            <span>mỗi (ngày)</span>
            <select id="gdIntervalDaysSel">
              ${[1, 2, 3, 4, 5, 7, 10, 14].map((n) => `<option value="${n}" ${draft.intervalDays === n ? 'selected' : ''}>${n}</option>`).join('')}
            </select>
          </div>
        `;
      } else if (draft.repeat === 'every_weekday') {
        html += `
          <div class="garden-weekdays-row">
            ${GARDEN_WEEKDAYS.map((w) => `
              <button type="button" class="garden-wd-btn ${draft.weekday === w.d ? 'is-selected' : ''}" data-gd-single-wd="${w.d}">${w.label}</button>
            `).join('')}
          </div>
        `;
      } else if (draft.repeat === 'weekly') {
        html += `
          <div class="garden-weekdays-row">
            ${GARDEN_WEEKDAYS.map((w) => `
              <button type="button" class="garden-wd-btn ${draft.weekdays.includes(w.d) ? 'is-selected' : ''}" data-gd-wd="${w.d}">${w.label}</button>
            `).join('')}
          </div>
        `;
      } else if (draft.repeat === 'monthly' || draft.repeat === 'every_day_of_month') {
        html += `
          <div class="garden-field-row">
            <span>ngày trong tháng</span>
            <select id="gdMonthDaySel">
              ${Array.from({ length: 31 }, (_, i) => i + 1).map((d) => `<option value="${d}" ${draft.monthDay === d ? 'selected' : ''}>${d}</option>`).join('')}
            </select>
          </div>
        `;
      } else if (draft.repeat === 'yearly') {
        html += `
          <div class="garden-field-row">
            <span>tháng</span>
            <select id="gdYearMonthSel">
              ${Array.from({ length: 12 }, (_, i) => i + 1).map((m) => `<option value="${m}" ${draft.yearMonth === m ? 'selected' : ''}>${m}</option>`).join('')}
            </select>
          </div>
          <div class="garden-field-row">
            <span>ngày</span>
            <select id="gdYearDaySel">
              ${Array.from({ length: 31 }, (_, i) => i + 1).map((d) => `<option value="${d}" ${draft.yearDay === d ? 'selected' : ''}>${d}</option>`).join('')}
            </select>
          </div>
        `;
      }

      const customExtras = draft.advanceOffsets.filter((m) => !GARDEN_PRESET_ADVANCE_MINS.includes(m));
      html += `
        <div class="garden-field-row">
          <span>giờ nhắc</span>
          <input id="gdTimeInput" type="time" value="${escapeHtml(draft.time)}" />
        </div>
        <div class="garden-advance-box">
          <div class="garden-advance-head">
            <span>nhắc trước</span>
            <span class="garden-advance-sub">vẫn nhắc đúng giờ hẹn</span>
          </div>
          <div class="garden-adv-pills">
            ${GARDEN_PRESET_ADVANCE_MINS.map((mins) => `
              <button type="button" class="garden-adv-pill ${draft.advanceOffsets.includes(mins) ? 'is-selected' : ''}" data-gd-adv="${mins}">${escapeHtml(formatAdvanceOffsetLabel(mins))}</button>
            `).join('')}
            ${customExtras.map((mins) => `
              <button type="button" class="garden-adv-pill is-selected" data-gd-adv="${mins}">${escapeHtml(formatAdvanceOffsetLabel(mins))} ×</button>
            `).join('')}
            <button type="button" id="gdAdvCustomToggle" class="garden-adv-pill is-custom-toggle ${isCustomAdvOpen ? 'is-open' : ''}">+ tùy chọn</button>
          </div>
          ${isCustomAdvOpen ? `
            <div class="garden-adv-custom-row">
              <input id="gdAdvCustomVal" class="garden-adv-num-input" data-no-voice-mic="1" type="number" min="1" max="365" value="${customAdvVal}" />
              <select id="gdAdvCustomUnit" class="garden-adv-unit-sel">
                <option value="min" ${customAdvUnit === 'min' ? 'selected' : ''}>phút</option>
                <option value="hour" ${customAdvUnit === 'hour' ? 'selected' : ''}>giờ</option>
                <option value="day" ${customAdvUnit === 'day' ? 'selected' : ''}>ngày</option>
                <option value="week" ${customAdvUnit === 'week' ? 'selected' : ''}>tuần</option>
              </select>
              <button type="button" id="gdAdvCustomAdd" class="garden-adv-add-btn">thêm</button>
            </div>
          ` : ''}
        </div>
      `;

      wrap.innerHTML = html;

      document.getElementById('gdDateInput')?.addEventListener('change', (e) => { draft.date = e.target.value || getTodayKey(); syncGardenDirty(); });
      document.getElementById('gdDateInput')?.addEventListener('input', (e) => { draft.date = e.target.value || getTodayKey(); syncGardenDirty(); });
      document.getElementById('gdIntervalSel')?.addEventListener('change', (e) => { draft.intervalHours = parseInt(e.target.value, 10) || 2; syncGardenDirty(); });
      document.getElementById('gdIntervalDaysSel')?.addEventListener('change', (e) => { draft.intervalDays = parseInt(e.target.value, 10) || 1; syncGardenDirty(); });
      document.getElementById('gdMonthDaySel')?.addEventListener('change', (e) => { draft.monthDay = parseInt(e.target.value, 10) || 1; syncGardenDirty(); });
      document.getElementById('gdYearMonthSel')?.addEventListener('change', (e) => { draft.yearMonth = parseInt(e.target.value, 10) || 1; syncGardenDirty(); });
      document.getElementById('gdYearDaySel')?.addEventListener('change', (e) => { draft.yearDay = parseInt(e.target.value, 10) || 1; syncGardenDirty(); });
      document.getElementById('gdTimeInput')?.addEventListener('change', (e) => { draft.time = e.target.value || '09:00'; syncGardenDirty(); });
      document.getElementById('gdTimeInput')?.addEventListener('input', (e) => { draft.time = e.target.value || '09:00'; syncGardenDirty(); });

      wrap.querySelectorAll('[data-gd-adv]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const mins = parseInt(btn.dataset.gdAdv, 10);
          if (Number.isNaN(mins) || mins <= 0) return;
          if (draft.advanceOffsets.includes(mins)) {
            draft.advanceOffsets = draft.advanceOffsets.filter((m) => m !== mins);
          } else {
            draft.advanceOffsets = normalizeGardenAdvanceOffsets([...draft.advanceOffsets, mins]);
          }
          renderDynamicFields();
        });
      });

      document.getElementById('gdAdvCustomToggle')?.addEventListener('click', () => {
        isCustomAdvOpen = !isCustomAdvOpen;
        renderDynamicFields();
      });

      const commitCustomAdv = () => {
        const valEl = document.getElementById('gdAdvCustomVal');
        const unitEl = document.getElementById('gdAdvCustomUnit');
        const n = Math.max(1, Math.min(365, parseInt(valEl?.value, 10) || 1));
        const u = unitEl?.value || 'day';
        customAdvVal = n;
        customAdvUnit = u;
        const mult = u === 'week' ? 10080 : (u === 'day' ? 1440 : (u === 'hour' ? 60 : 1));
        const mins = n * mult;
        draft.advanceOffsets = normalizeGardenAdvanceOffsets([...draft.advanceOffsets, mins]);
        isCustomAdvOpen = false;
        renderDynamicFields();
      };
      document.getElementById('gdAdvCustomAdd')?.addEventListener('click', commitCustomAdv);
      document.getElementById('gdAdvCustomVal')?.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') { e.preventDefault(); commitCustomAdv(); }
      });

      wrap.querySelectorAll('[data-gd-single-wd]').forEach((btn) => {
        btn.addEventListener('click', () => {
          draft.weekday = parseInt(btn.dataset.gdSingleWd, 10);
          renderDynamicFields();
        });
      });

      wrap.querySelectorAll('[data-gd-wd]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const d = parseInt(btn.dataset.gdWd, 10);
          if (draft.weekdays.includes(d)) {
            if (draft.weekdays.length > 1) draft.weekdays = draft.weekdays.filter((x) => x !== d);
          } else {
            draft.weekdays.push(d);
          }
          renderDynamicFields();
        });
      });
      syncGardenDirty();
    }

    const origGardenState = existing ? {
      text: (existing.text || '').trim(),
      repeat: draft.repeat,
      time: draft.time,
      date: draft.date,
      ivH: draft.intervalHours,
      ivD: draft.intervalDays,
      wd: draft.weekday,
      wdsSig: [...draft.weekdays].sort((a, b) => a - b).join(','),
      md: draft.monthDay,
      ym: draft.yearMonth,
      yd: draft.yearDay,
      advSig: normalizeGardenAdvanceOffsets(draft.advanceOffsets).join(',')
    } : null;

    function syncGardenDirty() {
      if (!origGardenState) return;
      const saveBtnEl = document.getElementById('saveGardenBtn');
      if (!saveBtnEl) return;
      const curText = (document.getElementById('gardenTextInput')?.value || '').trim();
      const curWdsSig = [...draft.weekdays].sort((a, b) => a - b).join(',');
      const curAdvSig = normalizeGardenAdvanceOffsets(draft.advanceOffsets).join(',');
      const isDirty = (
        curText !== origGardenState.text ||
        draft.repeat !== origGardenState.repeat ||
        draft.time !== origGardenState.time ||
        draft.date !== origGardenState.date ||
        draft.intervalHours !== origGardenState.ivH ||
        draft.intervalDays !== origGardenState.ivD ||
        draft.weekday !== origGardenState.wd ||
        curWdsSig !== origGardenState.wdsSig ||
        draft.monthDay !== origGardenState.md ||
        draft.yearMonth !== origGardenState.ym ||
        draft.yearDay !== origGardenState.yd ||
        curAdvSig !== origGardenState.advSig
      );
      setMorphSaveChecked(saveBtnEl, isDirty);
    }

    els.sheetBody.innerHTML = `
      <textarea id="gardenTextInput" class="field-place is-autogrow" placeholder="lời nhắc cho bản thân..." style="background:var(--chip-garden);color:var(--ink-garden);min-height:84px;margin-bottom:6px;">${escapeHtml(draft.text)}</textarea>
      <div class="garden-repeat-grid">
        ${repeatModes.map((m) => `
          <button type="button" class="garden-repeat-pill is-rep-${m.id} ${m.wide ? 'is-wide-pill' : ''} ${draft.repeat === m.id ? 'is-selected' : ''}" data-gd-repeat="${m.id}">${m.label}</button>
        `).join('')}
      </div>
      <div id="gardenDynFields"></div>
      <div class="sheet-actions">
        <button type="button" id="cancelGardenBtn" class="btn-icon-cancel is-garden-cancel" aria-label="Hủy">${ICON_CLOSE}</button>
        <button type="button" id="saveGardenBtn" class="btn-icon-save is-garden-save" aria-label="Lưu lời nhắc">${existing ? buildMorphSaveIconHtml(false) : ICON_PLUS}</button>
      </div>
    `;

    document.getElementById('gardenTextInput')?.addEventListener('input', syncGardenDirty);

    els.sheetBody.querySelectorAll('[data-gd-repeat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        draft.repeat = btn.dataset.gdRepeat;
        els.sheetBody.querySelectorAll('[data-gd-repeat]').forEach((b) => {
          b.classList.toggle('is-selected', b.dataset.gdRepeat === draft.repeat);
        });
        renderDynamicFields();
      });
    });

    renderDynamicFields();

    document.getElementById('cancelGardenBtn').addEventListener('click', closeSheet);
    document.getElementById('saveGardenBtn').addEventListener('click', async () => {
      const inp = document.getElementById('gardenTextInput');
      const text = (inp?.value || '').trim();
      if (!text) { inp?.focus(); return; }

      const timeEl = document.getElementById('gdTimeInput');
      if (timeEl && timeEl.value) draft.time = timeEl.value;
      const dateEl = document.getElementById('gdDateInput');
      if (dateEl && dateEl.value) draft.date = dateEl.value;

      if (existing) {
        existing.text = text;
        existing.repeat = draft.repeat;
        existing.time = draft.time;
        existing.date = draft.date;
        existing.intervalHours = draft.intervalHours;
        existing.intervalDays = draft.intervalDays;
        existing.weekday = draft.weekday;
        existing.weekdays = [...draft.weekdays];
        existing.monthDay = draft.monthDay;
        existing.yearMonth = draft.yearMonth;
        existing.yearDay = draft.yearDay;
        existing.advanceOffsets = normalizeGardenAdvanceOffsets(draft.advanceOffsets);
        existing.enabled = true;
        const info = computeNextGardenTriggerInfo(existing, Date.now());
        existing.nextTriggerAt = info ? info.triggerAt : null;
        existing.nextTriggerOffsetMin = info ? info.offsetMin : 0;
      } else {
        const created = {
          id: `gd_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          text,
          repeat: draft.repeat,
          time: draft.time,
          date: draft.date,
          intervalHours: draft.intervalHours,
          intervalDays: draft.intervalDays,
          weekday: draft.weekday,
          weekdays: [...draft.weekdays],
          monthDay: draft.monthDay,
          yearMonth: draft.yearMonth,
          yearDay: draft.yearDay,
          advanceOffsets: normalizeGardenAdvanceOffsets(draft.advanceOffsets),
          enabled: true,
          lastFiredAt: null,
          nextTriggerAt: null,
          nextTriggerOffsetMin: 0,
          createdAt: new Date().toISOString()
        };
        const info = computeNextGardenTriggerInfo(created, Date.now());
        created.nextTriggerAt = info ? info.triggerAt : null;
        created.nextTriggerOffsetMin = info ? info.offsetMin : 0;
        state.gardenItems.unshift(created);
      }

      saveGardenItems();
      closeSheet();
      renderGarden();
      if (els.modalView.classList.contains('is-open') && state.activeModalType === 'garden-collections') {
        renderGardenCollectionsFilterDropdown();
        renderGardenCollectionsResults();
      }
      showToast('Đã lưu lời nhắc');

      if (getNotifPermissionState() === 'default') {
        requestGardenNotificationPermission();
      }
    });

    setTimeout(() => document.getElementById('gardenTextInput')?.focus(), 100);
  }

  function renderGardenMenuSheet() {
    const perm = getNotifPermissionState();
    let permDesc = 'chưa bật · chạm để cấp quyền';
    if (perm === 'granted') permDesc = 'đã bật ✓';
    else if (perm === 'denied') permDesc = 'bị chặn trong Cài đặt iPhone';
    else if (perm === 'unsupported') permDesc = 'cần thêm ra Màn hình chính (iOS 16.4+)';

    els.sheetBody.innerHTML = `
      <div class="menu-list">
        <button type="button" id="gardenMenuAll" class="menu-item is-garden-menu">
          <span class="menu-item-name">Toàn bộ lời nhắc</span>
        </button>
        <button type="button" id="gardenMenuNotif" class="menu-item is-garden-menu">
          <span class="menu-item-name">Thông báo điện thoại</span>
          <span class="menu-item-desc">${permDesc}</span>
        </button>
        <button type="button" id="gardenMenuTest" class="menu-item is-garden-menu">
          <span class="menu-item-name">Thử gửi thông báo ngay</span>
          <span class="menu-item-desc">kiểm tra thông báo trên điện thoại</span>
        </button>
      </div>
    `;

    document.getElementById('gardenMenuAll').addEventListener('click', () => {
      closeSheet();
      openGardenCollectionsModal();
    });

    document.getElementById('gardenMenuNotif').addEventListener('click', async () => {
      await requestGardenNotificationPermission();
      renderGardenMenuSheet();
    });

    document.getElementById('gardenMenuTest').addEventListener('click', async () => {
      const p = await requestGardenNotificationPermission();
      if (p === 'granted') {
        await fireGardenPhoneNotification({ id: 'test', text: '' }, true);
        showToast('Đã gửi thông báo thử');
      }
    });
  }

  /* ==================== CARD 12: KNOW YOUR DEFINITION ==================== */
  const ICON_SHUFFLE_MINI = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 0 0-15.4-6.4L3 8"/><path d="M3 3v5h5"/><path d="M3 12a9 9 0 0 0 15.4 6.4L21 16"/><path d="M16 16h5v5"/></svg>`;
  const ICON_SPARK_MINI = `<svg viewBox="0 0 24 24" fill="currentColor" stroke="none"><path d="M12 2.5l2.3 6.2 6.2 2.3-6.2 2.3L12 19.5l-2.3-6.2-6.2-2.3 6.2-2.3L12 2.5Z"/></svg>`;
  const ICON_BOOK_MINI = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z"/></svg>`;
  const ICON_COPY_MINI = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.05" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="11" height="11" rx="2.4"/><path d="M5 15H4.4A2.4 2.4 0 0 1 2 12.6V4.4A2.4 2.4 0 0 1 4.4 2h8.2A2.4 2.4 0 0 1 15 4.4V5"/></svg>`;
  const ICON_SHARE_MINI = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.05" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12"/><path d="M7.5 7.5 12 3l4.5 4.5"/><path d="M5 13v5.5A2.5 2.5 0 0 0 7.5 21h9a2.5 2.5 0 0 0 2.5-2.5V13"/></svg>`;

  const DEFINE_PALETTE = [
    { key: 'amber',      bg: '#FDF5DF', border: 'rgba(180, 132, 34, 0.24)', ink: '#2D220E', muted: 'rgba(45, 34, 14, 0.50)', accent: '#B57D14', badge: 'rgba(181, 125, 20, 0.14)' },
    { key: 'coral',      bg: '#FCEEE9', border: 'rgba(210, 102, 88, 0.23)', ink: '#2E1916', muted: 'rgba(46, 25, 22, 0.50)', accent: '#CE5E52', badge: 'rgba(206, 94, 82, 0.14)' },
    { key: 'sky',        bg: '#EAF4FC', border: 'rgba(56, 136, 198, 0.23)', ink: '#152534', muted: 'rgba(21, 37, 52, 0.50)', accent: '#2F82C4', badge: 'rgba(47, 130, 196, 0.14)' },
    { key: 'sage',       bg: '#ECF6EE', border: 'rgba(54, 142, 92, 0.23)',  ink: '#162B1E', muted: 'rgba(22, 43, 30, 0.50)', accent: '#2D8A56', badge: 'rgba(45, 138, 86, 0.14)' },
    { key: 'lavender',   bg: '#F2EEFC', border: 'rgba(122, 92, 210, 0.23)', ink: '#231A38', muted: 'rgba(35, 26, 56, 0.50)', accent: '#7353C8', badge: 'rgba(115, 83, 200, 0.14)' },
    { key: 'rose',       bg: '#FCEBF2', border: 'rgba(202, 92, 138, 0.25)', ink: '#311824', muted: 'rgba(49, 24, 36, 0.52)', accent: '#C45584', badge: 'rgba(196, 85, 132, 0.14)' },
    { key: 'teal',       bg: '#E8F6F4', border: 'rgba(42, 142, 128, 0.23)', ink: '#152B28', muted: 'rgba(21, 43, 40, 0.50)', accent: '#268577', badge: 'rgba(38, 133, 119, 0.14)' },
    { key: 'apricot',    bg: '#FBF1E4', border: 'rgba(188, 112, 50, 0.23)', ink: '#2F2013', muted: 'rgba(47, 32, 19, 0.50)', accent: '#B86A28', badge: 'rgba(184, 106, 40, 0.14)' },
    { key: 'periwinkle', bg: '#EDF0FA', border: 'rgba(84, 106, 178, 0.23)', ink: '#1B2238', muted: 'rgba(27, 34, 56, 0.50)', accent: '#5067B5', badge: 'rgba(80, 103, 181, 0.14)' },
    { key: 'pistachio',  bg: '#F2F6E6', border: 'rgba(116, 146, 54, 0.24)', ink: '#232B14', muted: 'rgba(35, 43, 20, 0.50)', accent: '#6D8D2E', badge: 'rgba(109, 141, 46, 0.14)' }
  ];

  function getDefineSwatch(colorKey) {
    return DEFINE_PALETTE.find((s) => s.key === colorKey) || DEFINE_PALETTE[0];
  }

  function buildDefineCssVars(colorKey) {
    const sw = getDefineSwatch(colorKey);
    return `--def-bg:${sw.bg};--def-border:${sw.border};--def-ink:${sw.ink};--def-muted:${sw.muted};--def-accent:${sw.accent};--def-badge:${sw.badge};`;
  }

  function pickRandomDefineColorKey(excludeKeys = []) {
    const blocked = new Set(Array.isArray(excludeKeys) ? excludeKeys.filter(Boolean) : [excludeKeys].filter(Boolean));
    let pool = DEFINE_PALETTE.filter((s) => !blocked.has(s.key));
    if (pool.length === 0) pool = DEFINE_PALETTE;
    return pool[Math.floor(Math.random() * pool.length)].key;
  }

  function normalizeDefineItems(raw) {
    if (!Array.isArray(raw)) return [];
    const out = [];
    raw.forEach((it) => {
      if (!it || typeof it !== 'object') return;
      const title = String(it.title || '').trim();
      const note = String(it.note || '').trim();
      if (!title && !note) return;
      const validSwatch = DEFINE_PALETTE.some((s) => s.key === it.colorKey)
        ? it.colorKey
        : pickRandomDefineColorKey(out.slice(-3).map((x) => x.colorKey));
      out.push({
        id: String(it.id || `df_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`),
        title: title || note.slice(0, 48),
        note,
        source: String(it.source || '').trim(),
        colorKey: validSwatch,
        createdAt: it.createdAt || new Date().toISOString(),
        updatedAt: it.updatedAt || it.createdAt || new Date().toISOString()
      });
    });
    return out;
  }

  function formatDefineSourceLine(rawSource) {
    const clean = String(rawSource || '').trim();
    if (!clean) return '';
    return /^[-–—]/.test(clean) ? clean : `- ${clean}`;
  }

  const DEFAULT_DEFINE_ITEMS = [
    {
      id: 'df_default_love',
      title: 'Love',
      note: "The will to extend one's self for the purpose of nurturing one's own or another's spiritual growth.",
      source: 'bell hook',
      colorKey: 'rose'
    }
  ];

  function loadDefineItems() {
    let list = [];
    try {
      const raw = localStorage.getItem(DEFINE_STORAGE_KEY);
      if (raw) list = normalizeDefineItems(JSON.parse(raw));
    } catch {
      list = [];
    }
    let seeded = false;
    try {
      seeded = localStorage.getItem(DEFINE_SEED_KEY) === '1';
    } catch {}
    let changed = false;
    if (!seeded) {
      const nowIso = new Date().toISOString();
      DEFAULT_DEFINE_ITEMS.forEach((def) => {
        const exists = list.some(
          (x) => x.id === def.id || normalizeSearchText(x.title) === normalizeSearchText(def.title)
        );
        if (!exists) {
          list.push({
            id: def.id,
            title: def.title,
            note: def.note,
            source: def.source || '',
            colorKey: def.colorKey,
            createdAt: nowIso,
            updatedAt: nowIso
          });
          changed = true;
        }
      });
      try { localStorage.setItem(DEFINE_SEED_KEY, '1'); } catch {}
    } else {
      // Backfill default author/source for users who already seeded Love in V69 without source
      DEFAULT_DEFINE_ITEMS.forEach((def) => {
        if (!def.source) return;
        const hit = list.find((x) => x.id === def.id && !x.source);
        if (hit) {
          hit.source = def.source;
          changed = true;
        }
      });
    }
    if (changed) {
      try { localStorage.setItem(DEFINE_STORAGE_KEY, JSON.stringify(list)); } catch {}
    }
    return list;
  }

  function saveDefineItems() {
    try { localStorage.setItem(DEFINE_STORAGE_KEY, JSON.stringify(state.defineItems)); } catch {}
  }

  function loadDefineMeta() {
    try {
      const raw = localStorage.getItem(DEFINE_META_KEY);
      if (!raw) return { highlightId: '', rotatedAt: 0 };
      const parsed = JSON.parse(raw);
      return {
        highlightId: String(parsed?.highlightId || ''),
        rotatedAt: Number(parsed?.rotatedAt) || 0
      };
    } catch {
      return { highlightId: '', rotatedAt: 0 };
    }
  }

  function saveDefineMeta() {
    try { localStorage.setItem(DEFINE_META_KEY, JSON.stringify(state.defineMeta)); } catch {}
  }

  function ensureDefinitionHighlight(forceNew = false) {
    const items = state.defineItems || [];
    if (items.length === 0) {
      if (state.defineMeta.highlightId) {
        state.defineMeta = { highlightId: '', rotatedAt: 0 };
        saveDefineMeta();
      }
      return false;
    }

    const now = Date.now();
    const curId = state.defineMeta?.highlightId || '';
    const curExists = items.some((x) => x.id === curId);
    const expired = !state.defineMeta?.rotatedAt || (now - state.defineMeta.rotatedAt >= DEFINE_ROTATE_MS);

    if (!forceNew && curExists && !expired) {
      return false;
    }

    const pool = (items.length > 1 && curExists)
      ? items.filter((x) => x.id !== curId)
      : items;
    const picked = pool[Math.floor(Math.random() * pool.length)];
    const changed = picked.id !== curId || forceNew;
    state.defineMeta = {
      highlightId: picked.id,
      rotatedAt: now
    };
    saveDefineMeta();
    return changed;
  }

  function checkHourlyDefineRotation() {
    const rotated = ensureDefinitionHighlight(false);
    if (rotated) {
      state.justShuffledDefineHl = true;
    }
    return rotated;
  }

  function getDefineAlphaKey(title) {
    const clean = String(title || '').trim();
    if (!clean) return '#';
    const first = clean[0]
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/gi, 'D')
      .toUpperCase();
    return /^[A-Z]$/.test(first) ? first : '#';
  }

  function sortDefineList(items, mode = 'recent') {
    const copy = [...items];
    if (mode === 'az') {
      copy.sort((a, b) => String(a.title || '').localeCompare(String(b.title || ''), 'vi', { sensitivity: 'base' }));
    } else {
      copy.sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
    }
    return copy;
  }

  function updateDefineOverflowMask() {
    const listEl = els.defineStage?.querySelector('#defineList');
    if (!listEl) return;
    const overflows = listEl.scrollHeight > listEl.clientHeight + 8;
    const atBottom = listEl.scrollTop + listEl.clientHeight >= listEl.scrollHeight - 10;
    listEl.classList.toggle('has-overflow', overflows && !atBottom);
  }

  let defineCopyPopupTimer = 0;
  function showDefineCopiedPopup() {
    let el = document.getElementById('defineCopyPopup');
    if (!el) {
      el = document.createElement('div');
      el.id = 'defineCopyPopup';
      el.className = 'define-copy-popup';
      el.setAttribute('role', 'status');
      el.setAttribute('aria-live', 'polite');
      document.body.appendChild(el);
    }
    el.textContent = tr('copied');
    el.classList.remove('is-leaving', 'is-visible');
    void el.offsetWidth;
    el.classList.add('is-visible');
    clearTimeout(defineCopyPopupTimer);
    defineCopyPopupTimer = setTimeout(() => {
      el.classList.add('is-leaving');
      el.classList.remove('is-visible');
    }, 1150);
  }

  function formatDefineCopyText(item) {
    if (!item) return '';
    const parts = [];
    const title = String(item.title || '').trim();
    const note = String(item.note || '').trim();
    const sourceLine = formatDefineSourceLine(item.source);
    if (title) parts.push(title);
    if (note) parts.push(note);
    if (sourceLine) parts.push(sourceLine);
    return parts.join('\n');
  }

  async function copyDefineItem(item) {
    const text = formatDefineCopyText(item);
    if (!text) return;
    let copied = false;
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      try {
        await navigator.clipboard.writeText(text);
        copied = true;
      } catch {}
    }
    if (!copied) {
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        ta.style.left = '-9999px';
        document.body.appendChild(ta);
        ta.select();
        ta.setSelectionRange(0, text.length);
        copied = document.execCommand('copy');
        ta.remove();
      } catch {}
    }
    if (navigator.vibrate) navigator.vibrate(10);
    showDefineCopiedPopup();
  }

  async function generateDefineShareCard(item) {
    const sw = getDefineSwatch(item?.colorKey);
    const W = 1080;
    const H = 1350; // Strict 4:5 portrait ratio
    const outerPad = 56;
    const cardX = outerPad;
    const cardY = outerPad;
    const cardW = W - outerPad * 2;
    const cardH = H - outerPad * 2;
    const innerPadX = 86;
    const contentW = cardW - innerPadX * 2;
    const mono = 'ui-monospace, "SF Mono", Menlo, Monaco, Consolas, monospace';

    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    // Eggshell white paper backdrop
    ctx.fillStyle = '#F0EAD6';
    ctx.fillRect(0, 0, W, H);

    // Main tinted card surface (flat matte editorial)
    drawRoundedRectPath(ctx, cardX, cardY, cardW, cardH, 56);
    ctx.fillStyle = sw.bg;
    ctx.fill();

    drawRoundedRectPath(ctx, cardX, cardY, cardW, cardH, 56);
    ctx.strokeStyle = sw.border;
    ctx.lineWidth = 2.5;
    ctx.stroke();

    const leftX = cardX + innerPadX;
    const rightX = cardX + cardW - innerPadX;

    // Top editorial header
    const headerY = cardY + 74;
    ctx.textBaseline = 'top';
    ctx.textAlign = 'left';
    ctx.font = `700 22px ${mono}`;
    ctx.fillStyle = sw.muted;
    ctx.fillText('know your definition', leftX, headerY);

    ctx.textAlign = 'right';
    ctx.font = `700 26px ${mono}`;
    ctx.fillStyle = sw.accent;
    ctx.fillText('✦', rightX, headerY - 3);
    ctx.textAlign = 'left';

    // Measure & pick adaptive typography scale so any length fits cleanly in 4:5
    const titleStr = String(item?.title || '').trim();
    const noteStr = String(item?.note || '').trim();
    const sourceStr = formatDefineSourceLine(item?.source);

    const presets = [
      { titlePx: 66, titleLH: 82, bodyPx: 38, bodyLH: 58, srcPx: 30, srcLH: 42, divGapTop: 42, divGapBot: 46, srcGap: 44 },
      { titlePx: 58, titleLH: 72, bodyPx: 33, bodyLH: 50, srcPx: 27, srcLH: 38, divGapTop: 36, divGapBot: 38, srcGap: 36 },
      { titlePx: 50, titleLH: 62, bodyPx: 28, bodyLH: 43, srcPx: 24, srcLH: 34, divGapTop: 30, divGapBot: 32, srcGap: 30 },
      { titlePx: 42, titleLH: 52, bodyPx: 24, bodyLH: 36, srcPx: 22, srcLH: 30, divGapTop: 24, divGapBot: 26, srcGap: 24 }
    ];

    const bodyZoneTop = cardY + 178;
    const bodyZoneBot = cardY + cardH - 142;
    const maxZoneH = bodyZoneBot - bodyZoneTop;

    let chosen = presets[presets.length - 1];
    let titleLines = [];
    let bodyLines = [];
    let srcLines = [];
    let totalBlockH = 0;

    for (let i = 0; i < presets.length; i++) {
      const p = presets[i];
      ctx.font = `700 ${p.titlePx}px ${mono}`;
      const tL = titleStr ? wrapCanvasText(ctx, titleStr, contentW) : [];
      ctx.font = `400 ${p.bodyPx}px ${mono}`;
      const bL = noteStr ? wrapCanvasText(ctx, noteStr, contentW) : [];
      ctx.font = `italic 600 ${p.srcPx}px ${mono}`;
      const sL = sourceStr ? wrapCanvasText(ctx, sourceStr, contentW) : [];

      let h = tL.length * p.titleLH;
      if (bL.length > 0) h += p.divGapTop + 4 + p.divGapBot + bL.length * p.bodyLH;
      if (sL.length > 0) h += p.srcGap + sL.length * p.srcLH;

      chosen = p;
      titleLines = tL;
      bodyLines = bL;
      srcLines = sL;
      totalBlockH = h;
      if (h <= maxZoneH) break;
    }

    // Clamp excess body lines cleanly if extremely long
    if (totalBlockH > maxZoneH && bodyLines.length > 3) {
      const overhead = titleLines.length * chosen.titleLH
        + chosen.divGapTop + 4 + chosen.divGapBot
        + (srcLines.length > 0 ? chosen.srcGap + srcLines.length * chosen.srcLH : 0);
      const maxBodyLines = Math.max(3, Math.floor((maxZoneH - overhead) / chosen.bodyLH));
      if (bodyLines.length > maxBodyLines) {
        bodyLines = bodyLines.slice(0, maxBodyLines);
        bodyLines[bodyLines.length - 1] = `${bodyLines[bodyLines.length - 1].replace(/\s+\S*$/, '')}…`;
        totalBlockH = overhead + bodyLines.length * chosen.bodyLH;
      }
    }

    let y = bodyZoneTop + Math.max(0, Math.floor((maxZoneH - totalBlockH) / 2));

    // Title
    ctx.font = `700 ${chosen.titlePx}px ${mono}`;
    ctx.fillStyle = sw.ink;
    ctx.textAlign = 'left';
    titleLines.forEach((line) => {
      ctx.fillText(line, leftX, y);
      y += chosen.titleLH;
    });

    // Divider & Definition Body
    if (bodyLines.length > 0) {
      y += chosen.divGapTop;
      ctx.fillStyle = sw.border;
      ctx.fillRect(leftX, y, contentW, 2.5);
      ctx.fillStyle = sw.accent;
      ctx.fillRect(leftX, y - 0.5, 96, 4);
      y += 4 + chosen.divGapBot;

      ctx.font = `400 ${chosen.bodyPx}px ${mono}`;
      ctx.fillStyle = sw.ink;
      ctx.globalAlpha = 0.92;
      bodyLines.forEach((line) => {
        ctx.fillText(line, leftX, y);
        y += chosen.bodyLH;
      });
      ctx.globalAlpha = 1;
    }

    // Author / Source
    if (srcLines.length > 0) {
      y += chosen.srcGap;
      ctx.font = `italic 600 ${chosen.srcPx}px ${mono}`;
      ctx.fillStyle = sw.muted;
      ctx.textAlign = 'right';
      srcLines.forEach((line) => {
        ctx.fillText(line, rightX, y);
        y += chosen.srcLH;
      });
      ctx.textAlign = 'left';
    }

    // Bottom watermark
    const footerY = cardY + cardH - 76;
    ctx.font = `400 22px ${mono}`;
    ctx.fillStyle = sw.muted;
    ctx.textAlign = 'right';
    ctx.fillText("Lam's Widgets", rightX, footerY);
    ctx.textAlign = 'left';

    const dataUrl = canvas.toDataURL('image/png');
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
    return { dataUrl, blob };
  }

  async function openDefineSharePopup(item) {
    if (!item || !els.shareOverlay || !els.shareCard) return;
    const sw = getDefineSwatch(item.colorKey);
    showToast('Đang tạo thẻ ảnh...');

    try {
      const { dataUrl, blob } = await generateDefineShareCard(item);
      const filename = buildPhotoFileName(item.title || 'definition', 'png');

      els.shareCard.style.background = '#F0EAD6';
      els.shareCard.style.color = sw.ink;
      els.shareCard.innerHTML = `
        <div class="share-preview-frame">
          <img class="share-preview-img" src="${dataUrl}" alt="${escapeHtml(item.title)}" />
        </div>
        <div class="share-actions">
          <button type="button" id="shareCloseBtn" class="share-btn" style="background:${sw.bg};color:${sw.ink};border:1px solid ${sw.border};">đóng</button>
          <button type="button" id="shareSendBtn" class="share-btn" style="background:${sw.accent};color:#FFFFFF;">
            ${ICON_PLANE}
            <span>chia sẻ</span>
          </button>
        </div>
      `;

      document.getElementById('shareCloseBtn')?.addEventListener('click', closeSharePopup);
      document.getElementById('shareSendBtn')?.addEventListener('click', async () => {
        if (blob && typeof File !== 'undefined' && navigator.share && navigator.canShare) {
          try {
            const file = new File([blob], filename, { type: 'image/png' });
            if (navigator.canShare({ files: [file] })) {
              await navigator.share({ files: [file] });
              return;
            }
          } catch (err) {
            if (err && err.name === 'AbortError') return;
          }
        }
        const a = document.createElement('a');
        a.href = dataUrl;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        showToast('Đã lưu ảnh thẻ');
      });

      openFixedLayer(els.shareOverlay);
    } catch {
      showToast('Không tạo được ảnh chia sẻ');
    }
  }

  function buildDefineListCardHtml(item, { expandedId = null, isFullRead = false } = {}) {
    const isExp = expandedId === item.id;
    const isHl = state.defineMeta?.highlightId === item.id;
    const vars = buildDefineCssVars(item.colorKey);
    const bodyText = item.note || '';
    const sourceLine = formatDefineSourceLine(item.source);
    return `
      <div class="define-card ${isExp ? 'is-expanded' : ''} ${isFullRead ? 'is-full-read' : ''}" data-define-id="${escapeHtml(item.id)}" style="${vars}">
        <div class="define-card-head">
          <div class="define-card-title">${escapeHtml(item.title)}</div>
          <div class="define-card-quick-acts">
            <button type="button" class="define-mini-icon-btn" data-define-share="${escapeHtml(item.id)}" aria-label="Chia sẻ ảnh định nghĩa" title="Chia sẻ ảnh">
              ${ICON_SHARE_MINI}
            </button>
            <button type="button" class="define-mini-icon-btn" data-define-copy="${escapeHtml(item.id)}" aria-label="Sao chép định nghĩa" title="Sao chép">
              ${ICON_COPY_MINI}
            </button>
          </div>
        </div>
        ${bodyText ? `<div class="define-card-body">${escapeHtml(bodyText)}</div>` : ''}
        ${sourceLine ? `<div class="define-card-source">${escapeHtml(sourceLine)}</div>` : ''}
        ${isExp ? `
          <div class="define-card-actions">
            ${!isHl ? `
              <div class="define-card-act-left">
                <button type="button" class="define-act-pill" data-define-pin="${escapeHtml(item.id)}">
                  <span>✦</span>
                  <span>${escapeHtml(tr('đưa lên highlight'))}</span>
                </button>
              </div>
            ` : ''}
            <div class="define-card-act-right">
              <button type="button" class="define-act-pill is-icon-only" data-define-edit="${escapeHtml(item.id)}" aria-label="${escapeHtml(tr('sửa'))}">
                ${ICON_PENCIL}
              </button>
              <button type="button" class="define-act-pill is-danger" data-define-del="${escapeHtml(item.id)}">
                ${ICON_TRASH}
                <span>${escapeHtml(tr('xóa'))}</span>
              </button>
            </div>
          </div>
        ` : ''}
      </div>
    `;
  }

  function bindDefineCardEvents(rootEl, { isModal = false } = {}) {
    if (!rootEl) return;

    rootEl.querySelectorAll('.define-card').forEach((card) => {
      card.addEventListener('click', (e) => {
        if (
          e.target.closest('[data-define-pin]') ||
          e.target.closest('[data-define-copy]') ||
          e.target.closest('[data-define-share]') ||
          e.target.closest('[data-define-edit]') ||
          e.target.closest('[data-define-del]')
        ) {
          return;
        }
        const id = card.dataset.defineId;
        if (isModal) {
          state.expandedDefineModalId = state.expandedDefineModalId === id ? null : id;
          renderDefinitionsModalResults();
        } else {
          state.expandedDefineId = state.expandedDefineId === id ? null : id;
          renderDefines();
        }
      });
    });

    rootEl.querySelectorAll('[data-define-pin]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const id = btn.dataset.definePin;
        if (!state.defineItems.some((x) => x.id === id)) return;
        state.defineMeta = { highlightId: id, rotatedAt: Date.now() };
        state.justShuffledDefineHl = true;
        saveDefineMeta();
        renderDefines();
        if (isModal) renderDefinitionsModalResults();
        showToast('Đã đưa lên highlight');
      });
    });

    rootEl.querySelectorAll('[data-define-copy]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const item = state.defineItems.find((x) => x.id === btn.dataset.defineCopy);
        if (item) copyDefineItem(item);
      });
    });

    rootEl.querySelectorAll('[data-define-share]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const item = state.defineItems.find((x) => x.id === btn.dataset.defineShare);
        if (item) openDefineSharePopup(item);
      });
    });

    rootEl.querySelectorAll('[data-define-edit]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const item = state.defineItems.find((x) => x.id === btn.dataset.defineEdit);
        if (item) openSheet('define-form', item);
      });
    });

    rootEl.querySelectorAll('[data-define-del]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const delId = btn.dataset.defineDel;
        state.defineItems = state.defineItems.filter((x) => x.id !== delId);
        if (state.expandedDefineId === delId) state.expandedDefineId = null;
        if (state.expandedDefineModalId === delId) state.expandedDefineModalId = null;
        saveDefineItems();
        ensureDefinitionHighlight(false);
        renderDefines();
        if (isModal) renderDefinitionsModalResults();
        showToast('Đã xóa định nghĩa');
      });
    });
  }

  function renderDefines() {
    if (!els.defineStage) return;
    const all = state.defineItems || [];
    ensureDefinitionHighlight(false);

    const addBtnHtml = `
      <div class="define-add-wrap">
        <button id="btnAddDefine" type="button" class="tactile-circle-btn is-define-circle" aria-label="Thêm định nghĩa">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round">
            <path d="M12 5v14M5 12h14" />
          </svg>
        </button>
      </div>
    `;

    if (all.length === 0) {
      els.defineStage.innerHTML = `
        <div class="define-empty">
          <div class="define-empty-title">${escapeHtml(tr('chưa có định nghĩa nào'))}</div>
          <div class="define-empty-sub">${escapeHtml(tr('bấm dấu + để viết và lưu lại định nghĩa đầu tiên của bạn'))}</div>
        </div>
        ${addBtnHtml}
      `;
      document.getElementById('btnAddDefine')?.addEventListener('click', () => {
        openSheet('define-form', null);
      });
      if (CARDS[state.activeCard]?.id === 'define') updateBottomStamp();
      return;
    }

    const prevListEl = els.defineStage.querySelector('#defineList');
    const prevScrollTop = prevListEl ? prevListEl.scrollTop : 0;

    const hlItem = all.find((x) => x.id === state.defineMeta?.highlightId) || all[0];
    const hlVars = buildDefineCssVars(hlItem.colorKey);
    const hlSourceLine = formatDefineSourceLine(hlItem.source);
    const shouldAnimateHl = Boolean(state.justShuffledDefineHl);
    state.justShuffledDefineHl = false;
    if (state.expandedDefineHlId && state.expandedDefineHlId !== hlItem.id) {
      state.expandedDefineHlId = null;
    }
    const isHlExpanded = state.expandedDefineHlId === hlItem.id;

    const sortedList = sortDefineList(all, state.defineSortBy);
    const sortLabel = state.defineSortBy === 'az' ? tr('A → Z') : tr('mới nhất');

    els.defineStage.innerHTML = `
      <section class="define-hl-section" aria-label="${escapeHtml(tr('maybe u’ll need to hear this again'))}">
        <div class="define-hl-area-title">${escapeHtml(tr('maybe u’ll need to hear this again'))}</div>
        <div id="defineHlCard" class="define-hl-card ${shouldAnimateHl ? 'is-shuffling' : ''} ${isHlExpanded ? 'is-expanded' : ''}" style="${hlVars}">
          <div class="define-hl-top">
            <div class="define-hl-title">${escapeHtml(hlItem.title)}</div>
            <div class="define-hl-actions">
              <button type="button" id="btnShareDefineHl" class="define-hl-icon-btn" aria-label="Chia sẻ ảnh định nghĩa" title="Chia sẻ ảnh">
                ${ICON_SHARE_MINI}
              </button>
              <button type="button" id="btnCopyDefineHl" class="define-hl-icon-btn" aria-label="Sao chép định nghĩa" title="Sao chép">
                ${ICON_COPY_MINI}
              </button>
              ${all.length > 1 ? `
                <button type="button" id="btnShuffleDefineHl" class="define-hl-icon-btn" aria-label="Randomize định nghĩa ngay" title="Randomize định nghĩa ngay">
                  ${ICON_SHUFFLE_MINI}
                </button>
              ` : ''}
            </div>
          </div>
          ${hlItem.note ? `
            <div class="define-hl-divider"></div>
            <div id="defineHlBody" class="define-hl-body">${escapeHtml(hlItem.note)}</div>
          ` : ''}
          ${hlSourceLine ? `<div class="define-hl-source">${escapeHtml(hlSourceLine)}</div>` : ''}
        </div>
      </section>

      <div class="define-section-sep" aria-hidden="true"></div>

      <div class="define-toolbar">
        <span class="define-count-lbl">${escapeHtml(tr(`${all.length} định nghĩa`))}</span>
        <div class="define-tool-btns">
          <button type="button" id="btnDefineSortToggle" class="define-tool-pill">
            <span>⇅</span>
            <span>${escapeHtml(sortLabel)}</span>
          </button>
        </div>
      </div>

      <div id="defineList" class="define-list">
        ${sortedList.map((item) => buildDefineListCardHtml(item, { expandedId: state.expandedDefineId, isFullRead: false })).join('')}
      </div>

      ${addBtnHtml}
    `;

    document.getElementById('btnAddDefine')?.addEventListener('click', () => {
      openSheet('define-form', null);
    });

    const hlCardEl = document.getElementById('defineHlCard');
    const hlBodyEl = document.getElementById('defineHlBody');
    if (hlCardEl && hlBodyEl) {
      requestAnimationFrame(() => {
        if (!isHlExpanded && hlBodyEl.scrollHeight > hlBodyEl.clientHeight + 2) {
          hlBodyEl.classList.add('is-clamped');
          hlCardEl.classList.add('is-expandable');
        }
      });
      hlCardEl.addEventListener('click', (e) => {
        if (e.target.closest('.define-hl-icon-btn')) return;
        if (!isHlExpanded && !hlBodyEl.classList.contains('is-clamped')) return;
        state.expandedDefineHlId = isHlExpanded ? null : hlItem.id;
        renderDefines();
      });
    }

    const nextListEl = els.defineStage.querySelector('#defineList');
    if (nextListEl) {
      if (prevScrollTop > 0) nextListEl.scrollTop = prevScrollTop;
      nextListEl.addEventListener('scroll', updateDefineOverflowMask, { passive: true });
      bindDefineCardEvents(nextListEl, { isModal: false });
    }

    document.getElementById('btnCopyDefineHl')?.addEventListener('click', (e) => {
      e.stopPropagation();
      copyDefineItem(hlItem);
    });

    document.getElementById('btnShareDefineHl')?.addEventListener('click', (e) => {
      e.stopPropagation();
      openDefineSharePopup(hlItem);
    });

    document.getElementById('btnShuffleDefineHl')?.addEventListener('click', (e) => {
      e.stopPropagation();
      if (ensureDefinitionHighlight(true)) {
        state.justShuffledDefineHl = true;
        if (navigator.vibrate) navigator.vibrate(10);
        renderDefines();
        showToast('Đã đổi định nghĩa highlight');
      }
    });

    document.getElementById('btnDefineSortToggle')?.addEventListener('click', () => {
      state.defineSortBy = state.defineSortBy === 'az' ? 'recent' : 'az';
      renderDefines();
    });

    if (CARDS[state.activeCard]?.id === 'define') updateBottomStamp();
    requestAnimationFrame(updateDefineOverflowMask);
  }

  function renderDefineFormSheet(existing = null) {
    const recentColors = (state.defineItems || []).slice(0, 3).map((x) => x.colorKey);
    let draftColorKey = existing?.colorKey || pickRandomDefineColorKey(recentColors);

    els.sheetBody.innerHTML = `
      <div id="defineFormRoot" style="${buildDefineCssVars(draftColorKey)}">
        <div class="define-form-top">
          <div class="define-color-anchor">
            <button type="button" id="btnDefinePickRandomColor" class="define-color-chip">
              <span class="define-color-dot"></span>
              <span>${escapeHtml(tr('đổi màu'))}</span>
            </button>
            <div id="defineColorPickerPop" class="define-color-picker-pop" aria-hidden="true">
              <div class="define-color-picker-grid">
                ${DEFINE_PALETTE.map((sw) => `
                  <div class="define-swatch-ball ${sw.key === draftColorKey ? 'is-selected' : ''}" data-def-swatch="${sw.key}" style="background:${sw.bg};border-color:${sw.accent};"></div>
                `).join('')}
              </div>
            </div>
          </div>
        </div>
        <div class="define-form-fields">
          <textarea id="defineTitleInput" class="field-define-title is-autogrow" rows="1" placeholder="${escapeHtml(tr('tên định nghĩa...'))}">${escapeHtml(existing?.title || '')}</textarea>
          <textarea id="defineNoteInput" class="field-define-note is-autogrow" placeholder="${escapeHtml(tr('diễn giải...'))}">${escapeHtml(existing?.note || '')}</textarea>
          <textarea id="defineSourceInput" class="field-define-source is-autogrow" rows="1" placeholder="${escapeHtml(tr('nguồn/tác giả'))}">${escapeHtml(existing?.source || '')}</textarea>
        </div>
        <div class="sheet-actions">
          <button type="button" id="cancelDefineBtn" class="btn-icon-cancel is-define-cancel" aria-label="Hủy">${ICON_CLOSE}</button>
          <button type="button" id="saveDefineBtn" class="btn-icon-save is-define-save" aria-label="Lưu định nghĩa">${existing ? buildMorphSaveIconHtml(false) : ICON_PLUS}</button>
        </div>
      </div>
    `;

    const formRoot = document.getElementById('defineFormRoot');
    const titleInp = document.getElementById('defineTitleInput');
    const noteInp = document.getElementById('defineNoteInput');
    const sourceInp = document.getElementById('defineSourceInput');
    const saveBtnEl = document.getElementById('saveDefineBtn');
    const colorBtn = document.getElementById('btnDefinePickRandomColor');
    const colorPop = document.getElementById('defineColorPickerPop');
    const swatchEls = colorPop ? Array.from(colorPop.querySelectorAll('[data-def-swatch]')) : [];

    const origState = existing ? {
      title: (existing.title || '').trim(),
      note: (existing.note || '').trim(),
      source: (existing.source || '').trim(),
      colorKey: existing.colorKey
    } : null;

    const syncDirty = () => {
      if (!origState || !saveBtnEl) return;
      const isDirty = (
        (titleInp?.value || '').trim() !== origState.title ||
        (noteInp?.value || '').trim() !== origState.note ||
        (sourceInp?.value || '').trim() !== origState.source ||
        draftColorKey !== origState.colorKey
      );
      setMorphSaveChecked(saveBtnEl, isDirty);
    };

    const applyDraftColor = (nextKey, hoveredKey = null) => {
      draftColorKey = nextKey;
      if (formRoot) formRoot.setAttribute('style', buildDefineCssVars(draftColorKey));
      swatchEls.forEach((el) => {
        const k = el.dataset.defSwatch;
        el.classList.toggle('is-selected', k === draftColorKey);
        el.classList.toggle('is-hovered', Boolean(hoveredKey) && k === hoveredKey);
      });
      syncDirty();
    };

    titleInp?.addEventListener('input', syncDirty);
    noteInp?.addEventListener('input', syncDirty);
    sourceInp?.addEventListener('input', syncDirty);

    // Hold-and-Drag Color Picker on "đổi màu" button (Quick tap = random color; Hold + Drag = glide & pick exact swatch!)
    if (colorBtn && colorPop) {
      let holdTimer = 0;
      let isHolding = false;
      let isActivePointer = false;
      let hoveredKey = null;
      let suppressNextClick = false;
      let startX = 0;
      let startY = 0;

      const clearHoldTimer = () => {
        if (holdTimer) {
          clearTimeout(holdTimer);
          holdTimer = 0;
        }
      };

      const closePickerPop = () => {
        clearHoldTimer();
        isHolding = false;
        isActivePointer = false;
        hoveredKey = null;
        colorBtn.classList.remove('is-holding');
        colorPop.classList.remove('is-open');
        colorPop.setAttribute('aria-hidden', 'true');
        swatchEls.forEach((el) => el.classList.remove('is-hovered'));
      };

      const openPickerPop = () => {
        isHolding = true;
        hoveredKey = draftColorKey;
        colorBtn.classList.add('is-holding');
        colorPop.classList.add('is-open');
        colorPop.setAttribute('aria-hidden', 'false');
        swatchEls.forEach((el) => {
          const k = el.dataset.defSwatch;
          el.classList.toggle('is-selected', k === draftColorKey);
          el.classList.toggle('is-hovered', k === draftColorKey);
        });
        if (navigator.vibrate) navigator.vibrate(12);
      };

      const updateSwatchFromPoint = (clientX, clientY) => {
        if (!isHolding) return;
        let bestKey = null;
        let bestDist = Infinity;
        swatchEls.forEach((el) => {
          const r = el.getBoundingClientRect();
          const cx = r.left + r.width / 2;
          const cy = r.top + r.height / 2;
          const d = Math.hypot(clientX - cx, clientY - cy);
          if (d < bestDist && d <= 44) {
            bestDist = d;
            bestKey = el.dataset.defSwatch;
          }
        });
        if (bestKey && bestKey !== hoveredKey) {
          hoveredKey = bestKey;
          applyDraftColor(bestKey, bestKey);
          if (navigator.vibrate) navigator.vibrate(6);
        }
      };

      const beginPress = (clientX, clientY) => {
        clearHoldTimer();
        isActivePointer = true;
        isHolding = false;
        startX = clientX;
        startY = clientY;
        holdTimer = setTimeout(() => {
          if (isActivePointer) openPickerPop();
        }, 210);
      };

      const handleMove = (clientX, clientY, ev) => {
        if (!isActivePointer) return;
        if (!isHolding) {
          if (Math.hypot(clientX - startX, clientY - startY) > 10) {
            clearHoldTimer();
            openPickerPop();
          } else {
            return;
          }
        }
        if (ev && ev.cancelable) ev.preventDefault();
        updateSwatchFromPoint(clientX, clientY);
      };

      const handleRelease = (isCancel = false) => {
        if (!isActivePointer) return;
        const wasHolding = isHolding;
        const chosen = hoveredKey;
        closePickerPop();
        if (wasHolding) {
          suppressNextClick = true;
          setTimeout(() => { suppressNextClick = false; }, 320);
          if (!isCancel && chosen) {
            applyDraftColor(chosen, null);
          }
        }
      };

      const onTouchMoveWin = (e) => {
        if (!isActivePointer || e.touches.length !== 1) return;
        handleMove(e.touches[0].clientX, e.touches[0].clientY, e);
      };
      const onTouchEndWin = () => handleRelease(false);
      const onTouchCancelWin = () => handleRelease(true);
      const onMouseMoveWin = (e) => handleMove(e.clientX, e.clientY, e);
      const onMouseUpWin = () => handleRelease(false);

      colorBtn.addEventListener('touchstart', (e) => {
        if (e.touches.length !== 1) return;
        beginPress(e.touches[0].clientX, e.touches[0].clientY);
      }, { passive: true });
      colorBtn.addEventListener('mousedown', (e) => {
        if (e.button !== 0) return;
        beginPress(e.clientX, e.clientY);
      });
      colorBtn.addEventListener('contextmenu', (e) => e.preventDefault());
      colorBtn.addEventListener('click', (e) => {
        if (suppressNextClick) {
          e.preventDefault();
          return;
        }
        applyDraftColor(pickRandomDefineColorKey([draftColorKey]), null);
      });

      window.addEventListener('touchmove', onTouchMoveWin, { passive: false });
      window.addEventListener('touchend', onTouchEndWin, { passive: true });
      window.addEventListener('touchcancel', onTouchCancelWin, { passive: true });
      window.addEventListener('mousemove', onMouseMoveWin);
      window.addEventListener('mouseup', onMouseUpWin);

      activeSheetCleanup = () => {
        closePickerPop();
        window.removeEventListener('touchmove', onTouchMoveWin);
        window.removeEventListener('touchend', onTouchEndWin);
        window.removeEventListener('touchcancel', onTouchCancelWin);
        window.removeEventListener('mousemove', onMouseMoveWin);
        window.removeEventListener('mouseup', onMouseUpWin);
      };
    }

    const commitSave = () => {
      const title = (titleInp?.value || '').trim();
      const note = (noteInp?.value || '').trim();
      const source = (sourceInp?.value || '').trim();
      if (!title) {
        titleInp?.focus();
        return;
      }

      if (existing) {
        existing.title = title;
        existing.note = note;
        existing.source = source;
        existing.colorKey = draftColorKey;
        existing.updatedAt = new Date().toISOString();
      } else {
        const created = {
          id: `df_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          title,
          note,
          source,
          colorKey: draftColorKey,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        };
        state.defineItems.unshift(created);
        if ((state.defineItems || []).length === 1) {
          state.defineMeta = { highlightId: created.id, rotatedAt: Date.now() };
          saveDefineMeta();
        }
      }

      saveDefineItems();
      ensureDefinitionHighlight(false);
      closeSheet();
      renderDefines();
      if (els.modalView.classList.contains('is-open') && state.activeModalType === 'define-collections') {
        renderDefinitionsModalResults();
      }
      showToast(existing ? 'Đã cập nhật định nghĩa' : 'Đã lưu định nghĩa');
    };

    document.getElementById('cancelDefineBtn')?.addEventListener('click', closeSheet);
    saveBtnEl?.addEventListener('click', commitSave);
    titleInp?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        noteInp?.focus();
      }
    });

    const isTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    if (!isTouch) setTimeout(() => titleInp?.focus({ preventScroll: true }), 140);
  }

  function renderDefineMenuSheet() {
    const cnt = (state.defineItems || []).length;
    els.sheetBody.innerHTML = `
      <div class="menu-list">
        <button type="button" id="defineMenuSynthesis" class="menu-item is-define-menu">
          <span class="menu-item-name">${escapeHtml(tr('Tổng hợp định nghĩa'))}</span>
          <span class="menu-item-desc">${escapeHtml(tr(`${cnt} định nghĩa`))}</span>
        </button>
        ${cnt > 1 ? `
          <button type="button" id="defineMenuShuffle" class="menu-item is-define-menu">
            <span class="menu-item-name">${escapeHtml(tr('Randomize highlight ngay'))}</span>
            <span class="menu-item-desc">${escapeHtml(tr('tự động đổi ngẫu nhiên mỗi 1 tiếng'))}</span>
          </button>
        ` : ''}
      </div>
    `;

    document.getElementById('defineMenuSynthesis')?.addEventListener('click', () => {
      closeSheet();
      openDefinitionsModal();
    });

    document.getElementById('defineMenuShuffle')?.addEventListener('click', () => {
      closeSheet();
      if (ensureDefinitionHighlight(true)) {
        state.justShuffledDefineHl = true;
        renderDefines();
        showToast('Đã đổi định nghĩa highlight');
      }
    });
  }

  function renderDefinitionsModalResults() {
    const resultsEl = document.getElementById('defineModalResults');
    if (!resultsEl) return;
    const all = state.defineItems || [];

    if (all.length === 0) {
      resultsEl.innerHTML = `<div class="stats-empty">${escapeHtml(tr('chưa có định nghĩa nào'))}</div>`;
      return;
    }

    const q = normalizeSearchText(state.defineSearchQuery);
    const filtered = q
      ? all.filter((it) => (
          normalizeSearchText(it.title).includes(q) ||
          normalizeSearchText(it.note).includes(q) ||
          normalizeSearchText(it.source).includes(q)
        ))
      : all;

    const controlsHtml = `
      <div class="define-modal-controls">
        <div class="define-modal-tabs">
          <button type="button" class="define-modal-tab ${state.defineModalGroupBy === 'az' ? 'is-active' : ''}" data-def-mgroup="az">${escapeHtml(tr('A → Z'))}</button>
          <button type="button" class="define-modal-tab ${state.defineModalGroupBy === 'recent' ? 'is-active' : ''}" data-def-mgroup="recent">${escapeHtml(tr('mới nhất'))}</button>
        </div>
        <button type="button" id="btnDefineToggleFullRead" class="define-modal-tab ${state.defineModalFullRead ? 'is-active' : ''}">
          ${escapeHtml(tr(state.defineModalFullRead ? 'đọc toàn bộ' : 'thu gọn'))}
        </button>
      </div>
    `;

    if (filtered.length === 0) {
      resultsEl.innerHTML = `${controlsHtml}<div class="stats-empty">${escapeHtml(tr('không tìm thấy định nghĩa phù hợp'))}</div>`;
    } else if (state.defineModalGroupBy === 'az') {
      const sorted = sortDefineList(filtered, 'az');
      const groups = new Map();
      sorted.forEach((it) => {
        const letter = getDefineAlphaKey(it.title);
        if (!groups.has(letter)) groups.set(letter, []);
        groups.get(letter).push(it);
      });
      const letters = Array.from(groups.keys());
      const jumpBarHtml = letters.length > 1 ? `
        <div class="define-alpha-jump">
          ${letters.map((ltr) => `<button type="button" class="define-alpha-chip" data-def-jump="${escapeHtml(ltr)}">${escapeHtml(ltr)}</button>`).join('')}
        </div>
      ` : '';

      const sectionsHtml = Array.from(groups.entries()).map(([ltr, list]) => `
        <section class="define-alpha-sec" data-def-sec="${escapeHtml(ltr)}">
          <div class="define-alpha-head">
            <span class="define-alpha-letter">${escapeHtml(ltr)}</span>
            <span class="define-alpha-count">${list.length}</span>
            <span class="define-alpha-line"></span>
          </div>
          ${list.map((item) => buildDefineListCardHtml(item, {
            expandedId: state.expandedDefineModalId,
            isFullRead: state.defineModalFullRead
          })).join('')}
        </section>
      `).join('');

      resultsEl.innerHTML = `${controlsHtml}${jumpBarHtml}<div class="define-modal-sections">${sectionsHtml}</div>`;
    } else {
      const sorted = sortDefineList(filtered, 'recent');
      resultsEl.innerHTML = `
        ${controlsHtml}
        <div class="define-modal-sections">
          <div class="define-alpha-sec">
            ${sorted.map((item) => buildDefineListCardHtml(item, {
              expandedId: state.expandedDefineModalId,
              isFullRead: state.defineModalFullRead
            })).join('')}
          </div>
        </div>
      `;
    }

    resultsEl.querySelectorAll('[data-def-mgroup]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.defineModalGroupBy = btn.dataset.defMgroup === 'recent' ? 'recent' : 'az';
        renderDefinitionsModalResults();
      });
    });

    document.getElementById('btnDefineToggleFullRead')?.addEventListener('click', () => {
      state.defineModalFullRead = !state.defineModalFullRead;
      renderDefinitionsModalResults();
    });

    resultsEl.querySelectorAll('[data-def-jump]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const targetSec = resultsEl.querySelector(`[data-def-sec="${CSS.escape(btn.dataset.defJump)}"]`);
        if (targetSec && els.modalBody) {
          const bodyRect = els.modalBody.getBoundingClientRect();
          const secRect = targetSec.getBoundingClientRect();
          smoothScrollContainerTo(els.modalBody, els.modalBody.scrollTop + (secRect.top - bodyRect.top) - 10, 220);
        }
      });
    });

    bindDefineCardEvents(resultsEl, { isModal: true });
  }

  function openDefinitionsModal() {
    const wasSame = els.modalView.classList.contains('is-open') && state.activeModalType === 'define-collections';
    if (!wasSame) {
      state.isDefineSearchOpen = false;
      state.defineSearchQuery = '';
      state.expandedDefineModalId = null;
    }
    state.activeModalType = 'define-collections';

    els.modalBody.innerHTML = `
      <div id="colSearchBar" class="col-search-bar ${state.isDefineSearchOpen ? '' : 'is-hidden'}">
        <div class="col-search-input-wrap" style="background:var(--chip-define);color:var(--ink-define);">
          ${ICON_SEARCH}
          <input id="colSearchInput" class="col-search-input" type="search" placeholder="${escapeHtml(tr('tìm tên hoặc diễn giải định nghĩa...'))}" value="${escapeHtml(state.defineSearchQuery)}" autocomplete="off" />
          <button type="button" id="colSearchClear" class="col-search-clear ${state.defineSearchQuery ? '' : 'is-hidden'}" aria-label="Xóa từ khóa">×</button>
        </div>
      </div>
      <div id="defineModalResults"></div>
    `;

    const searchInput = document.getElementById('colSearchInput');
    const clearBtn = document.getElementById('colSearchClear');

    searchInput?.addEventListener('input', () => {
      state.defineSearchQuery = searchInput.value;
      clearBtn?.classList.toggle('is-hidden', !state.defineSearchQuery);
      renderDefinitionsModalResults();
    });

    clearBtn?.addEventListener('click', () => {
      state.defineSearchQuery = '';
      if (searchInput) searchInput.value = '';
      clearBtn.classList.add('is-hidden');
      renderDefinitionsModalResults();
      searchInput?.focus();
    });

    renderDefinitionsModalResults();
    showModal('Tổng hợp định nghĩa', 'define', { showDefineTools: true, preserveScroll: wasSame });
  }

  /* ==================== DECK & CARD ARCHITECTURE ENGINE (V87) ==================== */
  function getDeckById(deckId) {
    if (!deckId) return null;
    return (state.userDecks || []).find((d) => d.id === deckId)
      || RECOMMEND_DECKS.find((d) => d.id === deckId)
      || null;
  }

  function getCurrentActiveDeck() {
    return getDeckById(state.activeDeckId) || (state.userDecks || [])[0] || buildDefaultOriginalDeck();
  }

  function formatDeckCountLabel(count) {
    const n = Number(count) || 0;
    const lang = state?.lang || 'bi';
    if (lang === 'vi') return `${n} thẻ`;
    if (lang === 'zh') return `${n} 张卡片`;
    return `${n} ${n === 1 ? 'card' : 'cards'}`;
  }

  function getDeckSubtitleText(deck) {
    if (!deck) return '';
    if (deck.subtitle && typeof deck.subtitle === 'object') {
      const lang = state?.lang || 'bi';
      return deck.subtitle[lang] || deck.subtitle.bi || deck.subtitle.en || '';
    }
    if (deck.isOriginal) {
      const lang = state?.lang || 'bi';
      if (lang === 'vi') return 'Bộ thẻ nguyên bản đầy đủ';
      if (lang === 'zh') return '完整原版合集';
      return 'Complete original collection';
    }
    return formatDeckCountLabel((deck.cardIds || []).length);
  }

  function getDeckDescriptionText(deck) {
    if (!deck) return '';
    const lang = state?.lang || 'bi';
    if (deck.description && typeof deck.description === 'object') {
      return deck.description[lang] || deck.description.bi || deck.description.en || '';
    }
    if (deck.isOriginal) {
      if (lang === 'en') {
        return "The complete original 12-card Lam's Widgets collection — everything for daily planning, budgeting, personal archives, and mindful moments in one place.";
      }
      if (lang === 'zh') {
        return "包含 Lam's Widgets 全部 12 张原版卡片，覆盖日程、收支、美食影音收藏与心灵记录。";
      }
      return "Trọn bộ 12 thẻ nguyên bản của Lam's Widgets — đầy đủ từ quản lý việc làm, thu chi, bộ sưu tập cá nhân đến chăm sóc tâm hồn trong một không gian duy nhất.";
    }
    const labels = sanitizeDeckCardIds(deck.cardIds).map((cid) => getCardLabel(cid) || cid);
    if (lang === 'en') {
      return `Custom Deck curated with ${labels.join(', ')}. Switching Decks never affects your saved Card data.`;
    }
    if (lang === 'zh') {
      return `自定义卡组，包含：${labels.join('、')}。切换卡组不会影响卡片中的任何数据。`;
    }
    return `Bộ thẻ cá nhân gồm ${labels.join(', ')} — được sắp xếp riêng theo nhịp sinh hoạt của bạn.`;
  }

  function rebuildActiveCards({ preferCardId = null } = {}) {
    const prevCardId = preferCardId || CARDS[state.activeCard]?.id || null;
    if (state.trialCardId && CARD_REGISTRY.has(state.trialCardId)) {
      CARDS = [CARD_REGISTRY.get(state.trialCardId)];
      state.activeCard = 0;
    } else {
      const deck = getCurrentActiveDeck();
      const resolved = sanitizeDeckCardIds(deck.cardIds)
        .map((id) => CARD_REGISTRY.get(id))
        .filter(Boolean);
      CARDS = resolved.length > 0 ? resolved : [...ALL_CARDS];
      const nextIdx = prevCardId ? CARDS.findIndex((c) => c.id === prevCardId) : 0;
      state.activeCard = nextIdx !== -1 ? nextIdx : 0;
    }
    if (els.btnTrialAddToDeck) {
      els.btnTrialAddToDeck.classList.toggle('is-hidden', !state.trialCardId);
      els.btnTrialAddToDeck.textContent = tr('+ add to deck');
    }
    const activeIdsSet = new Set(CARDS.map((c) => c.id));
    ALL_CARDS.forEach((card) => {
      const pane = document.getElementById(card.elId);
      if (!pane) return;
      pane.classList.toggle('is-off-deck', !activeIdsSet.has(card.id));
    });
    renderDots();
    updateBottomStamp();
  }

  function activateDeckAndOpenStage(deckId, startCardId = null) {
    const deck = getDeckById(deckId);
    if (!deck) return;
    state.trialCardId = null;
    state.activeDeckId = deck.id;
    saveActiveDeckId();
    rebuildActiveCards({ preferCardId: startCardId || deck.cardIds[0] });
    closeDeckSubViewAll(true);
    closeSheet();
    closeOverview(state.activeCard);
  }

  function openTrialStageForCard(cardId) {
    const def = getCardDef(cardId);
    if (!def) return;
    state.trialCardId = cardId;
    rebuildActiveCards({ preferCardId: cardId });
    closeDeckSubViewAll(true);
    closeSheet();
    closeOverview(0);
  }

  function getVinylGrooveSvg(skin) {
    return `
      <svg class="vinyl-disc-motif" viewBox="0 0 120 120" aria-hidden="true">
        <circle cx="60" cy="60" r="56" fill="${skin.disc}" opacity="0.14"/>
        <circle cx="60" cy="60" r="46" fill="none" stroke="${skin.ink}" stroke-width="0.9" opacity="0.16"/>
        <circle cx="60" cy="60" r="36" fill="none" stroke="${skin.ink}" stroke-width="0.8" opacity="0.13"/>
        <circle cx="60" cy="60" r="26" fill="none" stroke="${skin.ink}" stroke-width="0.8" opacity="0.13"/>
        <circle cx="60" cy="60" r="16" fill="${skin.discInner}" opacity="0.88"/>
        <circle cx="60" cy="60" r="4.2" fill="${skin.bg}"/>
      </svg>
    `;
  }

  function buildVinylCoverHtml(deck, { size = 'md', isActive = false, catalogTag = '' } = {}) {
    const skin = resolveDeckStyle(deck);
    const ids = sanitizeDeckCardIds(deck?.cardIds || []);
    const dotsHtml = ids.slice(0, 7).map((cid) => {
      const c = getCardDef(cid);
      if (!c) return '';
      return `<span class="vinyl-card-dot" style="background:${c.themeColor};border-color:${skin.border};"></span>`;
    }).join('') + (ids.length > 7 ? `<span class="vinyl-card-dot-more" style="color:${skin.muted};">+${ids.length - 7}</span>` : '');

    const topTag = catalogTag || (deck?.isRecommend ? 'REC' : (deck?.isOriginal ? 'ORIG' : 'DECK'));
    const styleVars = `--vk-bg:${skin.bg};--vk-surface:${skin.surface};--vk-ink:${skin.ink};--vk-muted:${skin.muted};--vk-accent:${skin.accent};--vk-accent2:${skin.accent2 || skin.accent};--vk-border:${skin.border};--vk-title-font:${skin.fontDef.css};--vk-title-weight:${skin.fontDef.weight};`;
    const isSwatch = size === 'swatch';

    let artHtml = '';
    if (skin.layout === 'obi') {
      artHtml = `
        <div class="vinyl-obi-strip" aria-hidden="true">
          <span class="vinyl-obi-vert">LP · 33RPM</span>
          <span class="vinyl-obi-num">${pad2(ids.length)}</span>
        </div>
        <div class="vinyl-obi-rule" aria-hidden="true"></div>
      `;
    } else if (skin.layout === 'swiss') {
      artHtml = `
        <div class="vinyl-swiss-lines" aria-hidden="true">
          <span class="vinyl-swiss-h1"></span>
          <span class="vinyl-swiss-v1"></span>
          <span class="vinyl-swiss-block"></span>
          <span class="vinyl-swiss-arc"></span>
        </div>
      `;
    } else if (skin.layout === 'bauhaus') {
      artHtml = `
        <svg class="vinyl-bauhaus-svg" viewBox="0 0 120 120" preserveAspectRatio="none" aria-hidden="true">
          <path d="M 120 0 L 120 74 A 56 56 0 0 1 64 18 L 64 0 Z" fill="${skin.accent}" opacity="0.92"/>
          <circle cx="88" cy="64" r="24" fill="${skin.accent2 || '#D99A2E'}" opacity="0.92"/>
          <path d="M 0 92 L 54 92" stroke="${skin.ink}" stroke-width="1.2" opacity="0.22"/>
        </svg>
      `;
    } else if (skin.layout === 'kraft') {
      artHtml = `
        <div class="vinyl-kraft-frame-outer" aria-hidden="true"></div>
        <div class="vinyl-kraft-frame-inner" aria-hidden="true"></div>
        <div class="vinyl-kraft-seal" aria-hidden="true">✦</div>
      `;
    } else if (skin.layout === 'diagonal') {
      artHtml = `
        <svg class="vinyl-diagonal-svg" viewBox="0 0 120 120" preserveAspectRatio="none" aria-hidden="true">
          <polygon points="44,0 120,0 120,120 90,120" fill="${skin.accent}" opacity="0.18"/>
          <line x1="44" y1="0" x2="90" y2="120" stroke="${skin.accent}" stroke-width="1.6" opacity="0.62"/>
        </svg>
      `;
    } else {
      artHtml = `
        <div class="vinyl-spine" aria-hidden="true"></div>
        ${skin.layout === 'stripe' ? `<div class="vinyl-stripe-band" aria-hidden="true"></div>` : ''}
        ${skin.layout === 'framed' ? `<div class="vinyl-inner-frame" aria-hidden="true"></div>` : ''}
      `;
    }

    return `
      <div class="vinyl-cover is-size-${size} is-layout-${skin.layout} is-font-${skin.fontId} ${isActive ? 'is-active-cover' : ''}" style="${styleVars}">
        ${artHtml}
        ${isSwatch ? '' : `
          <div class="vinyl-cover-top">
            <span class="vinyl-cat-tag">${escapeHtml(topTag)}</span>
            <span class="vinyl-count-pill">${ids.length}</span>
          </div>
          <div class="vinyl-cover-bottom">
            <div class="vinyl-cover-title">${escapeHtml(deck?.name || 'Deck')}</div>
            <div class="vinyl-dots-row">${dotsHtml}</div>
          </div>
        `}
      </div>
    `;
  }

  function buildCardTile4x5Html(card, { dataAttr = 'data-preview-card' } = {}) {
    if (!card) return '';
    return `
      <button type="button" class="card-tile-45-item" ${dataAttr}="${escapeHtml(card.id)}">
        <span class="card-tile-45-face" style="background:${card.themeColor};color:${card.ink};">
          <span class="card-tile-45-title">${escapeHtml(getCardLabel(card.id))}</span>
        </span>
      </button>
    `;
  }

  function getFilteredDecksForSearch(qNorm) {
    const allDecks = [...(state.userDecks || []), ...RECOMMEND_DECKS];
    if (!qNorm) return allDecks;
    return allDecks.filter((deck) => {
      const cardNames = (deck.cardIds || []).map((cid) => {
        const c = getCardDef(cid);
        const i18n = CARD_TITLES_I18N[cid] || {};
        return [cid, c?.label, i18n.bi, i18n.vi, i18n.en, ...(c?.keywords || [])].filter(Boolean).join(' ');
      }).join(' ');
      const sub = deck.subtitle ? `${deck.subtitle.bi || ''} ${deck.subtitle.vi || ''} ${deck.subtitle.en || ''}` : '';
      const pool = `${deck.name} ${sub} ${cardNames}`;
      return normalizeSearchText(pool).includes(qNorm);
    });
  }

  function renderDeckHub() {
    if (!els.deckHubRoot) return;
    const qRaw = (state.overviewSearchQuery || '').trim();
    const qNorm = normalizeSearchText(qRaw);

    if (qNorm) {
      const matchedDecks = getFilteredDecksForSearch(qNorm);
      const matchedCards = getFilteredOverviewCards();

      if (matchedDecks.length === 0 && matchedCards.length === 0) {
        els.deckHubRoot.innerHTML = `
          <div class="hub-search-empty">${escapeHtml(tr('không tìm thấy Deck hoặc Card phù hợp'))}</div>
        `;
        return;
      }

      els.deckHubRoot.innerHTML = `
        <div class="hub-search-results">
          ${matchedDecks.length > 0 ? `
            <section class="hub-sec">
              <div class="hub-sec-head">
                <span class="hub-sec-title">Decks</span>
                <span class="hub-sec-meta">${matchedDecks.length}</span>
              </div>
              <div class="hub-hscroll">
                ${matchedDecks.map((d) => `
                  <button type="button" class="hub-deck-btn" data-open-deck="${escapeHtml(d.id)}">
                    ${buildVinylCoverHtml(d, { size: 'sm', isActive: d.id === state.activeDeckId })}
                    <span class="hub-deck-caption">${escapeHtml(d.name)}</span>
                  </button>
                `).join('')}
              </div>
            </section>
          ` : ''}
          ${matchedCards.length > 0 ? `
            <section class="hub-sec">
              <div class="hub-sec-head">
                <span class="hub-sec-title">Cards</span>
                <span class="hub-sec-meta">${matchedCards.length}</span>
              </div>
              <div class="cards-grid-45">
                ${matchedCards.map(({ card }) => buildCardTile4x5Html(card)).join('')}
              </div>
            </section>
          ` : ''}
        </div>
      `;

      els.deckHubRoot.querySelectorAll('[data-open-deck]').forEach((btn) => {
        btn.addEventListener('click', () => openDeckDetailView(btn.dataset.openDeck));
      });
      els.deckHubRoot.querySelectorAll('[data-preview-card]').forEach((btn) => {
        btn.addEventListener('click', () => openCardDetailView(btn.dataset.previewCard));
      });
      return;
    }

    const activeDeck = getCurrentActiveDeck();
    const userDecks = state.userDecks || [];
    const previewStripCards = ALL_CARDS.slice(0, 6);
    const colPreviewDecks = userDecks.slice(0, 3);

    els.deckHubRoot.innerHTML = `
      <header class="hub-header">
        <h1 class="hub-title">Lam's Widgets</h1>
      </header>

      <section class="hub-sec">
        <div class="hub-sec-head">
          <span class="hub-sec-title">${escapeHtml(tr('Your Deck'))}</span>
        </div>
        <div class="hub-your-deck-grid">
          <div class="hub-using-wrap">
            <div class="hub-sub-label">
              <span class="hub-active-pulse" aria-hidden="true"></span>
              <span>${escapeHtml(tr('Currently Using'))}</span>
            </div>
            <button type="button" id="btnHubOpenCurrentDeck" class="hub-using-btn" aria-label="${escapeHtml(activeDeck.name)}">
              ${buildVinylCoverHtml(activeDeck, { size: 'lg', isActive: true, catalogTag: 'NOW' })}
            </button>
          </div>

          <div class="hub-colbox-wrap">
            <div class="hub-sub-label is-spacer" aria-hidden="true">&nbsp;</div>
            <button type="button" id="btnHubOpenCollection" class="hub-area-box is-collection-box" aria-label="${escapeHtml(tr("Deck's Collection"))}">
              <div class="hub-area-box-top">
                <span class="hub-area-box-title">${escapeHtml(tr("Deck's Collection"))}</span>
                <span class="hub-area-arrow">→</span>
              </div>
              <div class="hub-col-cover-preview is-cnt-${colPreviewDecks.length}" aria-hidden="true">
                ${colPreviewDecks.map((d, i) => `
                  <div class="hub-col-preview-slot" style="--slot-i:${i};">
                    ${buildVinylCoverHtml(d, { size: 'thumb', catalogTag: d.isOriginal ? 'ORIG' : `0${i + 1}` })}
                  </div>
                `).join('')}
                ${colPreviewDecks.length === 1 ? `
                  <div class="hub-col-preview-slot is-ghost-plus" style="--slot-i:1;">
                    <div class="hub-mini-plus-sleeve">+</div>
                  </div>
                ` : ''}
              </div>
            </button>
          </div>
        </div>
      </section>

      <section class="hub-sec">
        <div class="hub-sec-head">
          <span class="hub-sec-title">${escapeHtml(tr('Recommend Deck'))}</span>
          <button type="button" id="btnHubOpenRecommend" class="hub-sec-link-btn" aria-label="${escapeHtml(tr('Recommend Deck'))}">
            <span>${RECOMMEND_DECKS.length}</span>
            <span>→</span>
          </button>
        </div>
        <div id="hubRecShelfBox" class="hub-area-box hub-vinyl-shelf-box" role="region" aria-label="${escapeHtml(tr('Recommend Deck'))}">
          <div id="hubRecShelfTrack" class="vinyl-shelf-track">
            ${RECOMMEND_DECKS.map((d, i) => `
              <button type="button" class="vinyl-shelf-item" data-shelf-idx="${i}" data-open-deck="${escapeHtml(d.id)}" aria-label="${escapeHtml(d.name)}">
                <div class="vinyl-shelf-sleeve-wrap">
                  ${buildVinylCoverHtml(d, { size: 'sm', isActive: d.id === state.activeDeckId, catalogTag: 'REC' })}
                </div>
              </button>
            `).join('')}
          </div>
          <div class="vinyl-shelf-ledge" aria-hidden="true"></div>
          <div class="vinyl-shelf-fade is-left" aria-hidden="true"></div>
          <div class="vinyl-shelf-fade is-right" aria-hidden="true"></div>
        </div>
      </section>

      <section class="hub-sec">
        <div class="hub-sec-head">
          <span class="hub-sec-title">${escapeHtml(tr('Explore'))}</span>
        </div>
        <button type="button" id="btnHubExplore" class="hub-area-box is-wide-box is-explore-box">
          <div class="hub-area-wide-left">
            <div class="hub-area-box-title">${escapeHtml(tr('Explore All Cards'))}</div>
          </div>
          <div class="hub-explore-fan" aria-hidden="true">
            ${previewStripCards.map((c, i) => `
              <span class="hub-fan-card" style="background:${c.themeColor};color:${c.ink};--fan-i:${i};"></span>
            `).join('')}
            <span class="hub-area-arrow">→</span>
          </div>
        </button>
      </section>
    `;

    document.getElementById('btnHubOpenCurrentDeck')?.addEventListener('click', () => {
      activateDeckAndOpenStage(activeDeck.id);
    });
    document.getElementById('btnHubOpenCollection')?.addEventListener('click', () => {
      openDeckCollectionView();
    });
    document.getElementById('btnHubOpenRecommend')?.addEventListener('click', () => {
      openRecommendDecksView();
    });
    document.getElementById('btnHubExplore')?.addEventListener('click', () => {
      openExploreCardsView();
    });

    const hubShelfBox = document.getElementById('hubRecShelfBox');
    const hubShelfTrack = document.getElementById('hubRecShelfTrack');
    if (hubShelfBox && hubShelfTrack) {
      const savedIdx = Math.max(0, Math.min(RECOMMEND_DECKS.length - 1, state.hubRecShelfIndex ?? (RECOMMEND_DECKS.length >= 3 ? 1 : 0)));
      const shelfCtrl = mountVinylShelfGallery(hubShelfBox, hubShelfTrack, {
        initialIndex: savedIdx,
        onActiveChange: (idx) => { state.hubRecShelfIndex = idx; }
      });
      hubShelfTrack.querySelectorAll('[data-open-deck]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (shelfCtrl.wasRecentlyDragged()) return;
          const idx = parseInt(btn.dataset.shelfIdx, 10);
          if (!Number.isNaN(idx)) state.hubRecShelfIndex = idx;
          openDeckDetailView(btn.dataset.openDeck);
        });
      });
    }
  }

  function mountVinylShelfGallery(boxEl, trackEl, { initialIndex = 0, onActiveChange = null } = {}) {
    const items = Array.from(trackEl.querySelectorAll('.vinyl-shelf-item'));
    let rafId = 0;
    let lastActiveIdx = -1;
    let lastDragEndAt = 0;

    const updateShelfOptics = () => {
      rafId = 0;
      const trackRect = trackEl.getBoundingClientRect();
      if (trackRect.width <= 0) return;
      const trackCenter = trackRect.left + trackRect.width / 2;

      const hasLeft = trackEl.scrollLeft > 10;
      const hasRight = (trackEl.scrollLeft + trackEl.clientWidth) < (trackEl.scrollWidth - 10);
      boxEl.classList.toggle('has-left-blur', hasLeft);
      boxEl.classList.toggle('has-right-blur', hasRight);

      let closestIdx = 0;
      let closestDist = Infinity;

      items.forEach((item, idx) => {
        const r = item.getBoundingClientRect();
        const itemCenter = r.left + r.width / 2;
        const rawDist = Math.abs(itemCenter - trackCenter);
        if (rawDist < closestDist) {
          closestDist = rawDist;
          closestIdx = idx;
        }
        const normDist = Math.min(1.35, rawDist / Math.max(r.width * 0.92, 1));
        const focus = Math.max(0, 1 - normDist);
        const scale = 0.87 + 0.13 * focus;
        const blurPx = (1 - focus) * 2.5;
        const opacity = 0.56 + 0.44 * focus;
        const liftY = (1 - focus) * 7;

        const sleeveWrap = item.querySelector('.vinyl-shelf-sleeve-wrap');
        if (sleeveWrap) {
          sleeveWrap.style.transform = `translate3d(0, ${liftY.toFixed(1)}px, 0) scale(${scale.toFixed(3)})`;
          sleeveWrap.style.filter = blurPx > 0.08 ? `blur(${blurPx.toFixed(2)}px)` : 'none';
          sleeveWrap.style.opacity = opacity.toFixed(3);
        }
      });

      items.forEach((item, idx) => {
        item.classList.toggle('is-focused', idx === closestIdx);
      });

      if (closestIdx !== lastActiveIdx) {
        lastActiveIdx = closestIdx;
        if (typeof onActiveChange === 'function') onActiveChange(closestIdx);
      }
    };

    const scheduleOptics = () => {
      if (!rafId) rafId = requestAnimationFrame(updateShelfOptics);
    };

    const scrollToIndex = (targetIdx, smooth = true) => {
      const target = items[targetIdx];
      if (!target) return;
      const leftPos = target.offsetLeft - (trackEl.clientWidth - target.offsetWidth) / 2;
      trackEl.scrollTo({ left: Math.max(0, leftPos), behavior: smooth ? 'smooth' : 'auto' });
      scheduleOptics();
    };

    trackEl.addEventListener('scroll', scheduleOptics, { passive: true });
    window.addEventListener('resize', scheduleOptics, { passive: true });

    // Desktop mouse horizontal drag support alongside native iOS touch swipe
    let mouseDrag = null;
    trackEl.addEventListener('mousedown', (e) => {
      if (e.button !== 0) return;
      mouseDrag = { startX: e.clientX, startScroll: trackEl.scrollLeft, moved: false };
    });
    const onWinMouseMove = (e) => {
      if (!mouseDrag) return;
      const dx = e.clientX - mouseDrag.startX;
      if (Math.abs(dx) > 6) mouseDrag.moved = true;
      if (mouseDrag.moved) {
        e.preventDefault();
        trackEl.scrollLeft = mouseDrag.startScroll - dx;
      }
    };
    const onWinMouseUp = () => {
      if (!mouseDrag) return;
      if (mouseDrag.moved) lastDragEndAt = Date.now();
      mouseDrag = null;
    };
    window.addEventListener('mousemove', onWinMouseMove);
    window.addEventListener('mouseup', onWinMouseUp);

    const obs = new MutationObserver(() => {
      if (!document.body.contains(trackEl)) {
        window.removeEventListener('mousemove', onWinMouseMove);
        window.removeEventListener('mouseup', onWinMouseUp);
        window.removeEventListener('resize', scheduleOptics);
        obs.disconnect();
      }
    });
    obs.observe(document.body, { childList: true, subtree: true });

    // Position shelf synchronously before paint (without snap-jolt!)
    const clampedInit = Math.max(0, Math.min(items.length - 1, initialIndex));
    const initTarget = items[clampedInit];
    if (initTarget) {
      const prevSnap = trackEl.style.scrollSnapType;
      trackEl.style.scrollSnapType = 'none';
      const applyInitScroll = () => {
        if (trackEl.clientWidth <= 0) return false;
        const leftPos = Math.max(0, initTarget.offsetLeft - (trackEl.clientWidth - initTarget.offsetWidth) / 2);
        trackEl.scrollLeft = leftPos;
        updateShelfOptics();
        requestAnimationFrame(() => { trackEl.style.scrollSnapType = prevSnap; });
        return true;
      };
      if (!applyInitScroll()) {
        requestAnimationFrame(() => {
          applyInitScroll();
        });
      }
    }

    return {
      scrollToIndex,
      getActiveIndex: () => Math.max(0, lastActiveIdx),
      wasRecentlyDragged: () => (Date.now() - lastDragEndAt) < 260
    };
  }

  /* --- Deck Sub-View Navigation Stack (Collection / Recommend / Explore / Deck Detail / Card Detail / Editor) --- */
  function openDeckSubView(entry, { replace = false } = {}) {
    if (!els.deckSubView || !els.deckSubBody) return;
    if (replace && state.deckSubStack.length > 0) {
      state.deckSubStack[state.deckSubStack.length - 1] = entry;
    } else {
      state.deckSubStack.push(entry);
    }
    renderTopDeckSubView();
    openFixedLayer(els.deckSubView);
    setIosStatusBarColor('#FFFFFF', false);
  }

  function popDeckSubView() {
    if (state.deckSubStack.length > 1) {
      state.deckSubStack.pop();
      renderTopDeckSubView();
      return;
    }
    closeDeckSubViewAll(false);
  }

  function closeDeckSubViewAll(instant = false) {
    state.deckSubStack = [];
    if (!els.deckSubView) return;
    if (instant) {
      const prevTimer = fixedLayerHideTimers.get(els.deckSubView);
      if (prevTimer) {
        clearTimeout(prevTimer);
        fixedLayerHideTimers.delete(els.deckSubView);
      }
      els.deckSubView.classList.remove('is-open');
      els.deckSubView.classList.add('is-gone');
      els.deckSubView.setAttribute('aria-hidden', 'true');
    } else {
      closeFixedLayer(els.deckSubView, 260);
    }
  }

  function renderTopDeckSubView() {
    const top = state.deckSubStack[state.deckSubStack.length - 1];
    if (!top || !els.deckSubBody) return;
    if (els.deckSubRightSlot) els.deckSubRightSlot.innerHTML = '';
    els.deckSubBody.classList.remove('is-pinned-layout');
    els.deckSubBody.scrollTop = 0;

    if (top.type === 'collection') {
      renderDeckCollectionSubBody();
    } else if (top.type === 'recommend') {
      renderRecommendDecksSubBody();
    } else if (top.type === 'explore') {
      renderExploreCardsSubBody();
    } else if (top.type === 'deck-detail') {
      renderDeckDetailSubBody(top.deckId, top.sharedDeck || null);
    } else if (top.type === 'card-detail') {
      renderCardDetailSubBody(top.cardId);
    } else if (top.type === 'deck-editor') {
      renderDeckEditorSubBody(top.deckId || null, top.seedCardId || null);
    }
  }

  function openDeckCollectionView() {
    openDeckSubView({ type: 'collection' });
  }

  function openRecommendDecksView() {
    openDeckSubView({ type: 'recommend' });
  }

  function openExploreCardsView() {
    openDeckSubView({ type: 'explore' });
  }

  function openDeckDetailView(deckId, sharedDeck = null, { replace = false } = {}) {
    openDeckSubView({ type: 'deck-detail', deckId, sharedDeck }, { replace });
  }

  function openCardDetailView(cardId, { replace = false } = {}) {
    openDeckSubView({ type: 'card-detail', cardId }, { replace });
  }

  function openDeckEditorView(deckId = null, seedCardId = null, { replace = false } = {}) {
    openDeckSubView({ type: 'deck-editor', deckId, seedCardId }, { replace });
  }

  function renderDeckCollectionSubBody() {
    if (els.deckSubTitle) els.deckSubTitle.textContent = tr("Deck's Collection");
    const decks = state.userDecks || [];
    els.deckSubBody.innerHTML = `
      <div class="explore-sub-lead">${decks.length} ${escapeHtml(decks.length === 1 ? 'deck' : 'decks')} · ${escapeHtml(tr('Dữ liệu của các Card vẫn được giữ nguyên 100%'))}</div>
      <div class="deck-collection-grid">
        ${decks.map((d, idx) => `
          <button type="button" class="deck-grid-item" data-open-deck="${escapeHtml(d.id)}">
            ${buildVinylCoverHtml(d, { size: 'md', isActive: d.id === state.activeDeckId, catalogTag: d.isOriginal ? 'ORIG' : `NO.${pad2(idx + 1)}` })}
            <div class="deck-grid-name">${escapeHtml(d.name)}</div>
            <div class="deck-grid-sub">${escapeHtml(formatDeckCountLabel(d.cardIds.length))}${d.id === state.activeDeckId ? ` · ${escapeHtml(tr('Currently Using'))}` : ''}</div>
          </button>
        `).join('')}
        <button type="button" id="btnSubCreateDeck" class="deck-grid-item is-create">
          <div class="vinyl-create-tile">
            ${ICON_PLUS}
            <span>${escapeHtml(tr('Tạo Deck mới'))}</span>
          </div>
          <div class="deck-grid-name">&nbsp;</div>
        </button>
      </div>
    `;
    document.getElementById('btnSubCreateDeck')?.addEventListener('click', () => openDeckEditorView(null));
    els.deckSubBody.querySelectorAll('[data-open-deck]').forEach((btn) => {
      btn.addEventListener('click', () => openDeckDetailView(btn.dataset.openDeck));
    });
  }

  function renderRecommendDecksSubBody() {
    if (els.deckSubTitle) els.deckSubTitle.textContent = tr('Recommend Deck');
    const initIdx = RECOMMEND_DECKS.length >= 3 ? 1 : 0;
    const initDeck = RECOMMEND_DECKS[initIdx] || RECOMMEND_DECKS[0];
    const isEn = state.lang === 'en';

    els.deckSubBody.classList.add('is-pinned-layout');
    els.deckSubBody.innerHTML = `
      <div class="rec-gallery-stage">
        <div id="recGalleryShelfBox" class="hub-vinyl-shelf-box is-gallery-hero">
          <div id="recGalleryShelfTrack" class="vinyl-shelf-track is-gallery-hero">
            ${RECOMMEND_DECKS.map((d, i) => `
              <button type="button" class="vinyl-shelf-item is-gallery-hero" data-shelf-idx="${i}" data-open-deck="${escapeHtml(d.id)}" aria-label="${escapeHtml(d.name)}">
                <div class="vinyl-shelf-sleeve-wrap">
                  ${buildVinylCoverHtml(d, { size: 'lg', isActive: d.id === state.activeDeckId, catalogTag: `NO.${pad2(i + 1)}` })}
                </div>
              </button>
            `).join('')}
          </div>
          <div class="vinyl-shelf-ledge is-gallery-hero" aria-hidden="true"></div>
          <div class="vinyl-shelf-fade is-left" aria-hidden="true"></div>
          <div class="vinyl-shelf-fade is-right" aria-hidden="true"></div>
        </div>

        <div id="recGalleryDots" class="rec-gallery-dots">
          ${RECOMMEND_DECKS.map((d, i) => `<button type="button" class="rec-gallery-dot ${i === initIdx ? 'is-active' : ''}" data-rec-dot="${i}" aria-label="${escapeHtml(d.name)}"></button>`).join('')}
        </div>

        <div id="recShowcaseCard" class="rec-showcase-card">
          <div class="rec-showcase-head">
            <div id="recShowcaseName" class="rec-showcase-name">${escapeHtml(initDeck.name)}</div>
            <div id="recShowcaseCount" class="rec-showcase-count">${escapeHtml(formatDeckCountLabel(initDeck.cardIds.length))}</div>
          </div>
          <div id="recShowcaseScroll" class="rec-showcase-scroll">
            <p id="recShowcaseDesc" class="rec-showcase-desc">${escapeHtml(getDeckDescriptionText(initDeck))}</p>
            <div class="onb-picked-cards-heading">${escapeHtml(isEn ? 'Cards inside this deck' : 'Các thẻ trong Deck này')}</div>
            <div id="recShowcaseCards" class="rec-showcase-cards">
              ${sanitizeDeckCardIds(initDeck.cardIds).map((cid) => {
                const c = getCardDef(cid);
                return c ? `<span class="rec-showcase-pill" style="background:${c.themeColor};color:${c.ink};">${escapeHtml(getCardLabel(c.id))}</span>` : '';
              }).join('')}
            </div>
          </div>
          <div class="rec-showcase-actions">
            <button type="button" id="btnRecShowcaseDetail" class="deck-primary-btn detail-try-btn">${escapeHtml(tr('TRY THIS DECK'))}</button>
          </div>
        </div>
      </div>
    `;

    let focusedIdx = initIdx;
    const scrollEl = document.getElementById('recShowcaseScroll');
    const syncShowcaseOverflow = () => {
      if (!scrollEl) return;
      const overflows = scrollEl.scrollHeight > scrollEl.clientHeight + 4;
      const atBottom = scrollEl.scrollTop + scrollEl.clientHeight >= scrollEl.scrollHeight - 6;
      scrollEl.classList.toggle('has-overflow', overflows && !atBottom);
    };
    if (scrollEl) {
      scrollEl.addEventListener('scroll', syncShowcaseOverflow, { passive: true });
      requestAnimationFrame(syncShowcaseOverflow);
    }

    const updateLinerNotes = (idx) => {
      focusedIdx = idx;
      const d = RECOMMEND_DECKS[idx];
      if (!d) return;
      const nameEl = document.getElementById('recShowcaseName');
      const cntEl = document.getElementById('recShowcaseCount');
      const descEl = document.getElementById('recShowcaseDesc');
      const cardsEl = document.getElementById('recShowcaseCards');
      if (nameEl) nameEl.textContent = d.name;
      if (cntEl) cntEl.textContent = formatDeckCountLabel(d.cardIds.length);
      if (descEl) descEl.textContent = getDeckDescriptionText(d);
      if (cardsEl) {
        cardsEl.innerHTML = sanitizeDeckCardIds(d.cardIds).map((cid) => {
          const c = getCardDef(cid);
          return c ? `<span class="rec-showcase-pill" style="background:${c.themeColor};color:${c.ink};">${escapeHtml(getCardLabel(c.id))}</span>` : '';
        }).join('');
      }
      document.querySelectorAll('#recGalleryDots [data-rec-dot]').forEach((dot, i) => {
        dot.classList.toggle('is-active', i === idx);
      });
      if (scrollEl) {
        scrollEl.scrollTop = 0;
        requestAnimationFrame(syncShowcaseOverflow);
      }
    };

    const gBox = document.getElementById('recGalleryShelfBox');
    const gTrack = document.getElementById('recGalleryShelfTrack');
    const ctrl = (gBox && gTrack)
      ? mountVinylShelfGallery(gBox, gTrack, { initialIndex: initIdx, onActiveChange: updateLinerNotes })
      : null;

    gTrack?.querySelectorAll('.vinyl-shelf-item').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (ctrl && ctrl.wasRecentlyDragged()) return;
        const idx = parseInt(btn.dataset.shelfIdx, 10);
        if (!Number.isNaN(idx) && idx !== focusedIdx && ctrl) {
          ctrl.scrollToIndex(idx, true);
        } else {
          openDeckDetailView(btn.dataset.openDeck);
        }
      });
    });

    document.querySelectorAll('#recGalleryDots [data-rec-dot]').forEach((dot) => {
      dot.addEventListener('click', () => {
        const idx = parseInt(dot.dataset.recDot, 10);
        if (!Number.isNaN(idx) && ctrl) ctrl.scrollToIndex(idx, true);
      });
    });

    document.getElementById('btnRecShowcaseDetail')?.addEventListener('click', () => {
      const target = RECOMMEND_DECKS[focusedIdx] || initDeck;
      if (target) openDeckDetailView(target.id);
    });
  }

  function renderExploreCardsSubBody() {
    if (els.deckSubTitle) els.deckSubTitle.textContent = tr('Explore All Cards');
    els.deckSubBody.innerHTML = `
      <div class="explore-sub-lead">${escapeHtml(tr('Khám phá toàn bộ thẻ lẻ'))} · ${escapeHtml(formatDeckCountLabel(ALL_CARDS.length))}</div>
      <div class="cards-grid-45">
        ${ALL_CARDS.map((c) => buildCardTile4x5Html(c)).join('')}
      </div>
    `;
    els.deckSubBody.querySelectorAll('[data-preview-card]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (dragCtrl && dragCtrl.isClickBlocked()) return;
        openCardDetailView(btn.dataset.previewCard);
      });
    });
  }

  function bindPinnedOverflowMask(scrollEl) {
    if (!scrollEl) return;
    const syncMask = () => {
      const overflows = scrollEl.scrollHeight > scrollEl.clientHeight + 8;
      const atBottom = scrollEl.scrollTop + scrollEl.clientHeight >= scrollEl.scrollHeight - 10;
      scrollEl.classList.toggle('has-overflow', overflows && !atBottom);
    };
    scrollEl.addEventListener('scroll', syncMask, { passive: true });
    requestAnimationFrame(syncMask);
  }

  function bindDeckDetailCardsDrag(gridEl, scrollEl, onCommitReorder) {
    let holdTimer = null;
    let pending = null;
    let drag = null;
    let autoScrollRaf = null;
    let lastDragEndAt = 0;

    const clearPending = () => {
      clearTimeout(holdTimer);
      holdTimer = null;
      pending = null;
    };
    const stopAutoScroll = () => {
      if (autoScrollRaf) {
        cancelAnimationFrame(autoScrollRaf);
        autoScrollRaf = null;
      }
    };

    const applySiblingShifts = () => {
      if (!drag) return;
      const { items, slots, originIdx, targetIdx } = drag;
      for (let i = 0; i < items.length; i++) {
        if (i === originIdx) continue;
        let visualSlotIdx = i;
        if (originIdx < targetIdx && i > originIdx && i <= targetIdx) {
          visualSlotIdx = i - 1;
        } else if (originIdx > targetIdx && i >= targetIdx && i < originIdx) {
          visualSlotIdx = i + 1;
        }
        const dx = slots[visualSlotIdx].left - slots[i].left;
        const dy = slots[visualSlotIdx].top - slots[i].top;
        items[i].el.style.transform = (dx === 0 && dy === 0)
          ? 'translate3d(0, 0, 0)'
          : `translate3d(${dx}px, ${dy}px, 0)`;
      }
    };

    const updateFromPointer = (x, y) => {
      if (!drag || drag.finishing) return;
      drag.lastX = x;
      drag.lastY = y;

      const dx = x - drag.startX;
      const dy = y - drag.startY;
      drag.wrap.style.transform = `translate3d(${dx}px, ${dy}px, 0)`;

      const scrollDelta = scrollEl ? (scrollEl.scrollTop - drag.initialScrollTop) : 0;
      const cx = drag.originRect.left + dx + drag.originRect.width / 2;
      const cy = drag.originRect.top + dy + drag.originRect.height / 2 + scrollDelta;

      let bestIdx = drag.targetIdx;
      let bestDist = Infinity;
      for (let k = 0; k < drag.slots.length; k++) {
        const s = drag.slots[k];
        const dist = Math.hypot(cx - (s.left + s.width / 2), cy - (s.top + s.height / 2));
        if (dist < bestDist) {
          bestDist = dist;
          bestIdx = k;
        }
      }

      if (bestIdx !== drag.targetIdx && bestDist < Math.max(drag.originRect.width, drag.originRect.height) * 0.95) {
        drag.targetIdx = bestIdx;
        applySiblingShifts();
        if (navigator.vibrate) navigator.vibrate(6);
      }
    };

    const runAutoScroll = () => {
      if (!drag || !scrollEl) { stopAutoScroll(); return; }
      const br = scrollEl.getBoundingClientRect();
      const edgeZone = 52;
      let step = 0;
      if (scrollEl.scrollHeight > scrollEl.clientHeight + 4) {
        if (drag.lastY < br.top + edgeZone && scrollEl.scrollTop > 0) {
          step = -Math.ceil(Math.min(1, (br.top + edgeZone - drag.lastY) / edgeZone) * 7);
        } else if (drag.lastY > br.bottom - edgeZone && scrollEl.scrollTop + scrollEl.clientHeight < scrollEl.scrollHeight) {
          step = Math.ceil(Math.min(1, (drag.lastY - (br.bottom - edgeZone)) / edgeZone) * 7);
        }
      }
      if (step !== 0) {
        scrollEl.scrollTop += step;
        updateFromPointer(drag.lastX, drag.lastY);
      }
      autoScrollRaf = requestAnimationFrame(runAutoScroll);
    };

    const activate = (tileEl, startX, startY) => {
      if (drag) return;
      clearPending();
      const itemEls = Array.from(gridEl.querySelectorAll('.card-tile-45-item'));
      if (itemEls.length < 2) return;
      const originIdx = itemEls.indexOf(tileEl);
      if (originIdx === -1) return;

      const items = itemEls.map((el) => ({ el, rect: el.getBoundingClientRect() }));
      const slots = items.map((it) => ({
        left: it.rect.left,
        top: it.rect.top,
        width: it.rect.width,
        height: it.rect.height
      }));
      const originRect = items[originIdx].rect;

      const wrap = document.createElement('div');
      wrap.className = 'deck-ov-drag-wrap';
      wrap.style.left = `${originRect.left}px`;
      wrap.style.top = `${originRect.top}px`;
      wrap.style.width = `${originRect.width}px`;
      wrap.style.height = `${originRect.height}px`;
      wrap.style.transform = 'translate3d(0, 0, 0)';

      const inner = tileEl.cloneNode(true);
      inner.classList.add('deck-ov-drag-inner');
      inner.style.width = '100%';
      inner.style.height = '100%';
      inner.style.margin = '0';
      wrap.appendChild(inner);
      document.body.appendChild(wrap);

      tileEl.classList.add('is-drag-placeholder');
      items.forEach((it, idx) => {
        if (idx !== originIdx) {
          it.el.classList.add('is-drag-sibling');
          it.el.style.transform = 'translate3d(0, 0, 0)';
        }
      });

      drag = {
        items,
        slots,
        originIdx,
        targetIdx: originIdx,
        originRect,
        initialScrollTop: scrollEl ? scrollEl.scrollTop : 0,
        startX,
        startY,
        lastX: startX,
        lastY: startY,
        wrap,
        inner,
        finishing: false
      };

      void inner.offsetWidth;
      requestAnimationFrame(() => {
        if (drag && drag.inner) drag.inner.classList.add('is-lifted');
      });

      if (navigator.vibrate) navigator.vibrate(14);
      autoScrollRaf = requestAnimationFrame(runAutoScroll);
    };

    const finish = (cancelled = false) => {
      clearPending();
      if (!drag || drag.finishing) return;
      drag.finishing = true;
      stopAutoScroll();

      const d = drag;
      const scrollDelta = scrollEl ? (scrollEl.scrollTop - d.initialScrollTop) : 0;
      const finalIdx = cancelled ? d.originIdx : d.targetIdx;
      if (cancelled) {
        d.targetIdx = d.originIdx;
        applySiblingShifts();
      }
      const targetSlot = d.slots[finalIdx];
      const landDx = targetSlot.left - d.originRect.left;
      const landDy = (targetSlot.top - scrollDelta) - d.originRect.top;

      d.wrap.classList.add('is-landing');
      d.inner.classList.remove('is-lifted');
      d.wrap.style.transform = `translate3d(${landDx}px, ${landDy}px, 0)`;

      setTimeout(() => {
        d.wrap.remove();
        d.items.forEach((it) => {
          it.el.classList.remove('is-drag-placeholder', 'is-drag-sibling');
          it.el.style.transform = '';
        });
        const shouldCommit = !cancelled && finalIdx !== d.originIdx;
        drag = null;
        lastDragEndAt = Date.now();
        if (shouldCommit && typeof onCommitReorder === 'function') {
          onCommitReorder(d.originIdx, finalIdx);
        }
      }, 250);
    };

    const beginHold = (tileEl, x, y, delayMs) => {
      clearPending();
      pending = { tileEl, x, y };
      holdTimer = setTimeout(() => {
        if (!pending) return;
        activate(pending.tileEl, pending.x, pending.y);
      }, delayMs);
    };

    const onTouchStart = (e) => {
      if (e.touches.length !== 1) { clearPending(); return; }
      const tile = e.target.closest('.card-tile-45-item');
      if (!tile) return;
      beginHold(tile, e.touches[0].clientX, e.touches[0].clientY, 240);
    };
    const onTouchMove = (e) => {
      if (!pending && !drag) return;
      if (e.touches.length !== 1) {
        if (pending) clearPending();
        if (drag) finish(true);
        return;
      }
      const t = e.touches[0];
      if (pending && !drag) {
        if (Math.hypot(t.clientX - pending.x, t.clientY - pending.y) > 9) clearPending();
        return;
      }
      if (drag && !drag.finishing) {
        e.preventDefault();
        updateFromPointer(t.clientX, t.clientY);
      }
    };
    const onTouchEnd = () => { if (drag) finish(false); else clearPending(); };
    const onTouchCancel = () => { if (drag) finish(true); else clearPending(); };

    const onMouseDown = (e) => {
      if (e.button !== 0) return;
      const tile = e.target.closest('.card-tile-45-item');
      if (!tile) return;
      beginHold(tile, e.clientX, e.clientY, 200);
    };
    const onMouseMove = (e) => {
      if (pending && !drag) {
        if (Math.hypot(e.clientX - pending.x, e.clientY - pending.y) > 9) clearPending();
        return;
      }
      if (drag && !drag.finishing) {
        e.preventDefault();
        updateFromPointer(e.clientX, e.clientY);
      }
    };
    const onMouseUp = () => { if (drag) finish(false); else clearPending(); };

    gridEl.addEventListener('touchstart', onTouchStart, { passive: true });
    gridEl.addEventListener('mousedown', onMouseDown);
    gridEl.addEventListener('contextmenu', (e) => {
      if (e.target.closest('.card-tile-45-item')) e.preventDefault();
    });
    window.addEventListener('touchmove', onTouchMove, { passive: false });
    window.addEventListener('touchend', onTouchEnd, { passive: true });
    window.addEventListener('touchcancel', onTouchCancel, { passive: true });
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);

    const cleanObs = new MutationObserver(() => {
      if (!document.body.contains(gridEl)) {
        clearPending();
        stopAutoScroll();
        if (drag && drag.wrap) drag.wrap.remove();
        drag = null;
        window.removeEventListener('touchmove', onTouchMove);
        window.removeEventListener('touchend', onTouchEnd);
        window.removeEventListener('touchcancel', onTouchCancel);
        window.removeEventListener('mousemove', onMouseMove);
        window.removeEventListener('mouseup', onMouseUp);
        cleanObs.disconnect();
      }
    });
    cleanObs.observe(els.deckSubBody, { childList: true });

    return {
      isClickBlocked: () => Boolean(drag) || (Date.now() - lastDragEndAt < 320)
    };
  }

  function renderDeckDetailSubBody(deckId, sharedDeck = null) {
    const isSharedImport = Boolean(sharedDeck);
    const deck = isSharedImport ? sharedDeck : getDeckById(deckId);
    if (!deck) {
      popDeckSubView();
      return;
    }

    const isActive = !isSharedImport && deck.id === state.activeDeckId;
    const isRec = Boolean(deck.isRecommend);
    const cardsInDeck = sanitizeDeckCardIds(deck.cardIds).map((cid) => getCardDef(cid)).filter(Boolean);
    const descText = getDeckDescriptionText(deck);

    if (els.deckSubTitle) {
      els.deckSubTitle.textContent = isSharedImport ? tr('Deck được chia sẻ') : deck.name;
    }
    if (els.deckSubRightSlot && !isSharedImport && !isRec) {
      els.deckSubRightSlot.innerHTML = `
        <button type="button" id="btnDeckHeaderEdit" class="deck-sub-icon-btn" aria-label="${escapeHtml(tr('Edit Deck'))}" title="${escapeHtml(tr('Edit Deck'))}">
          ${ICON_PENCIL}
        </button>
      `;
    }

    els.deckSubBody.classList.add('is-pinned-layout');
    els.deckSubBody.innerHTML = `
      <div class="deck-detail-pinned">
        ${isSharedImport ? `
          <div class="deck-import-banner">
            <strong>${escapeHtml(tr('Deck được chia sẻ'))}</strong>
            <span>${escapeHtml(tr('Link chỉ chứa cấu trúc thẻ & bìa — không chứa dữ liệu cá nhân'))}</span>
          </div>
        ` : ''}

        <div class="detail-top-split">
          <div class="detail-top-cover">
            ${buildVinylCoverHtml(deck, { size: 'md', isActive, catalogTag: isSharedImport ? 'SHARE' : (isRec ? 'REC' : (deck.isOriginal ? 'ORIG' : 'DECK')) })}
          </div>
          <div class="detail-top-desc-col">
            <div class="detail-top-name">${escapeHtml(deck.name)}</div>
            <div class="detail-top-meta">
              ${escapeHtml(formatDeckCountLabel(cardsInDeck.length))}
              ${isActive ? ` · <span class="deck-detail-active-txt">${escapeHtml(tr('Currently Using'))}</span>` : ''}
            </div>
            <p class="detail-top-desc">${escapeHtml(descText)}</p>
          </div>
        </div>

        ${isSharedImport ? `
          <div class="detail-cta-row">
            <button type="button" id="btnImportSaveAndUse" class="deck-primary-btn detail-try-btn">${escapeHtml(tr('Lưu & Dùng ngay'))}</button>
            <button type="button" id="btnImportSaveOnly" class="deck-sec-btn detail-save-btn">${escapeHtml(tr('Lưu Deck về máy'))}</button>
          </div>
        ` : `
          <div class="detail-cta-row is-try-share">
            <button type="button" id="btnDeckUseNow" class="deck-primary-btn detail-try-btn">
              ${escapeHtml(isActive ? tr('Đang dùng · Mở ngay') : tr('TRY THIS DECK'))}
            </button>
            <button type="button" id="btnDeckShare" class="detail-share-icon-btn" aria-label="${escapeHtml(tr('Share My Deck'))}" title="${escapeHtml(tr('Share My Deck'))}">
              ${ICON_SHARE_MINI}
            </button>
          </div>
        `}
      </div>

      <div id="deckDetailCardsScroll" class="deck-detail-cards-scroll">
        <div id="deckDetailCardsGrid" class="cards-grid-45">
          ${cardsInDeck.map((c) => buildCardTile4x5Html(c)).join('')}
        </div>
      </div>
    `;

    const detailScrollEl = document.getElementById('deckDetailCardsScroll');
    const detailGridEl = document.getElementById('deckDetailCardsGrid');
    bindPinnedOverflowMask(detailScrollEl);

    const dragCtrl = (detailGridEl && cardsInDeck.length >= 2)
      ? bindDeckDetailCardsDrag(detailGridEl, detailScrollEl, (fromIdx, toIdx) => {
          const prevScroll = detailScrollEl ? detailScrollEl.scrollTop : 0;
          const nextIds = [...sanitizeDeckCardIds(deck.cardIds)];
          if (fromIdx < 0 || toIdx < 0 || fromIdx >= nextIds.length || toIdx >= nextIds.length) return;
          const [moved] = nextIds.splice(fromIdx, 1);
          nextIds.splice(toIdx, 0, moved);

          if (isSharedImport) {
            deck.cardIds = nextIds;
            renderDeckDetailSubBody(deck.id, deck);
          } else if (isRec) {
            let userCopy = (state.userDecks || []).find((d) => d.sourceRecommendId === deck.id);
            if (!userCopy) {
              userCopy = {
                id: `dk_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
                name: deck.name,
                skinId: deck.skinId,
                cardIds: nextIds,
                isOriginal: false,
                sourceRecommendId: deck.id,
                createdAt: new Date().toISOString()
              };
              state.userDecks.push(userCopy);
            } else {
              userCopy.cardIds = nextIds;
            }
            if (state.activeDeckId === deck.id) {
              state.activeDeckId = userCopy.id;
              saveActiveDeckId();
            }
            saveUserDecks();
            if (state.activeDeckId === userCopy.id && !state.trialCardId) {
              rebuildActiveCards({ preferCardId: CARDS[state.activeCard]?.id });
            }
            renderDeckHub();
            const topEntry = state.deckSubStack[state.deckSubStack.length - 1];
            if (topEntry && topEntry.type === 'deck-detail') {
              topEntry.deckId = userCopy.id;
            }
            renderDeckDetailSubBody(userCopy.id);
          } else {
            deck.cardIds = nextIds;
            saveUserDecks();
            if (state.activeDeckId === deck.id && !state.trialCardId) {
              rebuildActiveCards({ preferCardId: CARDS[state.activeCard]?.id });
            }
            renderDeckHub();
            renderDeckDetailSubBody(deck.id);
          }

          const nextScrollEl = document.getElementById('deckDetailCardsScroll');
          if (nextScrollEl && prevScroll > 0) nextScrollEl.scrollTop = prevScroll;
        })
      : null;

    if (isSharedImport) {
      const saveImported = (activateNow) => {
        const created = {
          id: `dk_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          name: deck.name,
          skinId: deck.skinId,
          colorId: deck.colorId,
          patternId: deck.patternId,
          fontId: deck.fontId,
          cardIds: [...deck.cardIds],
          isOriginal: false,
          createdAt: new Date().toISOString()
        };
        state.userDecks.push(created);
        saveUserDecks();
        renderDeckHub();
        if (activateNow) {
          showToast('Đã chuyển sang Deck mới');
          activateDeckAndOpenStage(created.id);
        } else {
          showToast('Đã lưu vào Bộ sưu tập Deck');
          openDeckDetailView(created.id, null, { replace: true });
        }
      };
      document.getElementById('btnImportSaveAndUse')?.addEventListener('click', () => saveImported(true));
      document.getElementById('btnImportSaveOnly')?.addEventListener('click', () => saveImported(false));
    } else {
      document.getElementById('btnDeckUseNow')?.addEventListener('click', () => {
        if (!isActive) showToast('Đã chuyển sang Deck mới');
        activateDeckAndOpenStage(deck.id);
      });
      document.getElementById('btnDeckHeaderEdit')?.addEventListener('click', () => {
        openDeckEditorView(deck.id);
      });
      document.getElementById('btnDeckShare')?.addEventListener('click', () => {
        openDeckSharePopup(deck);
      });
    }

    els.deckSubBody.querySelectorAll('[data-preview-card]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (dragCtrl && dragCtrl.isClickBlocked()) return;
        openCardDetailView(btn.dataset.previewCard);
      });
    });
  }

  function renderCardDetailSubBody(cardId) {
    const card = getCardDef(cardId);
    if (!card) {
      popDeckSubView();
      return;
    }
    const engineObj = CARD_ENGINES[card.engine];
    const engineLbl = engineObj ? (engineObj.label[state?.lang || 'bi'] || engineObj.label.bi) : '';
    const lang = state?.lang || 'bi';
    const feats = (card.features && (card.features[lang] || card.features.bi || card.features.en)) || [];
    const containingDecks = (state.userDecks || []).filter((d) => (d.cardIds || []).includes(card.id));

    if (els.deckSubTitle) {
      els.deckSubTitle.textContent = getCardLabel(card.id);
    }

    els.deckSubBody.classList.add('is-pinned-layout');
    els.deckSubBody.innerHTML = `
      <div class="deck-detail-pinned">
        <div class="detail-top-split">
          <div class="detail-top-card-45" style="background:${card.themeColor};color:${card.ink};">
            <span class="card-preview-swatch-name">${escapeHtml(getCardLabel(card.id))}</span>
          </div>
          <div class="detail-top-desc-col">
            <div class="detail-top-name">${escapeHtml(getCardLabel(card.id))}</div>
            <div class="detail-top-meta">${escapeHtml(engineLbl)}</div>
            <p class="detail-top-desc">${escapeHtml(getCardLocalizedField(card, 'purpose'))}</p>
          </div>
        </div>

        <div class="detail-cta-row is-try-share">
          <button type="button" id="btnCardDetailUse" class="deck-primary-btn detail-try-btn">${escapeHtml(tr('Use This Card'))}</button>
          <button type="button" id="btnCardDetailAdd" class="detail-share-icon-btn" aria-label="${escapeHtml(tr('Add to Deck'))}" title="${escapeHtml(tr('Add to Deck'))}">
            ${ICON_PLUS}
          </button>
        </div>
      </div>

      <div id="cardDetailInfoScroll" class="deck-detail-cards-scroll">
        <div class="card-detail-scroll-stack">
          <div class="card-preview-feats">
            <div class="card-preview-feats-lbl">${escapeHtml(tr('Tính năng chính'))}</div>
            <ul class="card-preview-feats-list">
              ${feats.map((f) => `<li>${escapeHtml(f)}</li>`).join('')}
            </ul>
          </div>
          ${containingDecks.length > 0 ? `
            <div class="card-preview-feats">
              <div class="card-preview-feats-lbl">${escapeHtml(tr('Your Deck'))}</div>
              <div class="card-preview-in-decks" style="margin-top:0;">
                ${containingDecks.map((d) => `<span class="card-preview-deck-pill">${escapeHtml(d.name)}</span>`).join('')}
              </div>
            </div>
          ` : ''}
        </div>
      </div>
    `;

    bindPinnedOverflowMask(document.getElementById('cardDetailInfoScroll'));
    document.getElementById('btnCardDetailUse')?.addEventListener('click', () => openTrialStageForCard(card.id));
    document.getElementById('btnCardDetailAdd')?.addEventListener('click', () => openSheet('add-card-to-deck', card.id));
  }

  /* --- Deck Editor (V99: Random Default + Collapsible Style Studio + 4:5 Card Picker with Hold-to-Peek) --- */
  function renderDeckEditorSubBody(deckId = null, seedCardId = null) {
    const existing = deckId ? (state.userDecks || []).find((d) => d.id === deckId) : null;
    const isEditing = Boolean(existing);
    if (els.deckSubTitle) {
      els.deckSubTitle.textContent = isEditing ? tr('Edit Deck') : tr('Tạo Deck mới');
    }

    const pickRandomItem = (arr) => arr[Math.floor(Math.random() * arr.length)];
    const initResolved = existing
      ? resolveDeckStyle(existing)
      : {
          colorId: pickRandomItem(DECK_COLOR_PALETTES).id,
          patternId: pickRandomItem(DECK_PATTERNS).id,
          fontId: pickRandomItem(DECK_FONTS).id
        };

    let draftName = existing ? existing.name : '';
    let draftColorId = initResolved.colorId;
    let draftPatternId = initResolved.patternId;
    let draftFontId = initResolved.fontId;
    let draftCardIds = existing
      ? [...sanitizeDeckCardIds(existing.cardIds)]
      : (seedCardId && CARD_REGISTRY.has(seedCardId) ? [seedCardId] : []);

    const lang = state.lang || 'bi';
    const getStyleSummaryText = () => {
      const pal = DECK_COLOR_PALETTES.find((p) => p.id === draftColorId) || DECK_COLOR_PALETTES[0];
      const pat = DECK_PATTERNS.find((p) => p.id === draftPatternId) || DECK_PATTERNS[0];
      const fn = DECK_FONTS.find((f) => f.id === draftFontId) || DECK_FONTS[0];
      return [
        pal.name[lang] || pal.name.bi,
        pat.name[lang] || pat.name.bi,
        fn.name[lang] || fn.name.bi
      ].join(' · ');
    };

    const buildDraftDeck = () => ({
      id: existing?.id || 'draft',
      name: draftName.trim() || (state.lang === 'vi' ? 'Deck mới của tôi' : 'My New Deck'),
      skinId: existing?.skinId || 'ivory-edition',
      colorId: draftColorId,
      patternId: draftPatternId,
      fontId: draftFontId,
      cardIds: draftCardIds,
      isOriginal: Boolean(existing?.isOriginal)
    });

    const syncLivePreviewAndPatternSwatches = () => {
      const previewHost = document.getElementById('deckEditorLivePreview');
      if (previewHost) {
        previewHost.innerHTML = buildVinylCoverHtml(buildDraftDeck(), { size: 'hero', catalogTag: existing?.isOriginal ? 'ORIG' : 'DECK' });
      }
      const pal = DECK_COLOR_PALETTES.find((p) => p.id === draftColorId) || DECK_COLOR_PALETTES[0];
      const toggleOrb = document.getElementById('deckStyleToggleOrb');
      const toggleAcc = document.getElementById('deckStyleToggleAccent');
      const toggleSum = document.getElementById('deckStyleToggleSummary');
      if (toggleOrb) {
        toggleOrb.style.background = pal.bg;
        toggleOrb.style.borderColor = pal.border;
      }
      if (toggleAcc) toggleAcc.style.background = pal.accent;
      if (toggleSum) toggleSum.textContent = getStyleSummaryText();

      // Keep pattern preview thumbnails tinted with the currently chosen color palette!
      els.deckSubBody.querySelectorAll('[data-pick-pattern]').forEach((btn) => {
        const pid = btn.dataset.pickPattern;
        btn.classList.toggle('is-selected', pid === draftPatternId);
        const mini = btn.querySelector('.deck-skin-mini-cover');
        if (mini) {
          mini.innerHTML = buildVinylCoverHtml({ name: '', colorId: draftColorId, patternId: pid, fontId: draftFontId, cardIds: draftCardIds }, { size: 'swatch' });
        }
      });
      els.deckSubBody.querySelectorAll('[data-pick-color]').forEach((btn) => {
        btn.classList.toggle('is-selected', btn.dataset.pickColor === draftColorId);
      });
      els.deckSubBody.querySelectorAll('[data-pick-font]').forEach((btn) => {
        btn.classList.toggle('is-selected', btn.dataset.pickFont === draftFontId);
      });
    };

    const initPal = DECK_COLOR_PALETTES.find((p) => p.id === draftColorId) || DECK_COLOR_PALETTES[0];
    const styleControlsHtml = `
      <div class="deck-editor-block">
        <div class="deck-editor-lbl-row">
          <div class="deck-editor-lbl">${escapeHtml(tr('Màu sắc'))}</div>
          ${!isEditing ? `
            <button type="button" id="btnRandomDeckStyle" class="deck-style-random-btn">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 3h5v5"/><path d="M4 20 21 3"/><path d="M21 16v5h-5"/><path d="M15 15l6 6"/><path d="M4 4l5 5"/></svg>
              <span>${escapeHtml(tr('Ngẫu nhiên'))}</span>
            </button>
          ` : ''}
        </div>
        <div class="deck-skin-strip">
          ${DECK_COLOR_PALETTES.map((pal) => `
            <button type="button" class="deck-color-opt ${pal.id === draftColorId ? 'is-selected' : ''}" data-pick-color="${pal.id}">
              <span class="deck-color-orb" style="background:${pal.bg};border-color:${pal.border};">
                <span class="deck-color-orb-accent" style="background:${pal.accent};"></span>
              </span>
              <span class="deck-skin-name">${escapeHtml(pal.name[lang] || pal.name.bi)}</span>
            </button>
          `).join('')}
        </div>
      </div>

      <div class="deck-editor-block">
        <div class="deck-editor-lbl">${escapeHtml(tr('Họa tiết trên Deck'))}</div>
        <div class="deck-skin-strip">
          ${DECK_PATTERNS.map((pat) => `
            <button type="button" class="deck-skin-opt ${pat.id === draftPatternId ? 'is-selected' : ''}" data-pick-pattern="${pat.id}">
              <div class="deck-skin-mini-cover">
                ${buildVinylCoverHtml({ name: '', colorId: draftColorId, patternId: pat.id, fontId: draftFontId, cardIds: draftCardIds }, { size: 'swatch' })}
              </div>
              <span class="deck-skin-name">${escapeHtml(pat.name[lang] || pat.name.bi)}</span>
            </button>
          `).join('')}
        </div>
      </div>

      <div class="deck-editor-block">
        <div class="deck-editor-lbl">${escapeHtml(tr('Font tiêu đề'))}</div>
        <div class="deck-skin-strip">
          ${DECK_FONTS.map((fn) => `
            <button type="button" class="deck-font-opt ${fn.id === draftFontId ? 'is-selected' : ''}" data-pick-font="${fn.id}">
              <span class="deck-font-sample is-font-${fn.id}" style="font-family:${fn.css};font-weight:${fn.weight};">Aa</span>
              <span class="deck-skin-name">${escapeHtml(fn.name[lang] || fn.name.bi)}</span>
            </button>
          `).join('')}
        </div>
      </div>
    `;

    els.deckSubBody.innerHTML = `
      <div class="deck-editor-wrap">
        <div class="deck-editor-preview" id="deckEditorLivePreview">
          ${buildVinylCoverHtml(buildDraftDeck(), { size: 'hero', catalogTag: existing?.isOriginal ? 'ORIG' : 'DECK' })}
        </div>

        <div class="deck-editor-block">
          <label class="deck-editor-lbl" for="deckEditNameInput">${escapeHtml(tr('Tên Deck'))}</label>
          <input id="deckEditNameInput" class="deck-editor-input" type="text" maxlength="36" placeholder="${escapeHtml(state.lang === 'vi' ? 'VD: Morning Ritual, Chill Weekend...' : 'e.g. Morning Ritual, Weekend Chill...')}" value="${escapeHtml(draftName)}" autocomplete="off" />
        </div>

        ${isEditing ? styleControlsHtml : `
          <div class="deck-style-toggle-wrap">
            <button type="button" id="btnToggleDeckStyle" class="deck-style-toggle-btn" aria-expanded="false">
              <span class="deck-style-toggle-left">
                <span id="deckStyleToggleOrb" class="deck-style-toggle-orb" style="background:${initPal.bg};border-color:${initPal.border};">
                  <span id="deckStyleToggleAccent" class="deck-style-toggle-orb-accent" style="background:${initPal.accent};"></span>
                </span>
                <span class="deck-style-toggle-copy">
                  <span class="deck-style-toggle-title">${escapeHtml(tr('Tùy chỉnh thiết kế Deck'))}</span>
                  <span id="deckStyleToggleSummary" class="deck-style-toggle-sub">${escapeHtml(getStyleSummaryText())}</span>
                </span>
              </span>
              <span class="deck-style-toggle-chev" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>
              </span>
            </button>
            <div id="deckStyleDrawer" class="deck-style-drawer" aria-hidden="true">
              <div class="deck-style-drawer-inner">
                ${styleControlsHtml}
              </div>
            </div>
          </div>
        `}

        ${!isEditing ? `
          <div class="deck-editor-block" id="deckNewCardsBlock">
            <div class="deck-editor-lbl-stack">
              <div class="deck-editor-lbl">${escapeHtml(tr('Chọn thẻ bắt đầu'))} (<span id="deckNewCardsCnt">${draftCardIds.length}</span>)</div>
              <div class="deck-editor-hint">${escapeHtml(tr('Chạm để chọn · nhấn giữ để xem mô tả'))}</div>
            </div>
            <div id="deckNewCardsGrid" class="cards-grid-45 is-deck-card-picker">
              ${ALL_CARDS.map((c) => {
                const picked = draftCardIds.includes(c.id);
                return `
                  <button type="button" class="deck-pick-card-45 ${picked ? 'is-selected' : ''}" data-new-deck-card="${c.id}" aria-pressed="${picked ? 'true' : 'false'}">
                    <div class="card-tile-45-face deck-pick-card-face" style="background:${c.themeColor};color:${c.ink};">
                      <span class="deck-pick-check" aria-hidden="true">${ICON_CHECK}</span>
                      <span class="card-tile-45-title">${escapeHtml(getCardLabel(c.id))}</span>
                    </div>
                  </button>
                `;
              }).join('')}
            </div>
          </div>
        ` : ''}

        <div class="deck-editor-footer">
          <button type="button" id="btnDeckSaveFinal" class="deck-primary-btn">${escapeHtml(tr('Lưu Deck'))}</button>
          ${isEditing && !existing.isOriginal ? `
            <button type="button" id="btnDeckDeleteFinal" class="deck-danger-btn">${escapeHtml(tr('Xóa Deck này'))}</button>
            <div class="deck-safe-note">${escapeHtml(tr('Dữ liệu của các Card vẫn được giữ nguyên 100%'))}</div>
          ` : ''}
        </div>
      </div>
    `;

    const nameInp = document.getElementById('deckEditNameInput');
    nameInp?.addEventListener('input', () => {
      draftName = nameInp.value;
      const previewHost = document.getElementById('deckEditorLivePreview');
      if (previewHost) {
        previewHost.innerHTML = buildVinylCoverHtml(buildDraftDeck(), { size: 'hero', catalogTag: existing?.isOriginal ? 'ORIG' : 'DECK' });
      }
    });

    const toggleStyleBtn = document.getElementById('btnToggleDeckStyle');
    const styleDrawer = document.getElementById('deckStyleDrawer');
    toggleStyleBtn?.addEventListener('click', () => {
      const nextOpen = !toggleStyleBtn.classList.contains('is-open');
      toggleStyleBtn.classList.toggle('is-open', nextOpen);
      toggleStyleBtn.setAttribute('aria-expanded', nextOpen ? 'true' : 'false');
      if (styleDrawer) {
        styleDrawer.classList.toggle('is-open', nextOpen);
        styleDrawer.setAttribute('aria-hidden', nextOpen ? 'false' : 'true');
      }
    });

    document.getElementById('btnRandomDeckStyle')?.addEventListener('click', () => {
      draftColorId = pickRandomItem(DECK_COLOR_PALETTES).id;
      draftPatternId = pickRandomItem(DECK_PATTERNS).id;
      draftFontId = pickRandomItem(DECK_FONTS).id;
      syncLivePreviewAndPatternSwatches();
      try { navigator.vibrate?.(10); } catch {}
    });

    els.deckSubBody.querySelectorAll('[data-pick-color]').forEach((btn) => {
      btn.addEventListener('click', () => {
        draftColorId = btn.dataset.pickColor;
        syncLivePreviewAndPatternSwatches();
      });
    });

    els.deckSubBody.querySelectorAll('[data-pick-pattern]').forEach((btn) => {
      btn.addEventListener('click', () => {
        draftPatternId = btn.dataset.pickPattern;
        syncLivePreviewAndPatternSwatches();
      });
    });

    els.deckSubBody.querySelectorAll('[data-pick-font]').forEach((btn) => {
      btn.addEventListener('click', () => {
        draftFontId = btn.dataset.pickFont;
        syncLivePreviewAndPatternSwatches();
      });
    });

    if (!isEditing) {
      const pickerGrid = document.getElementById('deckNewCardsGrid');
      let holdTimer = null;
      let isPeeking = false;
      let activePressBtn = null;
      let startX = 0;
      let startY = 0;
      let suppressClickUntil = 0;
      let peekOverlayEl = null;
      let peekGen = 0;

      const dismissPeekOverlay = (immediate = false) => {
        const target = peekOverlayEl;
        if (!target) return;
        peekOverlayEl = null;
        const myGen = ++peekGen;
        if (immediate) {
          target.remove();
          return;
        }
        target.classList.remove('is-open');
        target.classList.add('is-leaving');
        setTimeout(() => {
          if (target.isConnected && peekGen >= myGen) target.remove();
        }, 250);
      };

      const openPeekOverlay = (cid) => {
        const card = getCardDef(cid);
        if (!card) return;
        dismissPeekOverlay(true);
        const engineObj = CARD_ENGINES[card.engine];
        const engineLbl = engineObj ? (engineObj.label[lang] || engineObj.label.bi) : '';
        const feats = (card.features && (card.features[lang] || card.features.bi || card.features.en)) || [];
        const overlay = document.createElement('div');
        overlay.id = 'cardPeekOverlay';
        overlay.className = 'card-peek-overlay';
        overlay.setAttribute('aria-hidden', 'false');
        overlay.innerHTML = `
          <div class="card-peek-backdrop"></div>
          <div class="card-peek-card" role="dialog" aria-modal="true">
            <div class="card-peek-head">
              <div class="card-peek-swatch" style="background:${card.themeColor};color:${card.ink};">
                <span>${escapeHtml(getCardLabel(card.id))}</span>
              </div>
              <div class="card-peek-title-col">
                <div class="card-peek-name">${escapeHtml(getCardLabel(card.id))}</div>
                ${engineLbl ? `<div class="card-peek-meta">${escapeHtml(engineLbl)}</div>` : ''}
                <div class="card-peek-tagline">${escapeHtml(getCardLocalizedField(card, 'tagline'))}</div>
              </div>
            </div>
            <p class="card-peek-purpose">${escapeHtml(getCardLocalizedField(card, 'purpose'))}</p>
            ${feats.length > 0 ? `
              <ul class="card-peek-feats">
                ${feats.slice(0, 4).map((f) => `<li>${escapeHtml(f)}</li>`).join('')}
              </ul>
            ` : ''}
            <div class="card-peek-foot">${escapeHtml(tr('Thả tay để đóng'))}</div>
          </div>
        `;
        document.body.appendChild(overlay);
        peekOverlayEl = overlay;
        requestAnimationFrame(() => {
          if (peekOverlayEl === overlay) overlay.classList.add('is-open');
        });
      };

      const clearPress = () => {
        if (holdTimer) {
          clearTimeout(holdTimer);
          holdTimer = null;
        }
        if (activePressBtn) {
          activePressBtn.classList.remove('is-pressing');
          activePressBtn = null;
        }
      };

      const beginHold = (btn, x, y) => {
        clearPress();
        const cid = btn.dataset.newDeckCard;
        if (!CARD_REGISTRY.has(cid)) return;
        activePressBtn = btn;
        startX = x;
        startY = y;
        btn.classList.add('is-pressing');
        holdTimer = setTimeout(() => {
          holdTimer = null;
          isPeeking = true;
          suppressClickUntil = Date.now() + 500;
          try { navigator.vibrate?.(14); } catch {}
          openPeekOverlay(cid);
        }, 250);
      };

      const moveHold = (x, y, evt) => {
        if (isPeeking) {
          if (evt && evt.cancelable) evt.preventDefault();
          return;
        }
        if (!holdTimer) return;
        if (Math.hypot(x - startX, y - startY) > 10) {
          clearPress();
        }
      };

      const endHold = () => {
        clearPress();
        if (isPeeking) {
          isPeeking = false;
          suppressClickUntil = Date.now() + 500;
          dismissPeekOverlay(false);
        }
      };

      const onTouchStart = (e) => {
        if (e.touches.length !== 1) {
          endHold();
          return;
        }
        const btn = e.target.closest('[data-new-deck-card]');
        if (!btn) return;
        const t = e.touches[0];
        beginHold(btn, t.clientX, t.clientY);
      };
      const onTouchMove = (e) => {
        if (!holdTimer && !isPeeking) return;
        const t = e.touches[0];
        if (!t) return;
        moveHold(t.clientX, t.clientY, e);
      };
      const onTouchEnd = () => endHold();

      const onMouseDown = (e) => {
        if (e.button !== 0) return;
        const btn = e.target.closest('[data-new-deck-card]');
        if (!btn) return;
        beginHold(btn, e.clientX, e.clientY);
      };
      const onMouseMove = (e) => {
        if (!holdTimer && !isPeeking) return;
        moveHold(e.clientX, e.clientY, e);
      };
      const onMouseUp = () => endHold();
      const onContextMenu = (e) => {
        if (e.target.closest('[data-new-deck-card]')) e.preventDefault();
      };

      pickerGrid?.addEventListener('touchstart', onTouchStart, { passive: true });
      pickerGrid?.addEventListener('mousedown', onMouseDown);
      pickerGrid?.addEventListener('contextmenu', onContextMenu);
      window.addEventListener('touchmove', onTouchMove, { passive: false });
      window.addEventListener('touchend', onTouchEnd, { passive: true });
      window.addEventListener('touchcancel', onTouchEnd, { passive: true });
      window.addEventListener('mousemove', onMouseMove);
      window.addEventListener('mouseup', onMouseUp);
      window.addEventListener('blur', onTouchEnd);

      const cleanupPicker = () => {
        clearPress();
        dismissPeekOverlay(true);
        window.removeEventListener('touchmove', onTouchMove);
        window.removeEventListener('touchend', onTouchEnd);
        window.removeEventListener('touchcancel', onTouchEnd);
        window.removeEventListener('mousemove', onMouseMove);
        window.removeEventListener('mouseup', onMouseUp);
        window.removeEventListener('blur', onTouchEnd);
      };
      const pickerObs = new MutationObserver(() => {
        if (!pickerGrid || !pickerGrid.isConnected) {
          cleanupPicker();
          pickerObs.disconnect();
        }
      });
      if (els.deckSubBody) pickerObs.observe(els.deckSubBody, { childList: true });

      els.deckSubBody.querySelectorAll('[data-new-deck-card]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (Date.now() < suppressClickUntil) return;
          const cid = btn.dataset.newDeckCard;
          if (!CARD_REGISTRY.has(cid)) return;
          if (draftCardIds.includes(cid)) {
            draftCardIds = draftCardIds.filter((id) => id !== cid);
          } else {
            draftCardIds.push(cid);
          }
          const isPicked = draftCardIds.includes(cid);
          btn.classList.toggle('is-selected', isPicked);
          btn.setAttribute('aria-pressed', isPicked ? 'true' : 'false');
          if (isPicked) {
            btn.classList.remove('is-just-picked');
            void btn.offsetWidth;
            btn.classList.add('is-just-picked');
            setTimeout(() => btn.classList.remove('is-just-picked'), 360);
            try { navigator.vibrate?.(8); } catch {}
          }
          const cntEl = document.getElementById('deckNewCardsCnt');
          if (cntEl) cntEl.textContent = String(draftCardIds.length);
          syncLivePreviewAndPatternSwatches();
        });
      });
    }

    document.getElementById('btnDeckSaveFinal')?.addEventListener('click', () => {
      const finalName = draftName.trim() || (state.lang === 'vi' ? 'Deck mới của tôi' : 'My New Deck');
      if (draftCardIds.length === 0) {
        showToast('Cần ít nhất 1 thẻ trong Deck');
        return;
      }
      if (existing) {
        existing.name = finalName;
        existing.colorId = draftColorId;
        existing.patternId = draftPatternId;
        existing.fontId = draftFontId;
        saveUserDecks();
        renderDeckHub();
        showToast('Đã lưu Deck');
        openDeckDetailView(existing.id, null, { replace: true });
      } else {
        const created = {
          id: `dk_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          name: finalName,
          skinId: 'ivory-edition',
          colorId: draftColorId,
          patternId: draftPatternId,
          fontId: draftFontId,
          cardIds: [...draftCardIds],
          isOriginal: false,
          createdAt: new Date().toISOString()
        };
        state.userDecks.push(created);
        saveUserDecks();
        renderDeckHub();
        showToast('Đã lưu Deck');
        openDeckDetailView(created.id, null, { replace: true });
      }
    });

    document.getElementById('btnDeckDeleteFinal')?.addEventListener('click', () => {
      if (!existing || existing.isOriginal) return;
      state.userDecks = state.userDecks.filter((d) => d.id !== existing.id);
      if (state.activeDeckId === existing.id) {
        state.activeDeckId = state.userDecks[0]?.id || 'deck_original';
        saveActiveDeckId();
        rebuildActiveCards();
      }
      saveUserDecks();
      renderDeckHub();
      showToast('Đã xóa Deck (dữ liệu thẻ vẫn nguyên vẹn)');
      closeDeckSubViewAll(false);
    });
  }

  /* --- Card Preview & Add-to-Deck Bottom Sheets --- */
  function renderCardPreviewSheet(cardId) {
    const card = getCardDef(cardId);
    if (!card) return;
    const engineObj = CARD_ENGINES[card.engine];
    const engineLbl = engineObj ? (engineObj.label[state?.lang || 'bi'] || engineObj.label.bi) : '';
    const lang = state?.lang || 'bi';
    const feats = (card.features && (card.features[lang] || card.features.bi || card.features.en)) || [];
    const containingDecks = (state.userDecks || []).filter((d) => (d.cardIds || []).includes(card.id));

    els.sheetBody.innerHTML = `
      <div class="card-preview-sheet">
        <div class="card-preview-top">
          <div class="card-preview-swatch-45" style="background:${card.themeColor};color:${card.ink};">
            <span class="card-preview-swatch-name">${escapeHtml(getCardLabel(card.id))}</span>
          </div>
          <div class="card-preview-head-info">
            <div class="card-preview-badge">${escapeHtml(engineLbl)}</div>
            <h3 class="card-preview-title">${escapeHtml(getCardLabel(card.id))}</h3>
            <p class="card-preview-tagline">${escapeHtml(getCardLocalizedField(card, 'tagline'))}</p>
            ${containingDecks.length > 0 ? `
              <div class="card-preview-in-decks">
                ${containingDecks.map((d) => `<span class="card-preview-deck-pill">${escapeHtml(d.name)}</span>`).join('')}
              </div>
            ` : ''}
          </div>
        </div>

        <p class="card-preview-purpose">${escapeHtml(getCardLocalizedField(card, 'purpose'))}</p>

        <div class="card-preview-feats">
          <div class="card-preview-feats-lbl">${escapeHtml(tr('Tính năng chính'))}</div>
          <ul class="card-preview-feats-list">
            ${feats.map((f) => `<li>${escapeHtml(f)}</li>`).join('')}
          </ul>
        </div>

        <div class="card-preview-actions">
          <button type="button" id="btnPreviewUseCard" class="deck-primary-btn">${escapeHtml(tr('Use This Card'))}</button>
          <button type="button" id="btnPreviewAddToDeck" class="deck-sec-btn">${escapeHtml(tr('Add to Deck'))}</button>
        </div>
      </div>
    `;

    document.getElementById('btnPreviewUseCard')?.addEventListener('click', () => {
      openTrialStageForCard(card.id);
    });
    document.getElementById('btnPreviewAddToDeck')?.addEventListener('click', () => {
      renderAddCardToDeckSheet(card.id);
    });
  }

  function renderAddCardToDeckSheet(cardId) {
    const card = getCardDef(cardId);
    if (!card) return;
    const decks = state.userDecks || [];

    els.sheetBody.innerHTML = `
      <div class="add-to-deck-sheet">
        <div class="cat-mgr-head" style="color:var(--ink);">
          <h3 class="cat-mgr-title">${escapeHtml(tr('Chọn Deck muốn thêm'))}</h3>
          <div class="cat-mgr-sub">${escapeHtml(getCardLabel(card.id))} · ${escapeHtml(tr('Dữ liệu của các Card vẫn được giữ nguyên 100%'))}</div>
        </div>
        <div class="menu-list">
          ${decks.map((d) => {
            const skin = resolveDeckStyle(d);
            const hasCard = (d.cardIds || []).includes(card.id);
            return `
              <button type="button" class="menu-item add-deck-row ${hasCard ? 'is-included' : ''}" data-toggle-deck-card="${escapeHtml(d.id)}">
                <span class="add-deck-row-left">
                  <span class="add-deck-mini-sq" style="background:${skin.bg};border-color:${skin.border};">
                    <span style="background:${skin.accent};"></span>
                  </span>
                  <span class="menu-item-name">${escapeHtml(d.name)}</span>
                </span>
                <span class="menu-item-desc">${hasCard ? '✓' : formatDeckCountLabel(d.cardIds.length)}</span>
              </button>
            `;
          }).join('')}
          <button type="button" id="btnAddCardNewDeck" class="menu-item add-deck-new-btn">
            <span class="menu-item-name">+ ${escapeHtml(tr('Tạo Deck mới'))}</span>
            <span class="menu-item-desc">${escapeHtml(getCardLabel(card.id))}</span>
          </button>
        </div>
        <div class="sheet-actions" style="grid-template-columns:1fr;margin-top:12px;">
          <button type="button" id="btnAddDeckDone" class="btn-icon-cancel" aria-label="Đóng">${ICON_CLOSE}</button>
        </div>
      </div>
    `;

    els.sheetBody.querySelectorAll('[data-toggle-deck-card]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const d = state.userDecks.find((x) => x.id === btn.dataset.toggleDeckCard);
        if (!d) return;
        const has = d.cardIds.includes(card.id);
        if (has) {
          if (d.cardIds.length <= 1) {
            showToast('Cần ít nhất 1 thẻ trong Deck');
            return;
          }
          d.cardIds = d.cardIds.filter((x) => x !== card.id);
        } else {
          d.cardIds.push(card.id);
        }
        saveUserDecks();
        if (state.activeDeckId === d.id && !state.trialCardId) {
          rebuildActiveCards();
        }
        renderDeckHub();
        if (els.deckSubView?.classList.contains('is-open')) renderTopDeckSubView();
        renderAddCardToDeckSheet(card.id);
      });
    });

    document.getElementById('btnAddCardNewDeck')?.addEventListener('click', () => {
      closeSheet();
      if (!state.isOverviewOpen) openOverview();
      setTimeout(() => openDeckEditorView(null, card.id), 160);
    });
    document.getElementById('btnAddDeckDone')?.addEventListener('click', closeSheet);
  }

  /* --- Share My Deck (1:1 Editorial Vinyl PNG + Privacy-Safe Deck Link Import) --- */
  function encodeSharedDeckParam(deck) {
    try {
      const style = resolveDeckStyle(deck);
      const payload = {
        n: String(deck?.name || 'Shared Deck').trim().slice(0, 40),
        s: getDeckSkin(deck?.skinId).id,
        co: style.colorId,
        pt: style.patternId,
        fn: style.fontId,
        c: sanitizeDeckCardIds(deck?.cardIds || [])
      };
      const utf8 = unescape(encodeURIComponent(JSON.stringify(payload)));
      return btoa(utf8).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    } catch {
      return '';
    }
  }

  function decodeSharedDeckParam(rawToken) {
    if (!rawToken || typeof rawToken !== 'string') return null;
    try {
      let b64 = rawToken.trim().replace(/-/g, '+').replace(/_/g, '/');
      while (b64.length % 4) b64 += '=';
      const jsonStr = decodeURIComponent(escape(atob(b64)));
      const parsed = JSON.parse(jsonStr);
      const cardIds = sanitizeDeckCardIds(parsed?.c);
      if (cardIds.length === 0) return null;
      return {
        id: `shared_${Date.now()}`,
        name: String(parsed?.n || 'Shared Deck').trim().slice(0, 40) || 'Shared Deck',
        skinId: DECK_SKINS.some((sk) => sk.id === parsed?.s) ? parsed.s : 'ivory-edition',
        colorId: DECK_COLOR_PALETTES.some((c) => c.id === parsed?.co) ? parsed.co : undefined,
        patternId: DECK_PATTERNS.some((p) => p.id === parsed?.pt) ? parsed.pt : undefined,
        fontId: DECK_FONTS.some((f) => f.id === parsed?.fn) ? parsed.fn : undefined,
        cardIds,
        isShared: true
      };
    } catch {
      return null;
    }
  }

  function buildShareDeckUrl(deck) {
    const token = encodeSharedDeckParam(deck);
    if (!token) return window.location.href;
    const base = `${window.location.origin}${window.location.pathname}`;
    return `${base}#deck=${token}`;
  }

  function extractIncomingSharedDeck() {
    try {
      const hash = String(window.location.hash || '');
      const mHash = hash.match(/deck=([A-Za-z0-9_-]+)/);
      if (mHash && mHash[1]) return decodeSharedDeckParam(mHash[1]);
      const qVal = new URLSearchParams(window.location.search).get('deck');
      if (qVal) return decodeSharedDeckParam(qVal);
    } catch {}
    return null;
  }

  function checkIncomingSharedDeckLink() {
    const shared = extractIncomingSharedDeck();
    if (!shared) return false;
    try {
      history.replaceState(null, '', `${window.location.pathname}${window.location.search}`);
    } catch {}
    if (!state.isOverviewOpen) {
      state.isOverviewOpen = true;
      renderDeckHub();
      els.overviewScreen.style.backgroundColor = '#FFFFFF';
      openFixedLayer(els.overviewScreen);
    }
    openDeckDetailView(shared.id, shared);
    return true;
  }

  async function generateDeckShareCard(deck) {
    const skin = resolveDeckStyle(deck);
    const W = 1080;
    const H = 1080; // Strict 1:1 Vinyl Album Cover ratio
    const pad = 48;
    const cardW = W - pad * 2;
    const cardH = H - pad * 2;
    const mono = 'ui-monospace, "SF Mono", Menlo, Monaco, Consolas, monospace';

    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    // Outer gallery matte backdrop
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, W, H);

    // 1:1 Vinyl Album Sleeve Surface
    drawRoundedRectPath(ctx, pad, pad, cardW, cardH, 48);
    ctx.fillStyle = skin.bg;
    ctx.fill();

    drawRoundedRectPath(ctx, pad, pad, cardW, cardH, 48);
    ctx.strokeStyle = skin.border;
    ctx.lineWidth = 3;
    ctx.stroke();

    // Layout-specific architectural artwork for 1:1 Share PNG
    ctx.save();
    drawRoundedRectPath(ctx, pad, pad, cardW, cardH, 48);
    ctx.clip();
    if (skin.layout === 'obi') {
      ctx.fillStyle = skin.accent;
      ctx.fillRect(pad, pad, 132, cardH);
      ctx.fillStyle = skin.accent2 || '#FAF6EE';
      ctx.globalAlpha = 0.88;
      ctx.font = `700 20px ${mono}`;
      ctx.save();
      ctx.translate(pad + 54, pad + cardH - 80);
      ctx.rotate(-Math.PI / 2);
      ctx.fillText("LAM'S PRESS · 33RPM", 0, 0);
      ctx.restore();
      ctx.globalAlpha = 1;
    } else if (skin.layout === 'diecut') {
      const vx = pad + cardW - 185;
      const vy = pad + 210;
      ctx.fillStyle = '#111113';
      ctx.beginPath();
      ctx.arc(vx, vy, 155, 0, Math.PI * 2);
      ctx.fill();
      [130, 108, 86].forEach((r) => {
        ctx.strokeStyle = 'rgba(255,255,255,0.14)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(vx, vy, r, 0, Math.PI * 2);
        ctx.stroke();
      });
      ctx.fillStyle = skin.accent;
      ctx.beginPath();
      ctx.arc(vx, vy, 58, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = skin.bg;
      ctx.beginPath();
      ctx.arc(vx, vy, 14, 0, Math.PI * 2);
      ctx.fill();
    } else if (skin.layout === 'swiss') {
      ctx.strokeStyle = skin.border;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(pad, pad + 310);
      ctx.lineTo(pad + cardW, pad + 310);
      ctx.moveTo(pad + cardW - 250, pad);
      ctx.lineTo(pad + cardW - 250, pad + cardH);
      ctx.stroke();
      ctx.fillStyle = skin.accent;
      ctx.beginPath();
      ctx.arc(pad + cardW - 125, pad + 185, 76, 0, Math.PI * 2);
      ctx.fill();
    } else if (skin.layout === 'bauhaus') {
      ctx.fillStyle = skin.accent;
      ctx.beginPath();
      ctx.arc(pad + cardW, pad + 80, 260, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = skin.accent2 || '#D99A2E';
      ctx.beginPath();
      ctx.arc(pad + cardW - 170, pad + 220, 96, 0, Math.PI * 2);
      ctx.fill();
    } else if (skin.layout === 'kraft') {
      drawRoundedRectPath(ctx, pad + 24, pad + 24, cardW - 48, cardH - 48, 32);
      ctx.strokeStyle = skin.accent;
      ctx.lineWidth = 3;
      ctx.globalAlpha = 0.72;
      ctx.stroke();
      ctx.globalAlpha = 1;
    } else if (skin.layout === 'diagonal') {
      ctx.fillStyle = skin.accent;
      ctx.globalAlpha = 0.16;
      ctx.beginPath();
      ctx.moveTo(pad + cardW * 0.38, pad);
      ctx.lineTo(pad + cardW, pad);
      ctx.lineTo(pad + cardW, pad + cardH);
      ctx.lineTo(pad + cardW * 0.76, pad + cardH);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 1;
    } else {
      // Classic clean left sleeve spine crease (no vinyl disc illustration)
      ctx.fillStyle = skin.ink;
      ctx.globalAlpha = 0.06;
      ctx.fillRect(pad + 34, pad + 2, 2.5, cardH - 4);
      ctx.globalAlpha = 1;
    }
    ctx.restore();

    const leftX = skin.layout === 'obi' ? (pad + 176) : (pad + 88);
    const rightX = pad + cardW - 76;
    const contentW = rightX - leftX;

    // Top Catalog Tag
    ctx.textBaseline = 'top';
    ctx.textAlign = 'left';
    ctx.font = `700 22px ${mono}`;
    ctx.fillStyle = skin.muted;
    ctx.fillText("LAM'S WIDGETS · VINYL DECK", leftX, pad + 64);

    // Accent bar + Deck Name
    ctx.fillStyle = skin.accent;
    ctx.fillRect(leftX, pad + 114, 72, 6);

    const deckTitle = String(deck?.name || 'My Deck').trim();
    const titlePx = deckTitle.length > 22 ? 52 : 64;
    const titleFontFace = skin.fontDef ? skin.fontDef.canvas : mono;
    const titleFontWeight = skin.fontDef ? skin.fontDef.weight : '700';
    ctx.font = `${titleFontWeight} ${titlePx}px ${titleFontFace}`;
    ctx.fillStyle = skin.ink;
    const titleLines = wrapCanvasText(ctx, deckTitle, contentW - 140).slice(0, 2);
    let y = pad + 140;
    titleLines.forEach((line) => {
      ctx.fillText(line, leftX, y);
      y += Math.round(titlePx * 1.18);
    });

    const cards = sanitizeDeckCardIds(deck?.cardIds || []).map((id) => getCardDef(id)).filter(Boolean);
    y += 8;
    ctx.font = `700 22px ${mono}`;
    ctx.fillStyle = skin.accent;
    ctx.fillText(`SIDE A · ${cards.length} ${cards.length === 1 ? 'CARD' : 'CARDS'}`, leftX, y);
    y += 52;

    // Hairline divider before Tracklist
    ctx.fillStyle = skin.border;
    ctx.fillRect(leftX, y, contentW, 2);
    y += 38;

    // Editorial Tracklist (1 column for <=6 cards, 2 balanced columns for >6 cards)
    const twoCols = cards.length > 6;
    const colGap = 42;
    const colW = twoCols ? Math.floor((contentW - colGap) / 2) : contentW;
    const rowsPerCol = twoCols ? Math.ceil(cards.length / 2) : cards.length;
    const availH = (pad + cardH - 96) - y;
    const rowH = Math.min(twoCols ? 74 : 84, Math.max(52, Math.floor(availH / Math.max(rowsPerCol, 1))));
    const itemPx = twoCols ? 24 : 28;

    cards.forEach((card, idx) => {
      const col = twoCols ? (idx < rowsPerCol ? 0 : 1) : 0;
      const row = twoCols ? (idx < rowsPerCol ? idx : idx - rowsPerCol) : idx;
      const rx = leftX + col * (colW + colGap);
      const ry = y + row * rowH;

      // Track number
      ctx.font = `700 20px ${mono}`;
      ctx.fillStyle = skin.muted;
      ctx.fillText(pad2(idx + 1), rx, ry + 5);

      // Card signature pastel dot
      ctx.fillStyle = card.themeColor;
      ctx.beginPath();
      ctx.arc(rx + 56, ry + 15, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = skin.border;
      ctx.lineWidth = 2;
      ctx.stroke();

      // Card name
      ctx.font = `700 ${itemPx}px ${mono}`;
      ctx.fillStyle = skin.ink;
      const label = getCardLabel(card.id) || card.label;
      let clipped = label;
      const maxLabelW = colW - 88;
      while (clipped.length > 3 && ctx.measureText(clipped).width > maxLabelW) {
        clipped = `${clipped.slice(0, -2)}…`;
      }
      ctx.fillText(clipped, rx + 82, ry + 2);
    });

    // Footer Signature
    const footerY = pad + cardH - 64;
    ctx.font = `700 20px ${mono}`;
    ctx.fillStyle = skin.muted;
    ctx.textAlign = 'left';
    ctx.fillText('1:1 DECK EDITION', leftX, footerY);
    ctx.textAlign = 'right';
    ctx.fillText("Lam's Widgets", rightX, footerY);
    ctx.textAlign = 'left';

    const dataUrl = canvas.toDataURL('image/png');
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
    return { dataUrl, blob };
  }

  async function openDeckSharePopup(deck) {
    if (!deck || !els.shareOverlay || !els.shareCard) return;
    const skin = resolveDeckStyle(deck);
    showToast('Đang tạo thẻ ảnh...');

    try {
      const { dataUrl, blob } = await generateDeckShareCard(deck);
      const filename = buildPhotoFileName(deck.name || 'my-deck', 'png');
      const shareUrl = buildShareDeckUrl(deck);

      els.shareCard.style.background = '#FFFFFF';
      els.shareCard.style.color = '#141416';
      els.shareCard.innerHTML = `
        <div class="share-preview-frame">
          <img class="share-preview-img" src="${dataUrl}" alt="${escapeHtml(deck.name)}" />
        </div>
        <div class="share-deck-link-note">${escapeHtml(tr('Link chỉ chứa cấu trúc thẻ & bìa — không chứa dữ liệu cá nhân'))}</div>
        <div class="share-deck-btns">
          <button type="button" id="shareDeckImgBtn" class="share-btn" style="background:${skin.accent};color:#FFFFFF;">
            ${ICON_PLANE}
            <span>${escapeHtml(tr('Chia sẻ ảnh bìa 1:1'))}</span>
          </button>
          <button type="button" id="shareDeckLinkBtn" class="share-btn" style="background:#F3F3F5;color:#141416;">
            ${ICON_COPY_MINI}
            <span>${escapeHtml(tr('Sao chép link cài Deck'))}</span>
          </button>
          <button type="button" id="shareCloseBtn" class="share-btn is-subtle-close">đóng</button>
        </div>
      `;

      document.getElementById('shareCloseBtn')?.addEventListener('click', closeSharePopup);
      document.getElementById('shareDeckImgBtn')?.addEventListener('click', async () => {
        if (blob && typeof File !== 'undefined' && navigator.share && navigator.canShare) {
          try {
            const file = new File([blob], filename, { type: 'image/png' });
            if (navigator.canShare({ files: [file] })) {
              await navigator.share({ files: [file] });
              return;
            }
          } catch (err) {
            if (err && err.name === 'AbortError') return;
          }
        }
        const a = document.createElement('a');
        a.href = dataUrl;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        showToast('Đã lưu ảnh thẻ');
      });

      document.getElementById('shareDeckLinkBtn')?.addEventListener('click', async () => {
        let ok = false;
        if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
          try { await navigator.clipboard.writeText(shareUrl); ok = true; } catch {}
        }
        if (!ok) {
          try {
            const ta = document.createElement('textarea');
            ta.value = shareUrl;
            ta.setAttribute('readonly', '');
            ta.style.position = 'fixed';
            ta.style.opacity = '0';
            document.body.appendChild(ta);
            ta.select();
            document.execCommand('copy');
            ta.remove();
          } catch {}
        }
        if (navigator.vibrate) navigator.vibrate(10);
        showDefineCopiedPopup();
      });

      openFixedLayer(els.shareOverlay);
    } catch {
      showToast('Không tạo được ảnh chia sẻ');
    }
  }

  /* --- 4-Step Editorial Onboarding Sequence (V88: Live Carousels, Merge Loop, Zero-Flicker Picker, Swipe & Arrows) --- */
  let activeOnbTimers = [];
  let activeOnbSwipeCleanup = null;

  function clearOnboardingTimers() {
    activeOnbTimers.forEach((t) => {
      clearTimeout(t);
      clearInterval(t);
    });
    activeOnbTimers = [];
  }

  function openOnboardingSequence(isReplay = false) {
    if (!els.onboardingOverlay || !els.onboardingInner) return;
    clearOnboardingTimers();
    if (typeof activeOnbSwipeCleanup === 'function') {
      activeOnbSwipeCleanup();
      activeOnbSwipeCleanup = null;
    }

    state.isOnboardingOpen = true;
    state.onboardingStep = -1; // Stage -1: "What's your language?" before 01/04..04/04
    state.onboardingPickedDeckId = isReplay ? state.activeDeckId : 'rec_qol';

    function closeOnboarding(targetDeckId = null) {
      clearOnboardingTimers();
      if (typeof activeOnbSwipeCleanup === 'function') {
        activeOnbSwipeCleanup();
        activeOnbSwipeCleanup = null;
      }
      markOnboardingSeen();
      state.isOnboardingOpen = false;
      closeFixedLayer(els.onboardingOverlay, 280);
      if (targetDeckId) {
        activateDeckAndOpenStage(targetDeckId);
      } else {
        if (!state.isOverviewOpen) {
          state.isOverviewOpen = true;
          renderDeckHub();
          els.overviewScreen.style.backgroundColor = '#FFFFFF';
          openFixedLayer(els.overviewScreen);
        } else {
          renderDeckHub();
        }
        setIosStatusBarColor('#FFFFFF', false);
      }
    }

    function goStep(delta) {
      const next = Math.max(-1, Math.min(3, state.onboardingStep + delta));
      if (next === state.onboardingStep) return;
      state.onboardingStep = next;
      renderStep();
    }

    // Full-screen swipe left/right between onboarding steps (ignoring swipe inside Step 1 carousel or Language Picker)
    let onbSwipeStart = null;
    const onTouchStartOnb = (e) => {
      if (state.onboardingStep < 0 || e.touches.length !== 1) { onbSwipeStart = null; return; }
      if (e.target.closest('.onb-carousel-stage')) { onbSwipeStart = null; return; }
      onbSwipeStart = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    };
    const onTouchEndOnb = (e) => {
      if (!onbSwipeStart || state.onboardingStep < 0 || e.changedTouches.length !== 1) return;
      const dx = e.changedTouches[0].clientX - onbSwipeStart.x;
      const dy = e.changedTouches[0].clientY - onbSwipeStart.y;
      onbSwipeStart = null;
      if (Math.abs(dx) > 46 && Math.abs(dx) > Math.abs(dy) * 1.35) {
        goStep(dx < 0 ? 1 : -1);
      }
    };
    els.onboardingOverlay.addEventListener('touchstart', onTouchStartOnb, { passive: true });
    els.onboardingOverlay.addEventListener('touchend', onTouchEndOnb, { passive: true });
    activeOnbSwipeCleanup = () => {
      els.onboardingOverlay.removeEventListener('touchstart', onTouchStartOnb);
      els.onboardingOverlay.removeEventListener('touchend', onTouchEndOnb);
    };

    function mountStep1Carousel() {
      const stage = document.getElementById('onbStep1Carousel');
      if (!stage) return;
      const items = ALL_CARDS;
      let idx = 0;
      const count = items.length;

      const buildSlots = () => {
        stage.innerHTML = items.map((c, i) => `
          <div class="onb-car-card" data-car-idx="${i}" style="background:${c.themeColor};color:${c.ink};">
            <span class="onb-car-dot"></span>
            <span class="onb-car-name">${escapeHtml(getCardLabel(c.id))}</span>
          </div>
        `).join('');
      };

      const applyPositions = () => {
        const elsList = stage.querySelectorAll('.onb-car-card');
        elsList.forEach((el, i) => {
          let rel = (i - idx + count) % count;
          if (rel > count / 2) rel -= count;
          el.classList.remove('is-pos-center', 'is-pos-left', 'is-pos-right', 'is-pos-far-left', 'is-pos-far-right', 'is-pos-hidden');
          if (rel === 0) el.classList.add('is-pos-center');
          else if (rel === -1) el.classList.add('is-pos-left');
          else if (rel === 1) el.classList.add('is-pos-right');
          else if (rel === -2) el.classList.add('is-pos-far-left');
          else if (rel === 2) el.classList.add('is-pos-far-right');
          else el.classList.add('is-pos-hidden');
        });
      };

      buildSlots();
      applyPositions();

      let autoId = 0;
      const restartAuto = () => {
        clearInterval(autoId);
        autoId = setInterval(() => {
          if (!document.body.contains(stage)) { clearInterval(autoId); return; }
          idx = (idx + 1) % count;
          applyPositions();
        }, 1500);
        activeOnbTimers.push(autoId);
      };
      restartAuto();

      // Interactive manual swipe or tap left/right card on carousel
      let dragStart = null;
      stage.addEventListener('touchstart', (e) => {
        if (e.touches.length !== 1) return;
        dragStart = { x: e.touches[0].clientX, y: e.touches[0].clientY };
        clearInterval(autoId);
      }, { passive: true });
      stage.addEventListener('touchend', (e) => {
        if (!dragStart || e.changedTouches.length !== 1) { restartAuto(); return; }
        const dx = e.changedTouches[0].clientX - dragStart.x;
        const dy = e.changedTouches[0].clientY - dragStart.y;
        dragStart = null;
        if (Math.abs(dx) > 24 && Math.abs(dx) > Math.abs(dy)) {
          idx = (idx + (dx < 0 ? 1 : -1) + count) % count;
          applyPositions();
        }
        restartAuto();
      }, { passive: true });
      stage.addEventListener('click', (e) => {
        const cardEl = e.target.closest('.onb-car-card');
        if (!cardEl) return;
        if (cardEl.classList.contains('is-pos-right')) {
          idx = (idx + 1) % count;
          applyPositions();
          restartAuto();
        } else if (cardEl.classList.contains('is-pos-left')) {
          idx = (idx - 1 + count) % count;
          applyPositions();
          restartAuto();
        }
      });
    }

    function mountStep2MergeLoop() {
      const cardsLayer = document.getElementById('onbMergeCardsLayer');
      const deckEl = document.getElementById('onbMergeDeckTarget');
      if (!cardsLayer || !deckEl) return;

      const waves = [
        ['todo', 'budget', 'soul'],
        ['eat', 'drink', 'watch'],
        ['listen', 'think', 'remember'],
        ['read', 'garden', 'define']
      ];
      let waveIdx = 0;

      const runWave = () => {
        if (!document.body.contains(cardsLayer)) return;
        const ids = waves[waveIdx % waves.length];
        waveIdx += 1;

        cardsLayer.innerHTML = ids.map((cid, i) => {
          const c = getCardDef(cid);
          if (!c) return '';
          return `
            <div class="onb-merge-card is-slot-${i}" style="background:${c.themeColor};color:${c.ink};">
              <span>${escapeHtml(getCardLabel(c.id))}</span>
            </div>
          `;
        }).join('');

        // 1) Pop-up float-up fade-in
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            if (!document.body.contains(cardsLayer)) return;
            cardsLayer.querySelectorAll('.onb-merge-card').forEach((el) => el.classList.add('is-floating'));
          });
        });

        // 2) Hover 1.5s, then fly & merge cleanly into the stationary Deck
        const tMerge = setTimeout(() => {
          if (!document.body.contains(cardsLayer)) return;
          cardsLayer.querySelectorAll('.onb-merge-card').forEach((el) => {
            el.classList.remove('is-floating');
            el.classList.add('is-merging');
          });
          const tPulse = setTimeout(() => {
            if (!document.body.contains(deckEl)) return;
            deckEl.classList.remove('is-absorbing');
            void deckEl.offsetWidth;
            deckEl.classList.add('is-absorbing');
          }, 340);
          activeOnbTimers.push(tPulse);
        }, 1750);

        // 3) Launch next fresh wave after merge completes
        const tNext = setTimeout(() => {
          runWave();
        }, 2850);

        activeOnbTimers.push(tMerge, tNext);
      };

      runWave();
    }

    function renderStep() {
      clearOnboardingTimers();
      const step = state.onboardingStep;

      // Pre-Onboarding Stage (-1): "What's your language?" (Tiếng Việt / English with smooth float-up fade-in)
      if (step === -1) {
        const curLang = state.lang === 'en' ? 'en' : 'vi';
        els.onboardingInner.innerHTML = `
          <div class="onb-top-bar">
            <span class="onb-kicker">Lam's Widgets</span>
            <span></span>
          </div>

          <div class="onb-lang-stage">
            <h2 class="onb-lang-title">What's your language?</h2>
            <div class="onb-lang-btns">
              <button type="button" class="onb-lang-btn is-delay-1 ${curLang === 'vi' ? 'is-current' : ''}" data-onb-lang="vi">
                <span class="onb-lang-btn-name">Tiếng Việt</span>
                <span class="onb-lang-btn-arrow">→</span>
              </button>
              <button type="button" class="onb-lang-btn is-delay-2 ${curLang === 'en' ? 'is-current' : ''}" data-onb-lang="en">
                <span class="onb-lang-btn-name">English</span>
                <span class="onb-lang-btn-arrow">→</span>
              </button>
            </div>
          </div>

          <div class="onb-lang-foot-spacer" aria-hidden="true"></div>
        `;

        els.onboardingInner.querySelectorAll('[data-onb-lang]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const chosen = btn.dataset.onbLang === 'en' ? 'en' : 'vi';
            applyLanguageChange(chosen, { silent: true });
            if (navigator.vibrate) navigator.vibrate(10);
            state.onboardingStep = 0;
            renderStep();
          });
        });
        return;
      }

      const isEn = state.lang === 'en';
      const origDeck = (state.userDecks || []).find((d) => d.isOriginal) || state.userDecks[0] || buildDefaultOriginalDeck();
      const quickDecks = [...RECOMMEND_DECKS, origDeck];

      let visualHtml = '';
      let copyHtml = '';

      if (step === 0) {
        visualHtml = `<div id="onbStep1Carousel" class="onb-carousel-stage" aria-label="Cards showcase"></div>`;
        copyHtml = `
          <div class="onb-step1-headline">
            <div class="onb-step1-line1">${escapeHtml(isEn ? 'All of your needs' : 'Mọi nhu cầu của bạn')}</div>
            <div class="onb-step1-line2">${escapeHtml(isEn ? 'In one single space' : 'Trong một không gian duy nhất')}</div>
          </div>
        `;
      } else if (step === 1) {
        const sampleDeck = RECOMMEND_DECKS[0];
        visualHtml = `
          <div class="onb-merge-stage">
            <div id="onbMergeCardsLayer" class="onb-merge-cards-layer"></div>
            <div id="onbMergeDeckTarget" class="onb-merge-deck-target">
              ${buildVinylCoverHtml(sampleDeck, { size: 'md', catalogTag: 'DECK' })}
            </div>
          </div>
        `;
        copyHtml = `
          <h2 class="onb-title">Deck and Card</h2>
          <p class="onb-body">${escapeHtml(isEn
            ? 'Each Card represents one need in your daily life. A Deck is where you curate and choose the Cards you use. Switching between Decks never loses or changes your Card data.'
            : 'Mỗi thẻ bài đại diện cho 1 nhu cầu của bạn trong cuộc sống. Và Deck là nơi bạn tự sắp xếp và lựa chọn các thẻ bài mình sẽ sử dụng. Việc chuyển giữa các Deck sẽ không làm mất hay thay đổi thông tin thẻ bài của bạn.'
          )}</p>
        `;
      } else if (step === 2) {
        visualHtml = `
          <div class="onb-art-stage is-step-3">
            <div class="onb-search-mock">
              <span class="onb-search-pill">⌕ ${escapeHtml(isEn ? 'search: budget, movies, soul...' : 'tìm: chi tiêu, phim, nhắc nhở...')}</span>
              <div class="onb-flow-chips">
                <span style="background:#F3EFFC;color:#221836;">${escapeHtml(getCardLabel('watch'))}</span>
                <span class="onb-flow-plus">+</span>
                <span class="onb-flow-deck-tag">${escapeHtml(isEn ? 'Add to Deck ✓' : 'Thêm vào Deck ✓')}</span>
              </div>
            </div>
          </div>
        `;
        copyHtml = `
          <h2 class="onb-title">${escapeHtml(isEn ? 'Explore, search\n& build your Deck' : 'Tìm & lắp ráp\nDeck của riêng bạn').replace(/\n/g, '<br/>')}</h2>
          <p class="onb-body">${escapeHtml(isEn
            ? 'Use Search or Explore to discover cards by need, try any card instantly, and add it to your personal Decks.'
            : 'Dùng Search hoặc Explore để tìm đúng thẻ theo nhu cầu (ăn uống, ghi chú, chi tiêu...), dùng thử ngay và bấm Thêm vào Deck để lắp thành bộ thẻ của riêng bạn.'
          )}</p>
        `;
      } else {
        const pickedDeck = quickDecks.find((d) => d.id === state.onboardingPickedDeckId) || quickDecks[0];
        state.onboardingPickedDeckId = pickedDeck.id;
        const pickedCardNames = sanitizeDeckCardIds(pickedDeck.cardIds).map((cid) => getCardLabel(cid)).join(' · ');

        copyHtml = `
          <div class="onb-step4-pinned-top">
            <h2 class="onb-title is-compact">${escapeHtml(isEn ? 'Pick a Deck to begin' : 'Chọn 1 Deck để bắt đầu')}</h2>
            <div class="onb-pick-grid" id="onbPickGrid">
              ${quickDecks.map((d) => {
                const sel = d.id === pickedDeck.id;
                return `
                  <button type="button" class="onb-pick-item ${sel ? 'is-selected' : ''}" data-onb-pick="${escapeHtml(d.id)}">
                    ${buildVinylCoverHtml(d, { size: 'sm', isActive: sel, catalogTag: d.isOriginal ? 'ALL 12' : 'REC' })}
                    <span class="onb-pick-name">${escapeHtml(d.name)}</span>
                  </button>
                `;
              }).join('')}
            </div>
          </div>
          <div id="onbPickedDescBox" class="onb-picked-desc-box">
            <div id="onbPickedDescTitle" class="onb-picked-desc-title">${escapeHtml(pickedDeck.name)}</div>
            <div id="onbPickedDescScroll" class="onb-picked-desc-scroll">
              <div id="onbPickedDescText" class="onb-picked-desc-text">${escapeHtml(getDeckDescriptionText(pickedDeck))}</div>
              <div class="onb-picked-cards-heading">${escapeHtml(isEn ? 'Cards inside this deck' : 'Các thẻ trong Deck này')}</div>
              <div id="onbPickedDescCards" class="onb-picked-desc-cards">${escapeHtml(pickedCardNames)}</div>
            </div>
          </div>
        `;
      }

      els.onboardingInner.innerHTML = `
        <div class="onb-top-bar">
          <span class="onb-kicker">${pad2(step + 1)} / 04</span>
          <button type="button" id="btnOnbSkip" class="onb-skip-btn">${escapeHtml(isEn ? 'Skip' : 'Bỏ qua')}</button>
        </div>

        <div class="onb-stage-slide is-entering ${step === 3 ? 'is-step-4-pinned' : ''}">
          ${visualHtml}
          ${copyHtml}
        </div>

        <div class="onb-footer">
          <div class="onb-dots">
            ${[0, 1, 2, 3].map((i) => `<span class="onb-dot ${i === step ? 'is-active' : ''}"></span>`).join('')}
          </div>
          <div class="onb-nav-row">
            <button type="button" id="btnOnbPrev" class="onb-arrow-btn" aria-label="${escapeHtml(isEn ? 'Previous' : 'Bước trước')}">‹</button>
            ${step < 3 ? `
              <button type="button" id="btnOnbNext" class="deck-primary-btn onb-cta-btn">${escapeHtml(isEn ? 'Next' : 'Tiếp theo')}</button>
            ` : `
              <button type="button" id="btnOnbStart" class="deck-primary-btn onb-cta-btn">${escapeHtml(isEn ? 'Use this Deck' : 'Dùng Deck này')}</button>
            `}
            <button type="button" id="btnOnbNextArrow" class="onb-arrow-btn" ${step === 3 ? 'disabled' : ''} aria-label="${escapeHtml(isEn ? 'Next' : 'Bước tiếp theo')}">›</button>
          </div>
        </div>
      `;

      document.getElementById('btnOnbSkip')?.addEventListener('click', () => closeOnboarding(null));
      document.getElementById('btnOnbPrev')?.addEventListener('click', () => goStep(-1));
      document.getElementById('btnOnbNext')?.addEventListener('click', () => goStep(1));
      document.getElementById('btnOnbNextArrow')?.addEventListener('click', () => goStep(1));
      document.getElementById('btnOnbStart')?.addEventListener('click', () => {
        closeOnboarding(state.onboardingPickedDeckId || origDeck.id);
      });

      if (step === 0) {
        mountStep1Carousel();
      } else if (step === 1) {
        mountStep2MergeLoop();
      } else if (step === 3) {
        const descScrollEl = document.getElementById('onbPickedDescScroll');
        const syncDescOverflow = () => {
          if (!descScrollEl) return;
          const overflows = descScrollEl.scrollHeight > descScrollEl.clientHeight + 4;
          const atBottom = descScrollEl.scrollTop + descScrollEl.clientHeight >= descScrollEl.scrollHeight - 6;
          descScrollEl.classList.toggle('has-overflow', overflows && !atBottom);
        };
        if (descScrollEl) {
          descScrollEl.addEventListener('scroll', syncDescOverflow, { passive: true });
          requestAnimationFrame(syncDescOverflow);
        }

        // Zero-flicker & zero-jump in-place selection update (pinned grid + fixed-height scrollable desc box!)
        els.onboardingInner.querySelectorAll('[data-onb-pick]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const pickedId = btn.dataset.onbPick;
            if (pickedId === state.onboardingPickedDeckId) return;
            state.onboardingPickedDeckId = pickedId;
            els.onboardingInner.querySelectorAll('[data-onb-pick]').forEach((b) => {
              const isSel = b.dataset.onbPick === pickedId;
              b.classList.toggle('is-selected', isSel);
              b.querySelector('.vinyl-cover')?.classList.toggle('is-active-cover', isSel);
            });
            const nextDeck = quickDecks.find((d) => d.id === pickedId);
            if (nextDeck) {
              const tEl = document.getElementById('onbPickedDescTitle');
              const cEl = document.getElementById('onbPickedDescCards');
              const dEl = document.getElementById('onbPickedDescText');
              if (tEl) tEl.textContent = nextDeck.name;
              if (cEl) cEl.textContent = sanitizeDeckCardIds(nextDeck.cardIds).map((cid) => getCardLabel(cid)).join(' · ');
              if (dEl) dEl.textContent = getDeckDescriptionText(nextDeck);
              if (descScrollEl) {
                descScrollEl.scrollTop = 0;
                requestAnimationFrame(syncDescOverflow);
              }
            }
          });
        });
      }
    }

    renderStep();
    openFixedLayer(els.onboardingOverlay);
    setIosStatusBarColor('#FFFFFF', false);
  }

  /* ==================== SPLASH & INIT ==================== */
  function runSplashSequence(startInOverview = false) {
    // Always keep cold-boot loading screen pure white (#FFFFFF) with Lam's Widgets
    document.documentElement.style.setProperty('--splash-bg', '#FFFFFF');
    setIosStatusBarColor('#FFFFFF', false);

    // Trigger pure-CSS slow float-up fade-in (1.3s–1.38s) on next painted frame
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        els.splash?.classList.add('is-shown');
      });
    });

    // Linger calmly on Lam's Widgets, then fade title away cleanly BEFORE revealing Deck Hub / Onboarding
    setTimeout(() => {
      isSplashActive = false;
      const incomingShared = extractIncomingSharedDeck();
      const shouldShowOnboarding = startInOverview && !incomingShared && !hasSeenOnboarding();

      if (startInOverview && els.overviewScreen) {
        clearOverviewStatusTimers();
        state.isOverviewOpen = true;
        resetOverviewSearch();
        renderDeckHub();
        els.overviewScreen.style.backgroundColor = '#FFFFFF';
        openFixedLayer(els.overviewScreen);
        if (shouldShowOnboarding) {
          openOnboardingSequence(false);
        }
        setIosStatusBarColor('#FFFFFF', false);
      } else {
        const activeObj = CARDS[state.activeCard];
        if (activeObj) applyCardThemeClass(activeObj);
        resyncActiveCardStatusBar(true);
      }
      els.splash?.classList.remove('is-shown');
      els.splash?.classList.add('is-title-leaving');

      setTimeout(() => {
        els.splash?.classList.add('is-leaving');
        els.app?.classList.add('is-ready');
      }, 250);

      setTimeout(() => {
        els.splash?.classList.add('is-gone');
        els.splash?.classList.remove('is-leaving', 'is-title-leaving');
        if (incomingShared) {
          checkIncomingSharedDeckLink();
        } else if (startInOverview && (state.isOverviewOpen || state.isOnboardingOpen)) {
          setIosStatusBarColor('#FFFFFF', false);
        } else {
          resyncActiveCardStatusBar(true);
        }
        checkSoulWateringReminder();
      }, 780);
    }, 2150);
  }

  els.btnPlus.addEventListener('click', () => openSheet('income'));
  els.btnMinus.addEventListener('click', () => openSheet('expense'));
  if (els.btnBudgetUndo) els.btnBudgetUndo.addEventListener('click', undoBudget);
  if (els.btnBudgetRedo) els.btnBudgetRedo.addEventListener('click', redoBudget);
  els.btnAddTodo.addEventListener('click', () => openSheet('add-todo', { dateKey: getActiveTodoViewDateKey() }));
  if (els.btnTodoPrevDay) els.btnTodoPrevDay.addEventListener('click', () => shiftTodoViewDate(-1));
  if (els.btnTodoNextDay) els.btnTodoNextDay.addEventListener('click', () => shiftTodoViewDate(1));
  if (els.btnTodoDateBox) els.btnTodoDateBox.addEventListener('click', () => openSheet('pick-todo-date'));
  els.btnAddEat.addEventListener('click', () => openSheet('place-eat', null));
  els.btnAddDrink.addEventListener('click', () => openSheet('place-drink', null));
  els.btnAddWatch.addEventListener('click', () => openSheet('place-watch', null));
  els.btnAddListen.addEventListener('click', () => openSheet('place-listen', null));
  if (els.btnAddRead) els.btnAddRead.addEventListener('click', () => openSheet('place-read', null));
  if (els.btnAddRemember) els.btnAddRemember.addEventListener('click', () => openSheet('place-remember', null));
  if (els.btnAddThink) els.btnAddThink.addEventListener('click', () => openSheet('think-form', null));
  if (els.btnAddGarden) els.btnAddGarden.addEventListener('click', () => openSheet('garden-form', null));
  if (els.btnAddDefine) els.btnAddDefine.addEventListener('click', () => openSheet('define-form', null));
  if (els.btnGardenEnableNotif) els.btnGardenEnableNotif.addEventListener('click', () => requestGardenNotificationPermission());
  if (els.btnSoulRemindOpen) {
    els.btnSoulRemindOpen.addEventListener('click', () => {
      dismissSoulWaterReminderBanner();
      const soulIdx = CARDS.findIndex((c) => c.id === 'soul');
      if (soulIdx !== -1) {
        if (state.isOverviewOpen) closeOverview(soulIdx);
        else if (state.isDeckCardsOpen) closeDeckCardsOverview(soulIdx);
        else if (soulIdx !== state.activeCard) switchCard(soulIdx, soulIdx > state.activeCard ? 1 : -1, true);
      } else {
        openTrialStageForCard('soul');
      }
    });
  }
  if (els.btnBackToHub) {
    els.btnBackToHub.addEventListener('click', () => {
      if (state.trialCardId) openOverview();
      else openDeckCardsOverview();
    });
  }
  if (els.btnDeckCardsToHub) {
    els.btnDeckCardsToHub.addEventListener('click', () => openOverview());
  }
  if (els.btnTrialAddToDeck) {
    els.btnTrialAddToDeck.addEventListener('click', () => {
      const cid = state.trialCardId || CARDS[state.activeCard]?.id;
      if (cid) openSheet('add-card-to-deck', cid);
    });
  }
  if (els.btnDeckSubBack) {
    els.btnDeckSubBack.addEventListener('click', () => popDeckSubView());
  }
  window.addEventListener('hashchange', () => {
    checkIncomingSharedDeckLink();
  });
  if (els.btnSoulRemindClose) {
    els.btnSoulRemindClose.addEventListener('click', (e) => {
      e.stopPropagation();
      dismissSoulWaterReminderBanner();
    });
  }
  els.btnMenu.addEventListener('click', () => openSheet('menu'));
  if (els.btnOverviewSearch) {
    els.btnOverviewSearch.addEventListener('click', (e) => {
      e.stopPropagation();
      setOverviewSearchOpen(!state.isOverviewSearchOpen, { clearQuery: true });
    });
  }
  if (els.overviewScreen) {
    els.overviewScreen.addEventListener('click', (e) => {
      if (!state.isOverviewSearchOpen) return;
      if (
        e.target.closest('#overviewSearchBar') ||
        e.target.closest('.overview-footer-btns') ||
        e.target.closest('.hub-deck-btn') ||
        e.target.closest('.card-tile-45') ||
        e.target.closest('.card-tile-45-item') ||
        e.target.closest('#btnHubOpenCurrentDeck') ||
        e.target.closest('#btnHubExplore') ||
        e.target.closest('.hub-area-box') ||
        e.target.closest('.hub-vinyl-shelf-box') ||
        e.target.closest('.vinyl-shelf-item')
      ) {
        return;
      }
      if (!state.overviewSearchQuery) {
        setOverviewSearchOpen(false, { clearQuery: false });
      }
    });
  }
  if (els.overviewSearchInput) {
    // Prevent iOS WebKit from panning the entire fixed overview grid upward when tapping the bottom-docked search input:
    // summon the keyboard via the top-pinned `#iosFocusProxy` first (0px viewport pan!), then transfer focus once lifted above keyboard.
    let ovSearchTouchStart = null;
    let ovProxyHandoffTimer = 0;

    if (els.iosFocusProxy) {
      els.iosFocusProxy.addEventListener('input', () => {
        if (!state.isOverviewOpen || !state.isOverviewSearchOpen || !els.overviewSearchInput) return;
        const chunk = els.iosFocusProxy.value;
        if (!chunk) return;
        els.iosFocusProxy.value = '';
        els.overviewSearchInput.value += chunk;
        els.overviewSearchInput.dispatchEvent(new Event('input', { bubbles: true }));
      });
      els.iosFocusProxy.addEventListener('keydown', (e) => {
        if (!state.isOverviewOpen || !state.isOverviewSearchOpen) return;
        if (e.key === 'Enter') {
          e.preventDefault();
          const matchedCards = getFilteredOverviewCards();
          if (matchedCards.length > 0) openCardDetailView(matchedCards[0].card.id);
        } else if (e.key === 'Backspace' && !els.iosFocusProxy.value && els.overviewSearchInput.value) {
          e.preventDefault();
          els.overviewSearchInput.value = els.overviewSearchInput.value.slice(0, -1);
          els.overviewSearchInput.dispatchEvent(new Event('input', { bubbles: true }));
        }
      });

      els.overviewSearchInput.addEventListener('touchstart', (e) => {
        if (e.touches.length === 1) {
          ovSearchTouchStart = { x: e.touches[0].clientX, y: e.touches[0].clientY };
        } else {
          ovSearchTouchStart = null;
        }
      }, { passive: true });

      els.overviewSearchInput.addEventListener('touchend', (e) => {
        if (!ovSearchTouchStart || e.changedTouches.length !== 1) return;
        const dx = e.changedTouches[0].clientX - ovSearchTouchStart.x;
        const dy = e.changedTouches[0].clientY - ovSearchTouchStart.y;
        ovSearchTouchStart = null;
        if (Math.hypot(dx, dy) > 12) return;
        if (document.documentElement.classList.contains('is-kb-open') || document.activeElement === els.overviewSearchInput) {
          return;
        }
        e.preventDefault();
        clearTimeout(ovProxyHandoffTimer);
        els.iosFocusProxy.value = '';
        els.iosFocusProxy.focus({ preventScroll: true });

        const finishHandoff = () => {
          ovProxyHandoffTimer = 0;
          if (!state.isOverviewOpen || !state.isOverviewSearchOpen || document.activeElement !== els.iosFocusProxy) return;
          els.overviewSearchInput.focus({ preventScroll: true });
          const len = els.overviewSearchInput.value.length;
          try { els.overviewSearchInput.setSelectionRange(len, len); } catch {}
        };
        ovProxyHandoffTimer = setTimeout(finishHandoff, 320);
      }, { passive: false });
    }

    els.overviewSearchInput.addEventListener('input', () => {
      state.overviewSearchQuery = els.overviewSearchInput.value;
      if (els.overviewSearchClear) {
        els.overviewSearchClear.classList.toggle('is-hidden', !state.overviewSearchQuery);
      }
      renderOverviewGrid();
    });
    els.overviewSearchInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        const matchedCards = getFilteredOverviewCards();
        if (matchedCards.length > 0) openCardDetailView(matchedCards[0].card.id);
      }
    });
  }
  if (els.overviewSearchClear) {
    els.overviewSearchClear.addEventListener('mousedown', (e) => e.preventDefault());
    els.overviewSearchClear.addEventListener('click', () => {
      state.overviewSearchQuery = '';
      if (els.overviewSearchInput) {
        els.overviewSearchInput.value = '';
        if (document.documentElement.classList.contains('is-kb-open')) {
          els.overviewSearchInput.focus({ preventScroll: true });
        }
      }
      els.overviewSearchClear.classList.add('is-hidden');
      renderOverviewGrid();
    });
  }
  if (els.btnOverviewSettings) {
    els.btnOverviewSettings.addEventListener('click', () => {
      if (state.isOverviewSearchOpen && !state.overviewSearchQuery) {
        setOverviewSearchOpen(false, { clearQuery: false });
      }
      openSheet('backup');
    });
  }
  if (els.btnSearchCollections) {
    els.btnSearchCollections.addEventListener('click', () => {
      if (state.activeModalType === 'think-gallery') {
        state.isThinkSearchOpen = !state.isThinkSearchOpen;
        els.btnSearchCollections.classList.toggle('is-active-tool', state.isThinkSearchOpen);
        const bar = document.getElementById('colSearchBar');
        if (bar) bar.classList.toggle('is-hidden', !state.isThinkSearchOpen);
        if (state.isThinkSearchOpen) {
          setTimeout(() => document.getElementById('colSearchInput')?.focus(), 40);
        }
        return;
      }
      if (state.activeModalType === 'garden-collections') {
        state.isGardenSearchOpen = !state.isGardenSearchOpen;
        els.btnSearchCollections.classList.toggle('is-active-tool', state.isGardenSearchOpen);
        const bar = document.getElementById('colSearchBar');
        if (bar) bar.classList.toggle('is-hidden', !state.isGardenSearchOpen);
        if (state.isGardenSearchOpen) {
          setTimeout(() => document.getElementById('colSearchInput')?.focus(), 40);
        } else {
          state.isGardenFilterDdOpen = false;
          const wrap = document.getElementById('colFilterWrap');
          if (wrap) wrap.classList.remove('is-open');
        }
        return;
      }
      if (state.activeModalType === 'define-collections') {
        state.isDefineSearchOpen = !state.isDefineSearchOpen;
        els.btnSearchCollections.classList.toggle('is-active-tool', state.isDefineSearchOpen);
        const bar = document.getElementById('colSearchBar');
        if (bar) bar.classList.toggle('is-hidden', !state.isDefineSearchOpen);
        if (state.isDefineSearchOpen) {
          setTimeout(() => document.getElementById('colSearchInput')?.focus(), 40);
        }
        return;
      }
      if (state.activeModalType !== 'collections') return;
      state.isColSearchOpen = !state.isColSearchOpen;
      els.btnSearchCollections.classList.toggle('is-active-tool', state.isColSearchOpen);
      const bar = document.getElementById('colSearchBar');
      if (bar) bar.classList.toggle('is-hidden', !state.isColSearchOpen);
      if (state.isColSearchOpen) {
        setTimeout(() => document.getElementById('colSearchInput')?.focus(), 40);
      } else {
        state.isColFilterDdOpen = false;
        const wrap = document.getElementById('colFilterWrap');
        if (wrap) wrap.classList.remove('is-open');
      }
    });
  }
  if (els.btnManageCats) {
    els.btnManageCats.addEventListener('click', () => {
      if (state.activeCollectionsKind && PLACE_THEMES[state.activeCollectionsKind]) {
        openSheet('manage-cats', { kind: state.activeCollectionsKind });
      }
    });
  }
  if (els.btnSoulBook) {
    els.btnSoulBook.addEventListener('click', () => {
      openKnowYourGardenModal();
    });
  }
  if (els.btnTrashCollections) {
    els.btnTrashCollections.addEventListener('click', () => {
      if (state.activeModalType === 'soul-gallery') {
        openSoulTrashModal('plants');
        return;
      }
      if (state.activeCollectionsKind && PLACE_THEMES[state.activeCollectionsKind]) {
        openPlaceTrashModal(state.activeCollectionsKind);
      }
    });
  }
  if (els.btnDetailFav) {
    els.btnDetailFav.addEventListener('click', toggleDetailFavorite);
  }
  if (els.btnDetailShare) {
    els.btnDetailShare.addEventListener('click', openShareCardPopup);
  }
  if (els.shareOverlay) {
    els.shareOverlay.addEventListener('click', (e) => {
      if (e.target === els.shareOverlay) closeSharePopup();
    });
  }
  els.btnCloseModal.addEventListener('click', closeModal);
  els.btnCloseOrbit.addEventListener('click', closeOrbitSpinner);
  els.btnSurpriseMe.addEventListener('click', spinOrbit);
  els.btnClearTodoFilter.addEventListener('click', () => { state.todoFilterDoneOnly = false; renderTodos(); });
  els.todoList.addEventListener('scroll', updateTodoOverflowMask, { passive: true });
  els.eatGrid.addEventListener('scroll', () => updatePlacesOverflowMask('eat'), { passive: true });
  els.drinkGrid.addEventListener('scroll', () => updatePlacesOverflowMask('drink'), { passive: true });
  els.watchGrid.addEventListener('scroll', () => updatePlacesOverflowMask('watch'), { passive: true });
  els.listenGrid.addEventListener('scroll', () => updatePlacesOverflowMask('listen'), { passive: true });
  if (els.readGrid) els.readGrid.addEventListener('scroll', () => updatePlacesOverflowMask('read'), { passive: true });
  if (els.rememberGrid) els.rememberGrid.addEventListener('scroll', () => updatePlacesOverflowMask('remember'), { passive: true });
  if (els.thinkList) els.thinkList.addEventListener('scroll', updateThinkOverflowMask, { passive: true });
  if (els.gardenList) els.gardenList.addEventListener('scroll', updateGardenOverflowMask, { passive: true });
  els.overlay.addEventListener('click', (e) => {
    if (e.target === els.overlay || e.target.classList.contains('overlay-backdrop')) closeSheet();
  });
  els.winnerOverlay.addEventListener('click', (e) => { if (e.target === els.winnerOverlay) closeWinnerPopup(); });
  if (els.confirmPopupOverlay) {
    els.confirmPopupOverlay.addEventListener('click', (e) => {
      if (e.target === els.confirmPopupOverlay) closeConfirmPopup();
    });
  }
  if (els.btnPencilGuideSkip) {
    els.btnPencilGuideSkip.addEventListener('click', (e) => {
      e.stopPropagation();
      stopPencilGuide();
    });
  }
  if (els.pencilGuideOverlay) {
    els.pencilGuideOverlay.addEventListener('click', (e) => {
      if (e.target.closest('#btnPencilGuideSkip')) return;
      advancePencilGuide();
    });
  }
  window.addEventListener('resize', () => {
    if (activePencilGuide) renderCurrentPencilGuideStep();
    if (cropSession && typeof cropSession.layoutCropFrame === 'function') cropSession.layoutCropFrame();
  });

  // Full-Screen Photo Lightbox interactions (close, double-tap zoom, swipe left/right)
  if (els.photoSaveMenuOverlay) {
    els.photoSaveMenuOverlay.addEventListener('click', (e) => {
      if (e.target === els.photoSaveMenuOverlay) closePhotoSaveMenuPopup();
    });
  }
  if (els.btnPhotoFullSave) {
    els.btnPhotoFullSave.addEventListener('click', (e) => {
      e.stopPropagation();
      if (!fullPhotoCtx || !Array.isArray(fullPhotoCtx.photos)) return;
      const src = fullPhotoCtx.photos[fullPhotoCtx.index];
      if (!src) return;
      const ready = fullPhotoCtx.readyFile ||
        (String(src).startsWith('data:image/') ? dataUrlToImageFile(src, 'lams-photo') : tryExtractFileFromLoadedImgEl(els.photoFullImg, 'lams-photo'));
      if (ready) {
        triggerSaveImageFileToDevice(ready, src, { isAutoCamera: false });
      } else {
        openPhotoSaveMenuPopup(src, els.photoFullImg);
      }
    });
  }
  if (els.btnPhotoFullClose) {
    els.btnPhotoFullClose.addEventListener('click', closeFullScreenPhotoViewer);
  }
  if (els.photoFullStage) {
    let pfTouchX = null;
    let pfLastTap = 0;
    els.photoFullStage.addEventListener('click', (e) => {
      if (e.target === els.photoFullStage) {
        closeFullScreenPhotoViewer();
        return;
      }
      if (e.target === els.photoFullImg) {
        const now = Date.now();
        if (now - pfLastTap < 300) {
          els.photoFullImg.classList.toggle('is-zoomed');
          pfLastTap = 0;
        } else {
          pfLastTap = now;
        }
      }
    });
    els.photoFullStage.addEventListener('touchstart', (e) => {
      if (e.touches.length === 1) pfTouchX = e.touches[0].clientX;
    }, { passive: true });
    els.photoFullStage.addEventListener('touchend', (e) => {
      if (pfTouchX === null || !fullPhotoCtx || fullPhotoCtx.photos.length <= 1) { pfTouchX = null; return; }
      if (els.photoFullImg?.classList.contains('is-zoomed')) { pfTouchX = null; return; }
      const dx = e.changedTouches[0].clientX - pfTouchX;
      pfTouchX = null;
      if (Math.abs(dx) > 44) {
        const len = fullPhotoCtx.photos.length;
        fullPhotoCtx.index = (fullPhotoCtx.index + (dx < 0 ? 1 : -1) + len) % len;
        renderFullPhotoView();
      }
    }, { passive: true });
  }

  // Interactive Image Cropper touch / mouse / slider controls
  if (els.btnCropCancel) els.btnCropCancel.addEventListener('click', () => finishImageCropper(null));
  if (els.btnCropOriginal) els.btnCropOriginal.addEventListener('click', () => {
    if (!cropSession) return;
    const s = cropSession;
    finishImageCropper({ dataUrl: s.src, cropped: false });
    if (s.isFromCamera) {
      const camFile = normalizeCameraFileForShare(s.originalCameraFile, s.src);
      if (camFile) triggerSaveImageFileToDevice(camFile, s.src, { isAutoCamera: true });
    }
  });
  if (els.btnCropApply) els.btnCropApply.addEventListener('click', exportCroppedImage);
  if (els.cropZoomSlider) {
    els.cropZoomSlider.addEventListener('input', () => {
      if (!cropSession) return;
      cropSession.zoom = Math.max(1, Math.min(3.5, parseFloat(els.cropZoomSlider.value) || 1));
      cropSession.applyCropTransform();
    });
  }
  if (els.cropStage) {
    let dragMode = null;
    let startX = 0;
    let startY = 0;
    let basePanX = 0;
    let basePanY = 0;
    let pinchDist0 = 0;
    let pinchZoom0 = 1;

    els.cropStage.addEventListener('touchstart', (e) => {
      if (!cropSession) return;
      if (e.touches.length === 2) {
        dragMode = 'pinch';
        pinchDist0 = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY) || 1;
        pinchZoom0 = cropSession.zoom;
      } else if (e.touches.length === 1) {
        dragMode = 'pan';
        startX = e.touches[0].clientX;
        startY = e.touches[0].clientY;
        basePanX = cropSession.panX;
        basePanY = cropSession.panY;
      }
    }, { passive: true });

    els.cropStage.addEventListener('touchmove', (e) => {
      if (!cropSession || !dragMode) return;
      e.preventDefault();
      if (dragMode === 'pinch' && e.touches.length === 2) {
        const d = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY) || 1;
        cropSession.zoom = Math.max(1, Math.min(3.5, pinchZoom0 * (d / pinchDist0)));
        cropSession.applyCropTransform();
      } else if (dragMode === 'pan' && e.touches.length === 1) {
        cropSession.panX = basePanX + (e.touches[0].clientX - startX);
        cropSession.panY = basePanY + (e.touches[0].clientY - startY);
        cropSession.applyCropTransform();
      }
    }, { passive: false });

    els.cropStage.addEventListener('touchend', (e) => {
      if (e.touches.length === 0) dragMode = null;
      else if (e.touches.length === 1 && cropSession) {
        dragMode = 'pan';
        startX = e.touches[0].clientX;
        startY = e.touches[0].clientY;
        basePanX = cropSession.panX;
        basePanY = cropSession.panY;
      }
    }, { passive: true });

    let mousePan = false;
    els.cropStage.addEventListener('mousedown', (e) => {
      if (!cropSession || e.button !== 0) return;
      mousePan = true;
      startX = e.clientX;
      startY = e.clientY;
      basePanX = cropSession.panX;
      basePanY = cropSession.panY;
    });
    window.addEventListener('mousemove', (e) => {
      if (!mousePan || !cropSession) return;
      cropSession.panX = basePanX + (e.clientX - startX);
      cropSession.panY = basePanY + (e.clientY - startY);
      cropSession.applyCropTransform();
    });
    window.addEventListener('mouseup', () => { mousePan = false; });
  }
  /* ==================== UNIVERSAL TEXTBOX AUTO-GROW & 60/120FPS GPU KEYBOARD LIFT ENGINE ==================== */
  const activeScrollAnims = new WeakMap();

  function isEditableTextField(el) {
    if (!el || !el.tagName) return false;
    if (el.tagName === 'TEXTAREA') return true;
    if (el.tagName === 'INPUT') {
      const t = (el.type || 'text').toLowerCase();
      return !['file', 'checkbox', 'radio', 'range', 'button', 'submit', 'reset', 'hidden', 'color'].includes(t);
    }
    return false;
  }

  function autoResizeSingleTextbox(el, forceMeasure = false) {
    if (!el || el.tagName !== 'TEXTAREA') return false;
    const curVal = el.value || '';
    const prevLen = Number(el.dataset.lastAutoLen || -1);
    const hasHeight = Boolean(el.style.height && el.style.height !== 'auto');

    // Fast path: when typing normal characters on the same line without wrapping or deleting,
    // skip collapsing `height = 'auto'` completely so typing never triggers synchronous DOM reflow!
    if (
      !forceMeasure &&
      hasHeight &&
      prevLen >= 0 &&
      curVal.length >= prevLen &&
      !curVal.endsWith('\n') &&
      el.scrollHeight <= el.clientHeight + 1
    ) {
      el.dataset.lastAutoLen = String(curVal.length);
      return false;
    }

    const scroller = el.closest('.sheet, .modal-body, .todo-list, .overview-inner, .think-list, .garden-list, .define-list');
    const prevTop = scroller ? scroller.scrollTop : 0;
    const prevH = el.offsetHeight;
    el.style.height = 'auto';
    const minH = parseInt(window.getComputedStyle(el).minHeight, 10) || 38;
    const nextH = Math.max(minH, el.scrollHeight);
    el.style.height = `${nextH}px`;
    el.dataset.lastAutoLen = String(curVal.length);
    if (scroller && scroller.scrollTop !== prevTop) {
      scroller.scrollTop = prevTop;
    }
    return Math.abs(nextH - prevH) >= 2;
  }

  function autoResizeTextboxesIn(root = document) {
    if (!root || !root.querySelectorAll) return;
    root.querySelectorAll('textarea').forEach((ta) => autoResizeSingleTextbox(ta, true));
  }

  function findScrollableParentForField(el) {
    if (!el || !el.closest) return null;
    return el.closest('.sheet, .todo-list, .modal-body, .overview-inner, .think-list, .garden-list, .define-list, .ledger');
  }

  function smoothScrollContainerTo(scroller, targetTop, durationMs = 240) {
    if (!scroller) return;
    const maxScroll = Math.max(0, scroller.scrollHeight - scroller.clientHeight);
    const clamped = Math.max(0, Math.min(maxScroll, Math.round(targetTop)));
    const startTop = scroller.scrollTop;

    const existing = activeScrollAnims.get(scroller);
    if (existing) {
      if (Math.abs(existing.target - clamped) < 3) return;
      cancelAnimationFrame(existing.rafId);
      activeScrollAnims.delete(scroller);
    }

    if (Math.abs(clamped - startTop) < 3 || durationMs <= 0) {
      scroller.scrollTop = clamped;
      return;
    }

    const startTime = performance.now();
    const anim = { target: clamped, rafId: 0 };
    const step = (now) => {
      const p = Math.min(1, (now - startTime) / durationMs);
      const eased = 1 - Math.pow(1 - p, 3); // smooth easeOutCubic
      scroller.scrollTop = startTop + (clamped - startTop) * eased;
      if (p < 1) {
        anim.rafId = requestAnimationFrame(step);
      } else {
        scroller.scrollTop = clamped;
        activeScrollAnims.delete(scroller);
      }
    };
    anim.rafId = requestAnimationFrame(step);
    activeScrollAnims.set(scroller, anim);
  }

  function ensureFocusedFieldAboveKeyboard(el = document.activeElement) {
    if (!isEditableTextField(el)) return;
    const scroller = findScrollableParentForField(el);
    if (!scroller) return;

    const vv = window.visualViewport;
    const layoutH = document.documentElement.clientHeight || window.innerHeight;
    const visTop = vv ? vv.offsetTop : 0;
    const visHeight = vv ? vv.height : layoutH;
    const visBottom = visTop + visHeight;

    const r = el.getBoundingClientRect();
    const scRect = scroller.getBoundingClientRect();

    // Case 1: Inside Bottom Sheet (`.sheet`) — compute container-local coordinates (`r.top - scRect.top`),
    // which are 100% invariant to `.sheet`'s in-flight GPU `translate3d` glide so it NEVER bounces!
    if (scroller === els.sheetPanel) {
      const finalSheetVisH = Math.min(scroller.scrollHeight, Math.max(140, visHeight - 44));
      if (scroller.scrollHeight <= finalSheetVisH + 4) return;

      const localTop = r.top - scRect.top;
      const localBottom = r.bottom - scRect.top;
      if (localBottom > finalSheetVisH - 18) {
        const delta = localBottom - (finalSheetVisH - 22);
        smoothScrollContainerTo(scroller, scroller.scrollTop + delta, 240);
      } else if (localTop < 12) {
        const delta = 16 - localTop;
        smoothScrollContainerTo(scroller, scroller.scrollTop - delta, 200);
      }
      return;
    }

    // Case 2: In-page / modal scrollable lists (`#todoList`, `#modalBody`, `#thinkList`, etc.)
    const topSafe = visTop + 16;
    const bottomSafe = visBottom - 20;
    if (bottomSafe <= topSafe + 36) return;

    const effectiveTop = Math.max(topSafe, scRect.top + 8);
    const effectiveBottom = Math.min(bottomSafe, scRect.bottom - 10);

    if (r.bottom > effectiveBottom) {
      const delta = r.bottom - effectiveBottom + 20;
      smoothScrollContainerTo(scroller, scroller.scrollTop + delta, 240);
    } else if (r.top < effectiveTop) {
      const delta = effectiveTop - r.top + 14;
      smoothScrollContainerTo(scroller, scroller.scrollTop - delta, 200);
    }
  }

  function initTextboxAutoGrowAndKeyboardLift() {
    let kbRafId = 0;
    let blurTimer = 0;
    let lastAppliedKb = 0;
    let lastAppliedVvH = 0;
    let lastAppliedVvTop = 0;
    let wasKbOpen = false;
    let lastFocusedField = null;

    resetKeyboardViewportState = () => {
      clearTimeout(blurTimer);
      blurTimer = 0;
      if (kbRafId) {
        cancelAnimationFrame(kbRafId);
        kbRafId = 0;
      }
      wasKbOpen = false;
      lastAppliedKb = 0;
      lastAppliedVvTop = 0;
      document.documentElement.classList.remove('is-kb-open');
      document.documentElement.style.setProperty('--kb-offset', '0px');
      document.documentElement.style.setProperty('--vv-top', '0px');
      if (window.scrollY !== 0 || document.documentElement.scrollTop !== 0) {
        window.scrollTo(0, 0);
      }
    };

    const runViewportSync = () => {
      kbRafId = 0;
      if (window.scrollY !== 0 || document.documentElement.scrollTop !== 0) {
        window.scrollTo(0, 0);
      }
      const vv = window.visualViewport;
      const sentinelBottom = els.fixedBottomSentinel
        ? els.fixedBottomSentinel.getBoundingClientRect().bottom
        : (document.documentElement.clientHeight || window.innerHeight);
      const visTop = vv ? Math.max(0, Math.round(vv.offsetTop)) : 0;
      const visHeight = vv ? vv.height : sentinelBottom;
      const visBottom = vv ? (vv.offsetTop + vv.height) : sentinelBottom;
      const rawKb = Math.max(0, Math.round(sentinelBottom - visBottom));
      const activeEl = document.activeElement;
      const hasEditableFocus = isEditableTextField(activeEl);
      const kbOpen = hasEditableFocus && rawKb > 72;
      const targetKb = kbOpen ? rawKb : 0;
      const targetVvTop = kbOpen ? visTop : 0;
      const roundedVvH = Math.round(visHeight);

      const kbDelta = Math.abs(targetKb - lastAppliedKb);
      const vvTopDelta = Math.abs(targetVvTop - lastAppliedVvTop);
      const stateFlipped = kbOpen !== wasKbOpen;
      const focusChanged = hasEditableFocus && activeEl !== lastFocusedField;
      lastFocusedField = hasEditableFocus ? activeEl : null;

      if (stateFlipped) {
        wasKbOpen = kbOpen;
        document.documentElement.classList.toggle('is-kb-open', kbOpen);
      }

      if (stateFlipped || kbDelta >= 2) {
        lastAppliedKb = targetKb;
        document.documentElement.style.setProperty('--kb-offset', `${targetKb}px`);
      }

      if (stateFlipped || vvTopDelta >= 1) {
        lastAppliedVvTop = targetVvTop;
        document.documentElement.style.setProperty('--vv-top', `${targetVvTop}px`);
      }

      if (Math.abs(roundedVvH - lastAppliedVvH) >= 2) {
        lastAppliedVvH = roundedVvH;
        document.documentElement.style.setProperty('--vv-height', `${roundedVvH}px`);
      }

      if (
        hasEditableFocus &&
        activeEl !== els.iosFocusProxy &&
        activeEl !== els.overviewSearchInput &&
        (stateFlipped || kbDelta >= 2 || (kbOpen && focusChanged))
      ) {
        ensureFocusedFieldAboveKeyboard(activeEl);
      }
    };

    const scheduleViewportSync = () => {
      if (kbRafId) return;
      kbRafId = requestAnimationFrame(runViewportSync);
    };

    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', scheduleViewportSync, { passive: true });
      window.visualViewport.addEventListener('scroll', scheduleViewportSync, { passive: true });
    }
    window.addEventListener('resize', scheduleViewportSync, { passive: true });
    window.addEventListener('scroll', () => {
      if (window.scrollY !== 0 || document.documentElement.scrollTop !== 0) {
        window.scrollTo(0, 0);
      }
      scheduleViewportSync();
    }, { passive: true });

    document.addEventListener('input', (e) => {
      const t = e.target;
      if (t && t.tagName === 'TEXTAREA') {
        const heightChanged = autoResizeSingleTextbox(t, false);
        if (heightChanged) {
          requestAnimationFrame(() => ensureFocusedFieldAboveKeyboard(t));
        }
      }
    });

    document.addEventListener('focusin', (e) => {
      closeAllDropdownsExcept(e);
      const t = e.target;
      if (activeVoiceSession && activeVoiceSession.field !== t) {
        stopActiveVoiceDictation();
      }
      if (!isEditableTextField(t)) return;
      clearTimeout(blurTimer);
      if (t.tagName === 'TEXTAREA') autoResizeSingleTextbox(t, true);
      scheduleViewportSync();
    });

    document.addEventListener('focusout', (e) => {
      const tag = e.target && e.target.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
        clearTimeout(blurTimer);
        blurTimer = setTimeout(() => {
          if (!isEditableTextField(document.activeElement)) {
            resetKeyboardViewportState();
            resyncActiveCardStatusBar(false);
          } else {
            scheduleViewportSync();
          }
        }, 80);
      }
    });
  }

  document.addEventListener('click', (e) => {
    closeAllDropdownsExcept(e);
  });
  els.orbitView.addEventListener('click', (e) => {
    closeAllDropdownsExcept(e);
  });

  if (els.appVersionTag) els.appVersionTag.textContent = APP_VERSION;

  let activeSwReg = null;
  if ('serviceWorker' in navigator) {
    // Do NOT auto-call window.location.reload() on controllerchange or visibilitychange:
    // on iOS Standalone Home Screen PWAs, background page reloads wipe WebKit's granted Microphone & Camera session permissions!
    navigator.serviceWorker.addEventListener('message', (event) => {
      if (event.data && event.data.type === 'open-card' && event.data.cardId) {
        const idx = CARDS.findIndex((c) => c.id === event.data.cardId);
        if (idx !== -1) {
          if (state.isOverviewOpen) closeOverview(idx);
          else if (state.isDeckCardsOpen) closeDeckCardsOverview(idx);
          else switchCard(idx, idx >= state.activeCard ? 1 : -1, true);
        }
      }
    });
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' })
        .then((reg) => {
          activeSwReg = reg;
        })
        .catch(() => {});
    });
  }

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
      setTimeout(() => resyncActiveCardStatusBar('hard'), 120);
      if (ensureDailyTodosForToday()) renderTodos();
      checkDueGardenReminders();
      checkSoulWateringReminder();
      if (checkHourlyDefineRotation()) renderDefines();
    }
  });
  window.addEventListener('focus', () => {
    if (ensureDailyTodosForToday()) renderTodos();
    checkDueGardenReminders();
    checkSoulWateringReminder();
    if (checkHourlyDefineRotation()) renderDefines();
  });
  window.addEventListener('pageshow', () => {
    setTimeout(() => resyncActiveCardStatusBar('hard'), 120);
  });

  state.budgetHistory = loadBudgetHistory(state.budgetItems);
  state.soul = loadSoulState();
  state.thinkItems = loadThinkItems();
  state.gardenItems = loadGardenItems();
  state.defineItems = loadDefineItems();
  state.defineMeta = loadDefineMeta();
  ensureDefinitionHighlight(false);
  /* ==================== UNIVERSAL VOICE DICTATION & LIVE SOUNDWAVE ENGINE ==================== */
  let activeVoiceSession = null;
  let sharedSpeechRecognizer = null;
  let isSharedRecognizerRunning = false;
  let pendingVoiceStartFn = null;
  let pendingVoiceFallbackTimer = 0;

  function getOrCreateSharedSpeechRecognizer() {
    if (sharedSpeechRecognizer) return sharedSpeechRecognizer;
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) return null;
    try {
      sharedSpeechRecognizer = new SpeechRec();
      return sharedSpeechRecognizer;
    } catch {
      return null;
    }
  }

  function stopActiveVoiceDictation({ abortImmediate = false } = {}) {
    clearTimeout(pendingVoiceFallbackTimer);
    pendingVoiceFallbackTimer = 0;
    pendingVoiceStartFn = null;
    if (!activeVoiceSession) {
      if (sharedSpeechRecognizer && isSharedRecognizerRunning) {
        try {
          if (abortImmediate && typeof sharedSpeechRecognizer.abort === 'function') sharedSpeechRecognizer.abort();
          else sharedSpeechRecognizer.stop();
        } catch {}
      }
      return;
    }
    const sess = activeVoiceSession;
    activeVoiceSession = null;
    if (sess.rafId) cancelAnimationFrame(sess.rafId);
    if (sess.recognition) {
      try {
        sess.recognition.onresult = null;
        sess.recognition.onerror = null;
        sess.recognition.onsoundstart = null;
        sess.recognition.onspeechstart = null;
        sess.recognition.onspeechend = null;
        if (abortImmediate && typeof sess.recognition.abort === 'function') sess.recognition.abort();
        else sess.recognition.stop();
      } catch {
        isSharedRecognizerRunning = false;
      }
    }
    if (sess.btn) sess.btn.classList.remove('is-listening');
    if (sess.wrap) sess.wrap.classList.remove('is-voice-listening');
    if (sess.bars) {
      sess.bars.forEach((b) => { b.style.transform = 'scaleY(0.24)'; });
    }
  }

  const SPOKEN_EN_UNITS = {
    zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5,
    six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
    eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15,
    sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19,
    twenty: 20, thirty: 30, forty: 40, fourty: 40, fifty: 50,
    sixty: 60, seventy: 70, eighty: 80, ninety: 90
  };

  const SPOKEN_VI_UNITS = {
    'không': 0,
    'một': 1,
    'hai': 2,
    'ba': 3,
    'bốn': 4,
    'năm': 5,
    'sáu': 6,
    'bảy': 7,
    'bẩy': 7,
    'tám': 8,
    'chín': 9,
    'mười': 10
  };

  const SPOKEN_VI_COMPOUND_ONLY_UNITS = {
    'mốt': 1,
    'tư': 4,
    'lăm': 5,
    'nhăm': 5
  };

  const SPOKEN_EN_HOMOPHONES_BEFORE_SCALE = {
    won: 1, to: 2, too: 2, tree: 3, for: 4, fore: 4,
    file: 5, fine: 5, fai: 5, phai: 5, sick: 6, ate: 8
  };

  const SPOKEN_SCALES = {
    hundred: 100, hundreds: 100, hundread: 100, 'trăm': 100,
    thousand: 1000, thousands: 1000, thoudsand: 1000, thoudsands: 1000, thousnd: 1000, grand: 1000,
    'nghìn': 1000, 'ngàn': 1000, 'cành': 1000, k: 1000,
    'vạn': 10000,
    million: 1000000, millions: 1000000, 'triệu': 1000000, 'củ': 1000000,
    billion: 1000000000, billions: 1000000000, 'tỷ': 1000000000, 'tỉ': 1000000000
  };

  const SPOKEN_CURRENCY_TRAIL = new Set([
    'đồng', 'vnđ', 'vnd', 'đ', 'd', 'usd', 'dollar', 'dollars', 'bucks'
  ]);

  function isKnownSpokenNumberPart(w) {
    return (
      Object.prototype.hasOwnProperty.call(SPOKEN_EN_UNITS, w) ||
      Object.prototype.hasOwnProperty.call(SPOKEN_SCALES, w) ||
      w === 'a' || w === 'an' || w === 'and' || w === 'half' || w === 'point'
    );
  }

  function tokenizeSpeechWithOffsets(raw) {
    const tokens = [];
    const re = /\S+/g;
    let m;
    while ((m = re.exec(raw)) !== null) {
      let s = m.index;
      let e = m.index + m[0].length;
      const leadMatch = /^[.,;:!?()[\]"'“”‘’—–-]+/.exec(raw.slice(s, e));
      if (leadMatch && leadMatch[0].length < e - s) {
        s += leadMatch[0].length;
      }
      const trailMatch = /[.,;:!?()[\]"'“”‘’—–-]+$/.exec(raw.slice(s, e));
      if (trailMatch && trailMatch[0].length < e - s) {
        e -= trailMatch[0].length;
      }
      const text = raw.slice(s, e);
      if (!text) continue;
      const low = text.toLowerCase();

      // Split hyphenated English number words like "twenty-five" or "five-hundred-thousand"
      if (low.includes('-') && !/\d/.test(low)) {
        const parts = low.split('-').filter(Boolean);
        if (parts.length >= 2 && parts.every(isKnownSpokenNumberPart)) {
          parts.forEach((p) => tokens.push({ raw: p, low: p, start: s, end: e }));
          continue;
        }
      }
      tokens.push({ raw: text, low, start: s, end: e });
    }
    return tokens;
  }

  function parseCompoundDigitToken(low) {
    const clean = low.replace(/^[$₫]/, '').replace(/(?:vnđ|vnd|đ)$/, '');
    if (!clean) return null;
    const hadCurrency = clean.length !== low.length;

    // 1) Compact Vietnamese/English shorthand like "1tr5", "2m5", "1trieu250"
    const mSplit = /^(\d+)(tr|trieu|triệu|m|củ|cu)(\d+)$/.exec(clean);
    if (mSplit) {
      const major = parseInt(mSplit[1], 10) || 0;
      const minorStr = mSplit[3];
      const minor = parseInt(minorStr, 10) * Math.pow(10, Math.max(0, 6 - minorStr.length));
      return { kind: 'scaled_full', value: major * 1000000 + minor, scale: 1000000, hadCurrency: true };
    }

    // 2) Digit + attached unit like "500k", "500nghin", "1.5tr", "1,5m", "2ty"
    const mUnit = /^(\d+(?:[.,]\d+)?)(k|nghin|nghìn|ngan|ngàn|tr|trieu|triệu|cu|củ|m|ty|tỷ|ti|tỉ|b)$/.exec(clean);
    if (mUnit) {
      const num = parseFloat(mUnit[1].replace(',', '.')) || 0;
      const u = mUnit[2];
      let mult = 1000;
      if (['tr', 'trieu', 'triệu', 'cu', 'củ', 'm'].includes(u)) mult = 1000000;
      else if (['ty', 'tỷ', 'ti', 'tỉ', 'b'].includes(u)) mult = 1000000000;
      return { kind: 'scaled_full', value: Math.round(num * mult), scale: mult, hadCurrency: true };
    }

    // 3) Grouped thousands like "500.000", "1.250.000", "50,000"
    if (/^\d{1,3}(?:[.,]\d{3})+$/.test(clean)) {
      const val = parseInt(clean.replace(/\D/g, ''), 10) || 0;
      return { kind: 'grouped_int', value: val, hadCurrency };
    }

    // 4) Decimal number like "1.5" or "2,5" (valid when followed by a scale word)
    if (/^\d+[.,]\d+$/.test(clean)) {
      const val = parseFloat(clean.replace(',', '.')) || 0;
      return { kind: 'decimal', value: val, hadCurrency };
    }

    // 5) Plain integer digits like "500" or "500000"
    if (/^\d+$/.test(clean)) {
      const val = parseInt(clean, 10) || 0;
      return { kind: 'int', value: val, hadCurrency };
    }

    return null;
  }

  function evalSpokenMoneySpan(tokens, startIdx) {
    let total = 0;
    let chunk = 0;
    let hasNumber = false;
    let hasScale = false;
    let hasCurrency = false;
    let lastMajorScale = 0;
    let lastScaleAny = 0;
    let pendingDecimal = false;
    let endIdx = -1;

    for (let i = startIdx; i < tokens.length; i++) {
      const w = tokens[i].low;
      const nextW = i + 1 < tokens.length ? tokens[i + 1].low : '';
      const next2W = i + 2 < tokens.length ? tokens[i + 2].low : '';

      // Trailing currency unit ("đồng", "vnd", "dollars"...)
      if (SPOKEN_CURRENCY_TRAIL.has(w)) {
        if (hasNumber && (total + chunk > 0) && !pendingDecimal) {
          hasCurrency = true;
          endIdx = i;
        }
        break;
      }

      // If we just finished a "nghìn/thousand" scale (1000), do NOT absorb bare trailing digits/words
      // unless they are "rưỡi" or currency words (so "500 nghìn 2 ổ bánh mì" keeps "2 ổ bánh mì" in note!)
      const stopBareAfterThousand = (lastMajorScale === 1000 && chunk === 0);

      // Digit token
      const dig = parseCompoundDigitToken(w);
      if (dig) {
        if (pendingDecimal && (dig.kind === 'int')) {
          const frac = parseFloat(`0.${tokens[i].low.replace(/\D/g, '')}`) || 0;
          chunk += frac;
          pendingDecimal = false;
          endIdx = i;
          continue;
        }
        if (dig.kind === 'scaled_full') {
          if (hasNumber && chunk > 0) break;
          total += dig.value;
          chunk = 0;
          hasNumber = true;
          hasScale = true;
          hasCurrency = true;
          lastMajorScale = dig.scale;
          lastScaleAny = dig.scale;
          endIdx = i;
          continue;
        }
        if (dig.kind === 'decimal') {
          if (!Object.prototype.hasOwnProperty.call(SPOKEN_SCALES, nextW)) break;
          if (chunk > 0) break;
          chunk = dig.value;
          hasNumber = true;
          endIdx = i;
          continue;
        }
        // grouped_int or int
        if (stopBareAfterThousand) break;

        // Implicit minor after triệu / tỷ: e.g. "1 triệu 5" -> 1.500.000 (when NOT followed by nghìn/trăm)
        if (
          lastMajorScale >= 1000000 &&
          chunk === 0 &&
          dig.kind === 'int' &&
          dig.value >= 1 &&
          dig.value <= 999 &&
          !Object.prototype.hasOwnProperty.call(SPOKEN_SCALES, nextW)
        ) {
          const digitsLen = String(dig.value).length;
          const mult = Math.pow(10, Math.max(0, Math.round(Math.log10(lastMajorScale)) - digitsLen));
          total += dig.value * mult;
          hasNumber = true;
          endIdx = i;
          if (SPOKEN_CURRENCY_TRAIL.has(nextW)) {
            hasCurrency = true;
            endIdx = i + 1;
          }
          break;
        }

        if (chunk > 0) break;
        chunk = dig.value;
        hasNumber = true;
        if (dig.kind === 'grouped_int' && dig.value >= 1000) hasScale = true;
        if (dig.hadCurrency) hasCurrency = true;
        endIdx = i;
        if (dig.hadCurrency) break;
        continue;
      }

      // Decimal connector ("one point five million" / "một chấm năm triệu")
      if ((w === 'point' || w === 'chấm' || w === 'phẩy') && hasNumber && chunk > 0 && !pendingDecimal) {
        const nextUnit = SPOKEN_EN_UNITS[nextW] ?? SPOKEN_VI_UNITS[nextW] ?? (/^\d+$/.test(nextW) ? parseInt(nextW, 10) : null);
        if (nextUnit !== null && nextUnit >= 0 && nextUnit <= 9 && Object.prototype.hasOwnProperty.call(SPOKEN_SCALES, next2W)) {
          pendingDecimal = true;
          continue;
        }
        break;
      }

      // English "half" ("half a million", "half million", "one and a half million")
      if (w === 'half') {
        if (nextW === 'a' && Object.prototype.hasOwnProperty.call(SPOKEN_SCALES, next2W)) {
          const sc = SPOKEN_SCALES[next2W];
          total += (chunk + 0.5) * sc;
          chunk = 0;
          hasNumber = true;
          hasScale = true;
          lastMajorScale = sc >= 1000 ? sc : lastMajorScale;
          lastScaleAny = sc;
          i += 2;
          endIdx = i;
          continue;
        }
        if (Object.prototype.hasOwnProperty.call(SPOKEN_SCALES, nextW)) {
          const sc = SPOKEN_SCALES[nextW];
          total += (chunk + 0.5) * sc;
          chunk = 0;
          hasNumber = true;
          hasScale = true;
          lastMajorScale = sc >= 1000 ? sc : lastMajorScale;
          lastScaleAny = sc;
          i += 1;
          endIdx = i;
          continue;
        }
        break;
      }

      // Vietnamese "rưỡi" ("một triệu rưỡi", "hai trăm rưỡi", "mười rưỡi")
      if (w === 'rưỡi') {
        if (hasNumber && chunk === 0 && lastScaleAny >= 100) {
          total += Math.round(0.5 * lastScaleAny);
          endIdx = i;
          continue;
        }
        if (hasNumber && chunk >= 100 && lastScaleAny === 100) {
          chunk += 50;
          endIdx = i;
          continue;
        }
        break;
      }

      // English "a" / "an" before scale ("a hundred thousand", "a million")
      if ((w === 'a' || w === 'an') && chunk === 0 && Object.prototype.hasOwnProperty.call(SPOKEN_SCALES, nextW)) {
        chunk = 1;
        hasNumber = true;
        continue;
      }

      // English "and" inside number ("five hundred and fifty thousand", "one and a half million")
      if (w === 'and' && hasNumber && (total > 0 || chunk > 0)) {
        if (
          Object.prototype.hasOwnProperty.call(SPOKEN_EN_UNITS, nextW) ||
          nextW === 'half' ||
          ((nextW === 'a' || nextW === 'an') && (next2W === 'half' || Object.prototype.hasOwnProperty.call(SPOKEN_SCALES, next2W)))
        ) {
          continue;
        }
        break;
      }

      // Vietnamese zero-bridge ("linh" / "lẻ" inside "một trăm lẻ năm nghìn")
      if ((w === 'linh' || w === 'lẻ') && hasNumber && (chunk >= 100 || lastMajorScale >= 1000)) {
        const nxtVal = SPOKEN_VI_UNITS[nextW] ?? SPOKEN_VI_COMPOUND_ONLY_UNITS[nextW] ?? (/^\d$/.test(nextW) ? parseInt(nextW, 10) : null);
        if (nxtVal !== null && nxtVal >= 1 && nxtVal <= 9) {
          continue;
        }
        break;
      }

      // Vietnamese tens ("mươi", "chục": "hai mươi lăm nghìn", "năm chục nghìn")
      if (w === 'mươi' || w === 'chục') {
        if (stopBareAfterThousand) break;
        const tensBase = chunk > 0 ? (chunk % 100) : 1;
        chunk = (chunk - (chunk % 100)) + tensBase * 10;
        hasNumber = true;
        if (w === 'chục') hasScale = true;
        lastScaleAny = 10;
        endIdx = i;
        continue;
      }

      // Scale words (hundred / trăm / thousand / nghìn / triệu / million / tỷ / billion...)
      if (Object.prototype.hasOwnProperty.call(SPOKEN_SCALES, w)) {
        const sc = SPOKEN_SCALES[w];
        if (sc === 100) {
          if (stopBareAfterThousand) break;
          const base = chunk > 0 ? chunk : 1;
          chunk = base * 100;
          hasNumber = true;
          hasScale = true;
          lastScaleAny = 100;
          endIdx = i;
          continue;
        }
        // sc >= 1000
        const multBase = chunk > 0 ? chunk : (!hasNumber ? 1 : 0);
        if (multBase <= 0 && total <= 0) break;
        if (chunk > 0 || !hasNumber) {
          total += Math.round(multBase * sc);
          chunk = 0;
        } else if (total > 0 && sc > lastMajorScale) {
          total = Math.round(total * sc);
        } else {
          break;
        }
        hasNumber = true;
        hasScale = true;
        lastMajorScale = sc;
        lastScaleAny = sc;
        endIdx = i;
        continue;
      }

      // English & Vietnamese unit / ten words
      const enVal = Object.prototype.hasOwnProperty.call(SPOKEN_EN_UNITS, w)
        ? SPOKEN_EN_UNITS[w]
        : (Object.prototype.hasOwnProperty.call(SPOKEN_SCALES, nextW) && Object.prototype.hasOwnProperty.call(SPOKEN_EN_HOMOPHONES_BEFORE_SCALE, w)
            ? SPOKEN_EN_HOMOPHONES_BEFORE_SCALE[w]
            : null);
      const viBaseVal = Object.prototype.hasOwnProperty.call(SPOKEN_VI_UNITS, w) ? SPOKEN_VI_UNITS[w] : null;
      const viCompVal = (hasNumber && (total > 0 || chunk > 0) && Object.prototype.hasOwnProperty.call(SPOKEN_VI_COMPOUND_ONLY_UNITS, w))
        ? SPOKEN_VI_COMPOUND_ONLY_UNITS[w]
        : null;
      const wordVal = enVal ?? viBaseVal ?? viCompVal;

      if (wordVal !== null) {
        if (pendingDecimal && wordVal >= 0 && wordVal <= 9) {
          chunk += wordVal / 10;
          pendingDecimal = false;
          endIdx = i;
          continue;
        }
        if (stopBareAfterThousand) break;

        // Implicit minor word after triệu / tỷ: e.g. "một triệu năm" -> 1.500.000 (when NOT followed by trăm/nghìn)
        if (
          lastMajorScale >= 1000000 &&
          chunk === 0 &&
          wordVal >= 1 &&
          wordVal <= 9 &&
          !Object.prototype.hasOwnProperty.call(SPOKEN_SCALES, nextW) &&
          nextW !== 'mươi' &&
          nextW !== 'chục'
        ) {
          total += wordVal * (lastMajorScale / 10);
          hasNumber = true;
          endIdx = i;
          if (SPOKEN_CURRENCY_TRAIL.has(nextW)) {
            hasCurrency = true;
            endIdx = i + 1;
          }
          break;
        }

        // Prevent merging two unrelated bare numbers like "five five" or "hai ba" unless tens + unit ("twenty five", "mười lăm", "hai mươi lăm", "trăm năm")
        if (chunk > 0) {
          const mod100 = chunk % 100;
          const canAddUnitToTens = (mod100 >= 20 && mod100 % 10 === 0 && wordVal >= 1 && wordVal <= 9) ||
            (mod100 === 10 && viBaseVal !== null && wordVal >= 1 && wordVal <= 9) ||
            (mod100 === 10 && viCompVal !== null);
          const canAddAfterHundred = (mod100 === 0 && wordVal >= 1 && wordVal <= 99);
          // Vietnamese shorthand "hai lăm nghìn" (= 25.000), "ba tư nghìn" (= 34.000), "hai mốt nghìn" (= 21.000)
          const canViShortTwoDigit = (
            mod100 >= 2 && mod100 <= 9 &&
            (viCompVal !== null || (viBaseVal !== null && Object.prototype.hasOwnProperty.call(SPOKEN_SCALES, nextW) && SPOKEN_SCALES[nextW] >= 1000))
          );
          if (canAddUnitToTens || canAddAfterHundred) {
            chunk += wordVal;
          } else if (canViShortTwoDigit && wordVal >= 1 && wordVal <= 9) {
            chunk = (chunk - mod100) + mod100 * 10 + wordVal;
          } else {
            break;
          }
        } else {
          chunk = wordVal;
        }
        hasNumber = true;
        endIdx = i;
        continue;
      }

      break;
    }

    if (!hasNumber || endIdx < startIdx) return null;
    const finalValue = Math.round(total + chunk);
    if (finalValue <= 0 && !tokens.slice(startIdx, endIdx + 1).some((t) => t.low === '0' || t.low === 'zero' || t.low === 'không')) {
      return null;
    }

    // Avoid treating lone Vietnamese word "năm" (= "year", e.g. "quà cuối năm") as amount 5 when spoken without any scale/digits
    if (startIdx === endIdx && tokens[startIdx].low === 'năm' && tokens.length > 1) {
      return null;
    }

    const tokenSpanLen = endIdx - startIdx + 1;
    const score =
      ((hasScale || hasCurrency || finalValue >= 1000) ? 1e12 : 0) +
      finalValue +
      tokenSpanLen * 10;

    return {
      value: finalValue,
      startIdx,
      endIdx,
      charStart: tokens[startIdx].start,
      charEnd: tokens[endIdx].end,
      hasScale,
      hasCurrency,
      score
    };
  }

  function cleanExtractedBudgetNote(rawLeft, rawRight) {
    const cleanSide = (s) => String(s || '')
      .replace(/^[\s.,;:|/\\—–-]+/, '')
      .replace(/[\s.,;:|/\\—–-]+$/, '')
      .trim();
    const left = cleanSide(rawLeft);
    let right = cleanSide(rawRight);
    if (!left && right) {
      right = right.replace(/^(?:là|gồm)\s+/i, '').trim();
    }
    if (left && right) return `${left} ${right}`.replace(/\s{2,}/g, ' ').trim();
    return left || right || '';
  }

  function parseSmartBudgetSpeech(transcript) {
    const raw = String(transcript || '').trim();
    if (!raw) return { amount: '', note: '' };

    const tokens = tokenizeSpeechWithOffsets(raw);
    if (tokens.length === 0) return { amount: '', note: raw };

    let best = null;
    for (let i = 0; i < tokens.length; i++) {
      const cand = evalSpokenMoneySpan(tokens, i);
      if (!cand || cand.value <= 0) continue;
      if (!best || cand.score > best.score) {
        best = cand;
      }
    }

    if (!best) {
      return { amount: '', note: raw };
    }

    const leftPart = raw.slice(0, best.charStart);
    const rightPart = raw.slice(best.charEnd);
    const note = cleanExtractedBudgetNote(leftPart, rightPart);
    return {
      amount: String(best.value),
      note
    };
  }

  function parseSpokenNumericText(transcript) {
    const parsed = parseSmartBudgetSpeech(transcript);
    if (parsed.amount) return parsed.amount;
    return String(transcript || '').replace(/\D/g, '');
  }

  function shouldAttachVoiceMic(el) {
    if (!el || !el.tagName || el.dataset.voiceEnhanced === '1' || el.dataset.noVoiceMic === '1') return false;
    if (el.tagName === 'TEXTAREA') return true;
    if (el.tagName === 'INPUT') {
      const t = (el.type || 'text').toLowerCase();
      return t === 'text' || t === 'search' || t === 'number';
    }
    return false;
  }

  function buildVoiceMicButton() {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'textbox-mic-btn';
    btn.setAttribute('aria-label', 'Nhập bằng giọng nói');
    btn.innerHTML = `
      ${ICON_MIC_MINI}
      <span class="mic-wave-bars" aria-hidden="true">
        <span class="mic-wave-bar"></span>
        <span class="mic-wave-bar"></span>
        <span class="mic-wave-bar"></span>
        <span class="mic-wave-bar"></span>
        <span class="mic-wave-bar"></span>
      </span>
      <span class="mic-stop-dot" aria-hidden="true"></span>
    `;
    return btn;
  }

  function startVoiceDictationForField(fieldEl, micBtn, wrapEl) {
    if (activeVoiceSession && activeVoiceSession.field === fieldEl) {
      stopActiveVoiceDictation();
      return;
    }
    const wasBusy = isSharedRecognizerRunning;
    stopActiveVoiceDictation({ abortImmediate: true });

    const recognition = getOrCreateSharedSpeechRecognizer();
    if (!recognition) {
      fieldEl.focus();
      showToast('Thiết bị chưa hỗ trợ nhập giọng nói trực tiếp — hãy dùng micro trên bàn phím');
      return;
    }

    const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

    const isBudgetAmtField = fieldEl.id === 'amtInput';
    const isBudgetNoteField = fieldEl.id === 'noteInput';
    const pairedAmtEl = isBudgetNoteField ? document.getElementById('amtInput') : (isBudgetAmtField ? fieldEl : null);
    const pairedNoteEl = isBudgetAmtField ? document.getElementById('noteInput') : (isBudgetNoteField ? fieldEl : null);
    const budgetAmtWasEmpty = Boolean(pairedAmtEl && parseDigits(pairedAmtEl.value) === 0);
    const baseBudgetNote = pairedNoteEl ? String(pairedNoteEl.value || '').trim() : '';

    const isNumericField = isBudgetAmtField || (fieldEl.tagName === 'INPUT' && fieldEl.type === 'number');
    const baseText = isNumericField ? '' : String(fieldEl.value || '');
    const sep = (baseText && !/\s$/.test(baseText)) ? ' ' : '';

    const bars = Array.from(micBtn.querySelectorAll('.mic-wave-bar'));
    const sess = {
      field: fieldEl,
      btn: micBtn,
      wrap: wrapEl,
      bars,
      recognition,
      rafId: null,
      speechEnergy: 0.35,
      isSpeaking: false,
      lastTranscriptLen: 0,
      didPopulatePairedNote: false
    };
    activeVoiceSession = sess;

    micBtn.classList.add('is-listening');
    if (wrapEl) wrapEl.classList.add('is-voice-listening');
    if (navigator.vibrate) navigator.vibrate(10);

    // Reuse a single persistent SpeechRecognition instance without calling getUserMedia({ audio: true }):
    // avoids duplicate microphone permission prompts and preserves the granted recognizer state across the session.
    const animateWave = (ts) => {
      if (activeVoiceSession !== sess) return;
      const t = ts * 0.001;
      sess.speechEnergy = Math.max(sess.isSpeaking ? 0.46 : 0.22, sess.speechEnergy * 0.93);
      const phases = [0, 1.15, 2.3, 3.45, 4.6];
      const weights = [0.68, 0.92, 1.0, 0.88, 0.64];
      bars.forEach((bar, idx) => {
        const osc = 0.5 + 0.5 * Math.sin(t * 10.5 + phases[idx]) * Math.cos(t * 6.2 - idx * 0.8);
        const level = Math.max(0.20, Math.min(1, (0.18 + osc * 0.82) * sess.speechEnergy * weights[idx] + 0.12));
        bar.style.transform = `scaleY(${level.toFixed(3)})`;
      });
      sess.rafId = requestAnimationFrame(animateWave);
    };
    sess.rafId = requestAnimationFrame(animateWave);

    const bindAndLaunch = () => {
      if (activeVoiceSession !== sess) return;
      recognition.lang = state.lang === 'en' ? 'en-US' : (state.lang === 'zh' ? 'zh-CN' : 'vi-VN');
      recognition.interimResults = true;
      recognition.continuous = !isIOS;
      recognition.maxAlternatives = 3;

      recognition.onstart = () => {
        isSharedRecognizerRunning = true;
        markAppPermissionGranted('mic', true);
      };
      recognition.onsoundstart = () => {
        markAppPermissionGranted('mic', true);
        if (activeVoiceSession !== sess) return;
        sess.isSpeaking = true;
        sess.speechEnergy = Math.max(sess.speechEnergy, 0.72);
      };
      recognition.onspeechstart = () => {
        markAppPermissionGranted('mic', true);
        if (activeVoiceSession !== sess) return;
        sess.isSpeaking = true;
        sess.speechEnergy = 0.95;
      };
      recognition.onspeechend = () => {
        if (activeVoiceSession !== sess) return;
        sess.isSpeaking = false;
      };

      recognition.onresult = (event) => {
        markAppPermissionGranted('mic', true);
        if (activeVoiceSession !== sess) return;
        let combined = '';
        const altCandidates = ['', ''];
        for (let i = 0; i < event.results.length; i++) {
          const res = event.results[i];
          const piece = res[0]?.transcript || '';
          combined += piece;
          if (res[1]?.transcript) altCandidates[0] += res[1].transcript;
          if (res[2]?.transcript) altCandidates[1] += res[2].transcript;
        }
        const clean = combined.trim();
        if (clean.length !== sess.lastTranscriptLen) {
          sess.lastTranscriptLen = clean.length;
          sess.isSpeaking = true;
          sess.speechEnergy = 1.0;
        }
        if (!clean) return;

        // Smart Single-Tap Budget Voice Dictation:
        // Saying e.g. "500 nghìn tiền xăng" or "five hundred thousand tiền xăng" fills BOTH #amtInput and #noteInput!
        if (isBudgetAmtField || (isBudgetNoteField && budgetAmtWasEmpty)) {
          let parsed = parseSmartBudgetSpeech(clean);
          if (!parsed.amount) {
            for (const alt of altCandidates) {
              const altTrim = alt.trim();
              if (!altTrim) continue;
              const tryAlt = parseSmartBudgetSpeech(altTrim);
              if (tryAlt.amount) {
                parsed = tryAlt;
                break;
              }
            }
          }

          if (isBudgetAmtField) {
            if (parsed.amount) {
              fieldEl.value = parsed.amount;
              fieldEl.dispatchEvent(new Event('input', { bubbles: true }));
            }
            if (pairedNoteEl && (parsed.note || sess.didPopulatePairedNote)) {
              const nextNote = parsed.note
                ? (baseBudgetNote ? `${baseBudgetNote} ${parsed.note}` : parsed.note)
                : baseBudgetNote;
              pairedNoteEl.value = nextNote;
              sess.didPopulatePairedNote = Boolean(parsed.note);
              if (pairedNoteEl.tagName === 'TEXTAREA') {
                autoResizeSingleTextbox(pairedNoteEl);
              }
              pairedNoteEl.dispatchEvent(new Event('input', { bubbles: true }));
            }
            return;
          }

          // Tapped mic on #noteInput while #amtInput was empty, and spoke both amount + note
          if (isBudgetNoteField && budgetAmtWasEmpty && parsed.amount && parsed.note && pairedAmtEl) {
            pairedAmtEl.value = parsed.amount;
            pairedAmtEl.dispatchEvent(new Event('input', { bubbles: true }));
            const nextNote = baseBudgetNote ? `${baseBudgetNote} ${parsed.note}` : parsed.note;
            fieldEl.value = nextNote;
            autoResizeSingleTextbox(fieldEl);
            fieldEl.dispatchEvent(new Event('input', { bubbles: true }));
            return;
          }
        }

        if (isNumericField) {
          const digits = parseSpokenNumericText(clean);
          if (digits) {
            fieldEl.value = digits;
            fieldEl.dispatchEvent(new Event('input', { bubbles: true }));
          }
        } else {
          fieldEl.value = `${baseText}${sep}${clean}`;
          if (fieldEl.tagName === 'TEXTAREA') {
            autoResizeSingleTextbox(fieldEl);
          }
          fieldEl.dispatchEvent(new Event('input', { bubbles: true }));
        }
      };

      recognition.onerror = (ev) => {
        if (ev && (ev.error === 'not-allowed' || ev.error === 'service-not-allowed')) {
          markAppPermissionGranted('mic', false);
          if (activeVoiceSession === sess) {
            showToast('Chưa được cấp quyền micro');
          }
        }
        if (activeVoiceSession === sess) {
          stopActiveVoiceDictation();
        }
      };

      recognition.onend = () => {
        isSharedRecognizerRunning = false;
        if (activeVoiceSession === sess) {
          stopActiveVoiceDictation();
        }
        if (pendingVoiceStartFn) {
          const fn = pendingVoiceStartFn;
          pendingVoiceStartFn = null;
          clearTimeout(pendingVoiceFallbackTimer);
          pendingVoiceFallbackTimer = 0;
          fn();
        }
      };

      try {
        isSharedRecognizerRunning = true;
        recognition.start();
      } catch {
        isSharedRecognizerRunning = false;
        stopActiveVoiceDictation();
      }
    };

    if (wasBusy) {
      pendingVoiceStartFn = bindAndLaunch;
      pendingVoiceFallbackTimer = setTimeout(() => {
        if (pendingVoiceStartFn === bindAndLaunch) {
          pendingVoiceStartFn = null;
          pendingVoiceFallbackTimer = 0;
          isSharedRecognizerRunning = false;
          bindAndLaunch();
        }
      }, 140);
    } else {
      bindAndLaunch();
    }
  }

  function enhanceSingleTextboxWithMic(el) {
    if (!shouldAttachVoiceMic(el)) return;
    el.dataset.voiceEnhanced = '1';

    const inlineSearchWrap = el.closest('.col-search-input-wrap, .media-search-input-wrap');
    if (inlineSearchWrap) {
      const micBtn = buildVoiceMicButton();
      micBtn.classList.add('is-inline-mic');
      inlineSearchWrap.appendChild(micBtn);
      micBtn.addEventListener('mousedown', (e) => e.preventDefault());
      micBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        startVoiceDictationForField(el, micBtn, inlineSearchWrap);
      });
      return;
    }

    const parent = el.parentNode;
    if (!parent) return;

    const wrap = document.createElement('div');
    wrap.className = 'textbox-voice-wrap';

    const isFlexChild =
      el.classList.contains('todo-little-input') ||
      el.classList.contains('cat-dd-custom-input') ||
      el.classList.contains('cat-mgr-edit-input') ||
      el.classList.contains('cat-mgr-add-input');
    if (isFlexChild) {
      wrap.classList.add('is-flex-child');
    }

    const isMultilineTall =
      el.tagName === 'TEXTAREA' && !el.hasAttribute('rows');
    if (isMultilineTall) {
      wrap.classList.add('is-multiline-box');
    }

    // Preserve outer vertical margins on the wrapper so spacing never changes
    if (el.classList.contains('field-note') && el.style.marginTop !== '0px' && el.style.marginTop !== '0') {
      wrap.style.marginTop = '10px';
    } else if (el.style.marginTop) {
      wrap.style.marginTop = el.style.marginTop;
    }
    if (el.style.marginBottom) {
      wrap.style.marginBottom = el.style.marginBottom;
    } else if (el.classList.contains('field-place')) {
      wrap.style.marginBottom = '9px';
    }

    parent.insertBefore(wrap, el);
    wrap.appendChild(el);

    const micBtn = buildVoiceMicButton();
    wrap.appendChild(micBtn);

    micBtn.addEventListener('mousedown', (e) => e.preventDefault());
    micBtn.addEventListener('touchstart', (e) => e.stopPropagation(), { passive: true });
    micBtn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      startVoiceDictationForField(el, micBtn, wrap);
    });
  }

  function enhanceTextboxesWithVoiceMic(root = document.body) {
    if (!root || !root.querySelectorAll) return;
    root.querySelectorAll('textarea, input').forEach((el) => {
      enhanceSingleTextboxWithMic(el);
    });
  }

  function initUniversalVoiceInputEngine() {
    enhanceTextboxesWithVoiceMic(document.body);
    if (typeof MutationObserver === 'undefined') return;
    const targets = [
      els.sheetBody,
      els.modalBody,
      els.todoList,
      els.overviewScreen
    ].filter(Boolean);
    const obs = new MutationObserver((mutations) => {
      mutations.forEach((m) => {
        if (m.target && m.target.nodeType === 1) {
          enhanceTextboxesWithVoiceMic(m.target);
        }
      });
    });
    targets.forEach((t) => obs.observe(t, { childList: true, subtree: true }));
  }

  /* ==================== UNIVERSAL PHOTO LONG-PRESS -> SAVE TO PHOTO LIBRARY ==================== */
  function initUniversalPhotoLongPressSave() {
    let holdTimer = 0;
    let pendingHold = null;
    let lastLongPressAt = 0;

    function clearPhotoHold() {
      if (holdTimer) {
        clearTimeout(holdTimer);
        holdTimer = 0;
      }
      pendingHold = null;
    }

    function findHoldablePhotoImg(target) {
      if (!target || !target.closest) return null;
      if (
        target.closest(
          '#btnPhotoFullClose, #btnPhotoFullSave, #setThumbBtn, .draft-crop-btn, .draft-rm-btn, .crop-overlay, #photoSaveMenuOverlay'
        )
      ) {
        return null;
      }
      const allowedLayer = target.closest(
        '#photoFullOverlay, #modalBody, #shareOverlay, #winnerOverlay, .draft-photo-item'
      );
      if (!allowedLayer) return null;

      if (target.tagName === 'IMG' && target.getAttribute('src')) {
        return target;
      }

      const wrapper = target.closest(
        '.detail-photo-hero, .detail-strip-item, .collection-thumb, .collection-card, .place-thumb-wrap, .winner-thumb, .soul-moment-photo-btn, .soul-lightbox-img-wrap, .soul-lightbox-thumb, .share-preview-frame, .photo-full-thumb, .draft-photo-item, .love-contender-photo, .love-champ-photo'
      );
      if (wrapper) {
        const img = wrapper.querySelector('img');
        if (img && img.getAttribute('src')) return img;
      }
      return null;
    }

    function beginPhotoHold(imgEl, x, y, pointerType) {
      clearPhotoHold();
      const src = imgEl.currentSrc || imgEl.getAttribute('src') || '';
      if (!src) return;
      pendingHold = { imgEl, src, startX: x, startY: y, pointerType };
      holdTimer = setTimeout(() => {
        if (!pendingHold) return;
        const held = pendingHold;
        clearPhotoHold();
        lastLongPressAt = Date.now();
        if (navigator.vibrate) navigator.vibrate(14);
        openPhotoSaveMenuPopup(held.src, held.imgEl);
      }, 360);
    }

    document.addEventListener('touchstart', (e) => {
      if (e.touches.length !== 1) {
        clearPhotoHold();
        return;
      }
      const imgEl = findHoldablePhotoImg(e.target);
      if (!imgEl) return;
      const t = e.touches[0];
      beginPhotoHold(imgEl, t.clientX, t.clientY, 'touch');
    }, { passive: true });

    document.addEventListener('touchmove', (e) => {
      if (!pendingHold || pendingHold.pointerType !== 'touch') return;
      if (e.touches.length !== 1) {
        clearPhotoHold();
        return;
      }
      const t = e.touches[0];
      if (Math.hypot(t.clientX - pendingHold.startX, t.clientY - pendingHold.startY) > 12) {
        clearPhotoHold();
      }
    }, { passive: true });

    document.addEventListener('touchend', () => {
      if (pendingHold && pendingHold.pointerType === 'touch') clearPhotoHold();
    }, { passive: true });

    document.addEventListener('touchcancel', () => {
      if (pendingHold && pendingHold.pointerType === 'touch') clearPhotoHold();
    }, { passive: true });

    document.addEventListener('mousedown', (e) => {
      if (e.button !== 0 || (Date.now() - lastLongPressAt < 500)) return;
      const imgEl = findHoldablePhotoImg(e.target);
      if (!imgEl) return;
      beginPhotoHold(imgEl, e.clientX, e.clientY, 'mouse');
    });

    document.addEventListener('mousemove', (e) => {
      if (!pendingHold || pendingHold.pointerType !== 'mouse') return;
      if (Math.hypot(e.clientX - pendingHold.startX, e.clientY - pendingHold.startY) > 10) {
        clearPhotoHold();
      }
    });

    document.addEventListener('mouseup', () => {
      if (pendingHold && pendingHold.pointerType === 'mouse') clearPhotoHold();
    });

    document.addEventListener('contextmenu', (e) => {
      const imgEl = findHoldablePhotoImg(e.target);
      if (!imgEl) return;
      e.preventDefault();
      if (Date.now() - lastLongPressAt >= 450) {
        clearPhotoHold();
        lastLongPressAt = Date.now();
        const src = imgEl.currentSrc || imgEl.getAttribute('src') || '';
        if (src) openPhotoSaveMenuPopup(src, imgEl);
      }
    });

    // Swallow the synthetic tap/click right after a completed long-press so underlying views never zoom/close/navigate
    document.addEventListener('click', (e) => {
      if (lastLongPressAt && (Date.now() - lastLongPressAt < 550)) {
        if (!e.target.closest('#photoSaveMenuOverlay')) {
          e.preventDefault();
          e.stopPropagation();
        }
      }
    }, true);
  }

  function initGardenDragEngine() {
    const listEl = els.gardenList;
    if (!listEl) return;

    let holdTimer = 0;
    let pending = null;
    let active = null;
    let scrollRaf = 0;

    function clearPending() {
      if (holdTimer) {
        clearTimeout(holdTimer);
        holdTimer = 0;
      }
      pending = null;
    }

    function stopAutoScroll() {
      if (scrollRaf) {
        cancelAnimationFrame(scrollRaf);
        scrollRaf = 0;
      }
    }

    function animateSiblingsFlip(secEl, beforeRects, excludeEl) {
      const cards = Array.from(secEl.querySelectorAll('.garden-card'));
      cards.forEach((el) => {
        if (el === excludeEl) return;
        const prev = beforeRects.get(el);
        if (!prev) return;
        const next = el.getBoundingClientRect();
        const dy = prev.top - next.top;
        if (Math.abs(dy) < 0.5) return;
        el.style.transition = 'none';
        el.style.transform = `translate3d(0, ${dy}px, 0)`;
        el.getBoundingClientRect();
        el.classList.add('is-drag-sibling');
        el.style.transition = '';
        el.style.transform = '';
      });
    }

    function updateOrderForPointer(clientY) {
      if (!active) return;
      const dy = clientY - active.startY;
      active.ghost.style.transform = `translate3d(0, ${dy}px, 0) scale(1.03)`;

      const ghostMidY = active.origRect.top + dy + active.origRect.height / 2;
      const secEl = active.secEl;
      const cards = Array.from(secEl.querySelectorAll('.garden-card'));
      const curIdx = cards.indexOf(active.cardEl);
      if (curIdx === -1) return;

      let targetIdx = curIdx;
      for (let i = 0; i < cards.length; i++) {
        if (i === curIdx) continue;
        const r = cards[i].getBoundingClientRect();
        const mid = r.top + r.height / 2;
        if (i < curIdx && ghostMidY < mid) {
          targetIdx = i;
          break;
        }
        if (i > curIdx && ghostMidY > mid) {
          targetIdx = i;
        }
      }

      if (targetIdx !== curIdx) {
        const beforeRects = new Map();
        cards.forEach((c) => beforeRects.set(c, c.getBoundingClientRect()));
        const refNode = targetIdx > curIdx ? cards[targetIdx].nextSibling : cards[targetIdx];
        secEl.insertBefore(active.cardEl, refNode);
        animateSiblingsFlip(secEl, beforeRects, active.cardEl);
        if (navigator.vibrate) navigator.vibrate(6);
      }
    }

    function runAutoScroll() {
      if (!active) { stopAutoScroll(); return; }
      const rect = listEl.getBoundingClientRect();
      const edge = 56;
      let speed = 0;
      if (active.lastY < rect.top + edge) {
        speed = -Math.ceil(((rect.top + edge - active.lastY) / edge) * 9);
      } else if (active.lastY > rect.bottom - edge) {
        speed = Math.ceil(((active.lastY - (rect.bottom - edge)) / edge) * 9);
      }
      if (speed !== 0) {
        listEl.scrollTop += speed;
        updateOrderForPointer(active.lastY);
      }
      scrollRaf = requestAnimationFrame(runAutoScroll);
    }

    function startDrag(p) {
      const secEl = p.cardEl.closest('.garden-sec-cards');
      if (!secEl) return;
      const catCards = Array.from(secEl.querySelectorAll('.garden-card'));
      if (catCards.length < 2) return;

      const origRect = p.cardEl.getBoundingClientRect();
      const ghost = p.cardEl.cloneNode(true);
      ghost.classList.remove('is-drag-placeholder');
      ghost.classList.add('garden-drag-ghost');
      ghost.style.position = 'fixed';
      ghost.style.left = `${origRect.left}px`;
      ghost.style.top = `${origRect.top}px`;
      ghost.style.width = `${origRect.width}px`;
      ghost.style.height = `${origRect.height}px`;
      ghost.style.margin = '0';
      ghost.style.transform = 'translate3d(0, 0, 0) scale(1.03)';
      document.body.appendChild(ghost);

      p.cardEl.classList.add('is-drag-placeholder');
      state.isDraggingGarden = true;
      if (navigator.vibrate) navigator.vibrate(14);

      active = {
        cardEl: p.cardEl,
        secEl,
        catKey: secEl.dataset.gardenCat || getGardenRepeatKey(state.gardenItems.find((x) => x.id === p.cardEl.dataset.gardenId)),
        ghost,
        origRect,
        startY: p.startY,
        lastY: p.startY,
        pointerType: p.pointerType
      };
      scrollRaf = requestAnimationFrame(runAutoScroll);
    }

    function finishDrag() {
      clearPending();
      if (!active) return;
      stopAutoScroll();

      const { cardEl, secEl, catKey, ghost } = active;
      active = null;
      state.isDraggingGarden = false;
      state.lastGardenDragEnd = Date.now();

      const newCatIds = Array.from(secEl.querySelectorAll('.garden-card'))
        .map((c) => c.dataset.gardenId)
        .filter(Boolean);

      ghost.remove();
      cardEl.classList.remove('is-drag-placeholder');
      secEl.querySelectorAll('.is-drag-sibling').forEach((el) => el.classList.remove('is-drag-sibling'));

      if (newCatIds.length >= 2) {
        const byId = new Map(state.gardenItems.map((it) => [it.id, it]));
        const reorderedCatItems = newCatIds.map((id) => byId.get(id)).filter(Boolean);
        let cursor = 0;
        let changed = false;
        const nextItems = state.gardenItems.map((it) => {
          if (getGardenRepeatKey(it) === catKey && cursor < reorderedCatItems.length) {
            const repItem = reorderedCatItems[cursor++];
            if (repItem.id !== it.id) changed = true;
            return repItem;
          }
          return it;
        });
        if (changed) {
          state.gardenItems = nextItems;
          saveGardenItems();
          renderGarden();
        }
      }
    }

    function beginHold(cardEl, x, y, pointerType) {
      clearPending();
      const secEl = cardEl.closest('.garden-sec-cards');
      if (!secEl || secEl.querySelectorAll('.garden-card').length < 2) return;
      pending = { cardEl, startX: x, startY: y, pointerType };
      holdTimer = setTimeout(() => {
        if (!pending) return;
        const p = pending;
        clearPending();
        startDrag(p);
      }, 260);
    }

    listEl.addEventListener('touchstart', (e) => {
      if (e.touches.length !== 1) { clearPending(); return; }
      if (e.target.closest('[data-garden-toggle], [data-garden-edit], [data-garden-del]')) return;
      const cardEl = e.target.closest('.garden-card');
      if (!cardEl) return;
      const t = e.touches[0];
      beginHold(cardEl, t.clientX, t.clientY, 'touch');
    }, { passive: true });

    window.addEventListener('touchmove', (e) => {
      if (pending && pending.pointerType === 'touch') {
        if (e.touches.length !== 1) { clearPending(); return; }
        const t = e.touches[0];
        if (Math.hypot(t.clientX - pending.startX, t.clientY - pending.startY) > 10) {
          clearPending();
        }
        return;
      }
      if (!active || active.pointerType !== 'touch') return;
      if (e.touches.length !== 1) { finishDrag(); return; }
      e.preventDefault();
      e.stopPropagation();
      const t = e.touches[0];
      active.lastY = t.clientY;
      updateOrderForPointer(t.clientY);
    }, { passive: false });

    window.addEventListener('touchend', () => {
      if (pending && pending.pointerType === 'touch') clearPending();
      if (active && active.pointerType === 'touch') finishDrag();
    }, { passive: true });

    window.addEventListener('touchcancel', () => {
      if (pending && pending.pointerType === 'touch') clearPending();
      if (active && active.pointerType === 'touch') finishDrag();
    }, { passive: true });

    listEl.addEventListener('mousedown', (e) => {
      if (e.button !== 0) return;
      if (e.target.closest('[data-garden-toggle], [data-garden-edit], [data-garden-del]')) return;
      const cardEl = e.target.closest('.garden-card');
      if (!cardEl) return;
      beginHold(cardEl, e.clientX, e.clientY, 'mouse');
    });

    window.addEventListener('mousemove', (e) => {
      if (pending && pending.pointerType === 'mouse') {
        if (Math.hypot(e.clientX - pending.startX, e.clientY - pending.startY) > 8) {
          clearPending();
        }
        return;
      }
      if (!active || active.pointerType !== 'mouse') return;
      e.preventDefault();
      active.lastY = e.clientY;
      updateOrderForPointer(e.clientY);
    });

    window.addEventListener('mouseup', () => {
      if (pending && pending.pointerType === 'mouse') clearPending();
      if (active && active.pointerType === 'mouse') finishDrag();
    });
  }

  state.userDecks = loadUserDecks();
  state.activeDeckId = loadActiveDeckId(state.userDecks);
  rebuildActiveCards();

  initLanguageObserver();
  applyStaticDomLanguage();
  initGlobalMediaPickers();
  syncBrowserPermissionStatesSilently();
  initTextboxAutoGrowAndKeyboardLift();
  initUniversalVoiceInputEngine();
  initUniversalPhotoLongPressSave();
  bindCardSwipe();
  bindGlobalPinchGesture();
  initDeckCardsDragEngine();
  initTodoScopeSwitcher();
  initTodoDragEngine();
  initGardenDragEngine();
  initPlacesAndOverviewDrag();
  let initialCardIdx = 0;
  let hasExplicitStartCard = false;
  try {
    const startCardParam = new URLSearchParams(window.location.search).get('card');
    if (startCardParam && CARD_REGISTRY.has(startCardParam)) {
      const foundIdx = CARDS.findIndex((c) => c.id === startCardParam);
      if (foundIdx !== -1) {
        initialCardIdx = foundIdx;
        hasExplicitStartCard = true;
      } else {
        state.trialCardId = startCardParam;
        rebuildActiveCards({ preferCardId: startCardParam });
        initialCardIdx = 0;
        hasExplicitStartCard = true;
      }
    }
  } catch {}
  switchCard(initialCardIdx, 1);
  renderBudget();
  renderTodos();
  renderSoulCard(false);
  renderThinks();
  renderGarden();
  renderDefines();
  startGardenScheduler();
  initPlacesStorage();
  initSoulStorage();
  updateBottomStamp();
  resyncActiveCardStatusBar(true);
  runSplashSequence(!hasExplicitStartCard);
})();
