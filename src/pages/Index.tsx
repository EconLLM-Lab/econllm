
import { ArrowRight, Play } from "lucide-react";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

const Home = () => {
  const { data: featuredContent } = useQuery({
    queryKey: ["featured-content"],
    queryFn: async () => {
      const [{ data: workshops }, { data: research }] = await Promise.all([
        supabase
          .from("workshops")
          .select(`
            id,
            title,
            description,
            youtube_url,
            date,
            workshop_presenters(
              team_members(
                name,
                position
              )
            )
          `)
          .order('date', { ascending: false })
          .limit(2),
        supabase
          .from("research_projects")
          .select("*")
          .limit(1)
      ]);

      return {
        workshops: workshops?.map(workshop => ({
          ...workshop,
          type: 'workshop' as const,
          presenters: workshop.workshop_presenters?.map(
            (wp: any) => wp.team_members
          ) || []
        })) || [],
        research: research?.map(project => ({
          ...project,
          type: 'research' as const
        })) || []
      };
    }
  });

  const getYouTubeThumbnail = (url: string) => {
    const videoId = url.split('v=')[1];
    return `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`;
  };

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="relative h-[90vh] flex items-center justify-center bg-muted">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="text-center max-w-3xl mx-auto"
          >
            <h1 className="text-4xl sm:text-5xl md:text-6xl font-bold text-primary mb-6">
              Advancing Economic Research Through Language Models
            </h1>
            <p className="text-lg sm:text-xl text-secondary mb-8">
              We're a research lab dedicated to exploring the intersection of economics and artificial intelligence.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link
                to="/research"
                className="inline-flex items-center justify-center px-6 py-3 border border-transparent text-base font-medium rounded-md text-white bg-primary hover:bg-primary/90 transition-colors"
              >
                Our Research
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
              <Link
                to="/workshops"
                className="inline-flex items-center justify-center px-6 py-3 border border-primary text-base font-medium rounded-md text-primary bg-white hover:bg-muted transition-colors"
              >
                View Workshops
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Featured Projects Section */}
      <section className="py-20">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-primary mb-12 text-center">
            Featured Projects
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {featuredContent?.workshops.map((workshop) => (
              <Card key={workshop.id} className="overflow-hidden flex flex-col h-full">
                {workshop.youtube_url && (
                  <div className="relative aspect-video">
                    <img
                      src={getYouTubeThumbnail(workshop.youtube_url)}
                      alt={workshop.title}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity">
                      <Button
                        variant="secondary"
                        size="sm"
                        className="gap-2"
                        asChild
                      >
                        <a
                          href={workshop.youtube_url}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <Play className="w-4 h-4" /> Watch Recording
                        </a>
                      </Button>
                    </div>
                  </div>
                )}
                <CardContent className="flex flex-col flex-grow p-6">
                  <div className="mb-2 text-sm font-medium text-muted-foreground">
                    Workshop
                  </div>
                  <h3 className="text-lg font-semibold mb-2">{workshop.title}</h3>
                  <p className="text-secondary text-sm mb-4 line-clamp-3">
                    {workshop.description}
                  </p>
                  <div className="mt-auto">
                    <Link
                      to="/workshops"
                      className="text-primary hover:text-primary/80 text-sm font-medium inline-flex items-center gap-1"
                    >
                      Learn more <ArrowRight className="w-4 h-4" />
                    </Link>
                  </div>
                </CardContent>
              </Card>
            ))}
            {featuredContent?.research.map((project) => (
              <Card key={project.id} className="overflow-hidden flex flex-col h-full">
                <CardContent className="flex flex-col flex-grow p-6">
                  <div className="mb-2 text-sm font-medium text-muted-foreground">
                    Research
                  </div>
                  <h3 className="text-lg font-semibold mb-2">{project.title}</h3>
                  <p className="text-secondary text-sm mb-4 line-clamp-3">
                    {project.description}
                  </p>
                  <div className="mt-auto">
                    <Link
                      to="/research"
                      className="text-primary hover:text-primary/80 text-sm font-medium inline-flex items-center gap-1"
                    >
                      Learn more <ArrowRight className="w-4 h-4" />
                    </Link>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};

export default Home;
