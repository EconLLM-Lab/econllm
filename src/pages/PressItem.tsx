import { useParams, Link, Navigate } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowLeft, ArrowUpRight, Mic, Newspaper, PlayCircle, AtSign, Radio } from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { Seo } from "@/components/Seo";
import { findMediaMention, type MediaType } from "@/data/mediaMentions";

const iconFor: Record<MediaType, LucideIcon> = {
  podcast: Mic,
  article: Newspaper,
  video: PlayCircle,
  social: AtSign,
};

const labelFor: Record<MediaType, string> = {
  podcast: "Podcast",
  article: "Article",
  video: "Video",
  social: "Social",
};

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });

const PressItem = () => {
  const { slug } = useParams<{ slug: string }>();
  const item = slug ? findMediaMention(slug) : undefined;
  if (!item) return <Navigate to="/press" replace />;

  const Icon = iconFor[item.type] ?? Radio;

  const ogImage = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/og-press?slug=${encodeURIComponent(
    item.slug,
  )}&title=${encodeURIComponent(item.title)}&outlet=${encodeURIComponent(
    item.outlet,
  )}&type=${encodeURIComponent(item.type)}${
    item.featuredMember ? `&member=${encodeURIComponent(item.featuredMember)}` : ""
  }`;

  const description =
    item.summary && item.summary.length > 200
      ? item.summary.slice(0, 197) + "…"
      : item.summary || `${labelFor[item.type]} on ${item.outlet} featuring the EconLLM Lab.`;

  return (
    <>
      <Seo
        title={`${item.title} — ${item.outlet}`}
        description={description}
        path={`/press/${item.slug}`}
        ogType="article"
        image={ogImage}
        jsonLd={{
          "@context": "https://schema.org",
          "@type": "CreativeWork",
          headline: item.title,
          datePublished: item.date,
          url: `https://econllm-lab.com/press/${item.slug}`,
          publisher: { "@type": "Organization", name: item.outlet },
          author: item.featuredMember
            ? { "@type": "Person", name: item.featuredMember }
            : undefined,
        }}
      />

      {/* Dark hero */}
      <section className="relative pt-28 pb-16 md:pt-36 md:pb-20 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-[hsl(222,47%,11%)] via-[hsl(221,83%,15%)] to-[hsl(270,50%,20%)]" />
        <div className="absolute inset-0 bg-grid-pattern opacity-[0.04] pointer-events-none" />
        <div className="container relative z-10 mx-auto px-4 sm:px-6 lg:px-8 max-w-3xl">
          <Link
            to="/press"
            className="inline-flex items-center gap-2 text-white/70 hover:text-white text-sm mb-8 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" /> Back to In the News
          </Link>

          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="text-center"
          >
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-white/80 text-xs font-semibold uppercase tracking-wider mb-6">
              <Icon className="w-3.5 h-3.5" />
              {labelFor[item.type]}
            </span>
            <h1 className="font-heading text-3xl sm:text-4xl md:text-5xl font-extrabold leading-tight tracking-tight">
              <span className="bg-gradient-to-r from-[hsl(200,80%,60%)] via-[hsl(221,83%,65%)] to-[hsl(320,70%,70%)] bg-clip-text text-transparent">
                {item.title}
              </span>
            </h1>
            <p className="mt-6 text-white/70 text-sm md:text-base">
              {item.outlet} · {formatDate(item.date)}
              {item.featuredMember && <> · Featuring {item.featuredMember}</>}
            </p>
          </motion.div>
        </div>
      </section>

      {/* Light body */}
      <section className="liquid-gradient py-16 md:py-24">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-2xl">
          {item.summary && (
            <p className="text-lg text-foreground/80 leading-relaxed mb-10 font-heading">
              {item.summary}
            </p>
          )}

          <a
            href={item.url}
            target="_blank"
            rel="noopener noreferrer"
            className="group inline-flex items-center gap-2 px-7 py-3.5 rounded-xl bg-gradient-to-r from-[hsl(221,83%,53%)] to-[hsl(270,70%,60%)] text-white font-semibold text-sm hover:shadow-[0_8px_30px_-6px_hsl(221,83%,53%,0.4)] transition-all"
          >
            Open on {item.outlet}
            <ArrowUpRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </a>
        </div>
      </section>
    </>
  );
};

export default PressItem;
