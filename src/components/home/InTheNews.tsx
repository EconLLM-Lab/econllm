import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { ArrowRight, ArrowUpRight, Mic, Newspaper, PlayCircle, AtSign, Radio } from "lucide-react";
import { recentMediaMentions, type MediaType } from "@/data/mediaMentions";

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

const InTheNews = () => {
  const items = recentMediaMentions(3);
  if (items.length === 0) return null;

  const single = items.length === 1;

  return (
    <section className="py-24 md:py-32 bg-background relative">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          viewport={{ once: true }}
          className="text-center mb-14"
        >
          <span className="inline-block px-4 py-1.5 rounded-full bg-[hsl(221,83%,53%,0.1)] text-[hsl(221,83%,53%)] text-sm font-semibold mb-4 tracking-wide uppercase">
            In the News
          </span>
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold text-foreground font-heading">
            Where we've been featured
          </h2>
          <p className="mt-4 max-w-2xl mx-auto text-muted-foreground text-lg">
            Interviews, articles, and podcasts featuring the lab and its members.
          </p>
        </motion.div>

        <div
          className={
            single
              ? "max-w-2xl mx-auto"
              : "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-6xl mx-auto"
          }
        >
          {items.map((m, i) => {
            const Icon = iconFor(m.type);
            return (
              <motion.div
                key={m.id}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: i * 0.1 }}
                viewport={{ once: true }}
              >
                <Link
                  to={`/press/${m.slug}`}
                  className="group relative flex flex-col h-full rounded-2xl border border-border bg-card p-7 hover:border-[hsl(221,83%,53%,0.35)] hover:shadow-[0_12px_40px_-16px_hsl(221,83%,30%,0.25)] transition-all duration-500 hover:-translate-y-0.5"
                >
                  <div className="flex items-center justify-between mb-5">
                    <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[hsl(221,83%,53%)]">
                      <Icon className="w-3.5 h-3.5" />
                      {labelFor(m.type)}
                    </span>
                    <ArrowUpRight className="w-4 h-4 text-muted-foreground/60 group-hover:text-[hsl(221,83%,53%)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all duration-300" />
                  </div>

                  <div className="text-xs text-muted-foreground mb-2">
                    {m.outlet} · {formatDate(m.date)}
                  </div>

                  <h3 className="font-heading text-xl md:text-2xl text-foreground leading-snug mb-3">
                    {m.title}
                  </h3>

                  {m.summary && (
                    <p className="text-sm text-muted-foreground leading-relaxed line-clamp-4">
                      {m.summary}
                    </p>
                  )}
                </Link>
              </motion.div>
            );
          })}
        </div>

        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.3 }}
          viewport={{ once: true }}
          className="mt-12 text-center"
        >
          <Link
            to="/press"
            className="inline-flex items-center gap-1.5 text-[hsl(221,83%,53%)] hover:text-[hsl(221,83%,45%)] font-semibold text-sm group"
          >
            View all coverage
            <ArrowRight className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-1" />
          </Link>
        </motion.div>
      </div>
    </section>
  );
};

export default InTheNews;
