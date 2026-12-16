/* 不含画面的入口：只有评估计算，可在宿主的任意代码里调用（不引入 Three.js 与样式）。 */
export { REPORT_VERSION, stationReport, sceneList, defaultParams } from './report.js';
export { SCENES } from './scenes/index.js';
export { assess, DIMENSIONS, CHECKLIST, GRADES, GRADE_CUTS } from './standard.js';
export { buildProposal, crimeWindow, worstCycle, WINDOW_MODEL } from './proposal.js';
export { sosPoints, nearestDist, reachSeconds, isBlind, blindMap, pushExposed, barrierName } from './defense.js';
export { translate } from './i18n.js';
