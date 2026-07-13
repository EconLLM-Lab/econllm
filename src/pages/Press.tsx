import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { ArrowUpRight, Mic, Newspaper, PlayCircle, AtSign, Radio } from "lucide-react";
import { Seo } from "@/components/Seo";
import { mediaMentions, type MediaType } from "@/data/mediaMentions";

const iconFor = (t: MediaType) => {
  switch (t) {
    case "podcast": return Mic;
    case "article": return Newspaper;
    case "video": return PlayCircle;
    case "social": return AtSign;
    default: return Radio;
  }
};

const labelFor = (t: MediaType) =>
  ({ podcast: "Podcast", article: "Article", video: "Video", social: "Social" }[t]);

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });

const FILTERS: { key: "all" | MediaType; label: string }[] = [
  { key: "all", label: "All" },
  { key: "podcast", label: "Podcasts" },
  { key: "article", label: "Articles" },
  { key: "video", label: "Videos" },
  { key: "social", label: "Social" },
];

const Press = () => {
  const [filter, setFilter] = useState<"all" | MediaType>("all");

  const grouped = useMemo(() => {
    const filtered = [...mediaMentions]
      .filter((m) => filter === "all" || m.type === filter)
      .sort((a, b) => (a.date < b.date ? 1 : -1));
    const byYear = new Map<string, typeof filtered>();
    for (const m of filtered) {
      const y = m.date.slice(0, 4);
      if (!byYear.has(y)) byYear.set(y, []);
      byYear.get(y)!.push(m);
    }
    return Array.from(byYear.entries());
  }, [filter]);

  return (
    <>
      <Seo
        title="In the News — EconLLM Lab"
        description="Interviews, articles, podcasts, and features covering the EconLLM Lab and its members."
        path="/press"
        jsonLd={{
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: "In the News — EconLLM Lab",
          url: "https://econllm-lab.com/press",
        }}
      />

      {/* Dark hero */}
      <section className="relative pt-28 pb-20 md:pt-36 md:pb-28 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-[hsl(222,47%,11%)] via-[hsl(221,83%,15%)] to-[hsl(270,50%,20%)]" />
        <div className="absolute inset-0 bg-grid-pattern opacity-[0.04] pointer-events-none" />
        <div className="container relative z-10 mx-auto px-4 sm:px-6 lg:px-8 text-center max-w-3xl">
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7 }}
            className="font-heading text-4xl sm:text-5xl md:text-6xl font-extrabold leading-tight tracking-tight"
          >
            <span className="bg-gradient-to-r from-[hsl(200,80%,60%)] via-[hsl(221,83%,65%)] to-[hsl(320,70%,70%)] bg-clip-text text-transparent">
              In the News
            </span>
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.15 }}
            className="mt-6 text-lg md:text-xl text-white/70 leading-relaxed"
          >
            Where the lab and its members have been featured — interviews,
            articles, and podcasts across the AI and economics communities.
          </motion.p>
        </div>
      </section>

      {/* Light body */}
      <section className="liquid-gradient py-16 md:py-24">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-5xl">
          {/* Filters */}
          <div className="flex flex-wrap justify-center gap-2 mb-14">
            {FILTERS.map((f) => (
              <button
                key={f.key}
                onClick={() => setFilter(f.key)}
                className={`px-4 py-1.5 rounded-full text-sm font-medium border transition-all ${
                  filter === f.key
                    ? "bg-[hsl(221,83%,53%)] text-white border-[hsl(221,83%,53%)]"
                    : "bg-white text-muted-foreground border-border hover:border-[hsl(221,83%,53%,0.4)] hover:text-foreground"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {grouped.length === 0 && (
            <p className="text-center text-muted-foreground">
              No coverage in this category yet.
            </p>
          )}

          {grouped.map(([year, items]) => (
            <div key={year} className="mb-14 last:mb-0">
              <h2 className="font-heading text-2xl md:text-3xl text-foreground mb-6 flex items-baseline gap-4">
                <span>{year}</span>
                <span className="h-px flex-1 bg-border" />
              </h2>
              <ul className="space-y-3">
                {items.map((m) => {
                  const Icon = iconFor(m.type);
                  return (
                    <li key={m.id}>
                      <a
                        href={m.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group flex items-start gap-4 p-5 rounded-xl bg-white border border-border hover:border-[hsl(221,83%,53%,0.35)] hover:shadow-md transition-all"
                      >
                        <span className="mt-1 shrink-0 w-9 h-9 rounded-lg bg-[hsl(221,83%,53%,0.08)] text-[hsl(221,83%,53%)] flex items-center justify-center">
                          <Icon className="w-4 h-4" />
                        </span>
                        <div className="flex-1 min-w-0">
                          <div className="text-xs text-muted-foreground mb-1">
                            {labelFor(m.type)} · {m.outlet} · {formatDate(m.date)}
                            {m.featuredMember && <> · Featuring {m.featuredMember}</>}
                          </div>
                          <div className="font-heading text-lg text-foreground group-hover:text-[hsl(221,83%,53%)] transition-colors">
                            {m.title}
                          </div>
                          {m.summary && (
                            <p className="text-sm text-muted-foreground mt-1 leading-relaxed">
                              {m.summary}
                            </p>
                          )}
                        </div>
                        <ArrowUpRight className="mt-1 w-4 h-4 text-muted-foreground/60 group-hover:text-[hsl(221,83%,53%)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
                      </a>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      </section>
    </>
  );
};

export default Press;
