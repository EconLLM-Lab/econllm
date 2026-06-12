import { motion } from "framer-motion";
import { Mail, MapPin, GithubIcon, University, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { GlassCard } from "@/components/ui/glass-card";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { usePageTitle } from "@/hooks/usePageTitle";

const Contact = () => {
  usePageTitle("Contact");
  const { toast } = useToast();
  const [formData, setFormData] = useState({ name: "", email: "", message: "" });
  const [sending, setSending] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.email.trim() || !formData.message.trim()) {
      toast({ title: "Please fill in all fields", variant: "destructive" });
      return;
    }
    setSending(true);
    // Open mailto as fallback
    const subject = encodeURIComponent(`Contact from ${formData.name}`);
    const body = encodeURIComponent(`Name: ${formData.name}\nEmail: ${formData.email}\n\n${formData.message}`);
    window.open(`mailto:econllmlabcgu@gmail.com?subject=${subject}&body=${body}`);
    setSending(false);
    toast({ title: "Email client opened!", description: "Send the email from your mail app." });
    setFormData({ name: "", email: "", message: "" });
  };

  return (
    <div className="min-h-screen overflow-hidden">
      {/* Dark Hero */}
      <section className="relative pt-32 pb-20 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-[hsl(222,47%,11%)] via-[hsl(221,83%,15%)] to-[hsl(270,50%,20%)]" />
        <motion.div
          className="absolute w-[500px] h-[500px] rounded-full blur-[120px] bg-[hsl(221,83%,53%)] opacity-20 -top-32 -left-32"
          animate={{ x: [0, 40, 0], y: [0, 60, 0] }}
          transition={{ duration: 15, repeat: Infinity, ease: "easeInOut" }}
        />
        <motion.div
          className="absolute w-[400px] h-[400px] rounded-full blur-[100px] bg-[hsl(270,70%,60%)] opacity-[0.15] top-1/3 right-0"
          animate={{ x: [0, -50, 0], y: [0, 30, 0] }}
          transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
        />
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="max-w-3xl mx-auto text-center"
          >
            <motion.span
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.4, delay: 0.1 }}
              className="inline-block px-4 py-1.5 mb-6 text-sm font-medium rounded-full border border-white/15 bg-white/10 backdrop-blur-md text-white/90"
            >
              Get in Touch
            </motion.span>
            <h1 className="text-4xl sm:text-5xl font-bold mb-6">
              <span className="bg-gradient-to-r from-[hsl(200,80%,60%)] via-[hsl(221,83%,65%)] to-[hsl(270,70%,65%)] bg-clip-text text-transparent">
                Contact Us
              </span>
            </h1>
            <p className="text-lg text-white/70 leading-relaxed max-w-2xl mx-auto">
              Interested in collaborating or joining the lab? We'd love to hear from you.
            </p>
          </motion.div>
        </div>
      </section>

      {/* Content */}
      <section className="py-20">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-2 gap-10 max-w-4xl mx-auto">
            {/* Contact Form */}
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              whileInView={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5 }}
              viewport={{ once: true }}
            >
              <GlassCard className="p-8">
                <h2 className="text-2xl font-semibold text-foreground mb-6">Send a Message</h2>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div>
                    <Input
                      placeholder="Your Name"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      maxLength={100}
                    />
                  </div>
                  <div>
                    <Input
                      type="email"
                      placeholder="Your Email"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      maxLength={255}
                    />
                  </div>
                  <div>
                    <Textarea
                      placeholder="Your Message"
                      value={formData.message}
                      onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                      rows={5}
                      maxLength={1000}
                    />
                  </div>
                  <Button
                    type="submit"
                    disabled={sending}
                    className="w-full bg-gradient-to-r from-primary to-purple text-white border-0 hover:opacity-90"
                  >
                    <Send className="w-4 h-4 mr-2" />
                    Send Message
                  </Button>
                </form>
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
                <h2 className="text-2xl font-semibold text-foreground mb-6">Contact Info</h2>
                <div className="space-y-4">
                  <div className="flex items-center gap-3 text-foreground/70">
                    <MapPin className="h-5 w-5 text-primary shrink-0" />
                    <p>Claremont, CA 91711, USA</p>
                  </div>
                  <div className="flex items-center gap-3 text-foreground/70">
                    <Mail className="h-5 w-5 text-primary shrink-0" />
                    <a href="mailto:econllmlabcgu@gmail.com" className="hover:text-primary transition-colors">
                      econllmlabcgu@gmail.com
                    </a>
                  </div>
                  <div className="flex items-center gap-3 text-foreground/70">
                    <GithubIcon className="h-5 w-5 text-primary shrink-0" />
                    <a href="https://github.com/orgs/EconLLM-Lab/repositories" target="_blank" rel="noopener noreferrer" className="hover:text-primary transition-colors">
                      GitHub Repository
                    </a>
                  </div>
                </div>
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
