import { motion } from "framer-motion";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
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
import { LinkedinIcon, Globe, Mail, BookOpenText, Users, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import ContactSection from "@/components/ContactSection";

// Helper to determine position priority for sorting
const getPositionPriority = (position: string): number => {
  const lowerPosition = position.toLowerCase();
  if (lowerPosition.includes("co-founder") || lowerPosition.includes("founder") || lowerPosition.includes("pi")) return 1;
  if (lowerPosition.includes("graduate") && !lowerPosition.includes("undergraduate")) {
    return lowerPosition.includes("lead") ? 2 : 3;
  }
  if (lowerPosition.includes("undergraduate")) return 4;
  return 5;
};

const Team = () => {
  const { data: teamMembers, isLoading } = useQuery({
    queryKey: ["team-members"],
    queryFn: async () => {
      const { data, error } = await supabase.from("team_members").select("*");
      if (error) throw error;
      return data.sort((a, b) => {
        const priorityA = getPositionPriority(a.position);
        const priorityB = getPositionPriority(b.position);
        if (priorityA !== priorityB) return priorityA - priorityB;
        return a.name.localeCompare(b.name);
      });
    },
  });

  return (
    <div className="min-h-screen relative">
      {/* Single continuous dark background for the entire page */}
      <div className="absolute inset-0 bg-gradient-to-b from-[hsl(222,47%,11%)] via-[hsl(221,83%,13%)] to-[hsl(270,50%,15%)]" />

      {/* Animated glow orbs spanning the full page */}
      <motion.div
        className="absolute w-[600px] h-[600px] rounded-full blur-[160px] bg-[hsl(221,83%,53%)] opacity-[0.08] top-0 right-0"
        animate={{ scale: [1, 1.15, 1], x: [0, -30, 0] }}
        transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.div
        className="absolute w-[500px] h-[500px] rounded-full blur-[140px] bg-[hsl(270,70%,60%)] opacity-[0.06] top-[40%] left-[-10%]"
        animate={{ scale: [1, 1.2, 1], y: [0, -20, 0] }}
        transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.div
        className="absolute w-[400px] h-[400px] rounded-full blur-[120px] bg-[hsl(200,80%,50%)] opacity-[0.06] bottom-[10%] right-[-5%]"
        animate={{ scale: [1, 1.18, 1], x: [0, 15, 0] }}
        transition={{ duration: 9, repeat: Infinity, ease: "easeInOut" }}
      />

      <div className="relative z-10">
        {/* Hero Section */}
        <section className="pt-32 pb-20">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className="max-w-3xl mx-auto text-center"
            >
              <motion.span
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.4, delay: 0.1 }}
                className="inline-block px-4 py-1.5 mb-6 text-sm font-medium rounded-full border border-white/15 bg-white/5 backdrop-blur-sm text-white/70"
              >
                Meet the Team
              </motion.span>
              <h1 className="text-4xl sm:text-5xl md:text-6xl font-bold text-white mb-4">
                Our Team
              </h1>
              <h2 className="text-xl sm:text-2xl font-medium mb-6">
                <span className="bg-gradient-to-r from-[hsl(200,80%,60%)] to-[hsl(270,70%,65%)] bg-clip-text text-transparent">
                  Dedication. Expertise. Passion.
                </span>
              </h2>
              <p className="text-lg text-white/60 leading-relaxed max-w-2xl mx-auto">
                The EconLLM Lab brings together reseachers working at the intersection of behavioral and experimental economics, artificial intelligence, and computational methodology. Our team spans institutions and training levels, united by the commitment to rigorous research. We value curiosity, independence, and the willingness to experiment.
              </p>
            </motion.div>
          </div>
        </section>

        {/* Subtle divider */}
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="h-px bg-gradient-to-r from-transparent via-white/10 to-transparent" />
        </div>

        {/* Team Members Grid */}
        <section className="py-20">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-center mb-12">
              <div className="w-12 h-12 rounded-full bg-white/5 border border-white/10 flex items-center justify-center mr-4">
                <Users className="w-6 h-6 text-[hsl(200,80%,60%)]" />
              </div>
              <h2 className="text-2xl font-bold bg-gradient-to-r from-[hsl(200,80%,60%)] to-[hsl(270,70%,65%)] bg-clip-text text-transparent">
                Meet Our Experts
              </h2>
            </div>

            {isLoading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                {[...Array(3)].map((_, i) => (
                  <GlassCard key={i} className="h-[420px] animate-pulse p-6 border-white/10 bg-white/5">
                    <div className="text-center pb-2">
                      <div className="flex justify-center mb-4">
                        <Skeleton className="w-32 h-32 rounded-full bg-white/10" />
                      </div>
                      <Skeleton className="h-6 w-2/3 mx-auto mb-2 bg-white/10" />
                      <Skeleton className="h-4 w-1/2 mx-auto mb-2 bg-white/10" />
                      <Skeleton className="h-4 w-3/4 mx-auto bg-white/10" />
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
                    whileInView={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: index * 0.08 }}
                    viewport={{ once: true }}
                    className="h-full"
                  >
                    <GlassCard className="h-full p-6 group border-white/10 bg-white/[0.04] backdrop-blur-sm hover:bg-white/[0.07] transition-all duration-300">
                      <div className="text-center pb-2 relative">
                        <Avatar className="w-32 h-32 mx-auto mb-4 ring-2 ring-white/10 ring-offset-2 ring-offset-transparent group-hover:ring-[hsl(200,80%,60%)]/30 transition-all duration-300">
                          <AvatarImage
                            src={
                              member.profile_image_url
                                ? member.profile_image_url.startsWith("http")
                                  ? member.profile_image_url
                                  : `https://rianylnoaoohrxhokexb.supabase.co/storage/v1/object/public/team-profile-images/${member.profile_image_url}`
                                : undefined
                            }
                            alt={member.name}
                            className="object-cover object-top"
                          />
                          <AvatarFallback className="bg-white/5 text-white/60 text-xl">
                            {member.name
                              .split(" ")
                              .map((n) => n[0])
                              .join("")}
                          </AvatarFallback>
                        </Avatar>
                        <h3 className="text-xl font-semibold text-white group-hover:text-white/90 transition-colors">
                          {member.name}
                        </h3>
                        <p className="text-[hsl(200,80%,60%)] font-medium">{member.position}</p>
                        {member.institution && (
                          <p className="text-sm text-white/50 mt-1">{member.institution}</p>
                        )}
                      </div>
                      <div>
                        <div className="flex justify-center space-x-4 mt-4">
                          <TooltipProvider>
                            {member.linkedin_url && (
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <a href={member.linkedin_url} target="_blank" rel="noopener noreferrer" className="text-white/40 hover:text-[hsl(200,80%,60%)] transition-colors hover:scale-110 transform duration-200">
                                    <LinkedinIcon className="w-5 h-5" />
                                  </a>
                                </TooltipTrigger>
                                <TooltipContent>LinkedIn Profile</TooltipContent>
                              </Tooltip>
                            )}
                            {member.website_url && (
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <a href={member.website_url} target="_blank" rel="noopener noreferrer" className="text-white/40 hover:text-[hsl(200,80%,60%)] transition-colors hover:scale-110 transform duration-200">
                                    <Globe className="w-5 h-5" />
                                  </a>
                                </TooltipTrigger>
                                <TooltipContent>Personal Website</TooltipContent>
                              </Tooltip>
                            )}
                            {member.email && (
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <a href={`mailto:${member.email}`} className="text-white/40 hover:text-[hsl(200,80%,60%)] transition-colors hover:scale-110 transform duration-200">
                                    <Mail className="w-5 h-5" />
                                  </a>
                                </TooltipTrigger>
                                <TooltipContent>Email</TooltipContent>
                              </Tooltip>
                            )}
                            {member.medium_url && (
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <a href={member.medium_url} target="_blank" rel="noopener noreferrer" className="text-white/40 hover:text-[hsl(200,80%,60%)] transition-colors hover:scale-110 transform duration-200">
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

        {/* Subtle divider */}
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="h-px bg-gradient-to-r from-transparent via-white/10 to-transparent" />
        </div>

        {/* Join the Lab Section */}
        <section className="py-20">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8">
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

            <motion.div
              initial={{ opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.3 }}
              viewport={{ once: true }}
              className="mt-12 text-center"
            >
              <Link to="/contact">
                <Button className="px-8 py-3 rounded-xl bg-gradient-to-r from-[hsl(221,83%,53%)] to-[hsl(270,70%,60%)] text-white border-0 hover:opacity-90 hover:shadow-[0_8px_30px_-6px_hsl(221,83%,53%,0.4)] transition-all duration-300">
                  Get in Touch
                  <ArrowRight className="ml-2 w-4 h-4" />
                </Button>
              </Link>
            </motion.div>
          </div>
        </section>

        <ContactSection />
      </div>
    </div>
  );
};

export default Team;
