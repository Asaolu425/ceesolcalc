import { motion } from "framer-motion";
import { Leaf, Shield, Zap, Clock, Sun, Wrench } from "lucide-react";

const benefits = [
  {
    icon: Zap,
    title: "Reliable Power",
    description: "Enjoy consistent, uninterrupted electricity with a properly designed solar system.",
    stat: "24/7",
    statLabel: "power supply",
  },
  {
    icon: Leaf,
    title: "Go Green",
    description: "Offset tonnes of CO₂ annually and contribute to a cleaner environment.",
    stat: "50T",
    statLabel: "CO₂ offset/yr",
  },
  {
    icon: Shield,
    title: "Energy Independence",
    description: "Free yourself from grid instability and unpredictable power outages.",
    stat: "25yr",
    statLabel: "panel warranty",
  },
  {
    icon: Sun,
    title: "Abundant Solar Resource",
    description: "Nigeria receives excellent solar irradiance — ideal for solar energy generation year-round.",
    stat: "5.5h",
    statLabel: "avg peak sun",
  },
  {
    icon: Wrench,
    title: "Low Maintenance",
    description: "Solar systems require minimal upkeep compared to generators — no fuel, no noise.",
    stat: "95%",
    statLabel: "less maintenance",
  },
  {
    icon: Clock,
    title: "Long Lifespan",
    description: "Modern solar panels and lithium batteries are built to last decades with reliable performance.",
    stat: "25yr+",
    statLabel: "system life",
  },
];

const Benefits = () => {
  return (
    <section id="benefits" className="py-24 bg-background">
      <div className="container mx-auto px-4 md:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center mb-16"
        >
          <span className="text-sm font-semibold text-primary uppercase tracking-wider">Why Go Solar</span>
          <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold text-foreground mt-3 mb-4">
            Benefits of <span className="text-gradient-solar">Solar Energy</span>
          </h2>
          <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
            Switching to solar means reliable power, energy freedom, and a greener future
          </p>
        </motion.div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {benefits.map((benefit, i) => (
            <motion.div
              key={benefit.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: i * 0.1 }}
              className="bg-card border border-border rounded-xl p-7 hover:border-primary/20 transition-all duration-300"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="w-11 h-11 rounded-lg bg-primary/10 flex items-center justify-center">
                  <benefit.icon className="w-5 h-5 text-primary" />
                </div>
                <div className="text-right">
                  <p className="font-display text-2xl font-bold text-primary">{benefit.stat}</p>
                  <p className="text-xs text-muted-foreground">{benefit.statLabel}</p>
                </div>
              </div>
              <h3 className="font-display text-lg font-semibold text-foreground mb-2">{benefit.title}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{benefit.description}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Benefits;
