-- Restrict anon access to team_members.email via column-level privileges
REVOKE SELECT ON public.team_members FROM anon;
GRANT SELECT (id, name, position, institution, profile_image_url, linkedin_url, website_url, medium_url, created_at, updated_at) ON public.team_members TO anon;