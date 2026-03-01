import { motion } from "framer-motion";
import { Brain, FlaskConical, BarChart3, Globe, Microscope, Quote } from "lucide-react";

const fadeUp = {
  initial: { opacity: 0, y: 24 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true },
  transition: { duration: 0.6 },
};

const researchAreas = [
  {
    icon: Globe,
    title: "Synthetic Cultural Agents (SCAs)",
    description:
      "Our flagship research program develops Synthetic Cultural Agents—LLM-based agents designed to simulate members of specific populations.",
    bullets: [
      "Model non-WEIRD populations",
      "Study cultural variation in strategic settings",
      "Conduct controlled simulations before launching costly experiments",
      "Compare AI and human decision-making under identical conditions",
    ],
  },
  {
    icon: Brain,
    title: "LLMs as Economic Agents",
    description:
      "We evaluate language models using economic games and revealed preference frameworks to determine:",
    bullets: [
      "When do LLMs approximate human behavior?",
      "Where do they systematically deviate?",
      "Can multi-agent LLM systems simulate collective dynamics?",
    ],
  },
  {
    icon: Microscope,
    title: "Cultural Alignment & Measurement",
    description:
      "We study how cultural dimensions are represented in language models and how they can be measured or steered using:",
    bullets: [
      "Embeddings and representation learning",
      "Fine-tuning and preference optimization",
      "Activation engineering methods",
    ],
  },
  {
    icon: BarChart3,
    title: "High-Dimensional Econometrics",
    description:
      "We develop methods to integrate text and speech embeddings into formal econometric models, including:",
    bullets: [
      "Structural variable construction from unstructured data",
      "Identification conditions for AI-based estimation",
      "Prediction benchmarking against expert forecasts",
    ],
  },
];

const AboutSection = () => {
  return (
    <>
      {/* Mission */}
      <section className="py-20 md:py-28 bg-background">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-4xl">
          <motion.div {...fadeUp} className="text-center mb-12">
            <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[hsl(221,83%,53%,0.1)] text-[hsl(221,83%,53%)] text-sm font-semibold mb-4 tracking-wide uppercase">
              <FlaskConical className="w-4 h-4" />
              About the Lab
            </span>
          </motion.div>
          <motion.div {...fadeUp} className="space-y-6 text-lg text-muted-foreground leading-relaxed">
            <p>
              Most of what we know about human decision-making comes from a narrow
              slice of the world's population, studied with methods that have
              changed little in decades.
            </p>
            <p>
              The <strong className="text-foreground">EconLLM Lab</strong> integrates pre-trained AI
              models—particularly large language models (LLMs)—into economics
              research to expand both <em>who gets studied</em> and{" "}
              <em>how they are studied</em>.
            </p>
            <p>We build research tools that:</p>
            <ul className="space-y-3 pl-1">
              {[
                "Simulate understudied and underrepresented populations",
                "Model cultural norms and preference heterogeneity",
                "Pilot laboratory and field experiments at lower cost",
                "Integrate text and multimodal data into econometric frameworks",
              ].map((item) => (
                <li key={item} className="flex items-start gap-3">
                  <span className="mt-1.5 h-2 w-2 rounded-full bg-gradient-to-br from-[hsl(221,83%,53%)] to-[hsl(270,70%,60%)] shrink-0" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <p>
              Our collaborators span institutions, countries, and disciplines.
              What unites us is a commitment to{" "}
              <strong className="text-foreground">
                building and empirically testing new research infrastructure
              </strong>
              —not only theorizing about it.
            </p>
          </motion.div>
        </div>
      </section>

      {/* Our Mission */}
      <section className="py-20 md:py-28 bg-muted/40">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-4xl">
          <motion.div {...fadeUp} className="text-center mb-12">
            <span className="inline-block px-4 py-1.5 rounded-full bg-[hsl(270,70%,60%,0.1)] text-[hsl(270,70%,60%)] text-sm font-semibold mb-4 tracking-wide uppercase">
              Our Mission
            </span>
            <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold text-foreground">
              Our Mission
            </h2>
          </motion.div>
          <motion.div {...fadeUp} className="space-y-6 text-lg text-muted-foreground leading-relaxed">
            <p>
              To advance rigorous, AI-integrated economic research by:
            </p>
            <ul className="space-y-3 pl-1">
              {[
                "Expanding representation in behavioral and experimental economics",
                "Developing and validating AI-based agents that simulate heterogeneous populations",
                "Embedding language and multimodal data within formal econometric and theoretical frameworks",
                "Strengthening transparency and reproducibility in computational research",
              ].map((item) => (
                <li key={item} className="flex items-start gap-3">
                  <span className="mt-1.5 h-2 w-2 rounded-full bg-gradient-to-br from-[hsl(270,70%,60%)] to-[hsl(221,83%,53%)] shrink-0" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </motion.div>
        </div>
      </section>

      {/* What We Do */}
      <section className="py-20 md:py-28 bg-muted/40">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div {...fadeUp} className="text-center mb-16">
            <span className="inline-block px-4 py-1.5 rounded-full bg-[hsl(221,83%,53%,0.1)] text-[hsl(221,83%,53%)] text-sm font-semibold mb-4 tracking-wide uppercase">
              What We Do
            </span>
            <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold text-foreground">
              Research Programs
            </h2>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8 max-w-5xl mx-auto">
            {researchAreas.map((area, i) => (
              <motion.div
                key={area.title}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: i * 0.1 }}
                viewport={{ once: true }}
                className="group p-8 rounded-2xl border border-border bg-card hover:border-[hsl(221,83%,53%,0.3)] transition-all duration-500 hover:shadow-[0_8px_40px_hsl(221,83%,53%,0.08)]"
              >
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[hsl(221,83%,53%)] to-[hsl(270,70%,60%)] flex items-center justify-center mb-5 group-hover:scale-110 transition-transform duration-300">
                  <area.icon className="w-6 h-6 text-white" />
                </div>
                <h3 className="text-xl font-bold text-foreground mb-3">
                  {area.title}
                </h3>
                <p className="text-muted-foreground mb-4 leading-relaxed">
                  {area.description}
                </p>
                <ul className="space-y-2">
                  {area.bullets.map((b) => (
                    <li key={b} className="flex items-start gap-2 text-sm text-muted-foreground">
                      <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-[hsl(221,83%,53%)] shrink-0" />
                      {b}
                    </li>
                  ))}
                </ul>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Research Philosophy */}
      <section className="py-20 md:py-28 bg-background">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-3xl text-center">
          <motion.div {...fadeUp}>
            <span className="inline-block px-4 py-1.5 rounded-full bg-[hsl(270,70%,60%,0.1)] text-[hsl(270,70%,60%)] text-sm font-semibold mb-4 tracking-wide uppercase">
              Research Philosophy
            </span>
            <h2 className="text-3xl sm:text-4xl font-bold text-foreground mb-12">
              We build artifacts—not just arguments.
            </h2>
          </motion.div>

          <div className="space-y-10">
            {[
              {
                quote: "What I cannot create, I do not understand.",
                author: "Richard Feynman",
              },
              {
                quote:
                  "The real voyage of discovery consists not in seeking new landscapes, but in having new eyes.",
                author: "Marcel Proust",
              },
            ].map((q, i) => (
              <motion.blockquote
                key={q.author}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: i * 0.15 }}
                viewport={{ once: true }}
                className="relative p-8 rounded-2xl border border-border bg-card"
              >
                <Quote className="w-8 h-8 text-[hsl(221,83%,53%,0.2)] mb-4 mx-auto" />
                <p className="text-xl md:text-2xl font-medium text-foreground italic leading-relaxed mb-4">
                  "{q.quote}"
                </p>
                <cite className="text-muted-foreground not-italic font-medium">
                  — {q.author}
                </cite>
              </motion.blockquote>
            ))}
          </div>
        </div>
      </section>
    </>
  );
};

export default AboutSection;
