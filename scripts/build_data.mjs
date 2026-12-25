#!/usr/bin/env node
// 哈工大（一校三区联考）2026 秋习概冲刺闪卡 PWA（全书导论+第1–17章版）- 单一数据源构建器
// 严格对齐 60 分官方闭卷期末卷 6 大题型（平时 40 分 + 期末闭卷 60 分，三区联考整本书全覆盖）：
//   single(单选10分) / multi(多选8分) / short(简答一句默写6分) / analysis(辨析三句拆解6分) / essay(论述分条展开15分) / material(材料双问7+8=15分)
// 用法：D:\SnowLuma\node.exe scripts/build_data.mjs

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SHORT_ANSWER_CARDS } from './core_short_answers.mjs';
import { SUBJECTIVE_CARDS } from './core_subjective_material.mjs';
import { MATERIAL_CARDS } from './core_materials.mjs';
import { ANALYSIS_CARDS } from './core_analysis.mjs';
import { REAL_AND_CURATED_OBJECTIVES } from './core_real_objectives.mjs';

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

// 1. 简答题专属卡组（3 分原话精准默写：导论 + 第 1–17 章全书 26 题）
for (const c of SHORT_ANSWER_CARDS) {
  pushCard({ ...c, deck: 'short', optional15to17: false });
}

// 2. 论述题专属卡组（5 分分条展开：剔除已拆入 short 专区的 6 道纯简答题，自动将 10 分制采分权重规整为严格 5 分制）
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
for (const c of SUBJECTIVE_CARDS) {
  if (MOVED_TO_SHORT.has(c.id)) continue;
  pushCard({
    ...c,
    id: c.id.replace(/^S/, 'E'),
    deck: 'essay',
    examWeight: 5,
    rubric: scaleRubricTo5(c.rubric || []),
    optional15to17: false,
  });
}

// 3. 材料分析双问卡组（第1问7分 + 第2问8分 = 15分，全书 10 题）
for (const c of MATERIAL_CARDS) {
  pushCard({ ...c, deck: 'material', optional15to17: false });
}

// 4. 辨析题卡组（3分：三步拆解 + 可选速刷判断，自动标注陷阱类型）
function inferTrapType(card) {
  if (card.isCorrect) return '反直觉正确';
  const s = `${card.statement || ''} ${card.question || ''}`;
  if (/只|仅|唯一|不用|无需|不再|取代|放弃/.test(s)) return '片面极端 / 割裂整体';
  if (/优先.*还是|自然好了|暂缓/.test(s)) return '极端二选一';
  if (/一字之差|等同|就是|没有区别/.test(s)) return '概念偷换 / 混淆边界';
  return '关系割裂 / 以偏概全';
}

for (const c of ANALYSIS_CARDS) {
  pushCard({
    ...c,
    deck: 'analysis',
    trapType: c.trapType || inferTrapType(c),
    steps: [
      { label: '① 定性表态（1分）', text: c.answer.core },
      { label: '② 拆解辩证关系（1分）', text: c.answer.points },
      { label: '③ 统筹正确做法（1分）', text: c.answer.apply },
    ],
    optional15to17: false,
  });
}

// 5. 核心真题单选 & 多选（含 15–17 章补强多选与深区真题单选）
for (const c of REAL_AND_CURATED_OBJECTIVES) {
  const isMulti = Boolean(c.isMulti);
  pushCard({
    ...c,
    deck: isMulti ? 'multi' : 'single',
    examWeight: 1,
    isMulti,
    optional15to17: false,
  });
}

// 6. 并入精选全书（1–17 章）高频单选
let sIdx = 1;
let sCoreAdded = 0;
for (const item of pool.singles) {
  if (!item.optional15to17 && sCoreAdded >= 98) continue;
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
    optional15to17: false,
    examWeight: 1,
    priorityTag: item.optional15to17 ? '15-17章高频' : (promotedMulti ? '多选·原单选勘误' : '高频单选'),
    isMulti: promotedMulti,
    question: item.question,
    options: item.options,
    answer: normAnswer,
    explanation: item.explanation || '',
    source: item.source
  });
  if (ok && !item.optional15to17) sCoreAdded++;
}

// 7. 并入精选 1-14 章高频多选（每章最多 6 题，与真题多选组成 100 题高纯度多选防坑库）
let mIdx = 1;
const multiByChCount = {};
for (const item of pool.multis) {
  const ch = item.chapter;
  multiByChCount[ch] = multiByChCount[ch] || 0;
  if (multiByChCount[ch] >= 6) continue;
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
    optional15to17: false,
    examWeight: 1,
    priorityTag: '多选防坑',
    isMulti: true,
    question: item.question,
    options: item.options,
    answer: normAnswer,
    explanation: item.explanation || '',
    source: item.source
  });
  if (ok) multiByChCount[ch]++;
}

// 8. 严格 SSOT 数据质量断言（含分值求和、无脏编号、无合并 E 项、无单字关键词）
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

// 9. 3 套正宗哈工大本部历年真题原卷（严格对齐官方 60 分闭卷：10单+8多+2辨析+2简答+3论述+1材料双问=60分）
const realPapers = [
  {
    id: 'paper_2026_spring',
    name: '2026春 · 哈工大本部（南岗校区）原卷',
    desc: '10单(10) + 8多(8) + 2辨析(6) + 2简答(6) + 3论述(15) + 1材料双问(7+8) = 60分 · 100%还原',
    singles: ['OR26S01', 'OR26S02', 'OR26S03', 'OR26S04', 'OR26S05', 'OR26S06', 'OR26S07', 'OR26S08', 'OR26S09', 'OR26S10'],
    multis: ['OR26M11', 'OR26M12', 'OR26M13', 'OR26M14', 'OR26M15', 'OR26M16', 'OR26M17', 'OR26M18'],
    analyses: ['A001', 'A002'],
    shorts: ['SH003', 'SH004'],
    essays: ['E010', 'E026', 'E019'],
    materials: ['M001']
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
    materials: ['M002']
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
    materials: ['M003']
  }
];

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

const payload = {
  version: 4,
  scope: '三区联考 · 整本书（导论 + 第 1–17 章）',
  generatedAt: new Date().toISOString(),
  examDate: '2026-12-31T08:30:00+08:00',
  title: '哈工大三区联考 26秋习概冲刺',
  stats: calcStats(allCards),
  realPapers,
  cards: allCards
};

fs.writeFileSync(path.join(dataDir, 'cards.json'), JSON.stringify(payload, null, 2), 'utf8');
fs.writeFileSync(path.join(dataDir, 'cards.js'), `window.XIGAI_DECK = ${JSON.stringify(payload)};\n`, 'utf8');

const report = {
  version: 4,
  scope: payload.scope,
  generatedAt: payload.generatedAt,
  allFullBook: payload.stats,
  ch15to17: calcStats(allCards.filter((c) => /第十[五六七]章/.test(c.chapter))),
  skippedDuplicates: skippedDup,
  realPapersCount: realPapers.length,
  chapters: [...new Set(allCards.map((c) => c.chapter))]
};
fs.writeFileSync(path.join(dataDir, 'parse-report.json'), JSON.stringify(report, null, 2), 'utf8');

console.log('=== Build XIGAI_DECK v4 (Full Book 1-17) OK ===');
console.log(JSON.stringify(report, null, 2));
