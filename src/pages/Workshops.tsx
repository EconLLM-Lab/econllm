import { motion } from "framer-motion";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { GlassCard } from "@/components/ui/glass-card";
import { BookOpen, Calendar, ExternalLink, Play, RefreshCw, AlertTriangle, Youtube } from "lucide-react";

import { format } from "date-fns";

const YOUTUBE_PLAYLIST_URL = "https://youtube.com/playlist?list=PLkIKkAhIlVXWhT-EiqZz_G9z1P6MXbSb3";
import { useDatabaseStatus } from "@/hooks/useDatabaseStatus";
import { Seo } from "@/components/Seo";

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
  // Seo rendered inline below
  const { isConnected, isChecking, errorMessage, checkConnection } = useDatabaseStatus();

  const { 
    data: workshops, 
    isLoading, 
    error, 
    refetch 
  } = useQuery({
    queryKey: ["workshops"],
    queryFn: async () => {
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

      if (error) throw error;
      return data as Workshop[];
    },
    enabled: isConnected,
    retry: 1,
    refetchOnWindowFocus: false,
  });

  const getYouTubeThumbnail = (url: string) => {
    // Handle youtu.be/<id>, youtube.com/watch?v=<id>, youtube.com/embed/<id>, youtube.com/shorts/<id>
    const patterns = [
      /(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|v\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/,
    ];
    let videoId: string | null = null;
    for (const p of patterns) {
      const m = url.match(p);
      if (m) { videoId = m[1]; break; }
    }
    if (!videoId) return "";
    return `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;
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
      <Seo
        title="Workshops"
        description="Recorded talks, tutorials, and conference workshops from EconLLM Lab on integrating large language models into economics research."
        path="/workshops"
        jsonLd={(workshops || []).map((w: Workshop) => ({
          "@context": "https://schema.org",
          "@type": "VideoObject",
          name: w.title,
          description: w.description,
          uploadDate: w.date,
          contentUrl: w.youtube_url || undefined,
          embedUrl: w.youtube_url || undefined,
          thumbnailUrl: w.youtube_url ? getYouTubeThumbnail(w.youtube_url) : undefined,
        }))}
      />
      <section className="relative pt-24 pb-20 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-[hsl(222,47%,11%)] via-[hsl(221,83%,15%)] to-[hsl(270,50%,20%)]" />
        <div className="absolute inset-0 bg-grid-pattern opacity-[0.04]" />
        
        {/* Animated glow orbs */}
        <motion.div
          className="absolute w-[400px] h-[400px] rounded-full blur-[120px] bg-[hsl(221,83%,53%)] opacity-20 -top-20 -right-20"
          animate={{ x: [0, -30, 0], y: [0, 20, 0], scale: [1, 1.1, 1] }}
          transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
        />
        <motion.div
          className="absolute w-[300px] h-[300px] rounded-full blur-[100px] bg-[hsl(270,70%,60%)] opacity-[0.15] bottom-0 left-10"
          animate={{ x: [0, 20, 0], y: [0, -15, 0] }}
          transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }}
        />
        
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="max-w-3xl mx-auto text-center mb-12"
          >
            <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 backdrop-blur-md border border-white/15 text-white/90 text-sm font-medium mb-6">
              Learn & Grow
            </span>
            <h1 className="text-4xl sm:text-5xl font-bold mb-6 font-heading">
              <span className="bg-gradient-to-r from-[hsl(200,80%,60%)] via-[hsl(221,83%,65%)] to-[hsl(270,70%,65%)] bg-clip-text text-transparent">
                Workshops & Resources
              </span>
            </h1>
            <p className="text-lg text-white/70 leading-relaxed">
              Explore our recorded workshops, hands-on Python notebooks, and open educational materials — designed to help researchers, students, and practitioners learn how to apply large language models in economics and social science.
            </p>
          </motion.div>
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
              workshops.map((workshop, index) => {
                const thumb = workshop.youtube_url ? getYouTubeThumbnail(workshop.youtube_url) : "";
                return (
                <motion.div
                  key={workshop.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: index * 0.1 }}
                  className="h-full"
                >
                  <GlassCard className="overflow-hidden h-full group flex flex-col">
                    <div className="relative aspect-video bg-gradient-to-br from-[hsl(222,47%,11%)] via-[hsl(221,83%,20%)] to-[hsl(270,50%,25%)] overflow-hidden">
                      {thumb && (
                        <img
                          src={thumb}
                          alt={workshop.title}
                          loading="lazy"
                          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                      )}
                      {workshop.youtube_url ? (
                        <a
                          href={workshop.youtube_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`Watch recording: ${workshop.title}`}
                          className="absolute inset-0 flex items-center justify-center bg-gradient-to-t from-black/70 via-black/30 to-black/10 transition-opacity duration-300"
                        >
                          <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/15 backdrop-blur-md border border-white/30 text-white text-sm font-medium scale-95 group-hover:scale-100 transition-transform duration-300">
                            <Play className="w-4 h-4 fill-white" /> Watch recording
                          </span>
                        </a>
                      ) : (
                        <div className="absolute inset-0 flex items-center justify-center">
                          <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-white/80 text-sm font-medium">
                            Recording coming soon
                          </span>
                        </div>
                      )}
                    </div>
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
                            className="inline-flex items-center gap-2 text-primary hover:text-primary/80 transition-colors group/cta"
                          >
                            <Play className="w-4 h-4" />
                            <span>Watch recording</span>
                            <ExternalLink className="w-4 h-4 transition-transform group-hover/cta:translate-x-0.5" />
                          </a>
                        </div>
                      )}
                    </div>
                  </GlassCard>
                </motion.div>
                );
              })
            ) : (
              <div className="col-span-full text-center py-16">
                <GlassCard className="p-8">
                  <h3 className="text-xl font-medium mb-2 text-foreground">No workshops found</h3>
                  <p className="text-muted-foreground">Check back soon for upcoming workshop recordings and resources.</p>
                </GlassCard>
              </div>
            )}
          </div>
          <div className="flex justify-center mt-10">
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
              Want to Learn With Us?
            </h2>
            <p className="text-muted-foreground mb-8">
              Reach out to request a workshop topic, propose a collaboration, or get notified when we publish new resources.
            </p>
            <Button
              asChild
              className="gap-2 bg-gradient-to-r from-primary to-purple text-white"
            >
              <a href="/contact">
                Get in Touch
                <ExternalLink className="w-4 h-4" />
              </a>
            </Button>
          </motion.div>
        </div>
      </section>

      
    </div>
  );
};

export default Workshops;
