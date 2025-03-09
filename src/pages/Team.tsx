import { motion } from "framer-motion";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { LinkedinIcon, Globe, Mail, BookOpenText, Users, AlertCircle } from "lucide-react";
import ContactSection from "@/components/ContactSection";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { useState, useEffect } from "react";

const Team = () => {
  const [isDatabaseAwake, setIsDatabaseAwake] = useState<boolean | null>(null);

  const checkDatabaseConnection = async () => {
    try {
      const { error } = await supabase.from("team_members").select("count(*)", { count: "exact" }).limit(1);
      
      if (error) {
        console.error("Database connection error:", error);
        setIsDatabaseAwake(false);
        toast.error("Database is in sleep mode. Attempting to wake it up...");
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

  const { data: teamMembers, isLoading, refetch } = useQuery({
    queryKey: ["team-members"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("team_members")
        .select("*")
        .order("position");
      
      if (error) throw error;
      return data;
    },
    retry: 1,
    enabled: isDatabaseAwake !== false
  });

  return (
    <div className="min-h-screen">
      <section className="relative pt-24 pb-16 bg-gradient-to-br from-muted via-muted to-white overflow-hidden">
        <div className="absolute inset-0 bg-grid-pattern opacity-5"></div>
        
        <div className="absolute top-32 right-10 w-64 h-64 bg-primary/5 rounded-full blur-3xl"></div>
        <div className="absolute bottom-10 left-10 w-48 h-48 bg-primary/5 rounded-full blur-xl"></div>
        
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="max-w-3xl mx-auto text-center mb-12"
          >
            <h1 className="text-4xl sm:text-5xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent mb-6">
              Our Team
            </h1>
            <h2 className="text-2xl text-primary/80 mb-6">Dedication. Expertise. Passion.</h2>
            <p className="text-lg text-secondary">
              Welcome to the EconLLM Lab, a research lab dedicated to furthering the understanding of human behavior and social dynamics. We believe in the power of collaboration to achieve our research goals. That's why we're always looking for new members and collaborators to work with us. Our interdisciplinary team is composed of economists, game theorists, data scientists, neuroscientists, political scientists, and computer scientists, all working together to bring unique skills and perspectives.
            </p>
          </motion.div>
        </div>

        {isDatabaseAwake === false && (
          <div className="max-w-lg mx-auto mb-8 mt-4">
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 flex items-start">
              <AlertCircle className="h-5 w-5 text-amber-500 mt-0.5 mr-3 flex-shrink-0" />
              <div className="space-y-2 flex-1">
                <p className="text-amber-800 text-sm">
                  Our database is currently in sleep mode. Team member information may not display correctly.
                </p>
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={retryConnection}
                  className="bg-white border-amber-300 text-amber-700 hover:bg-amber-50"
                >
                  Wake up database
                </Button>
              </div>
            </div>
          </div>
        )}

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
          <div className="flex items-center justify-center mb-12">
            <div className="w-12 h-12 rounded-full bg-muted/50 flex items-center justify-center mr-4">
              <Users className="w-6 h-6 text-primary" />
            </div>
            <h2 className="text-2xl font-bold text-primary">Meet Our Experts</h2>
          </div>

          {isLoading || isDatabaseAwake === false ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {[...Array(3)].map((_, i) => (
                <Card key={i} className="h-[420px] animate-pulse">
                  <CardHeader className="text-center pb-2">
                    <div className="flex justify-center mb-4">
                      <Skeleton className="w-32 h-32 rounded-full" />
                    </div>
                    <Skeleton className="h-6 w-2/3 mx-auto mb-2" />
                    <Skeleton className="h-4 w-1/2 mx-auto mb-2" />
                    <Skeleton className="h-4 w-3/4 mx-auto" />
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      <Skeleton className="h-4 w-full" />
                      <Skeleton className="h-4 w-2/3" />
                      <div className="flex justify-center space-x-3 mt-4">
                        <Skeleton className="w-6 h-6 rounded-full" />
                        <Skeleton className="w-6 h-6 rounded-full" />
                        <Skeleton className="w-6 h-6 rounded-full" />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : teamMembers && teamMembers.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {teamMembers?.map((member, index) => (
                <motion.div
                  key={member.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: index * 0.1 }}
                  className="h-full"
                >
                  <Card className="overflow-hidden h-full transition-all duration-300 hover:shadow-lg hover:-translate-y-2 bg-white/50 backdrop-blur-sm border-opacity-50 group">
                    <CardHeader className="text-center pb-2 relative">
                      <div className="absolute inset-0 bg-gradient-to-b from-primary/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                      <Avatar className="w-32 h-32 mx-auto mb-4 ring-2 ring-primary/10 ring-offset-2 group-hover:ring-primary/30 transition-all duration-300">
                        <AvatarImage
                          src={`https://dszhxybhifpviamyrcxy.supabase.co/storage/v1/object/public/team_profile_images/${member.profile_image_url}`}
                          alt={member.name}
                          className="object-cover"
                        />
                        <AvatarFallback className="bg-primary/5 text-primary text-xl">
                          {member.name
                            .split(" ")
                            .map((n) => n[0])
                            .join("")}
                        </AvatarFallback>
                      </Avatar>
                      <h3 className="text-xl font-semibold text-primary group-hover:text-primary/90 transition-colors">
                        {member.name}
                      </h3>
                      <p className="text-accent font-medium">{member.position}</p>
                      {member.institution && (
                        <p className="text-sm text-muted-foreground mt-1">
                          {member.institution}
                        </p>
                      )}
                    </CardHeader>
                    <CardContent>
                      <div className="flex justify-center space-x-4 mt-4">
                        <TooltipProvider>
                          {member.linkedin_url && (
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <a
                                  href={member.linkedin_url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-muted-foreground hover:text-primary transition-colors hover:scale-110 transform duration-200"
                                >
                                  <LinkedinIcon className="w-5 h-5" />
                                </a>
                              </TooltipTrigger>
                              <TooltipContent>LinkedIn Profile</TooltipContent>
                            </Tooltip>
                          )}
                          {member.website_url && (
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <a
                                  href={member.website_url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-muted-foreground hover:text-primary transition-colors hover:scale-110 transform duration-200"
                                >
                                  <Globe className="w-5 h-5" />
                                </a>
                              </TooltipTrigger>
                              <TooltipContent>Personal Website</TooltipContent>
                            </Tooltip>
                          )}
                          {member.email && (
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <a
                                  href={`mailto:${member.email}`}
                                  className="text-muted-foreground hover:text-primary transition-colors hover:scale-110 transform duration-200"
                                >
                                  <Mail className="w-5 h-5" />
                                </a>
                              </TooltipTrigger>
                              <TooltipContent>Email</TooltipContent>
                            </Tooltip>
                          )}
                          {member.medium_url && (
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <a
                                  href={member.medium_url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-muted-foreground hover:text-primary transition-colors hover:scale-110 transform duration-200"
                                >
                                  <BookOpenText className="w-5 h-5" />
                                </a>
                              </TooltipTrigger>
                              <TooltipContent>Medium Blog</TooltipContent>
                            </Tooltip>
                          )}
                        </TooltipProvider>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>
          ) : (
            <div className="py-16 text-center">
              <p className="text-muted-foreground">No team members data available.</p>
              <Button 
                variant="outline" 
                className="mt-4"
                onClick={retryConnection}
              >
                Retry Loading Team Data
              </Button>
            </div>
          )}
        </div>
      </section>

      <section className="py-16 bg-gradient-to-br from-muted/50 to-white relative overflow-hidden">
        <div className="absolute -top-16 -right-16 w-64 h-64 bg-primary/5 rounded-full"></div>
        <div className="absolute -bottom-8 -left-8 w-32 h-32 bg-primary/5 rounded-full"></div>
        
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            viewport={{ once: true }}
            className="max-w-2xl mx-auto text-center"
          >
            <h2 className="text-2xl md:text-3xl font-bold text-primary mb-4">
              Join Our Research Team
            </h2>
            <p className="text-secondary mb-8">
              We're always looking for passionate researchers and collaborators to join our team.
              If you're interested in working with us, reach out today!
            </p>
          </motion.div>
        </div>
      </section>

      <ContactSection />
    </div>
  );
};

export default Team;
