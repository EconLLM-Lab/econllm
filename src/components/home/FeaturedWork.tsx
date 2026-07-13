import { ArrowRight } from "lucide-react";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";

const FeaturedWork = () => {
  const { data: featuredContent } = useQuery({
    queryKey: ["featured-content"],
    queryFn: async () => {
      const { data: research } = await supabase
        .from("research_projects")
        .select("*")
        .order("published_year", { ascending: false, nullsFirst: false })
        .order("created_at", { ascending: false })
        .limit(3);

      return {
        research:
          research?.map((p) => ({ ...p, type: "research" as const })) || [],
      };
    },
  });

  return (
    <section className="py-24 md:py-32 bg-[hsl(40,30%,97%)] relative">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <span className="inline-block px-4 py-1.5 rounded-full bg-[hsl(221,83%,53%,0.1)] text-[hsl(221,83%,53%)] text-sm font-semibold mb-5 tracking-wide uppercase">
            Latest Work
          </span>
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold text-foreground mb-5 font-heading">
            See What We're Building
          </h2>
          <p className="max-w-2xl mx-auto text-muted-foreground text-lg">
            Explore our latest contributions.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 max-w-6xl mx-auto">

          {featuredContent?.research.map((project, index) => (
            <motion.div
              key={project.id}
              initial={{ opacity: 0, y: 25 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.5,
                delay: index * 0.1,
              }}
              viewport={{ once: true }}
              className="group rounded-2xl overflow-hidden border border-[hsl(40,20%,88%)] bg-white hover:border-[hsl(221,83%,53%,0.3)] hover:shadow-[0_14px_44px_-18px_hsl(221,83%,30%,0.25)] transition-all duration-500 hover:-translate-y-0.5"
            >

              <div className="p-8 flex flex-col h-full">
                <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-[hsl(221,83%,53%)] to-[hsl(270,70%,60%)] flex items-center justify-center mb-4">
                  <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                </div>
                <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
                  Research Paper
                </div>
                <h3 className="text-lg font-bold text-foreground mb-3 font-heading">
                  {project.title}
                </h3>
                <p className="text-muted-foreground text-sm mb-4 line-clamp-3 flex-grow">
                  {project.description}
                </p>
                <Link
                  to="/research"
                  aria-label={`Read research paper: ${project.title}`}
                  className="text-[hsl(221,83%,53%)] hover:text-[hsl(221,83%,45%)] font-semibold inline-flex items-center gap-1 group/link text-sm"
                >
                  Read research paper{" "}
                  <ArrowRight className="w-4 h-4 transition-transform duration-300 group-hover/link:translate-x-1" />
                </Link>
              </div>
            </motion.div>
          ))}
        </div>

        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.3 }}
          viewport={{ once: true }}
          className="mt-16 text-center"
        >
          <Link to="/research">
            <Button
              className="px-8 py-3 rounded-xl bg-gradient-to-r from-[hsl(221,83%,53%)] to-[hsl(270,70%,60%)] text-white border-0 hover:opacity-90 hover:shadow-[0_8px_30px_-6px_hsl(221,83%,53%,0.4)] transition-all duration-300"
            >
              View All Research
              <ArrowRight className="ml-2 w-4 h-4" />
            </Button>
          </Link>
        </motion.div>
      </div>
    </section>
  );
};

export default FeaturedWork;
