/* SafeFlow 地铁空间安全检查体系 v0.1 —— 纯函数，不依赖 Three.js。
   五个维度、每项五档（A–E），把各场景已有的模拟指标归到同一张检查表里。
   每个检查项都标明分档依据的类型：
     规范 = 分档直接取自设计规范的限值
     文献 = 分档取自公开研究的分级
     假设 = 没有可直接引用的限值，分档是本项目的暂定值，需要校准
   所有输入都是模拟值，评级只用于方案之间的相对比较。 */

export const VERSION = 'v0.1';
export const GRADES = ['E', 'D', 'C', 'B', 'A'];           // 下标 = 档位 0..4
export const GRADE_CUTS = [85, 70, 55, 40];                // 总分 ≥85 A，≥70 B，≥55 C，≥40 D，其余 E

export const REFS = {
  fruin: 'Fruin (1971)《Pedestrian Planning and Design》服务水平分级',
  still: 'Still (2014)《Introduction to Crowd Science》',
  newman: 'Newman (1972)《Defensible Space》',
  jeffery: 'Jeffery (1971) CPTED 通过环境设计预防犯罪',
  clarke: 'Clarke (1997) 情境犯罪预防',
  cohen: 'Cohen & Felson (1979) 日常活动理论',
  aha: '美国心脏协会（AHA）公共除颤点布置建议：取用往返约 3 分钟',
  gb50157: 'GB 50157《地铁设计规范》',
  gb51298: 'GB 51298《地铁设计防火标准》',
  nfpa130: 'NFPA 130 轨道交通系统标准',
  jin: 'Jin (1978–2002) 烟气中步行速度研究',
};

export const DIMENSIONS = [
  { id: 'fall', name: '坠落与跌倒防护', weight: 30, theory: '用物理阻隔增加作案难度、降低后果（情境犯罪预防：目标加固）', refs: ['clarke', 'gb50157'] },
  { id: 'watch', name: '自然监视与视线', weight: 20, theory: '被看见的空间更难下手：消除立柱、转角后的视线盲区', refs: ['newman', 'jeffery'] },
  { id: 'help', name: '求助与急救可达', weight: 15, theory: '“有能力的守护者”能否及时到场，急救设备能否及时取到', refs: ['cohen', 'aha'] },
  { id: 'crowd', name: '拥挤与流线冲突', weight: 20, theory: '密度越高越难躲避、越难察觉异常，对冲流线制造推挤', refs: ['fruin', 'still'] },
  { id: 'evac', name: '疏散与应急韧性', weight: 15, theory: '事件发生后，人能否在可耐受时间内离开', refs: ['nfpa130', 'gb51298'] },
];

/* 站立/排队区单格密度（人/㎡）：Fruin 排队服务水平 A–B / C / D / E / F 的分界 */
export const FRUIN_QUEUE = [1.08, 1.54, 3.59, 5.38];
/* 行走区平均密度（人/㎡）：Fruin 通道服务水平 A–B / C / D / E / F 的分界 */
export const FRUIN_WALK = [0.43, 0.72, 1.08, 2.17];

const fruinQ = { type: '文献', text: 'Fruin 排队服务水平分界；此处取 1 ㎡ 单格峰值，比区域平均更严', refs: ['fruin', 'still'] };
const fruinW = { type: '文献', text: 'Fruin 通道服务水平分界（区域平均密度）', refs: ['fruin'] };
const guess = (text, refs = []) => ({ type: '假设', text, refs });

const push = { k: 'push', dim: 'fall', label: '推落暴露人数', unit: '人', cuts: [0, 5, 15, 30], critical: true,
  basis: guess('无屏蔽门且距边缘 1.5 m 内即计入；分档人数为暂定值', ['clarke']) };
const blind = { k: 'blind', dim: 'watch', label: '监控盲区占比', unit: '%', cuts: [2, 5, 10, 20],
  basis: guess('自然监视原则要求无遮挡；百分比分档为暂定值', ['newman', 'jeffery']) };
const sos = { k: 'sos', dim: 'help', label: '最远应急点距离', unit: 'm', cuts: [15, 30, 45, 60],
  basis: guess('求助呼叫点没有统一的间距限值；AED 往返 3 分钟只作上限参照', ['aha', 'cohen']) };
const cellPeak = (label = '单格最高密度') => ({ k: 'peak', dim: 'crowd', label, unit: '人/㎡', cuts: FRUIN_QUEUE, basis: fruinQ });

/* 每个场景的检查项：k 对应场景 stats.cmp 里的指标（peak 缺省时取 stats.peak）
   cuts 为 A/B/C/D 四个分界，超出即 E；d = 1 表示越大越好 */
export const CHECKLIST = {
  wait: [
    push,
    { k: 'edge', dim: 'fall', label: '边缘 1 m 内人数', unit: '人', cuts: [0, 10, 20, 35], basis: guess('人数分档为暂定值') },
    { k: 'band', dim: 'fall', label: '警戒带内人数', unit: '人', cuts: [0, 5, 10, 20], basis: guess('人数分档为暂定值') },
    blind, sos,
    { k: 'front', dim: 'crowd', label: '车门正前方人数', unit: '人', cuts: [0, 5, 12, 20], basis: guess('上下车对冲的代理指标；分档为暂定值') },
    cellPeak('站台单格最高密度'),
  ],
  board: [
    { k: 'gap', dim: 'fall', label: '缝隙踩空', unit: '次/站', cuts: [0, 2, 6, 12],
      basis: guess('规范限定的是站台与车辆的间隙宽度；踩空次数是模拟推算，分档为暂定值', ['gb50157']) },
    { k: 'pinch', dim: 'fall', label: '车门夹人', unit: '次/站', cuts: [0, 1, 2, 3], basis: guess('次数分档为暂定值') },
    { k: 'cross', dim: 'crowd', label: '上下车对冲', unit: '次/站', cuts: [0, 5, 15, 30], basis: guess('次数分档为暂定值') },
    { k: 'use', dim: 'crowd', label: '上下车总用时', unit: 's', cuts: [10, 15, 20, 30], basis: guess('停站时间的代理指标；分档为暂定值') },
    cellPeak('门口单格最高密度'),
  ],
  island: [
    push,
    { k: 'near', dim: 'fall', label: '最近乘客距边缘', unit: 'm', d: 1, cuts: [1.5, 1, 0.5, 0.25], basis: guess('1.5 m 取自本项目的推搡可及距离') },
    { k: 'band', dim: 'fall', label: '警戒带内人数', unit: '人', cuts: [0, 5, 10, 20], basis: guess('人数分档为暂定值') },
    blind, sos,
    cellPeak('站台单格最高密度'),
  ],
  retrofit: [
    push,
    { k: 'edge', dim: 'fall', label: '边缘 1 m 内人数', unit: '人', cuts: [0, 10, 20, 35], basis: guess('人数分档为暂定值') },
    blind,
    { k: 'hidden', dim: 'watch', label: '盲区滞留人数', unit: '人', cuts: [0, 5, 10, 20], basis: guess('人数分档为暂定值', ['newman']) },
    sos,
    { k: 'stair', dim: 'crowd', label: '端部楼梯聚集', unit: '人', cuts: [20, 40, 60, 80], basis: guess('人数分档为暂定值') },
    cellPeak('站台单格最高密度'),
  ],
  entrance: [
    { k: 'slip', dim: 'fall', label: '台阶湿滑风险', unit: '次/时', cuts: [20, 50, 90, 130], basis: guess('次数为模拟推算，分档为暂定值') },
    { k: 'merge', dim: 'crowd', label: '口部汇合人数', unit: '人', cuts: [5, 10, 15, 25], basis: guess('人数分档为暂定值') },
    { k: 'queue', dim: 'crowd', label: '街面排队', unit: '人', cuts: [5, 15, 30, 50], basis: guess('人数分档为暂定值') },
    { k: 'time', dim: 'crowd', label: '进站全程耗时', unit: 's', cuts: [20, 30, 45, 60], basis: guess('分档为暂定值') },
    { k: 'water', dim: 'evac', label: '台阶积水', unit: 'cm', cuts: [0, 2, 10, 20], basis: guess('分档为暂定值') },
  ],
  vertical: [
    cellPeak('梯口单格最高密度'),
    { k: 'pile', dim: 'crowd', label: '出口前缓冲密度', unit: '人/㎡', cuts: FRUIN_QUEUE, basis: { ...fruinQ, text: 'Fruin 排队服务水平分界（区域平均密度）' } },
    { k: 'wrong', dim: 'crowd', label: '逆行 / 冲突', unit: '次/分', cuts: [0, 5, 15, 30], basis: guess('次数分档为暂定值') },
    { k: 'trip', dim: 'crowd', label: '平均通行时间', unit: 's', cuts: [15, 20, 30, 45], basis: guess('分档为暂定值') },
  ],
  gates: [
    { k: 'cross', dim: 'crowd', label: '交叉区密度', unit: '人/㎡', cuts: FRUIN_WALK, basis: fruinW },
    { k: 'queue', dim: 'crowd', label: '闸机前排队', unit: '人', cuts: [20, 40, 70, 100], basis: guess('人数分档为暂定值') },
    { k: 'pass', dim: 'crowd', label: '平均通过时间', unit: 's', cuts: [15, 30, 45, 60], basis: guess('分档为暂定值') },
    cellPeak('站厅单格最高密度'),
  ],
  corridor: [
    cellPeak('通道单格最高密度'),
    { k: 'turn', dim: 'crowd', label: '转弯处密度', unit: '人/㎡', cuts: FRUIN_WALK, basis: fruinW },
    { k: 'cross', dim: 'crowd', label: '双向对冲', unit: '次/分', cuts: [0, 5, 12, 20], basis: guess('次数分档为暂定值') },
  ],
  tunnel: [
    { k: 'walk', dim: 'evac', label: '最远步行距离', unit: 'm', cuts: [244, 300, 450, 600],
      basis: { type: '规范', text: '参照 NFPA 130 横通道间距 244 m 与 GB 50157 联络通道间距 600 m；中间两档为插值', refs: ['nfpa130', 'gb50157'] } },
    { k: 'time', dim: 'evac', label: '全员到达出口', unit: 's', cuts: [360, 480, 720, 900],
      basis: guess('借用站台“6 分钟到达安全区”的时间尺度；区间隧道没有直接对应的限值', ['nfpa130', 'gb51298']) },
    { k: 'v', dim: 'evac', label: '疏散速度', unit: 'm/s', d: 1, cuts: [1.2, 1, 0.8, 0.5],
      basis: { type: '文献', text: '无烟自由步行约 1.2–1.3 m/s，刺激性烟气中降到约 0.5 m/s 以下', refs: ['jin'] } },
    { k: 'smoke', dim: 'evac', label: '烟雾覆盖长度', unit: 'm', cuts: [0, 100, 200, 300], basis: guess('分档为暂定值') },
  ],
  carinside: [
    { k: 'peak', dim: 'crowd', label: '车厢最高密度', unit: '人/㎡', cuts: [4, 5, 6, 9],
      basis: { type: '规范', text: 'GB 50157 车辆定员按 6 人/㎡、超员按 9 人/㎡；前两档为插值', refs: ['gb50157'] } },
    { k: 'nohold', dim: 'fall', label: '无扶手可抓', unit: '人', cuts: [0, 20, 50, 90], basis: guess('人数分档为暂定值') },
    { k: 'fall', dim: 'fall', label: '急刹摔倒', unit: '人', cuts: [0, 10, 30, 60], basis: guess('人数为模拟推算，分档为暂定值') },
    { k: 'blind', dim: 'watch', label: '摄像头盲区', unit: '%', cuts: [2, 5, 10, 20], basis: guess('百分比分档为暂定值', ['newman']) },
  ],
};

/* 单项分档：返回 0..4（4 = A），数值无效时返回 null */
export function levelOf(value, cuts, higherIsBetter = false) {
  if (!Number.isFinite(value)) return null;
  for (let i = 0; i < cuts.length; i++) {
    if (higherIsBetter ? value >= cuts[i] : value <= cuts[i]) return 4 - i;
  }
  return 0;
}

export function gradeOf(score) {
  for (let i = 0; i < GRADE_CUTS.length; i++) if (score >= GRADE_CUTS[i]) return GRADES[4 - i];
  return 'E';
}

/* 一票否决：关键项落到 E 档时，总评最高只能是 D */
export function capGrade(grade, vetoed) {
  return vetoed && GRADES.indexOf(grade) > 1 ? 'D' : grade;
}

const valueOf = (item, stats) => {
  const v = stats.cmp ? stats.cmp[item.k] : undefined;
  return Number.isFinite(v) ? v : item.k === 'peak' ? stats.peak : v;
};

/* 对一个场景当前的模拟结果做整张检查表的评定 */
export function assess(sceneId, stats) {
  const list = CHECKLIST[sceneId] || [];
  const items = stats ? list.map((item) => {
    const value = valueOf(item, stats);
    const level = levelOf(value, item.cuts, item.d === 1);
    return { ...item, value, level, grade: level === null ? '—' : GRADES[level] };
  }).filter((it) => it.level !== null) : [];
  const dims = [];
  const missing = [];
  let sum = 0, wsum = 0;
  for (const dim of DIMENSIONS) {
    const own = items.filter((it) => it.dim === dim.id);
    if (!own.length) { missing.push(dim); continue; }
    const score = (own.reduce((s, it) => s + it.level, 0) / own.length) * 25;
    dims.push({ ...dim, items: own, score, grade: gradeOf(score) });
    sum += score * dim.weight; wsum += dim.weight;
  }
  const score = wsum ? Math.round(sum / wsum) : 0;
  const veto = items.filter((it) => it.critical && it.level === 0);
  const assumed = items.filter((it) => it.basis.type === '假设').length;
  return { score, grade: capGrade(gradeOf(score), veto.length > 0), rawGrade: gradeOf(score), veto, dims, missing, items, assumed };
}
