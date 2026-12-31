#!/usr/bin/env node
// 哈工大（一校三区联考）习概刷题与闪卡 PWA - 单一数据源构建器（v5）
// 严格对齐 60 分官方闭卷期末卷 6 大题型（平时 40 分 + 期末闭卷 60 分，支持冲刺精简 P0/P1 与全书拓展 P2 双模式）：
//   single(单选10分) / multi(多选8分) / analysis(辨析6分) / short(简答6分) / essay(论述15分) / material(材料双问7+8=15分)
// 用法：D:\SnowLuma\node.exe scripts/build_data.mjs

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SHORT_ANSWER_CARDS } from './core_short_answers.mjs';
import { SUBJECTIVE_CARDS } from './core_subjective_material.mjs';
import { MATERIAL_CARDS } from './core_materials.mjs';
import { ANALYSIS_CARDS } from './core_analysis.mjs';
import { REAL_AND_CURATED_OBJECTIVES } from './core_real_objectives.mjs';
import {
  CHAPTER_BOOST_OBJECTIVES,
  CHAPTER_BOOST_SHORTS,
  CHAPTER_BOOST_ANALYSIS,
  CHAPTER_BOOST_ESSAYS,
} from './core_chapter_boost.mjs';
import {
  FALL_2026_OBJECTIVES,
  FALL_2026_ANALYSES,
  FALL_2026_SHORTS,
  FALL_2026_ESSAYS,
  FALL_2026_MATERIALS,
  HIT_HISTORY_OBJECTIVES,
  HIT_HISTORY_SHORTS,
  HIT_HISTORY_ANALYSES,
} from './core_2026_fall_and_hit.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const dataDir = path.join(rootDir, 'data');
const poolPath = path.join(__dirname, 'curated_obj_pool.json');

fs.mkdirSync(dataDir, { recursive: true });
const pool = JSON.parse(fs.readFileSync(poolPath, 'utf8'));

function normKey(text) {
  return String(text || '')
    .replace(/[\s（）()【】\[\]“”"'‘’，。、；：？！,.?!—\-·:]/g, '')
    .toLowerCase();
}

const allCards = [];
const seenId = new Set();
const seenObjQ = new Set();
let skippedDup = 0;

function pushCard(card) {
  if (seenId.has(card.id)) throw new Error(`Duplicate card id: ${card.id}`);
  if (card.deck === 'single' || card.deck === 'multi') {
    const k = `${card.deck}|${normKey(card.question)}`;
    if (seenObjQ.has(k)) {
      skippedDup++;
      return false;
    }
    seenObjQ.add(k);
  }
  seenId.add(card.id);
  allCards.push(card);
  return true;
}

// 冗余简答黑名单（CHAPTER_BOOST_SHORTS 中与 SH001–SH029 完全重复的 9 道）
const DUPLICATE_BOOST_SHORTS = new Set([
  'SH030', 'SH033', 'SH034', 'SH035', 'SH036', 'SH037', 'SH039', 'SH040', 'SH041',
]);

const BOOST_SHORT_IDS = new Set(CHAPTER_BOOST_SHORTS.map((c) => c.id));
const BOOST_ANALYSIS_IDS = new Set(CHAPTER_BOOST_ANALYSIS.map((c) => c.id));
const BOOST_ESSAY_IDS = new Set(CHAPTER_BOOST_ESSAYS.map((c) => c.id.replace(/^S/, 'E')));
const BOOST_OBJ_IDS = new Set(CHAPTER_BOOST_OBJECTIVES.map((c) => c.id));

// 1. 简答题专属卡组（3 分原话精准默写：26秋真题 + 校史专题 + 核心母题 + 去重后章节补强）
for (const c of [...FALL_2026_SHORTS, ...HIT_HISTORY_SHORTS, ...SHORT_ANSWER_CARDS, ...CHAPTER_BOOST_SHORTS]) {
  if (DUPLICATE_BOOST_SHORTS.has(c.id)) {
    skippedDup++;
    continue;
  }
  pushCard({ ...c, deck: 'short' });
}

// 2. 论述题专属卡组（5 分分条展开）
function scaleRubricTo5(rubric) {
  const sum = rubric.reduce((s, r) => s + Number(r.weight || 0), 0);
  if (Math.abs(sum - 5) < 1e-6) return rubric;
  const scaled = rubric.map((r) => ({
    ...r,
    weight: Math.max(0.5, Math.round((Number(r.weight || 0) * (5 / sum)) * 2) / 2),
  }));
  const curSum = scaled.reduce((s, r) => s + r.weight, 0);
  const diff = Math.round((5 - curSum) * 2) / 2;
  if (Math.abs(diff) >= 0.5 && scaled.length) {
    scaled[scaled.length - 1].weight = Math.max(0.5, Math.round((scaled[scaled.length - 1].weight + diff) * 2) / 2);
  }
  return scaled;
}

const MOVED_TO_SHORT = new Set(['S001', 'S002', 'S004', 'S013', 'S029', 'S030']);
for (const c of [...FALL_2026_ESSAYS, ...SUBJECTIVE_CARDS, ...CHAPTER_BOOST_ESSAYS]) {
  if (MOVED_TO_SHORT.has(c.id)) continue;
  pushCard({
    ...c,
    id: c.id.replace(/^S/, 'E'),
    deck: 'essay',
    examWeight: 5,
    rubric: scaleRubricTo5(c.rubric || []),
  });
}

// 3. 材料分析双问卡组（第1问7分 + 第2问8分 = 15分）
for (const c of [...FALL_2026_MATERIALS, ...MATERIAL_CARDS]) {
  pushCard({ ...c, deck: 'material' });
}

// 4. 辨析题卡组（3分：三步拆解 + 可选速刷判断）
function inferTrapType(card) {
  if (card.isCorrect) return '反直觉正确';
  const s = `${card.statement || ''} ${card.question || ''}`;
  if (/只|仅|唯一|不用|无需|不再|取代|放弃/.test(s)) return '片面极端 / 割裂整体';
  if (/优先.*还是|自然好了|暂缓/.test(s)) return '极端二选一';
  if (/一字之差|等同|就是|没有区别/.test(s)) return '概念偷换 / 混淆边界';
  return '关系割裂 / 以偏概全';
}

for (const c of [...FALL_2026_ANALYSES, ...HIT_HISTORY_ANALYSES, ...ANALYSIS_CARDS, ...CHAPTER_BOOST_ANALYSIS]) {
  const cardCopy = { ...c, answer: { ...(c.answer || {}) }, rubric: (c.rubric || []).map((r) => ({ ...r })) };
  // 修复 A020 原 apply 字段误填课堂注释的问题，并补齐唯物史观/正确党史观采分点
  if (cardCopy.id === 'A020') {
    cardCopy.answer.apply = '必须坚持**唯物史观和正确党史观**，贯通认识改革开放前后两个历史时期，不断坚定**“四个自信”**。';
    cardCopy.rubric = [
      { point: '明确判断错误（违背“两个不能否定”）', weight: 1, keywords: ['错误', '片面', '两个不能否定'] },
      { point: '两个时期本质上都是党领导人民进行社会主义建设的实践探索，前后承接', weight: 1, keywords: ['实践探索', '基础', '不能用改革开放后', '否定改革开放前'] },
      { point: '坚持唯物史观和正确党史观，坚定“四个自信”', weight: 1, keywords: ['唯物史观', '正确党史观', '四个自信'] },
    ];
  }
  pushCard({
    ...cardCopy,
    deck: 'analysis',
    trapType: cardCopy.trapType || inferTrapType(cardCopy),
    steps: [
      { label: '① 定性表态（1分）', text: cardCopy.answer.core },
      { label: '② 拆解辩证关系（1分）', text: cardCopy.answer.points },
      { label: '③ 统筹正确做法（1分）', text: cardCopy.answer.apply },
    ],
  });
}

// 5. 核心真题单选 & 多选（26秋联考优先入库，随后校史专题、历年真题、薄弱章补强）
for (const c of [
  ...FALL_2026_OBJECTIVES,
  ...HIT_HISTORY_OBJECTIVES,
  ...REAL_AND_CURATED_OBJECTIVES,
  ...CHAPTER_BOOST_OBJECTIVES,
]) {
  const isMulti = Boolean(c.isMulti);
  pushCard({
    ...c,
    deck: isMulti ? 'multi' : 'single',
    examWeight: 1,
    isMulti,
  });
}

// 6. 并入精选全书高频单选
let sIdx = 1;
const poolSingleIds = new Set();
for (const item of pool.singles) {
  const id = item.optional15to17
    ? `OS15_${String(sIdx++).padStart(2, '0')}`
    : `OS${String(sIdx++).padStart(3, '0')}`;
  const normAnswer = [...new Set(
    (Array.isArray(item.answer) ? item.answer : [item.answer])
      .flatMap((a) => String(a || '').toUpperCase().replace(/[^A-D]/g, '').split(''))
      .filter(Boolean)
  )];
  const promotedMulti = normAnswer.length > 1;
  const ok = pushCard({
    id,
    deck: promotedMulti ? 'multi' : 'single',
    chapter: item.chapter,
    examWeight: 1,
    priorityTag: item.optional15to17 ? '15-17章高频' : (promotedMulti ? '多选·原单选勘误' : '高频单选'),
    isMulti: promotedMulti,
    question: item.question,
    options: item.options,
    answer: normAnswer,
    explanation: item.explanation || '',
    source: item.source,
  });
  if (ok) poolSingleIds.add(id);
}

// 7. 并入精选全书高频多选
let mIdx = 1;
const poolMultiIds = new Set();
for (const item of pool.multis) {
  const id = `OM${String(mIdx++).padStart(3, '0')}`;
  const normAnswer = [...new Set(
    (Array.isArray(item.answer) ? item.answer : [item.answer])
      .flatMap((a) => String(a || '').toUpperCase().replace(/[^A-D]/g, '').split(''))
      .filter(Boolean)
  )];
  const ok = pushCard({
    id,
    deck: 'multi',
    chapter: item.chapter,
    examWeight: 1,
    priorityTag: '多选防坑',
    isMulti: true,
    question: item.question,
    options: item.options,
    answer: normAnswer,
    explanation: item.explanation || '',
    source: item.source,
  });
  if (ok) poolMultiIds.add(id);
}

// 8. 重点题目补丁（按 2026 秋真题核验补齐采分点关键词与结构层次 + 校史专题标定）
const HIT_HISTORY_IDS = new Set([
  'OR26FM18', 'OR26M17', 'M002', 'HIT01', 'HIT02', 'HIT03', 'HIT04', 'HIT05',
]);

for (const c of allCards) {
  if (HIT_HISTORY_IDS.has(c.id)) {
    c.topicTag = 'hit_history';
  }
  if (c.id === 'E043') {
    c.answer.core = '坚持把马克思主义基本原理同**中国具体实际**相结合、同**中华优秀传统文化**相结合，是开辟和发展中国特色社会主义的必由之路，也是我们取得成功的**最大法宝**。';
    c.rubric = [
      { point: '“两个结合”内涵与“最大法宝”定位', weight: 1.5, keywords: ['中国具体实际', '中华优秀传统文化', '两个结合', '最大法宝'] },
      { point: '结合中国实际形成中国式现代化等原创理论成果', weight: 1.5, keywords: ['时代课题', '中国式现代化', '具体实际'] },
      { point: '结合优秀传统文化巩固文化主体性、实现又一次思想解放', weight: 1.5, keywords: ['魂脉', '根脉', '思想解放', '文化主体性', '契合'] },
      { point: '归结历史地位（当代/21世纪马克思主义、时代精华、新飞跃）', weight: 0.5, keywords: ['二十一世纪马克思主义', '时代精华', '新的飞跃'] },
    ];
  }
  if (c.id === 'E014') {
    c.answer.core = '必须从**根本宗旨、问题导向、忧患意识**出发，**完整、准确、全面**贯彻**创新、协调、绿色、开放、共享**的新发展理念，五者是相互联系、相互贯通的有机整体。';
    c.rubric = [
      { point: '准确写出创新、协调、绿色、开放、共享及各自解决的问题', weight: 2.5, keywords: ['创新', '协调', '绿色', '开放', '共享', '动力', '不平衡', '公平正义'] },
      { point: '阐明五者是有机整体，须从根本宗旨、问题导向、忧患意识完整准确全面贯彻', weight: 1, keywords: ['整体', '根本宗旨', '问题导向', '忧患意识', '完整', '准确', '全面'] },
      { point: '任选两方面讲清相辅相成如何推进中国式现代化', weight: 1.5, keywords: ['相辅相成', '相互促进', '中国式现代化', '转型'] },
    ];
  }
  if (c.id === 'E026') {
    c.mnemonic = '三层次：思想观念（两山理念）+ 国内实践（绿色转型/山水林田湖草沙系统治理/双碳/最严格法治）+ 国际视野（全球环境治理/清洁美丽世界）';
    c.answer.points = '1. **思想观念层次**：牢固树立和践行**绿水青山就是金山银山**理念，坚持**人与自然和谐共生**，推动生产方式、生活方式与思维方式深刻变革。\n2. **国内实践层次**：①加快发展方式绿色转型，推动产业、能源、交通结构优化，持续打好**蓝天、碧水、净土保卫战**，积极稳妥推进**2030 碳达峰、2060 碳中和**；②坚持**山水林田湖草沙一体化保护和系统治理**；③用**最严格制度、最严密法治**保护生态环境，严守生态保护红线。\n3. **国际视野层次**：秉持人类命运共同体理念，积极参与并引领**全球环境治理**，共建绿色“一带一路”，共建**清洁美丽世界**。';
    c.rubric = [
      { point: '思想观念层次：绿水青山就是金山银山与人与自然和谐共生理念', weight: 1, keywords: ['绿水青山', '金山银山', '和谐共生', '思想观念'] },
      { point: '国内实践层次：发展方式绿色转型、污染防治与双碳目标', weight: 1.5, keywords: ['绿色转型', '生活方式', '碳达峰', '碳中和', '污染防治'] },
      { point: '国内实践层次：山水林田湖草沙系统治理 + 最严格制度最严密法治', weight: 1.5, keywords: ['山水林田湖草沙', '系统治理', '最严格制度', '最严密法治'] },
      { point: '国际视野层次：引领全球环境治理、共建绿色“一带一路”与清洁美丽世界', weight: 1, keywords: ['全球环境治理', '一带一路', '清洁美丽世界', '国际视野'] },
    ];
  }
}

// 9. 4 套哈工大历年真题原卷（严格对齐官方 60 分闭卷：10单+8多+2辨析+2简答+3论述+1材料双问=60分）
const realPapers = [
  {
    id: 'paper_2026_fall',
    name: '2026秋 · 一校三区联考原卷',
    desc: '10单(10) + 8多(8) + 2辨析(6) + 2简答(6) + 3论述(15) + 1材料双问(7+8) = 60分',
    singles: ['OR26FS01', 'OR26FS02', 'OR26FS03', 'OR26FS04', 'OR26FS05', 'OR26FS06', 'OR26FS07', 'OR26FS08', 'OR26FS09', 'OR26FS10'],
    multis: ['OR26FM11', 'OR26FM12', 'OR26FM13', 'OR26FM14', 'OR26FM15', 'OR26FM16', 'OR26FM17', 'OR26FM18'],
    analyses: ['A044', 'A045'],
    shorts: ['SH044', 'SH045'],
    essays: ['E049', 'E050', 'E051'],
    materials: ['M013'],
  },
  {
    id: 'paper_2026_spring',
    name: '2026春 · 哈工大本部（南岗校区）原卷',
    desc: '10单(10) + 8多(8) + 2辨析(6) + 2简答(6) + 3论述(15) + 1材料双问(7+8) = 60分',
    singles: ['OR26S01', 'OR26S02', 'OR26S03', 'OR26S04', 'OR26S05', 'OR26S06', 'OR26S07', 'OR26S08', 'OR26S09', 'OR26S10'],
    multis: ['OR26M11', 'OR26M12', 'OR26M13', 'OR26M14', 'OR26M15', 'OR26M16', 'OR26M17', 'OR26M18'],
    analyses: ['A001', 'A002'],
    shorts: ['SH003', 'SH004'],
    essays: ['E010', 'E026', 'E019'],
    materials: ['M001'],
  },
  {
    id: 'paper_2025_fall',
    name: '2025秋 · 哈工大本部原卷（客观高频补齐）',
    desc: '全套真题主观（2辨+2简+3论+哈尔滨丁香人才周/哈工大材料双问）+ 精选10单8多',
    singles: [],
    multis: [],
    analyses: ['A003', 'A004'],
    shorts: ['SH001', 'SH002'],
    essays: ['E026', 'E014', 'E007'],
    materials: ['M002'],
  },
  {
    id: 'paper_2025_spring',
    name: '2025春 · 哈工大本部原卷（含真题单多选）',
    desc: '8道原卷单选 + 5道原卷多选(补足至10单8多) + 2辨析 + 2简答 + 3论述 + 1材料双问',
    singles: ['OR25S01', 'OR25S02', 'OR25S03', 'OR25S04', 'OR25S05', 'OR25S06', 'OR25S07', 'OR25S08'],
    multis: ['OR25M01', 'OR26M13', 'OR25M02', 'OR25M03', 'OR25M04'],
    analyses: ['A005', 'A006'],
    shorts: ['SH006', 'SH004'],
    essays: ['E022', 'E020', 'E027'],
    materials: ['M003'],
  },
];

// 10. 考频分级（P0/P1/P2）、复考年份徽章（examYears/repeatCount）与主观题骨架（skeleton）
const realPaperCardIds = new Set();
for (const p of realPapers) {
  for (const field of ['singles', 'multis', 'analyses', 'shorts', 'essays', 'materials']) {
    for (const cid of p[field]) realPaperCardIds.add(cid);
  }
}

const KNOWN_EXAM_YEARS = {
  SH001: ['25秋', '26秋'],
  SH002: ['24秋', '25秋', '26秋'],
  SH003: ['25春', '26春', '26秋'],
  SH004: ['25春', '26春', '26秋'],
  SH006: ['25春', '25秋', '26春', '26秋'],
  SH011: ['25春', '25秋', '26春', '26秋'],
  E007: ['25春', '25秋', '26春', '26秋'],
  E010: ['25秋', '26春', '26秋'],
  E014: ['25秋', '26春', '26秋'],
  E026: ['25秋', '26春', '26秋'],
  E043: ['24秋', '25秋', '26秋'],
  A001: ['25秋', '26春', '26秋'],
  A003: ['25春', '25秋', '26春', '26秋'],
  OR26S03: ['25春', '26春', '26秋'],
  OR26M13: ['25春', '26春', '26秋'],
  OR26M14: ['25春', '25秋', '26春', '26秋'],
  OR26M16: ['26春', '26秋'],
  OR26M18: ['26春', '26秋'],
};

function extractExamYears(card) {
  const set = new Set(card.examYears || KNOWN_EXAM_YEARS[card.id] || []);
  const text = `${card.priorityTag || ''} ${card.source || ''}`;
  const matches = text.match(/(?:20)?(2[456][春秋])/g) || [];
  for (const m of matches) {
    const shortY = m.replace(/^20/, '');
    // 跳过“26秋热点/仿真/提纲”这类非真题标注
    if (shortY === '26秋' && !/26秋联考真题|2026秋一校三区联考/.test(text) && !(card.examYears || KNOWN_EXAM_YEARS[card.id] || []).includes('26秋')) {
      continue;
    }
    set.add(shortY);
  }
  const order = ['24秋', '25春', '25秋', '26春', '26秋'];
  return [...set].sort((a, b) => order.indexOf(a) - order.indexOf(b));
}

function buildSkeleton(rubric) {
  return (rubric || []).map((r) => ({
    weight: Number(r.weight || 1),
    text: String(r.point || '').trim(),
  }));
}

// 统计已有 P0 真题的章节，冲刺池只对缺少真题客观题的章节补 1 道高频题，避免同章重复刷题
const realSingleByCh = {};
const realMultiByCh = {};
for (const c of allCards) {
  const years = extractExamYears(c);
  const isReal = realPaperCardIds.has(c.id) || /^ORSZ/.test(c.id) || years.length >= 1;
  if (isReal && c.deck === 'single') realSingleByCh[c.chapter] = (realSingleByCh[c.chapter] || 0) + 1;
  if (isReal && c.deck === 'multi') realMultiByCh[c.chapter] = (realMultiByCh[c.chapter] || 0) + 1;
}

const p1PoolSingleByCh = {};
const p1PoolMultiByCh = {};

// 精选冲刺期必背非真题主干母题 ID（保证每类主观题精炼在 20~24 题左右）
const SPRINT_CORE_SHORTS = new Set([
  'SH007', 'SH008', 'SH009', 'SH010', 'SH011', 'SH012', 'SH013', 'SH014',
  'SH015', 'SH016', 'SH017', 'SH018', 'SH019', 'SH020', 'SH021', 'SH022',
  'SH023', 'SH027', 'SH028', 'SH029',
]);
const SPRINT_CORE_ANALYSES = new Set([
  'A007', 'A008', 'A009', 'A010', 'A011', 'A012', 'A013', 'A014',
  'A015', 'A016', 'A017', 'A018', 'A019', 'A020',
]);
const SPRINT_CORE_ESSAYS = new Set([
  'E003', 'E006', 'E008', 'E009', 'E011', 'E015', 'E017', 'E021',
  'E028', 'E038', 'E039', 'E040',
]);

for (const c of allCards) {
  const years = extractExamYears(c);
  if (years.length) {
    c.examYears = years;
    c.repeatCount = years.length;
  } else {
    c.repeatCount = 0;
  }

  // 主观题骨架生成
  if (c.deck === 'short' || c.deck === 'analysis' || c.deck === 'essay') {
    c.skeleton = buildSkeleton(c.rubric);
  } else if (c.deck === 'material') {
    c.subQuestions = c.subQuestions.map((sq) => ({
      ...sq,
      skeleton: buildSkeleton(sq.rubric),
    }));
  }

  // 分配 tier: P0 / P1 / P2
  const isReal = realPaperCardIds.has(c.id) || /^ORSZ/.test(c.id) || years.length >= 1;
  const isHit = c.topicTag === 'hit_history';
  const isBoost = BOOST_SHORT_IDS.has(c.id) || BOOST_ANALYSIS_IDS.has(c.id) || BOOST_ESSAY_IDS.has(c.id) || BOOST_OBJ_IDS.has(c.id);

  if (isReal || isHit) {
    c.tier = 'P0';
  } else if (c.deck === 'short') {
    c.tier = SPRINT_CORE_SHORTS.has(c.id) ? 'P1' : 'P2';
  } else if (c.deck === 'analysis') {
    c.tier = SPRINT_CORE_ANALYSES.has(c.id) ? 'P1' : 'P2';
  } else if (c.deck === 'essay') {
    c.tier = SPRINT_CORE_ESSAYS.has(c.id) ? 'P1' : 'P2';
  } else if (c.deck === 'material') {
    c.tier = ['M004', 'M005', 'M006', 'M007'].includes(c.id) ? 'P1' : 'P2';
  } else if (poolSingleIds.has(c.id)) {
    const need = (realSingleByCh[c.chapter] || 0) === 0 ? 2 : 0;
    const cnt = p1PoolSingleByCh[c.chapter] || 0;
    if (cnt < need) {
      c.tier = 'P1';
      p1PoolSingleByCh[c.chapter] = cnt + 1;
    } else {
      c.tier = 'P2';
    }
  } else if (poolMultiIds.has(c.id)) {
    const need = (realMultiByCh[c.chapter] || 0) === 0 ? 1 : 0;
    const cnt = p1PoolMultiByCh[c.chapter] || 0;
    if (cnt < need) {
      c.tier = 'P1';
      p1PoolMultiByCh[c.chapter] = cnt + 1;
    } else {
      c.tier = 'P2';
    }
  } else if (isBoost) {
    c.tier = 'P2';
  } else {
    // 剩余核心精选客观题（大直街青年、新质生产力专题、14章核心等）
    c.tier = 'P1';
  }
}

// 11. 严格 SSOT 数据质量断言
function assertRubricSum(rubric, expected, label) {
  const sum = Math.round(rubric.reduce((s, r) => s + Number(r.weight || 0), 0) * 10) / 10;
  if (Math.abs(sum - expected) > 1e-6) {
    throw new Error(`Rubric weight sum=${sum} != ${expected} on ${label}`);
  }
  for (const r of rubric) {
    for (const kw of (r.keywords || [])) {
      if (String(kw).trim().length < 2) {
        throw new Error(`Single-char keyword "${kw}" on ${label}`);
      }
    }
  }
}

for (const c of allCards) {
  if (!c.question || c.question.length < 5) throw new Error(`Invalid question on ${c.id}`);
  if (/^E\d+\.?\s*/.test(c.question)) throw new Error(`Dirty E-prefix in question on ${c.id}: ${c.question}`);
  if (!['P0', 'P1', 'P2'].includes(c.tier)) throw new Error(`Invalid tier on ${c.id}`);

  if (c.deck === 'single' || c.deck === 'multi') {
    if (!Array.isArray(c.options) || c.options.length !== 4) throw new Error(`Bad options on ${c.id}`);
    for (const o of c.options) {
      if (/\sE\.?\s|\sE\.[^\s]/.test(o.text)) throw new Error(`Merged E-option in ${c.id} ${o.key}: ${o.text}`);
    }
    if (!Array.isArray(c.answer) || !c.answer.length) throw new Error(`Bad answer on ${c.id}`);
    const optKeys = new Set(c.options.map((o) => o.key));
    for (const k of c.answer) {
      if (!optKeys.has(k)) throw new Error(`Answer key "${k}" not in options on ${c.id}`);
    }
    if (c.deck === 'multi' && c.answer.length < 2) throw new Error(`Multi with <2 answers on ${c.id}`);
    if (c.deck === 'single' && c.answer.length !== 1) throw new Error(`Single with !=1 answer on ${c.id}`);
  } else if (c.deck === 'short') {
    if (!c.verbatim || !Array.isArray(c.rubric) || !c.rubric.length) throw new Error(`Bad short card ${c.id}`);
    assertRubricSum(c.rubric, 3, c.id);
  } else if (c.deck === 'material') {
    if (!c.material || !Array.isArray(c.subQuestions) || c.subQuestions.length !== 2) {
      throw new Error(`Material card ${c.id} must have 2 subQuestions`);
    }
    const subSum = c.subQuestions.reduce((s, q) => s + Number(q.maxScore || 0), 0);
    if (subSum !== 15) throw new Error(`Material card ${c.id} subQuestions sum=${subSum} (expected 15)`);
    for (const sq of c.subQuestions) {
      if (!sq.question || !sq.answer || !Array.isArray(sq.rubric) || !sq.rubric.length) {
        throw new Error(`Incomplete subQuestion on ${c.id}`);
      }
      assertRubricSum(sq.rubric, sq.maxScore, `${c.id}:${sq.label}`);
    }
  } else if (c.deck === 'analysis') {
    if (typeof c.isCorrect !== 'boolean') throw new Error(`Missing isCorrect on ${c.id}`);
    if (!Array.isArray(c.steps) || c.steps.length !== 3) throw new Error(`Bad steps on ${c.id}`);
    if (!Array.isArray(c.reasonOptions) || c.reasonOptions.filter((o) => o.correct).length !== 1) {
      throw new Error(`Bad reasonOptions on ${c.id}`);
    }
    assertRubricSum(c.rubric, 3, c.id);
  } else if (c.deck === 'essay') {
    if (!c.answer || !c.answer.core || !c.answer.points) throw new Error(`Incomplete essay ${c.id}`);
    if (!Array.isArray(c.rubric) || !c.rubric.length) throw new Error(`Missing rubric on ${c.id}`);
    assertRubricSum(c.rubric, 5, c.id);
  } else {
    throw new Error(`Unknown deck "${c.deck}" on ${c.id}`);
  }
}

for (const p of realPapers) {
  for (const field of ['singles', 'multis', 'analyses', 'shorts', 'essays', 'materials']) {
    for (const cid of p[field]) {
      if (!seenId.has(cid)) throw new Error(`Paper ${p.id} references missing card id: ${cid}`);
    }
  }
}

function calcStats(list) {
  return {
    total: list.length,
    single: list.filter((c) => c.deck === 'single').length,
    multi: list.filter((c) => c.deck === 'multi').length,
    short: list.filter((c) => c.deck === 'short').length,
    analysis: list.filter((c) => c.deck === 'analysis').length,
    essay: list.filter((c) => c.deck === 'essay').length,
    material: list.filter((c) => c.deck === 'material').length,
  };
}

const sprintCards = allCards.filter((c) => c.tier === 'P0' || c.tier === 'P1');
const hitCards = allCards.filter((c) => c.topicTag === 'hit_history');

const payload = {
  version: 5,
  scope: '三区联考 · 60分闭卷（冲刺精简 / 全书拓展双模式）',
  generatedAt: new Date().toISOString(),
  title: '哈工大三区联考 · 习概刷题台',
  stats: calcStats(allCards),
  sprintStats: calcStats(sprintCards),
  hitHistoryCount: hitCards.length,
  realPapers,
  cards: allCards,
};

fs.writeFileSync(path.join(dataDir, 'cards.json'), JSON.stringify(payload, null, 2), 'utf8');
fs.writeFileSync(path.join(dataDir, 'cards.js'), `window.XIGAI_DECK = ${JSON.stringify(payload)};\n`, 'utf8');

const report = {
  version: 5,
  scope: payload.scope,
  generatedAt: payload.generatedAt,
  allFullBook: payload.stats,
  sprintPool: payload.sprintStats,
  byTier: {
    P0: allCards.filter((c) => c.tier === 'P0').length,
    P1: allCards.filter((c) => c.tier === 'P1').length,
    P2: allCards.filter((c) => c.tier === 'P2').length,
  },
  hitHistoryCount: hitCards.length,
  skippedDuplicates: skippedDup,
  realPapersCount: realPapers.length,
  chapters: [...new Set(allCards.map((c) => c.chapter))],
};
fs.writeFileSync(path.join(dataDir, 'parse-report.json'), JSON.stringify(report, null, 2), 'utf8');

console.log('=== Build XIGAI_DECK v5 (Sprint P0/P1 + Full P2 + 26Fall + HIT History) OK ===');
console.log(JSON.stringify(report, null, 2));
