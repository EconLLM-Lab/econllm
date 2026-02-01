-- Phase 1A: Create base tables first
-- Create team_members table
CREATE TABLE public.team_members (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    position TEXT NOT NULL,
    institution TEXT,
    email TEXT,
    profile_image_url TEXT,
    linkedin_url TEXT,
    website_url TEXT,
    medium_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create research_projects table
CREATE TABLE public.research_projects (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    type TEXT NOT NULL,
    paper_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create workshops table
CREATE TABLE public.workshops (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    date DATE NOT NULL,
    youtube_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create junction table for research project authors
CREATE TABLE public.research_project_authors (
    research_project_id UUID REFERENCES public.research_projects(id) ON DELETE CASCADE NOT NULL,
    team_member_id UUID REFERENCES public.team_members(id) ON DELETE CASCADE NOT NULL,
    PRIMARY KEY (research_project_id, team_member_id)
);

-- Create junction table for workshop presenters
CREATE TABLE public.workshop_presenters (
    workshop_id UUID REFERENCES public.workshops(id) ON DELETE CASCADE NOT NULL,
    team_member_id UUID REFERENCES public.team_members(id) ON DELETE CASCADE NOT NULL,
    PRIMARY KEY (workshop_id, team_member_id)
);

-- Enable RLS on all content tables
ALTER TABLE public.team_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.research_projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workshops ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.research_project_authors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workshop_presenters ENABLE ROW LEVEL SECURITY;

-- Create app_role enum type
CREATE TYPE public.app_role AS ENUM ('admin', 'moderator');

-- Create user_roles table
CREATE TABLE public.user_roles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    role public.app_role NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    UNIQUE (user_id, role)
);

-- Enable Row Level Security on user_roles
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- Create security definer function to check roles (prevents RLS recursion)
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role public.app_role)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role = _role
  )
$$;

-- Create updated_at trigger function
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

-- Add triggers for updated_at
CREATE TRIGGER update_team_members_updated_at
    BEFORE UPDATE ON public.team_members
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_research_projects_updated_at
    BEFORE UPDATE ON public.research_projects
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_workshops_updated_at
    BEFORE UPDATE ON public.workshops
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();

-- RLS Policies for user_roles table
CREATE POLICY "Admins can view user_roles"
ON public.user_roles FOR SELECT TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can insert user_roles"
ON public.user_roles FOR INSERT TO authenticated
WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can update user_roles"
ON public.user_roles FOR UPDATE TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can delete user_roles"
ON public.user_roles FOR DELETE TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

-- RLS Policies for team_members
CREATE POLICY "Public can view team members"
ON public.team_members FOR SELECT TO anon, authenticated USING (true);

CREATE POLICY "Admins can insert team members"
ON public.team_members FOR INSERT TO authenticated
WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can update team members"
ON public.team_members FOR UPDATE TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can delete team members"
ON public.team_members FOR DELETE TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

-- RLS Policies for research_projects
CREATE POLICY "Public can view research projects"
ON public.research_projects FOR SELECT TO anon, authenticated USING (true);

CREATE POLICY "Admins can insert research projects"
ON public.research_projects FOR INSERT TO authenticated
WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can update research projects"
ON public.research_projects FOR UPDATE TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can delete research projects"
ON public.research_projects FOR DELETE TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

-- RLS Policies for workshops
CREATE POLICY "Public can view workshops"
ON public.workshops FOR SELECT TO anon, authenticated USING (true);

CREATE POLICY "Admins can insert workshops"
ON public.workshops FOR INSERT TO authenticated
WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can update workshops"
ON public.workshops FOR UPDATE TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can delete workshops"
ON public.workshops FOR DELETE TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

-- RLS Policies for research_project_authors
CREATE POLICY "Public can view research project authors"
ON public.research_project_authors FOR SELECT TO anon, authenticated USING (true);

CREATE POLICY "Admins can insert research project authors"
ON public.research_project_authors FOR INSERT TO authenticated
WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can update research project authors"
ON public.research_project_authors FOR UPDATE TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can delete research project authors"
ON public.research_project_authors FOR DELETE TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

-- RLS Policies for workshop_presenters
CREATE POLICY "Public can view workshop presenters"
ON public.workshop_presenters FOR SELECT TO anon, authenticated USING (true);

CREATE POLICY "Admins can insert workshop presenters"
ON public.workshop_presenters FOR INSERT TO authenticated
WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can update workshop presenters"
ON public.workshop_presenters FOR UPDATE TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can delete workshop presenters"
ON public.workshop_presenters FOR DELETE TO authenticated
USING (public.has_role(auth.uid(), 'admin'));