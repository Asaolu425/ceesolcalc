import { motion, useInView } from "framer-motion";
import { useRef } from "react";
import { Star } from "lucide-react";

const testimonials = [
  {
    name: "Adebayo Okonkwo",
    role: "Homeowner, Lagos",
    quote: "CeeJay Solar transformed our home. The Ceesol app shows exactly how much we're saving — it's like having a power plant engineer in my pocket. We cut our generator costs by 80%!",
    stars: 5,
    avatar: "AO",
  },
  {
    name: "Chidinma Nwosu",
    role: "Business Owner, Abuja",
    quote: "Installation was seamless — done in one day. The real magic is the Ceesol app. I monitor all three of my properties from one dashboard. The AI tips alone saved us an extra ₦35,000/month.",
    stars: 5,
    avatar: "CN",
  },
  {
    name: "Ibrahim Yusuf",
    role: "Property Manager, Port Harcourt",
    quote: "The maintenance alerts are incredible. Ceesol notified me about a shading issue before it impacted production. Engineer Emmanuel's team had it fixed same day. 5-star service all around.",
    stars: 5,
    avatar: "IY",
  },
];

const Testimonials = () => {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-100px" });

  return (
    <section id="testimonials" className="py-24 relative" ref={ref}>
      <div className="container mx-auto px-4 md:px-8 relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6 }}
          className="text-center mb-16"
        >
          <span className="text-sm font-semibold text-primary uppercase tracking-wider">Customer Stories</span>
          <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold text-foreground mt-3">
            Trusted by <span className="text-gradient-solar">Hundreds</span>
          </h2>
        </motion.div>

        <div className="grid md:grid-cols-3 gap-6">
          {testimonials.map((t, i) => (
            <motion.div
              key={t.name}
              initial={{ opacity: 0, y: 30 }}
              animate={isInView ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.6, delay: 0.2 + i * 0.15 }}
              className="bg-card border border-border rounded-2xl p-6 hover:border-primary/20 transition-all"
            >
              <div className="flex gap-1 mb-4">
                {[...Array(t.stars)].map((_, j) => (
                  <Star key={j} className="w-4 h-4 fill-solar-gold text-solar-gold" />
                ))}
              </div>
              <p className="text-muted-foreground leading-relaxed mb-6 text-sm">"{t.quote}"</p>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-primary/15 border border-primary/20 flex items-center justify-center text-sm font-bold text-primary">
                  {t.avatar}
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground">{t.name}</p>
                  <p className="text-xs text-muted-foreground">{t.role}</p>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Testimonials;
