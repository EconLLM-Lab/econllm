
import { useState } from "react";
import { motion } from "framer-motion";
import ContactSection from "@/components/ContactSection";

const Workshops = () => {
  return (
    <div className="min-h-screen py-16">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="max-w-3xl mx-auto text-center mb-12"
        >
          <h1 className="text-4xl font-bold text-primary mb-4">Workshops</h1>
          <p className="text-lg text-secondary">
            Explore our collection of workshops and educational content
          </p>
        </motion.div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {/* Workshop cards will go here */}
        </div>

        <ContactSection />
      </div>
    </div>
  );
};

export default Workshops;
