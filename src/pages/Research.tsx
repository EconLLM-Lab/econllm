import { motion } from "framer-motion";
import { useState } from "react";
import { Link } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ExternalLink, BookOpenText, FlaskConical, Brain, ArrowUpRight, Quote, Check, FileText } from "lucide-react";


import { GlassCard } from "@/components/ui/glass-card";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Skeleton } from "@/components/ui/skeleton";
import { Seo } from "@/components/Seo";
import { useToast } from "@/hooks/use-toast";
import { buildBibtex, doiUrl, arxivUrl } from "@/lib/cite";
import { slugify } from "@/lib/slug";

type PaperType = "e-print" | "peer-reviewed" | "opinion" | "blog";

const Research = () => {
  // page-level head is rendered inline below via <Seo />
  const { toast } = useToast();
  const [selectedType, setSelectedType] = useState<PaperType | "all">("all");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const { data: papers = [], isLoading } = useQuery({
    queryKey: ["research-papers"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("research_projects")
        .select(`
          id,
          title,
          description,
          paper_url,
          type,
          created_at,
          published_year,
          doi,
          arxiv_id,
          venue,
          research_project_authors (
            team_members (
              name
            )
          )
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;

      return data.map((paper: any) => ({
        ...paper,
        year: paper.published_year ?? new Date(paper.created_at).getFullYear(),
        authors: paper.research_project_authors?.map(
          (rpa: any) => rpa.team_members.name
        ) || []
      }));
    }
  });

  const handleCite = async (paper: any) => {
    const bibtex = buildBibtex({
      title: paper.title,
      authors: paper.authors,
      year: paper.year,
      doi: paper.doi,
      arxiv_id: paper.arxiv_id,
      paper_url: paper.paper_url,
      venue: paper.venue,
      type: paper.type,
    });
    try {
      await navigator.clipboard.writeText(bibtex);
      setCopiedId(paper.id);
      toast({ title: "BibTeX copied", description: "Citation ready to paste." });
      setTimeout(() => setCopiedId((id) => (id === paper.id ? null : id)), 2000);
    } catch {
      toast({ title: "Copy failed", description: "Couldn't access the clipboard.", variant: "destructive" });
    }
  };

  const types: { value: PaperType | "all"; label: string }[] = [
    { value: "all", label: "All" },
    { value: "e-print", label: "E-print" },
    { value: "peer-reviewed", label: "Peer Reviewed" },
    { value: "opinion", label: "Opinion" },
    { value: "blog", label: "Blog" }
  ];

  const filteredPapers = papers.filter(
    paper => selectedType === "all" || paper.type === selectedType
  );

  const getIconForPaperType = (type: string) => {
    switch(type) {
      case 'e-print':
        return <BookOpenText className="h-5 w-5 text-primary" />;
      case 'peer-reviewed':
        return <FlaskConical className="h-5 w-5 text-purple" />;
      case 'blog':
        return <ExternalLink className="h-5 w-5 text-accent" />;
      case 'opinion':
        return <Brain className="h-5 w-5 text-orange-500" />;
      default:
        return <BookOpenText className="h-5 w-5 text-primary" />;
    }
  };

  const getBadgeStyle = (type: string) => {
    switch(type) {
      case 'peer-reviewed':
        return 'bg-purple/10 text-purple-dark border-purple/20';
      case 'e-print':
        return 'bg-primary/10 text-primary border-primary/20';
      case 'blog':
        return 'bg-accent/10 text-accent border-accent/20';
      case 'opinion':
        return 'bg-orange-100 text-orange-700 border-orange-200';
      default:
        return 'bg-muted text-muted-foreground border-border';
    }
  };

  return (
    <div className="min-h-screen overflow-hidden">
      <Seo
        title="Research"
        description="Working papers and publications from EconLLM Lab on synthetic cultural agents, LLMs as economic agents, cultural alignment, and high-dimensional econometrics."
        path="/research"
        jsonLd={{
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: "EconLLM Lab Research",
          url: "https://econllm-lab.com/research",
          description: "Working papers and publications from EconLLM Lab.",
          hasPart: papers.slice(0, 50).map((p: any) => ({
            "@type": "ScholarlyArticle",
            headline: p.title,
            datePublished: p.year ? String(p.year) : undefined,
            author: (p.authors || []).map((n: string) => ({ "@type": "Person", name: n })),
            url: p.paper_url || (p.doi ? doiUrl(p.doi) : p.arxiv_id ? arxivUrl(p.arxiv_id) : undefined),
          })),
        }}
      />
      {/* Light gradient background matching homepage */}
      <div className="absolute inset-0 -z-10 overflow-hidden">
        <div className="absolute top-0 left-0 right-0 h-[600px] liquid-gradient" />
        <motion.div
          className="gradient-blob w-96 h-96 bg-primary/10 top-20 left-[10%]"
          animate={{ x: [0, 15, 0], y: [0, 20, 0] }}
          transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }}
        />
        <motion.div
          className="gradient-blob w-80 h-80 bg-purple/15 top-40 right-[15%]"
          animate={{ x: [0, -20, 0], y: [0, 15, 0] }}
          transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
        />
        <motion.div
          className="gradient-blob w-64 h-64 bg-accent/10 bottom-20 left-[30%]"
          animate={{ x: [0, 10, 0], y: [0, -15, 0] }}
          transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
        />
      </div>

      <div className="relative z-10">
        {/* Dark Hero Section */}
        <section className="relative pt-32 pb-16 overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-[hsl(222,47%,11%)] via-[hsl(221,83%,15%)] to-[hsl(270,50%,20%)]" />
          <motion.div
            className="absolute w-[500px] h-[500px] rounded-full blur-[120px] bg-[hsl(221,83%,53%)] opacity-20 -top-32 -left-32"
            animate={{ x: [0, 40, 0], y: [0, 60, 0] }}
            transition={{ duration: 15, repeat: Infinity, ease: "easeInOut" }}
          />
          <motion.div
            className="absolute w-[400px] h-[400px] rounded-full blur-[100px] bg-[hsl(270,70%,60%)] opacity-[0.15] top-1/3 right-0"
            animate={{ x: [0, -50, 0], y: [0, 30, 0] }}
            transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
          />
          <div className="container mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className="max-w-3xl mx-auto text-center"
            >
              <motion.span
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.4, delay: 0.1 }}
                className="inline-block px-4 py-1.5 mb-6 text-sm font-medium rounded-full border border-white/15 bg-white/10 backdrop-blur-md text-white/90"
              >
                Our Research
              </motion.span>
              <h1 className="text-4xl sm:text-5xl font-bold mb-6 font-heading">
                <span className="bg-gradient-to-r from-[hsl(200,80%,60%)] via-[hsl(221,83%,65%)] to-[hsl(270,70%,65%)] bg-clip-text text-transparent">
                  Research
                </span>
              </h1>
              <p className="text-lg text-white/70 leading-relaxed mb-2">
                Discover our ongoing and completed research projects
              </p>
            </motion.div>

            {/* SCA Flagship Section */}
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.3 }}
              className="max-w-2xl mx-auto mt-8"
            >
              <div className="rounded-2xl border border-white/10 bg-white/5 backdrop-blur-md p-6 sm:p-8 text-left">
                <span className="inline-block px-3 py-1 text-xs font-semibold tracking-wide uppercase rounded-full bg-[hsl(270,70%,65%)]/20 text-[hsl(270,70%,75%)] border border-[hsl(270,70%,65%)]/20 mb-4">
                  Flagship Program
                </span>
                <h2 className="text-xl sm:text-2xl font-bold text-white mb-3">
                  Synthetic Cultural Agents
                </h2>
                <p className="text-white/60 leading-relaxed mb-6">
                  Synthetic Cultural Agents (SCAs) are LLM-based agents constructed to simulate target populations by incorporating cultural, linguistic, and behavioral profiling.
                </p>
                <p className="text-sm text-white/50 mb-4">We explore three levels of intervention:</p>
                <div className="space-y-3">
                  {[
                    { label: "Prompting & Retrieval", desc: "Scalable and rapid prototyping" },
                    { label: "Fine-Tuning", desc: "Data-driven alignment with population traits" },
                    { label: "Activation Engineering", desc: "Representation-level steering of model behavior" },
                  ].map((item) => (
                    <div key={item.label} className="flex items-start gap-3 text-sm">
                      <div className="mt-1.5 w-1.5 h-1.5 rounded-full bg-[hsl(221,83%,65%)] shrink-0" />
                      <p className="text-white/80">
                        <span className="font-semibold text-white">{item.label}</span>
                        <span className="text-white/50"> — {item.desc}</span>
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          </div>
        </section>

        {/* Filter + Papers Section */}
        <section className="py-16">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8">
            {/* Filter buttons */}
            <div className="flex flex-wrap justify-center gap-2 mb-12">
              {types.map((type) => (
                <Button
                  key={type.value}
                  variant={selectedType === type.value ? "default" : "outline"}
                  onClick={() => setSelectedType(type.value)}
                  className={`transition-all duration-300 ${
                    selectedType === type.value
                      ? "bg-gradient-to-r from-primary to-purple text-white border-transparent"
                      : "glass-subtle hover:bg-white/60"
                  }`}
                >
                  {type.label}
                </Button>
              ))}
            </div>

            {/* Papers grouped by year */}
            <div className="max-w-4xl mx-auto">
              {isLoading ? (
                <div className="grid gap-6">
                  {Array.from({ length: 3 }).map((_, index) => (
                    <GlassCard key={index} className="p-6">
                      <div className="flex items-center gap-3 mb-4">
                        <Skeleton className="h-10 w-10 rounded-xl" />
                        <div className="flex-1">
                          <Skeleton className="h-5 w-3/4 mb-2" />
                          <Skeleton className="h-3 w-1/3" />
                        </div>
                        <Skeleton className="h-6 w-20 rounded-full" />
                      </div>
                      <Skeleton className="h-4 w-full mb-2" />
                      <Skeleton className="h-4 w-2/3" />
                    </GlassCard>
                  ))}
                </div>
              ) : filteredPapers.length === 0 ? (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="text-center py-16"
                >
                  <p className="text-muted-foreground text-lg">No papers found for this category.</p>
                </motion.div>
              ) : (
                Array.from(
                  filteredPapers.reduce((acc, paper) => {
                    const year = (paper as { year: number }).year;
                    if (!acc.has(year)) acc.set(year, []);
                    acc.get(year)!.push(paper);
                    return acc;
                  }, new Map<number, typeof filteredPapers>())
                )
                  .sort(([a], [b]) => b - a)
                  .map(([year, yearPapers]) => (
                    <div key={year} className="mb-12 last:mb-0">
                      <div className="flex items-center gap-4 mb-6">
                        <h2 className="text-2xl font-bold text-foreground">{year}</h2>
                        <div className="h-px flex-1 bg-gradient-to-r from-border to-transparent" />
                        <span className="text-sm text-muted-foreground">
                          {yearPapers.length} {yearPapers.length === 1 ? "paper" : "papers"}
                        </span>
                      </div>
                      <div className="grid gap-6">
                        {yearPapers.map((paper, index) => (
                          <motion.div
                            key={paper.id}
                            initial={{ opacity: 0, y: 20 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.5, delay: index * 0.06 }}
                            viewport={{ once: true }}
                          >
                            <GlassCard className="p-6 group hover:shadow-xl transition-all duration-300">
                              <div className="flex items-start gap-4 mb-4">
                                <div className="w-10 h-10 rounded-xl glass-subtle flex items-center justify-center shrink-0 group-hover:border-primary/30 transition-colors">
                                  {getIconForPaperType(paper.type)}
                                </div>
                                <div className="flex-1 min-w-0">
                                  <h3 className="text-lg font-semibold text-foreground leading-tight mb-1">
                                    <Link
                                      to={`/research/${slugify(paper.title)}`}
                                      className="hover:text-primary transition-colors"
                                    >
                                      {paper.title}
                                    </Link>
                                  </h3>
                                  {paper.authors.length > 0 && (
                                    <p className="text-sm text-muted-foreground">
                                      {paper.authors.join(", ")}
                                    </p>
                                  )}
                                </div>
                                <Badge
                                  className={`capitalize shrink-0 border text-xs font-medium ${getBadgeStyle(paper.type)}`}
                                >
                                  {paper.type}
                                </Badge>
                              </div>

                              <p className="text-muted-foreground text-sm leading-relaxed mb-4 pl-14">
                                {paper.description}
                              </p>

                              {paper.venue && (
                                <p className="text-xs text-muted-foreground italic mb-3 pl-14">
                                  {paper.venue}
                                </p>
                              )}

                              <div className="pl-14 flex flex-wrap items-center gap-x-4 gap-y-2">
                                {paper.paper_url && (
                                  <a
                                    href={paper.paper_url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:text-primary/80 transition-colors group/link"
                                  >
                                    Read Paper
                                    <ArrowUpRight className="w-4 h-4 transition-transform duration-200 group-hover/link:translate-x-0.5 group-hover/link:-translate-y-0.5" />
                                  </a>
                                )}
                                {paper.doi && (
                                  <a
                                    href={doiUrl(paper.doi)}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-primary transition-colors"
                                  >
                                    <FileText className="w-3.5 h-3.5" /> DOI
                                  </a>
                                )}
                                {paper.arxiv_id && (
                                  <a
                                    href={arxivUrl(paper.arxiv_id)}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-primary transition-colors"
                                  >
                                    <ExternalLink className="w-3.5 h-3.5" /> arXiv
                                  </a>
                                )}
                                <button
                                  type="button"
                                  onClick={() => handleCite(paper)}
                                  className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-primary transition-colors ml-auto"
                                >
                                  {copiedId === paper.id ? (
                                    <><Check className="w-3.5 h-3.5" /> Copied</>
                                  ) : (
                                    <><Quote className="w-3.5 h-3.5" /> Cite</>
                                  )}
                                </button>
                              </div>
                            </GlassCard>
                          </motion.div>
                        ))}
                      </div>
                    </div>
                  ))
              )}
            </div>
          </div>
        </section>

        
      </div>
    </div>
  );
};

export default Research;
