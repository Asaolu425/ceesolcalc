import { motion, useInView } from "framer-motion";
import { useRef } from "react";
import { Check, Smartphone, Zap, Crown, Calculator } from "lucide-react";
import { Link } from "react-router-dom";

import panelsImg from "@/assets/landing-solar-panels.jpg";
import inverterImg from "@/assets/landing-inverter.jpg";
import batteriesImg from "@/assets/landing-batteries.jpg";

const plans = [
  {
    name: "Starter",
    icon: Zap,
    price: "₦1.5M",
    period: "from",
    desc: "Essential solar for small homes — lights, fans, TV, phone charging",
    features: [
      "6× Felicity 330W Panels (2kW)",
      "Must Solar 3kVA Hybrid Inverter",
      "4× Ritar 200Ah Gel Batteries",
      "Ceesol Calculator Access",
      "Free Planning & Consultation",
      "1-Year Installation Warranty",
    ],
    highlight: false,
    cta: "Get Started",
    img: panelsImg,
  },
  {
    name: "Pro",
    icon: Smartphone,
    price: "₦3.8M",
    period: "from",
    desc: "Full home power — AC, fridge, washing machine with lithium backup",
    features: [
      "8× JA Solar 550W Panels (4.4kW)",
      "Growatt 5kW Hybrid Inverter",
      "Felicity 5.12kWh LiFePO4 Battery",
      "Full Ceesol Calculator Suite",
      "Free Planning & Consultation",
      "5-Year Extended Warranty",
    ],
    highlight: true,
    cta: "Most Popular",
    img: inverterImg,
  },
  {
    name: "Complete",
    icon: Crown,
    price: "₦7.5M",
    period: "from",
    desc: "Premium whole-home power — total energy independence with lithium storage",
    features: [
      "12× Canadian Solar 600W TOPCon (7.2kW)",
      "Deye 8kW Hybrid Inverter",
      "2× Pylontech 5.12kWh LiFePO4",
      "Advanced Ceesol Design & PDF Reports",
      "Free Planning & Consultation",
      "10-Year Complete Warranty",
    ],
    highlight: false,
    cta: "Go Premium",
    img: batteriesImg,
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
            Real equipment, real prices — every plan includes the Ceesol calculator and free consultation
          </p>
        </motion.div>

        <div className="grid md:grid-cols-3 gap-6 lg:gap-8 max-w-5xl mx-auto">
          {plans.map((plan, i) => (
            <motion.div
              key={plan.name}
              initial={{ opacity: 0, y: 30 }}
              animate={isInView ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.6, delay: 0.2 + i * 0.15 }}
              className={`relative rounded-2xl overflow-hidden transition-all ${
                plan.highlight
                  ? "bg-card border-2 border-primary/40 shadow-[0_0_40px_-10px_hsl(var(--primary)/0.2)] scale-[1.02]"
                  : "bg-card border border-border hover:border-primary/20"
              }`}
            >
              {plan.highlight && (
                <div className="absolute -top-0 left-1/2 -translate-x-1/2 bg-gradient-solar text-primary-foreground px-4 py-1 rounded-b-lg text-xs font-bold z-10">
                  RECOMMENDED
                </div>
              )}

              {/* Equipment image */}
              <div className="relative h-36 overflow-hidden">
                <img src={plan.img} alt={plan.name} className="w-full h-full object-cover" loading="lazy" />
                <div className="absolute inset-0 bg-gradient-to-t from-card via-card/60 to-transparent" />
              </div>

              <div className="p-6 lg:p-8 pt-2">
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
                  <Calculator className="w-4 h-4 text-primary" />
                  <span className="text-xs font-semibold text-primary">Includes Ceesol Calculator</span>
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
              </div>
            </motion.div>
          ))}
        </div>

        {/* Custom sizing CTA */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6, delay: 0.8 }}
          className="text-center mt-12"
        >
          <p className="text-muted-foreground mb-4">Need a custom system? Use the Ceesol calculator for exact pricing</p>
          <Link
            to="/calculator"
            className="inline-flex items-center gap-2 bg-secondary border border-border text-foreground px-6 py-3 rounded-xl font-semibold hover:border-primary/30 transition-all"
          >
            <Calculator className="w-4 h-4 text-primary" />
            Open Ceesol Calculator
          </Link>
        </motion.div>
      </div>
    </section>
  );
};

export default Pricing;
