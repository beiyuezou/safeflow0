/* 中英文切换 —— 只属于呈现层。
   模拟、检查体系、建议书等纯函数模块始终产出中文原文；界面在渲染时用 t() 换成当前语言。
   词典 i18n-en.js 以中文原文为键；带 {占位} 的键同时充当模板，
   用来翻译纯函数里拼出来的句子（例如“第 3 级台阶”）。 */
import { useSyncExternalStore } from 'react';
import { EN } from './i18n-en.js';

export const LANGS = [['zh', '中', '中文'], ['en', 'EN', 'English']];
export const TITLES = { zh: 'SafeFlow · 地铁站 3D 空间风险模拟器', en: 'SafeFlow · 3D Metro Spatial Risk Simulator' };
const STORE_KEY = 'safeflow.lang';
const HAN = /[\u3400-\u9fff]/;

/* 面向英文读者：没有保存过选择时默认英文 */
let lang = 'en';
try {
  const saved = typeof window !== 'undefined' ? window.localStorage.getItem(STORE_KEY) : null;
  if (saved === 'zh' || saved === 'en') lang = saved;
} catch { /* 无痕模式等读不到存储时用默认值 */ }

const listeners = new Set();
const subscribe = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };

export const getLang = () => lang;
export function setLang(next) {
  if ((next !== 'zh' && next !== 'en') || next === lang) return;
  lang = next;
  try { window.localStorage.setItem(STORE_KEY, next); } catch { /* 存不了也照常切换 */ }
  listeners.forEach((fn) => fn());
}
export const useLang = () => useSyncExternalStore(subscribe, getLang, () => 'en');

const fill = (tpl, vars) => tpl.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m));
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/* 模板键 → 正则；字面部分长的排前面，避免短模板抢先匹配 */
const PATTERNS = Object.keys(EN).filter((k) => /\{\w+\}/.test(k) && !k.includes('|')).map((k) => {
  const names = [];
  const src = k.split(/(\{\w+\})/).map((part) => {
    const m = /^\{(\w+)\}$/.exec(part);
    if (!m) return esc(part);
    names.push(m[1]);
    return '(.+?)';
  }).join('');
  return { re: new RegExp('^' + src + '$'), names, out: EN[k], weight: k.replace(/\{\w+\}/g, '').length };
}).sort((a, b) => b.weight - a.weight);

const cache = new Map();
export const missing = new Set();   // 英文下没找到译文的原文，供测试与浏览器检查读取

function toEnglish(text) {
  if (Object.prototype.hasOwnProperty.call(EN, text)) return EN[text];
  if (cache.has(text)) return cache.get(text);
  let out = null;
  for (const p of PATTERNS) {
    const m = p.re.exec(text);
    if (!m) continue;
    const vars = {};
    p.names.forEach((n, i) => { vars[n] = translate(m[i + 1], undefined, 'en'); });
    out = fill(p.out, vars);
    break;
  }
  if (out === null) { missing.add(text); out = text; }
  if (cache.size > 2000) cache.clear();
  cache.set(text, out);
  return out;
}

/* translate(原文)：按词典或模板翻译；translate(模板, 变量)：先取对应语言的模板再代入 */
export function translate(text, vars, to = lang) {
  if (typeof text !== 'string') return text;
  if (vars) {
    const tpl = to === 'en' && Object.prototype.hasOwnProperty.call(EN, text) ? EN[text] : text;
    if (to === 'en' && tpl === text && HAN.test(text)) missing.add(text);
    const shown = {};
    for (const k of Object.keys(vars)) shown[k] = translate(vars[k], undefined, to);
    return fill(tpl, shown);
  }
  if (to !== 'en' || !HAN.test(text)) return text;
  return toEnglish(text);
}
export const t = (text, vars) => translate(text, vars);

/* 同一个词在不同位置译法不同时（如左侧图标条的缩写），用“位置|原文”作键 */
export function tc(ctx, text) {
  const key = ctx + '|' + text;
  return lang === 'en' && Object.prototype.hasOwnProperty.call(EN, key) ? EN[key] : t(text);
}

/* 并列项：中文用顿号，英文用逗号 */
export const joinList = (items) => items.map((s) => t(s)).join(lang === 'en' ? ', ' : '、');
