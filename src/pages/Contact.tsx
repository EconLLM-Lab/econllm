import { motion, useReducedMotion } from "framer-motion";
import { Mail, MapPin, GithubIcon, University, Send, Loader2, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { GlassCard } from "@/components/ui/glass-card";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { Seo } from "@/components/Seo";
import { supabase } from "@/integrations/supabase/client";
import { z } from "zod";

const contactSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(100, "Name must be under 100 characters"),
  email: z.string().trim().email("Please enter a valid email").max(255, "Email must be under 255 characters"),
  message: z.string().trim().min(10, "Please write at least 10 characters").max(5000, "Message must be under 5000 characters"),
});

const Contact = () => {
  // Seo rendered inline below
  const { toast } = useToast();
  const reduceMotion = useReducedMotion();
  const [formData, setFormData] = useState({ name: "", email: "", message: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});

    const parsed = contactSchema.safeParse(formData);
    if (!parsed.success) {
      const fieldErrors: Record<string, string> = {};
      parsed.error.issues.forEach((i) => {
        if (i.path[0]) fieldErrors[i.path[0] as string] = i.message;
      });
      setErrors(fieldErrors);
      return;
    }

    setSending(true);
    const { error } = await supabase.from("contact_submissions").insert({
      name: parsed.data.name,
      email: parsed.data.email,
      message: parsed.data.message,
    });
    setSending(false);

    if (error) {
      toast({
        title: "Couldn't send your message",
        description: "Please try again in a moment, or email us directly.",
        variant: "destructive",
      });
      return;
    }

    setSent(true);
    setFormData({ name: "", email: "", message: "" });
    toast({
      title: "Message received",
      description: "Thanks — we'll be in touch soon.",
    });
  };

  const msgChars = formData.message.length;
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
              Interested in collaborating, attending a workshop, or joining the lab? We'd love to hear from you. We typically respond within a few business days.
            </p>
          </motion.div>
        </div>
      </section>

      {/* Content */}
      <section className="py-20 liquid-gradient">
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
                <h2 className="text-2xl font-semibold text-foreground mb-2">Send a Message</h2>
                <p className="text-sm text-muted-foreground mb-6">
                  Your message is delivered straight to the lab's inbox.
                </p>

                {sent ? (
                  <div className="flex flex-col items-center text-center py-10">
                    <CheckCircle2 className="w-12 h-12 text-emerald-500 mb-4" />
                    <h3 className="text-lg font-semibold text-foreground mb-2">Message received</h3>
                    <p className="text-sm text-muted-foreground mb-6">
                      Thank you — a member of the lab will get back to you soon.
                    </p>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setSent(false)}
                    >
                      Send another
                    </Button>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                    <div>
                      <Input
                        placeholder="Your name"
                        aria-label="Your name"
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        maxLength={100}
                        aria-invalid={!!errors.name}
                        aria-describedby={errors.name ? "name-error" : undefined}
                      />
                      {errors.name && (
                        <p id="name-error" className="text-xs text-destructive mt-1.5">{errors.name}</p>
                      )}
                    </div>
                    <div>
                      <Input
                        type="email"
                        placeholder="Your email"
                        aria-label="Your email address"
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        maxLength={255}
                        aria-invalid={!!errors.email}
                        aria-describedby={errors.email ? "email-error" : undefined}
                      />
                      {errors.email && (
                        <p id="email-error" className="text-xs text-destructive mt-1.5">{errors.email}</p>
                      )}
                    </div>
                    <div>
                      <Textarea
                        placeholder="Tell us a bit about what you're working on, or what you'd like to ask…"
                        aria-label="Your message"
                        value={formData.message}
                        onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                        rows={6}
                        maxLength={5000}
                        aria-invalid={!!errors.message}
                        aria-describedby={errors.message ? "message-error" : "message-count"}
                      />
                      <div className="flex justify-between mt-1.5">
                        {errors.message ? (
                          <p id="message-error" className="text-xs text-destructive">{errors.message}</p>
                        ) : <span />}
                        <p id="message-count" className="text-xs text-muted-foreground">
                          {msgChars} / 5000
                        </p>
                      </div>
                    </div>
                    <Button
                      type="submit"
                      disabled={sending}
                      className="w-full bg-gradient-to-r from-primary to-purple text-white border-0 hover:opacity-90"
                    >
                      {sending ? (
                        <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Sending…</>
                      ) : (
                        <><Send className="w-4 h-4 mr-2" /> Send message</>
                      )}
                    </Button>
                  </form>
                )}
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
                <h2 className="text-2xl font-semibold text-foreground mb-6">Reach Us Directly</h2>
                <div className="space-y-4">
                  <div className="flex items-start gap-3 text-foreground/80">
                    <MapPin className="h-5 w-5 text-primary shrink-0 mt-0.5" />
                    <div>
                      <p className="font-medium text-foreground">Claremont, CA</p>
                      <p className="text-sm text-muted-foreground">United States</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3 text-foreground/80">
                    <Mail className="h-5 w-5 text-primary shrink-0 mt-0.5" />
                    <a href="mailto:econllmlabcgu@gmail.com" className="hover:text-primary transition-colors break-all">
                      econllmlabcgu@gmail.com
                    </a>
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
