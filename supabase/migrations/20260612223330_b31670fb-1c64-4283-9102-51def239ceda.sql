
-- Academic fields on research_projects
ALTER TABLE public.research_projects
  ADD COLUMN IF NOT EXISTS published_year INTEGER,
  ADD COLUMN IF NOT EXISTS doi TEXT,
  ADD COLUMN IF NOT EXISTS arxiv_id TEXT,
  ADD COLUMN IF NOT EXISTS venue TEXT;

-- Backfill published_year from created_at where missing
UPDATE public.research_projects
SET published_year = EXTRACT(YEAR FROM created_at)::int
WHERE published_year IS NULL;

-- Affiliate Labs table
CREATE TABLE IF NOT EXISTS public.affiliate_labs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  url TEXT,
  image_url TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT ON public.affiliate_labs TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.affiliate_labs TO authenticated;
GRANT ALL ON public.affiliate_labs TO service_role;

ALTER TABLE public.affiliate_labs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can view affiliate labs"
  ON public.affiliate_labs FOR SELECT
  TO anon, authenticated USING (true);

CREATE POLICY "Admins can insert affiliate labs"
  ON public.affiliate_labs FOR INSERT
  TO authenticated WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can update affiliate labs"
  ON public.affiliate_labs FOR UPDATE
  TO authenticated USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can delete affiliate labs"
  ON public.affiliate_labs FOR DELETE
  TO authenticated USING (has_role(auth.uid(), 'admin'::app_role));

CREATE TRIGGER update_affiliate_labs_updated_at
  BEFORE UPDATE ON public.affiliate_labs
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Seed existing affiliate
INSERT INTO public.affiliate_labs (name, description, url, image_url, sort_order)
SELECT
  'Talking to Machines',
  'Harnessing AI to enhance the power of experimental social science research to improve the human condition.',
  'https://talkingtomachines.org/',
  '/ttm-logo.png',
  0
WHERE NOT EXISTS (SELECT 1 FROM public.affiliate_labs);
