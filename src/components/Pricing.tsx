import { motion, useInView } from "framer-motion";
import { useRef } from "react";
import { Check, Smartphone, Zap, Crown } from "lucide-react";

const plans = [
  {
    name: "Starter",
    icon: Zap,
    price: "₦1.8M",
    period: "from",
    desc: "Essential solar with smart monitoring",
    features: [
      "Tier-1 Solar Panels (3kW)",
      "Standard Hybrid Inverter",
      "Ceesol Essential Monitoring",
      "Basic Energy Tracking",
      "Email Support",
      "1-Year Installation Warranty",
    ],
    highlight: false,
    cta: "Get Started",
  },
  {
    name: "Pro",
    icon: Smartphone,
    price: "₦3.5M",
    period: "from",
    desc: "Full Ceesol features + battery ready",
    features: [
      "Premium Tier-1 Panels (5kW)",
      "Smart Hybrid Inverter",
      "Full Ceesol App Suite",
      "AI Optimization & Predictions",
      "Battery Storage Ready",
      "Priority Support & Alerts",
      "5-Year Extended Warranty",
    ],
    highlight: true,
    cta: "Most Popular",
  },
  {
    name: "Complete",
    icon: Crown,
    price: "₦6.5M",
    period: "from",
    desc: "Premium panels + storage + advanced AI",
    features: [
      "Premium Panels (8kW+)",
      "Top-Tier Hybrid Inverter",
      "Lithium Battery Storage",
      "Advanced AI & Forecasting",
      "Multi-Property Support",
      "24/7 Priority Chat Support",
      "10-Year Complete Warranty",
    ],
    highlight: false,
    cta: "Go Premium",
  },
];

const Pricing = () => {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-100px" });

  return (
    <section id="pricing" className="py-24 relative" ref={ref}>
      <div className="absolute inset-0 bg-gradient-to-b from-background via-card/40 to-background" />
      <div className="container mx-auto px-4 md:px-8 relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6 }}
          className="text-center mb-16"
        >
          <span className="text-sm font-semibold text-solar-gold uppercase tracking-wider">Packages</span>
          <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold text-foreground mt-3">
            Choose Your Solar <span className="text-gradient-solar">Plan</span>
          </h2>
          <p className="text-muted-foreground text-lg max-w-2xl mx-auto mt-4">
            Every plan includes the Ceesol app for intelligent energy management
          </p>
        </motion.div>

        <div className="grid md:grid-cols-3 gap-6 lg:gap-8 max-w-5xl mx-auto">
          {plans.map((plan, i) => (
            <motion.div
              key={plan.name}
              initial={{ opacity: 0, y: 30 }}
              animate={isInView ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.6, delay: 0.2 + i * 0.15 }}
              className={`relative rounded-2xl p-6 lg:p-8 transition-all ${
                plan.highlight
                  ? "bg-card border-2 border-primary/40 shadow-[0_0_40px_-10px_hsl(var(--primary)/0.2)] scale-[1.02]"
                  : "bg-card border border-border hover:border-primary/20"
              }`}
            >
              {plan.highlight && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-gradient-solar text-primary-foreground px-4 py-1 rounded-full text-xs font-bold">
                  RECOMMENDED
                </div>
              )}

              <div className="flex items-center gap-3 mb-4">
                <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${plan.highlight ? "bg-primary/20" : "bg-secondary"}`}>
                  <plan.icon className={`w-5 h-5 ${plan.highlight ? "text-primary" : "text-muted-foreground"}`} />
                </div>
                <h3 className="font-display text-xl font-bold text-foreground">{plan.name}</h3>
              </div>

              <div className="mb-4">
                <span className="text-xs text-muted-foreground">{plan.period}</span>
                <p className="font-display text-3xl font-bold text-foreground">{plan.price}</p>
              </div>
              <p className="text-sm text-muted-foreground mb-6">{plan.desc}</p>

              {/* Ceesol badge */}
              <div className="flex items-center gap-2 bg-primary/10 border border-primary/20 rounded-lg px-3 py-2 mb-6">
                <Smartphone className="w-4 h-4 text-primary" />
                <span className="text-xs font-semibold text-primary">Includes Ceesol App</span>
              </div>

              <ul className="space-y-3 mb-8">
                {plan.features.map((f) => (
                  <li key={f} className="flex items-start gap-3 text-sm">
                    <Check className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                    <span className="text-muted-foreground">{f}</span>
                  </li>
                ))}
              </ul>

              <a
                href="#contact"
                className={`block text-center py-3 rounded-xl font-semibold transition-all ${
                  plan.highlight
                    ? "bg-gradient-solar text-primary-foreground hover:shadow-[0_0_30px_-5px_hsl(var(--primary)/0.4)]"
                    : "bg-secondary border border-border text-foreground hover:border-primary/30"
                }`}
              >
                {plan.cta}
              </a>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Pricing;
