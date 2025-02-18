
import { motion } from "framer-motion";
import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ExternalLink, Quote } from "lucide-react";
import ContactSection from "@/components/ContactSection";

type PaperStatus = "e-print" | "peer-reviewed" | "opinion" | "blog";

const Research = () => {
  const [selectedStatus, setSelectedStatus] = useState<PaperStatus | "all">("all");

  const papers = [
    {
      title: "LLMs Model Non-WEIRD Populations: Experiments with Synthetic Cultural Agents",
      description: "Despite its importance, studying economic behavior across diverse, non-WEIRD (Western, Educated, Industrialized, Rich, and Democratic) populations presents significant challenges. We address this issue by introducing a novel methodology that uses Large Language Models (LLMs) to create synthetic cultural agents (SCAs) representing these populations. We subject these SCAs to classic behavioral experiments, including the dictator and ultimatum games. Our results demonstrate substantial cross-cultural variability in experimental behavior. Notably, for populations with available data, SCAs' behaviors qualitatively resemble those of real human subjects. For unstudied populations, our method can generate novel, testable hypotheses about economic behavior. By integrating AI into experimental economics, this approach offers an effective and ethical method to pilot experiments and refine protocols for hard-to-reach populations. Our study provides a new tool for cross-cultural economic studies and demonstrates how LLMs can help experimental behavioral research.",
      authors: ["Monica Capra", "Augusto Gonzalez-Bonorino", "Emilio Pantoja"],
      paper_url: "https://papers.ssrn.com/sol3/papers.cfm?abstract_id=5082714",
      status: "e-print" as PaperStatus
    }
  ];

  const statuses: { value: PaperStatus | "all"; label: string }[] = [
    { value: "all", label: "All" },
    { value: "e-print", label: "E-print" },
    { value: "peer-reviewed", label: "Peer Reviewed" },
    { value: "opinion", label: "Opinion" },
    { value: "blog", label: "Blog" }
  ];

  const filteredPapers = papers.filter(
    paper => selectedStatus === "all" || paper.status === selectedStatus
  );

  return (
    <div className="min-h-screen py-16">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="max-w-3xl mx-auto text-center mb-12"
        >
          <h1 className="text-4xl font-bold text-primary mb-4">Research</h1>
          <p className="text-lg text-secondary mb-8">
            Discover our ongoing and completed research projects
          </p>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6, delay: 0.3 }}
            className="relative p-6 my-8 bg-muted rounded-lg"
          >
            <Quote className="absolute text-primary/10 w-12 h-12 -top-2 -left-2" />
            <blockquote className="relative z-10">
              <p className="text-lg italic font-serif text-secondary">
                "Research is seeing what everybody else has seen and thinking what nobody else has thought."
              </p>
              <footer className="mt-2 text-sm text-muted-foreground">
                - Albert Szent-Györgyi
              </footer>
            </blockquote>
          </motion.div>

          <div className="flex flex-wrap justify-center gap-2 mb-8">
            {statuses.map((status) => (
              <Button
                key={status.value}
                variant={selectedStatus === status.value ? "default" : "outline"}
                onClick={() => setSelectedStatus(status.value)}
                className="transition-all"
              >
                {status.label}
              </Button>
            ))}
          </div>
        </motion.div>

        <div className="grid gap-8 max-w-4xl mx-auto">
          {filteredPapers.map((paper, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: index * 0.1 }}
            >
              <Card className="hover:shadow-lg transition-shadow">
                <CardContent className="pt-6">
                  <div className="flex justify-between items-start gap-4">
                    <div>
                      <div className="flex items-center gap-2 mb-2">
                        <h3 className="text-xl font-semibold">{paper.title}</h3>
                        <Badge variant="secondary" className="capitalize">
                          {paper.status}
                        </Badge>
                      </div>
                      <p className="text-sm text-muted-foreground mb-4">
                        {paper.authors.join(", ")}
                      </p>
                      <p className="text-secondary mb-4">{paper.description}</p>
                      <Button
                        variant="outline"
                        size="sm"
                        className="gap-2"
                        asChild
                      >
                        <a
                          href={paper.paper_url}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          Read Paper <ExternalLink className="h-4 w-4" />
                        </a>
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>

        <ContactSection />
      </div>
    </div>
  );
};

export default Research;
