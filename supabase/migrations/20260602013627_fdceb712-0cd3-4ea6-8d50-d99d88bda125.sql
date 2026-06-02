
GRANT SELECT ON public.team_members TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.team_members TO authenticated;
GRANT ALL ON public.team_members TO service_role;

GRANT SELECT ON public.workshops TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.workshops TO authenticated;
GRANT ALL ON public.workshops TO service_role;

GRANT SELECT ON public.workshop_presenters TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.workshop_presenters TO authenticated;
GRANT ALL ON public.workshop_presenters TO service_role;

GRANT SELECT ON public.research_projects TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.research_projects TO authenticated;
GRANT ALL ON public.research_projects TO service_role;

GRANT SELECT ON public.research_project_authors TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.research_project_authors TO authenticated;
GRANT ALL ON public.research_project_authors TO service_role;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
