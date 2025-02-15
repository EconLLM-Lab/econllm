
import { motion } from "framer-motion";
import { GithubIcon, Mail, MapPin } from "lucide-react";

const ContactSection = () => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, delay: 0.2 }}
      className="max-w-3xl mx-auto bg-muted rounded-lg p-6 mt-12"
    >
      <h2 className="text-2xl font-semibold text-primary mb-6 text-center">Contact Us</h2>
      <div className="grid md:grid-cols-2 gap-6">
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-secondary">
            <MapPin className="h-4 w-4" />
            <p className="text-sm">1234 Research Avenue, Claremont, CA 91711</p>
          </div>
          <div className="flex items-center gap-2 text-secondary">
            <Mail className="h-4 w-4" />
            <a href="mailto:contact@econllm-lab.com" className="text-sm hover:text-primary transition-colors">
              contact@econllm-lab.com
            </a>
          </div>
          <div className="flex items-center gap-2 text-secondary">
            <GithubIcon className="h-4 w-4" />
            <a 
              href="https://github.com/Bonorinoa/EconLLM_Lab"
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm hover:text-primary transition-colors"
            >
              GitHub Repository
            </a>
          </div>
          <p className="text-xs text-muted-foreground">
            Our work is licensed under the MIT License
          </p>
        </div>
        <div className="bg-gray-200 rounded-lg h-32 flex items-center justify-center">
          <p className="text-sm text-gray-500">Map Widget Placeholder</p>
        </div>
      </div>
    </motion.div>
  );
};

export default ContactSection;
