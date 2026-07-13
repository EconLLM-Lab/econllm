export type MediaType = "podcast" | "article" | "video" | "social";

export type MediaMention = {
  id: string;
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
 */
export const mediaMentions: MediaMention[] = [
  {
    id: "unscripted-augusto-gonzalez-2026-07",
    title: "Unscripted with Augusto Gonzalez",
    outlet: "Podbean",
    date: "2026-07-06",
    url: "https://www.podbean.com/ei/pb-7j6sw-1b06cf2",
    type: "podcast",
    featuredMember: "Augusto Gonzalez",
    summary:
      "A wide-ranging conversation on AI, economics, and the research direction of the EconLLM Lab.",
  },
];

export const recentMediaMentions = (n: number) =>
  [...mediaMentions]
    .sort((a, b) => (a.date < b.date ? 1 : -1))
    .slice(0, n);
