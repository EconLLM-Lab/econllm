import { motion } from "framer-motion";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ExternalLink, BookOpenText, FlaskConical, Brain, ArrowUpRight } from "lucide-react";
import ContactSection from "@/components/ContactSection";
import QuoteCarousel from "@/components/QuoteCarousel";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Skeleton } from "@/components/ui/skeleton";

type PaperType = "e-print" | "peer-reviewed" | "opinion" | "blog";

const Research = () => {
  const [selectedType, setSelectedType] = useState<PaperType | "all">("all");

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
          research_project_authors (
            team_members (
              name
            )
          )
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;

      return data.map(paper => ({
        ...paper,
        authors: paper.research_project_authors?.map(
          (rpa: any) => rpa.team_members.name
        ) || []
      }));
    }
  });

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
        return <BookOpenText className="h-5 w-5 text-[hsl(200,80%,60%)]" />;
      case 'peer-reviewed':
        return <FlaskConical className="h-5 w-5 text-[hsl(270,70%,65%)]" />;
      case 'blog':
        return <ExternalLink className="h-5 w-5 text-[hsl(199,89%,60%)]" />;
      case 'opinion':
        return <Brain className="h-5 w-5 text-[hsl(30,90%,60%)]" />;
      default:
        return <BookOpenText className="h-5 w-5 text-[hsl(200,80%,60%)]" />;
    }
  };

  const getBadgeStyle = (type: string) => {
    switch(type) {
      case 'peer-reviewed':
        return 'bg-[hsl(270,70%,60%)]/15 text-[hsl(270,70%,75%)] border-[hsl(270,70%,60%)]/20';
      case 'e-print':
        return 'bg-[hsl(221,83%,53%)]/15 text-[hsl(200,80%,70%)] border-[hsl(221,83%,53%)]/20';
      case 'blog':
        return 'bg-[hsl(199,89%,60%)]/15 text-[hsl(199,89%,70%)] border-[hsl(199,89%,60%)]/20';
      case 'opinion':
        return 'bg-[hsl(30,90%,60%)]/15 text-[hsl(30,90%,70%)] border-[hsl(30,90%,60%)]/20';
      default:
        return 'bg-white/10 text-white/60 border-white/10';
    }
  };

  return (
    <div className="min-h-screen relative">
      {/* Dark gradient background matching Team page */}
      <div className="absolute inset-0 bg-gradient-to-b from-[hsl(222,47%,11%)] via-[hsl(221,83%,13%)] to-[hsl(270,50%,15%)]" />

      {/* Animated glow orbs */}
      <motion.div
        className="absolute w-[600px] h-[600px] rounded-full blur-[160px] bg-[hsl(221,83%,53%)] opacity-[0.08] top-0 right-0"
        animate={{ scale: [1, 1.15, 1], x: [0, -30, 0] }}
        transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.div
        className="absolute w-[500px] h-[500px] rounded-full blur-[140px] bg-[hsl(270,70%,60%)] opacity-[0.06] top-[40%] left-[-10%]"
        animate={{ scale: [1, 1.2, 1], y: [0, -20, 0] }}
        transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.div
        className="absolute w-[400px] h-[400px] rounded-full blur-[120px] bg-[hsl(200,80%,50%)] opacity-[0.06] bottom-[10%] right-[-5%]"
        animate={{ scale: [1, 1.18, 1], x: [0, 15, 0] }}
        transition={{ duration: 9, repeat: Infinity, ease: "easeInOut" }}
      />

      <div className="relative z-10">
        {/* Hero Section */}
        <section className="pt-32 pb-16">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8">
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
                className="inline-block px-4 py-1.5 mb-6 text-sm font-medium rounded-full border border-white/15 bg-white/5 backdrop-blur-sm text-white/70"
              >
                Our Research
              </motion.span>
              <h1 className="text-4xl sm:text-5xl md:text-6xl font-bold text-white mb-4">
                Research
              </h1>
              <h2 className="text-xl sm:text-2xl font-medium mb-6">
                <span className="bg-gradient-to-r from-[hsl(200,80%,60%)] to-[hsl(270,70%,65%)] bg-clip-text text-transparent">
                  Discover our ongoing and completed research projects
                </span>
              </h2>
            </motion.div>

            {/* Quote Carousel */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.3 }}
              className="max-w-2xl mx-auto mt-8"
            >
              <QuoteCarousel />
            </motion.div>
          </div>
        </section>

        {/* Divider */}
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="h-px bg-gradient-to-r from-transparent via-white/10 to-transparent" />
        </div>

        {/* Filter + Papers Section */}
        <section className="py-16">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8">
            {/* Filter buttons */}
            <div className="flex flex-wrap justify-center gap-2 mb-12">
              {types.map((type) => (
                <Button
                  key={type.value}
                  variant="outline"
                  onClick={() => setSelectedType(type.value)}
                  className={`transition-all duration-300 border ${
                    selectedType === type.value
                      ? "bg-gradient-to-r from-[hsl(221,83%,53%)] to-[hsl(270,70%,60%)] text-white border-transparent"
                      : "border-white/15 bg-white/5 text-white/60 hover:bg-white/10 hover:text-white/80"
                  }`}
                >
                  {type.label}
                </Button>
              ))}
            </div>

            {/* Papers grid */}
            <div className="grid gap-6 max-w-4xl mx-auto">
              {isLoading ? (
                Array.from({ length: 3 }).map((_, index) => (
                  <div key={index} className="rounded-2xl border border-white/10 bg-white/[0.04] backdrop-blur-sm p-6 animate-pulse">
                    <div className="flex items-center gap-3 mb-4">
                      <Skeleton className="h-10 w-10 rounded-xl bg-white/10" />
                      <div className="flex-1">
                        <Skeleton className="h-5 w-3/4 bg-white/10 mb-2" />
                        <Skeleton className="h-3 w-1/3 bg-white/10" />
                      </div>
                      <Skeleton className="h-6 w-20 rounded-full bg-white/10" />
                    </div>
                    <Skeleton className="h-4 w-full bg-white/10 mb-2" />
                    <Skeleton className="h-4 w-2/3 bg-white/10" />
                  </div>
                ))
              ) : filteredPapers.map((paper, index) => (
                <motion.div
                  key={paper.id}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: index * 0.08 }}
                  viewport={{ once: true }}
                >
                  <div className="group rounded-2xl border border-white/10 bg-white/[0.04] backdrop-blur-sm p-6 hover:bg-white/[0.07] transition-all duration-300 hover:border-white/15">
                    {/* Header row */}
                    <div className="flex items-start gap-4 mb-4">
                      <div className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center shrink-0 group-hover:border-[hsl(200,80%,60%)]/30 transition-colors">
                        {getIconForPaperType(paper.type)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="text-lg font-semibold text-white group-hover:text-white/90 transition-colors leading-tight mb-1">
                          {paper.title}
                        </h3>
                        {paper.authors.length > 0 && (
                          <p className="text-sm text-white/40">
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

                    {/* Description */}
                    <p className="text-white/60 text-sm leading-relaxed mb-5 pl-14">
                      {paper.description}
                    </p>

                    {/* Action */}
                    {paper.paper_url && (
                      <div className="pl-14">
                        <a
                          href={paper.paper_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[hsl(200,80%,60%)] hover:text-[hsl(200,80%,70%)] transition-colors group/link"
                        >
                          Read Paper
                          <ArrowUpRight className="w-4 h-4 transition-transform duration-200 group-hover/link:translate-x-0.5 group-hover/link:-translate-y-0.5" />
                        </a>
                      </div>
                    )}
                  </div>
                </motion.div>
              ))}

              {!isLoading && filteredPapers.length === 0 && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="text-center py-16"
                >
                  <p className="text-white/40 text-lg">No papers found for this category.</p>
                </motion.div>
              )}
            </div>
          </div>
        </section>

        {/* Divider */}
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="h-px bg-gradient-to-r from-transparent via-white/10 to-transparent" />
        </div>

        <ContactSection />
      </div>
    </div>
  );
};

export default Research;
