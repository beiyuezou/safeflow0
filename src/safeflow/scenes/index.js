/* 场景注册表 —— 新增场景只改这个文件 + 加一个同名模块。
   每一项：
     id/name/sub   场景标识与标题
     params        左侧可调参数（t: seg 分段 | toggle 开关 | action 一次性按钮）
     worst         “最不利配置”，分屏对比的左屏用它
     cmp           对比指标（d: 0 = 越小越好，1 = 越大越好）
     hint          一句话解释当前参数为什么危险
     build         (flow, params) => Sim 实例；flow = off|peak
   新场景同时需要在 app.jsx 与 views/index.jsx 注册呈现。 */

import WaitSim from './wait.js';
import BoardSim from './board.js';
import IslandSim from './island.js';
import RetrofitSim from './retrofit.js';
import EntranceSim from './entrance.js';
import VerticalSim from './vertical.js';
import GatesSim from './gates.js';
import CorridorSim from './corridor.js';
import TunnelSim from './tunnel.js';
import CarSim from './car.js';

export const SCENES = [
  {
    id: 'wait', name: '站台等车', sub: '80 m 站台 · 6 处车门投影',
    params: [
      { k: 'screen', t: 'seg', label: '屏蔽门', opts: [['none', '无'], ['half', '半高 1.5 m'], ['full', '全高']], def: 'half' },
      { k: 'guide', t: 'toggle', label: '候车引导线', desc: '把等车的人拉到门两侧', def: true },
      { k: 'sos', t: 'seg', label: '应急点 SOS+AED', opts: [[0, '仅两端'], [40, '每 40 m'], [20, '每 20 m']], def: 40 },
      { k: 'mirror', t: 'toggle', label: '立柱凸面镜', desc: '消除立柱背后的监控盲区', def: false },
    ],
    worst: { screen: 'none', guide: false, sos: 0, mirror: false },
    cmp: [
      { k: 'band', label: '警戒带内人数', unit: '人', d: 0 },
      { k: 'edge', label: '边缘 1 m 内人数', unit: '人', d: 0 },
      { k: 'front', label: '车门正前方人数', unit: '人', d: 0 },
      { k: 'push', label: '推落暴露', unit: '人', d: 0 },
      { k: 'blind', label: '监控盲区', unit: '%', d: 0 },
      { k: 'sos', label: '最远应急点', unit: 'm', d: 0 },
    ],
    hint: (p) => `${p.screen === 'none' ? '无屏蔽门，警戒带形同虚设' : p.screen === 'half' ? '半高屏蔽门挡住半个身位' : '全高屏蔽门把人群整体后推'}；${p.guide ? '引导线让人站到门两侧' : '没有引导线，人贴着车门正前方' }。`,
    build: (f, p) => new WaitSim(f, p),
  },
  {
    id: 'board', name: '上下车', sub: '站台 + 车厢 · 4 扇门 1.4 m',
    params: [
      { k: 'shape', t: 'seg', label: '站台线形', opts: [['straight', '直线 缝隙 7 cm'], ['curve', '弯道 缝隙 25 cm']], def: 'straight' },
      { k: 'pedal', t: 'toggle', label: '缝隙补偿踏板', desc: '把车门与站台之间填平', def: true },
      { k: 'marking', t: 'toggle', label: '“先下后上”标线', desc: '候车人站到门两侧', def: true },
      { k: 'chime', t: 'toggle', label: '关门提示灯与蜂鸣', def: true },
    ],
    worst: { shape: 'curve', pedal: false, marking: false, chime: false },
    cmp: [
      { k: 'use', label: '上下车总用时', unit: 's', d: 0 },
      { k: 'peak', label: '门口最高密度', unit: '人/㎡', d: 0 },
      { k: 'gap', label: '缝隙踩空', unit: '次/站', d: 0 },
      { k: 'cross', label: '上下车对冲', unit: '次/站', d: 0 },
      { k: 'pinch', label: '车门夹人', unit: '次/站', d: 0 },
    ],
    hint: (p) => `${p.shape === 'curve' ? '弯道处车门与站台缝隙最大 25 cm' : '直线站台缝隙 7 cm'}；${p.pedal ? '有踏板，缝隙被填平' : '没有踏板，脚容易踩进缝隙'}。`,
    build: (f, p) => new BoardSim(f, p),
  },
  {
    id: 'island', name: '岛式站台', sub: '120 m · 双侧轨道 · 列车每 2 分钟',
    params: [
      { k: 'width', t: 'seg', label: '站台宽度', opts: [[8, '8 m'], [10, '10 m'], [12, '12 m']], def: 10 },
      { k: 'screen', t: 'seg', label: '屏蔽门', opts: [['none', '无'], ['half', '半高 1.5 m'], ['full', '全高']], def: 'half' },
      { k: 'columns', t: 'toggle', label: '立柱', desc: '中轴线 4 根立柱，局部收窄并遮挡视线', def: true },
      { k: 'sos', t: 'seg', label: '应急点 SOS+AED', opts: [[0, '仅两端'], [40, '每 40 m'], [20, '每 20 m']], def: 40 },
      { k: 'mirror', t: 'toggle', label: '立柱凸面镜', desc: '消除立柱背后的监控盲区', def: false },
    ],
    worst: { width: 8, screen: 'none', columns: true, sos: 0, mirror: false },
    cmp: [
      { k: 'band', label: '警戒带内人数', unit: '人', d: 0 },
      { k: 'near', label: '最近乘客距边缘', unit: 'm', d: 1 },
      { k: 'peak', label: '站台最高密度', unit: '人/㎡', d: 0 },
      { k: 'push', label: '推落暴露', unit: '人', d: 0 },
      { k: 'blind', label: '监控盲区', unit: '%', d: 0 },
      { k: 'sos', label: '最远应急点', unit: 'm', d: 0 },
    ],
    hint: (p) => `宽 ${p.width} m、${p.screen === 'none' ? '无屏蔽门' : p.screen === 'half' ? '半高屏蔽门' : '全高屏蔽门'}；列车进站前人群向边缘移动。`,
    build: (f, p) => new IslandSim(f, p),
  },
  {
    id: 'retrofit', name: '老旧站台改造', sub: '60 m · 无屏蔽门原状 · 端部楼梯 · 立柱盲区',
    params: [
      { k: 'screen', t: 'seg', label: '屏蔽门改造', opts: [['none', '维持无门'], ['rope', '绳索门'], ['half', '半高 1.5 m'], ['full', '全高']], def: 'half' },
      { k: 'guide', t: 'toggle', label: '候车后移线', desc: '非楼梯人流退到 1.5 m 后，端部聚集仍需屏蔽门防护', def: true },
      { k: 'sos', t: 'seg', label: '应急点 SOS+AED', opts: [[0, '仅两端'], [30, '每 30 m'], [15, '每 15 m']], def: 30 },
      { k: 'mirror', t: 'toggle', label: '立柱凸面镜', desc: '补偿老旧立柱造成的监控遮挡', def: true },
    ],
    worst: { screen: 'none', guide: false, sos: 0, mirror: false },
    cmp: [
      { k: 'push', label: '推落暴露', unit: '人', d: 0 },
      { k: 'blind', label: '监控盲区', unit: '%', d: 0 },
      { k: 'hidden', label: '盲区滞留人数', unit: '人', d: 0 },
      { k: 'sos', label: '最远应急点', unit: 'm', d: 0 },
      { k: 'edge', label: '边缘 1 m 内人数', unit: '人', d: 0 },
      { k: 'stair', label: '端部楼梯聚集', unit: '人', d: 0 },
    ],
    hint: (p) => `${p.screen === 'none' ? '维持无屏蔽门，边缘推落暴露保留' : p.screen === 'rope' ? '轻质升降绳索门拦住边缘，列车停稳后整体升起' : p.screen === 'half' ? '半高屏蔽门阻隔站台边缘' : '全高屏蔽门形成完整隔离'}；${p.guide ? '候车后移线只引导普通候车人，端部楼梯聚集仍在' : '无后移引导，候车人可贴近边缘'}。`,
    build: (f, p) => new RetrofitSim(f, p),
  },
  {
    id: 'entrance', name: '出入口', sub: '街面 ↔ 4 m 口部 ↔ 20 级台阶 · 双向进出',
    params: [
      { k: 'width', t: 'seg', label: '出入口宽度', opts: [[3, '3 m'], [4, '4 m'], [6, '6 m']], def: 4 },
      { k: 'weather', t: 'seg', label: '天气', opts: [['sun', '晴'], ['rain', '雨'], ['storm', '暴雨']], def: 'rain' },
      { k: 'flood', t: 'toggle', label: '防淹挡板 0.8 m', def: true },
      { k: 'rail', t: 'toggle', label: '限流栏', def: false },
    ],
    worst: { width: 3, weather: 'storm', flood: false, rail: false },
    cmp: [
      { k: 'merge', label: '口部汇合人数', unit: '人', d: 0 },
      { k: 'queue', label: '街面排队', unit: '人', d: 0 },
      { k: 'slip', label: '台阶湿滑风险', unit: '次/时', d: 0 },
      { k: 'water', label: '台阶积水', unit: 'cm', d: 0 },
      { k: 'time', label: '进站全程耗时', unit: 's', d: 0 },
    ],
    hint: (p) => `进站走右侧、出站走左侧，口部双向汇合；${p.weather === 'storm' ? '暴雨：街面水正往台阶倒灌' : p.weather === 'rain' ? '雨天，台阶湿滑' : '晴天'}；${p.flood ? '挡板立着，挡住 0.8 m 以下的水' : '没有挡板'}。`,
    build: (f, p) => new EntranceSim(f, p),
  },
  {
    id: 'vertical', name: '垂直交通', sub: '上/下行扶梯 + 2.4 m 楼梯 · 高差 6 m',
    params: [
      { k: 'buffer', t: 'seg', label: '出口缓冲区', opts: [[3, '3 m'], [6, '6 m'], [10, '10 m']], def: 6 },
      { k: 'dir', t: 'seg', label: '扶梯方向', opts: [['normal', '左上行·右下行'], ['rev', '左下行·右上行']], def: 'normal' },
      { k: 'lug', t: 'toggle', label: '5% 行李 / 婴儿车', desc: '体积更大、速度更慢', def: true },
      { k: 'stop', t: 'action', label: '紧急停梯' },
    ],
    worst: { buffer: 3, dir: 'rev', lug: true },
    cmp: [
      { k: 'peak', label: '梯口最高密度', unit: '人/㎡', d: 0 },
      { k: 'pile', label: '出口前缓冲密度', unit: '人/㎡', d: 0 },
      { k: 'wrong', label: '逆行 / 冲突', unit: '次/分', d: 0 },
      { k: 'trip', label: '平均通行时间', unit: 's', d: 0 },
    ],
    hint: (p) => `出口缓冲 ${p.buffer} m：${p.buffer === 3 ? '一上到站台就堵在梯口' : p.buffer === 6 ? '人流基本能散开' : '缓冲充足，梯口不积压'}。`,
    build: (f, p) => new VerticalSim(f, p),
  },
  {
    id: 'gates', name: '站厅闸机', sub: '40 × 20 m 站厅 · 中间一排闸机',
    params: [
      { k: 'n', t: 'seg', label: '闸机数量', opts: [[4, '4 台'], [6, '6 台'], [10, '10 台']], def: 6 },
      { k: 'split', t: 'seg', label: '进出站分区', opts: [['mix', '混合'], ['sep', '分开']], def: 'sep' },
      { k: 'flip', t: 'toggle', label: '可切换方向闸机', desc: '高峰自动多开进站方向', def: true },
      { k: 'limit', t: 'toggle', label: '高峰限流栏', def: false },
    ],
    worst: { n: 4, split: 'mix', flip: false, limit: false },
    cmp: [
      { k: 'queue', label: '闸机前排队', unit: '人', d: 0 },
      { k: 'cross', label: '交叉区密度', unit: '人/㎡', d: 0 },
      { k: 'pass', label: '平均通过时间', unit: 's', d: 0 },
    ],
    hint: (p) => p.split === 'mix' ? '混合分区：进站和出站的人在闸机两侧交叉。' : '分开分区：左侧闸组进站、右侧出站，交叉区消失。',
    build: (f, p) => new GatesSim(f, p),
  },
  {
    id: 'corridor', name: '换乘通道', sub: '150 m · 90° 转弯 · 双向人流',
    params: [
      { k: 'width', t: 'seg', label: '通道宽度', opts: [[3, '3 m'], [5, '5 m'], [8, '8 m']], def: 5 },
      { k: 'mode', t: 'seg', label: '通行方式', opts: [['mix', '双向混行'], ['barrier', '隔栏单向']], def: 'barrier' },
      { k: 'second', t: 'toggle', label: '加开第二条通道', def: true },
    ],
    worst: { width: 3, mode: 'mix', second: false },
    cmp: [
      { k: 'peak', label: '通道最高密度', unit: '人/㎡', d: 0 },
      { k: 'turn', label: '转弯处密度', unit: '人/㎡', d: 0 },
      { k: 'cross', label: '双向对冲', unit: '次/分', d: 0 },
    ],
    hint: (p) => `宽 ${p.width} m、${p.mode === 'mix' ? '双向混行，正反人流在同一条带子里对冲' : '中间隔栏，各走各的一侧'}；${p.second ? '两条通道分流' : '只有一条通道'}。`,
    build: (f, p) => new CorridorSim(f, p),
  },
  {
    id: 'tunnel', name: '区间隧道疏散', sub: '800 m 隧道 · 列车迫停 · 烟雾',
    params: [
      { k: 'platform', t: 'toggle', label: '疏散平台', desc: '隧道一侧 1.2 m 高架走道', def: true },
      { k: 'exit', t: 'seg', label: '最近出口距离', opts: [[200, '200 m'], [400, '400 m']], def: 200 },
      { k: 'fans', t: 'toggle', label: '排烟风机', desc: '把烟雾推向一侧', def: true },
      { k: 'light', t: 'toggle', label: '应急照明', def: true },
    ],
    worst: { platform: false, exit: 400, fans: false, light: false },
    cmp: [
      { k: 'time', label: '全员到达出口', unit: 's', d: 0 },
      { k: 'smoke', label: '烟雾覆盖长度', unit: 'm', d: 0 },
      { k: 'walk', label: '最远步行距离', unit: 'm', d: 0 },
      { k: 'v', label: '疏散速度', unit: 'm/s', d: 1 },
    ],
    hint: (p) => `${p.platform ? '有疏散平台，乘客抬高 1.2 m 沿侧边走道撤离' : '无疏散平台，只能下到道床撤离，速度大打折'}；最近出口 ${p.exit} m。`,
    build: (f, p) => new TunnelSim(f, p),
  },
  {
    id: 'carinside', name: '车厢内部', sub: '20 × 3 m · 纵向座椅 · 吊环',
    params: [
      { k: 'load', t: 'seg', label: '满载率', opts: [[50, '50%'], [100, '100%'], [150, '150%']], def: 100 },
      { k: 'rail', t: 'seg', label: '扶手数量', opts: [['few', '少'], ['std', '标准'], ['many', '多']], def: 'std' },
      { k: 'cams', t: 'seg', label: '监控摄像头', opts: [[2, '2 个'], [4, '4 个']], def: 4 },
      { k: 'brake', t: 'action', label: '急刹事件' },
    ],
    worst: { load: 150, rail: 'few', cams: 2 },
    cmp: [
      { k: 'peak', label: '车厢最高密度', unit: '人/㎡', d: 0 },
      { k: 'nohold', label: '无扶手可抓', unit: '人', d: 0 },
      { k: 'blind', label: '摄像头盲区', unit: '%', d: 0 },
      { k: 'fall', label: '急刹摔倒', unit: '人', d: 0 },
    ],
    hint: (p) => `${p.load}% 满载率、扶手${p.rail === 'few' ? '偏少' : p.rail === 'many' ? '充足' : '标准'}；${p.cams} 个摄像头，${p.cams === 2 ? '车厢两端有盲区' : '基本无死角'}。`,
    build: (f, p) => new CarSim(f, p),
  },
];
