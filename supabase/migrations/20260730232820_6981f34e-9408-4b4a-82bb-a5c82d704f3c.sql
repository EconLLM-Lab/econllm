ALTER TABLE public.research_projects ADD COLUMN IF NOT EXISTS journal_url TEXT;

GRANT SELECT ON public.research_projects TO anon;
GRANT SELECT ON public.research_projects TO authenticated;
GRANT ALL ON public.research_projects TO service_role;