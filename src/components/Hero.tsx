import { motion } from "framer-motion";
import { ArrowRight, Zap, Shield, Activity } from "lucide-react";
import heroImg from "@/assets/hero-solar.jpg";

const Hero = () => {
  return (
    <section id="home" className="relative min-h-screen flex items-center overflow-hidden">
      {/* Background image */}
      <div className="absolute inset-0">
        <img
          src={heroImg}
          alt="Solar panels on modern home"
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-background/98 via-background/90 to-background/60" />
        <div className="absolute inset-0 bg-gradient-to-t from-background via-transparent to-transparent" />
      </div>

      <div className="container mx-auto px-4 md:px-8 relative z-10 pt-20">
        <div className="max-w-2xl">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.2 }}
            className="inline-flex items-center gap-2 bg-primary/10 border border-primary/20 rounded-full px-4 py-1.5 mb-6 glow-green-sm"
          >
            <Activity className="w-4 h-4 text-primary" />
            <span className="text-sm font-medium text-foreground">Powering a sustainable future</span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.3 }}
            className="font-display text-4xl sm:text-5xl lg:text-7xl font-bold text-foreground leading-[1.1] mb-6"
          >
            Harness the{" "}
            <span className="text-gradient-solar">Power of the Sun</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.4 }}
            className="text-lg sm:text-xl text-muted-foreground mb-8 max-w-lg"
          >
            Premium solar installations that reduce your energy bills and carbon
            footprint. Expert design, installation, and support for homes and
            businesses.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.5 }}
            className="flex flex-col sm:flex-row gap-4"
          >
            <a
              href="#contact"
              className="bg-gradient-solar text-primary-foreground px-8 py-4 rounded-lg font-semibold text-lg flex items-center justify-center gap-2 hover:opacity-90 transition-all glow-green"
            >
              Get Free Quote <ArrowRight className="w-5 h-5" />
            </a>
            <a
              href="#services"
              className="border border-border text-foreground px-8 py-4 rounded-lg font-semibold text-lg text-center hover:bg-secondary hover:border-primary/20 transition-all"
            >
              Our Services
            </a>
          </motion.div>

          {/* Stats */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.7 }}
            className="grid grid-cols-3 gap-6 mt-16 max-w-md"
          >
            {[
              { value: "500+", label: "Installations" },
              { value: "30%", label: "Avg. Savings" },
              { value: "25yr", label: "Warranty" },
            ].map((stat) => (
              <div key={stat.label}>
                <p className="font-display text-2xl sm:text-3xl font-bold text-primary">
                  {stat.value}
                </p>
                <p className="text-sm text-muted-foreground">{stat.label}</p>
              </div>
            ))}
          </motion.div>
        </div>
      </div>
    </section>
  );
};

export default Hero;
