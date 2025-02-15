
import { motion } from "framer-motion";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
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
  presenters: Array<{
    name: string;
    position: string;
  }>;
};

const Workshops = () => {
  const { data: workshops, isLoading } = useQuery({
    queryKey: ["workshops"],
    queryFn: async () => {
      const { data: workshopsData, error: workshopsError } = await supabase
        .from("workshops")
        .select(`
          *,
          workshop_presenters (
            team_member: team_members (
              name,
              position
            )
          )
        `)
        .order('date', { ascending: false });

      if (workshopsError) throw workshopsError;

      return workshopsData.map(workshop => ({
        ...workshop,
        presenters: workshop.workshop_presenters.map(
          (wp: any) => wp.team_member
        )
      })) as Workshop[];
    },
  });

  const getYouTubeThumbnail = (url: string) => {
    const videoId = url.split('v=')[1];
    return `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`;
  };

  return (
    <div className="min-h-screen py-16">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="max-w-3xl mx-auto text-center mb-12"
        >
          <h1 className="text-4xl font-bold text-primary mb-4">Workshops</h1>
          <p className="text-lg text-secondary">
            Explore our collection of workshops and educational content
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
          ) : (
            workshops?.map((workshop) => (
              <motion.div
                key={workshop.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
              >
                <Card className="overflow-hidden h-full flex flex-col">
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
                  <div className="p-6 flex flex-col flex-grow">
                    <h2 className="text-xl font-semibold mb-2">{workshop.title}</h2>
                    <div className="flex items-center gap-2 text-sm text-muted-foreground mb-4">
                      <Calendar className="w-4 h-4" />
                      {format(new Date(workshop.date), 'MMMM d, yyyy')}
                    </div>
                    <p className="text-secondary mb-4 flex-grow">{workshop.description}</p>
                    <div className="flex flex-wrap gap-2 mt-4">
                      {workshop.presenters.map((presenter, idx) => (
                        <div
                          key={idx}
                          className="flex items-center gap-2 text-sm text-muted-foreground"
                        >
                          <BookOpen className="w-4 h-4" />
                          <span>{presenter.name}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </Card>
              </motion.div>
            ))
          )}
        </div>

        <ContactSection />
      </div>
    </div>
  );
};

export default Workshops;
