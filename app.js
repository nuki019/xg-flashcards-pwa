(() => {
  'use strict';

  const DECK = window.XIGAI_DECK || { cards: [], realPapers: [] };
  const RAW_CARDS = DECK.cards || [];
  const REAL_PAPERS = DECK.realPapers || [];
  const FC_GROUPS = window.XIGAI_FLASHCARD_GROUPS || [];
  const RAW_FLASHCARDS = window.XIGAI_FLASHCARDS || [];

  const STORAGE_KEY = 'hit_xigai_state_v5';
  const PREFS_KEY = 'hit_xigai_prefs_v5';
  const AI_KEY = 'hit_xigai_ai_v5';
  const MOCK_KEY = 'hit_xigai_mock_v5';

  // 哈工大本部官方 60 分闭卷试卷 6 大题型元数据（平时 40 分 + 期末闭卷 60 分）
  const DECK_SPECS = [
    {
      id: 'single',
      order: '一、单选题',
      shortName: '单选',
      examPts: 10,
      examSpec: '10题×1分',
      desc: '句眼精准配对（最本质/最大/基石/晴雨表），点击即判',
      highlight: false,
    },
    {
      id: 'multi',
      order: '二、多选题',
      shortName: '多选',
      examPts: 8,
      examSpec: '8题×1分 · 易丢分',
      desc: '成组词 + 2030/2060互换 + 哈工大校情与绝对化排雷',
      highlight: true,
    },
    {
      id: 'analysis',
      order: '三、辨析题',
      shortName: '辨析',
      examPts: 6,
      examSpec: '2题×3分',
      desc: 'A/B 关系割裂三句话拿满分（可切通勤速刷判对错）',
      highlight: false,
    },
    {
      id: 'short',
      order: '四、简答题',
      shortName: '简答',
      examPts: 6,
      examSpec: '2题×3分 · 一句默写',
      desc: '极简原话关键词挖空默写，不套冗长模板、5秒一卡',
      highlight: true,
    },
    {
      id: 'essay',
      order: '五、论述题',
      shortName: '论述',
      examPts: 15,
      examSpec: '3题×5分',
      desc: '总起定位 + 3–5条展开要点 + 考场避坑，支持采分秒判',
      highlight: false,
    },
    {
      id: 'material',
      order: '六、材料分析',
      shortName: '材料',
      examPts: 15,
      examSpec: '第1问7分 + 第2问8分',
      desc: '含26春/25秋丁香人才周/25春原题，双问拆分 + 青年金句',
      highlight: true,
    },
  ];

  // 紧凑 3 档快捷策略（替代原马原 6 项手动权重滑块）
  const STRATEGY_PROFILES = {
    balanced: {
      desc: '按三区联考整本书（导论+1–17章）60 分闭卷比例均衡抽题，错题 3 步自动回流',
      weights: { single: 1.0, multi: 1.4, analysis: 1.0, short: 1.1, essay: 1.4, material: 1.5 },
    },
    quick_score: {
      desc: '冲刺最快提分组合：高权重聚焦多选(8分) + 简答一句默写(6分) + 辨析(6分)',
      weights: { single: 0.8, multi: 2.5, analysis: 1.8, short: 2.4, essay: 0.4, material: 0.4 },
    },
    big_q: {
      desc: '考前大题攻坚：高权重聚焦 5 分论述(15分) + 15 分双问材料(15分) + 辨析',
      weights: { single: 0.2, multi: 0.5, analysis: 1.4, short: 0.8, essay: 2.6, material: 2.8 },
    },
  };

  const CF_TUNNEL_GRADE_URL = 'https://generation-ids-streaming-use.trycloudflare.com/api/grade';
  const DEFAULT_AI_ENDPOINT =
    location.protocol.startsWith('http') && !location.hostname.endsWith('github.io')
      ? '/api/grade'
      : CF_TUNNEL_GRADE_URL;

  const $ = (id) => document.getElementById(id);

  // ===== 持久化状态（自动兼容旧键迁移至 hit_xigai_* 隔离前缀） =====
  function loadJson(key, fallback, legacyKey = null) {
    try {
      let raw = localStorage.getItem(key);
      if (!raw && legacyKey) raw = localStorage.getItem(legacyKey);
      return raw ? { ...fallback, ...JSON.parse(raw) } : { ...fallback };
    } catch {
      return { ...fallback };
    }
  }

  let state = loadJson(STORAGE_KEY, {
    progress: {},
    flashMastered: {},
    today: { date: todayStr(), count: 0 },
    mockCount: 0,
  }, 'xigai_pwa_v3_state');
  if (!state.flashMastered) state.flashMastered = {};

  let prefs = loadJson(PREFS_KEY, {
    strategy: 'balanced',
    studyScope: 'sprint',
    autoNextOnCorrect: false,
    anaFastMode: false,
    essayCloze: false,
  }, 'xigai_pwa_v3_prefs');
  if (prefs.studyScope !== 'sprint' && prefs.studyScope !== 'full') prefs.studyScope = 'sprint';

  let aiConfig = loadJson(AI_KEY, {
    endpoint: DEFAULT_AI_ENDPOINT,
    token: '',
    model: '',
  }, 'xigai_pwa_v3_ai');
  if (!aiConfig.endpoint) aiConfig.endpoint = DEFAULT_AI_ENDPOINT;

  function saveState() { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }
  function savePrefs() { localStorage.setItem(PREFS_KEY, JSON.stringify(prefs)); }
  function saveAi() { localStorage.setItem(AI_KEY, JSON.stringify(aiConfig)); }

  function todayStr() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }
  function ensureToday() {
    const t = todayStr();
    if (!state.today || state.today.date !== t) state.today = { date: t, count: 0 };
  }

  // ===== 运行时会话状态 =====
  let activeView = 'home';
  let currentMode = 'smart';
  let currentChapter = 'all';
  let wrongOnly = false;

  let currentCard = null;
  let countedCardId = null;
  let historyStack = [];
  let recentSeen = [];
  let sessionStep = 0;
  let wrongAtStep = {};
  let autoNextTimer = null;
  let aiRequestBusy = false;

  // 当前单卡局部交互状态
  let choiceSelected = new Set();
  let choiceSubmitted = false;
  let shortClozeActive = true;
  let judgeSubmitted = false;
  let reasonSubmitted = false;

  // 3D 翻卡闪卡状态
  let fcGroup = 'all';
  let fcChapter = 'all';
  let fcUnmasteredOnly = false;
  let fcQueue = [];
  let fcIdx = 0;
  let fcFlipped = false;
  let fcTouchStartX = 0;
  let fcTouchStartY = 0;
  let fcSuppressClickUntil = 0;

  // 模考状态
  let mockSession = null;
  let mockTimerHandle = null;

  // ===== 基础工具 =====
  function escapeHtml(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function showToast(msg, ms = 2200) {
    const el = $('toast');
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(el._t);
    el._t = setTimeout(() => { el.hidden = true; }, ms);
  }

  function renderRichText(text, cloze = false) {
    if (!text) return '';
    return String(text)
      .split('\n')
      .filter((l) => l.trim())
      .map((line) => {
        let html = escapeHtml(line);
        html = html.replace(/\*\*([^*]+)\*\*/g, (_, inner) =>
          cloze
            ? `<span class="cloze-blank" tabindex="0">${inner}</span>`
            : `<strong class="kw-hl">${inner}</strong>`
        );
        return `<p class="ans-line">${html}</p>`;
      })
      .join('');
  }

  function renderInlineCloze(text, cloze = false) {
    return escapeHtml(text || '').replace(/\*\*([^*]+)\*\*/g, (_, inner) =>
      cloze
        ? `<span class="cloze-blank" tabindex="0">${inner}</span>`
        : `<strong class="kw-hl">${inner}</strong>`
    );
  }

  const HIT_TOPIC_KEY = '__hit_history__';

  function getActiveCards() {
    if (prefs.studyScope === 'sprint') {
      return RAW_CARDS.filter((c) => c.tier !== 'P2');
    }
    return RAW_CARDS;
  }

  function getActiveFlashcards() {
    if (prefs.studyScope === 'sprint') {
      return RAW_FLASHCARDS.filter((c) => c.tier !== 'ext');
    }
    return RAW_FLASHCARDS;
  }

  function getActiveFcGroups() {
    return FC_GROUPS;
  }

  function renderSkeletonBox(containerEl, skeleton, title = '采分点骨架（勾选自检）') {
    if (!containerEl) return;
    const list = Array.isArray(skeleton) ? skeleton : [];
    if (!list.length) {
      containerEl.hidden = true;
      containerEl.innerHTML = '';
      return;
    }
    containerEl.hidden = false;
    containerEl.innerHTML = `
      <div class="skel-head">
        <span>${escapeHtml(title)}</span>
        <span class="skel-count">已答 0/${list.length}</span>
      </div>
      <div class="skel-list">
        ${list.map((s) => `
          <label class="skel-item">
            <input type="checkbox" />
            <span><span class="skel-wt">${s.weight}分</span>${escapeHtml(s.text)}</span>
          </label>
        `).join('')}
      </div>
    `;
    const countEl = containerEl.querySelector('.skel-count');
    containerEl.querySelectorAll('.skel-item input').forEach((chk) => {
      chk.addEventListener('change', () => {
        chk.closest('.skel-item')?.classList.toggle('checked', chk.checked);
        const done = containerEl.querySelectorAll('.skel-item input:checked').length;
        if (countEl) countEl.textContent = `已答 ${done}/${list.length}`;
      });
    });
  }

  function getCardProg(id) {
    return state.progress[id] || { mastered: false, wrong: false, reviews: 0, lastAt: 0 };
  }

  function deckLabel(deckId) {
    const spec = DECK_SPECS.find((d) => d.id === deckId);
    return spec ? spec.shortName : deckId;
  }

  // ===== 顶栏状态与复习进度计算 =====
  function updateCountdown() {
    $('countdownBadge').textContent = '三区联考 · 60分闭卷';
  }

  function shortChapterName(ch) {
    const s = String(ch || '');
    if (s.startsWith('导论')) return '导论';
    const m = s.match(/^第([一二三四五六七八九十百]+)章/);
    if (!m) return s.slice(0, 6);
    const map = {
      一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9, 十: 10,
      十一: 11, 十二: 12, 十三: 13, 十四: 14, 十五: 15, 十六: 16, 十七: 17,
    };
    return map[m[1]] ? `第${map[m[1]]}章` : m[0];
  }

  function autoResizeTextarea(ta) {
    if (!ta) return;
    ta.style.height = 'auto';
    const maxH = Math.round(window.innerHeight * 0.42);
    ta.style.height = `${Math.min(Math.max(ta.scrollHeight, 118), Math.max(maxH, 200))}px`;
  }

  function keepStemVisibleOnFocus(ta, stemEl) {
    if (!ta || !stemEl) return;
    ta.addEventListener('focus', () => {
      setTimeout(() => {
        if (stemEl && !stemEl.hidden) {
          stemEl.scrollIntoView({ block: 'start', behavior: 'smooth' });
        }
      }, 120);
    });
  }

  function calcDeckStats(deckId) {
    const list = deckId === 'all'
      ? getActiveCards()
      : getActiveCards().filter((c) => c.deck === deckId);
    let mastered = 0;
    let wrong = 0;
    let seen = 0;
    for (const c of list) {
      const p = getCardProg(c.id);
      if (p.mastered) mastered++;
      if (p.wrong) wrong++;
      if (p.reviews > 0) seen++;
    }
    const total = list.length;
    const pct = total ? Math.round((mastered / total) * 100) : 0;
    return { total, mastered, wrong, seen, pct };
  }

  function calcOverallProgress() {
    const qSt = calcDeckStats('all');
    const fcs = getActiveFlashcards();
    const fcTotal = fcs.length;
    const fcMastered = fcs.filter((c) => state.flashMastered[c.id]).length;
    const done = qSt.mastered + fcMastered;
    const total = qSt.total + fcTotal;
    const pct = total ? (done / total) * 100 : 0;
    return { qSt, fcTotal, fcMastered, done, total, pct };
  }

  // ===== 视图切换 =====
  function switchView(viewName, opts = {}) {
    if (autoNextTimer) { clearTimeout(autoNextTimer); autoNextTimer = null; }
    if (viewName === 'study' && !currentCard && !opts.skipAutoEnter) {
      enterDeck(currentMode || 'smart');
      return;
    }
    activeView = viewName;
    document.body.classList.toggle('focus-mode', viewName === 'study' || viewName === 'mock');
    document.querySelectorAll('.view').forEach((v) => v.classList.remove('active'));
    const target = $(`view-${viewName}`);
    if (target) target.classList.add('active');
    document.querySelectorAll('.nav-tab').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.view === viewName);
    });
    if (viewName === 'home') renderHome();
    if (viewName === 'flashcards') {
      if (!fcQueue.length) rebuildFlashQueue(false);
      renderFlashcards();
    }
    if (viewName === 'mock') renderMockLobby();
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  function openModal(id) { $(id).hidden = false; }
  function closeModal(id) { $(id).hidden = true; }

  // ===== 视图 1：试卷总览（60 分地图 · 导论+1–17章顺序排列） =====
  const CHAPTER_ORDER = [
    '导论', '第一章', '第二章', '第三章', '第四章', '第五章', '第六章',
    '第七章', '第八章', '第九章', '第十章', '第十一章', '第十二章',
    '第十三章', '第十四章', '第十五章', '第十六章', '第十七章',
  ];
  function chapterRank(ch) {
    const idx = CHAPTER_ORDER.findIndex((prefix) => String(ch || '').startsWith(prefix));
    return idx === -1 ? 999 : idx;
  }

  function populateChapterFilter() {
    const active = getActiveCards();
    const chapters = [...new Set(active.map((c) => c.chapter))]
      .sort((a, b) => chapterRank(a) - chapterRank(b));
    const hitCnt = RAW_CARDS.filter((c) => c.topicTag === 'hit_history').length;
    const sel = $('chapterFilter');
    const prev = sel.value || 'all';
    const scopePrefix = prefs.studyScope === 'sprint' ? '冲刺精选 1–17 章' : '全书 1–17 章';
    sel.innerHTML = `<option value="all">${scopePrefix} (${active.length}题)</option>` +
      `<option value="${HIT_TOPIC_KEY}">🏛️ 校史专题训练 (${hitCnt}题)</option>` +
      chapters.map((ch) => `<option value="${escapeHtml(ch)}">${escapeHtml(ch)}</option>`).join('');
    sel.value = (prev === HIT_TOPIC_KEY || chapters.includes(prev)) ? prev : 'all';
    currentChapter = sel.value;
  }

  function renderHome() {
    ensureToday();
    populateChapterFilter();
    const prog = calcOverallProgress();
    const allSt = prog.qSt;
    const isSprint = prefs.studyScope === 'sprint';

    $('estScoreVal').textContent = `${prog.pct.toFixed(1)}%`;
    $('heroScopeLabel').textContent = isSprint ? '冲刺复习进度' : '全书复习进度';
    $('estScoreBar').style.width = `${Math.min(100, prog.pct)}%`;
    $('todayCountVal').textContent = String(state.today.count || 0);
    $('wrongCountVal').textContent = String(allSt.wrong);
    $('masteryText').textContent = `刷题 ${allSt.mastered}/${allSt.total} · 翻卡 ${prog.fcMastered}/${prog.fcTotal}`;

    // 冲刺 / 全书切换态
    $('scopeSwitch').querySelectorAll('.scope-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.scope === prefs.studyScope);
    });
    const fcOpt = $('searchFcOpt');
    if (fcOpt) fcOpt.textContent = `🃏 翻卡(${prog.fcTotal})`;
    const scopeInfo = $('settingsScopeInfo');
    if (scopeInfo) {
      const spQ = RAW_CARDS.filter((c) => c.tier !== 'P2').length;
      const spF = RAW_FLASHCARDS.filter((c) => c.tier !== 'ext').length;
      scopeInfo.textContent = `当前：${isSprint ? '冲刺精简' : '全书完整'} · 冲刺 ${spQ} 题/${spF} 翻卡 ｜ 全书 ${RAW_CARDS.length} 题/${RAW_FLASHCARDS.length} 翻卡`;
    }

    // 策略条
    $('strategyGroup').querySelectorAll('.seg-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.strategy === prefs.strategy);
    });

    // 6 大题型紧凑卡片（无多余说明文案）
    const grid = $('deckGrid');
    grid.innerHTML = '';
    for (const spec of DECK_SPECS) {
      const st = calcDeckStats(spec.id);
      const tile = document.createElement('button');
      tile.type = 'button';
      tile.className = `deck-tile${spec.highlight ? ' highlight' : ''}`;
      tile.innerHTML = `
        <div class="tile-top">
          <span class="tile-name">${spec.order}</span>
          <span class="tile-score">${spec.examPts}分</span>
        </div>
        <div class="tile-bar"><div style="width:${st.pct}%"></div></div>
        <div class="tile-foot">
          <span>${st.mastered}/${st.total}</span>
          ${st.wrong > 0 ? `<span class="tile-wrong">错 ${st.wrong}</span>` : `<span>${st.pct}%</span>`}
        </div>
      `;
      tile.addEventListener('click', () => enterDeck(spec.id));
      grid.appendChild(tile);
    }

    $('wrongOnlyToggle').checked = wrongOnly;
    $('autoNextToggle').checked = Boolean(prefs.autoNextOnCorrect);
  }

  // ===== 视图 2：一级核心页「🃏 正反面 3D 翻卡闪卡（支持专题 + 按章双筛选）」 =====
  function getGroupFlashcards(groupId = fcGroup, chapterId = fcChapter) {
    let active = getActiveFlashcards();
    if (groupId !== 'all') active = active.filter((c) => c.group === groupId);
    if (chapterId !== 'all') active = active.filter((c) => c.chapter === chapterId);
    return active;
  }

  function populateFcChapterFilter() {
    const sel = $('fcChapterFilter');
    if (!sel) return;
    const allFcs = getActiveFlashcards();
    const chapters = [...new Set(allFcs.map((c) => c.chapter).filter(Boolean))]
      .sort((a, b) => chapterRank(a) - chapterRank(b));
    const prev = fcChapter;
    sel.innerHTML = `<option value="all">全部章节 (${allFcs.length})</option>` +
      chapters.map((ch) => {
        const cnt = allFcs.filter((c) => c.chapter === ch).length;
        const label = ch === '跨章考场语料' ? '考场语料' : shortChapterName(ch);
        return `<option value="${escapeHtml(ch)}">${escapeHtml(label)} (${cnt})</option>`;
      }).join('');
    sel.value = chapters.includes(prev) ? prev : 'all';
    fcChapter = sel.value;
  }

  function rebuildFlashQueue(shuffle = false) {
    let list = getGroupFlashcards(fcGroup, fcChapter);
    if (fcUnmasteredOnly) {
      list = list.filter((c) => !state.flashMastered[c.id]);
    }
    fcQueue = [...list];
    if (shuffle) {
      for (let i = fcQueue.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [fcQueue[i], fcQueue[j]] = [fcQueue[j], fcQueue[i]];
      }
    }
    fcIdx = 0;
    fcFlipped = false;
  }

  function renderFlashcards() {
    populateFcChapterFilter();
    const groups = getActiveFcGroups();
    if (!groups.some((g) => g.id === fcGroup)) {
      fcGroup = 'all';
      rebuildFlashQueue(false);
    }

    // 分组标签（计数随当前所选章节同步更新）
    const tabsEl = $('fcGroupTabs');
    tabsEl.innerHTML = '';
    for (const g of groups) {
      const cnt = getGroupFlashcards(g.id, fcChapter).length;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `conf-tab${g.id === fcGroup ? ' active' : ''}`;
      btn.textContent = `${g.short} (${cnt})`;
      btn.addEventListener('click', () => {
        fcGroup = g.id;
        rebuildFlashQueue(false);
        renderFlashcards();
        btn.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
      });
      tabsEl.appendChild(btn);
    }

    const groupAll = getGroupFlashcards(fcGroup, fcChapter);
    const masteredCnt = groupAll.filter((c) => state.flashMastered[c.id]).length;
    const pct = groupAll.length ? Math.round((masteredCnt / groupAll.length) * 100) : 0;

    $('fcUnmasteredOnly').checked = fcUnmasteredOnly;
    $('fcMasteredPill').textContent = `会 ${masteredCnt}/${groupAll.length}`;
    $('fcProgressBar').style.width = `${pct}%`;

    const cardEl = $('fcCard');
    cardEl.classList.toggle('flipped', fcFlipped);

    if (!fcQueue.length) {
      $('fcCounter').textContent = '0/0';
      $('fcFrontGroup').textContent = groupAll.length === 0 ? '暂无卡片' : '🎉 全部完成';
      $('fcFrontTag').textContent = groupAll.length === 0 ? '换筛选项' : '已清空';
      $('fcFrontId').textContent = '';
      $('fcFrontText').textContent = groupAll.length === 0
        ? '当前专题与章节组合下没有闪卡，请点左上角「全部混刷」查看本章全部闪卡！'
        : '本组闪卡已全部标记为「已记住」！点击右上角「↺」或取消「未会」可再过一遍。';
      $('fcBackTag').textContent = '';
      $('fcBackId').textContent = '';
      $('fcBackText').textContent = '可以切到「📝 刷题」或「🎯 模考」实战检验！';
      $('fcBackNote').hidden = true;
      return;
    }

    if (fcIdx >= fcQueue.length) fcIdx = 0;
    if (fcIdx < 0) fcIdx = fcQueue.length - 1;
    const fc = fcQueue[fcIdx];
    const gMeta = FC_GROUPS.find((g) => g.id === fc.group);
    const isMastered = Boolean(state.flashMastered[fc.id]);

    $('fcCounter').textContent = `${fcIdx + 1}/${fcQueue.length}`;
    $('fcFrontGroup').textContent = fc.chapter && fc.chapter !== '跨章考场语料' ? shortChapterName(fc.chapter) : (gMeta ? gMeta.short : fc.group);
    $('fcFrontTag').textContent = isMastered ? `✓ 已会 · ${fc.tag}` : fc.tag;
    $('fcFrontId').textContent = `#${fc.id}`;
    $('fcFrontText').textContent = fc.front;

    $('fcBackTag').textContent = fc.tag;
    $('fcBackId').textContent = `#${fc.id}`;
    $('fcBackText').textContent = fc.back;
    if (fc.note) {
      $('fcBackNote').hidden = false;
      $('fcBackNote').textContent = fc.note;
    } else {
      $('fcBackNote').hidden = true;
    }
  }

  function flipFlashcard() {
    if (!fcQueue.length) return;
    fcFlipped = !fcFlipped;
    $('fcCard').classList.toggle('flipped', fcFlipped);
  }

  function stepFlashcard(delta) {
    if (!fcQueue.length) return;
    fcFlipped = false;
    fcIdx = (fcIdx + delta + fcQueue.length) % fcQueue.length;
    renderFlashcards();
  }

  function markFlashcard(known) {
    if (!fcQueue.length) return;
    const fc = fcQueue[fcIdx];
    ensureToday();
    state.today.count++;
    if (known) {
      state.flashMastered[fc.id] = true;
      saveState();
      if (fcUnmasteredOnly) {
        fcQueue.splice(fcIdx, 1);
        fcFlipped = false;
        renderFlashcards();
      } else {
        stepFlashcard(1);
      }
      showToast('✓ 已标为记住', 900);
    } else {
      delete state.flashMastered[fc.id];
      saveState();
      // 没记住：把该卡插到 3 张之后再巩固一次
      if (fcQueue.length > 3) {
        fcQueue.splice(fcIdx, 1);
        const insertAt = Math.min(fcQueue.length, fcIdx + 3);
        fcQueue.splice(insertAt, 0, fc);
        fcFlipped = false;
        renderFlashcards();
      } else {
        stepFlashcard(1);
      }
      showToast('已记下，3 张后再次出现', 1100);
    }
  }

  // ===== 抽题调度引擎 =====
  function filterByScopeAndChapter(mode = currentMode) {
    let list = currentChapter === HIT_TOPIC_KEY
      ? RAW_CARDS.filter((c) => c.topicTag === 'hit_history')
      : getActiveCards();
    if (mode !== 'smart') list = list.filter((c) => c.deck === mode);
    if (currentChapter !== 'all' && currentChapter !== HIT_TOPIC_KEY) {
      list = list.filter((c) => c.chapter === currentChapter);
    }
    return list;
  }

  function getTotalInFilter(mode = currentMode) {
    return filterByScopeAndChapter(mode).length;
  }

  function getPool(mode = currentMode) {
    let list = filterByScopeAndChapter(mode);
    if (wrongOnly) {
      list = list.filter((c) => getCardProg(c.id).wrong);
    } else {
      list = list.filter((c) => !getCardProg(c.id).mastered);
    }
    return list;
  }

  function emptyPoolMessage(mode = currentMode, isWrongMode = wrongOnly) {
    if (getTotalInFilter(mode) === 0) {
      return '当前筛选下该题型暂无题目，请切回「全部章节」或切换题型';
    }
    if (isWrongMode) return '当前范围内没有待清错题！';
    return '该范围已全部标会，可切全书模式或去模考检验！';
  }

  function cardPriority(card) {
    const p = getCardProg(card.id);
    const prof = STRATEGY_PROFILES[prefs.strategy] || STRATEGY_PROFILES.balanced;
    let w = prof.weights[card.deck] || 1.0;
    if (p.wrong) w *= 2.8;
    else if (p.reviews === 0) w *= 1.4;
    if (!p.mastered && p.lastAt > 0) {
      const ageHrs = (Date.now() - p.lastAt) / 3600000;
      if (ageHrs >= 72) w *= 2.1;
      else if (ageHrs >= 24) w *= 1.6;
    }
    if (card.tier === 'P0') w *= 1.45;
    if ((card.repeatCount || 0) >= 2) w *= (1 + Math.min(card.repeatCount, 4) * 0.2);
    if (/真题|连续|校史/.test(card.priorityTag || '')) w *= 1.25;
    return w;
  }

  function pickNextCard(excludeId = null) {
    const pool = getPool();
    if (!pool.length) return null;

    // 错题 3 步强制回流
    const dueWrong = pool.find(
      (c) => c.id !== excludeId && wrongAtStep[c.id] !== undefined && sessionStep - wrongAtStep[c.id] >= 3
    );
    if (dueWrong) {
      delete wrongAtStep[dueWrong.id];
      return dueWrong;
    }

    const fresh = pool.filter((c) => c.id !== excludeId && !recentSeen.slice(-4).includes(c.id));
    const cands = fresh.length ? fresh : pool.filter((c) => c.id !== excludeId);
    const finalPool = cands.length ? cands : pool;

    const weighted = finalPool.map((c) => ({ c, w: cardPriority(c) }));
    const sum = weighted.reduce((a, x) => a + x.w, 0);
    let r = Math.random() * sum;
    for (const x of weighted) {
      r -= x.w;
      if (r <= 0) return x.c;
    }
    return weighted[weighted.length - 1].c;
  }

  function enterDeck(mode, opts = {}) {
    currentMode = mode;
    if (opts.chapter !== undefined) {
      currentChapter = opts.chapter;
      if (!opts.temporaryChapter) $('chapterFilter').value = currentChapter;
    } else if (currentChapter === HIT_TOPIC_KEY && getTotalInFilter(mode) === 0) {
      currentChapter = 'all';
      $('chapterFilter').value = 'all';
    }
    if (opts.wrongOnly !== undefined) {
      wrongOnly = opts.wrongOnly;
      $('wrongOnlyToggle').checked = wrongOnly;
    }
    historyStack = [];
    recentSeen = [];
    sessionStep = 0;

    const first = opts.targetCard || pickNextCard();
    if (!first) {
      showToast(emptyPoolMessage(mode, wrongOnly), 2600);
      return;
    }
    renderStudyCard(first);
    switchView('study', { skipAutoEnter: true });
  }

  function updateCardStateBadge(card) {
    const badge = $('qStateBadge');
    if (!badge || !card) return;
    const p = getCardProg(card.id);
    badge.hidden = false;
    if (p.mastered) {
      badge.className = 'badge state-badge ok';
      badge.textContent = '✓ 已会';
    } else if (p.wrong) {
      badge.className = 'badge state-badge bad';
      badge.textContent = '✕ 错题';
    } else {
      badge.className = 'badge state-badge';
      badge.textContent = p.reviews > 0 ? '复习中' : '未学';
    }
  }

  function updateStudyTopbar() {
    const spec = DECK_SPECS.find((d) => d.id === currentMode);
    $('studyDeckName').textContent = currentChapter === HIT_TOPIC_KEY
      ? (spec ? `校史 · ${spec.shortName}` : '校史专题训练')
      : (spec ? spec.order : (prefs.studyScope === 'sprint' ? '冲刺智能刷' : '全书智能刷'));
    const pool = getPool();
    $('studyPoolChip').textContent = `余 ${pool.length}`;
    const st = calcDeckStats(currentMode === 'smart' ? 'all' : currentMode);
    $('studyProgressBar').style.width = `${st.pct}%`;
    $('studyWrongNum').textContent = String(st.wrong);
    $('studyWrongToggleBtn').classList.toggle('active', wrongOnly);
    if (currentCard) updateCardStateBadge(currentCard);
  }

  // ===== 本地关键词采分点判分器（兼容简答 3分 / 辨析 3分 / 论述 5分 / 材料单问 7或8分） =====
  const VERDICT_FALSE_SYNONYMS = ['错误', '片面', '不对', '不成立', '不准确', '割裂', '偏颇', '不科学', '有误', '不正确', '不能'];
  const VERDICT_TRUE_SYNONYMS = ['正确', '成立', '合理', '科学', '准确', '无误', '是对的'];

  function scoreRubric(rubric, userText, maxScore) {
    const norm = String(userText || '').toLowerCase().replace(/\s+/g, '');
    const weightTotal = (rubric || []).reduce((s, r) => s + Number(r.weight || 1), 0) || 1;
    let hitW = 0;
    const details = (rubric || []).map((r) => {
      const baseKws = (r.keywords || []).map((k) => String(k).trim()).filter((k) => k.length >= 2);
      const isVerdictPoint = /定性|判对错|正确|错误|片面|观点/.test(String(r.point || '')) && Number(r.weight || 1) <= 1.5;
      let kws = baseKws;
      let need = baseKws.length >= 4 ? 2 : 1;
      if (isVerdictPoint) {
        const isFalseVerdict = baseKws.some((k) => /错误|片面|割裂|偏颇|不对|不准确|不科学|不能|不是/.test(k))
          || /错误|片面|不成立|不对/.test(String(r.point || ''));
        const extra = isFalseVerdict ? VERDICT_FALSE_SYNONYMS : VERDICT_TRUE_SYNONYMS;
        kws = [...new Set([...baseKws, ...extra])];
        need = 1;
      }
      const matched = kws.filter((k) => norm.includes(k.toLowerCase()));
      const ratio = matched.length >= need ? 1 : matched.length > 0 ? 0.5 : 0;
      hitW += ratio * Number(r.weight || 1);
      return { point: r.point, weight: r.weight, ratio, matched: matched.slice(0, 4) };
    });
    const ratio = hitW / weightTotal;
    const score = Math.round(ratio * maxScore * 2) / 2;
    return { score, maxScore, ratio, details };
  }

  function renderGradeHtml(res, title = '本地采分点秒判') {
    return `
      <div class="grade-bar">
        <span>${escapeHtml(title)}</span>
        <span>${res.score} / ${res.maxScore} 分（${Math.round(res.ratio * 100)}%）</span>
      </div>
      ${res.details.map((d) => `
        <div class="grade-item ${d.ratio >= 1 ? 'hit' : 'miss'}">
          <span>${d.ratio >= 1 ? '✓' : d.ratio > 0 ? '△' : '✕'}</span>
          <span>[${d.weight}分] ${escapeHtml(d.point)}${d.matched.length ? `（命中：${escapeHtml(d.matched.join('、'))}）` : ''}</span>
        </div>
      `).join('')}
    `;
  }

  // ===== AI 深度阅卷（100% 兼容马原服务端 POST /api/grade，内置 <=1700 字长度保护与防连点锁） =====
  async function callAiGrade(promptText, targetOutEl, triggerBtn = null) {
    if (aiRequestBusy) {
      showToast('AI 正在阅卷中，请稍候...', 1200);
      return;
    }
    const endpoint = (aiConfig.endpoint || '').trim() || DEFAULT_AI_ENDPOINT;
    if (!endpoint) {
      openModal('aiModal');
      $('aiTestStatus').textContent = '请先填写你的马原转发网关 URL（如 https://你的域名/api/grade），或直接使用本地秒判。';
      return;
    }
    aiRequestBusy = true;
    const origBtnText = triggerBtn ? triggerBtn.textContent : '';
    if (triggerBtn) {
      triggerBtn.disabled = true;
      triggerBtn.textContent = '🤖 阅卷中...';
    }
    targetOutEl.hidden = false;
    targetOutEl.innerHTML = `<div class="grade-bar"><span>🤖 AI 阅卷中...</span><span>请稍候</span></div>`;

    const headers = { 'Content-Type': 'application/json' };
    if (aiConfig.token) headers.Authorization = `Bearer ${aiConfig.token}`;
    try {
      const resp = await fetch(endpoint, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          model: aiConfig.model || 'deepseek-chat',
          temperature: 0.2,
          messages: [
            { role: 'system', content: '你是严谨简洁的哈工大《习概》期末阅卷老师，直接给分、逐点核对并提一句改写建议。' },
            { role: 'user', content: promptText.slice(0, 1700) },
          ],
        }),
      });
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok) throw new Error(data?.error || `HTTP ${resp.status}`);
      const content = data?.choices?.[0]?.message?.content || data?.reply || data?.content || JSON.stringify(data);
      targetOutEl.innerHTML = `
        <div class="grade-bar"><span>🤖 AI 深度阅卷</span><span>完成</span></div>
        <div style="white-space:pre-wrap;line-height:1.6;">${escapeHtml(content)}</div>
      `;
    } catch (err) {
      targetOutEl.innerHTML = `
        <div class="grade-bar"><span>AI 阅卷暂不可用</span><span>${escapeHtml(err.message)}</span></div>
        <div style="font-size:12.5px;color:var(--muted);">请检查右上角 🤖 网关地址与网络，或改用「本地秒判」。</div>
      `;
    } finally {
      aiRequestBusy = false;
      if (triggerBtn) {
        triggerBtn.disabled = false;
        triggerBtn.textContent = origBtnText;
      }
    }
  }

  function recordOutcome(cardId, { isWrong, mastered = false }) {
    const p = getCardProg(cardId);
    ensureToday();
    if (countedCardId !== cardId) {
      state.today.count++;
      countedCardId = cardId;
    }
    state.progress[cardId] = {
      mastered: mastered ? true : isWrong ? false : p.mastered,
      wrong: Boolean(isWrong),
      reviews: (p.reviews || 0) + 1,
      lastAt: Date.now(),
    };
    if (isWrong) wrongAtStep[cardId] = sessionStep;
    else delete wrongAtStep[cardId];
    saveState();
    updateStudyTopbar();
  }

  // ===== 视图 3：6 种题型专属渲染 =====
  function renderStudyCard(card) {
    if (!card) return;
    if (autoNextTimer) { clearTimeout(autoNextTimer); autoNextTimer = null; }
    currentCard = card;
    countedCardId = null;
    sessionStep++;
    recentSeen.push(card.id);
    if (recentSeen.length > 16) recentSeen.shift();

    updateStudyTopbar();

    // 顶部精简单行标签
    const typeNameMap = {
      single: '单选 1分',
      multi: '多选 1分',
      short: '简答 3分',
      analysis: '辨析 3分',
      essay: '论述 5分',
      material: '材料 15分',
    };
    $('qTypeBadge').textContent = typeNameMap[card.deck] || card.deck;
    $('qChapterBadge').textContent = shortChapterName(card.chapter);
    const repeatEl = $('qRepeatBadge');
    if (repeatEl) {
      if ((card.repeatCount || 0) >= 2) {
        repeatEl.hidden = false;
        repeatEl.textContent = `🔥 ${card.repeatCount}考`;
        repeatEl.title = `复考学期：${(card.examYears || []).join(' / ')}`;
      } else {
        repeatEl.hidden = true;
      }
    }
    const pTag = card.topicTag === 'hit_history' && !/校史/.test(card.priorityTag || '')
      ? `校史 · ${card.priorityTag || '专题'}`
      : (card.priorityTag || '');
    if (pTag && pTag !== '高频') {
      $('qPrioBadge').hidden = false;
      $('qPrioBadge').textContent = pTag;
    } else {
      $('qPrioBadge').hidden = true;
    }
    $('qIdTag').textContent = `#${card.id}`;

    if (card.deck === 'analysis' && card.trapType) {
      $('qTrapBadge').hidden = false;
      $('qTrapBadge').textContent = card.trapType;
    } else {
      $('qTrapBadge').hidden = true;
    }

    // 材料背景框
    if (card.deck === 'material' && card.material) {
      $('studyMaterialBox').hidden = false;
      $('studyMaterialBox').open = true;
      $('studyMaterialText').textContent = card.material;
    } else {
      $('studyMaterialBox').hidden = true;
    }

    // 题干（材料题直接由下方分问 Tab 展示，隐藏冗余占位标题）
    if (card.deck === 'material') {
      $('qTitle').hidden = true;
      $('qTitle').textContent = '';
    } else {
      $('qTitle').hidden = false;
      $('qTitle').textContent = card.question;
    }

    $('cardSourceFoot').textContent = card.source ? `来源：${card.source}` : '';

    // 隐藏全部 5 个交互容器
    ['modeChoice', 'modeShort', 'modeAnalysis', 'modeEssay', 'modeMaterial'].forEach((id) => {
      $(id).hidden = true;
    });

    if (card.deck === 'single' || card.deck === 'multi') {
      renderChoiceMode(card);
    } else if (card.deck === 'short') {
      renderShortMode(card);
    } else if (card.deck === 'analysis') {
      renderAnalysisMode(card);
    } else if (card.deck === 'essay') {
      renderEssayMode(card);
    } else if (card.deck === 'material') {
      renderMaterialMode(card);
    }
  }

  // --- 形态 A：单选 / 多选 ---
  function renderChoiceMode(card) {
    $('modeChoice').hidden = false;
    choiceSelected = new Set();
    choiceSubmitted = false;
    $('choiceFeedback').hidden = true;
    $('multiSubmitWrap').hidden = card.deck !== 'multi';
    $('submitMultiBtn').disabled = false;

    const box = $('choiceList');
    box.innerHTML = '';
    for (const opt of card.options) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'choice-btn';
      btn.dataset.key = opt.key;
      btn.innerHTML = `<span class="choice-key">${opt.key}</span><span>${escapeHtml(opt.text)}</span>`;
      btn.addEventListener('click', () => {
        if (choiceSubmitted) return;
        if (card.deck === 'single') {
          choiceSelected = new Set([opt.key]);
          submitChoice(card);
        } else {
          if (choiceSelected.has(opt.key)) choiceSelected.delete(opt.key);
          else choiceSelected.add(opt.key);
          btn.classList.toggle('selected', choiceSelected.has(opt.key));
        }
      });
      box.appendChild(btn);
    }
  }

  function submitChoice(card) {
    if (choiceSubmitted) return;
    if (!choiceSelected.size) { showToast('请先选择选项！', 1500); return; }
    choiceSubmitted = true;
    $('submitMultiBtn').disabled = true;

    const ansSet = new Set(card.answer);
    const isRight = choiceSelected.size === ansSet.size && [...ansSet].every((k) => choiceSelected.has(k));

    $('choiceList').querySelectorAll('.choice-btn').forEach((btn) => {
      btn.disabled = true;
      const k = btn.dataset.key;
      btn.classList.remove('selected');
      if (ansSet.has(k) && choiceSelected.has(k)) btn.classList.add('correct');
      else if (ansSet.has(k) && !choiceSelected.has(k)) btn.classList.add('missed');
      else if (!ansSet.has(k) && choiceSelected.has(k)) btn.classList.add('wrong');
    });

    const fb = $('choiceFeedback');
    fb.hidden = false;
    fb.className = `choice-feedback ${isRight ? 'ok' : 'bad'}`;
    fb.innerHTML = `
      <strong>${isRight ? '✓ 回答正确！' : `✕ 答错了！正确答案：${card.answer.join('')}`}</strong>
      ${card.deck === 'multi' && !isRight ? '（橙色为漏选项，红色为错选项）' : ''}
      ${card.explanation ? `<div style="margin-top:4px;">解析：${escapeHtml(card.explanation)}</div>` : ''}
    `;

    recordOutcome(card.id, { isWrong: !isRight, mastered: isRight });
    if (isRight && card.deck === 'single' && prefs.autoNextOnCorrect) {
      autoNextTimer = setTimeout(() => { autoNextTimer = null; goNextCard(); }, 750);
    }
  }

  // --- 形态 B：3 分简答（作答优先，原文/挖空按需展开） ---
  function renderShortMode(card) {
    $('modeShort').hidden = false;
    shortClozeActive = true;
    const ta = $('shortUserInput');
    ta.value = '';
    ta.style.height = '';
    $('shortGradeOut').hidden = true;
    $('shortRefWrap').hidden = true;
    $('shortToggleClozeBtn').textContent = '👁 答案/挖空';
    if (card.tip) {
      $('shortTip').hidden = false;
      $('shortTip').textContent = `💡 ${card.tip}`;
    } else {
      $('shortTip').hidden = true;
    }
    $('shortVerbatimBox').innerHTML = renderInlineCloze(card.verbatim, shortClozeActive);
  }

  function renderShortVerbatim(card) {
    $('shortRefWrap').hidden = false;
    $('shortToggleClozeBtn').textContent = shortClozeActive ? '👁 显示全文' : '🕳️ 重新挖空';
    $('shortVerbatimBox').innerHTML = renderInlineCloze(card.verbatim, shortClozeActive);
  }

  // --- 形态 C：3 分辨析「骨架自检 + 三句拆解 + 可选速刷判对错」 ---
  function renderAnalysisMode(card) {
    $('modeAnalysis').hidden = false;
    const ta = $('anaUserInput');
    ta.value = '';
    ta.style.height = '';
    $('anaGradeOut').hidden = true;
    $('anaStepsBox').hidden = true;
    $('anaFullSteps').hidden = true;
    $('anaFullToggleBtn').textContent = '展开完整三步解析 ▾';
    $('anaFastModeToggle').checked = Boolean(prefs.anaFastMode);

    renderSkeletonBox($('anaSkeletonBox'), card.skeleton, '采分点骨架（3分 · 勾选自检）');

    // 渲染完整 3 步采分卡片（默认折叠）
    $('anaFullSteps').innerHTML = (card.steps || []).map((st, idx) => `
      <div class="ana-step-card s${idx + 1}">
        <h4>${escapeHtml(st.label)}</h4>
        ${renderRichText(st.text, false)}
      </div>
    `).join('');

    // 重置速刷判对错状态
    judgeSubmitted = false;
    reasonSubmitted = false;
    $('judgeTrueBtn').disabled = false;
    $('judgeFalseBtn').disabled = false;
    $('judgeTrueBtn').className = 'judge-btn';
    $('judgeFalseBtn').className = 'judge-btn';
    $('judgeFb').hidden = true;
    $('reasonWrap').hidden = true;
    $('reasonFb').hidden = true;

    syncAnalysisSubmode();
  }

  function syncAnalysisSubmode() {
    const fast = Boolean(prefs.anaFastMode);
    $('anaWritePane').hidden = fast;
    $('anaFastPane').hidden = !fast;
  }

  function handleJudge(val) {
    if (!currentCard || judgeSubmitted) return;
    judgeSubmitted = true;
    const picked = val === 'true';
    const isRight = picked === Boolean(currentCard.isCorrect);
    $('judgeTrueBtn').disabled = true;
    $('judgeFalseBtn').disabled = true;
    (picked ? $('judgeTrueBtn') : $('judgeFalseBtn')).classList.add(isRight ? 'correct' : 'wrong');
    if (!isRight) (currentCard.isCorrect ? $('judgeTrueBtn') : $('judgeFalseBtn')).classList.add('correct');

    const fb = $('judgeFb');
    fb.hidden = false;
    fb.className = `choice-feedback ${isRight ? 'ok' : 'bad'}`;
    fb.innerHTML = isRight
      ? '<strong>✓ 定性准确！</strong> 继续选出最准确的辩证依据：'
      : `<strong>✕ 定性踩坑！</strong> 该命题实为<strong>${currentCard.isCorrect ? '正确' : '片面/错误'}</strong>，请核对依据：`;

    const opts = [...(currentCard.reasonOptions || [])].sort(() => Math.random() - 0.5);
    $('reasonWrap').hidden = false;
    const list = $('reasonList');
    list.innerHTML = '';
    opts.forEach((opt, i) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'reason-opt';
      btn.dataset.ok = String(Boolean(opt.correct));
      btn.textContent = `${['A', 'B', 'C', 'D'][i]}. ${opt.text}`;
      btn.addEventListener('click', () => {
        if (reasonSubmitted) return;
        reasonSubmitted = true;
        const ok2 = btn.dataset.ok === 'true';
        list.querySelectorAll('.reason-opt').forEach((b) => {
          b.disabled = true;
          if (b.dataset.ok === 'true') b.classList.add('correct');
          else if (b === btn) b.classList.add('wrong');
        });
        const rfb = $('reasonFb');
        rfb.hidden = false;
        rfb.className = `choice-feedback ${ok2 ? 'ok' : 'bad'}`;
        rfb.innerHTML = isRight && ok2
          ? '<strong>✓ 两步全对！</strong> 下面是考场 3 句话标准写法：'
          : '<strong>已记入错题！</strong> 请速看下方 3 句话拿满分结构：';
        $('anaStepsBox').hidden = false;
        recordOutcome(currentCard.id, { isWrong: !(isRight && ok2) });
      });
      list.appendChild(btn);
    });
  }

  // --- 形态 D：5 分论述「大作答区 + 骨架优先展开 + 范文折叠」 ---
  function renderEssayMode(card) {
    $('modeEssay').hidden = false;
    const ta = $('essayUserInput');
    ta.value = '';
    ta.style.height = '';
    $('essayGradeOut').hidden = true;
    $('essayAnswerBox').hidden = true;
    $('essayFullWrap').hidden = true;
    $('essayFullToggleBtn').textContent = '展开完整参考范文 ▾';

    if (card.mnemonic) {
      $('essayMnemonic').hidden = false;
      $('essayMnemonic').textContent = `💡 口诀：${card.mnemonic}`;
    } else {
      $('essayMnemonic').hidden = true;
    }

    renderSkeletonBox($('essaySkeletonBox'), card.skeleton, '采分点骨架（5分 · 勾选自检）');
    renderEssayAnswerBody(card);
  }

  function renderEssayAnswerBody(card) {
    const cloze = Boolean(prefs.essayCloze);
    $('essayClozeBtn').classList.toggle('active', cloze);
    $('essayClozeBtn').textContent = cloze ? '🕳️ 挖空中' : '🕳️ 挖空';
    $('essayAnsCore').innerHTML = renderRichText(card.answer.core, cloze);
    $('essayAnsPoints').innerHTML = renderRichText(card.answer.points, cloze);
    $('essayAnsApply').innerHTML = renderRichText(card.answer.apply, cloze);
  }

  // --- 形态 E：15 分材料分析「双问 Tab 聚焦切换，独享大作答区」 ---
  let activeMatSubIdx = 0;

  function renderMaterialMode(card) {
    $('modeMaterial').hidden = false;
    $('matCombinedGradeOut').hidden = true;
    activeMatSubIdx = 0;

    const tabsEl = $('matSubTabs');
    const container = $('materialSubList');
    tabsEl.innerHTML = '';
    container.innerHTML = '';

    const sqs = card.subQuestions || [];
    sqs.forEach((sq, idx) => {
      const tab = document.createElement('button');
      tab.type = 'button';
      tab.className = `mat-sub-tab${idx === 0 ? ' active' : ''}`;
      tab.dataset.idx = String(idx);
      tab.textContent = `${sq.label} · ${sq.maxScore}分`;
      tab.addEventListener('click', () => switchMaterialSubTab(idx));
      tabsEl.appendChild(tab);

      const box = document.createElement('div');
      box.className = 'sub-q-card';
      box.dataset.idx = String(idx);
      box.hidden = idx !== 0;
      box.innerHTML = `
        <div class="sub-q-prompt">${escapeHtml(sq.question)}</div>
        <textarea class="sub-q-input" id="matSubInput_${idx}" rows="6" placeholder="输入${escapeHtml(sq.label)}核心要点..."></textarea>
        <div class="action-row grid2">
          <button type="button" class="btn ghost sm sub-reveal-btn" data-idx="${idx}">展开答案</button>
          <button type="button" class="btn primary sm sub-grade-btn" data-idx="${idx}">⚡ 秒判本问 (${sq.maxScore}分)</button>
        </div>
        <div id="matSubGrade_${idx}" class="grade-out" hidden></div>
        <div id="matSubAns_${idx}" class="sub-q-ans" hidden>
          <div id="matSubSkel_${idx}" class="skeleton-box"></div>
          <button type="button" class="full-ans-toggle sub-full-toggle" data-idx="${idx}">展开完整参考范文 ▾</button>
          <div id="matSubFull_${idx}" hidden>
            ${renderRichText(sq.answer, false)}
          </div>
        </div>
      `;
      container.appendChild(box);
      renderSkeletonBox(box.querySelector(`#matSubSkel_${idx}`), sq.skeleton, `${sq.label}采分骨架（${sq.maxScore}分 · 勾选自检）`);

      const ta = box.querySelector(`#matSubInput_${idx}`);
      const promptEl = box.querySelector('.sub-q-prompt');
      keepStemVisibleOnFocus(ta, promptEl);
      ta.addEventListener('input', () => {
        autoResizeTextarea(ta);
        tab.classList.toggle('filled', ta.value.trim().length > 0);
      });
    });

    container.querySelectorAll('.sub-reveal-btn').forEach((b) => {
      b.addEventListener('click', () => {
        const i = Number(b.dataset.idx);
        const ans = $(`matSubAns_${i}`);
        ans.hidden = !ans.hidden;
        b.textContent = ans.hidden ? '展开答案' : '收起答案';
      });
    });
    container.querySelectorAll('.sub-full-toggle').forEach((b) => {
      b.addEventListener('click', () => {
        const i = Number(b.dataset.idx);
        const full = $(`matSubFull_${i}`);
        full.hidden = !full.hidden;
        b.textContent = full.hidden ? '展开完整参考范文 ▾' : '收起完整参考范文 ▴';
      });
    });
    container.querySelectorAll('.sub-grade-btn').forEach((b) => {
      b.addEventListener('click', () => {
        const i = Number(b.dataset.idx);
        const sq = card.subQuestions[i];
        const val = $(`matSubInput_${i}`).value.trim();
        if (!val) { showToast(`请先输入${sq.label}作答要点`, 1600); return; }
        const res = scoreRubric(sq.rubric, val, sq.maxScore);
        const out = $(`matSubGrade_${i}`);
        out.hidden = false;
        out.innerHTML = renderGradeHtml(res, `${sq.label}秒判`);
        $(`matSubAns_${i}`).hidden = false;
        recordOutcome(card.id, { isWrong: res.ratio < 0.6 });
      });
    });
  }

  function switchMaterialSubTab(idx) {
    activeMatSubIdx = idx;
    $('matSubTabs').querySelectorAll('.mat-sub-tab').forEach((t) => {
      t.classList.toggle('active', Number(t.dataset.idx) === idx);
    });
    $('materialSubList').querySelectorAll('.sub-q-card').forEach((c) => {
      c.hidden = Number(c.dataset.idx) !== idx;
    });
  }

  function goNextCard() {
    if (currentCard) historyStack.push(currentCard);
    const nxt = pickNextCard(currentCard?.id);
    if (!nxt) {
      showToast(emptyPoolMessage(currentMode, wrongOnly), 2400);
      return;
    }
    renderStudyCard(nxt);
  }

  function goPrevCard() {
    if (!historyStack.length) { showToast('已经是第一张卡', 1400); return; }
    renderStudyCard(historyStack.pop());
  }

  // ===== 视图 4：60 分真题模考台（27 题槽：单10+多8+辨2+简2+论3+材料双问2，支持刷新持久化） =====
  function saveMockSession() {
    if (!mockSession) {
      localStorage.removeItem(MOCK_KEY);
      return;
    }
    try {
      const answers = {};
      for (const [k, v] of Object.entries(mockSession.answers || {})) {
        answers[k] = v instanceof Set ? { __set: [...v] } : v;
      }
      const payload = {
        title: mockSession.title,
        shortTitle: mockSession.shortTitle || mockSession.title,
        totalMax: mockSession.totalMax,
        idx: mockSession.idx,
        submitted: Boolean(mockSession.submitted),
        deadlineTs: mockSession.deadlineTs,
        report: mockSession.report || null,
        wrongSynced: Boolean(mockSession.wrongSynced),
        answers,
        slots: mockSession.questions.map((q) => ({
          section: q.section,
          numLabel: q.numLabel,
          label: q.label,
          maxScore: q.maxScore,
          cardId: q.card.id,
          subQIdx: q.subQ ? q.card.subQuestions.indexOf(q.subQ) : -1,
        })),
      };
      localStorage.setItem(MOCK_KEY, JSON.stringify(payload));
    } catch {}
  }

  function clearMockTimer() {
    if (mockTimerHandle) {
      clearInterval(mockTimerHandle);
      mockTimerHandle = null;
    }
  }

  function updateMockTimerBadge() {
    if (!mockSession) return;
    const remainSec = mockSession.submitted
      ? 0
      : Math.max(0, Math.ceil((mockSession.deadlineTs - Date.now()) / 1000));
    const mm = String(Math.floor(remainSec / 60)).padStart(2, '0');
    const ss = String(remainSec % 60).padStart(2, '0');
    $('mockTimerBadge').textContent = mockSession.submitted ? '已交卷' : `${mm}:${ss}`;
    return remainSec;
  }

  function startMockTimer() {
    clearMockTimer();
    if (!mockSession || mockSession.submitted) return;
    const initialRemain = updateMockTimerBadge();
    if (initialRemain <= 0) {
      submitMockExam(true);
      return;
    }
    mockTimerHandle = setInterval(() => {
      if (!mockSession || mockSession.submitted) {
        clearMockTimer();
        return;
      }
      const remain = updateMockTimerBadge();
      if (remain <= 0) {
        clearMockTimer();
        showToast('⏰ 120 分钟考试时间到，已为你自动交卷估分！', 3200);
        submitMockExam(true);
      }
    }, 1000);
  }

  function restoreMockSession() {
    try {
      const raw = localStorage.getItem(MOCK_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw);
      if (!saved || !Array.isArray(saved.slots) || !saved.slots.length) return;
      const byId = new Map(RAW_CARDS.map((c) => [c.id, c]));
      const questions = [];
      for (const s of saved.slots) {
        const card = byId.get(s.cardId);
        if (!card) return;
        const slot = {
          section: s.section,
          numLabel: s.numLabel,
          label: s.label,
          maxScore: s.maxScore,
          card,
        };
        if (s.subQIdx >= 0 && Array.isArray(card.subQuestions) && card.subQuestions[s.subQIdx]) {
          slot.subQ = card.subQuestions[s.subQIdx];
        }
        questions.push(slot);
      }
      const answers = {};
      for (const [k, v] of Object.entries(saved.answers || {})) {
        answers[k] = v && typeof v === 'object' && Array.isArray(v.__set) ? new Set(v.__set) : v;
      }
      mockSession = {
        title: saved.title,
        shortTitle: saved.shortTitle || saved.title,
        questions,
        totalMax: saved.totalMax,
        answers,
        idx: Math.min(Math.max(0, Number(saved.idx || 0)), questions.length - 1),
        submitted: Boolean(saved.submitted),
        report: saved.report || null,
        wrongSynced: Boolean(saved.wrongSynced),
        deadlineTs: Number(saved.deadlineTs || Date.now() + 120 * 60 * 1000),
      };
    } catch {
      localStorage.removeItem(MOCK_KEY);
    }
  }

  function renderMockReportCard() {
    const rc = $('mockReportCard');
    if (!mockSession || !mockSession.submitted || !mockSession.report) {
      rc.hidden = true;
      return;
    }
    const wrongCardIds = [...new Set(
      mockSession.questions
        .map((q, i) => {
          const got = mockSession.report.perQ[i] || 0;
          const isBad = (q.section === 'single' || q.section === 'multi')
            ? got < q.maxScore
            : got < q.maxScore * 0.6;
          return isBad ? q.card.id : null;
        })
        .filter(Boolean)
    )];

    rc.hidden = false;
    rc.innerHTML = `
      <div class="grade-bar" style="font-size:15.5px;">
        <span>📊 ${escapeHtml(mockSession.title)} · 估分成绩单</span>
        <span>${mockSession.report.totalGot} / ${mockSession.totalMax} 分</span>
      </div>
      <div class="report-grid">
        ${Object.values(mockSession.report.bySec).map((s) => `
          <div class="report-cell">
            <span>${s.name}</span>
            <strong>${Math.round(s.got * 2) / 2} / ${s.max}</strong>
          </div>
        `).join('')}
      </div>
      ${wrongCardIds.length > 0 ? `
        <div class="report-actions">
          <button type="button" class="btn secondary sm" id="mockSyncWrongBtn" ${mockSession.wrongSynced ? 'disabled' : ''}>
            ${mockSession.wrongSynced ? `✓ 已将 ${wrongCardIds.length} 道错题加入错题本` : `📥 将本次 ${wrongCardIds.length} 道错题加入错题本`}
          </button>
        </div>
      ` : ''}
    `;

    const syncBtn = $('mockSyncWrongBtn');
    if (syncBtn && !mockSession.wrongSynced) {
      syncBtn.addEventListener('click', () => {
        for (const cid of wrongCardIds) {
          const p = getCardProg(cid);
          state.progress[cid] = {
            mastered: false,
            wrong: true,
            reviews: (p.reviews || 0) + 1,
            lastAt: Date.now(),
          };
        }
        saveState();
        mockSession.wrongSynced = true;
        saveMockSession();
        syncBtn.disabled = true;
        syncBtn.textContent = `✓ 已将 ${wrongCardIds.length} 道错题加入错题本`;
        showToast(`已将 ${wrongCardIds.length} 道错题同步到错题本`, 2200);
      });
    }
  }

  function renderMockLobby() {
    if (mockSession) {
      $('mockLobby').hidden = true;
      $('mockRunner').hidden = false;
      $('mockPaperTitle').textContent = mockSession.shortTitle || mockSession.title;
      $('submitMockBtn').textContent = mockSession.submitted ? '已交卷' : '交卷估分';
      $('submitMockBtn').disabled = mockSession.submitted;
      updateMockTimerBadge();
      if (!mockSession.submitted) startMockTimer();
      renderMockReportCard();
      renderMockQuestion();
      return;
    }
    $('mockLobby').hidden = false;
    $('mockRunner').hidden = true;

    const list = $('mockPaperList');
    list.innerHTML = '';
    for (const p of REAL_PAPERS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'paper-btn';
      btn.innerHTML = `<strong>📜 ${escapeHtml(p.name)}</strong><span>60分闭卷 · 27题</span>`;
      btn.addEventListener('click', () => startMockExam(p));
      list.appendChild(btn);
    }
    const rndBtn = document.createElement('button');
    rndBtn.type = 'button';
    rndBtn.className = 'paper-btn';
    rndBtn.innerHTML = `<strong>🎲 整本书随机模考</strong><span>导论–第17章 · 60分</span>`;
    rndBtn.addEventListener('click', () => startMockExam(null));
    list.appendChild(rndBtn);
  }

  function sampleRandom(pool, count, used) {
    const avail = pool.filter((c) => !used.has(c.id));
    for (let i = avail.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [avail[i], avail[j]] = [avail[j], avail[i]];
    }
    return avail.slice(0, count);
  }

  function startMockExam(paper = null) {
    const active = getActiveCards();
    const byId = new Map(RAW_CARDS.map((c) => [c.id, c]));

    function pick(ids, pool, count, used = new Set()) {
      const res = [];
      for (const id of ids || []) {
        const c = byId.get(id);
        if (c && !used.has(c.id)) { res.push(c); used.add(c.id); }
      }
      if (res.length < count) {
        for (const c of sampleRandom(pool, count - res.length, used)) {
          res.push(c);
          used.add(c.id);
        }
      }
      return res.slice(0, count);
    }

    const singles = pick(paper?.singles, active.filter((c) => c.deck === 'single'), 10);
    const multis = pick(paper?.multis, active.filter((c) => c.deck === 'multi'), 8);
    const analyses = pick(paper?.analyses, active.filter((c) => c.deck === 'analysis'), 2);
    const shorts = pick(paper?.shorts, active.filter((c) => c.deck === 'short'), 2);
    const essays = pick(paper?.essays, active.filter((c) => c.deck === 'essay'), 3);
    const materials = pick(paper?.materials, active.filter((c) => c.deck === 'material'), 1);

    const questions = [
      ...singles.map((c, i) => ({ section: 'single', numLabel: `${i + 1}`, label: '一、单选题', maxScore: 1, card: c })),
      ...multis.map((c, i) => ({ section: 'multi', numLabel: `${11 + i}`, label: '二、多选题', maxScore: 1, card: c })),
      ...analyses.map((c, i) => ({ section: 'analysis', numLabel: `辨${i + 1}`, label: '三、辨析题', maxScore: 3, card: c })),
      ...shorts.map((c, i) => ({ section: 'short', numLabel: `简${i + 1}`, label: '四、简答题', maxScore: 3, card: c })),
      ...essays.map((c, i) => ({ section: 'essay', numLabel: `论${i + 1}`, label: '五、论述题', maxScore: 5, card: c })),
    ];

    // 材料分析严格拆为两个独立作答槽：材(1) 7分 + 材(2) 8分！
    const matCard = materials[0];
    if (matCard && Array.isArray(matCard.subQuestions)) {
      matCard.subQuestions.forEach((sq, idx) => {
        questions.push({
          section: 'material',
          numLabel: `材${idx + 1}`,
          label: `六、材料分析 · ${sq.label}`,
          maxScore: sq.maxScore,
          card: matCard,
          subQ: sq,
        });
      });
    }

    const totalMax = questions.reduce((s, q) => s + q.maxScore, 0);
    const shortTitle = paper ? paper.name.split('·')[0].trim() + '原卷' : '60分随机模考';
    mockSession = {
      title: paper ? paper.name : '60 分随机仿真模考',
      shortTitle,
      questions,
      totalMax,
      answers: {},
      idx: 0,
      submitted: false,
      report: null,
      wrongSynced: false,
      deadlineTs: Date.now() + 120 * 60 * 1000,
    };
    saveMockSession();

    $('mockPaperTitle').textContent = shortTitle;
    $('submitMockBtn').textContent = '交卷估分';
    $('submitMockBtn').disabled = false;
    $('mockReportCard').hidden = true;
    $('mockLobby').hidden = true;
    $('mockRunner').hidden = false;

    startMockTimer();
    renderMockQuestion();
  }

  function renderMockStrip() {
    const strip = $('mockStrip');
    strip.innerHTML = '';
    mockSession.questions.forEach((q, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'm-dot';
      b.textContent = q.numLabel;
      if (i === mockSession.idx) b.classList.add('cur');
      else if (mockSession.submitted) {
        const sc = mockSession.report.perQ[i] || 0;
        b.classList.add(sc >= q.maxScore * 0.6 ? 'ok' : 'bad');
      } else {
        const a = mockSession.answers[i];
        const has = a instanceof Set ? a.size > 0 : typeof a === 'string' && a.trim().length > 0;
        if (has) b.classList.add('done');
      }
      b.addEventListener('click', () => { mockSession.idx = i; saveMockSession(); renderMockQuestion(); });
      strip.appendChild(b);
      if (i === mockSession.idx) {
        requestAnimationFrame(() => b.scrollIntoView({ inline: 'center', block: 'nearest' }));
      }
    });
  }

  function renderMockQuestion() {
    if (!mockSession) return;
    renderMockStrip();
    const i = mockSession.idx;
    const q = mockSession.questions[i];
    $('mockPosLabel').textContent = `${i + 1} / ${mockSession.questions.length}`;

    const cardEl = $('mockQCard');
    let html = `
      <div class="q-tags-row">
        <span class="badge type-badge">${escapeHtml(q.label)} · ${q.maxScore}分</span>
        <span class="badge ch-badge">${escapeHtml(shortChapterName(q.card.chapter))}</span>
        <span class="q-id-tag">#${q.card.id}</span>
      </div>
    `;

    if (q.section === 'material' && q.card.material) {
      html += `
        <details class="material-box" open>
          <summary>📄 背景材料（点此折叠）</summary>
          <div class="material-text">${escapeHtml(q.card.material)}</div>
        </details>
      `;
    }

    const promptText = q.subQ ? q.subQ.question : q.card.question;
    html += `<h3 class="q-title" id="mockQTitle">${escapeHtml(promptText)}</h3>`;

    if (q.section === 'single' || q.section === 'multi') {
      const picked = mockSession.answers[i] instanceof Set ? mockSession.answers[i] : new Set();
      const ansSet = new Set(q.card.answer);
      html += `<div class="choice-list">` + q.card.options.map((opt) => {
        let cls = 'choice-btn';
        if (mockSession.submitted) {
          if (ansSet.has(opt.key) && picked.has(opt.key)) cls += ' correct';
          else if (ansSet.has(opt.key)) cls += ' missed';
          else if (picked.has(opt.key)) cls += ' wrong';
        } else if (picked.has(opt.key)) {
          cls += ' selected';
        }
        return `<button type="button" class="${cls}" data-mkey="${opt.key}" ${mockSession.submitted ? 'disabled' : ''}>
          <span class="choice-key">${opt.key}</span><span>${escapeHtml(opt.text)}</span>
        </button>`;
      }).join('') + `</div>`;

      if (mockSession.submitted) {
        const got = mockSession.report.perQ[i] || 0;
        html += `<div class="choice-feedback ${got === q.maxScore ? 'ok' : 'bad'}">
          <strong>得分：${got} / ${q.maxScore} 分（正解 ${q.card.answer.join('')}）</strong>
          ${q.card.explanation ? `<div style="margin-top:4px;">${escapeHtml(q.card.explanation)}</div>` : ''}
        </div>`;
      }
    } else {
      const val = typeof mockSession.answers[i] === 'string' ? mockSession.answers[i] : '';
      const ph = q.section === 'short'
        ? '默写核心原话...'
        : q.section === 'analysis'
          ? '①判对错 ②拆关系 ③给做法...'
          : '分条输入要点...';
      html += `<textarea class="mock-textarea" id="mockTa" rows="${q.section === 'short' ? 4 : 6}" placeholder="${ph}" ${mockSession.submitted ? 'readonly' : ''}>${escapeHtml(val)}</textarea>`;

      if (mockSession.submitted) {
        const got = mockSession.report.perQ[i] || 0;
        html += `<div class="grade-out"><div class="grade-bar"><span>本问采分点估分</span><span>${got} / ${q.maxScore} 分</span></div>`;
        if (q.section === 'short') {
          html += `<div class="verbatim-box" style="margin-top:6px;">${renderInlineCloze(q.card.verbatim, false)}</div>`;
        } else if (q.section === 'analysis') {
          html += `<div class="ana-steps" style="margin-top:6px;">${(q.card.steps || []).map((st, idx) => `
            <div class="ana-step-card s${idx + 1}"><h4>${escapeHtml(st.label)}</h4>${renderRichText(st.text, false)}</div>
          `).join('')}</div>`;
        } else if (q.subQ) {
          html += `<div class="sub-q-ans" style="margin-top:6px;">${renderRichText(q.subQ.answer, false)}</div>`;
        } else {
          html += `
            <div class="ans-sec" style="margin-top:6px;"><h4>一、总起定位</h4>${renderRichText(q.card.answer.core, false)}</div>
            <div class="ans-sec"><h4>二、展开要点</h4>${renderRichText(q.card.answer.points, false)}</div>
          `;
        }
        html += `</div>`;
      }
    }

    cardEl.innerHTML = html;

    if (!mockSession.submitted) {
      cardEl.querySelectorAll('[data-mkey]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const k = btn.dataset.mkey;
          if (q.section === 'single') {
            mockSession.answers[i] = new Set([k]);
          } else {
            const cur = mockSession.answers[i] instanceof Set ? mockSession.answers[i] : new Set();
            if (cur.has(k)) cur.delete(k); else cur.add(k);
            mockSession.answers[i] = cur;
          }
          renderMockQuestion();
          saveMockSession();
        });
      });
      const ta = $('mockTa');
      if (ta) {
        keepStemVisibleOnFocus(ta, $('mockQTitle'));
        ta.addEventListener('input', () => {
          mockSession.answers[i] = ta.value;
          autoResizeTextarea(ta);
          saveMockSession();
          renderMockStrip();
        });
      }
    }
  }

  function submitMockExam(silent = false) {
    if (!mockSession || mockSession.submitted) return;
    clearMockTimer();
    mockSession.submitted = true;
    const perQ = {};
    const bySec = {
      single: { got: 0, max: 0, name: '一、单选' },
      multi: { got: 0, max: 0, name: '二、多选' },
      analysis: { got: 0, max: 0, name: '三、辨析' },
      short: { got: 0, max: 0, name: '四、简答' },
      essay: { got: 0, max: 0, name: '五、论述' },
      material: { got: 0, max: 0, name: '六、材料' },
    };
    let totalGot = 0;

    mockSession.questions.forEach((q, i) => {
      let got = 0;
      if (q.section === 'single' || q.section === 'multi') {
        const picked = mockSession.answers[i] instanceof Set ? mockSession.answers[i] : new Set();
        const ansSet = new Set(q.card.answer);
        const ok = picked.size === ansSet.size && [...ansSet].every((k) => picked.has(k));
        got = ok ? q.maxScore : 0;
      } else {
        const txt = typeof mockSession.answers[i] === 'string' ? mockSession.answers[i] : '';
        const rub = q.subQ ? q.subQ.rubric : q.card.rubric;
        got = txt.trim() ? scoreRubric(rub, txt, q.maxScore).score : 0;
      }
      perQ[i] = got;
      totalGot += got;
      bySec[q.section].got += got;
      bySec[q.section].max += q.maxScore;
    });

    mockSession.report = { totalGot: Math.round(totalGot * 2) / 2, perQ, bySec };
    state.mockCount = (state.mockCount || 0) + 1;
    saveState();
    saveMockSession();

    $('submitMockBtn').textContent = '已交卷';
    $('submitMockBtn').disabled = true;
    updateMockTimerBadge();
    renderMockReportCard();
    mockSession.idx = 0;
    renderMockQuestion();
    if (!silent) showToast(`已交卷！估分 ${mockSession.report.totalGot} / ${mockSession.totalMax} 分`, 2400);
  }

  // ===== 全局搜题（覆盖题干、选项、答案及 90 张 3D 翻卡） =====
  function renderSearch() {
    const kw = $('searchInput').value.trim().toLowerCase();
    const dFilter = $('searchDeckSelect').value;

    const results = [];
    if (dFilter === 'all' || dFilter === 'flashcard') {
      for (const fc of RAW_FLASHCARDS) {
        const blob = `${fc.id} ${fc.group} ${fc.tag || ''} ${fc.front || ''} ${fc.back || ''} ${fc.note || ''}`.toLowerCase();
        if (!kw || blob.includes(kw)) {
          results.push({ kind: 'flashcard', item: fc });
        }
      }
    }
    if (dFilter !== 'flashcard') {
      let list = RAW_CARDS;
      if (dFilter !== 'all') list = list.filter((c) => c.deck === dFilter);
      for (const c of list) {
        if (!kw) {
          results.push({ kind: 'card', item: c });
          continue;
        }
        const optBlob = Array.isArray(c.options)
          ? c.options.map((o) => `${o.key} ${o.text}`).join(' ')
          : '';
        const stepBlob = Array.isArray(c.steps)
          ? c.steps.map((s) => `${s.label} ${s.text}`).join(' ')
          : '';
        const subBlob = Array.isArray(c.subQuestions)
          ? c.subQuestions.map((s) => `${s.question} ${s.answer}`).join(' ')
          : '';
        const ansBlob = c.answer && !Array.isArray(c.answer) && typeof c.answer === 'object'
          ? `${c.answer.core || ''} ${c.answer.points || ''} ${c.answer.apply || ''}`
          : '';
        const blob = `${c.id} ${c.chapter} ${c.priorityTag || ''} ${c.question} ${optBlob} ${stepBlob} ${c.verbatim || ''} ${c.material || ''} ${c.explanation || ''} ${ansBlob} ${subBlob}`.toLowerCase();
        if (blob.includes(kw)) results.push({ kind: 'card', item: c });
      }
    }

    $('searchMeta').textContent = `共匹配 ${results.length} 条${results.length > 60 ? '（展示前 60 条，输入更细关键词可缩小）' : ''}`;
    const box = $('searchResults');
    box.innerHTML = '';
    for (const entry of results.slice(0, 60)) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'search-item';
      if (entry.kind === 'flashcard') {
        const fc = entry.item;
        const badge = state.flashMastered[fc.id] ? '✓已会' : '翻卡';
        btn.innerHTML = `
          <div class="search-item-top">
            <span>🃏 3D 翻卡 · ${escapeHtml(fc.tag || fc.group)}</span>
            <span>#${fc.id} · ${badge}</span>
          </div>
          <div class="search-item-q">${escapeHtml(fc.front.slice(0, 90))}</div>
        `;
        btn.addEventListener('click', () => {
          closeModal('searchModal');
          fcGroup = 'all';
          fcChapter = 'all';
          fcUnmasteredOnly = false;
          rebuildFlashQueue(false);
          const pos = fcQueue.findIndex((x) => x.id === fc.id);
          if (pos >= 0) fcIdx = pos;
          fcFlipped = false;
          switchView('flashcards');
        });
      } else {
        const c = entry.item;
        const p = getCardProg(c.id);
        const badge = p.mastered ? '✓已会' : p.wrong ? '✕错题' : '未学';
        btn.innerHTML = `
          <div class="search-item-top">
            <span>${escapeHtml(c.chapter)} · ${deckLabel(c.deck)}</span>
            <span>#${c.id} · ${badge}</span>
          </div>
          <div class="search-item-q">${escapeHtml(c.question.slice(0, 90))}</div>
        `;
        btn.addEventListener('click', () => {
          closeModal('searchModal');
          enterDeck(c.deck, { chapter: 'all', wrongOnly: false, targetCard: c });
        });
      }
      box.appendChild(btn);
    }
  }

  // ===== 进度导入 / 导出 =====
  function exportProgress() {
    const blob = new Blob([JSON.stringify({ app: 'hit-xigai-pwa-v3', exportedAt: new Date().toISOString(), state, prefs }, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `xigai-progress-${todayStr()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('已导出学习进度 JSON');
  }

  function importProgress(file) {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const obj = JSON.parse(String(reader.result || '{}'));
        if (!obj.state || !obj.state.progress) throw new Error('格式无效');
        state = {
          progress: obj.state.progress || {},
          flashMastered: obj.state.flashMastered || {},
          today: obj.state.today && obj.state.today.date ? obj.state.today : { date: todayStr(), count: 0 },
          mockCount: Number(obj.state.mockCount || 0),
        };
        if (obj.prefs) prefs = { ...prefs, ...obj.prefs };
        saveState();
        savePrefs();
        rebuildFlashQueue(false);
        renderHome();
        if (activeView === 'flashcards') renderFlashcards();
        showToast('已恢复学习与翻卡进度！');
      } catch (e) {
        showToast(`导入失败：${e.message}`, 2400);
      }
    };
    reader.readAsText(file);
  }

  // ===== 事件绑定 =====
  function bindEvents() {
    // 顶部导航
    $('brandHomeBtn').addEventListener('click', () => switchView('home'));
    document.querySelectorAll('.nav-tab').forEach((btn) => {
      btn.addEventListener('click', () => switchView(btn.dataset.view));
    });

    // 首页模式切换（冲刺精简 / 全书完整）与策略入口
    $('scopeSwitch').querySelectorAll('.scope-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextScope = btn.dataset.scope;
        if (nextScope === prefs.studyScope) return;
        prefs.studyScope = nextScope;
        savePrefs();
        rebuildFlashQueue(false);
        renderHome();
        showToast(nextScope === 'sprint' ? '已切至冲刺精简模式（真题与高频核心）' : '已切至全书完整模式（含全部拓展题）', 1800);
      });
    });
    $('homeHitTopicBtn').addEventListener('click', () => {
      enterDeck('smart', { chapter: HIT_TOPIC_KEY, wrongOnly: false, temporaryChapter: true });
    });
    $('strategyGroup').querySelectorAll('.seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        prefs.strategy = btn.dataset.strategy;
        savePrefs();
        renderHome();
      });
    });
    $('smartStartBtn').addEventListener('click', () => enterDeck('smart'));
    $('quickWrongStartBtn').addEventListener('click', () => enterDeck('smart', { wrongOnly: true }));
    $('openSettingsBtn').addEventListener('click', () => {
      $('autoNextToggle').checked = Boolean(prefs.autoNextOnCorrect);
      openModal('settingsModal');
    });
    $('matYouthBtn').addEventListener('click', () => openModal('youthModal'));

    // 主观题输入框自动随内容增高 + 聚焦时保证题干在软键盘上方可见
    ['shortUserInput', 'anaUserInput', 'essayUserInput'].forEach((id) => {
      const el = $(id);
      keepStemVisibleOnFocus(el, $('qTitle'));
      el.addEventListener('input', (e) => autoResizeTextarea(e.target));
    });

    // 筛选与开关
    $('chapterFilter').addEventListener('change', (e) => { currentChapter = e.target.value; });
    $('wrongOnlyToggle').addEventListener('change', (e) => { wrongOnly = e.target.checked; });
    $('autoNextToggle').addEventListener('change', (e) => { prefs.autoNextOnCorrect = e.target.checked; savePrefs(); });

    // 导入/导出/重置
    $('exportBtn').addEventListener('click', exportProgress);
    $('importBtn').addEventListener('click', () => $('importFileInput').click());
    $('importFileInput').addEventListener('change', (e) => {
      const f = e.target.files?.[0];
      if (f) importProgress(f);
      e.target.value = '';
    });
    $('resetProgressBtn').addEventListener('click', () => {
      if (!confirm('确定清空全部学习、翻卡与错题记录吗？建议先导出备份。')) return;
      state = { progress: {}, flashMastered: {}, today: { date: todayStr(), count: 0 }, mockCount: 0 };
      saveState();
      rebuildFlashQueue(false);
      renderHome();
      showToast('已清空记录');
    });

    // 3D 翻卡闪卡页交互
    $('fcScene').addEventListener('click', () => {
      if (Date.now() < fcSuppressClickUntil) return;
      flipFlashcard();
    });
    $('fcScene').addEventListener('touchstart', (e) => {
      fcTouchStartX = e.touches?.[0]?.clientX || 0;
      fcTouchStartY = e.touches?.[0]?.clientY || 0;
    }, { passive: true });
    $('fcScene').addEventListener('touchend', (e) => {
      const endX = e.changedTouches?.[0]?.clientX || 0;
      const endY = e.changedTouches?.[0]?.clientY || 0;
      const dx = endX - fcTouchStartX;
      const dy = endY - fcTouchStartY;
      if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.3) {
        fcSuppressClickUntil = Date.now() + 350;
        stepFlashcard(dx < 0 ? 1 : -1);
      }
    }, { passive: true });
    $('fcPrevBtn').addEventListener('click', () => stepFlashcard(-1));
    $('fcNextBtn').addEventListener('click', () => stepFlashcard(1));
    $('fcKnowBtn').addEventListener('click', () => markFlashcard(true));
    $('fcForgotBtn').addEventListener('click', () => markFlashcard(false));
    $('fcShuffleBtn').addEventListener('click', () => {
      rebuildFlashQueue(true);
      renderFlashcards();
      showToast('已乱序洗牌', 1000);
    });
    $('fcChapterFilter').addEventListener('change', (e) => {
      fcChapter = e.target.value;
      if (fcChapter !== 'all') fcGroup = 'all';
      rebuildFlashQueue(false);
      renderFlashcards();
    });
    $('fcUnmasteredOnly').addEventListener('change', (e) => {
      fcUnmasteredOnly = e.target.checked;
      rebuildFlashQueue(false);
      renderFlashcards();
    });
    $('fcResetGroupBtn').addEventListener('click', () => {
      if (!confirm('确定重置当前筛选范围的翻卡记忆进度吗？')) return;
      for (const c of getGroupFlashcards(fcGroup, fcChapter)) delete state.flashMastered[c.id];
      saveState();
      rebuildFlashQueue(false);
      renderFlashcards();
      showToast('已重置当前范围翻卡进度');
    });

    // 翻卡键盘快捷键（仅在翻卡视图且未聚焦输入框时生效）
    document.addEventListener('keydown', (e) => {
      if (activeView !== 'flashcards') return;
      const tag = (document.activeElement?.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
      if (e.code === 'Space') { e.preventDefault(); flipFlashcard(); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); stepFlashcard(1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); stepFlashcard(-1); }
      else if (e.key === '1') { e.preventDefault(); markFlashcard(false); }
      else if (e.key === '2') { e.preventDefault(); markFlashcard(true); }
    });

    // 刷题台顶部控制
    $('backHomeBtn').addEventListener('click', () => switchView('home'));
    $('studyPrevBtn').addEventListener('click', goPrevCard);
    $('studyNextBtn').addEventListener('click', goNextCard);
    $('studyWrongToggleBtn').addEventListener('click', () => {
      const nextWrong = !wrongOnly;
      wrongOnly = nextWrong;
      $('wrongOnlyToggle').checked = wrongOnly;
      const nxt = pickNextCard();
      if (nxt) {
        renderStudyCard(nxt);
      } else {
        wrongOnly = !nextWrong;
        $('wrongOnlyToggle').checked = wrongOnly;
        updateStudyTopbar();
        showToast(emptyPoolMessage(currentMode, nextWrong), 2400);
      }
    });

    // 多选提交
    $('submitMultiBtn').addEventListener('click', () => currentCard && submitChoice(currentCard));

    // 简答交互（首次点开显示挖空，再点切换全文/挖空）
    $('shortToggleClozeBtn').addEventListener('click', () => {
      if (!currentCard) return;
      if ($('shortRefWrap').hidden) {
        shortClozeActive = true;
        renderShortVerbatim(currentCard);
      } else {
        shortClozeActive = !shortClozeActive;
        renderShortVerbatim(currentCard);
      }
    });
    $('shortVerbatimBox').addEventListener('click', (e) => {
      const b = e.target.closest('.cloze-blank');
      if (b) b.classList.toggle('revealed');
    });
    $('shortGradeBtn').addEventListener('click', () => {
      if (!currentCard) return;
      const raw = $('shortUserInput').value.trim();
      if (!raw) { showToast('请先输入关键词或原话', 1500); return; }
      const res = scoreRubric(currentCard.rubric, raw, 3);
      $('shortGradeOut').hidden = false;
      $('shortGradeOut').innerHTML = renderGradeHtml(res, '3分简答关键词秒判');
      shortClozeActive = false;
      renderShortVerbatim(currentCard);
      recordOutcome(currentCard.id, { isWrong: res.ratio < 0.65 });
    });
    $('shortAiBtn').addEventListener('click', () => {
      if (!currentCard) return;
      const raw = $('shortUserInput').value.trim();
      if (!raw) { showToast('请先输入作答内容', 1500); return; }
      const p = `题目（3分简答）：${currentCard.question}\n标准原话：${currentCard.verbatim}\n学生作答：${raw.slice(0, 300)}\n请给出预估得分(/3分)、缺失关键词与一句建议。`;
      callAiGrade(p, $('shortGradeOut'), $('shortAiBtn'));
    });

    // 辨析交互
    $('anaFastModeToggle').addEventListener('change', (e) => {
      prefs.anaFastMode = e.target.checked;
      savePrefs();
      syncAnalysisSubmode();
    });
    $('anaRevealBtn').addEventListener('click', () => {
      $('anaStepsBox').hidden = !$('anaStepsBox').hidden;
    });
    $('anaFullToggleBtn').addEventListener('click', () => {
      const full = $('anaFullSteps');
      full.hidden = !full.hidden;
      $('anaFullToggleBtn').textContent = full.hidden ? '展开完整三步解析 ▾' : '收起完整三步解析 ▴';
    });
    $('anaLocalGradeBtn').addEventListener('click', () => {
      if (!currentCard) return;
      const raw = $('anaUserInput').value.trim();
      if (!raw) { showToast('请先输入 3 句话作答要点', 1500); return; }
      const res = scoreRubric(currentCard.rubric, raw, 3);
      $('anaGradeOut').hidden = false;
      $('anaGradeOut').innerHTML = renderGradeHtml(res, '3分辨析秒判');
      $('anaStepsBox').hidden = false;
      recordOutcome(currentCard.id, { isWrong: res.ratio < 0.6 });
    });
    $('anaAiGradeBtn').addEventListener('click', () => {
      if (!currentCard) return;
      const raw = $('anaUserInput').value.trim();
      if (!raw) { showToast('请先输入辨析作答', 1500); return; }
      const std = (currentCard.steps || []).map((s) => `${s.label} ${s.text}`).join('\n').slice(0, 500);
      const p = `题目（3分辨析）：${currentCard.question}\n标准3步：\n${std}\n学生作答：${raw.slice(0, 400)}\n请按①定性1分②拆关系1分③统筹1分打分并给一句改进建议。`;
      callAiGrade(p, $('anaGradeOut'), $('anaAiGradeBtn'));
    });
    $('judgeTrueBtn').addEventListener('click', () => handleJudge('true'));
    $('judgeFalseBtn').addEventListener('click', () => handleJudge('false'));

    // 论述交互
    $('essayRevealBtn').addEventListener('click', () => {
      $('essayAnswerBox').hidden = !$('essayAnswerBox').hidden;
    });
    $('essayFullToggleBtn').addEventListener('click', () => {
      const full = $('essayFullWrap');
      full.hidden = !full.hidden;
      $('essayFullToggleBtn').textContent = full.hidden ? '展开完整参考范文 ▾' : '收起完整参考范文 ▴';
    });
    $('essayClozeBtn').addEventListener('click', () => {
      prefs.essayCloze = !prefs.essayCloze;
      savePrefs();
      if (currentCard) renderEssayAnswerBody(currentCard);
    });
    $('essayAnswerBox').addEventListener('click', (e) => {
      const b = e.target.closest('.cloze-blank');
      if (b) b.classList.toggle('revealed');
    });
    $('essayLocalGradeBtn').addEventListener('click', () => {
      if (!currentCard) return;
      const raw = $('essayUserInput').value.trim();
      if (!raw) { showToast('请先输入提纲或答案', 1500); return; }
      const res = scoreRubric(currentCard.rubric, raw, 5);
      $('essayGradeOut').hidden = false;
      $('essayGradeOut').innerHTML = renderGradeHtml(res, '5分论述采分秒判');
      $('essayAnswerBox').hidden = false;
      recordOutcome(currentCard.id, { isWrong: res.ratio < 0.6 });
    });
    $('essayAiGradeBtn').addEventListener('click', () => {
      if (!currentCard) return;
      const raw = $('essayUserInput').value.trim();
      if (!raw) { showToast('请先输入作答内容', 1500); return; }
      const std = `${currentCard.answer.core}\n${currentCard.answer.points}`.slice(0, 520);
      const p = `题目（5分论述）：${currentCard.question}\n参考答案：\n${std}\n学生作答：${raw.slice(0, 480)}\n请给出预估得分(/5分)、逐条采分点核对及一句提分建议。`;
      callAiGrade(p, $('essayGradeOut'), $('essayAiGradeBtn'));
    });

    // 材料双问合并判分
    $('matGradeAllBtn').addEventListener('click', () => {
      if (!currentCard || currentCard.deck !== 'material') return;
      let totalGot = 0;
      const parts = [];
      let anyInput = false;
      currentCard.subQuestions.forEach((sq, i) => {
        const val = $(`matSubInput_${i}`)?.value.trim() || '';
        if (val) anyInput = true;
        const res = scoreRubric(sq.rubric, val, sq.maxScore);
        totalGot += res.score;
        parts.push(`${sq.label}：${res.score}/${sq.maxScore}分`);
        $(`matSubAns_${i}`).hidden = false;
      });
      if (!anyInput) { showToast('请先在任意小问输入作答要点', 1600); return; }
      const out = $('matCombinedGradeOut');
      out.hidden = false;
      out.innerHTML = `<div class="grade-bar"><span>材料双问合计秒判</span><span>${Math.round(totalGot * 2) / 2} / 15 分</span></div><div style="font-size:13px;">${parts.join(' ｜ ')}</div>`;
      recordOutcome(currentCard.id, { isWrong: totalGot < 9 });
    });
    $('matAiAllBtn').addEventListener('click', () => {
      if (!currentCard || currentCard.deck !== 'material') return;
      const a1 = $('matSubInput_0')?.value.trim() || '';
      const a2 = $('matSubInput_1')?.value.trim() || '';
      if (!a1 && !a2) { showToast('请先输入作答要点', 1500); return; }
      const q1 = currentCard.subQuestions[0];
      const q2 = currentCard.subQuestions[1];
      const p = `材料节选：${currentCard.material.slice(0, 180)}\n第1问(${q1.maxScore}分)：${q1.question}\n参考：${q1.answer.slice(0, 220)}\n学生第1问答：${a1.slice(0, 260)}\n\n第2问(${q2.maxScore}分)：${q2.question}\n参考：${q2.answer.slice(0, 220)}\n学生第2问答：${a2.slice(0, 260)}\n请分别给出第1问、第2问预估分与总分(/15分)及一句提分建议。`;
      callAiGrade(p, $('matCombinedGradeOut'), $('matAiAllBtn'));
    });

    // 底部掌握度打卡（严格限定 #ratingBar 内，避免误绑到翻卡页的 .rate-btn！）
    $('ratingBar').querySelectorAll('.rate-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!currentCard) return;
        const r = btn.dataset.rate;
        if (r === 'wrong') recordOutcome(currentCard.id, { isWrong: true, mastered: false });
        else if (r === 'fuzzy') recordOutcome(currentCard.id, { isWrong: false, mastered: false });
        else recordOutcome(currentCard.id, { isWrong: false, mastered: true });
        goNextCard();
      });
    });

    // 模考控制
    $('exitMockBtn').addEventListener('click', () => {
      if (mockSession && !mockSession.submitted && !confirm('确定结束当前模考并返回选卷页吗？')) return;
      clearMockTimer();
      mockSession = null;
      saveMockSession();
      renderMockLobby();
    });
    $('submitMockBtn').addEventListener('click', () => {
      if (confirm('确定交卷并按 6 大题型自动估分吗？')) submitMockExam();
    });
    $('mockPrevBtn').addEventListener('click', () => {
      if (!mockSession || mockSession.idx <= 0) return;
      mockSession.idx--;
      saveMockSession();
      renderMockQuestion();
    });
    $('mockNextBtn').addEventListener('click', () => {
      if (!mockSession || mockSession.idx >= mockSession.questions.length - 1) return;
      mockSession.idx++;
      saveMockSession();
      renderMockQuestion();
    });

    // 弹窗关闭
    document.querySelectorAll('[data-close]').forEach((b) => {
      b.addEventListener('click', () => closeModal(b.dataset.close));
    });
    document.querySelectorAll('.modal-backdrop').forEach((bg) => {
      bg.addEventListener('click', (e) => { if (e.target === bg) bg.hidden = true; });
    });

    // 搜题弹窗
    $('openSearchBtn').addEventListener('click', () => {
      openModal('searchModal');
      renderSearch();
      setTimeout(() => $('searchInput').focus(), 40);
    });
    $('searchInput').addEventListener('input', renderSearch);
    $('searchDeckSelect').addEventListener('change', renderSearch);

    // AI 设置弹窗
    $('openAiBtn').addEventListener('click', () => {
      $('aiEndpointInput').value = aiConfig.endpoint || '';
      $('aiTokenInput').value = aiConfig.token || '';
      $('aiModelInput').value = aiConfig.model || '';
      $('aiTestStatus').textContent = '';
      openModal('aiModal');
    });
    $('aiSaveBtn').addEventListener('click', () => {
      const ep = $('aiEndpointInput').value.trim() || DEFAULT_AI_ENDPOINT;
      aiConfig = {
        endpoint: ep,
        token: $('aiTokenInput').value.trim(),
        model: $('aiModelInput').value.trim(),
      };
      $('aiEndpointInput').value = ep;
      saveAi();
      closeModal('aiModal');
      showToast('已保存 AI 阅卷配置');
    });
    $('aiResetBtn').addEventListener('click', () => {
      aiConfig = { endpoint: DEFAULT_AI_ENDPOINT, token: '', model: '' };
      $('aiEndpointInput').value = DEFAULT_AI_ENDPOINT;
      $('aiTokenInput').value = '';
      $('aiModelInput').value = '';
      saveAi();
      $('aiTestStatus').textContent = '已恢复默认网关地址';
      showToast('已恢复默认 AI 网关');
    });
    $('aiTestBtn').addEventListener('click', async () => {
      const ep = $('aiEndpointInput').value.trim() || DEFAULT_AI_ENDPOINT;
      $('aiTestStatus').textContent = '检测中...';
      try {
        const healthUrl = ep.replace(/\/api\/grade\/?$/, '/healthz');
        const r = await fetch(healthUrl);
        $('aiTestStatus').textContent = r.ok ? '✓ 网关在线，协议兼容！' : `HTTP ${r.status}`;
      } catch (err) {
        $('aiTestStatus').textContent = `连接失败：${err.message}`;
      }
    });
  }

  // ===== 初始化 =====
  function init() {
    updateCountdown();
    setInterval(updateCountdown, 60000);
    restoreMockSession();
    bindEvents();
    renderHome();
    if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }
  }

  init();
})();
