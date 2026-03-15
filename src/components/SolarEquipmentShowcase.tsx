import { motion, useInView } from "framer-motion";
import { useRef } from "react";
import { Sun, Zap, Battery } from "lucide-react";

import panelsImg from "@/assets/landing-solar-panels.jpg";
import inverterImg from "@/assets/landing-inverter.jpg";
import batteriesImg from "@/assets/landing-batteries.jpg";

const products = [
  {
    title: "Premium Solar Panels",
    desc: "Tier-1 monocrystalline panels from Jinko, LONGi, and Canadian Solar — engineered for Nigeria's intense sun with 25-year performance warranties.",
    img: panelsImg,
    icon: Sun,
    stats: [
      { value: "550W+", label: "Per Panel" },
      { value: "21.5%", label: "Efficiency" },
    ],
  },
  {
    title: "Hybrid Inverters",
    desc: "Smart hybrid inverters from Deye, Growatt, Victron, and Must — seamless grid-tie, battery charging, and solar optimization in one unit.",
    img: inverterImg,
    icon: Zap,
    stats: [
      { value: "3-15kW", label: "Range" },
      { value: "98%", label: "Efficiency" },
    ],
  },
  {
    title: "Battery Storage",
    desc: "LiFePO4 lithium batteries for reliable backup — 6,000+ cycles, 10-year lifespan, and seamless night-time power for total energy independence.",
    img: batteriesImg,
    icon: Battery,
    stats: [
      { value: "5-30kWh", label: "Capacity" },
      { value: "10yr", label: "Lifespan" },
    ],
  },
];

const SolarEquipmentShowcase = () => {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-80px" });

  return (
    <section className="py-24 relative overflow-hidden" ref={ref}>
      {/* Background accents */}
      <div className="absolute top-1/3 -left-40 w-[500px] h-[500px] bg-primary/5 rounded-full blur-[150px]" />
      <div className="absolute bottom-0 right-0 w-[400px] h-[400px] bg-solar-gold/5 rounded-full blur-[120px]" />

      <div className="container mx-auto px-4 md:px-8 relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6 }}
          className="text-center mb-16"
        >
          <span className="text-sm font-semibold text-primary uppercase tracking-wider">
            Our Equipment
          </span>
          <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold text-foreground mt-3">
            Built With the <span className="text-gradient-solar">Best Hardware</span>
          </h2>
          <p className="text-muted-foreground text-lg max-w-2xl mx-auto mt-4">
            We only use internationally certified, top-tier components trusted by solar professionals worldwide
          </p>
        </motion.div>

        <div className="space-y-16 lg:space-y-24">
          {products.map((product, i) => {
            const isEven = i % 2 === 1;
            return (
              <motion.div
                key={product.title}
                initial={{ opacity: 0, y: 40 }}
                animate={isInView ? { opacity: 1, y: 0 } : {}}
                transition={{ duration: 0.7, delay: 0.2 + i * 0.2 }}
                className={`grid lg:grid-cols-2 gap-8 lg:gap-14 items-center ${isEven ? "lg:direction-rtl" : ""}`}
              >
                {/* Image */}
                <div className={`relative group ${isEven ? "lg:order-2" : ""}`}>
                  <div className="absolute -inset-1 rounded-2xl bg-gradient-to-br from-primary/20 to-solar-gold/10 blur-lg opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                  <div className="relative overflow-hidden rounded-2xl border border-border">
                    <img
                      src={product.img}
                      alt={product.title}
                      className="w-full h-64 sm:h-80 lg:h-96 object-cover transition-transform duration-700 group-hover:scale-105"
                      loading="lazy"
                    />
                    {/* Overlay gradient */}
                    <div className="absolute inset-0 bg-gradient-to-t from-background/60 via-transparent to-transparent" />

                    {/* Stats overlay */}
                    <div className="absolute bottom-4 left-4 right-4 flex gap-3">
                      {product.stats.map((stat) => (
                        <div
                          key={stat.label}
                          className="bg-card/80 backdrop-blur-md border border-border/50 rounded-lg px-4 py-2"
                        >
                          <p className="font-display text-lg font-bold text-primary">{stat.value}</p>
                          <p className="text-[10px] text-muted-foreground">{stat.label}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Content */}
                <div className={`space-y-5 ${isEven ? "lg:order-1" : ""}`}>
                  <div className="w-12 h-12 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center">
                    <product.icon className="w-6 h-6 text-primary" />
                  </div>
                  <h3 className="font-display text-2xl sm:text-3xl font-bold text-foreground">
                    {product.title}
                  </h3>
                  <p className="text-muted-foreground leading-relaxed text-base sm:text-lg">
                    {product.desc}
                  </p>
                  <a
                    href="#contact"
                    className="inline-flex items-center gap-2 text-sm font-semibold text-primary hover:text-primary/80 transition-colors"
                  >
                    Get a quote →
                  </a>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default SolarEquipmentShowcase;
