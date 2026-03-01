import { ArrowRight, Play } from "lucide-react";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";

const FeaturedWork = () => {
  const { data: featuredContent } = useQuery({
    queryKey: ["featured-content"],
    queryFn: async () => {
      const [{ data: workshops }, { data: research }] = await Promise.all([
        supabase
          .from("workshops")
          .select(`id, title, description, youtube_url, date,
            workshop_presenters(team_members(name, position))`)
          .order("date", { ascending: false })
          .limit(2),
        supabase.from("research_projects").select("*").limit(1),
      ]);

      return {
        workshops:
          workshops?.map((w) => ({
            ...w,
            type: "workshop" as const,
            presenters:
              w.workshop_presenters?.map((wp: any) => wp.team_members) || [],
          })) || [],
        research:
          research?.map((p) => ({ ...p, type: "research" as const })) || [],
      };
    },
  });

  const getYouTubeThumbnail = (url: string) => {
    const videoId = url.split("v=")[1];
    return `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`;
  };

  return (
    <section className="py-24 bg-[hsl(210,40%,98%)] relative">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <span className="inline-block px-4 py-1.5 rounded-full bg-[hsl(270,70%,60%,0.1)] text-[hsl(270,70%,60%)] text-sm font-semibold mb-4 tracking-wide uppercase">
            Latest Work
          </span>
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold text-foreground mb-5">
            See What We're Building
          </h2>
          <p className="max-w-2xl mx-auto text-muted-foreground text-lg">
            From cutting-edge workshops to published research, explore our latest contributions.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {featuredContent?.workshops.map((workshop, index) => (
            <motion.div
              key={workshop.id}
              initial={{ opacity: 0, y: 25 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: index * 0.1 }}
              viewport={{ once: true }}
              className="group rounded-2xl overflow-hidden bg-card border border-border hover:shadow-xl transition-all duration-500 hover:-translate-y-1"
            >
              {workshop.youtube_url && (
                <div className="relative aspect-video overflow-hidden">
                  <img
                    src={getYouTubeThumbnail(workshop.youtube_url)}
                    alt={workshop.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                    <Button
                      variant="outline"
                      size="sm"
                      className="gap-2 text-white border-white/40 bg-white/10 backdrop-blur-sm hover:bg-white/20"
                      asChild
                    >
                      <a
                        href={workshop.youtube_url}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <Play className="w-4 h-4" /> Watch
                      </a>
                    </Button>
                  </div>
                </div>
              )}
              <div className="p-6">
                <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
                  Workshop •{" "}
                  {new Date(workshop.date).toLocaleDateString("en-US", {
                    month: "short",
                    year: "numeric",
                  })}
                </div>
                <h3 className="text-lg font-bold text-foreground mb-2 line-clamp-2">
                  {workshop.title}
                </h3>
                <p className="text-muted-foreground text-sm mb-4 line-clamp-3">
                  {workshop.description}
                </p>
                <Link
                  to="/workshops"
                  className="text-[hsl(221,83%,53%)] hover:text-[hsl(221,83%,45%)] font-semibold inline-flex items-center gap-1 group/link text-sm"
                >
                  Learn more{" "}
                  <ArrowRight className="w-4 h-4 transition-transform duration-300 group-hover/link:translate-x-1" />
                </Link>
              </div>
            </motion.div>
          ))}

          {featuredContent?.research.map((project, index) => (
            <motion.div
              key={project.id}
              initial={{ opacity: 0, y: 25 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.5,
                delay: (featuredContent?.workshops.length || 0) * 0.1 + index * 0.1,
              }}
              viewport={{ once: true }}
              className="group rounded-2xl overflow-hidden border-2 border-[hsl(221,83%,53%,0.15)] bg-gradient-to-br from-[hsl(221,83%,53%,0.03)] to-[hsl(270,70%,60%,0.03)] hover:shadow-xl transition-all duration-500 hover:-translate-y-1"
            >
              <div className="p-8 flex flex-col h-full">
                <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-[hsl(221,83%,53%)] to-[hsl(270,70%,60%)] flex items-center justify-center mb-4">
                  <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                </div>
                <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
                  Research Paper
                </div>
                <h3 className="text-lg font-bold text-foreground mb-3">
                  {project.title}
                </h3>
                <p className="text-muted-foreground text-sm mb-4 line-clamp-3 flex-grow">
                  {project.description}
                </p>
                <Link
                  to="/research"
                  className="text-[hsl(221,83%,53%)] hover:text-[hsl(221,83%,45%)] font-semibold inline-flex items-center gap-1 group/link text-sm"
                >
                  Read more{" "}
                  <ArrowRight className="w-4 h-4 transition-transform duration-300 group-hover/link:translate-x-1" />
                </Link>
              </div>
            </motion.div>
          ))}
        </div>

        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.3 }}
          viewport={{ once: true }}
          className="mt-16 text-center"
        >
          <Link to="/research">
            <Button
              className="px-8 py-3 rounded-xl bg-gradient-to-r from-[hsl(221,83%,53%)] to-[hsl(270,70%,60%)] text-white border-0 hover:opacity-90 hover:shadow-[0_8px_30px_-6px_hsl(221,83%,53%,0.4)] transition-all duration-300"
            >
              View All Research
              <ArrowRight className="ml-2 w-4 h-4" />
            </Button>
          </Link>
        </motion.div>
      </div>
    </section>
  );
};

export default FeaturedWork;
