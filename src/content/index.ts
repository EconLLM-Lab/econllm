/**
 * Site content, kept as files in the repo (moved out of the Lovable Cloud database on 2026-12-20).
 *
 * To change what the site shows, edit the JSON files in this folder and open a PR.
 * The field names match the old database tables, so the pages did not need to change shape.
 * Member photos live in /public/team/; `profile_image_url` is the public path.
 * Member email addresses are deliberately not stored here: everything in this folder ships to browsers.
 */
import teamMembersJson from "./team_members.json";
import researchProjectsJson from "./research_projects.json";
import researchProjectAuthorsJson from "./research_project_authors.json";
import workshopsJson from "./workshops.json";
import workshopPresentersJson from "./workshop_presenters.json";
import affiliateLabsJson from "./affiliate_labs.json";

export interface TeamMember {
  id: string;
  name: string;
  position: string;
  institution: string | null;
  profile_image_url: string | null;
  linkedin_url: string | null;
  website_url: string | null;
  medium_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface ResearchProject {
  id: string;
  title: string;
  description: string | null;
  type: string | null;
  paper_url: string | null;
  journal_url: string | null;
  published_year: number | null;
  doi: string | null;
  arxiv_id: string | null;
  venue: string | null;
  created_at: string;
  updated_at: string;
}

export interface Workshop {
  id: string;
  title: string;
  description: string | null;
  date: string;
  youtube_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface AffiliateLab {
  id: string;
  name: string;
  description: string | null;
  url: string | null;
  image_url: string | null;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

interface Link { [key: string]: string }

export const teamMembers = teamMembersJson as TeamMember[];
export const researchProjects = researchProjectsJson as ResearchProject[];
export const workshops = workshopsJson as Workshop[];
export const affiliateLabs = (affiliateLabsJson as AffiliateLab[])
  .slice()
  .sort((a, b) => a.sort_order - b.sort_order || a.name.localeCompare(b.name));

const researchProjectAuthors = researchProjectAuthorsJson as Link[];
const workshopPresenters = workshopPresentersJson as Link[];
const memberById = new Map(teamMembers.map((m) => [m.id, m]));

/** Lab members linked as authors of a paper (in file order). */
export function paperAuthors(projectId: string): TeamMember[] {
  return researchProjectAuthors
    .filter((l) => l.research_project_id === projectId)
    .map((l) => memberById.get(l.team_member_id))
    .filter((m): m is TeamMember => Boolean(m));
}

/** Lab members linked as presenters of a workshop (in file order). */
export function workshopPresentersOf(workshopId: string): TeamMember[] {
  return workshopPresenters
    .filter((l) => l.workshop_id === workshopId)
    .map((l) => memberById.get(l.team_member_id))
    .filter((m): m is TeamMember => Boolean(m));
}
