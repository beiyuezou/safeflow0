import React from 'react';
import { DIMENSIONS, GRADES, GRADE_CUTS, REFS, VERSION } from './standard.js';
import { joinList, t } from './i18n.js';

export const GRADE_COLOR = { A: '#22c55e', B: '#84cc16', C: '#eab308', D: '#f97316', E: '#ef4444' };
const TYPE_CLASS = { 规范: 'code', 文献: 'lit', 假设: 'guess' };
const num = (v) => (Number.isInteger(v) ? v : Math.abs(v) < 10 ? v.toFixed(2) : Math.round(v));
const band = (it) => {
  const [a, , , d] = it.cuts;
  return it.d === 1 ? `A ≥ ${a} · E < ${d}` : `A ≤ ${a} · E > ${d}`;
};

/* 检查表面板：当前配置的逐项评定，旁边带最不利配置的评级作参照 */
export function Checklist({ scene, now, base, onClose }) {
  const refs = [...new Set([...now.dims.flatMap((d) => d.refs), ...now.items.flatMap((it) => it.basis.refs)])];
  return (
    <div className="ckMask" onClick={onClose}>
      <div className="ck" role="dialog" aria-label={t('空间安全检查表')} onClick={(e) => e.stopPropagation()}>
        <div className="ckHead">
          <div>
            <b>{t('空间安全检查表')}</b>
            <em>{t('{scene} · 检查体系 {v}', { scene: scene.name, v: VERSION })}</em>
          </div>
          <button onClick={onClose} aria-label={t('关闭检查表')}>×</button>
        </div>

        <div className="ckSum">
          <div className="ckGrade" style={{ color: GRADE_COLOR[now.grade], borderColor: GRADE_COLOR[now.grade] + '66' }}>{now.grade}</div>
          <div className="ckSumTxt">
            <b>{now.score} <small>{t('/ 100 · 当前配置')}</small></b>
            {base && <span>{t('最不利配置')} <i style={{ color: GRADE_COLOR[base.grade] }}>{base.grade}</i> {t('{n} 分', { n: base.score })}</span>}
            {now.veto.length > 0 && <span className="ckVeto">{t('一票否决：{items}为 E 档，总评最高 D', { items: joinList(now.veto.map((v) => v.label)) })}</span>}
          </div>
        </div>

        <div className="ckBody">
          {now.dims.map((d) => (
            <section key={d.id} className="ckDim">
              <header>
                <b>{t(d.name)}</b>
                <span>{t('权重 {w}', { w: d.weight })}</span>
                <i style={{ color: GRADE_COLOR[d.grade] }}>{d.grade} · {Math.round(d.score)}</i>
              </header>
              <p>{t(d.theory)}</p>
              <ul>
                {d.items.map((it) => (
                  <li key={it.k}>
                    <div className="ckRow">
                      <span className="ckLv" style={{ background: GRADE_COLOR[it.grade] }}>{it.grade}</span>
                      <span className="ckLabel">{t(it.label)}{it.critical && <em>{t('关键项')}</em>}</span>
                      <b>{num(it.value)}<small>{t(it.unit)}</small></b>
                    </div>
                    <div className="ckWhy">
                      <span className={'ckType ' + TYPE_CLASS[it.basis.type]}>{t(it.basis.type)}</span>
                      {t(it.basis.text)}<i>{band(it)}</i>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ))}

          {now.missing.length > 0 && (
            <section className="ckDim ckMiss">
              <header><b>{t('本场景尚未覆盖')}</b></header>
              <p>{t('{dims}——这些维度在本场景没有对应的模拟指标，未计入总分。', { dims: joinList(now.missing.map((d) => d.name)) })}</p>
            </section>
          )}

          <section className="ckDim ckNote">
            <header><b>{t('评分方法')}</b></header>
            <p>{t('每项按 A–E 五档计 4–0 分；同一维度取平均，再按权重（{w}）加权成 0–100 分，只在本场景覆盖的维度之间分配。总分 ≥{a} 为 A、≥{b} 为 B、≥{c} 为 C、≥{d} 为 D，其余为 {e}。关键项落到 E 档时，总评最高为 D。', { w: joinList(DIMENSIONS.map((d) => `${t(d.name)} ${d.weight}`)), a: GRADE_CUTS[0], b: GRADE_CUTS[1], c: GRADE_CUTS[2], d: GRADE_CUTS[3], e: GRADES[0] })}</p>
            <p>{t('本表 {n} 项中有 {m} 项的分档是暂定假设，权重也是暂定值，都需要用实测数据或专家评议校准。输入全部是模拟值，评级只用于方案之间的比较，不是对真实车站的安全结论。', { n: now.items.length, m: now.assumed })}</p>
          </section>

          <section className="ckDim ckNote">
            <header><b>{t('依据来源')}</b></header>
            <ol>{refs.map((r) => <li key={r}>{t(REFS[r])}</li>)}</ol>
            <p>{t('以上来源的具体条文和限值请以原文为准。')}</p>
          </section>
        </div>
      </div>
    </div>
  );
}
