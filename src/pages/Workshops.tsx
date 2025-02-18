
import { motion } from "framer-motion";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { BookOpen, Calendar, Play } from "lucide-react";
import ContactSection from "@/components/ContactSection";
import { format } from "date-fns";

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
  const { data: workshops, isLoading, error } = useQuery({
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
  });

  const getYouTubeThumbnail = (url: string) => {
    const videoId = url.split('v=')[1];
    return `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`;
  };

  if (error) {
    console.error("Error loading workshops:", error);
    return (
      <div className="min-h-screen pt-24 pb-16">
        <div className="container mx-auto px-4 text-center text-red-500">
          Error loading workshops: {error.message}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pt-24 pb-16">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="max-w-3xl mx-auto text-center mb-12"
        >
          <h1 className="text-4xl font-bold text-primary mb-4">Workshops</h1>
          <p className="text-lg text-secondary">
            We host and publish a variety of workshops, educational resources, and python notebooks to share our work at EconLLM lab with everyone. We hope this effort serves to democratize information about LLMs in practice and research while empowering curious individuals to develop these skills.
          </p>
        </motion.div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-5xl mx-auto">
          {isLoading ? (
            [...Array(2)].map((_, i) => (
              <Card key={i} className="animate-pulse">
                <div className="h-48 bg-muted rounded-t-lg" />
                <CardContent className="h-48 bg-muted/50" />
              </Card>
            ))
          ) : workshops && workshops.length > 0 ? (
            workshops.map((workshop) => (
              <motion.div
                key={workshop.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
              >
                <Card className="overflow-hidden h-full flex flex-col group">
                  {workshop.youtube_url && (
                    <div className="relative aspect-video">
                      <img
                        src={getYouTubeThumbnail(workshop.youtube_url)}
                        alt={workshop.title}
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-black/60 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-300">
                        <Button
                          variant="secondary"
                          size="sm"
                          className="gap-2 scale-95 group-hover:scale-100 transition-transform duration-300"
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
                    <h2 className="text-xl font-semibold mb-2 group-hover:text-primary transition-colors">
                      {workshop.title}
                    </h2>
                    <div className="flex items-center gap-2 text-sm text-muted-foreground mb-4">
                      <Calendar className="w-4 h-4" />
                      {format(new Date(workshop.date), 'MMMM d, yyyy')}
                    </div>
                    <p className="text-secondary mb-4 flex-grow">
                      {workshop.description}
                    </p>
                    <div className="flex flex-wrap gap-2 mt-4">
                      {workshop.workshop_presenters?.map((presenter, idx) => (
                        <div
                          key={idx}
                          className="flex items-center gap-2 text-sm text-muted-foreground bg-muted/50 px-3 py-1 rounded-full"
                        >
                          <BookOpen className="w-4 h-4" />
                          <span>{presenter.team_members.name}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </Card>
              </motion.div>
            ))
          ) : (
            <div className="col-span-full text-center text-secondary py-8">
              No workshops found
            </div>
          )}
        </div>

        <ContactSection />
      </div>
    </div>
  );
};

export default Workshops;
