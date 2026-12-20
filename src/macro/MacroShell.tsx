import { useMemo, useRef, useState, useEffect, Suspense, Component } from 'react';
import { TransformWrapper, TransformComponent } from 'react-zoom-pan-pinch';
import SafeFlowApp from '../safeflow/app.jsx';
import { t, useLang, setLang } from '../safeflow/i18n.js';
import type { StationReport } from '../safeflow/report.js';
import { NODES, baseline, comparison } from './model';
import type { NodeId } from './model';
import './macro.css';
import RiskPanel from '../community/RiskPanel';
import { PublicReportObserver } from '../community/queries';
import '../community/community.css';
import PartnersPanel from '../partners/PartnersPanel';

class ReportBoundary extends Component<{children: React.ReactNode; onClose: () => void; silent?: boolean}, {failed: boolean}> {
 override state = {failed:false};
 static getDerivedStateFromError() { return {failed:true}; }
 override render() { return this.state.failed ? this.props.silent ? null : <section className="community-panel" role="alert"><p>{t('反馈暂时无法加载，请关闭后重试。')}</p><button onClick={this.props.onClose}>{t('关闭反馈')}</button></section> : this.props.children; }
}
export default function MacroShell() {
  const lang = useLang();
  const [riskOpen, setRiskOpen] = useState(false);
  const [picking, setPicking] = useState(false);
  const [riskScene, setRiskScene] = useState('wait');
  const [point, setPoint] = useState<{x:number;z:number}|null>(null);
  const [pins, setPins] = useState<Array<{id:string;x:number;z:number;severity:number}>>([]);
  const riskEntry = useRef<HTMLButtonElement>(null);
  const [partners, setPartners] = useState<{ report: StationReport | null } | null>(null);
  const partnersEntry = useRef<HTMLButtonElement>(null);
  function closePartners() { setPartners(null); partnersEntry.current?.focus(); }
  function closeRisk() { setRiskOpen(false); setPicking(false); riskEntry.current?.focus(); }

  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<NodeId>('A');
  const [active, setActive] = useState<NodeId | null>(null);
  const [run, setRun] = useState(0);
  const [results, setResults] = useState<Partial<Record<NodeId, StationReport>>>({});
  const latest = useRef<StationReport | null>(null);
  const entry = useRef<HTMLButtonElement>(null);
  const close = useRef<HTMLButtonElement>(null);
  const originals = useMemo(() => Object.fromEntries(NODES.map(n => [n.id, baseline(n.id)])) as Record<NodeId, StationReport>, []);
  const node = NODES.find(n => n.id === selected)!;
  const after = results[selected];
  const before = useMemo(() => baseline(selected, after?.flow), [selected, after?.flow]);
  useEffect(() => { if (open) close.current?.focus(); }, [open]);
  function dismiss() { setOpen(false); entry.current?.focus(); }
  function overview() {
    if (active) {
      const report = comparison(active, latest.current);
      if (report) setResults(prev => ({ ...prev, [active]: report }));
      setSelected(active);
    }
    setPartners(null);
    setOpen(true);
  }
  function drill() {
    latest.current = null;
    setActive(selected);
    setRun(r => r + 1);
    setOpen(false);
    entry.current?.focus();
  }
  return <div className="macro-shell" lang={lang === 'zh' ? 'zh-CN' : 'en'}>
    <header className="macro-toolbar">
      <button ref={entry} onClick={overview} aria-expanded={open}>{t('宏观调度下钻')} <span aria-hidden="true">↗</span></button>
      <span>{active ? t(NODES.find(n => n.id === active)!.name) : 'SafeFlow'} · {t('独立模拟演示')}</span>
      <button ref={riskEntry} onClick={() => { setOpen(false); setPartners(null); setRiskOpen(true); }}>{t('空间风险反馈')}</button>
      <button ref={partnersEntry} onClick={() => { setOpen(false); setRiskOpen(false); setPicking(false); setPartners({ report: latest.current }); }}>{t('AI 与智能体')}</button>
      {active && <button onClick={overview}>{t('返回总览并对比')}</button>}
    </header>
    <div className="macro-twin" inert={open || riskOpen || !!partners} aria-hidden={open || riskOpen || !!partners}>
      <SafeFlowApp key={run} {...(active ? { scene: NODES.find(n => n.id === active)!.scene, flow: results[active]?.flow ?? 'peak', params: results[active]?.params ?? originals[active].params } : {})} onSceneChange={id => { setRiskScene(id); setPoint(null); setPins([]); }} riskPins={pins} {...(picking ? { onSpacePick: (p: {scene:string;x:number;z:number}) => { setRiskScene(p.scene); setPoint({x:p.x,z:p.z}); setPicking(false); setRiskOpen(true); } } : {})} onReport={report => { latest.current = report; }} />
    </div>
    {picking && <div className="community-pick-hint">{t('点击场景地面选择位置；分屏模式请先返回单屏。')}<button onClick={closeRisk}>{t('取消标注')}</button></div>}
    <ReportBoundary key={riskScene} silent onClose={closeRisk}><Suspense fallback={null}><PublicReportObserver scene={riskScene} onPins={setPins} /></Suspense></ReportBoundary>
    {(riskOpen || picking) && <div hidden={!riskOpen}><ReportBoundary onClose={closeRisk}><Suspense fallback={<section className="community-panel"><p>{t('正在加载反馈')}</p><button onClick={closeRisk}>{t('关闭反馈')}</button></section>}><RiskPanel key={riskScene} scene={riskScene} point={point} onPick={() => { setRiskOpen(false); setPicking(true); }} onClose={closeRisk} /></Suspense></ReportBoundary></div>}
    {partners && <PartnersPanel report={partners.report} onClose={closePartners} />}
    {open && <section className="macro-panel" role="dialog" aria-modal="true" aria-labelledby="macro-title" onKeyDown={event => {
      if (event.key === 'Escape') { event.stopPropagation(); dismiss(); }
      if (event.key === 'Tab') {
        const controls = Array.from(event.currentTarget.querySelectorAll<HTMLElement>('button:not(:disabled), [tabindex="0"]'));
        const first = controls[0], last = controls[controls.length - 1];
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
      }
    }}>
      <header className="macro-heading">
        <div><small>SAFEFLOW / <span>MACRO → MICRO</span></small><h1 id="macro-title">{t('宏观调度下钻')}</h1><p>{t('从空间弱点，到预防方案。')}</p></div>
        <div className="macro-actions"><button onClick={() => setLang(lang === 'en' ? 'zh' : 'en')}>{lang === 'en' ? '中文' : 'English'}</button><button ref={close} onClick={dismiss}>{t('关闭总览')}</button></div>
      </header>
      <div className="macro-notice">{t('备选演示 · 非 ATLAS 合并版本。站点为虚构，数值为模拟；不连接真实预警或调度。')}</div>
      <div className="macro-layout">
        <div className="macro-network">
          <div className="macro-network-head"><h2>{t('轨网空间诊断')}</h2><span>{t('示意轨网 · 非地理地图')}</span></div>
          <TransformWrapper minScale={0.7} maxScale={3} wheel={{ step: 0.06 }} doubleClick={{ disabled: true }} panning={{ excluded: ['button'] }}>
            {({ zoomIn, zoomOut, resetTransform }) => <>
              <div className="macro-zoom"><button aria-label={t('放大轨网')} onClick={() => zoomIn()}>+</button><button aria-label={t('缩小轨网')} onClick={() => zoomOut()}>−</button><button onClick={() => resetTransform()}>{t('重置轨网')}</button></div>
              <TransformComponent wrapperStyle={{ width: '100%', height: '100%' }} contentStyle={{ width: '100%', height: '100%' }}>
                <div className="macro-schematic">
                  <svg viewBox="0 0 1000 560" preserveAspectRatio="none" aria-hidden="true"><defs><pattern id="macro-grid" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M40 0H0V40" fill="none" stroke="#193344" strokeWidth="1" /></pattern></defs><rect width="1000" height="560" fill="url(#macro-grid)"/><path d="M-20 410H130L230 310H350L480 180H700L880 60" fill="none" stroke="#38c7ba" strokeWidth="5"/><path d="M80 30L230 180V310L360 440H650L750 340H1020" fill="none" stroke="#5c79cf" strokeWidth="5"/><path d="M120 540L480 180L730 180L920 370" fill="none" stroke="#c39358" strokeWidth="3" strokeDasharray="8 10"/>{[[130,410],[350,310],[700,180],[360,440],[650,440],[230,180]].map(([x,y],i)=><circle key={i} cx={x} cy={y} r="6" fill="#0b1722" stroke="#7c9da9" strokeWidth="2"/>)}</svg>
                  {NODES.map(n => <button key={n.id} className={'macro-node' + (n.id === selected ? ' selected' : '')} style={{ left: `${n.x / 10}%`, top: `${n.y / 5.6}%` }} aria-pressed={n.id === selected} onClick={() => setSelected(n.id)}><b>{n.id}</b><span>{t(n.name)}<em>{t('模拟评级')} {results[n.id]?.grade ?? originals[n.id].grade}</em></span></button>)}
                </div>
              </TransformComponent>
            </>}
          </TransformWrapper>
          <p className="macro-map-hint">{t('选择站点 · 拖动平移 · 滚轮或双指缩放')}</p>
        </div>
        <aside className="macro-detail">
          <small>{t('选中站点')} / {node.id}</small><h2>{t(node.name)}</h2><p>{t(node.issue)}</p>
          <div className="macro-grades"><div><span>{t('原状模拟')}</span><b>{before.grade}</b><em>{before.score} / 100</em></div><div><span>{t('返回配置')}</span><b>{after?.grade ?? '—'}</b><em>{after ? `${after.score} / 100` : t('等待场景评估')}</em></div></div>
          <p className="macro-basis">{t('同一客流 · 周期最不利值 · 非真实车站评级')}</p>
          <div className="macro-metrics">{before.metrics.filter(m => ['push','blind','sos'].includes(m.key)).map(m => <div key={m.key}><span>{m.label[lang]}</span><b>{m.value ?? '—'} → {after?.metrics.find(a => a.key === m.key)?.value ?? '—'} <small>{m.unit[lang]}</small></b></div>)}</div>
          <button className="macro-primary" onClick={drill}>{t('下钻三维站台')} <span aria-hidden="true">→</span></button>
          <p>{t('在三维场景中调整防护设施，再返回这里查看同口径对比。')}</p>
          <p className="macro-basis">{t('若切到其他场景，不会把结果归给这个站点。对比仅在本次页面中保留。')}</p>
        </aside>
      </div>
      <footer className="macro-footer"><span>01 / {t('定位弱点')}</span><span>02 / {t('比较干预')}</span><span>03 / {t('复核模拟结果')}</span></footer>
    </section>}
  </div>;
}
