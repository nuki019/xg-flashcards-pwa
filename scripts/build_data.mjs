#!/usr/bin/env node
/**
 * 哈工大本部 2026 秋习概冲刺 PWA —— 单一数据源（SSOT）构建脚本
 * 输入：
 *   - scripts/core_subjective_material.mjs
 *   - scripts/core_analysis.mjs
 *   - scripts/core_real_objectives.mjs
 *   - scripts/curated_obj_pool.json
 * 输出：
 *   - data/cards.json
 *   - data/cards.js
 *   - data/parse-report.json
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { TEMPLATE_CARDS, SUBJECTIVE_CARDS, MATERIAL_CARDS } from './core_subjective_material.mjs';
import { ANALYSIS_CARDS } from './core_analysis.mjs';
import { REAL_AND_CURATED_OBJECTIVES } from './core_real_objectives.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const dataDir = path.join(rootDir, 'data');
fs.mkdirSync(dataDir, { recursive: true });

const pool = JSON.parse(fs.readFileSync(path.join(__dirname, 'curated_obj_pool.json'), 'utf8'));

function normQ(q) {
  return String(q || '')
    .replace(/[（）()？?。，、：:；;“”"'\s]/g, '')
    .toLowerCase();
}

const allCards = [];
const seenQ = new Set();
const seenId = new Set();
let skippedDup = 0;

function pushCard(card) {
  const key = `${card.deck}::${normQ(card.question)}`;
  if (seenQ.has(key)) {
    skippedDup++;
    return false;
  }
  if (seenId.has(card.id)) {
    throw new Error(`Duplicate card id: ${card.id}`);
  }
  seenQ.add(key);
  seenId.add(card.id);
  allCards.push(card);
  return true;
}

// 1. 核心手写卡组（最高优先级）
for (const c of TEMPLATE_CARDS) pushCard({ ...c, optional15to17: Boolean(c.optional15to17) });
for (const c of SUBJECTIVE_CARDS) pushCard({ ...c, optional15to17: Boolean(c.optional15to17) });
for (const c of MATERIAL_CARDS) pushCard({ ...c, optional15to17: Boolean(c.optional15to17) });
for (const c of ANALYSIS_CARDS) pushCard({ ...c, optional15to17: Boolean(c.optional15to17) });
for (const c of REAL_AND_CURATED_OBJECTIVES) pushCard({ ...c, optional15to17: Boolean(c.optional15to17) });

// 2. 并入精选 1-14 章高频单选（上限 ~100 题，保持精编高纯度） + 15-17 章预留单选（24 题）
let sIdx = 1;
let sCoreAdded = 0;
for (const item of pool.singles) {
  if (!item.optional15to17 && sCoreAdded >= 98) continue;
  const id = item.optional15to17
    ? `OP15S${String(sIdx++).padStart(2, '0')}`
    : `OS${String(sIdx++).padStart(3, '0')}`;
  const normAnswer = [...new Set(
    (Array.isArray(item.answer) ? item.answer : [item.answer])
      .flatMap((a) => String(a || '').toUpperCase().replace(/[^A-D]/g, '').split(''))
      .filter(Boolean)
  )];
  const promotedMulti = normAnswer.length > 1;
  const ok = pushCard({
    id,
    deck: 'objective',
    chapter: item.chapter,
    optional15to17: Boolean(item.optional15to17),
    examWeight: promotedMulti ? 2 : 1,
    priorityTag: item.optional15to17 ? '15-17预留' : (promotedMulti ? '多选·原单选勘误' : '高频单选'),
    isMulti: promotedMulti,
    question: item.question,
    options: item.options,
    answer: normAnswer,
    explanation: item.explanation || '',
    source: item.source
  });
  if (ok && !item.optional15to17) sCoreAdded++;
}

// 3. 并入精选 1-14 章高频多选（从每章最多取 6 题，共 ~72 题 + 核心真题/补齐多选 = ~100 道高质量多选）
let mIdx = 1;
const multiByChCount = {};
for (const item of pool.multis) {
  const ch = item.chapter;
  multiByChCount[ch] = (multiByChCount[ch] || 0);
  if (multiByChCount[ch] >= 6) continue;
  const id = `OM${String(mIdx++).padStart(3, '0')}`;
  const ok = pushCard({
    id,
    deck: 'objective',
    chapter: item.chapter,
    optional15to17: false,
    examWeight: 2,
    priorityTag: '多选防坑',
    isMulti: true,
    question: item.question,
    options: item.options,
    answer: item.answer,
    explanation: item.explanation || '',
    source: item.source
  });
  if (ok) multiByChCount[ch]++;
}

// 4. 严格数据质量断言
for (const c of allCards) {
  if (!c.question || c.question.length < 5) throw new Error(`Invalid question on ${c.id}`);
  if (c.deck === 'objective') {
    if (!Array.isArray(c.options) || c.options.length !== 4) throw new Error(`Bad options on ${c.id}`);
    if (!Array.isArray(c.answer) || !c.answer.length) throw new Error(`Bad answer on ${c.id}`);
    const optKeys = new Set(c.options.map((o) => o.key));
    for (const k of c.answer) {
      if (!optKeys.has(k)) throw new Error(`Answer key "${k}" not in options on ${c.id}`);
    }
    if (c.isMulti && c.answer.length < 2) throw new Error(`Multi with <2 answers on ${c.id}`);
    if (!c.isMulti && c.answer.length !== 1) throw new Error(`Single with !=1 answer on ${c.id}`);
  } else {
    if (!c.answer || !c.answer.core || !c.answer.points) throw new Error(`Incomplete structured answer on ${c.id}`);
    if (!Array.isArray(c.rubric) || !c.rubric.length) throw new Error(`Missing rubric on ${c.id}`);
  }
  if (c.deck === 'analysis') {
    if (typeof c.isCorrect !== 'boolean') throw new Error(`Missing isCorrect on ${c.id}`);
    if (!Array.isArray(c.reasonOptions) || c.reasonOptions.filter(o => o.correct).length !== 1) {
      throw new Error(`Bad reasonOptions on ${c.id}`);
    }
  }
}

// 5. 定义 3 套正宗本部历年真题原卷（供模考页一键还原开考）
const realPapers = [
  {
    id: 'paper_2026_spring',
    name: '2026春 · 哈工大本部（南岗校区）原卷',
    desc: '10单 + 8多 + 2辨析 + 2简答 + 3论述 + 1材料(2问) · 完整还原',
    singles: ['OR26S01', 'OR26S02', 'OR26S03', 'OR26S04', 'OR26S05', 'OR26S06', 'OR26S07', 'OR26S08', 'OR26S09', 'OR26S10'],
    multis: ['OR26M11', 'OR26M12', 'OR26M13', 'OR26M14', 'OR26M15', 'OR26M16', 'OR26M17', 'OR26M18'],
    analyses: ['A001', 'A002'],
    shorts: ['S004', 'S013'],
    essays: ['S010', 'S026', 'S019'],
    materials: ['M001']
  },
  {
    id: 'paper_2025_fall',
    name: '2025秋 · 哈工大本部原卷（客观高频补齐）',
    desc: '全套真题主观（2辨+2简+3论+丁香人才周材料）+ 精选10单8多',
    singles: [], // 空数组表示模考引擎自动按 1-14 章抽 10 道高频单选补齐客观卷
    multis: [],
    analyses: ['A003', 'A004'],
    shorts: ['S001', 'S002'],
    essays: ['S026', 'S014', 'S007'],
    materials: ['M002']
  },
  {
    id: 'paper_2025_spring',
    name: '2025春 · 哈工大本部原卷（含真题单多选）',
    desc: '8道原卷单选 + 4道原卷多选(补足至10单8多) + 2辨析 + 2简答 + 3论述 + 1材料',
    singles: ['OR25S01', 'OR25S02', 'OR25S03', 'OR25S04', 'OR25S05', 'OR25S06', 'OR25S07', 'OR25S08'],
    multis: ['OR25M01', 'OR26M13', 'OR25M02', 'OR25M03', 'OR25M04'],
    analyses: ['A005', 'A006'],
    shorts: ['S029', 'S013'],
    essays: ['S022', 'S020', 'S027'],
    materials: ['M003']
  }
];

// 校验原卷引用的全部 ID 存在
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
    template: list.filter(c => c.deck === 'template').length,
    subjective: list.filter(c => c.deck === 'subjective').length,
    material: list.filter(c => c.deck === 'material').length,
    analysis: list.filter(c => c.deck === 'analysis').length,
    objective: list.filter(c => c.deck === 'objective').length,
    singleChoice: list.filter(c => c.deck === 'objective' && !c.isMulti).length,
    multiChoice: list.filter(c => c.deck === 'objective' && c.isMulti).length,
  };
}

const coreList = allCards.filter(c => !c.optional15to17);
const optList = allCards.filter(c => c.optional15to17);

const payload = {
  version: 2,
  generatedAt: new Date().toISOString(),
  examDate: '2026-12-31T08:30:00+08:00',
  title: '哈工大 26秋习概冲刺闪卡',
  stats: calcStats(coreList),
  statsAllWith15to17: calcStats(allCards),
  optional15to17Count: optList.length,
  realPapers,
  cards: allCards
};

fs.writeFileSync(path.join(dataDir, 'cards.json'), JSON.stringify(payload, null, 2), 'utf8');
fs.writeFileSync(path.join(dataDir, 'cards.js'), `window.XIGAI_DECK = ${JSON.stringify(payload)};\n`, 'utf8');

const report = {
  generatedAt: payload.generatedAt,
  core1to14: payload.stats,
  optional15to17: calcStats(optList),
  all: payload.statsAllWith15to17,
  skippedDuplicates: skippedDup,
  realPapersCount: realPapers.length,
  chaptersCore: [...new Set(coreList.map(c => c.chapter))]
};
fs.writeFileSync(path.join(dataDir, 'parse-report.json'), JSON.stringify(report, null, 2), 'utf8');

console.log('=== Build XIGAI_DECK OK ===');
console.log(JSON.stringify(report, null, 2));
