import React, { useEffect, useState } from 'react';
import { REFS } from './standard.js';
import { GRADE_COLOR } from './Checklist.jsx';
import { buildProposal, COST_LEVELS } from './proposal.js';

const num = (v) => (!Number.isFinite(v) ? '—' : Number.isInteger(v) ? v : Math.abs(v) < 10 ? v.toFixed(1) : Math.round(v));
/* 2% 以内的差别是人群抖动造成的，不当作改善或变差 */
const flat = (p) => p === null || Math.abs(p) <= 2;
const pctText = (p) => (p === null ? '原状已为 0' : flat(p) ? '基本持平' : p > 0 ? `改善 ${p}%` : `变差 ${-p}%`);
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
      <figcaption><b>{title}</b><i style={{ color: GRADE_COLOR[grade] }}>{grade} 级</i></figcaption>
      <svg viewBox={`0 0 ${w} ${top + h + 6}`} role="img" aria-label={`${title}站台平面示意`}>
        <rect x="0" y="0" width={w} height={top} fill="#05080d" />
        <path d={`M0 6H${w}M0 12H${w}`} stroke="#33455a" strokeWidth="1" />
        <rect x="0" y={top} width={w} height={h} fill="#111a26" />
        {open && <rect x="0" y={top} width={w} height={1.5 * S} fill="rgba(239,68,68,.2)" />}
        {L.guide && <path d={`M0 ${Y(1.5)}H${w}`} stroke="#facc15" strokeWidth="1.2" strokeDasharray="7 5" />}
        {L.blindCells.map((c, i) => <rect key={i} x={X(c.x) - 5} y={Y(c.z) - 5} width="10" height="10" fill="rgba(139,92,246,.42)" />)}
        {L.doors.map((d) => <path key={d} d={`M${X(d) - 7} ${top}H${X(d) + 7}`} stroke="#93a7bd" strokeWidth="3" />)}
        <path d={`M0 ${top}H${w}`} stroke={open ? '#ef4444' : '#22c55e'} strokeWidth={open ? 1.2 : 2.6} strokeDasharray={L.screen === 'half' ? '10 3' : ''} />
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
      <div className="ck pp" role="dialog" aria-label="智能改造建议书" onClick={(e) => e.stopPropagation()}>
        <div className="ckHead">
          <div>
            <b>智能改造建议书</b>
            <em>{scene.name} · {flowName}客流 · 模拟推演</em>
          </div>
          <button onClick={onClose} aria-label="关闭建议书">×</button>
        </div>
        {!data ? (
          <div className="ppWait" role="status"><i />正在推演原状、当前配置和各项对策…</div>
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
            <b>{b.grade}</b><span>{b.score} 分</span><em>原状</em>
          </div>
          <div className="ppArrow"><b>{d.gain > 0 ? '+' + d.gain : d.gain}</b><i /></div>
          <div className="ppG" style={{ color: GRADE_COLOR[n.grade], borderColor: GRADE_COLOR[n.grade] + '66' }}>
            <b>{n.grade}</b><span>{n.score} 分</span><em>当前配置</em>
          </div>
        </div>
        <p className="ppLead">
          {d.unchanged
            ? '当前就是无屏蔽门的原状配置。下面的分步路线给出可以逐级套用的方案。'
            : `按当前配置，空间安全评级从 ${b.grade} 级 ${b.score} 分变为 ${n.grade} 级 ${n.score} 分。`}
          {d.vetoBase && !d.vetoNow && <span className="ppOk">推落暴露的一票否决已解除。</span>}
          {d.vetoNow && <span className="ppBad">推落暴露仍在最差档，总评最高只能到 D——需要屏蔽门这类物理阻隔才能解除。</span>}
        </p>
      </section>

      <section className="ppSec">
        <h3>站台平面对比<small>取边缘人数最多的时刻</small></h3>
        <Plan run={d.base} title="原状" grade={b.grade} />
        <Plan run={d.now} title="当前配置" grade={n.grade} />
        <div className="ppLegend">
          <span><i style={{ background: '#ef4444' }} />推落暴露的人</span>
          <span><i style={{ background: '#c4b5fd' }} />盲区里的人</span>
          <span><i style={{ background: 'rgba(139,92,246,.6)' }} />监控盲区</span>
          <span><i style={{ background: '#e11d48' }} />应急点</span>
          <span><i style={{ background: '#22d3ee' }} />监控点 / 凸面镜</span>
          <span><i style={{ background: '#22c55e' }} />屏蔽门</span>
          <span><i style={{ background: '#facc15' }} />候车后移线</span>
        </div>
      </section>

      <section className="ppSec">
        <h3>问题诊断<small>原状里落到 D、E 档的检查项</small></h3>
        {d.diagnosis.length === 0 ? <p className="ppNone">原状没有落到 D、E 档的检查项。</p> : (
          <ol className="ppDiag">
            {d.diagnosis.map((it) => (
              <li key={it.k}>
                <span className="ckLv" style={{ background: GRADE_COLOR[it.grade] }}>{it.grade}</span>
                <div>
                  <b>{it.label}{it.critical && <em>关键项</em>}</b>
                  <p>{it.text}</p>
                </div>
              </li>
            ))}
          </ol>
        )}
      </section>

      <section className="ppSec">
        <h3>指标提升<small>原状 → 当前配置，一个进站周期内的最不利值</small></h3>
        <div className="ppKpis">
          {d.kpis.map((k) => {
            const top = Math.max(k.base, k.cur, 1e-9);
            return (
              <div key={k.k} className="ppKpi">
                <div className="ppKpiHead"><span>{k.label}</span><b className={'ppPct' + pctClass(k.pct)}>{pctText(k.pct)}</b></div>
                <div className="ppBar"><i className="was" style={{ width: (k.base / top) * 100 + '%' }} /><em>{num(k.base)} {k.unit}{k.baseNote && ` · ${k.baseNote}`}</em></div>
                <div className="ppBar"><i className="now" style={{ width: (k.cur / top) * 100 + '%' }} /><em>{num(k.cur)} {k.unit}{k.curNote && ` · ${k.curNote}`}</em></div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="ppSec">
        <h3>对策清单<small>每项单独加到原状上的效果</small></h3>
        <div className="ppCards">
          {d.measures.map((m) => (
            <article key={m.id} className={'ppCard' + (m.adopted ? ' on' : '')}>
              <header>
                <span className="ppTier">{m.tier}</span>
                <b>{m.name}</b>
                {m.status && <em>{m.status}</em>}
              </header>
              <p>{m.how}</p>
              <ul>
                {m.effects.map((e) => (
                  <li key={e.k}><span>{e.label}</span><i>{num(e.base)} → {num(e.cur)} {e.unit}</i><b className={'ppPct' + pctClass(e.pct)}>{pctText(e.pct)}</b></li>
                ))}
                {m.side.map((s) => (
                  <li key={s.k} className="ppSide"><span>副作用 · {s.label}</span><i>{num(s.base)} → {num(s.cur)} {s.unit}</i>{s.note && <p>{s.note}</p>}</li>
                ))}
              </ul>
              <footer>
                <span>造价量级 <b>{COST_LEVELS[m.cost]}</b></span>
                <span>{m.works}</span>
                <span className="ckType guess">假设</span>
              </footer>
              <div className="ppWhy">{m.why}</div>
            </article>
          ))}
        </div>
      </section>

      <section className="ppSec">
        <h3>分步实施路线<small>从原状起逐级叠加</small></h3>
        <div className="ppSteps">
          <div className="ppStep base">
            <div className="ppStepHead"><b>原状</b><span>无屏蔽门 · 无后移线 · 应急点仅两端 · 无凸面镜</span></div>
            <div className="ppScore"><i style={{ width: (b.score / max) * 100 + '%', background: GRADE_COLOR[b.grade] }} /><em style={{ color: GRADE_COLOR[b.grade] }}>{b.grade} · {b.score}</em></div>
          </div>
          {d.stages.map((s) => (
            <div key={s.id} className={'ppStep' + (s.id === d.recommended ? ' rec' : '') + (s.current ? ' cur' : '')}>
              <div className="ppStepHead">
                <b>{s.name}</b>
                {s.id === d.recommended && <em className="ppRec">建议起步方案</em>}
                {s.current && <em className="ppCur">当前配置</em>}
                <span>{s.note} · 造价量级 {COST_LEVELS[s.cost]}</span>
              </div>
              <div className="ppScore">
                <i style={{ width: (s.audit.score / max) * 100 + '%', background: GRADE_COLOR[s.audit.grade] }} />
                <em style={{ color: GRADE_COLOR[s.audit.grade] }}>{s.audit.grade} · {s.audit.score}</em>
                <small>{s.step > 0 ? `本步 +${s.step}` : s.step < 0 ? `本步 ${s.step}` : '本步持平'}</small>
              </div>
              <div className="ppStepFoot">
                <span>{s.audit.veto.length ? '推落暴露仍被一票否决' : '无一票否决'}</span>
                <button onClick={() => onApply(s.params)} disabled={s.current}>{s.current ? '已套用' : '套用到场景'}</button>
              </div>
            </div>
          ))}
        </div>
        {rec && <p className="ppNote">“建议起步方案”是分步路线里第一个解除推落一票否决的方案：{rec.name.replace(/^.*· /, '')}，{rec.audit.grade} 级 {rec.audit.score} 分。</p>}
      </section>

      <section className="ppSec">
        <h3>剩余风险<small>当前配置下仍在 D、E 档的检查项</small></h3>
        {d.residual.length === 0 ? <p className="ppNone">当前配置下没有落到 D、E 档的检查项。</p> : (
          <ol className="ppDiag">
            {d.residual.map((it) => (
              <li key={it.k}>
                <span className="ckLv" style={{ background: GRADE_COLOR[it.grade] }}>{it.grade}</span>
                <div>
                  <b>{it.label} · {num(it.value)} {it.unit}</b>
                  <p>{it.covered ? '上面的对策可以继续改善这一项。' : '上面的对策都不针对这一项。'}{it.text}</p>
                </div>
              </li>
            ))}
          </ol>
        )}
        <h4>尚未纳入模拟、值得后续评估的对策</h4>
        <ul className="ppIdeas">{d.unmodeled.map((t) => <li key={t}>{t}</li>)}</ul>
      </section>

      <section className="ppSec ppFine">
        <h3>怎么读这份建议书</h3>
        <p>全部数字来自模拟人群的推演：每套配置各跑一个 {d.cycle} 秒的进站周期，取每项指标的最不利值，再按空间安全检查表评级，所以这里的评级可能比右上角的实时评级更严。本次共推演 {d.runs} 套配置，各配置使用同一批模拟人群。</p>
        <p>造价量级和施工方式是暂定假设，不是报价；评级的分档和权重也多为暂定值。这份建议书用于比较方案，不是对真实车站的安全结论。</p>
        <ol>{refs.map((r) => <li key={r}>{REFS[r]}</li>)}</ol>
      </section>
    </div>
  );
}
