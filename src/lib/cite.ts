/**
 * Generate a BibTeX entry for a research paper.
 */
export interface CitePaper {
  title: string;
  authors: string[];
  year?: number | null;
  doi?: string | null;
  arxiv_id?: string | null;
  paper_url?: string | null;
  venue?: string | null;
  type?: string;
}

const slugify = (s: string) =>
  s.toLowerCase().replace(/[^a-z0-9]+/g, "").slice(0, 24) || "paper";

const formatAuthorsBibtex = (authors: string[]) =>
  authors
    .map((a) => {
      const parts = a.trim().split(/\s+/);
      if (parts.length < 2) return a;
      const last = parts.pop();
      return `${last}, ${parts.join(" ")}`;
    })
    .join(" and ");

export const buildBibtex = (paper: CitePaper): string => {
  const firstAuthorLast =
    paper.authors[0]?.trim().split(/\s+/).slice(-1)[0]?.toLowerCase() || "anon";
  const year = paper.year ?? new Date().getFullYear();
  const key = `${firstAuthorLast}${year}${slugify(paper.title).slice(0, 12)}`;

  const entryType =
    paper.type === "peer-reviewed"
      ? "article"
      : paper.arxiv_id || paper.type === "e-print"
      ? "misc"
      : "misc";

  const fields: [string, string | undefined | null][] = [
    ["title", `{${paper.title}}`],
    ["author", paper.authors.length ? formatAuthorsBibtex(paper.authors) : undefined],
    ["year", String(year)],
    ["journal", paper.venue || undefined],
    ["doi", paper.doi || undefined],
    ["eprint", paper.arxiv_id || undefined],
    [
      "archivePrefix",
      paper.arxiv_id ? "arXiv" : undefined,
    ],
    ["url", paper.paper_url || (paper.doi ? `https://doi.org/${paper.doi}` : undefined)],
  ];

  const body = fields
    .filter(([, v]) => v != null && v !== "")
    .map(([k, v]) => `  ${k} = {${v}}`)
    .join(",\n");

  return `@${entryType}{${key},\n${body}\n}`;
};

export const doiUrl = (doi: string) =>
  doi.startsWith("http") ? doi : `https://doi.org/${doi.replace(/^doi:/i, "")}`;

export const arxivUrl = (id: string) =>
  id.startsWith("http") ? id : `https://arxiv.org/abs/${id.replace(/^arxiv:/i, "")}`;
