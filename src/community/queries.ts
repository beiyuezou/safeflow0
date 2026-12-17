import { useEffect } from 'react';
import { queryOptions, useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { supabase } from '../integrations/supabase/client';
export const reportKey = (scene: string) => ['community-reports', scene] as const;
export const reportsOptions = (scene: string) => queryOptions({
 queryKey: reportKey(scene), staleTime: 10000, refetchInterval: 30000,
 queryFn: async () => {
  const { data, error } = await supabase.from('risk_reports').select('id,scene_id,x,z,location,observed_at,risk_type,severity,created_at').eq('scene_id', scene).eq('status','published').order('created_at', { ascending: false }).order('id').limit(50);
  if (error) throw error;
  return data;
 },
});

export function usePublicReports(scene: string) {
 const client = useQueryClient();
 const result = useSuspenseQuery(reportsOptions(scene));
 useEffect(() => {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const refresh = () => { if (!timer) timer = setTimeout(() => { timer = undefined; client.invalidateQueries({ queryKey: reportKey(scene) }); }, 250); };
  const channel = supabase.channel(`risk-${scene}-${crypto.randomUUID()}`)
   .on('postgres_changes', { event:'INSERT', schema:'public', table:'risk_reports', filter:`scene_id=eq.${scene}` }, refresh)
   .on('postgres_changes', { event:'UPDATE', schema:'public', table:'risk_reports', filter:`scene_id=eq.${scene}` }, refresh)
   .subscribe(status => { if (status === 'SUBSCRIBED') refresh(); });
  return () => { clearTimeout(timer); supabase.removeChannel(channel); };
 }, [client, scene]);
 return result;
}
export function PublicReportObserver({scene,onPins}: {scene:string;onPins:(pins:Array<{id:string;x:number;z:number;severity:number}>)=>void}) {
 const {data} = usePublicReports(scene);
 useEffect(() => { onPins(data); },[data,onPins]);
 return null;
}
