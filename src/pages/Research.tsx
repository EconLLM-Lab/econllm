import { motion } from "framer-motion";
import { useState, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ExternalLink, Quote, BookOpenText, FlaskConical, Brain } from "lucide-react";
import ContactSection from "@/components/ContactSection";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Skeleton } from "@/components/ui/skeleton";
import { DatabaseAlert } from "@/components/DatabaseAlert";
import { toast } from "sonner";

type PaperType = "e-print" | "peer-reviewed" | "opinion" | "blog";

const Research = () => {
  const [selectedType, setSelectedType] = useState<PaperType | "all">("all");
  const [isDatabaseAwake, setIsDatabaseAwake] = useState<boolean | null>(null);

  const checkDatabaseConnection = async () => {
    try {
      const { error } = await supabase.from("research_projects").select("count(*)", { count: "exact" }).limit(1);
      
      if (error) {
        console.error("Database connection error:", error);
        setIsDatabaseAwake(false);
        return false;
      } else {
        setIsDatabaseAwake(true);
        return true;
      }
    } catch (err) {
      console.error("Failed to check database connection:", err);
      setIsDatabaseAwake(false);
      return false;
    }
  };

  useEffect(() => {
    checkDatabaseConnection();
  }, []);

  const retryConnection = async () => {
    toast.info("Retrying database connection...");
    const success = await checkDatabaseConnection();
    
    if (success) {
      toast.success("Database connection restored!");
      refetch();
    } else {
      toast.error("Database still unavailable. Please try again in a moment.");
    }
  };

  const { data: papers = [], isLoading, refetch } = useQuery({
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
    },
    retry: 1,
    enabled: isDatabaseAwake !== false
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
        return <FlaskConical className="h-5 w-5 text-purple-500" />;
      case 'blog':
        return <ExternalLink className="h-5 w-5 text-blue-500" />;
      case 'opinion':
        return <Brain className="h-5 w-5 text-orange-500" />;
      default:
        return <BookOpenText className="h-5 w-5 text-primary" />;
    }
  };

  return (
    <div className="min-h-screen overflow-hidden">
      <div className="absolute inset-0 -z-10 overflow-hidden">
        <div className="absolute top-0 left-0 right-0 h-[500px] bg-gradient-to-b from-purple-50 to-white dark:from-slate-900 dark:to-background"></div>
        <motion.div
          className="absolute top-20 left-[10%] w-72 h-72 rounded-full bg-primary/5 blur-3xl"
          animate={{
            x: [0, 10, 0],
            y: [0, 15, 0],
          }}
          transition={{
            duration: 8,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        />
        <motion.div
          className="absolute top-40 right-[15%] w-64 h-64 rounded-full bg-indigo-300/10 blur-3xl"
          animate={{
            x: [0, -20, 0],
            y: [0, 10, 0],
          }}
          transition={{
            duration: 12,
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
            <h1 className="text-4xl font-bold bg-gradient-to-r from-primary to-purple-500 bg-clip-text text-transparent mb-4">
              Research
            </h1>
            <p className="text-lg text-secondary mb-8">
              Discover our ongoing and completed research projects
            </p>

            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.6, delay: 0.3 }}
              className="relative p-8 my-8 bg-white dark:bg-slate-800 rounded-lg shadow-sm border border-purple-100 dark:border-slate-700"
            >
              <Quote className="absolute text-primary/10 w-16 h-16 -top-5 -left-5" />
              <blockquote className="relative z-10">
                <p className="text-xl italic font-serif text-secondary">
                  "Research is seeing what everybody else has seen and thinking what nobody else has thought."
                </p>
                <footer className="mt-3 text-sm text-muted-foreground">
                  - Albert Szent-Györgyi
                </footer>
              </blockquote>
            </motion.div>

            {isDatabaseAwake === false && (
              <DatabaseAlert onRetry={retryConnection} />
            )}

            <div className="flex flex-wrap justify-center gap-2 mb-8">
              {types.map((type) => (
                <Button
                  key={type.value}
                  variant={selectedType === type.value ? "default" : "outline"}
                  onClick={() => setSelectedType(type.value)}
                  className={`transition-all ${
                    selectedType === type.value
                      ? "bg-gradient-to-r from-primary to-purple-600"
                      : ""
                  }`}
                >
                  {type.label}
                </Button>
              ))}
            </div>
          </motion.div>

          <div className="grid gap-8 max-w-4xl mx-auto">
            {isLoading || isDatabaseAwake === false ? (
              Array.from({ length: 3 }).map((_, index) => (
                <Card key={index} className="overflow-hidden border border-purple-100/50 dark:border-slate-700">
                  <CardContent className="p-6">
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
                  </CardContent>
                </Card>
              ))
            ) : papers.length > 0 ? (
              filteredPapers.map((paper, index) => (
                <motion.div
                  key={paper.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: index * 0.1 }}
                  whileHover={{ y: -5 }}
                  className="transition-all duration-300"
                >
                  <Card className="overflow-hidden border border-purple-100/50 dark:border-slate-700 hover:shadow-lg hover:shadow-purple-100/20 dark:hover:shadow-slate-800/30 transition-all">
                    <CardContent className="p-6">
                      <div className="flex justify-between items-start gap-4">
                        <div>
                          <div className="flex items-center gap-2 mb-2">
                            <div className="flex items-center">
                              {getIconForPaperType(paper.type)}
                              <h3 className="text-xl font-semibold ml-2 bg-gradient-to-r from-slate-900 to-slate-700 dark:from-white dark:to-slate-300 bg-clip-text text-transparent">
                                {paper.title}
                              </h3>
                            </div>
                            <Badge 
                              variant="secondary" 
                              className={`capitalize ml-2 ${
                                paper.type === 'peer-reviewed' ? 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200' :
                                paper.type === 'e-print' ? 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200' :
                                paper.type === 'blog' ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200' :
                                'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200'
                              }`}
                            >
                              {paper.type}
                            </Badge>
                          </div>
                          <p className="text-sm text-muted-foreground mb-4">
                            {paper.authors.join(", ")}
                          </p>
                          <p className="text-secondary mb-4">{paper.description}</p>
                          {paper.paper_url && (
                            <Button
                              variant="outline"
                              size="sm"
                              className="gap-2 hover:bg-primary/5 transition-colors border-primary/20 hover:border-primary"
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
                    </CardContent>
                  </Card>
                </motion.div>
              ))
            ) : (
              <div className="py-16 text-center">
                <p className="text-muted-foreground">No research papers data available.</p>
                <Button 
                  variant="outline" 
                  className="mt-4"
                  onClick={retryConnection}
                >
                  Retry Loading Research Data
                </Button>
              </div>
            )}
          </div>

          <ContactSection />
        </div>
      </div>
    </div>
  );
};

export default Research;
