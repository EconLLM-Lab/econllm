import { motion } from "framer-motion";
import { Brain, FlaskConical, Target } from "lucide-react";

const pillars = [
  {
    icon: FlaskConical,
    title: "Pilot Experiments Cheaply",
    description: "Use LLMs to simulate expensive economic experiments at a fraction of the cost, iterating rapidly before deploying with real participants.",
  },
  {
    icon: Brain,
    title: "Extend Agent-Based Modeling",
    description: "Create sophisticated AI agents that exhibit nuanced economic behavior, enabling richer simulations and more realistic market models.",
  },
  {
    icon: Target,
    title: "Evaluate LLMs with Game Theory",
    description: "Apply rigorous game-theoretic methodology as a novel framework for testing LLM capabilities, rationality, and strategic reasoning.",
  },
];

const MissionSection = () => {
  return (
    <section className="py-24 bg-background relative">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <span className="inline-block px-4 py-1.5 rounded-full bg-[hsl(221,83%,53%,0.1)] text-[hsl(221,83%,53%)] text-sm font-semibold mb-4 tracking-wide uppercase">
            What We Do
          </span>
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold text-foreground mb-5">
            Three Pillars of Our Research
          </h2>
          <p className="max-w-2xl mx-auto text-muted-foreground text-lg">
            Through economic games and experiments, we elucidate the transformative potential of LLM technology for economics.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8">
          {pillars.map((pillar, i) => (
            <motion.div
              key={pillar.title}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: i * 0.15 }}
              viewport={{ once: true }}
              className="group relative p-8 rounded-2xl border border-border bg-card hover:border-[hsl(221,83%,53%,0.3)] transition-all duration-500 hover:shadow-[0_8px_40px_hsl(221,83%,53%,0.1)]"
            >
              <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-[hsl(221,83%,53%)] to-[hsl(270,70%,60%)] flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-300">
                <pillar.icon className="w-7 h-7 text-white" />
              </div>
              <h3 className="text-xl font-bold text-foreground mb-3">{pillar.title}</h3>
              <p className="text-muted-foreground leading-relaxed">{pillar.description}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default MissionSection;
