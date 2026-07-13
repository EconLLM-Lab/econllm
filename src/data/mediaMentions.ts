export type MediaType = "podcast" | "article" | "video" | "social";

export type MediaMention = {
  id: string;
  slug: string;
  title: string;
  outlet: string;
  date: string; // ISO YYYY-MM-DD
  url: string;
  type: MediaType;
  featuredMember?: string;
  summary?: string;
};

/**
 * Ordered newest-first. Add new items to the top.
 * Non-technical editing: copy an existing block, change the fields.
 * `slug` must be unique and URL-safe — it drives the /press/:slug page.
 */
export const mediaMentions: MediaMention[] = [
  {
    id: "unscripted-augusto-gonzalez-2026-07",
    slug: "unscripted-augusto-gonzalez-bonorino",
    title: "Unscripted with Augusto Gonzalez-Bonorino",
    outlet: "Podbean",
    date: "2026-07-06",
    url: "https://www.podbean.com/ei/pb-7j6sw-1b06cf2",
    type: "podcast",
    featuredMember: "Augusto Gonzalez-Bonorino",
    summary:
      "In this episode he and Jeff Pedowitz pursue the deepest version of the AI question: whose humanity is inside these machines? Augusto explains why economists see incentive structures where engineers see technical detail, why naive prompting cannot represent a culture, why the danger is exporting subtle prejudices rather than values, why AI should not drive policy for populations it barely understands, and why he believes open source is the only path that lets every community represent itself.",
  },
];

export const recentMediaMentions = (n: number) =>
  [...mediaMentions]
    .sort((a, b) => (a.date < b.date ? 1 : -1))
    .slice(0, n);

export const findMediaMention = (slug: string) =>
  mediaMentions.find((m) => m.slug === slug);
