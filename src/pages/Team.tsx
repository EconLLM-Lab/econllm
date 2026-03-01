import { motion } from "framer-motion";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { GlassCard } from "@/components/ui/glass-card";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { LinkedinIcon, Globe, Mail, BookOpenText, Users } from "lucide-react";
import ContactSection from "@/components/ContactSection";

// Helper to determine position priority for sorting
const getPositionPriority = (position: string): number => {
  const lowerPosition = position.toLowerCase();
  
  // Co-founders first (PI, co-founder, founder)
  if (lowerPosition.includes("co-founder") || lowerPosition.includes("founder") || lowerPosition.includes("pi")) {
    return 1;
  }
  // Graduate researchers second
  if (lowerPosition.includes("graduate") && !lowerPosition.includes("undergraduate")) {
    // Lead graduate researchers before regular graduate researchers
    if (lowerPosition.includes("lead")) {
      return 2;
    }
    return 3;
  }
  // Undergraduate researchers last
  if (lowerPosition.includes("undergraduate")) {
    return 4;
  }
  // Default for any other positions
  return 5;
};

const Team = () => {
  const { data: teamMembers, isLoading } = useQuery({
    queryKey: ["team-members"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("team_members")
        .select("*");
      
      if (error) throw error;
      
      // Sort by position priority, then alphabetically by name
      return data.sort((a, b) => {
        const priorityA = getPositionPriority(a.position);
        const priorityB = getPositionPriority(b.position);
        
        if (priorityA !== priorityB) {
          return priorityA - priorityB;
        }
        
        // Same priority - sort alphabetically by name
        return a.name.localeCompare(b.name);
      });
    },
  });

  return (
    <div className="min-h-screen">
      {/* Hero Section with Gradient Background */}
      <section className="relative pt-24 pb-16 liquid-gradient overflow-hidden">
        <div className="absolute inset-0 bg-grid-pattern opacity-5"></div>
        
        {/* Animated gradient blobs */}
        <motion.div
          className="gradient-blob w-80 h-80 bg-primary/15 top-20 right-10"
          animate={{ x: [0, -15, 0], y: [0, 20, 0] }}
          transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }}
        />
        <motion.div
          className="gradient-blob w-64 h-64 bg-purple/15 bottom-10 left-10"
          animate={{ x: [0, 20, 0], y: [0, -15, 0] }}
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
              Meet the Team
            </span>
            <h1 className="text-4xl sm:text-5xl font-bold gradient-text mb-6">
              Our Team
            </h1>
            <h2 className="text-2xl text-primary/80 mb-6">Dedication. Expertise. Passion.</h2>
            <p className="text-lg text-muted-foreground">
              Welcome to the EconLLM Lab, a research lab dedicated to furthering the understanding of human behavior and social dynamics. We believe in the power of collaboration to achieve our research goals. That's why we're always looking for new members and collaborators to work with us. Our interdisciplinary team is composed of economists, game theorists, data scientists, neuroscientists, political scientists, and computer scientists, all working together to bring unique skills and perspectives.
            </p>
          </motion.div>
        </div>

        {/* Curved divider */}
        <div className="absolute bottom-0 left-0 w-full overflow-hidden">
          <svg data-name="Layer 1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 120" preserveAspectRatio="none" className="relative block w-full h-16 text-white">
            <path d="M0,0V46.29c47.79,22.2,103.59,32.17,158,28,70.36-5.37,136.33-33.31,206.8-37.5C438.64,32.43,512.34,53.67,583,72.05c69.27,18,138.3,24.88,209.4,13.08,36.15-6,69.85-17.84,104.45-29.34C989.49,25,1113-14.29,1200,52.47V0Z" opacity=".25" className="fill-white"></path>
            <path d="M0,0V15.81C13,36.92,27.64,56.86,47.69,72.05,99.41,111.27,165,111,224.58,91.58c31.15-10.15,60.09-26.07,89.67-39.8,40.92-19,84.73-46,130.83-49.67,36.26-2.85,70.9,9.42,98.6,31.56,31.77,25.39,62.32,62,103.63,73,40.44,10.79,81.35-6.69,119.13-24.28s75.16-39,116.92-43.05c59.73-5.85,113.28,22.88,168.9,38.84,30.2,8.66,59,6.17,87.09-7.5,22.43-10.89,48-26.93,60.65-49.24V0Z" opacity=".5" className="fill-white"></path>
            <path d="M0,0V5.63C149.93,59,314.09,71.32,475.83,42.57c43-7.64,84.23-20.12,127.61-26.46,59-8.63,112.48,12.24,165.56,35.4C827.93,77.22,886,95.24,951.2,90c86.53-7,172.46-45.71,248.8-84.81V0Z" className="fill-white"></path>
          </svg>
        </div>
      </section>

      {/* Team Members Grid */}
      <section className="py-16 bg-white">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-center mb-12">
            <div className="w-12 h-12 rounded-full glass-subtle flex items-center justify-center mr-4">
              <Users className="w-6 h-6 text-primary" />
            </div>
            <h2 className="text-2xl font-bold gradient-text">Meet Our Experts</h2>
          </div>

          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {[...Array(3)].map((_, i) => (
                <GlassCard key={i} className="h-[420px] animate-pulse p-6">
                  <div className="text-center pb-2">
                    <div className="flex justify-center mb-4">
                      <Skeleton className="w-32 h-32 rounded-full" />
                    </div>
                    <Skeleton className="h-6 w-2/3 mx-auto mb-2" />
                    <Skeleton className="h-4 w-1/2 mx-auto mb-2" />
                    <Skeleton className="h-4 w-3/4 mx-auto" />
                  </div>
                  <div>
                    <div className="space-y-3">
                      <Skeleton className="h-4 w-full" />
                      <Skeleton className="h-4 w-2/3" />
                      <div className="flex justify-center space-x-3 mt-4">
                        <Skeleton className="w-6 h-6 rounded-full" />
                        <Skeleton className="w-6 h-6 rounded-full" />
                        <Skeleton className="w-6 h-6 rounded-full" />
                      </div>
                    </div>
                  </div>
                </GlassCard>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {teamMembers?.map((member, index) => (
                <motion.div
                  key={member.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: index * 0.1 }}
                  className="h-full"
                >
                  <GlassCard className="h-full p-6 group">
                    <div className="text-center pb-2 relative">
                      <div className="absolute inset-0 bg-gradient-to-b from-primary/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 rounded-xl"></div>
                      <Avatar className="w-32 h-32 mx-auto mb-4 ring-2 ring-primary/10 ring-offset-2 group-hover:ring-primary/30 transition-all duration-300">
                        <AvatarImage
                          src={member.profile_image_url 
                            ? (member.profile_image_url.startsWith('http') 
                              ? member.profile_image_url 
                              : `https://rianylnoaoohrxhokexb.supabase.co/storage/v1/object/public/team-profile-images/${member.profile_image_url}`)
                            : undefined}
                          alt={member.name}
                          className="object-cover object-top"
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
                    </div>
                    <div>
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
                    </div>
                  </GlassCard>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Join the Lab Section */}
      <section className="py-20 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-[hsl(222,47%,11%)] via-[hsl(221,83%,15%)] to-[hsl(270,50%,18%)]" />
        
        <motion.div
          className="absolute w-[400px] h-[400px] rounded-full blur-[120px] bg-[hsl(221,83%,53%)] opacity-15 -bottom-32 -right-32"
          animate={{ scale: [1, 1.2, 1] }}
          transition={{ duration: 8, repeat: Infinity }}
        />
        <motion.div
          className="absolute w-[300px] h-[300px] rounded-full blur-[100px] bg-[hsl(270,70%,60%)] opacity-10 -top-20 -left-20"
          animate={{ scale: [1, 1.15, 1] }}
          transition={{ duration: 6, repeat: Infinity }}
        />

        <div className="container mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            viewport={{ once: true }}
            className="text-center mb-14"
          >
            <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4">
              Join the{" "}
              <span className="bg-gradient-to-r from-[hsl(200,80%,60%)] to-[hsl(270,70%,65%)] bg-clip-text text-transparent">
                EconLLM Lab
              </span>
            </h2>
          </motion.div>

          <div className="grid md:grid-cols-2 gap-10 max-w-4xl mx-auto">
            {/* Interested In */}
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              whileInView={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5, delay: 0.1 }}
              viewport={{ once: true }}
              className="rounded-2xl border border-white/10 bg-white/5 backdrop-blur-sm p-8"
            >
              <p className="text-white/70 mb-6">
                We are always looking for researchers interested in:
              </p>
              <ul className="space-y-3">
                {[
                  "Behavioral and experimental economics",
                  "AI alignment and interpretability",
                  "Cultural measurement",
                  "High-dimensional econometrics",
                  "Open-source scientific infrastructure",
                ].map((item) => (
                  <li key={item} className="flex items-start gap-3">
                    <span className="mt-1.5 h-2 w-2 rounded-full bg-gradient-to-br from-[hsl(221,83%,53%)] to-[hsl(270,70%,60%)] shrink-0" />
                    <span className="text-white/80">{item}</span>
                  </li>
                ))}
              </ul>
            </motion.div>

            {/* What We Offer */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              whileInView={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
              viewport={{ once: true }}
              className="rounded-2xl border border-white/10 bg-white/5 backdrop-blur-sm p-8"
            >
              <h3 className="text-xl font-semibold text-white mb-6">What We Offer</h3>
              <ul className="space-y-3">
                {[
                  "Hands-on research experience",
                  "Training in prompt engineering and AI methodology",
                  "Collaborative, interdisciplinary mentorship",
                  "Public-facing, reproducible research projects",
                ].map((item) => (
                  <li key={item} className="flex items-start gap-3">
                    <span className="mt-1.5 h-2 w-2 rounded-full bg-gradient-to-br from-[hsl(200,80%,60%)] to-[hsl(270,70%,65%)] shrink-0" />
                    <span className="text-white/80">{item}</span>
                  </li>
                ))}
              </ul>
            </motion.div>
          </div>
        </div>
      </section>

      <ContactSection />
    </div>
  );
};

export default Team;
