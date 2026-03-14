import { motion } from "framer-motion";
import { DollarSign, Leaf, TrendingUp, Shield, Zap, Clock } from "lucide-react";

const benefits = [
  {
    icon: DollarSign,
    title: "Slash Your Bills",
    description: "Reduce electricity costs by up to 70% with a properly sized solar system.",
    stat: "70%",
    statLabel: "cost reduction",
  },
  {
    icon: Leaf,
    title: "Go Green",
    description: "Offset tonnes of CO₂ annually and contribute to a cleaner environment.",
    stat: "50T",
    statLabel: "CO₂ offset/yr",
  },
  {
    icon: TrendingUp,
    title: "Increase Property Value",
    description: "Homes with solar sell faster and at a premium compared to non-solar properties.",
    stat: "4.1%",
    statLabel: "value increase",
  },
  {
    icon: Shield,
    title: "Energy Independence",
    description: "Protect yourself from rising energy costs and grid instability.",
    stat: "25yr",
    statLabel: "panel warranty",
  },
  {
    icon: Zap,
    title: "Government Incentives",
    description: "Take advantage of tax credits, rebates, and renewable energy certificates.",
    stat: "30%",
    statLabel: "tax credit",
  },
  {
    icon: Clock,
    title: "Quick ROI",
    description: "Most systems pay for themselves within 5-7 years, then generate free electricity.",
    stat: "5-7yr",
    statLabel: "payback period",
  },
];

const Benefits = () => {
  return (
    <section id="benefits" className="py-24 bg-gradient-deep text-secondary-foreground">
      <div className="container mx-auto px-4 md:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center mb-16"
        >
          <span className="text-sm font-semibold text-primary uppercase tracking-wider">Why Go Solar</span>
          <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold mt-3 mb-4">
            Benefits of <span className="text-gradient-solar">Solar Energy</span>
          </h2>
          <p className="text-secondary-foreground/60 text-lg max-w-2xl mx-auto">
            Switching to solar isn't just good for the planet — it's a smart financial decision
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
              className="bg-secondary-foreground/5 border border-secondary-foreground/10 rounded-xl p-7 hover:bg-secondary-foreground/10 transition-colors"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="w-11 h-11 rounded-lg bg-primary/15 flex items-center justify-center">
                  <benefit.icon className="w-5 h-5 text-primary" />
                </div>
                <div className="text-right">
                  <p className="font-display text-2xl font-bold text-primary">{benefit.stat}</p>
                  <p className="text-xs text-secondary-foreground/50">{benefit.statLabel}</p>
                </div>
              </div>
              <h3 className="font-display text-lg font-semibold mb-2">{benefit.title}</h3>
              <p className="text-sm text-secondary-foreground/60 leading-relaxed">{benefit.description}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Benefits;
