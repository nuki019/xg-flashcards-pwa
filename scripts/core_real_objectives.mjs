// 哈工大本部 2026 秋习概：核心客观题源
// 1) 2026春南岗校区真题 10单 + 8多（完整还原，标注原卷空缺补全处）
// 2) 2025春本部真题 9单 + 5多
// 3) 新质生产力专题 6题（单+多）
// 4) 第1、3、7章精选多选 12题（补齐章节题库未覆盖的三章多选）

export const REAL_AND_CURATED_OBJECTIVES = [
  // ==================== 2026 春南岗校区真题（10 单选 + 8 多选） ====================
  {
    id: 'OR26S01',
    deck: 'objective',
    chapter: '导论 习思想总论',
    examWeight: 1,
    priorityTag: '26春南岗真题',
    isMulti: false,
    paperTag: '2026春',
    question: '习近平新时代中国特色社会主义思想开辟了马克思主义（ ）新境界。',
    options: [
      { key: 'A', text: '中国化时代化国际化' },
      { key: 'B', text: '中国化时代化' },
      { key: 'C', text: '时代化国际化' },
      { key: 'D', text: '中国化国际化' }
    ],
    answer: ['B'],
    explanation: '2026春南岗单选1原题。二十大及教材导论标准提法为“不断谱写马克思主义中国化时代化新篇章 / 开辟马克思主义中国化时代化新境界”，不含“国际化”。',
    source: '本部历年真题'
  },
  {
    id: 'OR26S02',
    deck: 'objective',
    chapter: '第一章 新时代中国特色社会主义',
    examWeight: 1,
    priorityTag: '26春南岗真题',
    isMulti: false,
    paperTag: '2026春',
    question: '一个国家实行什么主义，关键要看这个主义（ ）。',
    options: [
      { key: 'A', text: '是否来自本土' },
      { key: 'B', text: '能否解决这个国家面临的历史性课题' },
      { key: 'C', text: '能否带来短期利益' },
      { key: 'D', text: '是否进行过实践' }
    ],
    answer: ['B'],
    explanation: '2026春南岗单选2原题。教材第一章原话：一个国家实行什么样的主义，关键要看这个主义能否解决这个国家面临的历史性课题。',
    source: '本部历年真题'
  },
  {
    id: 'OR26S03',
    deck: 'objective',
    chapter: '第三章 坚持党的全面领导',
    examWeight: 1,
    priorityTag: '26春南岗真题',
    isMulti: false,
    paperTag: '2026春',
    question: '（ ）是中国特色社会主义最本质的特征。',
    options: [
      { key: 'A', text: '以经济建设为中心' },
      { key: 'B', text: '以人为本' },
      { key: 'C', text: '共同富裕' },
      { key: 'D', text: '中国共产党领导' }
    ],
    answer: ['D'],
    explanation: '2026春南岗单选3原题（C项按规范补全）。中国共产党领导是中国特色社会主义最本质的特征，是中国特色社会主义制度的最大优势。',
    source: '本部历年真题'
  },
  {
    id: 'OR26S04',
    deck: 'objective',
    chapter: '第四章 坚持以人民为中心',
    examWeight: 1,
    priorityTag: '26春南岗真题',
    isMulti: false,
    paperTag: '2026春',
    question: '（ ）是最大的政治，决定事业兴衰成败。',
    options: [
      { key: 'A', text: '民心' },
      { key: 'B', text: '民生' },
      { key: 'C', text: '民主' },
      { key: 'D', text: '人民' }
    ],
    answer: ['A'],
    explanation: '2026春南岗单选4原题。教材第四章P76明确金句：“民心是最大的政治，决定事业兴衰成败。”注意区分“民心”与“民生/民主/人民”。',
    source: '本部历年真题'
  },
  {
    id: 'OR26S05',
    deck: 'objective',
    chapter: '第二章 中国式现代化',
    examWeight: 1,
    priorityTag: '26春南岗真题',
    isMulti: false,
    paperTag: '2026春',
    question: '现代化的最终目标是（ ）。',
    options: [
      { key: 'A', text: '人的自由而全面发展' },
      { key: 'B', text: '中华民族伟大复兴' },
      { key: 'C', text: '实现共产主义' },
      { key: 'D', text: '物质文明与精神文明相协调' }
    ],
    answer: ['A'],
    explanation: '2026春南岗单选5原题。现代化的本质是人的现代化，现代化的最终目标是实现人自由而全面的发展。',
    source: '本部历年真题'
  },
  {
    id: 'OR26S06',
    deck: 'objective',
    chapter: '第七章 教育科技人才战略',
    examWeight: 1,
    priorityTag: '26春南岗真题',
    isMulti: false,
    paperTag: '2026春',
    question: '（ ）是民族振兴、社会进步的基石。',
    options: [
      { key: 'A', text: '教育' },
      { key: 'B', text: '科技' },
      { key: 'C', text: '人才' },
      { key: 'D', text: '创新' }
    ],
    answer: ['A'],
    explanation: '2026春南岗单选6原题（D项按规范补全）。教育是民族振兴、社会进步的基石，是功在当代、利在千秋的德政工程。',
    source: '本部历年真题'
  },
  {
    id: 'OR26S07',
    deck: 'objective',
    chapter: '第五章 全面深化改革开放',
    examWeight: 1,
    priorityTag: '26春南岗真题',
    isMulti: false,
    paperTag: '2026春',
    question: '要破解发展面临的各种难题，推动经济社会持续健康发展，必须坚持（ ）。',
    options: [
      { key: 'A', text: '全面深化改革' },
      { key: 'B', text: '全面依法治国' },
      { key: 'C', text: '全面建设社会主义现代化国家' },
      { key: 'D', text: '全面从严治党' }
    ],
    answer: ['A'],
    explanation: '2026春南岗单选7原题。改革是动力，破解发展难题、化解来自各方面的风险挑战，必须坚持全面深化改革。',
    source: '本部历年真题'
  },
  {
    id: 'OR26S08',
    deck: 'objective',
    chapter: '第十章 建设社会主义文化强国',
    examWeight: 1,
    priorityTag: '26春南岗真题',
    isMulti: false,
    paperTag: '2026春',
    question: '下列关于发展中国特色社会主义先进文化的说法，错误的是（ ）。',
    options: [
      { key: 'A', text: '坚持马克思主义在意识形态领域指导地位的根本制度' },
      { key: 'B', text: '坚持举旗帜、聚民心、育新人、兴文化、展形象' },
      { key: 'C', text: '以人民为中心，发展市场经济' },
      { key: 'D', text: '坚持为人民服务、为社会主义服务的方向' }
    ],
    answer: ['C'],
    explanation: '2026春南岗单选8原题（A/D按规范补全）。发展先进文化应坚持把社会效益放在首位、社会效益和经济效益相统一，而不是“发展市场经济”或唯经济效益论。',
    source: '本部历年真题'
  },
  {
    id: 'OR26S09',
    deck: 'objective',
    chapter: '第十二章 建设社会主义生态文明',
    examWeight: 1,
    priorityTag: '26春南岗真题',
    isMulti: false,
    paperTag: '2026春',
    question: '保护生态环境必须依靠最严格的制度和最（ ）的法治。',
    options: [
      { key: 'A', text: '健全' },
      { key: 'B', text: '规范' },
      { key: 'C', text: '严密' },
      { key: 'D', text: '以上全对' }
    ],
    answer: ['C'],
    explanation: '2026春南岗单选9原题。教材第十二章固定原话：“用最严格制度最严密法治保护生态环境。”',
    source: '本部历年真题'
  },
  {
    id: 'OR26S10',
    deck: 'objective',
    chapter: '第十三章 维护和塑造国家安全',
    examWeight: 1,
    priorityTag: '26春南岗真题',
    isMulti: false,
    paperTag: '2026春',
    question: '（ ）与人民群众切身利益关系最密切，是人民群众安全感的晴雨表，社会安定的风向标。',
    options: [
      { key: 'A', text: '经济安全' },
      { key: 'B', text: '军事安全' },
      { key: 'C', text: '政治安全' },
      { key: 'D', text: '社会安全' }
    ],
    answer: ['D'],
    explanation: '2026春南岗单选10原题。社会安全与人民群众切身利益关系最密切，是人民群众安全感的晴雨表、社会安定的风向标。',
    source: '本部历年真题'
  },
  {
    id: 'OR26M11',
    deck: 'objective',
    chapter: '第十一章 保障和改善民生',
    examWeight: 2,
    priorityTag: '26春南岗真题',
    isMulti: true,
    paperTag: '2026春',
    question: '新时代增进民生福祉、提高人民生活品质的重点举措包括（ ）。',
    options: [
      { key: 'A', text: '完善分配制度' },
      { key: 'B', text: '实施就业优先战略' },
      { key: 'C', text: '健全社会保障体系' },
      { key: 'D', text: '推进健康中国建设' }
    ],
    answer: ['A', 'B', 'C', 'D'],
    explanation: '2026春南岗多选11原题。教材第十一章第二节四条小标题一字不差，全选 ABCD。',
    source: '本部历年真题'
  },
  {
    id: 'OR26M12',
    deck: 'objective',
    chapter: '第十章 建设社会主义文化强国',
    examWeight: 2,
    priorityTag: '26春南岗真题',
    isMulti: true,
    paperTag: '2026春',
    question: '结合当下“拼豆/国潮文创”走红与文化自信现象，以下关于坚定文化自信的说法正确的是（ ）。',
    options: [
      { key: 'A', text: '坚定文化自信就要盲目排外、拒绝一切外来文化' },
      { key: 'B', text: '推动中华优秀传统文化创造性转化、创新性发展' },
      { key: 'C', text: '贴近青年大众审美，增强中华文化生命力和影响力' },
      { key: 'D', text: '坚持以我为主、为我所用，推进文明交流互鉴' }
    ],
    answer: ['B', 'C', 'D'],
    explanation: '2026春南岗多选12还原题（原卷核心排除项为“盲目排外”）。坚定文化自信绝非盲目排外，而是开放包容、推动双创。',
    source: '本部历年真题'
  },
  {
    id: 'OR26M13',
    deck: 'objective',
    chapter: '第八章 发展全过程人民民主',
    examWeight: 2,
    priorityTag: '26春南岗真题',
    isMulti: true,
    paperTag: '2026春',
    question: '全过程人民民主是（ ）的民主。',
    options: [
      { key: 'A', text: '全领域' },
      { key: 'B', text: '全链条' },
      { key: 'C', text: '全方位' },
      { key: 'D', text: '全覆盖' }
    ],
    answer: ['B', 'C', 'D'],
    explanation: '2026春南岗多选13原题（与25春多选2连续两年重考！）。固定三词为“全链条、全方位、全覆盖”，不含“全领域”。',
    source: '本部历年真题'
  },
  {
    id: 'OR26M14',
    deck: 'objective',
    chapter: '第十四章 国防和军队建设',
    examWeight: 2,
    priorityTag: '26春南岗真题',
    isMulti: true,
    paperTag: '2026春',
    question: '关于党在新时代的强军目标，以下说法正确的是（ ）。',
    options: [
      { key: 'A', text: '听党指挥是灵魂，决定军队建设的政治方向' },
      { key: 'B', text: '能打胜仗是核心，军队首先是一个战斗队，是为打仗而存在的' },
      { key: 'C', text: '作风优良是保证，关系军队的性质、宗旨、本色' },
      { key: 'D', text: '只要武器先进就可以取得胜利' }
    ],
    answer: ['A', 'B', 'C'],
    explanation: '2026春南岗多选14原题。D项犯了唯武器论/绝对化错误（与25秋辨析1考点一致），选 ABC。',
    source: '本部历年真题'
  },
  {
    id: 'OR26M15',
    deck: 'objective',
    chapter: '第十六章 中国特色大国外交',
    examWeight: 2,
    priorityTag: '26春南岗真题',
    isMulti: true,
    paperTag: '2026春',
    question: '国际组织、外国政府高层领导官员密集访华，以下说法正确的是（ ）。',
    options: [
      { key: 'A', text: '表明我国放弃了独立自主不结盟的外交战略' },
      { key: 'B', text: '会导致我国国家机密泄露' },
      { key: 'C', text: '彰显中国日益提升的国际影响力和感召力' },
      { key: 'D', text: '有利于促进国家间形成友好合作关系' }
    ],
    answer: ['C', 'D'],
    explanation: '2026春南岗多选15原题（C项按规范还原）。A、B 明显错误，我国始终坚持独立自主不结盟外交战略，选 CD。注：此题虽沾边第16章外交，但属26春本部原卷真题，建议掌握。',
    source: '本部历年真题'
  },
  {
    id: 'OR26M16',
    deck: 'objective',
    chapter: '第十二章 建设社会主义生态文明',
    examWeight: 2,
    priorityTag: '26春南岗真题',
    isMulti: true,
    paperTag: '2026春',
    question: '关于我国推进碳达峰、碳中和，以下说法正确的是（ ）。',
    options: [
      { key: 'A', text: '我国力争 2030 年前实现碳中和，2060 年前实现碳达峰' },
      { key: 'B', text: '碳达峰是指二氧化碳排放量达到历史峰值后进入平稳下降的过程' },
      { key: 'C', text: '碳中和是通过节能减排、植树造林等方式抵消排放，实现相对“零排放”' },
      { key: 'D', text: '能源转型、绿色交通等措施有利于降低碳排放' }
    ],
    answer: ['B', 'C', 'D'],
    explanation: '2026春南岗多选16原题！典型时间互换坑：A项把“2030碳达峰、2060碳中和”故意对调了！排除A，选 BCD。',
    source: '本部历年真题'
  },
  {
    id: 'OR26M17',
    deck: 'objective',
    chapter: '第十一章 保障和改善民生',
    examWeight: 2,
    priorityTag: '26春南岗真题',
    isMulti: true,
    paperTag: '2026春',
    question: '哈尔滨工业大学为博士毕业生举行集体婚礼（并赠送定制钻戒），以下说法正确的是（ ）。',
    options: [
      { key: 'A', text: '有助于增强青年人才归属感，促进人才在哈尔滨安家落户' },
      { key: 'B', text: '满足了高质量人才对美好生活的精神文化需求' },
      { key: 'C', text: '在婚嫁领域弘扬了文明节俭的新风尚' },
      { key: 'D', text: '哈尔滨工业大学作为高校和社会组织，体现了民生服务的主体性与多元性' }
    ],
    answer: ['A', 'B', 'C', 'D'],
    explanation: '2026春南岗多选17原题（哈工大校情特色题！）。四个选项均正面呼应人才关怀、精神文化需求、文明新风与多元民生服务，全选 ABCD。',
    source: '本部历年真题'
  },
  {
    id: 'OR26M18',
    deck: 'objective',
    chapter: '第七章 教育科技人才战略',
    examWeight: 2,
    priorityTag: '26春南岗真题',
    isMulti: true,
    paperTag: '2026春',
    question: '我国成功发射了众多系列卫星、航天科技不断突破，这表明（ ）。',
    options: [
      { key: 'A', text: '我国科技已很发达，不再需要与外国开展科技合作' },
      { key: 'B', text: '我国加快实现高水平科技自立自强取得重大成就' },
      { key: 'C', text: '应用研究是科技创新的源头' },
      { key: 'D', text: '发挥新型举国体制优势能有效打赢关键核心技术攻坚战' }
    ],
    answer: ['B', 'D'],
    explanation: '2026春南岗多选18原题（B/D按规范还原）！两大经典深坑：A项错在排斥国际合作；C项偷换概念——“基础研究”而非“应用研究”才是科技创新的源头！选 BD。',
    source: '本部历年真题'
  },

  // ==================== 2025 春本部真题（精选不与26春重复的 8 单 + 4 多） ====================
  {
    id: 'OR25S01',
    deck: 'objective',
    chapter: '第二章 中国式现代化',
    examWeight: 1,
    priorityTag: '25春本部真题',
    isMulti: false,
    paperTag: '2025春',
    question: '一百年来，中国共产党团结带领中国人民进行的一切奋斗、一切牺牲、一切创造，归结起来就是一个主题，即（ ）。',
    options: [
      { key: 'A', text: '全面建成小康社会' },
      { key: 'B', text: '实现中华民族伟大复兴' },
      { key: 'C', text: '打赢脱贫攻坚战' },
      { key: 'D', text: '推进改革开放' }
    ],
    answer: ['B'],
    explanation: '2025春本部单选1原题。百年来中国共产党一切奋斗的主题就是实现中华民族伟大复兴。',
    source: '本部历年真题'
  },
  {
    id: 'OR25S02',
    deck: 'objective',
    chapter: '第三章 坚持党的全面领导',
    examWeight: 1,
    priorityTag: '25春本部真题',
    isMulti: false,
    paperTag: '2025春',
    question: '中国最大的国情就是（ ）。',
    options: [
      { key: 'A', text: '人口规模巨大' },
      { key: 'B', text: '中国共产党的领导' },
      { key: 'C', text: '发展不平衡不充分' },
      { key: 'D', text: '改革开放' }
    ],
    answer: ['B'],
    explanation: '2025春本部单选2原题。教材第三章P57原话：“中国最大的国情就是中国共产党的领导。”',
    source: '本部历年真题'
  },
  {
    id: 'OR25S03',
    deck: 'objective',
    chapter: '第五章 全面深化改革开放',
    examWeight: 1,
    priorityTag: '25春本部真题',
    isMulti: false,
    paperTag: '2025春',
    question: '决定当代中国命运的关键一招，也是决定实现“两个一百年”奋斗目标、实现中华民族伟大复兴的关键一招是（ ）。',
    options: [
      { key: 'A', text: '改革开放' },
      { key: 'B', text: '生态文明建设' },
      { key: 'C', text: '国防现代化' },
      { key: 'D', text: '文化繁荣' }
    ],
    answer: ['A'],
    explanation: '2025春本部单选4原题。改革开放是决定当代中国命运的关键一招。',
    source: '本部历年真题'
  },
  {
    id: 'OR25S04',
    deck: 'objective',
    chapter: '第六章 推动高质量发展',
    examWeight: 1,
    priorityTag: '25春本部真题',
    isMulti: false,
    paperTag: '2025春',
    question: '全面建成小康社会之后，我国开启全面建设社会主义现代化国家新征程、向第二个百年奋斗目标进军，这标志着我国进入了（ ）。',
    options: [
      { key: 'A', text: '新发展格局' },
      { key: 'B', text: '新发展阶段' },
      { key: 'C', text: '共产主义高级阶段' },
      { key: 'D', text: '发达国家阶段' }
    ],
    answer: ['B'],
    explanation: '2025春本部单选5原题。向第二个百年奋斗目标进军标志我国进入“新发展阶段”。',
    source: '本部历年真题'
  },
  {
    id: 'OR25S05',
    deck: 'objective',
    chapter: '第四章 坚持以人民为中心',
    examWeight: 1,
    priorityTag: '25春本部真题',
    isMulti: false,
    paperTag: '2025春',
    question: '（ ）是我们党的生命线和根本工作路线，是我们党永葆青春活力和战斗力的重要传家宝。',
    options: [
      { key: 'A', text: '群众路线' },
      { key: 'B', text: '思想路线' },
      { key: 'C', text: '政治路线' },
      { key: 'D', text: '组织路线' }
    ],
    answer: ['A'],
    explanation: '2025春本部单选6原题。群众路线是党的生命线和根本工作路线（第四章P84）。',
    source: '本部历年真题'
  },
  {
    id: 'OR25S06',
    deck: 'objective',
    chapter: '第七章 教育科技人才战略',
    examWeight: 1,
    priorityTag: '25春本部真题',
    isMulti: false,
    paperTag: '2025春',
    question: '教育的根本任务是（ ）。',
    options: [
      { key: 'A', text: '提高升学率' },
      { key: 'B', text: '立德树人' },
      { key: 'C', text: '科研转化' },
      { key: 'D', text: '职业培训' }
    ],
    answer: ['B'],
    explanation: '2025春本部单选7原题。培养什么人、怎样培养人、为谁培养人是教育的根本问题，立德树人是教育的根本任务。',
    source: '本部历年真题'
  },
  {
    id: 'OR25S07',
    deck: 'objective',
    chapter: '第四章 坚持以人民为中心',
    examWeight: 1,
    priorityTag: '25春本部真题',
    isMulti: false,
    paperTag: '2025春',
    question: '（ ）是党的工作的最高裁决者和最终评判者。',
    options: [
      { key: 'A', text: '市场' },
      { key: 'B', text: '人民' },
      { key: 'C', text: '时间' },
      { key: 'D', text: '历史文献' }
    ],
    answer: ['B'],
    explanation: '2025春本部单选8原题。时代是出卷人，我们是答卷人，人民是阅卷人；人民是党的工作的最高裁决者和最终评判者（P82）。',
    source: '本部历年真题'
  },
  {
    id: 'OR25S08',
    deck: 'objective',
    chapter: '第二章 中国式现代化',
    examWeight: 1,
    priorityTag: '25春本部真题',
    isMulti: false,
    paperTag: '2025春',
    question: '按照全面建成社会主义现代化强国“两步走”战略安排，到 2035 年我国要实现的目标是（ ）。',
    options: [
      { key: 'A', text: '全面建成小康社会' },
      { key: 'B', text: '基本实现社会主义现代化' },
      { key: 'C', text: '建成社会主义现代化强国' },
      { key: 'D', text: '实现碳中和' }
    ],
    answer: ['B'],
    explanation: '2025春本部单选9原题。2035年基本实现社会主义现代化，本世纪中叶建成富强民主文明和谐美丽的社会主义现代化强国。',
    source: '本部历年真题'
  },
  {
    id: 'OR25M01',
    deck: 'objective',
    chapter: '第三章 坚持党的全面领导',
    examWeight: 2,
    priorityTag: '25春本部真题',
    isMulti: true,
    paperTag: '2025春',
    question: '中国共产党领导是（ ）的，必须全面、系统、整体加以落实。',
    options: [
      { key: 'A', text: '全面的' },
      { key: 'B', text: '系统的' },
      { key: 'C', text: '整体的' },
      { key: 'D', text: '局部的' }
    ],
    answer: ['A', 'B', 'C'],
    explanation: '2025春本部多选1原题。教材第三章P65原话：“党的领导是全面的、系统的、整体的。”',
    source: '本部历年真题'
  },
  {
    id: 'OR25M02',
    deck: 'objective',
    chapter: '第十一章 保障和改善民生',
    examWeight: 2,
    priorityTag: '25春本部真题',
    isMulti: true,
    paperTag: '2025春',
    question: '在发展中保障和改善民生的重要方针是坚持（ ）。',
    options: [
      { key: 'A', text: '尽力而为' },
      { key: 'B', text: '量力而行' },
      { key: 'C', text: '超越阶段高福利' },
      { key: 'D', text: '平均分配' }
    ],
    answer: ['A', 'B'],
    explanation: '2025春本部多选3原题。保障和改善民生必须坚持尽力而为、量力而行。',
    source: '本部历年真题'
  },
  {
    id: 'OR25M03',
    deck: 'objective',
    chapter: '第十二章 建设社会主义生态文明',
    examWeight: 2,
    priorityTag: '25春本部真题',
    isMulti: true,
    paperTag: '2025春',
    question: '关于“生态兴则文明兴、生态衰则文明衰”，以下理解正确的是（ ）。',
    options: [
      { key: 'A', text: '生态环境变化直接影响文明兴衰演替' },
      { key: 'B', text: '自然是生命之母，人与自然是生命共同体' },
      { key: 'C', text: '良好生态环境是经济社会持续健康发展的重要基础' },
      { key: 'D', text: '必须树立尊重自然、顺应自然、保护自然的生态文明理念' }
    ],
    answer: ['A', 'B', 'C', 'D'],
    explanation: '2025春本部多选4原题（教材第十二章第一节四段核心论断全选）。',
    source: '本部历年真题'
  },
  {
    id: 'OR25M04',
    deck: 'objective',
    chapter: '第十章 建设社会主义文化强国',
    examWeight: 2,
    priorityTag: '25春本部真题',
    isMulti: true,
    paperTag: '2025春',
    question: '建设社会主义文化强国，必须推动中华优秀传统文化（ ）。',
    options: [
      { key: 'A', text: '创造性转化' },
      { key: 'B', text: '创新性发展' },
      { key: 'C', text: '全盘照搬复古' },
      { key: 'D', text: '彻底西化改造' }
    ],
    answer: ['A', 'B'],
    explanation: '2025春本部多选5原题。推动中华优秀传统文化创造性转化、创新性发展（“双创”）。',
    source: '本部历年真题'
  },

  // ==================== 新质生产力专题（6 题：3 单 + 3 多） ====================
  {
    id: 'ONP01',
    deck: 'objective',
    chapter: '第六章 推动高质量发展',
    examWeight: 1,
    priorityTag: '新质生产力',
    isMulti: false,
    question: '新质生产力以（ ）大幅提升为核心标志。',
    options: [
      { key: 'A', text: '资本投入规模' },
      { key: 'B', text: '全要素生产率' },
      { key: 'C', text: '劳动力数量' },
      { key: 'D', text: '土地开发面积' }
    ],
    answer: ['B'],
    explanation: '《新质生产力（增）》高频单选：新质生产力以劳动者、劳动资料、劳动对象及其优化组合的跃升为基本内涵，以全要素生产率大幅提升为核心标志。',
    source: '新质生产力专题'
  },
  {
    id: 'ONP02',
    deck: 'objective',
    chapter: '第六章 推动高质量发展',
    examWeight: 1,
    priorityTag: '新质生产力',
    isMulti: false,
    question: '关于新质生产力的特点、关键与本质，下列对应完全准确的是（ ）。',
    options: [
      { key: 'A', text: '特点是创新，关键在质优，本质是先进生产力' },
      { key: 'B', text: '特点是高速，关键在量增，本质是虚拟生产力' },
      { key: 'C', text: '特点在质优，关键是创新，本质是传统生产力' },
      { key: 'D', text: '特点是数字，关键在规模，本质是资本生产力' }
    ],
    answer: ['A'],
    explanation: '牢记三词顺序：特点是创新，关键在质优，本质是先进生产力。',
    source: '新质生产力专题'
  },
  {
    id: 'ONP03',
    deck: 'objective',
    chapter: '第六章 推动高质量发展',
    examWeight: 1,
    priorityTag: '新质生产力',
    isMulti: false,
    question: '发展新质生产力是推动高质量发展的（ ）。',
    options: [
      { key: 'A', text: '权宜之计和过渡手段' },
      { key: 'B', text: '内在要求和重要着力点' },
      { key: 'C', text: '最终目的和唯一形式' },
      { key: 'D', text: '外部条件和次要补充' }
    ],
    answer: ['B'],
    explanation: '习近平总书记明确指出：发展新质生产力是推动高质量发展的内在要求和重要着力点。',
    source: '新质生产力专题'
  },
  {
    id: 'ONP04',
    deck: 'objective',
    chapter: '第六章 推动高质量发展',
    examWeight: 2,
    priorityTag: '新质生产力',
    isMulti: true,
    question: '新质生产力具有的特征及催生动力包括（ ）。',
    options: [
      { key: 'A', text: '具有高科技、高效能、高质量特征' },
      { key: 'B', text: '由技术革命性突破催生' },
      { key: 'C', text: '由生产要素创新性配置催生' },
      { key: 'D', text: '由产业深度转型升级催生' }
    ],
    answer: ['A', 'B', 'C', 'D'],
    explanation: '三高特征（高科技、高效能、高质量）+ 三大催生动力（技术革命性突破、生产要素创新性配置、产业深度转型升级），全选 ABCD。',
    source: '新质生产力专题'
  },
  {
    id: 'ONP05',
    deck: 'objective',
    chapter: '第六章 推动高质量发展',
    examWeight: 2,
    priorityTag: '新质生产力',
    isMulti: true,
    question: '关于发展新质生产力的政策要求，下列说法正确的是（ ）。',
    options: [
      { key: 'A', text: '要坚守实体经济，不能忽视或放弃传统产业' },
      { key: 'B', text: '要因地制宜，不能一哄而上、搞一种模式' },
      { key: 'C', text: '要用数字经济全面取代实体经济' },
      { key: 'D', text: '要发挥好有效市场和有为政府“两只手”的作用' }
    ],
    answer: ['A', 'B', 'D'],
    explanation: '经典多选深坑：C项“用数字经济取代实体经济”错误，应促进实体经济和数字经济深度融合！选 ABD。',
    source: '新质生产力专题'
  },
  {
    id: 'ONP06',
    deck: 'objective',
    chapter: '第六章 推动高质量发展',
    examWeight: 2,
    priorityTag: '新质生产力',
    isMulti: true,
    question: '健全因地制宜发展新质生产力体制机制的重大意义是（ ）。',
    options: [
      { key: 'A', text: '发挥社会主义制度优越性、推动生产力水平加快提升的必然要求' },
      { key: 'B', text: '全面贯彻新发展理念、扎实推动高质量发展的现实需要' },
      { key: 'C', text: '适应新一轮科技革命和产业变革趋势、赢得发展主动权的时代要求' },
      { key: 'D', text: '放弃对外开放、实行自我封闭的必要步骤' }
    ],
    answer: ['A', 'B', 'C'],
    explanation: '《新质生产力（增）》三大意义：必然要求、现实需要、时代要求；发展新质生产力须坚持开放创新而非闭门造车，排除D。',
    source: '新质生产力专题'
  },

  // ==================== 补齐第 1、3、7 章精选多选（各 4 题，共 12 题） ====================
  {
    id: 'OMC101',
    deck: 'objective',
    chapter: '第一章 新时代中国特色社会主义',
    examWeight: 2,
    priorityTag: '高频多选',
    isMulti: true,
    question: '新时代坚持和发展中国特色社会主义必须坚定“四个自信”，具体是指（ ）。',
    options: [
      { key: 'A', text: '道路自信' },
      { key: 'B', text: '理论自信' },
      { key: 'C', text: '制度自信' },
      { key: 'D', text: '文化自信' }
    ],
    answer: ['A', 'B', 'C', 'D'],
    explanation: '四个自信：道路自信、理论自信、制度自信、文化自信（其中文化自信更基础、更广泛、更深厚）。',
    source: '1-14章高频多选'
  },
  {
    id: 'OMC102',
    deck: 'objective',
    chapter: '第一章 新时代中国特色社会主义',
    examWeight: 2,
    priorityTag: '高频多选',
    isMulti: true,
    question: '统筹推进“五位一体”总体布局和协调推进“四个全面”战略布局，其中“四个全面”包括（ ）。',
    options: [
      { key: 'A', text: '全面建设社会主义现代化国家' },
      { key: 'B', text: '全面深化改革' },
      { key: 'C', text: '全面依法治国' },
      { key: 'D', text: '全面从严治党' }
    ],
    answer: ['A', 'B', 'C', 'D'],
    explanation: '四个全面：全面建设社会主义现代化国家（战略目标、居于引领地位）、全面深化改革、全面依法治国、全面从严治党。',
    source: '1-14章高频多选'
  },
  {
    id: 'OMC103',
    deck: 'objective',
    chapter: '第一章 新时代中国特色社会主义',
    examWeight: 2,
    priorityTag: '高频多选',
    isMulti: true,
    question: '关于新时代我国社会主要矛盾变化后的“变与不变”，下列表述正确的是（ ）。',
    options: [
      { key: 'A', text: '我国社会主要矛盾已经转化为美好生活需要和不平衡不充分发展之间的矛盾' },
      { key: 'B', text: '我国仍处于并将长期处于社会主义初级阶段的基本国情没有变' },
      { key: 'C', text: '我国是世界最大发展中国家的国际地位没有变' },
      { key: 'D', text: '我国已经不再需要坚持以经济建设为中心' }
    ],
    answer: ['A', 'B', 'C'],
    explanation: '两个“没有变”决定我们仍须牢牢坚持党的基本路线（以经济建设为中心），排除D。',
    source: '1-14章高频多选'
  },
  {
    id: 'OMC104',
    deck: 'objective',
    chapter: '第一章 新时代中国特色社会主义',
    examWeight: 2,
    priorityTag: '高频多选',
    isMulti: true,
    question: '习近平总书记指出，实现伟大梦想必须统筹推进“四个伟大”，具体包括（ ）。',
    options: [
      { key: 'A', text: '伟大斗争' },
      { key: 'B', text: '伟大工程' },
      { key: 'C', text: '伟大事业' },
      { key: 'D', text: '伟大梦想' }
    ],
    answer: ['A', 'B', 'C', 'D'],
    explanation: '四个伟大：伟大斗争（手段）、伟大工程（党的建设，起决定性作用）、伟大事业（主题）、伟大梦想（目标）。',
    source: '1-14章高频多选'
  },
  {
    id: 'OMC301',
    deck: 'objective',
    chapter: '第三章 坚持党的全面领导',
    examWeight: 2,
    priorityTag: '高频多选',
    isMulti: true,
    question: '关于中国共产党在中国特色社会主义事业中的地位，下列说法正确的是（ ）。',
    options: [
      { key: 'A', text: '中国特色社会主义最本质的特征是中国共产党领导' },
      { key: 'B', text: '中国特色社会主义制度的最大优势是中国共产党领导' },
      { key: 'C', text: '中国共产党是最高政治领导力量' },
      { key: 'D', text: '中国最大的国情就是中国共产党的领导' }
    ],
    answer: ['A', 'B', 'C', 'D'],
    explanation: '第三章四大核心定位，全部为教材原话，全选 ABCD。',
    source: '1-14章高频多选'
  },
  {
    id: 'OMC302',
    deck: 'objective',
    chapter: '第三章 坚持党的全面领导',
    examWeight: 2,
    priorityTag: '高频多选',
    isMulti: true,
    question: '全党必须增强“四个意识”，具体是指（ ）。',
    options: [
      { key: 'A', text: '政治意识' },
      { key: 'B', text: '大局意识' },
      { key: 'C', text: '核心意识' },
      { key: 'D', text: '看齐意识' }
    ],
    answer: ['A', 'B', 'C', 'D'],
    explanation: '四个意识：政治意识、大局意识、核心意识、看齐意识（注意勿与“四个自信”混淆）。',
    source: '1-14章高频多选'
  },
  {
    id: 'OMC303',
    deck: 'objective',
    chapter: '第三章 坚持党的全面领导',
    examWeight: 2,
    priorityTag: '高频多选',
    isMulti: true,
    question: '坚持和完善党的领导制度体系，必须做到“两个维护”，即（ ）。',
    options: [
      { key: 'A', text: '坚决维护习近平总书记党中央的核心、全党的核心地位' },
      { key: 'B', text: '坚决维护党中央权威和集中统一领导' },
      { key: 'C', text: '维护地方各自为政的分散体制' },
      { key: 'D', text: '维护部门本位利益' }
    ],
    answer: ['A', 'B'],
    explanation: '两个维护即维护核心地位 + 维护党中央权威和集中统一领导（注意与“两个确立”区分）。',
    source: '1-14章高频多选'
  },
  {
    id: 'OMC304',
    deck: 'objective',
    chapter: '第三章 坚持党的全面领导',
    examWeight: 2,
    priorityTag: '高频多选',
    isMulti: true,
    question: '关于中国共产党的性质，下列表述正确的是（ ）。',
    options: [
      { key: 'A', text: '是中国工人阶级的先锋队' },
      { key: 'B', text: '同时是中国人民和中华民族的先锋队' },
      { key: 'C', text: '是中国特色社会主义事业的领导核心' },
      { key: 'D', text: '代表中国先进生产力的发展要求、先进文化的前进方向和最广大人民的根本利益' }
    ],
    answer: ['A', 'B', 'C', 'D'],
    explanation: '尚狄划书 P60 党章标准表述，全选 ABCD。',
    source: '1-14章高频多选'
  },
  {
    id: 'OMC701',
    deck: 'objective',
    chapter: '第七章 教育科技人才战略',
    examWeight: 2,
    priorityTag: '高频多选',
    isMulti: true,
    question: '全面建设社会主义现代化国家，必须坚持把教育、科技、人才一体推进，坚持（ ）。',
    options: [
      { key: 'A', text: '科技是第一生产力' },
      { key: 'B', text: '人才是第一资源' },
      { key: 'C', text: '创新是第一动力' },
      { key: 'D', text: '资本是唯一核心' }
    ],
    answer: ['A', 'B', 'C'],
    explanation: '第七章开篇“三个第一”：科技是第一生产力、人才是第一资源、创新是第一动力（尚狄划书 P135）。',
    source: '1-14章高频多选'
  },
  {
    id: 'OMC702',
    deck: 'objective',
    chapter: '第七章 教育科技人才战略',
    examWeight: 2,
    priorityTag: '高频多选',
    isMulti: true,
    question: '深入实施科教兴国战略、人才强国战略、创新驱动发展战略，必须加快建设（ ）。',
    options: [
      { key: 'A', text: '教育强国' },
      { key: 'B', text: '科技强国' },
      { key: 'C', text: '人才强国' },
      { key: 'D', text: '殖民强国' }
    ],
    answer: ['A', 'B', 'C'],
    explanation: '三个强国（教育强国、科技强国、人才强国）对应三大战略，尚狄划书 P136。',
    source: '1-14章高频多选'
  },
  {
    id: 'OMC703',
    deck: 'objective',
    chapter: '第七章 教育科技人才战略',
    examWeight: 2,
    priorityTag: '高频多选',
    isMulti: true,
    question: '办好中国特色社会主义教育，必须牢牢把握（ ）。',
    options: [
      { key: 'A', text: '坚持党对教育工作的全面领导' },
      { key: 'B', text: '坚持立德树人根本任务' },
      { key: 'C', text: '坚持扎根中国大地办教育' },
      { key: 'D', text: '坚持以人民为中心发展教育' }
    ],
    answer: ['A', 'B', 'C', 'D'],
    explanation: '第七章第二节办好人民满意的教育四大原则，全选 ABCD。',
    source: '1-14章高频多选'
  },
  {
    id: 'OMC704',
    deck: 'objective',
    chapter: '第七章 教育科技人才战略',
    examWeight: 2,
    priorityTag: '高频多选',
    isMulti: true,
    question: '加快实现高水平科技自立自强，必须（ ）。',
    options: [
      { key: 'A', text: '加强基础研究，从源头和底层解决关键技术问题' },
      { key: 'B', text: '健全新型举国体制，强化国家战略科技力量' },
      { key: 'C', text: '强化企业科技创新主体地位' },
      { key: 'D', text: '扩大国际科技交流合作，融入全球创新网络' }
    ],
    answer: ['A', 'B', 'C', 'D'],
    explanation: '第七章第三节加快建设科技强国四大举措（注意A项：基础研究是源头；D项：要开放合作而非封闭），全选 ABCD。',
    source: '1-14章高频多选'
  },

  // ==================== 三区联考全书补强：第 15–17 章真题单选（2 题）+ 高频多选（12 题） ====================
  {
    id: 'ORSZ16',
    deck: 'objective',
    chapter: '第十六章 中国特色大国外交',
    examWeight: 1,
    priorityTag: '25秋深区真题',
    isMulti: false,
    question: '尽管当今世界变乱交织、局部冲突频发，但（ ）仍然是当今世界的时代主题。',
    options: [
      { key: 'A', text: '战争与革命' },
      { key: 'B', text: '产业转型' },
      { key: 'C', text: '和平与发展' },
      { key: 'D', text: '科技与竞争' }
    ],
    answer: ['C'],
    explanation: '2025秋哈工大（深圳）单选13原题 & 25春本部多选易混点：和平与发展仍然是时代主题，只是面临严峻挑战。',
    source: '三区历年真题'
  },
  {
    id: 'ORSZ17',
    deck: 'objective',
    chapter: '第十七章 全面从严治党',
    examWeight: 1,
    priorityTag: '25秋深区真题',
    isMulti: false,
    question: '新时代党的建设的根本原则是（ ）。',
    options: [
      { key: 'A', text: '坚持和加强党的全面领导' },
      { key: 'B', text: '坚持党要管党、全面从严治党' },
      { key: 'C', text: '以党的政治建设为统领' },
      { key: 'D', text: '以坚定理想信念宗旨为根基' }
    ],
    answer: ['A'],
    explanation: '2025秋哈工大（深圳）单选15原题。新时代党的建设总要求中：根本原则=坚持和加强党的全面领导；指导方针=坚持党要管党、全面从严治党；统领=党的政治建设。',
    source: '三区历年真题'
  },
  {
    id: 'OMC1501',
    deck: 'objective',
    chapter: '第十五章 一国两制与祖国统一',
    examWeight: 1,
    priorityTag: '15章高频多选',
    isMulti: true,
    question: '全面准确、坚定不移贯彻“一国两制”方针，必须把握以下核心要义（ ）。',
    options: [
      { key: 'A', text: '维护国家主权、安全、发展利益是“一国两制”方针的最高原则' },
      { key: 'B', text: '“一国”是实行“两制”的前提和基础，“两制”从属和派生于“一国”' },
      { key: 'C', text: '坚持中央全面管治权和保障特别行政区高度自治权相统一' },
      { key: 'D', text: '落实“爱国者治港”“爱国者治澳”原则' }
    ],
    answer: ['A', 'B', 'C', 'D'],
    explanation: '第十五章第一节“一国两制”四大核心要义，全选 ABCD。',
    source: '15-17章高频多选'
  },
  {
    id: 'OMC1502',
    deck: 'objective',
    chapter: '第十五章 一国两制与祖国统一',
    examWeight: 1,
    priorityTag: '15章高频多选',
    isMulti: true,
    question: '关于新时代党解决台湾问题的总体方略，下列说法正确的是（ ）。',
    options: [
      { key: 'A', text: '坚持一个中国原则和“九二共识”是两岸关系和平发展的政治基础' },
      { key: 'B', text: '“和平统一、一国两制”是实现国家统一的最佳方式' },
      { key: 'C', text: '决不承诺放弃使用武力，保留采取一切必要措施的选项' },
      { key: 'D', text: '台湾问题是中国核心利益中的核心，不容任何外来干涉' }
    ],
    answer: ['A', 'B', 'C', 'D'],
    explanation: '第十五章第三节解决台湾问题总体方略核心要点，全选 ABCD。',
    source: '15-17章高频多选'
  },
  {
    id: 'OMC1503',
    deck: 'objective',
    chapter: '第十五章 一国两制与祖国统一',
    examWeight: 1,
    priorityTag: '15章防坑多选',
    isMulti: true,
    question: '关于保持香港、澳门长期繁荣稳定，以下表述正确的是（ ）。',
    options: [
      { key: 'A', text: '必须坚持依法治港治澳，维护宪法和基本法确定的特别行政区宪制秩序' },
      { key: 'B', text: '支持香港、澳门更好融入国家发展大局（如粤港澳大湾区建设）' },
      { key: 'C', text: '特别行政区的高度自治权等同于完全自治、可脱离中央管治' },
      { key: 'D', text: '必须落实特别行政区维护国家安全的法律制度和执行机制' }
    ],
    answer: ['A', 'B', 'D'],
    explanation: '防坑：C项“等同于完全自治、脱离中央管治”错误，特别行政区高度自治权来源于中央授权，须与中央全面管治权相统一。',
    source: '15-17章高频多选'
  },
  {
    id: 'OMC1504',
    deck: 'objective',
    chapter: '第十五章 一国两制与祖国统一',
    examWeight: 1,
    priorityTag: '15章高频多选',
    isMulti: true,
    question: '祖国完全统一一定要实现，也一定能够实现，这是因为（ ）。',
    options: [
      { key: 'A', text: '实现祖国完全统一是中华民族伟大复兴的必然要求' },
      { key: 'B', text: '解决台湾问题、实现祖国完全统一是全体中华儿女的共同愿望' },
      { key: 'C', text: '国家强大、民族复兴、两岸统一的历史大势不可阻挡' },
      { key: 'D', text: '“台独”分裂行径和外部势力干涉违背历史潮流，注定失败' }
    ],
    answer: ['A', 'B', 'C', 'D'],
    explanation: '第十五章推进祖国完全统一的历史必然性，全选 ABCD。',
    source: '15-17章高频多选'
  },
  {
    id: 'OMC1601',
    deck: 'objective',
    chapter: '第十六章 中国特色大国外交',
    examWeight: 1,
    priorityTag: '16章高频多选',
    isMulti: true,
    question: '推动构建人类命运共同体，核心是建设（ ）的世界。',
    options: [
      { key: 'A', text: '持久和平、普遍安全' },
      { key: 'B', text: '共同繁荣、开放包容' },
      { key: 'C', text: '清洁美丽' },
      { key: 'D', text: '单极主导、零和博弈' }
    ],
    answer: ['A', 'B', 'C'],
    explanation: '人类命运共同体“五世界”目标：持久和平、普遍安全、共同繁荣、开放包容、清洁美丽（排除D项单极主导/零和博弈）。',
    source: '15-17章高频多选'
  },
  {
    id: 'OMC1602',
    deck: 'objective',
    chapter: '第十六章 中国特色大国外交',
    examWeight: 1,
    priorityTag: '16章高频多选',
    isMulti: true,
    question: '我国倡导弘扬的全人类共同价值包括（ ）。',
    options: [
      { key: 'A', text: '和平、发展' },
      { key: 'B', text: '公平、正义' },
      { key: 'C', text: '民主、自由' },
      { key: 'D', text: '霸权、扩张' }
    ],
    answer: ['A', 'B', 'C'],
    explanation: '全人类共同价值共 12 字：和平、发展、公平、正义、民主、自由（注意不要与社会主义核心价值观 24 字混淆）。',
    source: '15-17章高频多选'
  },
  {
    id: 'OMC1603',
    deck: 'objective',
    chapter: '第十六章 中国特色大国外交',
    examWeight: 1,
    priorityTag: '16章高频多选',
    isMulti: true,
    question: '新时代中国特色大国外交的鲜明特征与核心主张包括（ ）。',
    options: [
      { key: 'A', text: '始终坚持维护世界和平、促进共同发展的外交政策宗旨' },
      { key: 'B', text: '坚持独立自主的和平外交政策，坚持结伴而不结盟' },
      { key: 'C', text: '推动构建相互尊重、公平正义、合作共赢的新型国际关系' },
      { key: 'D', text: '提出并落实全球发展倡议、全球安全倡议、全球文明倡议' }
    ],
    answer: ['A', 'B', 'C', 'D'],
    explanation: '第十六章核心主干全涵盖：宗旨+根本原则(独立自主不结盟)+新型国际关系+三大全球倡议，全选 ABCD。',
    source: '15-17章高频多选'
  },
  {
    id: 'OMC1604',
    deck: 'objective',
    chapter: '第十六章 中国特色大国外交',
    examWeight: 1,
    priorityTag: '16章高频多选',
    isMulti: true,
    question: '高质量共建“一带一路”是推动构建人类命运共同体的重要实践平台，必须坚持（ ）。',
    options: [
      { key: 'A', text: '共商共建共享原则' },
      { key: 'B', text: '开放、绿色、廉洁理念' },
      { key: 'C', text: '高标准、可持续、惠民生目标' },
      { key: 'D', text: '中国单边主导、排斥他国参与' }
    ],
    answer: ['A', 'B', 'C'],
    explanation: '共建“一带一路”坚持共商共建共享原则、开放绿色廉洁理念、高标准可持续惠民生目标（排除D项单边排外）。',
    source: '15-17章高频多选'
  },
  {
    id: 'OMC1701',
    deck: 'objective',
    chapter: '第十七章 全面从严治党',
    examWeight: 1,
    priorityTag: '17章高频多选',
    isMulti: true,
    question: '关于全面从严治党的核心、基础、关键、要害，下列说法正确的是（ ）。',
    options: [
      { key: 'A', text: '核心是加强党的领导' },
      { key: 'B', text: '基础在全面' },
      { key: 'C', text: '关键在严' },
      { key: 'D', text: '要害在治' }
    ],
    answer: ['A', 'B', 'C', 'D'],
    explanation: '第十七章高频成组词：核心是加强党的领导，基础在全面，关键在严，要害在治。全选 ABCD。',
    source: '15-17章高频多选'
  },
  {
    id: 'OMC1702',
    deck: 'objective',
    chapter: '第十七章 全面从严治党',
    examWeight: 1,
    priorityTag: '17章高频多选',
    isMulti: true,
    question: '关于新时代党的建设总要求，下列表述正确的是（ ）。',
    options: [
      { key: 'A', text: '以党的政治建设为统领' },
      { key: 'B', text: '思想建设是党的基础性建设' },
      { key: 'C', text: '把制度建设贯穿其中' },
      { key: 'D', text: '深入推进反腐败斗争' }
    ],
    answer: ['A', 'B', 'C', 'D'],
    explanation: '新时代党的建设总要求（5+2 格局）：以政治建设为统领（摆在首位），思想建设为基础性建设，全面推进政治、思想、组织、作风、纪律建设，把制度建设贯穿其中，深入推进反腐败斗争。',
    source: '15-17章高频多选'
  },
  {
    id: 'OMC1703',
    deck: 'objective',
    chapter: '第十七章 全面从严治党',
    examWeight: 1,
    priorityTag: '17章防坑多选',
    isMulti: true,
    question: '关于打赢反腐败斗争攻坚战持久战和党的自我革命，以下表述正确的是（ ）。',
    options: [
      { key: 'A', text: '坚持不敢腐、不能腐、不想腐一体推进' },
      { key: 'B', text: '勇于自我革命是我们党跳出治乱兴衰历史周期率的第二个答案' },
      { key: 'C', text: '腐败是危害党的生命力和战斗力的最大毒瘤，反腐败是最彻底的自我革命' },
      { key: 'D', text: '反腐败斗争已取得压倒性胜利，可以歇歇脚、松口气了' }
    ],
    answer: ['A', 'B', 'C'],
    explanation: '防坑：D项“可以歇歇脚、松口气”严重错误！全面从严治党永远在路上，党的自我革命永远在路上，必须永远吹冲锋号。',
    source: '15-17章高频多选'
  },
  {
    id: 'OMC1704',
    deck: 'objective',
    chapter: '第十七章 全面从严治党',
    examWeight: 1,
    priorityTag: '17章高频多选',
    isMulti: true,
    question: '伟大建党精神是中国共产党的精神之源，其 32 字内涵包括（ ）。',
    options: [
      { key: 'A', text: '坚持真理、坚守理想' },
      { key: 'B', text: '践行初心、担当使命' },
      { key: 'C', text: '不怕牺牲、英勇斗争' },
      { key: 'D', text: '对党忠诚、不负人民' }
    ],
    answer: ['A', 'B', 'C', 'D'],
    explanation: '伟大建党精神 32 字：坚持真理、坚守理想，践行初心、担当使命，不怕牺牲、英勇斗争，对党忠诚、不负人民。全选 ABCD。',
    source: '15-17章高频多选'
  },

  // ==================== HOA / 深圳25秋真题 + 12月QQ群《大直街青年》增量精选（14单 + 3防串台多选） ====================
  {
    id: 'ORSZ01',
    deck: 'objective',
    chapter: '第一章 新时代中国特色社会主义',
    examWeight: 1,
    priorityTag: '25秋深区真题',
    isMulti: false,
    question: '下面关于新时代我国社会主要矛盾变化的说法，不正确的是（ ）。',
    options: [
      { key: 'A', text: '人民群众的需要呈现多样化、多层次、多方面的特点' },
      { key: 'B', text: '不平衡是指发展不平衡，主要指区域、城乡、经济社会等发展不平衡' },
      { key: 'C', text: '不充分是指发展不充分，发展质量和效益还不高' },
      { key: 'D', text: '落后的社会生产依然是制约人民美好生活需要的主要因素' }
    ],
    answer: ['D'],
    explanation: '2025秋哈工大（深圳）单选1原题。我国社会生产力水平总体上显著提高，更加突出的问题是发展不平衡不充分，已不再是“落后的社会生产”。',
    source: 'HOA / 25秋深区真题'
  },
  {
    id: 'ORSZ02',
    deck: 'objective',
    chapter: '导论 习思想总论',
    examWeight: 1,
    priorityTag: '25秋深区真题',
    isMulti: false,
    question: '下面不属于习近平新时代中国特色社会主义思想“六个必须坚持”内容的是（ ）。',
    options: [
      { key: 'A', text: '必须坚持自信自立' },
      { key: 'B', text: '必须坚持守正创新' },
      { key: 'C', text: '必须坚持胸怀家国' },
      { key: 'D', text: '必须坚持系统观念' }
    ],
    answer: ['C'],
    explanation: '2025秋哈工大（深圳）单选2原题。正确表述是“必须坚持胸怀天下”，不是“胸怀家国”！',
    source: 'HOA / 25秋深区真题'
  },
  {
    id: 'ORSZ03',
    deck: 'objective',
    chapter: '第二章 中国式现代化',
    examWeight: 1,
    priorityTag: '25秋深区真题',
    isMulti: false,
    question: '关于中国式现代化，下列表述不正确的是（ ）。',
    options: [
      { key: 'A', text: '中国式现代化走得通、行得稳，是强国建设、民族复兴的唯一正确道路' },
      { key: 'B', text: '中国式现代化是中国共产党领导的社会主义现代化' },
      { key: 'C', text: '中国式现代化是全体人民共同富裕的现代化' },
      { key: 'D', text: '中国式现代化已经完全定型完备，不需要在实践中继续探索推进' }
    ],
    answer: ['D'],
    explanation: '2025秋哈工大（深圳）单选3原题。中国式现代化是一项前无古人的开创性事业，仍需在实践中不断探索、守正创新。',
    source: 'HOA / 25秋深区真题'
  },
  {
    id: 'ORSZ08',
    deck: 'objective',
    chapter: '第六章 推动高质量发展',
    examWeight: 1,
    priorityTag: '25秋深区真题',
    isMulti: false,
    question: '关于加快构建新发展格局，下列说法正确的是（ ）。',
    options: [
      { key: 'A', text: '是应对外部冲击的临时权宜之计' },
      { key: 'B', text: '是构建开放的国内国际双循环' },
      { key: 'C', text: '是以国际大循环为主体的双循环' },
      { key: 'D', text: '是封闭运行的国内单循环' }
    ],
    answer: ['B'],
    explanation: '2025秋哈工大（深圳）单选8原题。新发展格局是立足中长期的战略决策，是以国内大循环为主体、开放的国内国际双循环。',
    source: 'HOA / 25秋深区真题'
  },
  {
    id: 'ORSZ09',
    deck: 'objective',
    chapter: '第九章 全面依法治国',
    examWeight: 1,
    priorityTag: '25秋深区真题',
    isMulti: false,
    question: '全面依法治国的首要任务是（ ）。',
    options: [
      { key: 'A', text: '坚持依宪治国、依宪执政' },
      { key: 'B', text: '完善中国特色社会主义法律体系' },
      { key: 'C', text: '推进公正司法' },
      { key: 'D', text: '开展全民普法宣传' }
    ],
    answer: ['A'],
    explanation: '2025秋哈工大（深圳）单选9原题。区分：全面依法治国总抓手=建设中国特色社会主义法治体系；首要任务=坚持依宪治国、依宪执政。',
    source: 'HOA / 25秋深区真题'
  },
  {
    id: 'ORSZ10',
    deck: 'objective',
    chapter: '第一章 新时代中国特色社会主义',
    examWeight: 1,
    priorityTag: '25秋深区真题',
    isMulti: false,
    question: '新时代中国特色社会主义建设的根本任务是（ ）。',
    options: [
      { key: 'A', text: '进一步解放和发展社会生产力' },
      { key: 'B', text: '单纯追求经济总量增速第一' },
      { key: 'C', text: '全面推行高福利分配制度' },
      { key: 'D', text: '加快实施全面私有化改革' }
    ],
    answer: ['A'],
    explanation: '2025秋哈工大（深圳）单选10原题。解放和发展社会生产力是社会主义的本质要求和根本任务。',
    source: 'HOA / 25秋深区真题'
  },
  {
    id: 'ORSZ11',
    deck: 'objective',
    chapter: '第十一章 保障和改善民生',
    examWeight: 1,
    priorityTag: '25秋深区真题',
    isMulti: false,
    question: '构建“共建共治共享”社会治理格局的核心在于（ ）。',
    options: [
      { key: 'A', text: '政府包办全部社会治理事务' },
      { key: 'B', text: '社会多元主体共同参与治理' },
      { key: 'C', text: '政府退出并由基层完全自发自治' },
      { key: 'D', text: '完全依靠市场机制决定社会治理' }
    ],
    answer: ['B'],
    explanation: '2025秋哈工大（深圳）单选11原题。共建共治共享的核心是党委领导、政府负责前提下的社会多元主体共同参与。',
    source: 'HOA / 25秋深区真题'
  },
  {
    id: 'ODZJ01',
    deck: 'objective',
    chapter: '第四章 坚持以人民为中心',
    examWeight: 1,
    priorityTag: '场景案例单选',
    isMulti: false,
    question: '某社区在老旧小区改造中，广泛征集并采纳推广居民提出的改造办法，这最直接体现了（ ）。',
    options: [
      { key: 'A', text: '发展依靠人民' },
      { key: 'B', text: '发展成果由人民共享' },
      { key: 'C', text: '收入分配平均化' },
      { key: 'D', text: '基本公共服务均等化' }
    ],
    answer: ['A'],
    explanation: '《大直街青年》2026备考宝典场景题：材料强调“谁想办法、谁参与实践”选发展依靠人民；强调“谁享受到改造成果”才选共享。',
    source: '大直街青年2026备考宝典'
  },
  {
    id: 'ODZJ02',
    deck: 'objective',
    chapter: '第六章 推动高质量发展',
    examWeight: 1,
    priorityTag: '易混概念单选',
    isMulti: false,
    question: '在我国社会主义基本经济制度中，在国民经济中发挥主导作用的是（ ）。',
    options: [
      { key: 'A', text: '民营经济' },
      { key: 'B', text: '集体经济' },
      { key: 'C', text: '国有经济' },
      { key: 'D', text: '混合所有制经济' }
    ],
    answer: ['C'],
    explanation: '高频防串台：公有制经济居“主体地位”，国有经济发挥“主导作用”（控制国民经济命脉）。',
    source: '大直街青年2026备考宝典'
  },
  {
    id: 'ODZJ03',
    deck: 'objective',
    chapter: '第八章 发展全过程人民民主',
    examWeight: 1,
    priorityTag: '场景案例单选',
    isMulti: false,
    question: '社区居民查看老旧小区改造经费公示，并要求居委会说明超支原因。这一过程最侧重全过程人民民主的哪个环节？（ ）',
    options: [
      { key: 'A', text: '民主监督' },
      { key: 'B', text: '民主选举' },
      { key: 'C', text: '民主决策' },
      { key: 'D', text: '民主管理' }
    ],
    answer: ['A'],
    explanation: '查看经费公示、追问超支原因属于对执行结果的民主监督；表决方案侧重民主决策。',
    source: '大直街青年2026备考宝典'
  },
  {
    id: 'ODZJ04',
    deck: 'objective',
    chapter: '第九章 全面依法治国',
    examWeight: 1,
    priorityTag: '易混概念单选',
    isMulti: false,
    question: '统筹法治国家、法治政府、法治社会一体建设，其中作为“主体”的是（ ）。',
    options: [
      { key: 'A', text: '法治社会' },
      { key: 'B', text: '法治政府' },
      { key: 'C', text: '法治国家' },
      { key: 'D', text: '法治文化' }
    ],
    answer: ['B'],
    explanation: '一对一速记：法治国家是“目标”，法治政府是“主体”（重点任务和主体工程），法治社会是“基础”。',
    source: '大直街青年2026备考宝典'
  },
  {
    id: 'ODZJ05',
    deck: 'objective',
    chapter: '第十一章 保障和改善民生',
    examWeight: 1,
    priorityTag: '场景案例单选',
    isMulti: false,
    question: '高校校友自愿捐款设立助学基金资助困难学生，这种收入分配方式主要属于（ ）。',
    options: [
      { key: 'A', text: '第三次分配' },
      { key: 'B', text: '初次分配' },
      { key: 'C', text: '再分配' },
      { key: 'D', text: '按劳分配' }
    ],
    answer: ['A'],
    explanation: '初次分配靠市场（工资/要素）；再分配靠政府（税收/社保/转移支付）；第三次分配靠自愿公益慈善捐赠。',
    source: '大直街青年2026备考宝典'
  },
  {
    id: 'ODZJ06',
    deck: 'objective',
    chapter: '第十五章 一国两制与祖国统一',
    examWeight: 1,
    priorityTag: '15章高频单选',
    isMulti: false,
    question: '香港、澳门特别行政区高度自治权的来源是（ ）。',
    options: [
      { key: 'A', text: '中央授权' },
      { key: 'B', text: '特别行政区自行决定' },
      { key: 'C', text: '国际条约授予' },
      { key: 'D', text: '地方行业组织推举' }
    ],
    answer: ['A'],
    explanation: '特别行政区高度自治权不是固有的，唯一来源是中央授权，必须依法行使并与中央全面管治权相统一。',
    source: '大直街青年2026备考宝典'
  },
  {
    id: 'ODZJ07',
    deck: 'objective',
    chapter: '第十六章 中国特色大国外交',
    examWeight: 1,
    priorityTag: '16章场景单选',
    isMulti: false,
    question: '倡导不同文明平等对话、交流互鉴，直接对应人类命运共同体“五世界”中的哪一图景？（ ）',
    options: [
      { key: 'A', text: '普遍安全' },
      { key: 'B', text: '共同繁荣' },
      { key: 'C', text: '清洁美丽' },
      { key: 'D', text: '开放包容' }
    ],
    answer: ['D'],
    explanation: '五世界一一对应：政治对话协商→持久和平；安全共建共享→普遍安全；经济合作共赢→共同繁荣；文化交流互鉴→开放包容；生态低碳→清洁美丽。',
    source: '大直街青年2026备考宝典'
  },
  {
    id: 'OMDZJ1',
    deck: 'objective',
    chapter: '第二章 中国式现代化',
    examWeight: 1,
    priorityTag: '超高能防串台多选',
    isMulti: true,
    question: '下列各项中，属于中国式现代化“本质要求”（九条）而非仅属于“五个中国特色”的是（ ）。',
    options: [
      { key: 'A', text: '实现高质量发展' },
      { key: 'B', text: '走和平发展道路' },
      { key: 'C', text: '丰富人民精神世界' },
      { key: 'D', text: '促进人与自然和谐共生' }
    ],
    answer: ['A', 'C', 'D'],
    explanation: '超经典防串台多选！“走和平发展道路”属于五个中国特色；“实现高质量发展”“丰富人民精神世界”“促进人与自然和谐共生”均在九条本质要求之列（注：人与自然和谐共生在两组里都有）。',
    source: '大直街青年2026备考宝典'
  },
  {
    id: 'OMDZJ2',
    deck: 'objective',
    chapter: '第九章 全面依法治国',
    examWeight: 1,
    priorityTag: '定语精准防坑多选',
    isMulti: true,
    question: '关于中国特色社会主义法治体系的五大子体系，下列定语搭配完全正确的是（ ）。',
    options: [
      { key: 'A', text: '高效的法治实施体系' },
      { key: 'B', text: '严密的法治监督体系' },
      { key: 'C', text: '完备的法治保障体系' },
      { key: 'D', text: '完善的党内法规体系' }
    ],
    answer: ['A', 'B', 'D'],
    explanation: '定语精准排雷：五大体系标准搭配为“完备的法律规范体系、高效的法治实施体系、严密的法治监督体系、有力的法治保障体系、完善的党内法规体系”。C项把“有力”错配成“完备”，必排除！',
    source: '大直街青年2026备考宝典'
  },
  {
    id: 'OMDZJ3',
    deck: 'objective',
    chapter: '第四章 坚持以人民为中心',
    examWeight: 1,
    priorityTag: '场景判断多选',
    isMulti: true,
    question: '下列材料事实中，可以直接用来论证“发展成果由人民共享”的是（ ）。',
    options: [
      { key: 'A', text: '政府与高校为困难家庭学生提供国家助学金' },
      { key: 'B', text: '某制造企业更换新设备后单班产量提高 15%' },
      { key: 'C', text: '地方为偏远乡镇开通基本医疗巡回服务专线' },
      { key: 'D', text: '某科研团队申请了一项新型材料发明专利' }
    ],
    answer: ['A', 'C'],
    explanation: '助学金与偏远乡镇基本医疗服务直接体现发展成果惠及群众；产量提高与专利申请体现创新与效率，本身未直接说明成果分配。',
    source: '大直街青年2026备考宝典'
  },

  // ==================== 补齐第 14 章高频单选（3 题，消除 14 章单选空白） ====================
  {
    id: 'OR14S1',
    deck: 'objective',
    chapter: '第十四章 国防和军队建设',
    examWeight: 1,
    priorityTag: '14章高频单选',
    isMulti: false,
    question: '人民军队的建军之本、强军之魂是（ ）。',
    options: [
      { key: 'A', text: '党对人民军队的绝对领导' },
      { key: 'B', text: '武器装备现代化' },
      { key: 'C', text: '联合作战指挥体制' },
      { key: 'D', text: '国防动员体系' }
    ],
    answer: ['A'],
    explanation: '教材第十四章高频单选：党对人民军队的绝对领导是人民军队建军之本、强军之魂，听党指挥是强军目标的灵魂。',
    source: '第14章核心补齐'
  },
  {
    id: 'OR14S2',
    deck: 'objective',
    chapter: '第十四章 国防和军队建设',
    examWeight: 1,
    priorityTag: '14章高频单选',
    isMulti: false,
    question: '党在新时代的强军目标中，反映军队根本职能和军队建设根本指向的“核心”是（ ）。',
    options: [
      { key: 'A', text: '听党指挥' },
      { key: 'B', text: '能打胜仗' },
      { key: 'C', text: '作风优良' },
      { key: 'D', text: '依法治军' }
    ],
    answer: ['B'],
    explanation: '听党指挥是灵魂，能打胜仗是核心，作风优良是保证。',
    source: '第14章核心补齐'
  },
  {
    id: 'OR14S3',
    deck: 'objective',
    chapter: '第十四章 国防和军队建设',
    examWeight: 1,
    priorityTag: '14章高频单选',
    isMulti: false,
    question: '按照国防和军队现代化新“三步走”战略安排，到 2035 年的目标是（ ）。',
    options: [
      { key: 'A', text: '基本实现机械化' },
      { key: 'B', text: '实现建军一百年奋斗目标' },
      { key: 'C', text: '基本实现国防和军队现代化' },
      { key: 'D', text: '全面建成世界一流军队' }
    ],
    answer: ['C'],
    explanation: '2020 基本实现机械化/信息化重大进展 → 2027 建军一百年目标 → 2035 基本实现国防和军队现代化 → 本世纪中叶全面建成世界一流军队。',
    source: '第14章核心补齐'
  }
];
