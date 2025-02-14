
import { motion } from "framer-motion";

const Research = () => {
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
          <p className="text-lg text-secondary">
            Discover our ongoing and completed research projects
          </p>
        </motion.div>

        <div className="grid gap-8">
          {/* Research project cards will go here */}
        </div>
      </div>
    </div>
  );
};

export default Research;
