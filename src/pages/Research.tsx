import { motion } from "framer-motion";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ExternalLink, BookOpenText, FlaskConical, Brain } from "lucide-react";
import ContactSection from "@/components/ContactSection";
import QuoteCarousel from "@/components/QuoteCarousel";
import { GlassCard } from "@/components/ui/glass-card";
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

  return (
    <div className="min-h-screen overflow-hidden">
      {/* Gradient Background with Animated Blobs */}
      <div className="absolute inset-0 -z-10 overflow-hidden">
        <div className="absolute top-0 left-0 right-0 h-[600px] liquid-gradient"></div>
        <motion.div
          className="gradient-blob w-96 h-96 bg-primary/10 top-20 left-[10%]"
          animate={{
            x: [0, 15, 0],
            y: [0, 20, 0],
          }}
          transition={{
            duration: 10,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        />
        <motion.div
          className="gradient-blob w-80 h-80 bg-purple/15 top-40 right-[15%]"
          animate={{
            x: [0, -20, 0],
            y: [0, 15, 0],
          }}
          transition={{
            duration: 12,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        />
        <motion.div
          className="gradient-blob w-64 h-64 bg-accent/10 bottom-20 left-[30%]"
          animate={{
            x: [0, 10, 0],
            y: [0, -15, 0],
          }}
          transition={{
            duration: 8,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        />
      </div>

      <div className="py-16 relative z-10">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="max-w-3xl mx-auto text-center mb-12"
          >
            <span className="inline-block px-4 py-1.5 mb-6 text-sm font-medium rounded-full glass-subtle text-primary">
              Our Research
            </span>
            <h1 className="text-4xl font-bold gradient-text mb-4">
              Research
            </h1>
            <p className="text-lg text-muted-foreground mb-8">
              Discover our ongoing and completed research projects
            </p>

            {/* Quote Carousel */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.6, delay: 0.3 }}
              className="my-8"
            >
              <QuoteCarousel />
            </motion.div>

            <div className="flex flex-wrap justify-center gap-2 mb-8">
              {types.map((type) => (
                <Button
                  key={type.value}
                  variant={selectedType === type.value ? "default" : "outline"}
                  onClick={() => setSelectedType(type.value)}
                  className={`transition-all ${
                    selectedType === type.value
                      ? "bg-gradient-to-r from-primary to-purple text-white"
                      : "glass-subtle hover:bg-white/50"
                  }`}
                >
                  {type.label}
                </Button>
              ))}
            </div>
          </motion.div>

          <div className="grid gap-8 max-w-4xl mx-auto">
            {isLoading ? (
              // Loading skeleton
              Array.from({ length: 3 }).map((_, index) => (
                <GlassCard key={index} className="overflow-hidden p-6">
                  <div className="flex justify-between items-start gap-4">
                    <div className="w-full">
                      <div className="flex items-center gap-2 mb-4">
                        <Skeleton className="h-8 w-3/4" />
                        <Skeleton className="h-6 w-20 rounded-full" />
                      </div>
                      <Skeleton className="h-4 w-1/3 mb-4" />
                      <Skeleton className="h-4 w-full mb-2" />
                      <Skeleton className="h-4 w-full mb-2" />
                      <Skeleton className="h-4 w-2/3 mb-4" />
                      <Skeleton className="h-10 w-32 rounded-md" />
                    </div>
                  </div>
                </GlassCard>
              ))
            ) : filteredPapers.map((paper, index) => (
              <motion.div
                key={paper.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
              >
                <GlassCard className="p-6">
                  <div className="flex justify-between items-start gap-4">
                    <div>
                      <div className="flex items-center gap-2 mb-2 flex-wrap">
                        <div className="flex items-center">
                          {getIconForPaperType(paper.type)}
                          <h3 className="text-xl font-semibold ml-2 text-foreground">
                            {paper.title}
                          </h3>
                        </div>
                        <Badge 
                          variant="secondary" 
                          className={`capitalize ml-2 ${
                            paper.type === 'peer-reviewed' ? 'bg-purple/20 text-purple-dark' :
                            paper.type === 'e-print' ? 'bg-primary/20 text-primary' :
                            paper.type === 'blog' ? 'bg-accent/20 text-accent' :
                            'bg-orange-100 text-orange-800'
                          }`}
                        >
                          {paper.type}
                        </Badge>
                      </div>
                      <p className="text-sm text-muted-foreground mb-4">
                        {paper.authors.join(", ")}
                      </p>
                      <p className="text-foreground/80 mb-4">{paper.description}</p>
                      {paper.paper_url && (
                        <Button
                          variant="outline"
                          size="sm"
                          className="gap-2 glass-subtle hover:bg-white/60 transition-colors border-primary/20 hover:border-primary"
                          asChild
                        >
                          <a
                            href={paper.paper_url}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            Read Paper <ExternalLink className="h-4 w-4" />
                          </a>
                        </Button>
                      )}
                    </div>
                  </div>
                </GlassCard>
              </motion.div>
            ))}
          </div>

          <ContactSection />
        </div>
      </div>
    </div>
  );
};

export default Research;
