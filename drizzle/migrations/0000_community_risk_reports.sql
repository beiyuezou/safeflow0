CREATE TABLE public.risk_reports (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 scene_id text NOT NULL CHECK (scene_id IN ('wait','board','island','retrofit','entrance','vertical','gates','corridor','tunnel','carinside')),
 x double precision NOT NULL CHECK (x BETWEEN -200 AND 200),
 z double precision NOT NULL CHECK (z BETWEEN -200 AND 200),
 location text NOT NULL CHECK (char_length(btrim(location)) BETWEEN 2 AND 120),
 observed_at timestamptz NOT NULL,
 risk_type text NOT NULL CHECK (risk_type IN ('edge','blind','help','lighting','conflict','other')),
 severity integer NOT NULL CHECK (severity BETWEEN 1 AND 4),
 status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','published','rejected')),
 created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.risk_reports TO anon, authenticated;
GRANT ALL ON public.risk_reports TO service_role;
ALTER TABLE public.risk_reports ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read published reports" ON public.risk_reports FOR SELECT TO anon, authenticated USING (status = 'published');
CREATE POLICY "Submit pending reports" ON public.risk_reports FOR INSERT TO anon, authenticated WITH CHECK (status = 'pending');
CREATE INDEX risk_reports_scene_public_idx ON public.risk_reports (scene_id, status, created_at DESC, id);
CREATE INDEX risk_reports_created_idx ON public.risk_reports (created_at DESC);
CREATE FUNCTION public.validate_risk_submission() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
 IF NEW.observed_at > now() + interval '5 minutes' OR NEW.observed_at < '2000-01-01'::timestamptz THEN
  RAISE EXCEPTION 'Invalid observation time';
 END IF;
 IF current_user IS NOT NULL AND (SELECT auth.role()) IN ('anon','authenticated') THEN
  PERFORM pg_advisory_xact_lock(610743);
  IF (SELECT count(*) FROM public.risk_reports WHERE created_at > now() - interval '1 minute') >= 30 THEN
   RAISE EXCEPTION 'Submission limit reached';
  END IF;
  NEW.created_at := now();
  NEW.status := 'pending';
 END IF;
 RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.validate_risk_submission() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER validate_risk_submission BEFORE INSERT ON public.risk_reports FOR EACH ROW EXECUTE FUNCTION public.validate_risk_submission();
ALTER PUBLICATION supabase_realtime ADD TABLE public.risk_reports;