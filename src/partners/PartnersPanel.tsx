import { useEffect, useRef, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { t, useLang } from '../safeflow/i18n.js';
import type { StationReport } from '../safeflow/report.js';
import { reviewSceneWithNebius } from '../lib/nebius.functions';
import { checkSafeFlowAgent } from '../lib/agentverse.functions';
import { FETCH_AGENT, NEBIUS, TOOL_PATH } from './config';
import type { ToolResult } from './tool';
import runJson from './luxor-run.json';
import './partners.css';

type Bilingual = { zh: string; en: string };
type LuxorRun =
  | { status: 'pending' }
  | { status: 'done'; sessionId: string; startedAt: string; bootMs: number; durationMs: number; command: string; log: string[]; results: Array<{ scene: string; name: Bilingual; baseline: { grade: string; score: number }; current: { grade: string; score: number } }> };
const run = runJson as LuxorRun;
const seconds = (ms: number) => (ms / 1000).toFixed(2);

export default function PartnersPanel({ report, onClose }: { report: StationReport | null; onClose: () => void }) {
  const lang = useLang();
  const close = useRef<HTMLButtonElement>(null);
  useEffect(() => { close.current?.focus(); }, []);

  const review = useServerFn(reviewSceneWithNebius);
  const nebius = useMutation({ mutationFn: (r: StationReport) => review({ data: { scene: r.scene, flow: r.flow, lang, params: Object.fromEntries(Object.entries(r.params).map(([k, v]) => [k, String(v)])) } }) });

  const agentCheck = useServerFn(checkSafeFlowAgent);
  const agent = useMutation({ mutationFn: () => agentCheck() });

  const [tool, setTool] = useState<{ state: 'idle' | 'busy' | 'failed' } | { state: 'done'; ms: number; result: Extract<ToolResult, { ok: true }> }>({ state: 'idle' });
  const toolUrl = `${TOOL_PATH}?scene=retrofit&screen=half`;
  async function tryTool() {
    setTool({ state: 'busy' });
    const started = performance.now();
    try {
      const res = await fetch(toolUrl);
      const result = (await res.json()) as ToolResult;
      setTool(result.ok ? { state: 'done', ms: performance.now() - started, result } : { state: 'failed' });
    } catch { setTool({ state: 'failed' }); }
  }

  return <section className="community-panel partners-panel" role="dialog" aria-modal="true" aria-labelledby="partners-title" onKeyDown={e => {
    if (e.key === 'Escape') { e.stopPropagation(); onClose(); }
    if (e.key === 'Tab') {
      const controls = Array.from(e.currentTarget.querySelectorAll<HTMLElement>('button:not(:disabled),a[href]'));
      const first = controls[0], last = controls[controls.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last?.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first?.focus(); }
    }
  }}>
    <header><div><small>SAFEFLOW / AI &amp; AGENTS</small><h2 id="partners-title">{t('AI 与智能体')}</h2></div><button ref={close} onClick={onClose}>{t('关闭面板')}</button></header>
    <p className="community-notice">{t('评估数值全部来自 SafeFlow 模拟；AI 文字只是对这些模拟值的解读，不是工程结论或预警。')}</p>
    <div className="partners-grid">
      <article data-testid="nebius-card">
        <small>NEBIUS TOKEN FACTORY</small>
        <h3>{t('AI 空间安全点评')}</h3>
        <p>{t('把当前场景的模拟评估交给开源模型，给出最弱环节、下一步对策与剩余风险。')}</p>
        <p className="partners-scene">{report ? <>{report.name[lang]} · {t('模拟评级')} <b>{report.grade}</b> · {report.score} / 100</> : t('等待场景评估')}</p>
        <button className="partners-primary" disabled={!report || nebius.isPending} onClick={() => report && nebius.mutate(report)}>{nebius.isPending ? t('模型分析中…') : t('分析当前场景')}</button>
        <div aria-live="polite">
          {nebius.data?.ok && <>
            <p className="partners-answer">{nebius.data.text}</p>
            <dl>
              <div><dt>{t('模型')}</dt><dd>{nebius.data.model}</dd></div>
              <div><dt>{t('响应时间')}</dt><dd>{seconds(nebius.data.ms)} s</dd></div>
              <div><dt>{t('Token 用量')}</dt><dd>{t('输入 {a} · 输出 {b}', { a: nebius.data.promptTokens, b: nebius.data.completionTokens })}</dd></div>
              <div><dt>{t('估算费用')}</dt><dd>${nebius.data.costUsd.toFixed(6)}</dd></div>
            </dl>
          </>}
          {nebius.data && !nebius.data.ok && <p role="alert">{t(nebius.data.reason === 'missing_key' ? '尚未配置 Nebius 密钥，暂时无法调用模型。' : 'Nebius 暂时没有返回结果，请稍后重试。')}</p>}
          {nebius.isError && <p role="alert">{t('Nebius 暂时没有返回结果，请稍后重试。')}</p>}
        </div>
        <p className="partners-basis">{t('配置模型')}: {NEBIUS.model} · {t('响应时间为服务器实测，费用按目录标价估算。')}</p>
      </article>

      <article data-testid="fetch-card">
        <small>FETCH.AI · AGENTVERSE · ASI:ONE</small>
        <h3>{t('SafeFlow 风险查询智能体')}</h3>
        <p>{t('智能体已在 Agentverse 公开注册；下方实测它可调用的 SafeFlow 评估接口。')}</p>
        <dl>
          <div><dt>{t('Agentverse 地址')}</dt><dd>{FETCH_AGENT.address}</dd></div>
          <div><dt>{t('示例请求')}</dt><dd lang="en">{FETCH_AGENT.sampleRequest}</dd></div>
        </dl>
        <p><a href={FETCH_AGENT.profileUrl} target="_blank" rel="noreferrer">{t('查看 Agentverse 主页')} ↗</a></p>
        <button className="partners-primary" disabled={agent.isPending} onClick={() => agent.mutate()}>{agent.isPending ? t('核验中…') : t('核验注册状态')}</button>
        <div aria-live="polite">
          {agent.data?.ok && <>
            <p className="partners-answer">{agent.data.name}{agent.data.shortDescription ? ` — ${agent.data.shortDescription}` : ''}</p>
            <dl>
              <div><dt>{t('响应时间')}</dt><dd>{seconds(agent.data.ms)} s</dd></div>
              <div><dt>{t('说明篇幅')}</dt><dd>{agent.data.readmeLength}</dd></div>
            </dl>
          </>}
          {agent.data && !agent.data.ok && <p role="alert">{t(agent.data.reason === 'no_agent' ? '没有在 Agentverse 找到该地址的智能体。' : 'Agentverse 暂时没有返回结果，请稍后重试。')}</p>}
          {agent.isError && <p role="alert">{t('Agentverse 暂时没有返回结果，请稍后重试。')}</p>}
        </div>
        <button className="partners-primary" disabled={tool.state === 'busy'} onClick={tryTool}>{tool.state === 'busy' ? t('查询中…') : t('实测智能体使用的评估接口')}</button>
        <div aria-live="polite">
          {tool.state === 'done' && <dl>
            <div><dt>{tool.result.name[lang]}</dt><dd>{tool.result.baseline.grade} {tool.result.baseline.score} → {tool.result.current.grade} {tool.result.current.score}</dd></div>
            <div><dt>{t('响应时间')}</dt><dd>{seconds(tool.ms)} s</dd></div>
          </dl>}
          {tool.state === 'failed' && <p role="alert">{t('评估接口暂时没有返回结果，请稍后重试。')}</p>}
        </div>
        <p className="partners-basis"><code>GET {toolUrl}</code> · {t('在 ASI:One 中 @ 提及该地址即可对话。注册状态来自 Agentverse 公开接口；智能体是否调用该评估接口尚未端到端验证。')}</p>
      </article>

      <article data-testid="luxor-card">
        <small>LUXOR SANDBOX</small>
        <h3>{t('沙箱批量审计')}</h3>
        <p>{t('在 Luxor 的 Linux 沙箱里一次跑完十个场景的无画面评估，对比无防护与默认配置。')}</p>
        {run.status === 'pending' ? <p className="partners-scene">{t('尚未在 Luxor 沙箱中运行，暂无结果。')}</p> : <>
          <dl>
            <div><dt>{t('沙箱会话')}</dt><dd>{run.sessionId}</dd></div>
            <div><dt>{t('运行时间')}</dt><dd><time dateTime={run.startedAt}>{new Date(run.startedAt).toLocaleString(lang === 'zh' ? 'zh-CN' : 'en-GB', { timeZone: 'UTC' })} UTC</time></dd></div>
            <div><dt>{t('启动 / 总耗时')}</dt><dd>{seconds(run.bootMs)} s / {seconds(run.durationMs)} s</dd></div>
            <div><dt>{t('沙箱内命令')}</dt><dd><code>{run.command}</code></dd></div>
          </dl>
          <table><thead><tr><th>{t('场景')}</th><th>{t('无防护')}</th><th>{t('默认配置')}</th></tr></thead>
            <tbody>{run.results.map(r => <tr key={r.scene}><td>{r.name[lang]}</td><td>{r.baseline.grade} {r.baseline.score}</td><td>{r.current.grade} {r.current.score}</td></tr>)}</tbody></table>
          <pre tabIndex={0} aria-label={t('沙箱输出')}>{run.log.join('\n')}</pre>
        </>}
        <p className="partners-basis"><code>bun scripts/luxor-audit.mjs</code> · @luxorai/sandbox</p>
      </article>
    </div>
  </section>;
}
