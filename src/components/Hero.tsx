import { motion } from "framer-motion";
import { ArrowRight, Calculator, Zap, Shield, Sun } from "lucide-react";
import heroImg from "@/assets/hero-ceejay.jpg";
import appMockup from "@/assets/ceesol-app-mockup.png";

const Hero = () => {
  return (
    <section id="home" className="relative min-h-screen flex items-center overflow-hidden">
      {/* Animated gradient background */}
      <div className="absolute inset-0 bg-gradient-hero" />
      
      {/* Background image with overlay */}
      <div className="absolute inset-0">
        <img src={heroImg} alt="Modern home with solar panels" className="w-full h-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-r from-background via-background/95 to-background/40" />
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/30 to-transparent" />
      </div>

      {/* Animated energy particles */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {[...Array(5)].map((_, i) => (
          <motion.div
            key={i}
            className="absolute w-1 h-1 rounded-full bg-primary/40"
            initial={{ x: `${20 + i * 15}%`, y: "100%" }}
            animate={{ y: "-10%", opacity: [0, 1, 0] }}
            transition={{ duration: 4 + i, repeat: Infinity, delay: i * 0.8, ease: "linear" }}
          />
        ))}
      </div>

      <div className="container mx-auto px-4 md:px-8 relative z-10 pt-20">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          {/* Left content */}
          <div>
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.2 }}
              className="inline-flex items-center gap-2 bg-primary/10 border border-primary/20 rounded-full px-4 py-1.5 mb-6 glow-cyan-sm"
            >
              <Sun className="w-4 h-4 text-primary" />
              <span className="text-sm font-medium text-foreground">CeeJay Solar × Ceesol Calculator</span>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.3 }}
              className="font-display text-4xl sm:text-5xl lg:text-6xl xl:text-7xl font-bold text-foreground leading-[1.08] mb-6"
            >
              Let the Sun{" "}
              <span className="text-gradient-solar">Work for You.</span>{" "}
              Go Solar Today.
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.4 }}
              className="text-lg sm:text-xl text-muted-foreground mb-8 max-w-lg leading-relaxed"
            >
              CeeJay Solar is your one-stop solution for all your solar power needs — from end-to-end installation to maintenance, powered by the{" "}
              <span className="text-primary font-semibold">Ceesol</span> intelligent solar calculator.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.5 }}
              className="flex flex-col sm:flex-row gap-4"
            >
              <a
                href="#contact"
                className="group bg-gradient-solar text-primary-foreground px-8 py-4 rounded-xl font-semibold text-lg flex items-center justify-center gap-2 transition-all hover:shadow-[0_0_40px_-5px_hsl(166_100%_70%/0.5)] hover:scale-[1.02]"
              >
                Get Free Quote <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </a>
              <a
                href="/calculator"
                className="border border-border text-foreground px-8 py-4 rounded-xl font-semibold text-lg flex items-center justify-center gap-3 hover:bg-secondary hover:border-primary/20 transition-all"
              >
                <div className="w-10 h-10 rounded-full bg-primary/15 border border-primary/30 flex items-center justify-center">
                  <Calculator className="w-4 h-4 text-primary" />
                </div>
                Try Ceesol Calculator
              </a>
            </motion.div>

            {/* Stats */}
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.7 }}
              className="grid grid-cols-3 gap-6 mt-14 max-w-md"
            >
              {[
                { value: "500+", label: "Installations" },
                { value: "30%", label: "Avg. Savings" },
                { value: "25yr", label: "Warranty" },
              ].map((stat) => (
                <div key={stat.label}>
                  <p className="font-display text-2xl sm:text-3xl font-bold text-primary">{stat.value}</p>
                  <p className="text-sm text-muted-foreground">{stat.label}</p>
                </div>
              ))}
            </motion.div>
          </div>

          {/* Right — floating phone mockup */}
          <motion.div
            initial={{ opacity: 0, x: 60, scale: 0.9 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            transition={{ duration: 1, delay: 0.6 }}
            className="hidden lg:flex justify-center"
          >
            <div className="relative">
              {/* Glow ring */}
              <div className="absolute inset-0 rounded-[3rem] bg-primary/10 blur-3xl scale-110" />
              <motion.img
                src={appMockup}
                alt="Ceesol solar calculator app"
                className="relative w-72 xl:w-80 drop-shadow-2xl"
                animate={{ y: [0, -12, 0] }}
                transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
              />
              {/* Live badge */}
              <motion.div
                initial={{ opacity: 0, scale: 0 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 1.2, type: "spring" }}
                className="absolute -right-4 top-20 bg-card border border-border rounded-xl px-4 py-3 shadow-xl"
              >
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-primary animate-pulse" />
                  <span className="text-xs font-semibold text-foreground">Live Monitoring</span>
                </div>
                <p className="text-lg font-bold text-primary mt-0.5">4.2 kW</p>
                <p className="text-[10px] text-muted-foreground">Current Production</p>
              </motion.div>
              {/* Savings badge */}
              <motion.div
                initial={{ opacity: 0, scale: 0 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 1.5, type: "spring" }}
                className="absolute -left-6 bottom-32 bg-card border border-border rounded-xl px-4 py-3 shadow-xl"
              >
                <p className="text-[10px] text-muted-foreground">Monthly Savings</p>
                <p className="text-lg font-bold text-solar-gold">₦48,500</p>
              </motion.div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
};

export default Hero;
