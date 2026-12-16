(() => {
  'use strict';

  const STORAGE_KEY = 'hit_xigai_2026_state_v1';
  const WEIGHTS_KEY = 'hit_xigai_2026_weights_v1';
  const AI_CFG_KEY = 'hit_xigai_2026_ai_v1';
  const PREFS_KEY = 'hit_xigai_2026_prefs_v1';

  const DECK = window.XIGAI_DECK || { cards: [], stats: {}, realPapers: [] };
  const RAW_CARDS = DECK.cards || [];
  const RAW_BASICS = window.XIGAI_BASICS || [];
  const REAL_PAPERS = DECK.realPapers || [];

  const DEFAULT_WEIGHTS = { template: 1.0, material: 1.0, subjective: 1.0, analysis: 1.0, multi: 1.0, single: 1.0 };
  const PRESET_WEIGHTS = {
    exam: { template: 1.0, material: 1.0, subjective: 1.0, analysis: 1.0, multi: 1.0, single: 1.0 },
    subjective: { template: 1.4, material: 2.6, subjective: 2.2, analysis: 1.6, multi: 0.5, single: 0.3 },
    objective: { template: 0.4, material: 0.6, subjective: 0.5, analysis: 2.0, multi: 2.6, single: 1.4 },
  };

  let state = loadJSON(STORAGE_KEY, {
    progress: {},
    today: { date: todayStr(), count: 0 },
    lastCut: null,
    mockCount: 0,
    basicsDone: {},
  });
  if (!state.basicsDone) state.basicsDone = {};

  let weights = { ...DEFAULT_WEIGHTS, ...loadJSON(WEIGHTS_KEY, {}) };
  // 同源部署（如阿里云 ECS /xigai/）自动走 /api/grade；GitHub Pages 默认走 ECS Cloudflare HTTPS 隧道
  const CF_TUNNEL_GRADE_URL = 'https://generation-ids-streaming-use.trycloudflare.com/api/grade';
  const DEFAULT_AI_ENDPOINT =
    location.protocol.startsWith('http') && !location.hostname.endsWith('github.io')
      ? '/api/grade'
      : CF_TUNNEL_GRADE_URL;
  let aiConfig = { endpoint: DEFAULT_AI_ENDPOINT, token: '', model: '', ...loadJSON(AI_CFG_KEY, {}) };
  if (!aiConfig.endpoint) aiConfig.endpoint = DEFAULT_AI_ENDPOINT;
  let prefs = { autoNextOnCorrect: true, clozeMode: false, includeCh15to17: false, ...loadJSON(PREFS_KEY, {}) };

  let activeView = 'home'; // home | study | mock | basics
  let currentMode = 'smart';
  let currentChapter = 'all';
  let currentSource = 'all';
  let wrongOnly = false;
  let graderMode = 'outline';

  // 刷题页状态
  let historyStack = [];
  let recentSeen = [];
  let sessionStep = 0;
  const wrongAtStep = {};
  let currentCard = null;
  let workbenchOpen = false;
  let activeLayer = 'write';
  let pickedOptions = new Set();
  let objectiveSubmitted = false;
  let judgeSubmitted = false;
  let reasonSubmitted = false;
  let autoNextTimer = null;
  let manualExpandLock = false;
  let midBtnHandler = null;
  let deferredInstallPrompt = null;

  // 模考状态
  let mockSession = null;
  let mockTimerHandle = null;

  // 基础知识速通状态
  let basicsIdx = 0;
  let basicsCloze = false;

  const $ = (id) => document.getElementById(id);

  function loadJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }
  function saveState() { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }
  function savePrefs() { localStorage.setItem(PREFS_KEY, JSON.stringify(prefs)); }
  function todayStr() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }
  function ensureToday() {
    const t = todayStr();
    if (!state.today || state.today.date !== t) state.today = { date: t, count: 0 };
  }
  function getCardProg(id) {
    return state.progress[id] || { score: 0, cut: false, wrong: false, reviews: 0, lastAt: 0 };
  }
  function clearAutoNext() {
    if (autoNextTimer) { clearTimeout(autoNextTimer); autoNextTimer = null; }
  }

  function getActiveCards() {
    if (prefs.includeCh15to17) return RAW_CARDS;
    return RAW_CARDS.filter((c) => !c.optional15to17);
  }
  function getActiveBasics() {
    if (prefs.includeCh15to17) return RAW_BASICS;
    return RAW_BASICS.filter((b) => !b.optional15to17);
  }

  function recordPageView() {
    if (window.location.hostname !== 'nuki019.github.io') return;
    const counter = new Image();
    counter.decoding = 'async';
    counter.referrerPolicy = 'no-referrer-when-downgrade';
    counter.src =
      'https://hits.sh/nuki019.github.io/xg-flashcards-pwa.svg?view=today-total&label=visits&style=flat-square&color=0f6a56&ts=' +
      Date.now();
    window.__visitCounterImage = counter;
  }

  let toastTimer = null;
  function showToast(msg, ms = 2800) {
    let el = document.getElementById('appToast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'appToast';
      el.className = 'app-toast';
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.classList.add('show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), ms);
  }

  function escapeHtml(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function getWeightKey(card) {
    if (card.deck === 'objective') return card.isMulti ? 'multi' : 'single';
    return card.deck;
  }

  function cardPriorityScore(card) {
    const p = getCardProg(card.id);
    if (p.cut) return 0;
    const wMult = Number(weights[getWeightKey(card)] ?? 1);
    if (wMult <= 0) return 0;
    const base = Number(card.examWeight || 3);
    const masteryGap = p.score === 0 ? 6.2 : Math.max(0.8, 6 - p.score);
    const wrongBoost = p.wrong ? 2.4 : 1;
    const seenPenalty = 1 / Math.sqrt((p.reviews || 0) + 1);
    return Math.max(0.05, wMult * base * masteryGap * wrongBoost * seenPenalty);
  }

  function deckKindLabel(card) {
    if (card.deck === 'template') return '技巧模板';
    if (card.deck === 'subjective') return card.examWeight <= 3 ? '简答题' : '论述题';
    if (card.deck === 'material') return '材料分析';
    if (card.deck === 'analysis') return '辨析题';
    return card.isMulti ? '多选题' : '单选题';
  }

  function getDeckMeta() {
    const active = getActiveCards();
    const objCnt = active.filter((c) => c.deck === 'objective').length;
    const sCnt = active.filter((c) => c.deck === 'objective' && !c.isMulti).length;
    const mCnt = active.filter((c) => c.deck === 'objective' && c.isMulti).length;
    const scopeLabel = prefs.includeCh15to17 ? '全书1–17章' : '导论+1–14章';
    return [
      { id: 'smart', name: '智能冲刺', desc: `按本部真卷分值加权混排 · ${scopeLabel}`, wide: false },
      { id: 'template', name: '技巧模板', desc: '考情、辨析公式、材料青年模板 · 必先看', wide: false },
      { id: 'subjective', name: '核心主观', desc: '3套本部真题简答/论述 + 课堂划书高频', wide: false },
      { id: 'analysis', name: '辨析防坑', desc: '两步闯关：先判对错再选核心依据', wide: false },
      { id: 'material', name: '材料分析', desc: '15分大头 · 含25/26真题与校情热点双问', wide: true },
      { id: 'objective', name: '客观刷题（单选 / 多选）', desc: `${objCnt}题（${sCnt}单 + ${mCnt}多，含真题与新质生产力）· 答对自动过`, wide: true },
    ];
  }

  // ===== 视图切换 =====
  function switchView(view) {
    clearAutoNext();
    activeView = view;
    $('homeView').hidden = view !== 'home';
    $('studyView').hidden = view !== 'study';
    $('mockView').hidden = view !== 'mock';
    $('basicsView').hidden = view !== 'basics';
    if (view === 'home') renderHome();
    if (view === 'basics') renderBasicsView();
  }

  function updateCountdown() {
    const target = new Date(DECK.examDate || '2026-12-31T08:30:00+08:00').getTime();
    const diff = target - Date.now();
    const days = Math.max(0, Math.ceil(diff / 86400_000));
    $('homeCountdown').textContent = diff <= 0 ? '今日开考' : `距考 ${days} 天`;
  }

  // ===== 首页渲染 =====
  function calcDeckStats(deckId) {
    const active = getActiveCards();
    const list = deckId === 'smart' ? active : active.filter((c) => c.deck === deckId);
    const total = list.length;
    let studied = 0, cut = 0, wrong = 0, scoreSum = 0;
    for (const c of list) {
      const p = getCardProg(c.id);
      if (p.score > 0 || p.cut) studied++;
      if (p.cut) cut++;
      if (p.wrong) wrong++;
      scoreSum += p.cut ? 5 : Number(p.score || 0);
    }
    const pct = total ? Math.round((scoreSum / (total * 5)) * 100) : 0;
    return { total, studied, cut, wrong, pct };
  }

  function renderHome() {
    ensureToday();
    const totalStat = calcDeckStats('smart');
    $('homeScopeKicker').textContent = prefs.includeCh15to17
      ? '2026秋哈工大本部 · 12月31日闭卷 · 全书1–17章模式'
      : '2026秋哈工大本部 · 12月31日闭卷 · 导论+1–14章（含新质生产力）';
    $('homeMasteryPercent').textContent = `${totalStat.pct}%`;
    $('homeProgressBar').style.width = `${totalStat.pct}%`;
    $('homeStudiedCount').textContent = `${totalStat.studied}/${totalStat.total}`;
    $('homeCutCount').textContent = String(totalStat.cut);
    $('homeTodayCount').textContent = String(state.today.count || 0);
    $('homeWrongCount').textContent = String(totalStat.wrong);
    $('undoCutButton').hidden = !state.lastCut;

    // 基础知识进度
    const basicsList = getActiveBasics();
    const bDone = basicsList.filter((b) => state.basicsDone[b.id]).length;
    $('homeBasicsProgress').textContent = `${bDone}/${basicsList.length}`;
    $('homeBasicsBar').style.width = `${basicsList.length ? Math.round((bDone / basicsList.length) * 100) : 0}%`;

    // 6大卡组入口
    const deckBox = $('homeDeckList');
    deckBox.innerHTML = '';
    for (const meta of getDeckMeta()) {
      const st = calcDeckStats(meta.id);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `deck-entry${meta.wide ? ' wide' : ''}`;
      btn.innerHTML = `
        <div class="deck-entry-top">
          <strong>${meta.name}</strong>
          <span>${st.pct}%</span>
        </div>
        <div class="deck-entry-desc">${meta.desc}</div>
        <div class="bar-track"><span style="width:${st.pct}%"></span></div>
        <div class="deck-entry-foot">
          <span>已学 ${st.studied}/${st.total}</span>
          <span>${st.wrong ? `待清错题 ${st.wrong}` : `已会 ${st.cut}`}</span>
        </div>
      `;
      btn.addEventListener('click', () => enterDeck(meta.id));
      deckBox.appendChild(btn);
    }

    // 15天冲刺打卡路线（12.16–12.31）
    const stTmpl = calcDeckStats('template');
    const stAna = calcDeckStats('analysis');
    const stObj = calcDeckStats('objective');
    const stSub = calcDeckStats('subjective');
    const stMat = calcDeckStats('material');

    const stages = [
      {
        title: '阶段1（12.16–12.18）：速通易混“之最”与 1–14 章划书基础',
        done: bDone >= basicsList.length && stTmpl.studied >= stTmpl.total,
        progress: `基础 ${bDone}/${basicsList.length} · 模板 ${stTmpl.studied}/${stTmpl.total}`,
        action: () => switchView('basics'),
      },
      {
        title: '阶段2（12.19–12.21）：攻克辨析防坑两步闯关（含6道真题）',
        done: stAna.studied >= stAna.total,
        progress: `${stAna.studied}/${stAna.total} 题`,
        action: () => enterDeck('analysis'),
      },
      {
        title: '阶段3（12.22–12.24）：刷透多选防坑与本部真题客观题',
        done: stObj.studied >= Math.min(140, stObj.total),
        progress: `${stObj.studied}/${stObj.total} 题`,
        action: () => enterDeck('objective'),
      },
      {
        title: '阶段4（12.25–12.27）：默写 36 道核心简答论述 + 新质生产力',
        done: stSub.studied >= stSub.total,
        progress: `${stSub.studied}/${stSub.total} 题`,
        action: () => enterDeck('subjective'),
      },
      {
        title: '阶段5（12.28–12.29）：练透 8 道本部真题与校情材料分析',
        done: stMat.studied >= stMat.total,
        progress: `${stMat.studied}/${stMat.total} 题`,
        action: () => enterDeck('material'),
      },
      {
        title: '阶段6（12.30 考前）：完成 26春/25秋/25春原卷模考并清空错题',
        done: (state.mockCount || 0) >= 1 && totalStat.wrong === 0,
        progress: `模考 ${state.mockCount || 0} 次 · 错题 ${totalStat.wrong}`,
        action: () => openMockPicker(),
      },
    ];

    const doneStages = stages.filter((s) => s.done).length;
    $('sprintDoneBadge').textContent = `${doneStages}/${stages.length}`;
    const list = $('sprintList');
    list.innerHTML = '';
    for (const st of stages) {
      const li = document.createElement('li');
      li.className = `sprint-item${st.done ? ' done' : ''}`;
      li.innerHTML = `<span>${st.done ? '✓' : '○'} ${st.title}</span><small>${st.progress}</small>`;
      li.addEventListener('click', st.action);
      list.appendChild(li);
    }

    $('wrongOnlyToggle').checked = wrongOnly;
    $('autoNextToggle').checked = prefs.autoNextOnCorrect;
    $('autoNextQuickToggle').checked = prefs.autoNextOnCorrect;
    $('includeCh15to17Toggle').checked = prefs.includeCh15to17;
  }

  // ===== 抽卡调度 =====
  function getPool(mode = currentMode) {
    let list = getActiveCards();
    if (mode !== 'smart') list = list.filter((c) => c.deck === mode);
    if (currentChapter !== 'all') list = list.filter((c) => c.chapter === currentChapter);
    if (mode === 'objective' && currentSource !== 'all') {
      list = list.filter((c) => c.source === currentSource);
    }
    if (wrongOnly) {
      list = list.filter((c) => {
        const p = getCardProg(c.id);
        return p.wrong || (!p.cut && p.score > 0 && p.score <= 2);
      });
    } else {
      list = list.filter((c) => !getCardProg(c.id).cut);
    }
    return list;
  }

  function pickNextCard(excludeId = null) {
    const pool = getPool();
    if (!pool.length) return null;

    // 错题间隔 3–5 步强制回流
    const dueWrong = pool.find(
      (c) => c.id !== excludeId && wrongAtStep[c.id] !== undefined && sessionStep - wrongAtStep[c.id] >= 3
    );
    if (dueWrong) {
      delete wrongAtStep[dueWrong.id];
      return dueWrong;
    }

    const candidates = pool.filter((c) => c.id !== excludeId && !recentSeen.slice(-4).includes(c.id));
    const finalPool = candidates.length ? candidates : pool.filter((c) => c.id !== excludeId);
    const actualPool = finalPool.length ? finalPool : pool;

    const weighted = actualPool.map((c) => ({ c, w: cardPriorityScore(c) }));
    const total = weighted.reduce((acc, x) => acc + x.w, 0);
    if (total <= 0) return actualPool[0];
    let r = Math.random() * total;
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
      $('chapterFilter').value = currentChapter;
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
      showToast(wrongOnly ? '当前没有待清错题，请关闭「仅看错题」' : '当前筛选条件已全部标会！', 2600);
      return;
    }
    switchView('study');
    renderCard(first);
  }

  function updateStudyTopbar() {
    const meta = getDeckMeta().find((d) => d.id === currentMode) || { name: '智能冲刺' };
    $('deckTitle').textContent = meta.name;
    const pool = getPool();
    $('deckCountChip').textContent = String(pool.length);
    const totalStat = calcDeckStats(currentMode);
    $('progressBar').style.width = `${totalStat.pct}%`;
    $('wrongQuickNum').textContent = String(totalStat.wrong);
    $('wrongQuickBtn').classList.toggle('active', wrongOnly);
  }

  // ===== 富文本高亮与挖空渲染 =====
  function renderRichAnswer(text, keywords = [], cloze = false) {
    if (!text) return '';
    const lines = String(text).split('\n').filter((l) => l.trim());
    return lines
      .map((line) => {
        let html = escapeHtml(line);
        // 优先支持 **加粗** 语法
        let hasMdBold = /\*\*([^*]+)\*\*/.test(html);
        if (hasMdBold) {
          html = html.replace(/\*\*([^*]+)\*\*/g, (_, inner) =>
            cloze
              ? `<span class="cloze-blank" tabindex="0">${inner}</span>`
              : `<strong class="kw-hl">${inner}</strong>`
          );
        } else if (keywords && keywords.length) {
          const sorted = [...new Set(keywords)].filter((k) => k && k.length >= 2).sort((a, b) => b.length - a.length);
          for (const kw of sorted) {
            const esc = escapeHtml(kw).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            html = html.replace(new RegExp(esc, 'g'), (m) =>
              cloze ? `<span class="cloze-blank" tabindex="0">${m}</span>` : `<strong class="kw-hl">${m}</strong>`
            );
          }
        }
        return `<p class="ans-line">${html}</p>`;
      })
      .join('');
  }

  function renderStructuredAnswer(card) {
    const cloze = Boolean(prefs.clozeMode);
    $('clozeToggleBtn').classList.toggle('active', cloze);
    $('clozeToggleBtn').textContent = cloze ? '🕳️ 挖空中' : '🕳️ 挖空背诵';
    $('clozeRevealAllBtn').hidden = !cloze;

    if (card.mnemonic) {
      $('mnemonicCard').hidden = false;
      $('mnemonicText').textContent = card.mnemonic;
    } else {
      $('mnemonicCard').hidden = true;
    }

    const allKw = (card.rubric || []).flatMap((r) => r.keywords || []);
    if (card.answer && typeof card.answer === 'object') {
      $('structuredAnswer').hidden = false;
      $('ansCore').innerHTML = renderRichAnswer(card.answer.core, allKw, cloze);
      $('ansPoints').innerHTML = renderRichAnswer(card.answer.points, allKw, cloze);
      $('ansApply').innerHTML = renderRichAnswer(card.answer.apply, allKw, cloze);
    } else {
      $('structuredAnswer').hidden = true;
    }

    if (Array.isArray(card.rubric) && card.rubric.length) {
      $('rubricPreview').hidden = false;
      $('rubricList').innerHTML = card.rubric
        .map((r) => `<li><strong>[${r.weight}分]</strong> ${escapeHtml(r.point)}</li>`)
        .join('');
    } else {
      $('rubricPreview').hidden = true;
    }
    $('cardSourceFoot').textContent = card.source ? `来源：${card.source}` : '';
  }

  function setQuestionCollapsed(collapsed) {
    const sq = $('stickyQuestion');
    sq.classList.toggle('collapsed', collapsed);
    $('collapseHint').textContent = collapsed ? '展开 ▾' : '';
  }

  function updateMidButton(text, isAccent, handler) {
    const btn = $('midActionBtn');
    btn.textContent = text;
    btn.classList.toggle('accent', Boolean(isAccent));
    midBtnHandler = handler;
  }

  // ===== 渲染刷题卡片 =====
  function renderCard(card) {
    clearAutoNext();
    if (!card) {
      switchView('home');
      showToast('当前题组已全部刷完！已返回首页', 2800);
      return;
    }

    currentCard = card;
    sessionStep++;
    recentSeen.push(card.id);
    if (recentSeen.length > 20) recentSeen.shift();

    workbenchOpen = false;
    activeLayer = 'write';
    pickedOptions = new Set();
    objectiveSubmitted = false;
    judgeSubmitted = false;
    reasonSubmitted = false;
    manualExpandLock = false;
    setQuestionCollapsed(false);
    updateStudyTopbar();

    const p = getCardProg(card.id);
    $('cardChapter').textContent = card.chapter;
    $('cardPriority').hidden = !card.priorityTag;
    $('cardPriority').textContent = card.priorityTag || '';
    $('cardWeight').textContent = `分${card.examWeight}`;
    $('cardScore').textContent = p.cut ? '已会' : p.score ? `${p.score}分` : '未学';
    $('cardKindLabel').textContent = deckKindLabel(card);
    $('cardIdLabel').textContent = `#${card.id}`;
    $('questionText').textContent = card.question;

    // 背景材料区（仅材料分析题显示）
    if (card.material) {
      $('materialBox').hidden = false;
      $('materialBox').open = true;
      $('materialText').textContent = card.material;
    } else {
      $('materialBox').hidden = true;
    }

    // 重置所有面板
    $('layerTabs').hidden = true;
    $('paneRecall').hidden = true;
    $('paneWrite').hidden = true;
    $('paneFeedback').hidden = true;
    $('paneAnalysis').hidden = true;
    $('paneObjective').hidden = true;
    $('paneAnswer').hidden = true;
    $('ratingPanel').hidden = true;
    $('userAnswerInput').value = '';
    $('gradeResult').innerHTML = `<p class="empty-note">尚未提交作答，请在「✎ 作答」层输入思路后点击判题。</p>`;
    $('stageBody').scrollTop = 0;

    if (card.deck === 'objective') {
      $('paneObjective').hidden = false;
      $('objectiveRuleHint').textContent = card.isMulti
        ? '多选(2分 · 错漏0分)：勾选后点击提交'
        : '单选(1分)：点选即判';
      $('objectiveFeedback').hidden = true;
      renderObjectiveOptions(card);
      updateObjectiveInlineBtn();
      updateMidButton(card.isMulti ? '✓ 提交多选' : '📖 跳过此题', card.isMulti, () => {
        if (card.isMulti && !objectiveSubmitted) gradeObjective();
        else goNext();
      });
    } else if (card.deck === 'analysis') {
      $('paneAnalysis').hidden = false;
      $('judgeTrueBtn').disabled = false;
      $('judgeFalseBtn').disabled = false;
      $('judgeTrueBtn').className = 'judge-btn';
      $('judgeFalseBtn').className = 'judge-btn';
      $('judgeFeedback').hidden = true;
      $('reasonStep').hidden = true;
      $('reasonFeedback').hidden = true;
      $('reasonNextRow').hidden = true;
      renderStructuredAnswer(card);
      updateMidButton('📖 直接看解析', false, () => {
        $('paneAnswer').hidden = false;
        $('ratingPanel').hidden = false;
      });
    } else {
      // template / subjective / material
      renderStructuredAnswer(card);
      if (card.deck === 'subjective' || card.deck === 'material') {
        $('paneRecall').hidden = false;
        $('peekMnemonicBtn').hidden = !card.mnemonic;
        $('peekMnemonicBox').hidden = true;
        $('peekMnemonicBox').textContent = card.mnemonic || '';
        updateMidButton('✎ 默写自测', true, () => enterWorkbench('write'));
      } else {
        // 模板直接背诵回忆
        $('paneRecall').hidden = false;
        $('peekMnemonicBtn').hidden = !card.mnemonic;
        $('peekMnemonicBox').hidden = true;
        $('peekMnemonicBox').textContent = card.mnemonic || '';
        updateMidButton('📖 展开答案', true, revealRecallAnswer);
      }
    }
  }

  function revealRecallAnswer() {
    $('paneRecall').hidden = true;
    $('paneAnswer').hidden = false;
    $('ratingPanel').hidden = false;
    updateMidButton('✎ 去默写自测', false, () => enterWorkbench('write'));
  }

  function enterWorkbench(layer = 'write') {
    workbenchOpen = true;
    $('paneRecall').hidden = true;
    $('paneAnalysis').hidden = true;
    $('layerTabs').hidden = false;
    switchLayer(layer);
  }

  function switchLayer(layer) {
    activeLayer = layer;
    $('layerTabs').querySelectorAll('.layer-tab').forEach((b) => {
      b.classList.toggle('selected', b.dataset.layer === layer);
    });
    $('paneWrite').hidden = layer !== 'write';
    $('paneFeedback').hidden = layer !== 'feedback';
    $('paneAnswer').hidden = layer !== 'answer';
    $('stageBody').scrollTop = 0;

    if (layer === 'answer') {
      $('ratingPanel').hidden = false;
      updateMidButton('✎ 返回作答', false, () => switchLayer('write'));
    } else if (layer === 'feedback') {
      $('ratingPanel').hidden = false;
      updateMidButton('📖 对照答案', true, () => switchLayer('answer'));
    } else {
      updateGraderPlaceholder();
      updateMidButton('📖 看标准答案', false, () => switchLayer('answer'));
    }
  }

  // ===== 客观题互动 =====
  function renderObjectiveOptions(card) {
    const list = $('optionsList');
    list.innerHTML = '';
    for (const opt of card.options) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'opt-btn';
      btn.dataset.key = opt.key;
      btn.innerHTML = `<span class="opt-key">${opt.key}.</span><span>${escapeHtml(opt.text)}</span>`;
      btn.addEventListener('click', () => handleOptionClick(opt.key, btn));
      list.appendChild(btn);
    }
  }

  function updateObjectiveInlineBtn() {
    if (!currentCard || currentCard.deck !== 'objective') return;
    const wrap = $('objInlineAction');
    const btn = $('objInlineSubmitBtn');
    if (objectiveSubmitted) {
      wrap.hidden = false;
      btn.textContent = '下一题 ›';
    } else if (currentCard.isMulti) {
      wrap.hidden = false;
      btn.textContent = `提交多选答案（已选 ${pickedOptions.size} 项）`;
    } else {
      wrap.hidden = true;
    }
  }

  function handleOptionClick(key, btn) {
    if (objectiveSubmitted || !currentCard) return;
    if (!currentCard.isMulti) {
      pickedOptions = new Set([key]);
      gradeObjective();
    } else {
      if (pickedOptions.has(key)) {
        pickedOptions.delete(key);
        btn.classList.remove('picked');
      } else {
        pickedOptions.add(key);
        btn.classList.add('picked');
      }
      updateObjectiveInlineBtn();
    }
  }

  function gradeObjective() {
    if (!currentCard || objectiveSubmitted) return;
    if (!pickedOptions.size) { showToast('请至少勾选一个选项', 1600); return; }
    objectiveSubmitted = true;
    const ansSet = new Set(currentCard.answer);
    const isExact = pickedOptions.size === ansSet.size && [...pickedOptions].every((k) => ansSet.has(k));

    $('optionsList').querySelectorAll('.opt-btn').forEach((b) => {
      const k = b.dataset.key;
      b.classList.remove('picked');
      if (ansSet.has(k)) b.classList.add('correct');
      else if (pickedOptions.has(k)) b.classList.add('wrong');
      b.disabled = true;
    });

    const fb = $('objectiveFeedback');
    fb.hidden = false;
    fb.className = `objective-feedback ${isExact ? 'ok' : 'bad'}`;
    const pickedStr = [...pickedOptions].sort().join('');
    const ansStr = [...ansSet].sort().join('');
    const autoHint = isExact && prefs.autoNextOnCorrect ? ' · 0.8秒切下题（点此停留）' : (isExact ? ' · 已自动标会' : '');
    fb.innerHTML = `<strong>${isExact ? `✓ 正确！${autoHint}` : `✕ 错误（你选 ${pickedStr}，正解 ${ansStr}）`}</strong><br/>${escapeHtml(currentCard.explanation || '')}`;

    const p = getCardProg(currentCard.id);
    ensureToday();
    state.today.count++;
    if (isExact) { state.lastCut = { id: currentCard.id, prev: { ...p } }; delete wrongAtStep[currentCard.id]; }
    else { wrongAtStep[currentCard.id] = sessionStep; }

    state.progress[currentCard.id] = {
      ...p,
      score: isExact ? 5 : 1,
      cut: isExact,
      wrong: !isExact,
      reviews: (p.reviews || 0) + 1,
      lastAt: Date.now(),
    };
    saveState();
    updateStudyTopbar();
    updateObjectiveInlineBtn();
    $('ratingPanel').hidden = false;

    if (isExact && prefs.autoNextOnCorrect) {
      clearAutoNext();
      autoNextTimer = setTimeout(() => { autoNextTimer = null; goNext(); }, 800);
    }
  }

  // ===== 辨析两步闯关 =====
  function handleJudgeClick(val) {
    if (!currentCard || judgeSubmitted) return;
    judgeSubmitted = true;
    const userBool = val === 'true';
    const isRight = userBool === Boolean(currentCard.isCorrect);

    $('judgeTrueBtn').disabled = true;
    $('judgeFalseBtn').disabled = true;
    (userBool ? $('judgeTrueBtn') : $('judgeFalseBtn')).classList.add(isRight ? 'correct' : 'wrong');
    if (!isRight) (currentCard.isCorrect ? $('judgeTrueBtn') : $('judgeFalseBtn')).classList.add('correct');

    const fb = $('judgeFeedback');
    fb.hidden = false;
    fb.className = `judge-feedback ${isRight ? 'ok' : 'bad'}`;
    fb.innerHTML = isRight
      ? `<strong>✓ 第一步判断正确！</strong> 请继续选择最准确的核心依据。`
      : `<strong>✕ 第一步踩坑！</strong> 该命题实际是<strong>${currentCard.isCorrect ? '正确' : '错误'}</strong>的，请继续选出核心依据巩固。`;

    const opts = currentCard.reasonOptions ? [...currentCard.reasonOptions].sort(() => Math.random() - 0.5) : [];
    if (opts.length) {
      $('reasonStep').hidden = false;
      const box = $('reasonOptions');
      box.innerHTML = '';
      opts.forEach((opt, i) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'reason-opt-btn';
        btn.dataset.correct = String(Boolean(opt.correct));
        btn.textContent = `${['A', 'B', 'C', 'D'][i]}. ${opt.text}`;
        btn.addEventListener('click', () => handleReasonPick(btn, isRight));
        box.appendChild(btn);
      });
    } else {
      $('paneAnswer').hidden = false;
      $('ratingPanel').hidden = false;
    }
  }

  function handleReasonPick(clickedBtn, step1Right) {
    if (reasonSubmitted || !currentCard) return;
    reasonSubmitted = true;
    const step2Right = clickedBtn.dataset.correct === 'true';

    $('reasonOptions').querySelectorAll('.reason-opt-btn').forEach((b) => {
      b.disabled = true;
      if (b.dataset.correct === 'true') b.classList.add('correct');
      else if (b === clickedBtn) b.classList.add('wrong');
    });

    const bothRight = step1Right && step2Right;
    const rfb = $('reasonFeedback');
    rfb.hidden = false;
    rfb.className = `judge-feedback ${step2Right ? 'ok' : 'bad'}`;
    rfb.innerHTML = bothRight
      ? `<strong>✓ 两步全对！</strong> 可直接打分切下一题，或按需展开完整答案。`
      : step2Right
        ? `<strong>✓ 理由选对了！</strong>（第一步判错了，建议看一眼完整答案防再踩坑）`
        : `<strong>✕ 理由选错！</strong> 已标为错题并展开完整解析。`;

    const p = getCardProg(currentCard.id);
    ensureToday();
    state.today.count++;
    if (!bothRight) wrongAtStep[currentCard.id] = sessionStep;
    state.progress[currentCard.id] = {
      ...p,
      wrong: !bothRight,
      score: bothRight ? Math.max(p.score, 4) : 1,
      reviews: (p.reviews || 0) + 1,
      lastAt: Date.now(),
    };
    saveState();
    updateStudyTopbar();

    $('ratingPanel').hidden = false;
    $('reasonNextRow').hidden = false;
    if (!step2Right) {
      $('paneAnswer').hidden = false;
      $('showFullAnalysisBtn').hidden = true;
    } else {
      $('paneAnswer').hidden = true;
      $('showFullAnalysisBtn').hidden = false;
    }
  }

  // ===== 本地采分点秒判 + AI 判题（兼容马原 /api/grade 协议） =====
  function scoreRubricLocal(card, rawText, mode = 'outline') {
    const text = String(rawText || '').toLowerCase();
    let earned = 0, total = 0;
    const rows = [];
    for (const r of card.rubric || []) {
      total += r.weight;
      const matched = (r.keywords || []).filter((kw) => text.includes(kw.toLowerCase()));
      let pts = 0, status = 'miss';
      if (mode === 'outline') {
        if (matched.length >= 1) { pts = r.weight; status = 'hit'; }
      } else {
        const need = (r.keywords || []).length >= 3 ? 2 : 1;
        if (matched.length >= need) { pts = r.weight; status = 'hit'; }
        else if (matched.length >= 1) { pts = +(r.weight * 0.5).toFixed(1); status = 'hit'; }
      }
      earned += pts;
      rows.push({ point: r.point, weight: r.weight, pts, status });
    }
    const ratio = total > 0 ? earned / total : 0;
    const examScaled = Math.round(ratio * card.examWeight * 10) / 10;
    return { earned: Math.round(earned * 10) / 10, total: Math.round(total * 10) / 10, ratio, examScaled, rows };
  }

  function runLocalGrader() {
    if (!currentCard || !Array.isArray(currentCard.rubric)) return;
    const raw = $('userAnswerInput').value.trim();
    if (!raw) { showToast('请先输入核心关键词或答案！', 1800); return; }
    const res = scoreRubricLocal(currentCard, raw, graderMode);

    $('gradeResult').innerHTML = `
      <div class="grade-score-bar">
        <span>本地采分点（${graderMode === 'outline' ? '思路速检' : '完整作答'}）</span>
        <span class="grade-score-num">${res.earned}/${res.total}点（约 ${res.examScaled}/${currentCard.examWeight}分）</span>
      </div>
      <ul class="rubric-check-list">
        ${res.rows
          .map((r) => `<li class="${r.status}"><span>${r.status === 'hit' ? '✓' : '✕'} ${escapeHtml(r.point)}</span><strong>${r.pts}/${r.weight}</strong></li>`)
          .join('')}
      </ul>
    `;

    const p = getCardProg(currentCard.id);
    ensureToday();
    state.today.count++;
    state.progress[currentCard.id] = {
      ...p,
      wrong: res.ratio < 0.6,
      score: Math.max(1, Math.min(5, Math.round(res.ratio * 5))),
      reviews: (p.reviews || 0) + 1,
      lastAt: Date.now(),
    };
    saveState();
    updateStudyTopbar();
    $('userAnswerInput').blur();
    switchLayer('feedback');
  }

  function buildGradingPrompt(card, userText) {
    const rubricText = (card.rubric || [])
      .map((r, i) => `${i + 1}. [${r.weight}分] ${r.point}（关键词：${r.keywords.join('、')}）`)
      .join('\n');
    const stdAnsRaw = card.answer && !Array.isArray(card.answer)
      ? `【核心】${card.answer.core}\n【要点】${card.answer.points}\n【实践】${card.answer.apply}`
      : '';
    const stdAns = stdAnsRaw.length > 480 ? `${stdAnsRaw.slice(0, 480)}…` : stdAnsRaw;
    const matRaw = card.material ? (card.material.length > 220 ? `${card.material.slice(0, 220)}…` : card.material) : '';
    const matBlock = matRaw ? `背景材料：\n${matRaw}\n\n` : '';
    const stuText = userText.length > 520 ? `${userText.slice(0, 520)}…` : userText;
    return `你是哈尔滨工业大学《习近平新时代中国特色社会主义思想概论》期末阅卷老师。请按采分点批改：
作答模式：${graderMode === 'outline' ? '思路速检' : '完整作答'}
${matBlock}题目（满分${card.examWeight}分）：${card.question}
采分点：\n${rubricText}\n参考答案：\n${stdAns}\n\n学生作答：\n${stuText}\n\n请简洁输出：1.预估得分；2.逐条采分点(✓/✕)；3.一句提分建议。`;
  }

  async function runAiGrader() {
    if (!currentCard) return;
    const raw = $('userAnswerInput').value.trim();
    if (!raw) { showToast('请先输入思路或答案！', 1800); return; }
    if (!aiConfig.endpoint) {
      openModal('aiModal');
      $('aiTestStatus').textContent = '请先填入你的马原服务器转发 URL（如 https://你的域名/api/grade），或直接使用本地“采分点秒判”。';
      return;
    }
    $('userAnswerInput').blur();
    switchLayer('feedback');
    $('gradeResult').innerHTML = `<div class="grade-score-bar"><span>AI 阅卷中...</span><span>请稍候</span></div>`;

    const headers = { 'Content-Type': 'application/json' };
    if (aiConfig.token) headers.Authorization = `Bearer ${aiConfig.token}`;
    try {
      const resp = await fetch(aiConfig.endpoint, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          model: aiConfig.model || 'deepseek-chat',
          temperature: 0.2,
          messages: [
            { role: 'system', content: '你是严谨简洁的大学《习概》阅卷老师，直接给分、逐点核对并提一句改写建议。' },
            { role: 'user', content: buildGradingPrompt(currentCard, raw) },
          ],
        }),
      });
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const data = await resp.json();
      const content = data?.choices?.[0]?.message?.content || data?.reply || data?.content || JSON.stringify(data);
      $('gradeResult').innerHTML = `
        <div class="grade-score-bar"><span>AI 深度阅卷</span><span class="grade-score-num">已完成</span></div>
        <div style="white-space:pre-wrap;line-height:1.58;">${escapeHtml(content)}</div>
      `;
    } catch (err) {
      $('gradeResult').innerHTML = `<div class="grade-score-bar"><span>AI 调用失败</span></div><p style="margin:0;color:#b91c1c;">${escapeHtml(err.message)}</p>`;
    }
  }

  function copyGradingPrompt() {
    if (!currentCard) return;
    const raw = $('userAnswerInput').value.trim() || '（在此粘贴作答）';
    navigator.clipboard?.writeText(buildGradingPrompt(currentCard, raw)).then(() => {
      $('copyPromptBtn').textContent = '已复制';
      setTimeout(() => ($('copyPromptBtn').textContent = '复制'), 1200);
    });
  }

  function updateGraderPlaceholder() {
    $('userAnswerInput').placeholder =
      graderMode === 'outline'
        ? '【思路速检】写核心关键词或数字口诀（手机可直接语音输入）...'
        : '【完整作答】按考场「定位+分点+实践/材料回扣」写完整段落...';
  }

  function rateCard(score, isCut = false) {
    if (!currentCard) return;
    clearAutoNext();
    ensureToday();
    const prev = getCardProg(currentCard.id);
    if (isCut) state.lastCut = { id: currentCard.id, prev: { ...prev } };
    state.today.count++;
    state.progress[currentCard.id] = {
      score: isCut ? 5 : score,
      cut: isCut,
      wrong: !isCut && score <= 2,
      reviews: (prev.reviews || 0) + 1,
      lastAt: Date.now(),
    };
    saveState();
    goNext();
  }

  function goNext() {
    clearAutoNext();
    if (currentCard) historyStack.push(currentCard.id);
    if (historyStack.length > 50) historyStack.shift();
    const next = pickNextCard(currentCard?.id || null);
    if (!next) {
      const deckLabel = (getDeckMeta().find((d) => d.id === currentMode) || {}).name || '当前题库';
      switchView('home');
      showToast(`🎉 ${deckLabel} 已全部刷完！已自动返回首页`, 3200);
      return;
    }
    renderCard(next);
  }

  function goPrev() {
    clearAutoNext();
    if (!historyStack.length) return;
    const prevId = historyStack.pop();
    const card = RAW_CARDS.find((c) => c.id === prevId);
    if (card) renderCard(card);
  }

  // ==================== 刷题前必背 · 基础知识速通 ====================
  function renderBasicsRichLine(mdText, cloze) {
    let html = escapeHtml(mdText);
    html = html.replace(/\*\*([^*]+)\*\*/g, (_, inner) =>
      cloze
        ? `<span class="cloze-blank" tabindex="0">${inner}</span>`
        : `<strong class="kw-hl">${inner}</strong>`
    );
    html = html.replace(/`([^`]+)`/g, '<code>$1</code>');
    return html;
  }

  function renderBasicsView() {
    const list = getActiveBasics();
    if (!list.length) return;
    if (basicsIdx >= list.length) basicsIdx = 0;
    const tabs = $('basicsTabs');
    tabs.innerHTML = '';
    list.forEach((sec, i) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      const done = Boolean(state.basicsDone[sec.id]);
      btn.className = `basics-tab ${i === basicsIdx ? 'selected' : ''} ${done ? 'done' : ''}`;
      btn.textContent = `${done ? '✓ ' : ''}${sec.short}`;
      btn.addEventListener('click', () => {
        basicsIdx = i;
        renderBasicsView();
      });
      tabs.appendChild(btn);
    });

    const sec = list[basicsIdx];
    const done = Boolean(state.basicsDone[sec.id]);
    $('basicsClozeBtn').classList.toggle('active', basicsCloze);
    $('basicsClozeBtn').textContent = basicsCloze ? '🕳️ 挖空中' : '🕳️ 挖空';
    $('basicsRevealAllBtn').hidden = !basicsCloze;
    $('basicsMarkDoneBtn').textContent = done ? '✓ 本块已过' : '○ 标记已过';
    $('basicsNextSecBtn').textContent = basicsIdx < list.length - 1 ? '下一块 ›' : '回到易混表 ›';

    const body = $('basicsBody');
    let html = `
      <div class="basics-head-card">
        <h3>${escapeHtml(sec.title)}</h3>
        <p>${escapeHtml(sec.hint)}</p>
      </div>
    `;
    for (const blk of sec.blocks) {
      html += `<section class="basics-block"><h4>${escapeHtml(blk.heading)}</h4><ul>`;
      for (const item of blk.items) {
        html += `<li>${renderBasicsRichLine(item, basicsCloze)}</li>`;
      }
      html += `</ul></section>`;
    }
    body.innerHTML = html;
    body.scrollTop = 0;
  }

  // ==================== 全真闭卷模考（3套本部原卷 + 随机仿真组卷） ====================
  function sampleRandom(arr, n, excludeIds = new Set()) {
    return [...arr]
      .filter((c) => !excludeIds.has(c.id))
      .sort(() => Math.random() - 0.5)
      .slice(0, n);
  }

  function openMockPicker() {
    const box = $('paperPickerList');
    box.innerHTML = '';

    for (const p of REAL_PAPERS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `paper-pick-btn${p.id === 'paper_2026_spring' ? ' featured' : ''}`;
      btn.innerHTML = `<strong>📝 ${escapeHtml(p.name)}</strong><span>${escapeHtml(p.desc)}</span>`;
      btn.addEventListener('click', () => {
        closeModal('mockPickerModal');
        startMockExam(p);
      });
      box.appendChild(btn);
    }

    const rndBtn = document.createElement('button');
    rndBtn.type = 'button';
    rndBtn.className = 'paper-pick-btn';
    rndBtn.innerHTML = `<strong>🎲 26秋随机仿真组卷（1–14章）</strong><span>每次全新抽取：10单 + 8多 + 2辨析 + 2简答 + 3论述 + 1材料(2问)</span>`;
    rndBtn.addEventListener('click', () => {
      closeModal('mockPickerModal');
      startMockExam(null);
    });
    box.appendChild(rndBtn);
    openModal('mockPickerModal');
  }

  function startMockExam(paper = null) {
    const active = getActiveCards();
    const byId = new Map(RAW_CARDS.map((c) => [c.id, c]));

    const singlePool = active.filter((c) => c.deck === 'objective' && !c.isMulti);
    const multiPool = active.filter((c) => c.deck === 'objective' && c.isMulti);
    const anaPool = active.filter((c) => c.deck === 'analysis');
    const subjPool = active.filter((c) => c.deck === 'subjective');
    const matPool = active.filter((c) => c.deck === 'material');

    function pickWithFallback(ids, pool, count, usedSet = new Set()) {
      const picked = [];
      for (const id of ids || []) {
        const c = byId.get(id);
        if (c && !usedSet.has(c.id)) {
          picked.push(c);
          usedSet.add(c.id);
        }
      }
      if (picked.length < count) {
        const extra = sampleRandom(pool, count - picked.length, usedSet);
        for (const c of extra) { picked.push(c); usedSet.add(c.id); }
      }
      return picked.slice(0, count);
    }

    const usedSubj = new Set();
    const singles = pickWithFallback(paper?.singles, singlePool, 10);
    const multis = pickWithFallback(paper?.multis, multiPool, 8);
    const analyses = pickWithFallback(paper?.analyses, anaPool, 2);
    const shortPool = subjPool.filter((c) => c.examWeight <= 4);
    const shorts = pickWithFallback(paper?.shorts, shortPool.length >= 2 ? shortPool : subjPool, 2, usedSubj);
    const essayPool = subjPool.filter((c) => c.examWeight >= 4);
    const essays = pickWithFallback(paper?.essays, essayPool.length >= 3 ? essayPool : subjPool, 3, usedSubj);
    const materials = pickWithFallback(paper?.materials, matPool, 1);

    const questions = [
      ...singles.map((c) => ({ type: 'single', label: '单选题', maxScore: 1, card: c })),
      ...multis.map((c) => ({ type: 'multi', label: '多选题', maxScore: 2, card: c })),
      ...analyses.map((c) => ({ type: 'analysis', label: '辨析题', maxScore: 3, card: c })),
      ...shorts.map((c) => ({ type: 'short', label: '简答题', maxScore: 3, card: c })),
      ...essays.map((c) => ({ type: 'essay', label: '论述题', maxScore: 5, card: c })),
      ...materials.map((c) => ({ type: 'material', label: '材料分析题', maxScore: 15, card: c })),
    ];
    const totalMax = questions.reduce((a, q) => a + q.maxScore, 0);

    mockSession = {
      title: paper ? paper.name : '26秋随机仿真模考',
      questions,
      totalMax,
      answers: {},
      idx: 0,
      submitted: false,
      report: null,
      remainSec: 120 * 60,
    };

    if (mockTimerHandle) clearInterval(mockTimerHandle);
    mockTimerHandle = setInterval(() => {
      if (!mockSession || mockSession.submitted) return;
      mockSession.remainSec = Math.max(0, mockSession.remainSec - 1);
      const mm = String(Math.floor(mockSession.remainSec / 60)).padStart(2, '0');
      const ss = String(mockSession.remainSec % 60).padStart(2, '0');
      $('mockTimerBadge').textContent = `${mm}:${ss}`;
    }, 1000);
    $('mockTitleBadge').textContent = paper ? paper.name.split('·')[0].trim() + '原卷' : '随机模考';
    $('mockTimerBadge').textContent = '120:00';
    $('submitMockBtn').textContent = '交卷';
    switchView('mock');
    renderMockQuestion();
  }

  function renderMockStrip() {
    const strip = $('mockNumStrip');
    strip.innerHTML = '';
    mockSession.questions.forEach((q, i) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      const ans = mockSession.answers[i];
      const hasAns = ans instanceof Set ? ans.size > 0 : Boolean(ans && String(ans).trim());
      let cls = 'mock-num-pill';
      if (i === mockSession.idx) cls += ' current';
      else if (mockSession.submitted && mockSession.report) {
        const sc = mockSession.report.itemScores[i];
        cls += sc >= q.maxScore * 0.6 ? ' ok' : ' bad';
      } else if (hasAns) cls += ' answered';
      btn.className = cls;
      btn.textContent = `${i + 1}`;
      btn.addEventListener('click', () => { mockSession.idx = i; renderMockQuestion(); });
      strip.appendChild(btn);
    });
  }

  function renderMockQuestion() {
    if (!mockSession) return;
    renderMockStrip();
    const i = mockSession.idx;
    const q = mockSession.questions[i];
    const body = $('mockBody');
    $('mockProgressLabel').textContent = `第 ${i + 1} / ${mockSession.questions.length} 题`;

    let html = '';
    if (mockSession.submitted && mockSession.report) {
      const r = mockSession.report;
      html += `
        <div class="mock-report-card">
          <span class="card-kicker">${escapeHtml(mockSession.title)} · 成绩单</span>
          <div class="mock-report-score">${r.totalScore} / ${mockSession.totalMax} 分</div>
          <div style="font-size:12.5px;color:#334155;">
            客观题(10单+8多)：<strong>${r.objScore}/26分</strong> ｜ 主观+辨析+材料估分：<strong>${r.subjScore}/${mockSession.totalMax - 26}分</strong>
          </div>
        </div>
      `;
    }

    html += `
      <div class="mock-q-head">
        <span class="tag priority">${q.label}（${q.maxScore}分）</span>
        <span class="tag chapter">${escapeHtml(q.card.chapter)}</span>
      </div>
    `;

    if (q.card.material) {
      html += `
        <details class="material-fold" open style="margin-bottom:8px;">
          <summary>📄 背景材料</summary>
          <div class="material-body">${escapeHtml(q.card.material)}</div>
        </details>
      `;
    }

    html += `<div class="question-text" style="margin-bottom:10px;">${i + 1}. ${escapeHtml(q.card.question)}</div>`;

    if (q.type === 'single' || q.type === 'multi') {
      const picked = mockSession.answers[i] instanceof Set ? mockSession.answers[i] : new Set();
      const ansSet = new Set(q.card.answer);
      html += `<div class="options-list" id="mockOpts">`;
      for (const opt of q.card.options) {
        let cls = 'opt-btn';
        if (mockSession.submitted) {
          if (ansSet.has(opt.key)) cls += ' correct';
          else if (picked.has(opt.key)) cls += ' wrong';
        } else if (picked.has(opt.key)) cls += ' picked';
        html += `<button type="button" class="${cls}" data-mkey="${opt.key}" ${mockSession.submitted ? 'disabled' : ''}>
          <span class="opt-key">${opt.key}.</span><span>${escapeHtml(opt.text)}</span>
        </button>`;
      }
      html += `</div>`;
      if (mockSession.submitted) {
        const got = mockSession.report.itemScores[i];
        html += `<div class="objective-feedback ${got > 0 ? 'ok' : 'bad'}">
          <strong>得分：${got}/${q.maxScore} 分（正解 ${q.card.answer.join('')}）</strong><br/>${escapeHtml(q.card.explanation || '')}
        </div>`;
      }
    } else {
      const val = typeof mockSession.answers[i] === 'string' ? mockSession.answers[i] : '';
      html += `<textarea class="mock-textarea" id="mockTextInput" ${mockSession.submitted ? 'readonly' : ''} placeholder="在此输入你的作答或核心采分关键词...">${escapeHtml(val)}</textarea>`;
      if (mockSession.submitted) {
        const got = mockSession.report.itemScores[i];
        const allKw = (q.card.rubric || []).flatMap((r) => r.keywords || []);
        html += `
          <div class="judge-feedback ${got >= q.maxScore * 0.6 ? 'ok' : 'bad'}">
            <strong>采分点自动估分：${got} / ${q.maxScore} 分</strong>
          </div>
          <div class="structured-answer" style="margin-top:8px;">
            <div class="ans-block c1"><h4>一、核心定位 / 总论</h4><div class="ans-rich">${renderRichAnswer(q.card.answer?.core, allKw, false)}</div></div>
            <div class="ans-block c2"><h4>二、要点清单</h4><div class="ans-rich">${renderRichAnswer(q.card.answer?.points, allKw, false)}</div></div>
            <div class="ans-block c3"><h4>三、实践路径 / 材料回扣</h4><div class="ans-rich">${renderRichAnswer(q.card.answer?.apply, allKw, false)}</div></div>
          </div>
        `;
      }
    }

    body.innerHTML = html;
    body.scrollTop = 0;

    body.querySelectorAll('[data-mkey]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const k = btn.dataset.mkey;
        if (q.type === 'single') {
          mockSession.answers[i] = new Set([k]);
        } else {
          const cur = mockSession.answers[i] instanceof Set ? mockSession.answers[i] : new Set();
          if (cur.has(k)) cur.delete(k); else cur.add(k);
          mockSession.answers[i] = cur;
        }
        renderMockQuestion();
      });
    });

    const ta = $('mockTextInput');
    if (ta && !mockSession.submitted) {
      ta.addEventListener('input', () => {
        mockSession.answers[i] = ta.value;
        renderMockStrip();
      });
    }
  }

  function submitMockExam() {
    if (!mockSession || mockSession.submitted) return;
    if (!confirm('确认交卷并自动估分吗？')) return;
    mockSession.submitted = true;
    if (mockTimerHandle) clearInterval(mockTimerHandle);

    let objScore = 0, subjScore = 0;
    const itemScores = [];
    mockSession.questions.forEach((q, i) => {
      if (q.type === 'single' || q.type === 'multi') {
        const picked = mockSession.answers[i] instanceof Set ? mockSession.answers[i] : new Set();
        const ansSet = new Set(q.card.answer);
        const exact = picked.size === ansSet.size && [...picked].every((k) => ansSet.has(k));
        const sc = exact ? q.maxScore : 0;
        objScore += sc;
        itemScores.push(sc);
      } else {
        const txt = typeof mockSession.answers[i] === 'string' ? mockSession.answers[i] : '';
        const res = scoreRubricLocal(q.card, txt, 'outline');
        const sc = Math.round(res.ratio * q.maxScore * 10) / 10;
        subjScore += sc;
        itemScores.push(sc);
      }
    });

    subjScore = Math.round(subjScore * 10) / 10;
    mockSession.report = {
      objScore,
      subjScore,
      totalScore: Math.round((objScore + subjScore) * 10) / 10,
      itemScores,
    };
    state.mockCount = (state.mockCount || 0) + 1;
    saveState();
    $('submitMockBtn').textContent = '已交卷';
    mockSession.idx = 0;
    renderMockQuestion();
  }

  // ==================== 全局搜题与目录直达 ====================
  function renderSearchResults() {
    const kw = $('searchInput').value.trim().toLowerCase();
    const deckFilter = $('searchDeckSelect').value;
    let list = getActiveCards();
    if (deckFilter !== 'all') list = list.filter((c) => c.deck === deckFilter);
    if (kw) {
      list = list.filter((c) => {
        const ansBlob = c.answer && !Array.isArray(c.answer) && typeof c.answer === 'object'
          ? `${c.answer.core || ''} ${c.answer.points || ''} ${c.answer.apply || ''}`
          : String(c.explanation || '');
        const blob = `${c.id} ${c.chapter} ${c.priorityTag || ''} ${c.question} ${c.material || ''} ${c.mnemonic || ''} ${ansBlob}`.toLowerCase();
        return blob.includes(kw);
      });
    }
    $('searchMeta').textContent = `共 ${list.length} 条匹配${list.length > 60 ? '（仅展示前 60 条，可继续输入缩小范围）' : ''}`;
    const box = $('searchResults');
    box.innerHTML = '';
    for (const c of list.slice(0, 60)) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'search-item';
      const p = getCardProg(c.id);
      const badge = p.cut ? '✓已会' : p.wrong ? '✕错题' : p.score ? `${p.score}分` : '未学';
      btn.innerHTML = `
        <div class="search-item-top">
          <span>${escapeHtml(c.chapter)} · ${deckKindLabel(c)}</span>
          <span>#${c.id} · ${badge}</span>
        </div>
        <div class="search-item-q">${escapeHtml(c.question.slice(0, 96))}</div>
      `;
      btn.addEventListener('click', () => {
        closeModal('searchModal');
        enterDeck(c.deck, { chapter: 'all', wrongOnly: false, targetCard: c });
      });
      box.appendChild(btn);
    }
  }

  // ==================== 进度导入 / 导出 ====================
  function exportProgress() {
    const payload = {
      app: 'hit-xigai-flashcards-pwa',
      exportedAt: new Date().toISOString(),
      state,
      weights,
      prefs,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `xg-progress-${todayStr()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('已导出学习进度 JSON 文件', 2200);
  }

  function importProgressFile(file) {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const obj = JSON.parse(String(reader.result || '{}'));
        if (!obj.state || typeof obj.state.progress !== 'object') throw new Error('无效的进度备份文件');
        state = { progress: {}, today: { date: todayStr(), count: 0 }, lastCut: null, mockCount: 0, basicsDone: {}, ...obj.state };
        if (obj.weights) weights = { ...DEFAULT_WEIGHTS, ...obj.weights };
        if (obj.prefs) prefs = { ...prefs, ...obj.prefs };
        saveState();
        savePrefs();
        localStorage.setItem(WEIGHTS_KEY, JSON.stringify(weights));
        initFilters();
        renderHome();
        showToast('✓ 学习进度导入成功！', 2400);
      } catch (err) {
        showToast(`导入失败：${err.message}`, 3000);
      }
    };
    reader.readAsText(file, 'utf-8');
  }

  // ===== 弹窗与筛选初始化 =====
  function openModal(id) { $(id).hidden = false; }
  function closeModal(id) { $(id).hidden = true; }

  function syncWeightSliders() {
    [
      ['wTemplate', 'wTemplateVal', 'template'],
      ['wMaterial', 'wMaterialVal', 'material'],
      ['wSubjective', 'wSubjectiveVal', 'subjective'],
      ['wAnalysis', 'wAnalysisVal', 'analysis'],
      ['wMulti', 'wMultiVal', 'multi'],
      ['wSingle', 'wSingleVal', 'single'],
    ].forEach(([id, valId, key]) => {
      $(id).value = weights[key];
      $(valId).textContent = `${Number(weights[key]).toFixed(1)}x`;
    });
  }

  function initFilters() {
    const sel = $('chapterFilter');
    const prev = sel.value || 'all';
    sel.innerHTML = `<option value="all">全部启用章节（${prefs.includeCh15to17 ? '导论+1–17章' : '导论+1–14章'}）</option>`;
    const chapters = [...new Set(getActiveCards().map((c) => c.chapter))];
    for (const ch of chapters) {
      const opt = document.createElement('option');
      opt.value = ch;
      opt.textContent = ch;
      sel.appendChild(opt);
    }
    sel.value = chapters.includes(prev) ? prev : 'all';
    currentChapter = sel.value;
  }

  function setupKeyboardViewport() {
    if (!window.visualViewport) return;
    const shell = $('appShell');
    const onResize = () => {
      if (activeView !== 'study') return;
      const vh = window.visualViewport.height;
      const isKb = vh < window.innerHeight * 0.78 && document.activeElement?.tagName === 'TEXTAREA';
      document.body.classList.toggle('kb-open', isKb);
      if (isKb) {
        shell.style.height = `${vh}px`;
        setQuestionCollapsed(true);
      } else {
        shell.style.height = '';
        if (!manualExpandLock && $('stageBody').scrollTop <= 28) setQuestionCollapsed(false);
      }
    };
    window.visualViewport.addEventListener('resize', onResize);
    $('userAnswerInput').addEventListener('focus', () => setTimeout(onResize, 120));
    $('userAnswerInput').addEventListener('blur', () => {
      document.body.classList.remove('kb-open');
      shell.style.height = '';
    });
  }

  function setupSwipeGesture() {
    const body = $('stageBody');
    let startX = 0, startY = 0, ignore = false;
    body.addEventListener('touchstart', (e) => {
      if (e.touches.length !== 1) { ignore = true; return; }
      if (e.target.closest('textarea, input, select')) { ignore = true; return; }
      const x = e.touches[0].clientX;
      if (x < 24 || x > window.innerWidth - 24) { ignore = true; return; }
      ignore = false;
      startX = x;
      startY = e.touches[0].clientY;
    }, { passive: true });
    body.addEventListener('touchend', (e) => {
      if (ignore || !e.changedTouches.length) return;
      const dx = e.changedTouches[0].clientX - startX;
      const dy = e.changedTouches[0].clientY - startY;
      if (Math.abs(dx) > 56 && Math.abs(dx) > Math.abs(dy) * 1.6) {
        if (dx < 0) goNext(); else goPrev();
      }
    }, { passive: true });
  }

  function bindEvents() {
    // 搜题弹窗
    const openSearch = () => {
      openModal('searchModal');
      renderSearchResults();
      setTimeout(() => $('searchInput').focus(), 60);
    };
    $('homeSearchBtn').addEventListener('click', openSearch);
    $('studySearchBtn').addEventListener('click', openSearch);
    $('searchInput').addEventListener('input', renderSearchResults);
    $('searchDeckSelect').addEventListener('change', renderSearchResults);

    // 权重与 AI 弹窗
    $('homeWeightBtn').addEventListener('click', () => { syncWeightSliders(); openModal('weightModal'); });
    $('weightBtn').addEventListener('click', () => { syncWeightSliders(); openModal('weightModal'); });

    const openAi = () => {
      $('aiEndpoint').value = aiConfig.endpoint || '';
      $('aiToken').value = aiConfig.token || '';
      $('aiModel').value = aiConfig.model || '';
      $('aiTestStatus').textContent = '';
      openModal('aiModal');
    };
    $('homeAiBtn').addEventListener('click', openAi);
    $('aiConfigBtn').addEventListener('click', openAi);

    $('backHomeBtn').addEventListener('click', () => switchView('home'));
    $('openMockPickerBtn').addEventListener('click', openMockPicker);

    // 基础知识速通
    $('openBasicsBtn').addEventListener('click', () => switchView('basics'));
    $('exitBasicsBtn').addEventListener('click', () => switchView('home'));
    $('basicsClozeBtn').addEventListener('click', () => { basicsCloze = !basicsCloze; renderBasicsView(); });
    $('basicsRevealAllBtn').addEventListener('click', () => {
      $('basicsBody').querySelectorAll('.cloze-blank').forEach((el) => el.classList.add('revealed'));
    });
    $('basicsBody').addEventListener('click', (e) => {
      const b = e.target.closest('.cloze-blank');
      if (b) b.classList.toggle('revealed');
    });
    $('basicsMarkDoneBtn').addEventListener('click', () => {
      const sec = getActiveBasics()[basicsIdx];
      if (!sec) return;
      state.basicsDone[sec.id] = !state.basicsDone[sec.id];
      saveState();
      renderBasicsView();
    });
    $('basicsPracticeBtn').addEventListener('click', () => {
      const sec = getActiveBasics()[basicsIdx];
      if (!sec) return;
      const ch = sec.chapterMatch === 'all' ? 'all' : sec.chapterMatch;
      const exists = getActiveCards().some((c) => c.chapter === ch);
      enterDeck('smart', { chapter: exists ? ch : 'all', wrongOnly: false });
    });
    $('basicsNextSecBtn').addEventListener('click', () => {
      const list = getActiveBasics();
      if (!list.length) return;
      basicsIdx = (basicsIdx + 1) % list.length;
      renderBasicsView();
    });

    // 筛选与开关
    $('chapterFilter').addEventListener('change', (e) => { currentChapter = e.target.value; });
    $('sourceFilter').addEventListener('change', (e) => { currentSource = e.target.value; });
    $('wrongOnlyToggle').addEventListener('change', (e) => { wrongOnly = e.target.checked; });
    $('wrongQuickBtn').addEventListener('click', () => {
      wrongOnly = !wrongOnly;
      $('wrongOnlyToggle').checked = wrongOnly;
      renderCard(pickNextCard());
    });

    const syncAutoNext = (checked) => {
      prefs.autoNextOnCorrect = checked;
      $('autoNextToggle').checked = checked;
      $('autoNextQuickToggle').checked = checked;
      savePrefs();
    };
    $('autoNextToggle').addEventListener('change', (e) => syncAutoNext(e.target.checked));
    $('autoNextQuickToggle').addEventListener('change', (e) => syncAutoNext(e.target.checked));

    // 15-17章开关
    $('includeCh15to17Toggle').addEventListener('change', (e) => {
      prefs.includeCh15to17 = e.target.checked;
      savePrefs();
      initFilters();
      renderHome();
      showToast(prefs.includeCh15to17 ? '已开启第 15–17 章扩展题库（+30题）' : '已切换回 1–14 章核心考纲模式', 2200);
    });

    // 进度导入导出
    $('exportProgressBtn').addEventListener('click', exportProgress);
    $('importProgressBtn').addEventListener('click', () => $('importProgressFile').click());
    $('importProgressFile').addEventListener('change', (e) => {
      const f = e.target.files?.[0];
      if (f) importProgressFile(f);
      e.target.value = '';
    });

    // 分范围重置
    $('resetButton').addEventListener('click', () => {
      const scope = $('resetScopeSelect').value;
      const label = $('resetScopeSelect').selectedOptions[0].textContent;
      if (!confirm(`确定执行「${label}」吗？`)) return;
      if (scope === 'all') {
        state = { progress: {}, today: { date: todayStr(), count: 0 }, lastCut: null, mockCount: 0, basicsDone: {} };
      } else if (scope === 'wrong') {
        Object.keys(state.progress).forEach((id) => { state.progress[id].wrong = false; });
      } else {
        const ids = new Set(RAW_CARDS.filter((c) => c.deck === scope).map((c) => c.id));
        ids.forEach((id) => delete state.progress[id]);
      }
      saveState();
      renderHome();
    });

    $('undoCutButton').addEventListener('click', () => {
      if (!state.lastCut) return;
      state.progress[state.lastCut.id] = state.lastCut.prev;
      state.lastCut = null;
      saveState();
      renderHome();
    });

    // 吸顶题干折叠（防 scroll bounce 死循环）
    $('stickyQuestion').addEventListener('click', () => {
      const next = !$('stickyQuestion').classList.contains('collapsed');
      manualExpandLock = !next;
      setQuestionCollapsed(next);
    });
    $('stageBody').addEventListener('scroll', () => {
      if (manualExpandLock) return;
      if (!$('stickyQuestion').classList.contains('collapsed') && $('stageBody').scrollTop > 48) {
        setQuestionCollapsed(true);
      }
    }, { passive: true });

    // 纯背诵层
    $('peekMnemonicBtn').addEventListener('click', () => { $('peekMnemonicBox').hidden = !$('peekMnemonicBox').hidden; });
    $('recallSelfTestBtn').addEventListener('click', () => enterWorkbench('write'));
    $('recallRevealBtn').addEventListener('click', revealRecallAnswer);

    // 答案区挖空
    $('clozeToggleBtn').addEventListener('click', () => {
      prefs.clozeMode = !prefs.clozeMode;
      savePrefs();
      if (currentCard) renderStructuredAnswer(currentCard);
    });
    $('clozeRevealAllBtn').addEventListener('click', () => {
      $('structuredAnswer').querySelectorAll('.cloze-blank').forEach((el) => el.classList.add('revealed'));
    });
    $('structuredAnswer').addEventListener('click', (e) => {
      const blank = e.target.closest('.cloze-blank');
      if (blank) blank.classList.toggle('revealed');
    });

    // 三层工作台
    $('layerTabs').addEventListener('click', (e) => {
      const btn = e.target.closest('.layer-tab');
      if (btn) switchLayer(btn.dataset.layer);
    });
    $('backToWriteBtn').addEventListener('click', () => switchLayer('write'));
    $('gotoAnswerBtn').addEventListener('click', () => switchLayer('answer'));
    document.querySelectorAll('.seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        graderMode = btn.dataset.gmode;
        document.querySelectorAll('.seg-btn').forEach((b) => b.classList.remove('selected'));
        btn.classList.add('selected');
        updateGraderPlaceholder();
      });
    });
    $('localGradeBtn').addEventListener('click', runLocalGrader);
    $('aiGradeBtn').addEventListener('click', runAiGrader);
    $('copyPromptBtn').addEventListener('click', copyGradingPrompt);

    // 辨析闯关
    $('judgeTrueBtn').addEventListener('click', () => handleJudgeClick('true'));
    $('judgeFalseBtn').addEventListener('click', () => handleJudgeClick('false'));
    $('showFullAnalysisBtn').addEventListener('click', () => {
      $('paneAnswer').hidden = false;
      $('showFullAnalysisBtn').hidden = true;
    });
    $('writeAnalysisBtn').addEventListener('click', () => enterWorkbench('write'));

    // 客观紧贴提交 & 点击停留
    $('objInlineSubmitBtn').addEventListener('click', () => {
      if (objectiveSubmitted) goNext();
      else gradeObjective();
    });
    $('objectiveFeedback').addEventListener('click', () => {
      if (autoNextTimer) {
        clearAutoNext();
        $('objectiveFeedback').innerHTML = $('objectiveFeedback').innerHTML.replace(/ · 0\.8秒切下题（点此停留）/, ' · 已停留');
      }
    });

    // 评分条与底栏
    $('ratingButtons').addEventListener('click', (e) => {
      const btn = e.target.closest('button');
      if (!btn) return;
      if (btn.id === 'cutButton') rateCard(5, true);
      else if (btn.dataset.score) rateCard(Number(btn.dataset.score), false);
    });
    $('prevButton').addEventListener('click', goPrev);
    $('nextButton').addEventListener('click', goNext);
    $('midActionBtn').addEventListener('click', () => { if (midBtnHandler) midBtnHandler(); });

    // 模考导航
    $('exitMockBtn').addEventListener('click', () => {
      if (mockSession && !mockSession.submitted && !confirm('确定退出当前模考吗？')) return;
      if (mockTimerHandle) clearInterval(mockTimerHandle);
      switchView('home');
    });
    $('submitMockBtn').addEventListener('click', submitMockExam);
    $('mockPrevBtn').addEventListener('click', () => {
      if (mockSession && mockSession.idx > 0) { mockSession.idx--; renderMockQuestion(); }
    });
    $('mockNextBtn').addEventListener('click', () => {
      if (mockSession && mockSession.idx < mockSession.questions.length - 1) { mockSession.idx++; renderMockQuestion(); }
    });

    // 权重与 AI 弹窗保存
    ['wTemplate', 'wMaterial', 'wSubjective', 'wAnalysis', 'wMulti', 'wSingle'].forEach((id) => {
      $(id).addEventListener('input', (e) => { $(`${id}Val`).textContent = `${Number(e.target.value).toFixed(1)}x`; });
    });
    document.querySelectorAll('[data-preset]').forEach((btn) => {
      btn.addEventListener('click', () => { weights = { ...PRESET_WEIGHTS[btn.dataset.preset] }; syncWeightSliders(); });
    });
    $('saveWeightsBtn').addEventListener('click', () => {
      weights = {
        template: Number($('wTemplate').value),
        material: Number($('wMaterial').value),
        subjective: Number($('wSubjective').value),
        analysis: Number($('wAnalysis').value),
        multi: Number($('wMulti').value),
        single: Number($('wSingle').value),
      };
      localStorage.setItem(WEIGHTS_KEY, JSON.stringify(weights));
      closeModal('weightModal');
      if (activeView === 'home') renderHome();
      else renderCard(pickNextCard());
    });

    $('saveAiBtn').addEventListener('click', () => {
      aiConfig = { endpoint: $('aiEndpoint').value.trim(), token: $('aiToken').value.trim(), model: $('aiModel').value.trim() };
      localStorage.setItem(AI_CFG_KEY, JSON.stringify(aiConfig));
      closeModal('aiModal');
      showToast('AI 判题配置已保存', 1800);
    });
    $('testAiBtn').addEventListener('click', async () => {
      const ep = $('aiEndpoint').value.trim();
      if (!ep) { $('aiTestStatus').textContent = '请先输入转发接口 URL。'; return; }
      $('aiTestStatus').textContent = '测试中...';
      try {
        const headers = { 'Content-Type': 'application/json' };
        const tk = $('aiToken').value.trim();
        if (tk) headers.Authorization = `Bearer ${tk}`;
        const resp = await fetch(ep, {
          method: 'POST', headers,
          body: JSON.stringify({ model: $('aiModel').value.trim() || 'deepseek-chat', messages: [{ role: 'user', content: '只回复两个字：正常' }] }),
        });
        if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
        $('aiTestStatus').textContent = '✓ 连接成功！';
      } catch (e) {
        $('aiTestStatus').textContent = `✕ 失败：${e.message}`;
      }
    });

    document.querySelectorAll('[data-close]').forEach((btn) => btn.addEventListener('click', () => closeModal(btn.dataset.close)));
    document.querySelectorAll('.modal-backdrop').forEach((bg) => bg.addEventListener('click', (e) => { if (e.target === bg) bg.hidden = true; }));

    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      deferredInstallPrompt = e;
      $('installButton').hidden = false;
    });
    $('installButton').addEventListener('click', async () => {
      if (!deferredInstallPrompt) return;
      deferredInstallPrompt.prompt();
      await deferredInstallPrompt.userChoice;
      deferredInstallPrompt = null;
      $('installButton').hidden = true;
    });
  }

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }

  initFilters();
  bindEvents();
  setupKeyboardViewport();
  setupSwipeGesture();
  recordPageView();
  updateCountdown();
  setInterval(updateCountdown, 60_000);
  switchView('home');
})();
