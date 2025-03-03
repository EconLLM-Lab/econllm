
import { motion } from "framer-motion";
import { GithubIcon, Mail, MapPin, University } from "lucide-react";
import { Button } from "./ui/button";

const ContactSection = () => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, delay: 0.2 }}
      className="max-w-3xl mx-auto bg-muted rounded-lg p-6 mt-12"
    >
      <h2 className="text-2xl font-semibold text-blue-600 mb-6 text-center">Contact Us</h2>
      <div className="grid md:grid-cols-2 gap-6">
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-secondary">
            <MapPin className="h-4 w-4" />
            <p className="text-sm">Claremont, CA 91711, USA</p>
          </div>
          <div className="flex items-center gap-2 text-secondary">
            <Mail className="h-4 w-4" />
            <a href="mailto:econllmlabcgu@gmail.com" className="text-sm hover:text-blue-500 transition-colors">
              econllmlabcgu@gmail.com
            </a>
          </div>
          <div className="flex items-center gap-2 text-secondary">
            <GithubIcon className="h-4 w-4" />
            <a 
              href="https://github.com/Bonorinoa/EconLLM_Lab"
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm hover:text-blue-500 transition-colors"
            >
              GitHub Repository
            </a>
          </div>
          <p className="text-xs text-muted-foreground">
            Our work is licensed under the MIT License
          </p>
        </div>
        <div className="h-48 rounded-lg overflow-hidden shadow-md relative bg-muted-foreground/5 flex flex-col items-center justify-center">
          <div className="flex flex-col items-center justify-center text-center">
            <University className="h-10 w-10 text-blue-500 mb-2" />
            <h3 className="text-sm font-medium">Claremont Graduate University</h3>
            <p className="text-xs text-muted-foreground mt-1">
              150 E 10th St, Claremont, CA 91711
            </p>
            <Button 
              size="sm" 
              className="mt-3"
              onClick={() => window.open("https://maps.google.com/?q=Claremont+Graduate+University+CA+91711", "_blank")}
            >
              View on Google Maps
            </Button>
          </div>
        </div>
      </div>
    </motion.div>
  );
};

export default ContactSection;
