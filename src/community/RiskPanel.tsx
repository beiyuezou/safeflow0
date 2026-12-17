import { useEffect, useRef, useState } from 'react';
import { useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { supabase } from '../integrations/supabase/client';
import { t, useLang } from '../safeflow/i18n.js';
import { LEVELS, TYPES, prepareSubmission } from './model';
import { reportKey, reportsOptions } from './queries';
import './community.css';
export default function RiskPanel({ scene, point, onPick, onClose }: { scene: string; point: { x: number; z: number } | null; onPick: () => void; onClose: () => void }) {
 const lang = useLang();
 const { data: reports } = useSuspenseQuery(reportsOptions(scene));
 const client = useQueryClient();
 const close = useRef<HTMLButtonElement>(null);
 const [success, setSuccess] = useState(false);
 const mutation = useMutation({ mutationFn: async (input: unknown) => {
  const row = prepareSubmission(input);
  const { error } = await supabase.from('risk_reports').insert(row);
  if (error) throw error;
 }, onSuccess: () => { setSuccess(true); client.invalidateQueries({ queryKey: reportKey(scene) }); } });
 useEffect(() => { close.current?.focus(); }, []);
 return <section className="community-panel" role="dialog" aria-modal="true" aria-labelledby="community-title" onKeyDown={e => {
  if(e.key === 'Escape') { e.stopPropagation(); onClose(); }
  if(e.key === 'Tab') {
   const controls = Array.from(e.currentTarget.querySelectorAll<HTMLElement>('button:not(:disabled),input,select'));
   const first = controls[0], last = controls[controls.length-1];
   if(e.shiftKey && document.activeElement === first) { e.preventDefault(); last?.focus(); }
   else if(!e.shiftKey && document.activeElement === last) { e.preventDefault(); first?.focus(); }
  }
 }}>
  <header><div><small>SAFEFLOW / COMMUNITY</small><h2 id="community-title">{t('空间风险反馈')}</h2></div><button ref={close} onClick={onClose}>{t('关闭反馈')}</button></header>
  <p className="community-notice">{t('用户观察，不是已核实预警；不会改变模拟评级。紧急危险请联系当地应急服务。')}</p>
  <div className="community-columns"><div>
   <h3>{t('提交你的观察')}</h3>
   <p>{t('只填写车站与空间设施，不填写姓名、联系方式或个人行踪。提交后由项目管理者审核再公开。')}</p>
   <p>{t('三维标注是模拟场景中的对应位置，不是真实车站地图。')}</p>
   {success ? <div role="status"><h3>{t('已提交，等待审核')}</h3><p>{t('待审核内容不会出现在公开列表中。')}</p><button onClick={() => { setSuccess(false); mutation.reset(); }}>{t('再提交一条')}</button></div> : <form onSubmit={e => {
    e.preventDefault(); if(!point) return;
    const f = new FormData(e.currentTarget); const date = new Date(String(f.get('time')));
    mutation.mutate({ scene_id:scene, ...point, location:f.get('location'), observed_at: Number.isFinite(date.getTime()) ? date.toISOString() : '', risk_type:f.get('type'), severity:Number(f.get('level')), consent:f.get('consent') === 'on' });
   }}>
    <button type="button" onClick={onPick}>{t(point ? '重新选择三维位置' : '在三维场景中选择位置')}</button>
    <p>{point ? `X ${point.x.toFixed(1)} · Z ${point.z.toFixed(1)} m` : t('尚未选择位置')}</p>
    <label>{t('车站与地标说明')}<input name="location" required minLength={2} maxLength={120} placeholder={t('例如：车站名，北端楼梯旁')} /></label>
    <label>{t('观察时间（你的当地时间）')}<input type="datetime-local" name="time" required /></label>
    <label>{t('风险类别')}<select name="type">{Object.entries(TYPES).map(([key, text]) => <option key={key} value={key}>{t(text)}</option>)}</select></label>
    <label>{t('你感受到的风险程度')}<select name="level" defaultValue="2">{LEVELS.map((text,i) => <option key={text} value={i+1}>{t(text)}</option>)}</select></label>
    <label className="community-consent"><input type="checkbox" name="consent" required />{t('我同意审核后向所有访客公开位置、时间和风险程度，且未填写个人信息。')}</label>
    {mutation.isError && <p role="alert">{t('提交未成功。请检查时间、位置与文字，或稍后重试。')}</p>}
    <button disabled={!point || mutation.isPending}>{t(mutation.isPending ? '正在提交' : '提交审核')}</button>
   </form>}
  </div><div><h3>{t('已公开的用户观察')}</h3><p>{t('仅显示当前模拟场景的最新 50 条；风险程度为用户主观判断，不是工程评级。')}</p>
   {!reports.length && <p>{t('暂无已公开报告。你可以提交第一条观察。')}</p>}
   {reports.map(r => <article key={r.id}><strong>{r.location}</strong><p>{t(TYPES[r.risk_type as keyof typeof TYPES] ?? TYPES.other)} · {t(LEVELS[r.severity-1] ?? LEVELS[0])}</p><time>{new Date(r.observed_at).toLocaleString(lang === 'zh' ? 'zh-CN' : 'en')}</time><p>X {r.x.toFixed(1)} · Z {r.z.toFixed(1)} m</p><small>{t('用户反馈 · 未经独立核实')}</small></article>)}
  </div></div>
 </section>;
}
