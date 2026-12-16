import React, { useEffect, useState } from 'react';
import { REFS } from './standard.js';
import { GRADE_COLOR } from './Checklist.jsx';
import { buildProposal, COST_LEVELS, improvement } from './proposal.js';
import { t } from './i18n.js';

const num = (v) => (!Number.isFinite(v) ? '—' : Number.isInteger(v) ? v : Math.abs(v) < 10 ? v.toFixed(1) : Math.round(v));
/* 2% 以内的差别是人群抖动造成的，不当作改善或变差 */
const flat = (p) => p === null || Math.abs(p) <= 2;
const pctText = (p) => (p === null ? t('原状已为 0') : flat(p) ? t('基本持平') : p > 0 ? t('改善 {p}%', { p }) : t('变差 {p}%', { p: -p }));
const pctClass = (p) => (flat(p) ? '' : p > 0 ? ' good' : ' bad');

/* 站台平面示意：1 m = 10 px，上方是轨道，下方是后墙 */
function Plan({ run, title, grade }) {
  const L = run.layout;
  if (!L || !run.snap) return null;
  const S = 10, top = 18;
  const X = (x) => (x - L.x0) * S, Y = (z) => top + (z - L.z0) * S;
  const w = (L.x1 - L.x0) * S, h = (L.z1 - L.z0) * S;
  const open = L.screen === 'none';
  return (
    <figure className="ppPlan">
      <figcaption><b>{t(title)}</b><i style={{ color: GRADE_COLOR[grade] }}>{t('{g} 级', { g: grade })}</i></figcaption>
      <svg viewBox={`0 0 ${w} ${top + h + 6}`} role="img" aria-label={t('{title}站台平面示意', { title })}>
        <rect x="0" y="0" width={w} height={top} fill="#05080d" />
        <path d={`M0 6H${w}M0 12H${w}`} stroke="#33455a" strokeWidth="1" />
        <rect x="0" y={top} width={w} height={h} fill="#111a26" />
        {open && <rect x="0" y={top} width={w} height={1.5 * S} fill="rgba(239,68,68,.2)" />}
        {L.guide && <path d={`M0 ${Y(1.5)}H${w}`} stroke="#facc15" strokeWidth="1.2" strokeDasharray="7 5" />}
        {L.blindCells.map((c, i) => <rect key={i} x={X(c.x) - 5} y={Y(c.z) - 5} width="10" height="10" fill="rgba(139,92,246,.42)" />)}
        {L.doors.map((d) => <path key={d} d={`M${X(d) - 7} ${top}H${X(d) + 7}`} stroke="#93a7bd" strokeWidth="3" />)}
        <path d={`M0 ${top}H${w}`} stroke={open ? '#ef4444' : '#22c55e'} strokeWidth={open ? 1.2 : 2.6} strokeDasharray={L.screen === 'half' ? '10 3' : L.screen === 'rope' ? '2 3' : ''} />
        {run.snap.map((a, i) => (
          <circle key={i} cx={X(a.x)} cy={Y(a.z)} r="1.9" fill={a.exposed ? '#ef4444' : a.blind ? '#c4b5fd' : '#7f93a9'} opacity={a.exposed || a.blind ? 1 : 0.75} />
        ))}
        {L.cols.map((c, i) => (
          <g key={i}>
            <circle cx={X(c.x)} cy={Y(c.z)} r="4.2" fill="#3b4a5c" stroke="#5f738a" />
            {L.mirror && <circle cx={X(c.x)} cy={Y(c.z)} r="7" fill="none" stroke="#22d3ee" strokeWidth="1.2" />}
          </g>
        ))}
        {L.cams.map((c, i) => <path key={i} d={`M${X(c.x)} ${Y(c.z) - 5}l5 9h-10z`} fill="#22d3ee" />)}
        {L.sos.map((s, i) => (
          <g key={i} transform={`translate(${X(s.x)} ${Y(s.z) - 1})`}>
            <rect x="-5" y="-5" width="10" height="10" rx="2" fill="#e11d48" />
            <path d="M-3 0H3M0-3V3" stroke="#fff" strokeWidth="1.6" />
          </g>
        ))}
      </svg>
    </figure>
  );
}

const secs = (v) => (Number.isFinite(v) ? `${v.toFixed(1)} s` : '—');

function TimeTrack({ title, w, scale }) {
  const attack = w.attack || 0;
  const attackPct = (attack / scale) * 100;
  const windowPct = (w.window / scale) * 100;
  const responsePct = (w.response / scale) * 100;
  const summary = w.blocked
    ? t('{title}：{barrier}阻断直接推落路径，求助触达下限 {r}', { title, barrier: w.barrier, r: secs(w.response) })
    : t('{title}：最短推落动作 {a}，求助触达下限 {r}，作案窗口 {w}', { title, a: secs(w.attack), r: secs(w.response), w: secs(w.window) });
  return (
    <div className="ppTimeRow">
      <div className="ppTimeName"><b>{t(title)}</b><span>{w.blocked ? t('直接推落已阻断') : t('{s} 后可完成动作', { s: secs(w.attack) })}</span></div>
      <div className={'ppTimeTrack' + (w.blocked ? ' blocked' : '')} role="img" aria-label={summary}>
        {w.blocked ? <span>{t('{barrier}切断直接推落路径', { barrier: w.barrier })}</span> : (
          <>
            <i className="attack" style={{ width: attackPct + '%' }} />
            <i className="open" style={{ left: attackPct + '%', width: windowPct + '%' }} />
            <b style={{ left: responsePct + '%' }} />
          </>
        )}
      </div>
      <div className="ppTimeReach"><b>{secs(w.response)}</b><span>{t('求助触达')}</span></div>
    </div>
  );
}

function WindowSection({ d }) {
  const bw = d.base.window, nw = d.now.window;
  const scale = Math.max(1, ...d.windowRows.map((r) => r.response));
  const cards = [
    { k: 'attack', label: '下手难度', sub: '最短推落动作时间 · 越长越难', base: bw.attack, cur: nw.attack,
      value: nw.blocked ? t('物理阻断') : secs(nw.attack), pct: nw.blocked ? 100 : improvement(bw.attack, nw.attack, true) },
    { k: 'response', label: '被制止时间 · 空间下限', sub: '最远乘客走到 SOS / AED · 越短越好', base: bw.response, cur: nw.response,
      value: secs(nw.response), pct: improvement(bw.response, nw.response) },
    { k: 'window', label: '作案窗口', sub: '求助触达 − 推落动作 · 越短越好', base: bw.window, cur: nw.window,
      value: nw.blocked ? t('已切断') : secs(nw.window), pct: improvement(bw.window, nw.window) },
  ];
  return (
    <section className="ppSec ppWindowSec">
      <h3>{t('作案窗口时间对比')}<small>{t('不同方案下的下手难度与求助触达')}</small></h3>
      <div className="ppWindowCards">
        {cards.map((c) => (
          <article key={c.k} className="ppWindowCard">
            <span>{t(c.label)}</span>
            <b>{c.value}</b>
            <em>{t('原状 {v}', { v: secs(c.base) })}</em>
            <i className={'ppPct' + pctClass(c.pct)}>{c.k === 'attack' && nw.blocked ? t('直接推落路径已切断') : pctText(c.pct)}</i>
            <small>{t(c.sub)}</small>
          </article>
        ))}
      </div>

      <div className="ppTimeCompare">
        <TimeTrack title={t('原状')} w={bw} scale={scale} />
        <TimeTrack title={t('当前配置')} w={nw} scale={scale} />
        <div className="ppTimeLegend">
          <span><i className="attack" />{t('最短推落动作')}</span>
          <span><i className="open" />{t('作案窗口')}</span>
          <span><i className="reach" />{t('求助触达时刻')}</span>
        </div>
      </div>

      <div className="ppWindowTableWrap">
        <table className="ppWindowTable">
          <thead><tr><th>{t('改造方案')}</th><th>{t('推落动作')}</th><th>{t('求助触达')}<small>{t('空间下限')}</small></th><th>{t('作案窗口')}</th></tr></thead>
          <tbody>
            {d.windowRows.map((r) => (
              <tr key={r.id} className={r.current ? 'cur' : ''}>
                <td><b>{t(r.name)}</b>{r.current && <em>{t('当前')}</em>}<small>{t(r.note)}</small></td>
                <td>{r.blocked ? t('物理阻断') : secs(r.attack)}</td>
                <td>{secs(r.response)}</td>
                <td className={r.blocked ? 'good' : ''}>{r.blocked ? t('已切断') : secs(r.window)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="ppAssumption">
        <span className="ckType guess">{t('假设')}</span>
        <p>{t('无屏蔽门时，最短推落动作暂定为 {a} s；有后移线时，再按 {v} m/s 穿越 {d} m 缓冲区。求助触达按一个周期内“最远乘客到最近 SOS / AED”的距离计算。', { a: d.windowModel.pushAction, v: d.windowModel.approachSpeed, d: d.windowModel.bufferDepth })}</p>
        <p>{t('当前配置仍有 {b}% 监控盲区、最多 {h} 人在盲区滞留；它会影响发现机会，但不硬折算成没有依据的秒数。实际发现、报警、站务到场与列车制动尚未建模，因此“求助触达”不是事件一定在该秒数被制止的承诺。', { b: nw.blind, h: nw.hidden })}</p>
      </div>
    </section>
  );
}

export function Proposal({ scene, flow, params, onApply, onClose }) {
  const [data, setData] = useState(null);
  /* 推演要跑几套配置，先把面板画出来再算，避免点击后没有反应 */
  useEffect(() => {
    setData(null);
    const id = setTimeout(() => setData(buildProposal(scene, flow, params)), 40);
    return () => clearTimeout(id);
  }, [scene, flow, params]);

  const flowName = flow === 'peak' ? '高峰' : '平峰';
  return (
    <div className="ckMask" onClick={onClose}>
      <div className="ck pp" role="dialog" aria-label={t('智能改造建议书')} onClick={(e) => e.stopPropagation()}>
        <div className="ckHead">
          <div>
            <b>{t('智能改造建议书')}</b>
            <em>{t('{scene} · {flow}客流 · 模拟推演', { scene: scene.name, flow: flowName })}</em>
          </div>
          <button onClick={onClose} aria-label={t('关闭建议书')}>×</button>
        </div>
        {!data ? (
          <div className="ppWait" role="status"><i />{t('正在推演原状、当前配置和各项对策…')}</div>
        ) : (
          <Body d={data} params={params} onApply={onApply} />
        )}
      </div>
    </div>
  );
}

function Body({ d, onApply }) {
  const b = d.base.audit, n = d.now.audit;
  const rec = d.stages.find((s) => s.id === d.recommended);
  const max = Math.max(...d.stages.map((s) => s.audit.score), b.score, 1);
  const refs = [...new Set(d.measures.map((m) => m.ref))];
  return (
    <div className="ckBody ppBody">
      <section className="ppHero">
        <div className="ppLeap">
          <div className="ppG" style={{ color: GRADE_COLOR[b.grade], borderColor: GRADE_COLOR[b.grade] + '66' }}>
            <b>{b.grade}</b><span>{t('{n} 分', { n: b.score })}</span><em>{t('原状')}</em>
          </div>
          <div className="ppArrow"><b>{d.gain > 0 ? '+' + d.gain : d.gain}</b><i /></div>
          <div className="ppG" style={{ color: GRADE_COLOR[n.grade], borderColor: GRADE_COLOR[n.grade] + '66' }}>
            <b>{n.grade}</b><span>{t('{n} 分', { n: n.score })}</span><em>{t('当前配置')}</em>
          </div>
        </div>
        <p className="ppLead">
          {d.unchanged
            ? t('当前就是无屏蔽门的原状配置。下面的分步路线给出可以逐级套用的方案。')
            : t('按当前配置，空间安全评级从 {bg} 级 {bs} 分变为 {ng} 级 {ns} 分。', { bg: b.grade, bs: b.score, ng: n.grade, ns: n.score })}
          {d.vetoBase && !d.vetoNow && <span className="ppOk">{t('推落暴露的一票否决已解除。')}</span>}
          {d.vetoNow && <span className="ppBad">{t('推落暴露仍在最差档，总评最高只能到 D——需要屏蔽门或绳索门这类物理阻隔才能解除。')}</span>}
        </p>
      </section>

      <section className="ppSec">
        <h3>{t('站台平面对比')}<small>{t('取边缘人数最多的时刻')}</small></h3>
        <Plan run={d.base} title={t('原状')} grade={b.grade} />
        <Plan run={d.now} title={t('当前配置')} grade={n.grade} />
        <div className="ppLegend">
          <span><i style={{ background: '#ef4444' }} />{t('推落暴露的人')}</span>
          <span><i style={{ background: '#c4b5fd' }} />{t('盲区里的人')}</span>
          <span><i style={{ background: 'rgba(139,92,246,.6)' }} />{t('监控盲区')}</span>
          <span><i style={{ background: '#e11d48' }} />{t('应急点')}</span>
          <span><i style={{ background: '#22d3ee' }} />{t('监控点 / 凸面镜')}</span>
          <span><i style={{ background: '#22c55e' }} />{t('屏蔽门 / 绳索门')}</span>
          <span><i style={{ background: '#facc15' }} />{t('候车后移线')}</span>
        </div>
      </section>

      <section className="ppSec">
        <h3>{t('问题诊断')}<small>{t('原状里落到 D、E 档的检查项')}</small></h3>
        {d.diagnosis.length === 0 ? <p className="ppNone">{t('原状没有落到 D、E 档的检查项。')}</p> : (
          <ol className="ppDiag">
            {d.diagnosis.map((it) => (
              <li key={it.k}>
                <span className="ckLv" style={{ background: GRADE_COLOR[it.grade] }}>{it.grade}</span>
                <div>
                  <b>{t(it.label)}{it.critical && <em>{t('关键项')}</em>}</b>
                  <p>{t(it.text)}</p>
                </div>
              </li>
            ))}
          </ol>
        )}
      </section>

      <WindowSection d={d} />

      <section className="ppSec">
        <h3>{t('指标提升')}<small>{t('原状 → 当前配置，一个进站周期内的最不利值')}</small></h3>
        <div className="ppKpis">
          {d.kpis.map((k) => {
            const top = Math.max(k.base, k.cur, 1e-9);
            return (
              <div key={k.k} className="ppKpi">
                <div className="ppKpiHead"><span>{t(k.label)}</span><b className={'ppPct' + pctClass(k.pct)}>{pctText(k.pct)}</b></div>
                <div className="ppBar"><i className="was" style={{ width: (k.base / top) * 100 + '%' }} /><em>{num(k.base)} {t(k.unit)}{k.baseNote && ` · ${t(k.baseNote)}`}</em></div>
                <div className="ppBar"><i className="now" style={{ width: (k.cur / top) * 100 + '%' }} /><em>{num(k.cur)} {t(k.unit)}{k.curNote && ` · ${t(k.curNote)}`}</em></div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="ppSec">
        <h3>{t('对策清单')}<small>{t('每项单独加到原状上的效果')}</small></h3>
        <div className="ppCards">
          {d.measures.map((m) => (
            <article key={m.id} className={'ppCard' + (m.adopted ? ' on' : '')}>
              <header>
                <span className="ppTier">{t(m.tier)}</span>
                <b>{t(m.name)}</b>
                {m.status && <em>{t(m.status)}</em>}
              </header>
              <p>{t(m.how)}</p>
              <ul>
                {m.effects.map((e) => (
                  <li key={e.k}><span>{t(e.label)}</span><i>{num(e.base)} → {num(e.cur)} {t(e.unit)}</i><b className={'ppPct' + pctClass(e.pct)}>{pctText(e.pct)}</b></li>
                ))}
                {m.side.map((s) => (
                  <li key={s.k} className="ppSide"><span>{t('副作用 · {label}', { label: s.label })}</span><i>{num(s.base)} → {num(s.cur)} {t(s.unit)}</i>{s.note && <p>{t(s.note)}</p>}</li>
                ))}
              </ul>
              <footer>
                <span>{t('造价量级')} <b>{t(COST_LEVELS[m.cost])}</b></span>
                <span>{t(m.works)}</span>
                <span className="ckType guess">{t('假设')}</span>
              </footer>
              <div className="ppWhy">{t(m.why)}</div>
            </article>
          ))}
        </div>
      </section>

      <section className="ppSec">
        <h3>{t('分步实施路线')}<small>{t('从原状起逐级叠加')}</small></h3>
        <div className="ppSteps">
          <div className="ppStep base">
            <div className="ppStepHead"><b>{t('原状')}</b><span>{t('无屏蔽门 · 无后移线 · 应急点仅两端 · 无凸面镜')}</span></div>
            <div className="ppScore"><i style={{ width: (b.score / max) * 100 + '%', background: GRADE_COLOR[b.grade] }} /><em style={{ color: GRADE_COLOR[b.grade] }}>{b.grade} · {b.score}</em></div>
          </div>
          {d.stages.map((s) => (
            <div key={s.id} className={'ppStep' + (s.id === d.recommended ? ' rec' : '') + (s.current ? ' cur' : '')}>
              <div className="ppStepHead">
                <b>{t(s.name)}</b>
                {s.id === d.recommended && <em className="ppRec">{t('建议起步方案')}</em>}
                {s.current && <em className="ppCur">{t('当前配置')}</em>}
                <span>{t('{note} · 造价量级 {c}', { note: s.note, c: COST_LEVELS[s.cost] })}</span>
              </div>
              <div className="ppScore">
                <i style={{ width: (s.audit.score / max) * 100 + '%', background: GRADE_COLOR[s.audit.grade] }} />
                <em style={{ color: GRADE_COLOR[s.audit.grade] }}>{s.audit.grade} · {s.audit.score}</em>
                <small>{s.step > 0 ? t('本步 +{n}', { n: s.step }) : s.step < 0 ? t('本步 {n}', { n: s.step }) : t('本步持平')}</small>
              </div>
              <div className="ppStepFoot">
                <span>{t(s.audit.veto.length ? '推落暴露仍被一票否决' : '无一票否决')}</span>
                <button onClick={() => onApply(s.params)} disabled={s.current}>{t(s.current ? '已套用' : '套用到场景')}</button>
              </div>
            </div>
          ))}
        </div>
        {rec && <p className="ppNote">{t('“建议起步方案”是分步路线里第一个解除推落一票否决的方案：{name}，{g} 级 {s} 分。', { name: t(rec.name).replace(/^.*· /, ''), g: rec.audit.grade, s: rec.audit.score })}</p>}
      </section>

      <section className="ppSec">
        <h3>{t('剩余风险')}<small>{t('当前配置下仍在 D、E 档的检查项')}</small></h3>
        {d.residual.length === 0 ? <p className="ppNone">{t('当前配置下没有落到 D、E 档的检查项。')}</p> : (
          <ol className="ppDiag">
            {d.residual.map((it) => (
              <li key={it.k}>
                <span className="ckLv" style={{ background: GRADE_COLOR[it.grade] }}>{it.grade}</span>
                <div>
                  <b>{t(it.label)} · {num(it.value)} {t(it.unit)}</b>
                  <p>{t(it.covered ? '上面的对策可以继续改善这一项。' : '上面的对策都不针对这一项。')}{t(it.text)}</p>
                </div>
              </li>
            ))}
          </ol>
        )}
        <h4>{t('尚未纳入模拟、值得后续评估的对策')}</h4>
        <ul className="ppIdeas">{d.unmodeled.map((u) => <li key={u}>{t(u)}</li>)}</ul>
      </section>

      <section className="ppSec ppFine">
        <h3>{t('怎么读这份建议书')}</h3>
        <p>{t('全部数字来自模拟人群的推演：每套配置各跑一个 {c} 秒的进站周期，取每项指标的最不利值，再按空间安全检查表评级，所以这里的评级可能比右上角的实时评级更严。本次共推演 {r} 套配置，各配置使用同一批模拟人群。', { c: d.cycle, r: d.runs })}</p>
        <p>{t('造价量级和施工方式是暂定假设，不是报价；评级的分档和权重也多为暂定值。这份建议书用于比较方案，不是对真实车站的安全结论。')}</p>
        <ol>{refs.map((r) => <li key={r}>{t(REFS[r])}</li>)}</ol>
      </section>
    </div>
  );
}
