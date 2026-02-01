import { motion } from "framer-motion";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { GlassCard } from "@/components/ui/glass-card";
import { BookOpen, Calendar, ExternalLink, Play, RefreshCw, AlertTriangle, Youtube } from "lucide-react";
import ContactSection from "@/components/ContactSection";
import { format } from "date-fns";

const YOUTUBE_PLAYLIST_URL = "https://youtube.com/playlist?list=PLkIKkAhIlVXWhT-EiqZz_G9z1P6MXbSb3";
import { useDatabaseStatus } from "@/hooks/useDatabaseStatus";

type Workshop = {
  id: string;
  title: string;
  description: string;
  youtube_url: string | null;
  date: string;
  workshop_presenters: Array<{
    team_members: {
      name: string;
      position: string;
    };
  }>;
};

const Workshops = () => {
  const { isConnected, isChecking, errorMessage, checkConnection } = useDatabaseStatus();

  const { 
    data: workshops, 
    isLoading, 
    error, 
    refetch 
  } = useQuery({
    queryKey: ["workshops"],
    queryFn: async () => {
      console.log("Fetching workshops...");
      const { data, error } = await supabase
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
        .order('date', { ascending: false });

      console.log("Workshops data:", data);
      console.log("Workshops error:", error);

      if (error) throw error;
      return data as Workshop[];
    },
    enabled: isConnected,
    retry: 1,
    refetchOnWindowFocus: false,
  });

  const getYouTubeThumbnail = (url: string) => {
    const videoId = url.split('v=')[1];
    return `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`;
  };

  if (!isConnected) {
    return (
      <div className="min-h-screen pt-24 pb-16 liquid-gradient">
        <div className="container mx-auto px-4 text-center">
          <GlassCard variant="prominent" className="max-w-md mx-auto p-8">
            <AlertTriangle className="w-12 h-12 text-amber-500 mx-auto mb-4" />
            <h2 className="text-2xl font-bold mb-4 text-foreground">Database Connection Issue</h2>
            <p className="text-muted-foreground mb-6">
              We're having trouble connecting to our database. This might be a temporary issue.
            </p>
            <p className="text-sm text-red-500 mb-6">{errorMessage}</p>
            <Button 
              onClick={() => {
                checkConnection().then(success => {
                  if (success) refetch();
                });
              }}
              className="gap-2 bg-gradient-to-r from-primary to-purple text-white"
              disabled={isChecking}
            >
              <RefreshCw className={`w-4 h-4 ${isChecking ? 'animate-spin' : ''}`} />
              {isChecking ? 'Connecting...' : 'Try Again'}
            </Button>
          </GlassCard>
        </div>
      </div>
    );
  }

  if (error) {
    console.error("Error loading workshops:", error);
    return (
      <div className="min-h-screen pt-24 pb-16 liquid-gradient">
        <div className="container mx-auto px-4 text-center">
          <GlassCard variant="prominent" className="max-w-md mx-auto p-8">
            <AlertTriangle className="w-12 h-12 text-red-500 mx-auto mb-4" />
            <h2 className="text-2xl font-bold mb-4 text-foreground">Error Loading Workshops</h2>
            <p className="text-muted-foreground mb-6">
              We encountered an error while loading the workshops data.
            </p>
            <p className="text-sm text-red-500 mb-6">
              {error instanceof Error ? error.message : "Unknown error occurred"}
            </p>
            <Button onClick={() => refetch()} className="gap-2 bg-gradient-to-r from-primary to-purple text-white">
              <RefreshCw className="w-4 h-4" /> Try Again
            </Button>
          </GlassCard>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <section className="relative pt-24 pb-12 liquid-gradient overflow-hidden">
        <div className="absolute inset-0 bg-grid-pattern opacity-5"></div>
        
        {/* Animated gradient blobs */}
        <motion.div
          className="gradient-blob w-80 h-80 bg-primary/15 top-20 right-10"
          animate={{ x: [0, -20, 0], y: [0, 15, 0] }}
          transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }}
        />
        <motion.div
          className="gradient-blob w-64 h-64 bg-purple/15 bottom-10 left-10"
          animate={{ x: [0, 15, 0], y: [0, -20, 0] }}
          transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
        />
        
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="max-w-3xl mx-auto text-center mb-12"
          >
            <span className="inline-block px-4 py-1.5 mb-6 text-sm font-medium rounded-full glass-subtle text-primary">
              Learn & Grow
            </span>
            <h1 className="text-4xl sm:text-5xl font-bold gradient-text mb-6">
              Workshops & Resources
            </h1>
            <p className="text-lg text-muted-foreground leading-relaxed">
              We host and publish a variety of workshops, educational resources, and python notebooks to share our work at EconLLM lab with everyone. We hope this effort serves to democratize information about LLMs in practice and research while empowering curious individuals to develop these skills.
            </p>
            <div className="mt-6">
              <Button
                asChild
                className="gap-2 bg-gradient-to-r from-red-600 to-red-500 hover:from-red-700 hover:to-red-600 text-white"
              >
                <a href={YOUTUBE_PLAYLIST_URL} target="_blank" rel="noopener noreferrer">
                  <Youtube className="w-5 h-5" />
                  View All on YouTube
                </a>
              </Button>
            </div>
          </motion.div>
        </div>

        <div className="absolute bottom-0 left-0 w-full overflow-hidden">
          <svg data-name="Layer 1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 120" preserveAspectRatio="none" className="relative block w-full h-16 text-white">
            <path d="M0,0V46.29c47.79,22.2,103.59,32.17,158,28,70.36-5.37,136.33-33.31,206.8-37.5C438.64,32.43,512.34,53.67,583,72.05c69.27,18,138.3,24.88,209.4,13.08,36.15-6,69.85-17.84,104.45-29.34C989.49,25,1113-14.29,1200,52.47V0Z" opacity=".25" className="fill-white"></path>
            <path d="M0,0V15.81C13,36.92,27.64,56.86,47.69,72.05,99.41,111.27,165,111,224.58,91.58c31.15-10.15,60.09-26.07,89.67-39.8,40.92-19,84.73-46,130.83-49.67,36.26-2.85,70.9,9.42,98.6,31.56,31.77,25.39,62.32,62,103.63,73,40.44,10.79,81.35-6.69,119.13-24.28s75.16-39,116.92-43.05c59.73-5.85,113.28,22.88,168.9,38.84,30.2,8.66,59,6.17,87.09-7.5,22.43-10.89,48-26.93,60.65-49.24V0Z" opacity=".5" className="fill-white"></path>
            <path d="M0,0V5.63C149.93,59,314.09,71.32,475.83,42.57c43-7.64,84.23-20.12,127.61-26.46,59-8.63,112.48,12.24,165.56,35.4C827.93,77.22,886,95.24,951.2,90c86.53-7,172.46-45.71,248.8-84.81V0Z" className="fill-white"></path>
          </svg>
        </div>
      </section>
        
      <section className="py-16 bg-white">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-6xl mx-auto">
            {isLoading ? (
              [...Array(2)].map((_, i) => (
                <motion.div 
                  key={i}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.5 }}
                >
                  <GlassCard className="h-full animate-pulse overflow-hidden">
                    <div className="aspect-video bg-muted/50 rounded-t-lg" />
                    <div className="p-6 space-y-4">
                      <div className="h-7 bg-muted/70 rounded-md w-3/4" />
                      <div className="h-4 bg-muted/50 rounded w-1/3" />
                      <div className="space-y-2">
                        <div className="h-4 bg-muted/50 rounded w-full" />
                        <div className="h-4 bg-muted/50 rounded w-full" />
                        <div className="h-4 bg-muted/50 rounded w-5/6" />
                      </div>
                    </div>
                  </GlassCard>
                </motion.div>
              ))
            ) : workshops && workshops.length > 0 ? (
              workshops.map((workshop, index) => (
                <motion.div
                  key={workshop.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: index * 0.1 }}
                  className="h-full"
                >
                  <GlassCard className="overflow-hidden h-full group">
                    {workshop.youtube_url && (
                      <div className="relative aspect-video">
                        <img
                          src={getYouTubeThumbnail(workshop.youtube_url)}
                          alt={workshop.title}
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/30 to-transparent flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                          <Button
                            variant="outline"
                            size="sm"
                            className="gap-2 glass-card text-white hover:bg-white/30 border-white/30 scale-95 group-hover:scale-100 transition-transform duration-300"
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
                    <div className="p-6 flex flex-col flex-grow">
                      <h2 className="text-xl font-semibold mb-2 text-foreground group-hover:text-primary transition-colors">
                        {workshop.title}
                      </h2>
                      <div className="flex items-center gap-2 text-sm text-muted-foreground mb-4">
                        <Calendar className="w-4 h-4" />
                        {format(new Date(workshop.date), 'MMMM d, yyyy')}
                      </div>
                      <p className="text-muted-foreground mb-4 flex-grow leading-relaxed">
                        {workshop.description}
                      </p>
                      <div className="mt-4 flex flex-wrap gap-2">
                        {workshop.workshop_presenters?.map((presenter, idx) => (
                          <div
                            key={idx}
                            className="flex items-center gap-2 text-sm text-muted-foreground glass-subtle px-3 py-1 rounded-full"
                          >
                            <BookOpen className="w-4 h-4" />
                            <span>{presenter.team_members.name}</span>
                          </div>
                        ))}
                      </div>
                      
                      {workshop.youtube_url && (
                        <div className="mt-6 text-right">
                          <a
                            href={workshop.youtube_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-2 text-primary hover:text-primary/80 transition-colors group"
                          >
                            <span>View Workshop</span>
                            <ExternalLink className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
                          </a>
                        </div>
                      )}
                    </div>
                  </GlassCard>
                </motion.div>
              ))
            ) : (
              <div className="col-span-full text-center py-16">
                <GlassCard className="p-8">
                  <h3 className="text-xl font-medium mb-2 text-foreground">No workshops found</h3>
                  <p className="text-muted-foreground">Check back soon for upcoming workshop recordings and resources.</p>
                </GlassCard>
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="py-16 liquid-gradient relative overflow-hidden">
        <motion.div
          className="gradient-blob w-64 h-64 bg-primary/10 -top-16 -right-16"
          animate={{ x: [0, -15, 0], y: [0, 20, 0] }}
          transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
        />
        <motion.div
          className="gradient-blob w-40 h-40 bg-purple/10 -bottom-8 -left-8"
          animate={{ x: [0, 10, 0], y: [0, -15, 0] }}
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
              Interested in Upcoming Workshops?
            </h2>
            <p className="text-muted-foreground mb-8">
              Join our community to get notifications about future workshops, educational resources, 
              and opportunities to collaborate with the EconLLM Lab.
            </p>
          </motion.div>
        </div>
      </section>

      <ContactSection />
    </div>
  );
};

export default Workshops;
