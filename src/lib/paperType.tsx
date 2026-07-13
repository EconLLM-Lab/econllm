import { FileText, BookOpenCheck, Rss, MessageSquareQuote } from "lucide-react";
import type { LucideIcon } from "lucide-react";

export type PaperType = "e-print" | "peer-reviewed" | "opinion" | "blog";

export const paperTypeMeta: Record<
  PaperType,
  { label: string; ctaLabel: string; icon: LucideIcon; iconClass: string; badgeClass: string }
> = {
  "e-print": {
    label: "E-Print",
    ctaLabel: "Read e-print",
    icon: FileText,
    iconClass: "text-primary",
    badgeClass: "bg-primary/10 text-primary border-primary/20",
  },
  "peer-reviewed": {
    label: "Peer Reviewed",
    ctaLabel: "Read peer-reviewed article",
    icon: BookOpenCheck,
    iconClass: "text-purple",
    badgeClass: "bg-purple/10 text-purple-dark border-purple/20",
  },
  opinion: {
    label: "Opinion",
    ctaLabel: "Read opinion piece",
    icon: MessageSquareQuote,
    iconClass: "text-orange-500",
    badgeClass: "bg-orange-100 text-orange-700 border-orange-200",
  },
  blog: {
    label: "Blog",
    ctaLabel: "Read blog post",
    icon: Rss,
    iconClass: "text-accent",
    badgeClass: "bg-accent/10 text-accent border-accent/20",
  },
};

export const getPaperTypeMeta = (type?: string) =>
  paperTypeMeta[(type as PaperType) || "e-print"] ?? paperTypeMeta["e-print"];
