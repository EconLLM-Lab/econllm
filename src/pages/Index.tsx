import { ArrowRight, Play } from "lucide-react";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { GlassCard } from "@/components/ui/glass-card";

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
      {/* Hero Section with Gradient Background */}
      <section className="relative min-h-[90vh] flex items-center justify-center liquid-gradient overflow-hidden">
        <div className="absolute inset-0 bg-grid-pattern opacity-5"></div>
        
        {/* Animated gradient blobs */}
        <motion.div
          className="gradient-blob w-96 h-96 bg-primary/15 -top-20 -left-20"
          animate={{ x: [0, 20, 0], y: [0, 30, 0] }}
          transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
        />
        <motion.div
          className="gradient-blob w-80 h-80 bg-purple/15 top-1/3 right-10"
          animate={{ x: [0, -25, 0], y: [0, 20, 0] }}
          transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }}
        />
        <motion.div
          className="gradient-blob w-72 h-72 bg-accent/10 bottom-20 left-1/4"
          animate={{ x: [0, 15, 0], y: [0, -20, 0] }}
          transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
        />
        
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="text-center max-w-3xl mx-auto"
          >
            <h1 className="text-4xl sm:text-5xl md:text-6xl font-bold mb-6 gradient-text">
              Advancing Economic Research Through Language Models
            </h1>
            <p className="text-lg sm:text-xl text-muted-foreground mb-8 leading-relaxed">
              The EconLLM lab, funded by the BLAIS challenge award, at Claremont Graduate University and Pomona College, is exploring the utility of Large Language Models (LLMs) as computational models of human behavior.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link
                to="/research"
                className="inline-flex items-center justify-center px-6 py-3 text-base font-medium rounded-md text-white bg-gradient-to-r from-primary to-purple hover:opacity-90 transition-all duration-300 transform hover:scale-105 shadow-lg"
              >
                Our Research
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
              <Link
                to="/workshops"
                className="inline-flex items-center justify-center px-6 py-3 text-base font-medium rounded-md text-primary glass-card hover:bg-white/60 transition-all duration-300 transform hover:scale-105"
              >
                View Workshops
              </Link>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.3 }}
            className="mt-12 mx-auto max-w-2xl text-center"
          >
            <GlassCard variant="prominent" className="p-6">
              <h2 className="text-xl font-semibold mb-3 text-primary">Our Research Focus</h2>
              <p className="text-muted-foreground text-sm">
                Through economic games and experiments, we aim to elucidate the potential of LLM technology for economic research, 
                piloting expensive economic experiments at low cost, and extending agent-based modeling. We also apply game theory methodology 
                as a novel approach for evaluating LLMs.
              </p>
            </GlassCard>
          </motion.div>
        </div>

        {/* Decorative elements */}
        <div className="absolute bottom-0 left-0 w-full overflow-hidden">
          <svg data-name="Layer 1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 120" preserveAspectRatio="none" className="relative block w-full h-24 text-white">
            <path d="M0,0V46.29c47.79,22.2,103.59,32.17,158,28,70.36-5.37,136.33-33.31,206.8-37.5C438.64,32.43,512.34,53.67,583,72.05c69.27,18,138.3,24.88,209.4,13.08,36.15-6,69.85-17.84,104.45-29.34C989.49,25,1113-14.29,1200,52.47V0Z" opacity=".25" className="fill-white"></path>
            <path d="M0,0V15.81C13,36.92,27.64,56.86,47.69,72.05,99.41,111.27,165,111,224.58,91.58c31.15-10.15,60.09-26.07,89.67-39.8,40.92-19,84.73-46,130.83-49.67,36.26-2.85,70.9,9.42,98.6,31.56,31.77,25.39,62.32,62,103.63,73,40.44,10.79,81.35-6.69,119.13-24.28s75.16-39,116.92-43.05c59.73-5.85,113.28,22.88,168.9,38.84,30.2,8.66,59,6.17,87.09-7.5,22.43-10.89,48-26.93,60.65-49.24V0Z" opacity=".5" className="fill-white"></path>
            <path d="M0,0V5.63C149.93,59,314.09,71.32,475.83,42.57c43-7.64,84.23-20.12,127.61-26.46,59-8.63,112.48,12.24,165.56,35.4C827.93,77.22,886,95.24,951.2,90c86.53-7,172.46-45.71,248.8-84.81V0Z" className="fill-white"></path>
          </svg>
        </div>
      </section>

      {/* Featured Projects Section with Cards */}
      <section className="py-20 bg-white">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            viewport={{ once: true }}
            className="text-center mb-12"
          >
            <span className="inline-block px-4 py-1.5 glass-subtle text-primary text-sm font-medium rounded-full mb-3">
              Featured Work
            </span>
            <h2 className="text-3xl font-bold gradient-text mb-4">
              Our Latest Projects
            </h2>
            <div className="w-20 h-1 bg-gradient-to-r from-primary to-purple mx-auto rounded-full mb-8"></div>
            <p className="max-w-2xl mx-auto text-muted-foreground">
              Explore our recent workshops and research projects that are pushing the boundaries 
              of economic research with Large Language Models.
            </p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {featuredContent?.workshops.map((workshop, index) => (
              <motion.div
                key={workshop.id}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: index * 0.1 }}
                viewport={{ once: true }}
              >
                <GlassCard className="overflow-hidden h-full">
                  {workshop.youtube_url && (
                    <div className="relative aspect-video">
                      <img
                        src={getYouTubeThumbnail(workshop.youtube_url)}
                        alt={workshop.title}
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent flex items-center justify-center">
                        <Button
                          variant="outline"
                          size="sm"
                          className="gap-2 glass-card text-white hover:bg-white/30 border-white/30"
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
                  <div className="flex flex-col flex-grow p-6">
                    <div className="mb-2 text-sm font-medium text-muted-foreground">
                      Workshop • {new Date(workshop.date).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}
                    </div>
                    <h3 className="text-lg font-semibold mb-2 line-clamp-2 text-foreground">{workshop.title}</h3>
                    <p className="text-muted-foreground text-sm mb-4 line-clamp-3">
                      {workshop.description}
                    </p>
                    <div className="mt-auto pt-4">
                      <Link
                        to="/workshops"
                        className="text-primary hover:text-primary/80 font-medium inline-flex items-center gap-1 group"
                      >
                        Learn more <ArrowRight className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-1" />
                      </Link>
                    </div>
                  </div>
                </GlassCard>
              </motion.div>
            ))}
            {featuredContent?.research.map((project, index) => (
              <motion.div
                key={project.id}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: (featuredContent?.workshops.length || 0) * 0.1 + index * 0.1 }}
                viewport={{ once: true }}
              >
                <GlassCard variant="prominent" className="h-full">
                  <div className="flex flex-col flex-grow p-6">
                    <div className="mb-2 text-sm font-medium text-muted-foreground flex items-center">
                      <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                      </svg>
                      Research
                    </div>
                    <h3 className="text-lg font-semibold mb-2 text-foreground">{project.title}</h3>
                    <p className="text-muted-foreground text-sm mb-4 line-clamp-3">
                      {project.description}
                    </p>
                    <div className="mt-auto pt-4">
                      <Link
                        to="/research"
                        className="text-primary hover:text-primary/80 font-medium inline-flex items-center gap-1 group"
                      >
                        Learn more <ArrowRight className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-1" />
                      </Link>
                    </div>
                  </div>
                </GlassCard>
              </motion.div>
            ))}
          </div>

          <div className="mt-16 text-center">
            <Link to="/research">
              <Button variant="outline" className="glass-subtle text-primary border-primary/20 hover:bg-white/60 transition-colors">
                View All Research
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Newsletter/Contact Section */}
      <section className="py-16 liquid-gradient relative overflow-hidden">
        {/* Animated blobs */}
        <motion.div
          className="gradient-blob w-64 h-64 bg-primary/10 -bottom-16 -right-16"
          animate={{ x: [0, 10, 0], y: [0, -15, 0] }}
          transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
        />
        <motion.div
          className="gradient-blob w-40 h-40 bg-purple/10 -top-8 -left-8"
          animate={{ x: [0, -10, 0], y: [0, 10, 0] }}
          transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
        />
        
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            viewport={{ once: true }}
            className="max-w-2xl mx-auto text-center"
          >
            <h2 className="text-2xl md:text-3xl font-bold gradient-text mb-4">
              Stay Updated with EconLLM Lab
            </h2>
            <p className="text-muted-foreground mb-8">
              Join our community to receive updates on our latest research, upcoming workshops, 
              and opportunities to collaborate.
            </p>
            <Link to="/team">
              <Button className="px-8 py-6 rounded-md bg-gradient-to-r from-primary to-purple hover:opacity-90 text-white transition-all duration-300 transform hover:scale-105 shadow-lg">
                Meet Our Team
              </Button>
            </Link>
          </motion.div>
        </div>
      </section>
    </div>
  );
};

export default Home;
