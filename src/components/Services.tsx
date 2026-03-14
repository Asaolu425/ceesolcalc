import { motion } from "framer-motion";
import { Sun, Battery, Wrench, BarChart3, Home, Building2 } from "lucide-react";

const services = [
  {
    icon: Home,
    title: "Residential Solar",
    description: "Custom solar solutions designed for your home. Reduce bills and increase property value with premium panel installations.",
  },
  {
    icon: Building2,
    title: "Commercial Solar",
    description: "Large-scale solar systems for businesses. Cut operational costs and demonstrate your commitment to sustainability.",
  },
  {
    icon: Battery,
    title: "Battery Storage",
    description: "Store excess solar energy for use at night or during outages. Complete energy independence for your property.",
  },
  {
    icon: Wrench,
    title: "Maintenance & Repair",
    description: "Ongoing system maintenance and prompt repairs to keep your solar investment performing at peak efficiency.",
  },
  {
    icon: BarChart3,
    title: "Energy Monitoring",
    description: "Real-time monitoring systems to track your energy production, consumption, and savings from anywhere.",
  },
  {
    icon: Sun,
    title: "Solar Consulting",
    description: "Expert advice on system sizing, financing options, and incentives to maximize your solar investment returns.",
  },
];

const Services = () => {
  return (
    <section id="services" className="py-24 bg-background">
      <div className="container mx-auto px-4 md:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center mb-16"
        >
          <span className="text-sm font-semibold text-primary uppercase tracking-wider">What We Offer</span>
          <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold text-foreground mt-3 mb-4">
            Our Solar Services
          </h2>
          <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
            Comprehensive solar energy solutions from initial consultation to long-term maintenance
          </p>
        </motion.div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {services.map((service, i) => (
            <motion.div
              key={service.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: i * 0.1 }}
              className="group bg-card rounded-xl p-8 border border-border hover:border-primary/30 hover:shadow-lg hover:shadow-primary/5 transition-all duration-300"
            >
              <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center mb-5 group-hover:bg-gradient-solar group-hover:text-primary-foreground transition-all duration-300">
                <service.icon className="w-6 h-6 text-primary group-hover:text-primary-foreground transition-colors" />
              </div>
              <h3 className="font-display text-xl font-semibold text-foreground mb-3">
                {service.title}
              </h3>
              <p className="text-muted-foreground leading-relaxed">
                {service.description}
              </p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Services;
