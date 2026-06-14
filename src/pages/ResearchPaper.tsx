import { useParams, Link, Navigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { ArrowLeft, ArrowUpRight, BookOpenText, FlaskConical, Brain, ExternalLink, FileText, Quote, Check } from "lucide-react";
import { useState } from "react";

import { supabase } from "@/integrations/supabase/client";
import { GlassCard } from "@/components/ui/glass-card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Seo } from "@/components/Seo";
import { useToast } from "@/hooks/use-toast";
import { buildBibtex, doiUrl, arxivUrl } from "@/lib/cite";
import { slugify } from "@/lib/slug";

const getIcon = (type: string) => {
  switch (type) {
    case "e-print": return <BookOpenText className="h-5 w-5 text-primary" />;
    case "peer-reviewed": return <FlaskConical className="h-5 w-5 text-purple" />;
    case "blog": return <ExternalLink className="h-5 w-5 text-accent" />;
    case "opinion": return <Brain className="h-5 w-5 text-orange-500" />;
    default: return <BookOpenText className="h-5 w-5 text-primary" />;
  }
};

const getBadgeStyle = (type: string) => {
  switch (type) {
    case "peer-reviewed": return "bg-purple/10 text-purple-dark border-purple/20";
    case "e-print": return "bg-primary/10 text-primary border-primary/20";
    case "blog": return "bg-accent/10 text-accent border-accent/20";
    case "opinion": return "bg-orange-100 text-orange-700 border-orange-200";
    default: return "bg-muted text-muted-foreground border-border";
  }
};

const ResearchPaper = () => {
  const { slug } = useParams<{ slug: string }>();
  const { toast } = useToast();
  const [copied, setCopied] = useState(false);

  const { data: papers = [], isLoading } = useQuery({
    queryKey: ["research-papers"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("research_projects")
        .select(`
          id, title, description, paper_url, type, created_at,
          published_year, doi, arxiv_id, venue,
          research_project_authors ( team_members ( name ) )
        `)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data.map((p: any) => ({
        ...p,
        year: p.published_year ?? new Date(p.created_at).getFullYear(),
        authors: p.research_project_authors?.map((rpa: any) => rpa.team_members.name) || [],
      }));
    },
  });

  if (isLoading) {
    return (
      <div className="min-h-screen liquid-gradient pt-32 pb-16">
        <div className="container mx-auto px-4 max-w-3xl">
          <Skeleton className="h-8 w-32 mb-6" />
          <Skeleton className="h-10 w-3/4 mb-4" />
          <Skeleton className="h-4 w-full mb-2" />
          <Skeleton className="h-4 w-2/3" />
        </div>
      </div>
    );
  }

  const paper = papers.find((p: any) => slugify(p.title) === slug);
  if (!paper) return <Navigate to="/research" replace />;

  const url = paper.paper_url || (paper.doi ? doiUrl(paper.doi) : paper.arxiv_id ? arxivUrl(paper.arxiv_id) : undefined);
  const authorsStr = paper.authors.join(", ");
  const description = paper.description
    ? (paper.description.length > 200 ? paper.description.slice(0, 197) + "..." : paper.description)
    : `${paper.title}${authorsStr ? ` by ${authorsStr}` : ""} — research from EconLLM Lab.`;

  const handleCite = async () => {
    const bibtex = buildBibtex({
      title: paper.title, authors: paper.authors, year: paper.year,
      doi: paper.doi, arxiv_id: paper.arxiv_id, paper_url: paper.paper_url,
      venue: paper.venue, type: paper.type,
    });
    try {
      await navigator.clipboard.writeText(bibtex);
      setCopied(true);
      toast({ title: "BibTeX copied", description: "Citation ready to paste." });
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast({ title: "Copy failed", variant: "destructive" });
    }
  };

  return (
    <div className="min-h-screen overflow-hidden">
      <Seo
        title={paper.title}
        description={description}
        path={`/research/${slug}`}
        ogType="article"
        image={`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/og-paper?slug=${encodeURIComponent(slug!)}`}
        jsonLd={{
          "@context": "https://schema.org",
          "@type": "ScholarlyArticle",
          headline: paper.title,
          name: paper.title,
          description: paper.description || description,
          datePublished: String(paper.year),
          author: paper.authors.map((n: string) => ({ "@type": "Person", name: n })),
          publisher: { "@type": "Organization", name: "EconLLM Lab", url: "https://econllm-lab.com" },
          url: `https://econllm-lab.com/research/${slug}`,
          ...(paper.doi ? { sameAs: doiUrl(paper.doi) } : {}),
          ...(paper.arxiv_id ? { identifier: `arXiv:${paper.arxiv_id}` } : {}),
          ...(paper.venue ? { isPartOf: { "@type": "Periodical", name: paper.venue } } : {}),
        }}
      />

      <div className="absolute inset-0 -z-10 overflow-hidden">
        <div className="absolute top-0 left-0 right-0 h-[600px] liquid-gradient" />
      </div>

      <section className="relative pt-32 pb-16">
        <div className="absolute inset-0 bg-gradient-to-br from-[hsl(222,47%,11%)] via-[hsl(221,83%,15%)] to-[hsl(270,50%,20%)]" />
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="max-w-3xl mx-auto"
          >
            <Link
              to="/research"
              className="inline-flex items-center gap-2 text-sm text-white/70 hover:text-white transition-colors mb-6"
            >
              <ArrowLeft className="w-4 h-4" /> Back to Research
            </Link>
            <Badge className={`capitalize border text-xs font-medium mb-4 ${getBadgeStyle(paper.type)}`}>
              {paper.type}
            </Badge>
            <h1 className="text-3xl sm:text-4xl font-bold mb-4 font-heading">
              <span className="bg-gradient-to-r from-[hsl(200,80%,60%)] via-[hsl(221,83%,65%)] to-[hsl(330,80%,70%)] bg-clip-text text-transparent">
                {paper.title}
              </span>
            </h1>
            {authorsStr && <p className="text-white/70 mb-2">{authorsStr}</p>}
            <p className="text-sm text-white/50">
              {paper.year}{paper.venue ? ` · ${paper.venue}` : ""}
            </p>
          </motion.div>
        </div>
      </section>

      <section className="py-12">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-3xl">
          <GlassCard className="p-8">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-xl glass-subtle flex items-center justify-center shrink-0">
                {getIcon(paper.type)}
              </div>
              <h2 className="text-lg font-semibold text-foreground">Abstract</h2>
            </div>
            <p className="text-foreground/80 leading-relaxed whitespace-pre-line">
              {paper.description || "No abstract available."}
            </p>

            <div className="mt-8 pt-6 border-t border-border/50 flex flex-wrap items-center gap-x-6 gap-y-3">
              {paper.paper_url && (
                <a
                  href={paper.paper_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:text-primary/80 transition-colors"
                >
                  Read Full Paper <ArrowUpRight className="w-4 h-4" />
                </a>
              )}
              {paper.doi && (
                <a href={doiUrl(paper.doi)} target="_blank" rel="noopener noreferrer"
                   className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-primary transition-colors">
                  <FileText className="w-4 h-4" /> DOI
                </a>
              )}
              {paper.arxiv_id && (
                <a href={arxivUrl(paper.arxiv_id)} target="_blank" rel="noopener noreferrer"
                   className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-primary transition-colors">
                  <ExternalLink className="w-4 h-4" /> arXiv
                </a>
              )}
              <button
                type="button"
                onClick={handleCite}
                className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-primary transition-colors ml-auto"
              >
                {copied ? <><Check className="w-4 h-4" /> Copied</> : <><Quote className="w-4 h-4" /> Cite (BibTeX)</>}
              </button>
            </div>
          </GlassCard>
        </div>
      </section>
    </div>
  );
};

export default ResearchPaper;
