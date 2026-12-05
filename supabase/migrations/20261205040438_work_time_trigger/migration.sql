CREATE OR REPLACE FUNCTION public.add_work_time()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  UPDATE public.profiles
  SET total_work_secs = total_work_secs + NEW.duration_secs
  WHERE id = NEW.user_id;
  RETURN NEW;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER sessions_add_work_time
AFTER INSERT ON public.sessions
FOR EACH ROW
WHEN (NEW.type = 'work')
EXECUTE FUNCTION public.add_work_time();
--> statement-breakpoint
UPDATE public.profiles p
SET total_work_secs = COALESCE((
  SELECT SUM(s.duration_secs) FROM public.sessions s
  WHERE s.user_id = p.id AND s.type = 'work'
), 0);