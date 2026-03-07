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
  if (lowerPosition.includes("co-founder") || lowerPosition.includes("founder") || lowerPosition.includes("pi") || lowerPosition.includes("director")) return 1;
  if (lowerPosition.includes("graduate") && !lowerPosition.includes("undergraduate")) {
    return lowerPosition.includes("lead") ? 2 : 3;
  }
  if (lowerPosition.includes("undergraduate")) return 4;
  return 5;
};

// Group label for section headers
const getGroupLabel = (priority: number): string => {
  switch (priority) {
    case 1: return "Leadership";
    case 2:
    case 3: return "Graduate Researchers";
    case 4: return "Undergraduate Researchers";
    default: return "Team Members";
  }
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
    <div className="min-h-screen overflow-hidden">
      {/* Light gradient background matching homepage */}
      <div className="absolute inset-0 -z-10 overflow-hidden">
        <div className="absolute top-0 left-0 right-0 h-[600px] liquid-gradient" />
        <motion.div
          className="gradient-blob w-96 h-96 bg-primary/10 top-20 left-[10%]"
          animate={{ x: [0, 15, 0], y: [0, 20, 0] }}
          transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }}
        />
        <motion.div
          className="gradient-blob w-80 h-80 bg-purple/15 top-40 right-[15%]"
          animate={{ x: [0, -20, 0], y: [0, 15, 0] }}
          transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
        />
        <motion.div
          className="gradient-blob w-64 h-64 bg-accent/10 bottom-20 left-[30%]"
          animate={{ x: [0, 10, 0], y: [0, -15, 0] }}
          transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
        />
      </div>

      <div className="relative z-10">
        {/* Dark Hero Section */}
        <section className="relative pt-32 pb-20 overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-[hsl(222,47%,11%)] via-[hsl(221,83%,15%)] to-[hsl(270,50%,20%)]" />
          <motion.div
            className="absolute w-[500px] h-[500px] rounded-full blur-[120px] bg-[hsl(221,83%,53%)] opacity-20 -top-32 -left-32"
            animate={{ x: [0, 40, 0], y: [0, 60, 0] }}
            transition={{ duration: 15, repeat: Infinity, ease: "easeInOut" }}
          />
          <motion.div
            className="absolute w-[400px] h-[400px] rounded-full blur-[100px] bg-[hsl(270,70%,60%)] opacity-15 top-1/3 right-0"
            animate={{ x: [0, -50, 0], y: [0, 30, 0] }}
            transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
          />
          <div className="container mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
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
                className="inline-block px-4 py-1.5 mb-6 text-sm font-medium rounded-full border border-white/15 bg-white/10 backdrop-blur-md text-white/90"
              >
                Meet the Team
              </motion.span>
              <h1 className="text-4xl sm:text-5xl font-bold mb-6">
                <span className="bg-gradient-to-r from-[hsl(200,80%,60%)] via-[hsl(221,83%,65%)] to-[hsl(270,70%,65%)] bg-clip-text text-transparent">
                  Our Team
                </span>
              </h1>
              <p className="text-lg text-white/70 leading-relaxed mb-6">
                Dedication. Expertise. Passion.
              </p>
              <p className="text-lg text-white/60 leading-relaxed max-w-2xl mx-auto">
                The EconLLM Lab brings together reseachers working at the intersection of behavioral and experimental economics, artificial intelligence, and computational methodology. Our team spans institutions and training levels, united by the commitment to rigorous research. We value curiosity, independence, and the willingness to experiment.
              </p>
            </motion.div>
          </div>
        </section>

        {/* Team Members Grid */}
        <section className="py-20">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-center mb-12">
              <div className="w-12 h-12 rounded-full glass-subtle flex items-center justify-center mr-4">
                <Users className="w-6 h-6 text-primary" />
              </div>
              <h2 className="text-2xl font-bold bg-gradient-to-r from-primary to-purple bg-clip-text text-transparent">
                Meet Our Team
              </h2>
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
                  </GlassCard>
                ))}
              </div>
            ) : (
              (() => {
                // Group members by their display group
                const groups: { label: string; members: typeof teamMembers }[] = [];
                let currentLabel = "";
                teamMembers?.forEach((member) => {
                  const priority = getPositionPriority(member.position);
                  // Merge priorities 2 & 3 into one group
                  const label = getGroupLabel(priority);
                  if (label !== currentLabel) {
                    groups.push({ label, members: [] });
                    currentLabel = label;
                  }
                  groups[groups.length - 1].members!.push(member);
                });

                let globalIndex = 0;
                return groups.map((group, groupIdx) => (
                  <div key={group.label} className={groupIdx > 0 ? "mt-16" : ""}>
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.4 }}
                      viewport={{ once: true }}
                      className="flex items-center gap-4 mb-8"
                    >
                      <div className="h-px flex-1 bg-gradient-to-r from-transparent via-border to-transparent" />
                      <h3 className="text-sm font-semibold uppercase tracking-widest text-muted-foreground whitespace-nowrap">
                        {group.label}
                      </h3>
                      <div className="h-px flex-1 bg-gradient-to-r from-transparent via-border to-transparent" />
                    </motion.div>
                    <div className={`grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 ${group.label === "Leadership" ? "justify-items-center max-w-3xl mx-auto lg:grid-cols-2" : ""}`}>
                      {group.members!.map((member) => {
                        const idx = globalIndex++;
                        return (
                          <motion.div
                            key={member.id}
                            initial={{ opacity: 0, y: 20 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.5, delay: (idx % 3) * 0.08 }}
                            viewport={{ once: true }}
                            className="h-full"
                          >
                            <GlassCard className="h-full p-6 group hover:shadow-xl transition-all duration-300">
                              <div className="text-center pb-2 relative">
                                <Avatar className="w-32 h-32 mx-auto mb-4 ring-2 ring-border ring-offset-2 ring-offset-background group-hover:ring-primary/30 transition-all duration-300">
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
                                  <AvatarFallback className="bg-muted text-muted-foreground text-xl">
                                    {member.name
                                      .split(" ")
                                      .map((n) => n[0])
                                      .join("")}
                                  </AvatarFallback>
                                </Avatar>
                                <h3 className="text-xl font-semibold text-foreground group-hover:text-foreground/90 transition-colors">
                                  {member.name}
                                </h3>
                                <p className="text-primary font-medium">{member.position}</p>
                                {member.institution && (
                                  <p className="text-sm text-muted-foreground mt-1">{member.institution}</p>
                                )}
                              </div>
                              <div>
                                <div className="flex justify-center space-x-4 mt-4">
                                  <TooltipProvider>
                                    {member.linkedin_url && (
                                      <Tooltip>
                                        <TooltipTrigger asChild>
                                          <a href={member.linkedin_url} target="_blank" rel="noopener noreferrer" className="text-muted-foreground hover:text-primary transition-colors hover:scale-110 transform duration-200">
                                            <LinkedinIcon className="w-5 h-5" />
                                          </a>
                                        </TooltipTrigger>
                                        <TooltipContent>LinkedIn Profile</TooltipContent>
                                      </Tooltip>
                                    )}
                                    {member.website_url && (
                                      <Tooltip>
                                        <TooltipTrigger asChild>
                                          <a href={member.website_url} target="_blank" rel="noopener noreferrer" className="text-muted-foreground hover:text-primary transition-colors hover:scale-110 transform duration-200">
                                            <Globe className="w-5 h-5" />
                                          </a>
                                        </TooltipTrigger>
                                        <TooltipContent>Personal Website</TooltipContent>
                                      </Tooltip>
                                    )}
                                    {member.email && (
                                      <Tooltip>
                                        <TooltipTrigger asChild>
                                          <a href={`mailto:${member.email}`} className="text-muted-foreground hover:text-primary transition-colors hover:scale-110 transform duration-200">
                                            <Mail className="w-5 h-5" />
                                          </a>
                                        </TooltipTrigger>
                                        <TooltipContent>Email</TooltipContent>
                                      </Tooltip>
                                    )}
                                    {member.medium_url && (
                                      <Tooltip>
                                        <TooltipTrigger asChild>
                                          <a href={member.medium_url} target="_blank" rel="noopener noreferrer" className="text-muted-foreground hover:text-primary transition-colors hover:scale-110 transform duration-200">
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
                        );
                      })}
                    </div>
                  </div>
                ));
              })()
            )}
          </div>
        </section>

        {/* Affiliate Labs Section */}
        <section className="py-20">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              viewport={{ once: true }}
              className="text-center mb-12"
            >
              <h2 className="text-3xl sm:text-4xl font-bold text-foreground mb-4">
                Affiliate{" "}
                <span className="bg-gradient-to-r from-primary to-purple bg-clip-text text-transparent">
                  Labs
                </span>
              </h2>
              <p className="text-muted-foreground max-w-2xl mx-auto">
                Research groups and labs we collaborate with
              </p>
            </motion.div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8 max-w-4xl mx-auto">
              <motion.a
                href="https://talkingtomachines.org/"
                target="_blank"
                rel="noopener noreferrer"
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
                viewport={{ once: true }}
                className="block"
              >
                <GlassCard className="p-6 h-full group hover:shadow-xl transition-all duration-300 flex flex-col items-center text-center">
                  <div className="w-full h-32 rounded-lg overflow-hidden mb-5 bg-gradient-to-br from-[hsl(190,60%,35%)] to-[hsl(200,70%,45%)]">
                    <img
                      src="/ttm-logo.png"
                      alt="Talking to Machines Lab"
                      className="w-full h-full object-cover opacity-90 group-hover:scale-105 transition-transform duration-300"
                    />
                  </div>
                  <h3 className="text-lg font-semibold text-foreground group-hover:text-primary transition-colors mb-2">
                    Talking to Machines
                  </h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    Harnessing AI to enhance the power of experimental social science research to improve the human condition.
                  </p>
                </GlassCard>
              </motion.a>
            </div>
          </div>
        </section>

        {/* Join the Lab Section */}
        <section className="py-20 bg-[hsl(210,40%,98%)]">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              viewport={{ once: true }}
              className="text-center mb-14"
            >
              <h2 className="text-3xl sm:text-4xl font-bold text-foreground mb-4">
                Join the{" "}
                <span className="bg-gradient-to-r from-primary to-purple bg-clip-text text-transparent">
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
              >
                <GlassCard className="p-8 h-full">
                  <p className="text-muted-foreground mb-6">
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
                        <span className="mt-1.5 h-2 w-2 rounded-full bg-gradient-to-br from-primary to-purple shrink-0" />
                        <span className="text-foreground/80">{item}</span>
                      </li>
                    ))}
                  </ul>
                </GlassCard>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, x: 20 }}
                whileInView={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.5, delay: 0.2 }}
                viewport={{ once: true }}
              >
                <GlassCard className="p-8 h-full">
                  <h3 className="text-xl font-semibold text-foreground mb-6">What We Offer</h3>
                  <ul className="space-y-3">
                    {[
                      "Hands-on research experience",
                      "Training in prompt engineering and AI methodology",
                      "Collaborative, interdisciplinary mentorship",
                      "Public-facing, reproducible research projects",
                    ].map((item) => (
                      <li key={item} className="flex items-start gap-3">
                        <span className="mt-1.5 h-2 w-2 rounded-full bg-gradient-to-br from-accent to-purple shrink-0" />
                        <span className="text-foreground/80">{item}</span>
                      </li>
                    ))}
                  </ul>
                </GlassCard>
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
                <Button className="px-8 py-3 rounded-xl bg-gradient-to-r from-primary to-purple text-white border-0 hover:opacity-90 hover:shadow-[0_8px_30px_-6px_hsl(221,83%,53%,0.4)] transition-all duration-300">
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
