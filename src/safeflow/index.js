/* SafeFlow 模块入口：宿主应用只需从这里引入。样式随入口一起带上，且全部限定在 .safeflow 之内。 */
import './style.css';

export { SafeFlowTwin } from './SafeFlowTwin.jsx';
export { default as SafeFlowApp } from './app.jsx';
export { LANGS, getLang, setLang, useLang } from './i18n.js';
export * from './headless.js';
