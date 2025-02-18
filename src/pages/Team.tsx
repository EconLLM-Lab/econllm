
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
import { LinkedinIcon, Globe, Mail, BookOpenText } from "lucide-react";
import ContactSection from "@/components/ContactSection";

const Team = () => {
  const { data: teamMembers, isLoading } = useQuery({
    queryKey: ["team-members"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("team_members")
        .select("*")
        .order("position");
      
      if (error) throw error;
      return data;
    },
  });

  return (
    <div className="min-h-screen py-16">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="max-w-3xl mx-auto text-center mb-12"
        >
          <h1 className="text-4xl font-bold text-primary mb-2">Team</h1>
          <h2 className="text-2xl text-primary/80 mb-6">Dedication. Expertise. Passion.</h2>
          <p className="text-lg text-secondary">
            Welcome to the EconLLM Lab, a research lab dedicated to furthering the understanding of human behavior and social dynamics. We believe in the power of collaboration to achieve our research goals. That's why we're always looking for new members and collaborators to work with us. Our interdisciplinary team is composed of economists, game theorists, data scientists, neuroscientists, political scientists, and computer scientists, all working together to bring unique skills and perspectives.
          </p>
        </motion.div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {[...Array(3)].map((_, i) => (
              <Card key={i} className="h-[420px]">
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
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {teamMembers?.map((member) => (
              <motion.div
                key={member.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
                className="h-full"
              >
                <Card className="overflow-hidden h-[420px] transition-all duration-300 hover:shadow-lg hover:-translate-y-1 bg-white/50 backdrop-blur-sm border-opacity-50">
                  <CardHeader className="text-center pb-2">
                    <Avatar className="w-32 h-32 mx-auto mb-4 ring-2 ring-primary/10 ring-offset-2">
                      <AvatarImage
                        src={`https://dszhxybhifpviamyrcxy.supabase.co/storage/v1/object/public/team_profile_images/${member.profile_image_url}`}
                        alt={member.name}
                      />
                      <AvatarFallback className="bg-primary/5 text-primary text-xl">
                        {member.name
                          .split(" ")
                          .map((n) => n[0])
                          .join("")}
                      </AvatarFallback>
                    </Avatar>
                    <h3 className="text-xl font-semibold text-primary">
                      {member.name}
                    </h3>
                    <p className="text-muted-foreground">{member.position}</p>
                    {member.institution && (
                      <p className="text-sm text-muted-foreground mt-1">
                        {member.institution}
                      </p>
                    )}
                  </CardHeader>
                  <CardContent>
                    <div className="flex justify-center space-x-3">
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
        )}

        <ContactSection />
      </div>
    </div>
  );
};

export default Team;
