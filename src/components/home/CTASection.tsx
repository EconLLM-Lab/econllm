import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { ArrowRight, Users } from "lucide-react";

const CTASection = () => {
  return (
    <section className="py-24 md:py-32 relative overflow-hidden">
      {/* Dark gradient background */}
      <div className="absolute inset-0 bg-gradient-to-br from-[hsl(222,47%,11%)] via-[hsl(221,83%,15%)] to-[hsl(270,50%,18%)]" />

      {/* Glow effects */}
      <motion.div
        className="absolute w-[400px] h-[400px] rounded-full blur-[120px] bg-[hsl(221,83%,53%)] opacity-[0.15] -bottom-32 -right-32"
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
          initial={{ opacity: 0, y: 25 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          viewport={{ once: true }}
          className="max-w-3xl mx-auto text-center"
        >
          <motion.div
            initial={{ scale: 0 }}
            whileInView={{ scale: 1 }}
            transition={{ type: "spring", bounce: 0.5, delay: 0.2 }}
            viewport={{ once: true }}
            className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[hsl(221,83%,53%)] to-[hsl(270,70%,60%)] flex items-center justify-center mx-auto mb-8"
          >
            <Users className="w-8 h-8 text-white" />
          </motion.div>

          <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold text-white mb-5 font-heading">
            Join the Future of
            <br />
            <span className="bg-gradient-to-r from-[hsl(200,80%,60%)] to-[hsl(270,70%,65%)] bg-clip-text text-transparent">
              Economic Research
            </span>
          </h2>
          <p className="text-white/60 text-lg mb-10 max-w-xl mx-auto">
            Connect with our team, explore collaboration opportunities, and stay updated on breakthroughs at the intersection of AI and economics.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              to="/team"
              className="group inline-flex items-center justify-center px-8 py-4 text-base font-semibold rounded-xl text-white bg-gradient-to-r from-[hsl(221,83%,53%)] to-[hsl(270,70%,60%)] hover:shadow-[0_0_40px_hsl(221,83%,53%,0.4)] transition-all duration-300 transform hover:scale-105"
            >
              Meet Our Team
              <ArrowRight className="ml-2 h-5 w-5 transition-transform duration-300 group-hover:translate-x-1" />
            </Link>
            <Link
              to="/workshops"
              className="inline-flex items-center justify-center px-8 py-4 text-base font-semibold rounded-xl text-white border border-white/20 bg-white/5 backdrop-blur-sm hover:bg-white/15 transition-all duration-300"
            >
              Browse Workshops
            </Link>
          </div>
        </motion.div>
      </div>
    </section>
  );
};

export default CTASection;
