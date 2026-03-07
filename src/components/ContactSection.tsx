import { motion } from "framer-motion";
import { GithubIcon, Mail, MapPin, University } from "lucide-react";
import { Button } from "./ui/button";
import { GlassCard } from "./ui/glass-card";

const ContactSection = () => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, delay: 0.2 }}
      className="max-w-3xl mx-auto mt-12 mb-8 px-4"
    >
      <GlassCard variant="prominent" className="p-6">
        <h2 className="text-2xl font-semibold gradient-text mb-6 text-center">Contact Us</h2>
        <div className="grid md:grid-cols-2 gap-6">
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-foreground/70">
              <MapPin className="h-4 w-4 text-primary" />
              <p className="text-sm">Claremont, CA 91711, USA</p>
            </div>
            <div className="flex items-center gap-2 text-foreground/70">
              <Mail className="h-4 w-4 text-primary" />
              <a href="mailto:econllmlabcgu@gmail.com" className="text-sm hover:text-primary transition-colors">
                econllmlabcgu@gmail.com
              </a>
            </div>
            <div className="flex items-center gap-2 text-foreground/70">
              <GithubIcon className="h-4 w-4 text-primary" />
              <a 
                href="https://github.com/orgs/EconLLM-Lab/repositories"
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
          <div className="h-48 rounded-lg overflow-hidden relative glass-subtle flex flex-col items-center justify-center">
            <div className="flex flex-col items-center justify-center text-center p-4">
              <University className="h-10 w-10 text-primary mb-2" />
              <h3 className="text-sm font-medium text-foreground">Claremont Graduate University</h3>
              <p className="text-xs text-muted-foreground mt-1">
                150 E 10th St, Claremont, CA 91711
              </p>
              <Button 
                size="sm" 
                className="mt-3 bg-primary hover:bg-primary/90"
                onClick={() => window.open("https://maps.google.com/?q=Claremont+Graduate+University+CA+91711", "_blank")}
              >
                View on Google Maps
              </Button>
            </div>
          </div>
        </div>
      </GlassCard>
    </motion.div>
  );
};

export default ContactSection;
