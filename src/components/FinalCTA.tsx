import { motion, useInView } from "framer-motion";
import { useRef, useState } from "react";
import { ArrowRight, Download, Send, MapPin, Phone, Mail, CheckCircle, MessageCircle } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

const FinalCTA = () => {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-100px" });
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({ name: "", email: "", phone: "", city: "", message: "" });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const trimmed = {
        name: formData.name.trim(),
        email: formData.email.trim(),
        phone: formData.phone.trim() || null,
        city: formData.city.trim() || null,
        message: formData.message.trim() || null,
      };
      // Save to database
      // Save to database
      const { error } = await supabase.from("contact_inquiries").insert(trimmed);
      if (error) throw error;
      // Send email notification (fire and forget)
      supabase.functions.invoke("send-contact-email", { body: trimmed }).catch(console.error);
      // Send to Formspree (fire and forget)
      fetch("https://formspree.io/f/xbdzdvaj", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(trimmed),
      }).catch(console.error);
      setSubmitted(true);
      toast.success("Request sent! Our team will contact you shortly.");
    } catch (err: any) {
      toast.error(err.message || "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section id="contact" className="py-24 relative overflow-hidden" ref={ref}>
      <div className="absolute top-0 left-1/4 w-[500px] h-[500px] bg-primary/5 rounded-full blur-[150px]" />
      <div className="absolute bottom-0 right-1/4 w-[400px] h-[400px] bg-solar-gold/5 rounded-full blur-[120px]" />

      <div className="container mx-auto px-4 md:px-8 relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6 }}
          className="text-center mb-16"
        >
          <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold text-foreground">
            Ready to <span className="text-gradient-solar">Own Your Energy?</span>
          </h2>
           <p className="text-muted-foreground text-lg max-w-2xl mx-auto mt-4">
             Your one-stop solution for solar installation, maintenance, and consultation — free planning included
           </p>
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center mt-8">
            <a
              href="#quote-form"
              className="group bg-gradient-solar text-primary-foreground px-8 py-4 rounded-xl font-semibold text-lg flex items-center justify-center gap-2 transition-all hover:shadow-[0_0_40px_-5px_hsl(166_100%_70%/0.5)] hover:scale-[1.02]"
            >
              Schedule Free Consultation <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </a>
            <button className="border border-border text-foreground px-8 py-4 rounded-xl font-semibold text-lg flex items-center justify-center gap-2 hover:bg-secondary hover:border-primary/20 transition-all">
              <Download className="w-5 h-5 text-primary" /> Download Ceesol
            </button>
          </div>
        </motion.div>

        <motion.div
          id="quote-form"
          initial={{ opacity: 0, y: 30 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6, delay: 0.3 }}
          className="max-w-4xl mx-auto"
        >
          <div className="grid md:grid-cols-5 gap-6">
            {/* Info column */}
            <div className="md:col-span-2 bg-card border border-border rounded-2xl p-6 space-y-6">
              <h3 className="font-display text-xl font-bold text-foreground">Get in Touch</h3>
              <div className="space-y-4">
                <div className="flex items-start gap-3">
                  <MapPin className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                  <div>
                     <p className="text-sm font-medium text-foreground">CeeJay Solar Office</p>
                     <p className="text-xs text-muted-foreground">6 Ahmed Tijani Street, Ahmaddiya, Lagos State</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Phone className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                  <div>
                    <a href="tel:+2349050471379" className="text-sm font-medium text-foreground hover:text-primary transition-colors">
                      +234 905 047 1379
                    </a>
                    <p className="text-xs text-muted-foreground">Mon-Sat, 8am - 6pm</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Mail className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                  <div>
                     <a href="mailto:ceejaysolar@gmail.com" className="text-sm font-medium text-foreground hover:text-primary transition-colors">
                       ceejaysolar@gmail.com
                     </a>
                     <p className="text-xs text-muted-foreground">We respond within 24hrs</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <MessageCircle className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                  <div>
                    <a
                      href="https://wa.me/2349166354417"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm font-medium text-foreground hover:text-primary transition-colors"
                    >
                      WhatsApp Us
                    </a>
                    <p className="text-xs text-muted-foreground">Quick responses on WhatsApp</p>
                  </div>
                </div>
              </div>
              <div className="pt-4 border-t border-border">
                <p className="text-xs text-muted-foreground">
                  Engineer: <span className="text-foreground font-medium">Engr Asaolu Emmanuel</span>
                </p>
                <p className="text-xs text-muted-foreground mt-1">Company: <span className="text-foreground font-medium">CeeJay Solar</span></p>
              </div>
            </div>

            {/* Form */}
            <div className="md:col-span-3 bg-card border border-border rounded-2xl p-6">
              {submitted ? (
                <div className="flex flex-col items-center justify-center h-full py-12 text-center">
                  <CheckCircle className="w-16 h-16 text-primary mb-4" />
                  <h3 className="font-display text-xl font-bold text-foreground mb-2">Request Sent!</h3>
                  <p className="text-muted-foreground max-w-xs">
                    Our engineer will review your requirements and contact you within 24 hours for a free assessment.
                  </p>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                  <h3 className="font-display text-xl font-bold text-foreground mb-2">Request Free Planning & Consultation</h3>
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs text-muted-foreground mb-1 block">Full Name</label>
                      <input
                        required
                        maxLength={100}
                        value={formData.name}
                        onChange={e => setFormData({ ...formData, name: e.target.value })}
                        className="w-full bg-secondary border border-border rounded-lg px-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/50"
                        placeholder="Your full name"
                      />
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground mb-1 block">Email</label>
                      <input
                        required
                        type="email"
                        maxLength={255}
                        value={formData.email}
                        onChange={e => setFormData({ ...formData, email: e.target.value })}
                        className="w-full bg-secondary border border-border rounded-lg px-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/50"
                        placeholder="you@example.com"
                      />
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground mb-1 block">Phone</label>
                      <input
                        maxLength={20}
                        value={formData.phone}
                        onChange={e => setFormData({ ...formData, phone: e.target.value })}
                        className="w-full bg-secondary border border-border rounded-lg px-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/50"
                        placeholder="+234..."
                      />
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground mb-1 block">City / State</label>
                      <input
                        maxLength={100}
                        value={formData.city}
                        onChange={e => setFormData({ ...formData, city: e.target.value })}
                        className="w-full bg-secondary border border-border rounded-lg px-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/50"
                        placeholder="Lagos, Nigeria"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="text-xs text-muted-foreground mb-1 block">Message (optional)</label>
                    <textarea
                      rows={3}
                      maxLength={1000}
                      value={formData.message}
                      onChange={e => setFormData({ ...formData, message: e.target.value })}
                      className="w-full bg-secondary border border-border rounded-lg px-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/50 resize-none"
                      placeholder="Tell us about your energy needs..."
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full bg-gradient-solar text-primary-foreground py-3 rounded-xl font-semibold flex items-center justify-center gap-2 hover:shadow-[0_0_30px_-5px_hsl(var(--primary)/0.4)] transition-all disabled:opacity-50"
                  >
                    {loading ? (
                      <div className="w-5 h-5 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin" />
                    ) : (
                      <><Send className="w-4 h-4" /> Submit Request</>
                    )}
                  </button>
                </form>
              )}
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
};

export default FinalCTA;
