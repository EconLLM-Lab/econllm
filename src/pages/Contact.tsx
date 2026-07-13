import { motion, useReducedMotion } from "framer-motion";
import { Mail, MapPin, GithubIcon, University, Copy, Check, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { GlassCard } from "@/components/ui/glass-card";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { Seo } from "@/components/Seo";

const LAB_EMAIL = "econllmlabcgu@gmail.com";

const Contact = () => {
  const { toast } = useToast();
  const reduceMotion = useReducedMotion();
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(LAB_EMAIL);
      setCopied(true);
      toast({ title: "Email copied", description: `${LAB_EMAIL} is on your clipboard.` });
      setTimeout(() => setCopied(false), 2200);
    } catch {
      toast({
        title: "Couldn't copy automatically",
        description: `Please copy manually: ${LAB_EMAIL}`,
        variant: "destructive",
      });
    }
  };

  const mailtoHref = `mailto:${LAB_EMAIL}?subject=${encodeURIComponent(
    "Hello from the EconLLM Lab website"
  )}`;

  const orbAnim = reduceMotion ? undefined : { x: [0, 40, 0], y: [0, 60, 0] };

  return (
    <div className="min-h-screen overflow-hidden">
      <Seo
        title="Contact"
        description="Get in touch with EconLLM Lab about research collaboration, joining the lab, or attending an upcoming workshop. We typically respond within a few business days."
        path="/contact"
        jsonLd={{
          "@context": "https://schema.org",
          "@type": "ContactPage",
          name: "Contact EconLLM Lab",
          url: "https://econllm-lab.com/contact",
        }}
      />
      {/* Dark Hero */}
      <section className="relative pt-32 pb-20 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-[hsl(222,47%,11%)] via-[hsl(221,83%,15%)] to-[hsl(270,50%,20%)]" />
        <motion.div
          className="absolute w-[500px] h-[500px] rounded-full blur-[120px] bg-[hsl(221,83%,53%)] opacity-20 -top-32 -left-32"
          animate={orbAnim}
          transition={{ duration: 15, repeat: Infinity, ease: "easeInOut" }}
        />
        <motion.div
          className="absolute w-[400px] h-[400px] rounded-full blur-[100px] bg-[hsl(270,70%,60%)] opacity-[0.15] top-1/3 right-0"
          animate={reduceMotion ? undefined : { x: [0, -50, 0], y: [0, 30, 0] }}
          transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
        />
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="max-w-3xl mx-auto text-center"
          >
            <span className="inline-block px-4 py-1.5 mb-6 text-sm font-medium rounded-full border border-white/15 bg-white/10 backdrop-blur-md text-white/90">
              Get in Touch
            </span>
            <h1 className="text-4xl sm:text-5xl font-bold mb-6 font-heading">
              <span className="bg-gradient-to-r from-[hsl(200,80%,60%)] via-[hsl(221,83%,65%)] to-[hsl(270,70%,65%)] bg-clip-text text-transparent">
                Contact Us
              </span>
            </h1>
            <p className="text-lg text-white/70 leading-relaxed max-w-2xl mx-auto">
              Interested in collaborating, attending a workshop, or joining the lab? Reach out over email — we typically respond within a few business days.
            </p>
          </motion.div>
        </div>
      </section>

      {/* Content */}
      <section className="py-20 liquid-gradient">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-2 gap-10 max-w-4xl mx-auto">
            {/* Email card */}
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              whileInView={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5 }}
              viewport={{ once: true }}
            >
              <GlassCard className="p-8 h-full flex flex-col">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary to-purple flex items-center justify-center mb-5">
                  <Mail className="w-6 h-6 text-white" />
                </div>
                <h2 className="text-2xl font-semibold text-foreground mb-2">Email the Lab</h2>
                <p className="text-sm text-muted-foreground mb-6">
                  The fastest way to reach us. Click below to open your mail app with a fresh draft, or copy the address to send from anywhere.
                </p>

                <div className="rounded-lg border border-border/60 bg-background/50 px-4 py-3 mb-5 font-mono text-sm text-foreground break-all">
                  {LAB_EMAIL}
                </div>

                <div className="flex flex-col sm:flex-row gap-3 mt-auto">
                  <Button
                    asChild
                    className="flex-1 bg-gradient-to-r from-primary to-purple text-white border-0 hover:opacity-90"
                  >
                    <a href={mailtoHref}>
                      <Mail className="w-4 h-4 mr-2" />
                      Open in mail app
                      <ArrowRight className="w-4 h-4 ml-2" />
                    </a>
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleCopy}
                    className="flex-1"
                  >
                    {copied ? (
                      <><Check className="w-4 h-4 mr-2" /> Copied</>
                    ) : (
                      <><Copy className="w-4 h-4 mr-2" /> Copy address</>
                    )}
                  </Button>
                </div>

                <p className="text-xs text-muted-foreground mt-6 pt-6 border-t border-border/50">
                  A richer contact form is on the way. For now, email keeps the conversation in one place.
                </p>
              </GlassCard>
            </motion.div>

            {/* Contact Info */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              whileInView={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5, delay: 0.1 }}
              viewport={{ once: true }}
              className="space-y-6"
            >
              <GlassCard className="p-8">
                <h2 className="text-2xl font-semibold text-foreground mb-6">Elsewhere</h2>
                <div className="space-y-4">
                  <div className="flex items-start gap-3 text-foreground/80">
                    <MapPin className="h-5 w-5 text-primary shrink-0 mt-0.5" />
                    <div>
                      <p className="font-medium text-foreground">Claremont, CA</p>
                      <p className="text-sm text-muted-foreground">United States</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3 text-foreground/80">
                    <GithubIcon className="h-5 w-5 text-primary shrink-0 mt-0.5" />
                    <a
                      href="https://github.com/orgs/EconLLM-Lab/repositories"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:text-primary transition-colors"
                    >
                      github.com/EconLLM-Lab
                    </a>
                  </div>
                </div>
                <p className="text-xs text-muted-foreground mt-6 pt-6 border-t border-border/50">
                  Our work is released under the MIT License.
                </p>
              </GlassCard>

              <GlassCard className="p-8">
                <div className="flex flex-col items-center text-center">
                  <University className="h-10 w-10 text-primary mb-3" />
                  <h3 className="font-medium text-foreground">Claremont Graduate University</h3>
                  <p className="text-sm text-muted-foreground mt-1">150 E 10th St, Claremont, CA 91711</p>
                  <Button
                    size="sm"
                    variant="outline"
                    className="mt-4"
                    onClick={() => window.open("https://maps.google.com/?q=Claremont+Graduate+University+CA+91711", "_blank")}
                  >
                    View on Google Maps
                  </Button>
                </div>
              </GlassCard>
            </motion.div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Contact;
