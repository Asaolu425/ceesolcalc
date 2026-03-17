import { motion, useInView, AnimatePresence } from "framer-motion";
import { useRef, useState } from "react";
import { Activity, BarChart3, Sliders, Bell, ChevronLeft, ChevronRight, TreePine, Cloud, MessageCircle, Building2 } from "lucide-react";

import appMockup from "@/assets/ceesol-app-mockup.png";
import savingsImg from "@/assets/ceesol-savings.png";
import controlsImg from "@/assets/ceesol-controls.png";
import alertsImg from "@/assets/ceesol-alerts.png";

const screens = [
  {
    id: 0,
    title: "Live Energy Flow",
    desc: "See real-time energy flowing from sun to panels to your home",
    icon: Activity,
    img: appMockup,
  },
  {
    id: 1,
    title: "Savings Dashboard",
    desc: "Monthly bill comparison and lifetime savings counter",
    icon: BarChart3,
    img: savingsImg,
  },
  {
    id: 2,
    title: "Smart Controls",
    desc: "Battery storage slider and grid export settings",
    icon: Sliders,
    img: controlsImg,
  },
  {
    id: 3,
    title: "Maintenance Alerts",
    desc: "System health status and one-tap service requests",
    icon: Bell,
    img: alertsImg,
  },
];

const bullets = [
  { icon: Activity, text: "Real-time production & consumption tracking" },
  { icon: BarChart3, text: "AI bill prediction and usage optimization tips" },
  { icon: TreePine, text: "Carbon offset tracker (trees planted, CO₂ saved)" },
  { icon: Cloud, text: "Weather-based production forecasting" },
  { icon: MessageCircle, text: "24/7 instant support chat integration" },
  { icon: Building2, text: "Multi-home support for property managers" },
];

const AppShowcase = () => {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-100px" });
  const [activeScreen, setActiveScreen] = useState(0);

  const prev = () => setActiveScreen(s => (s - 1 + screens.length) % screens.length);
  const next = () => setActiveScreen(s => (s + 1) % screens.length);

  return (
    <section id="ceesol" className="py-24 relative overflow-hidden" ref={ref}>
      {/* Background glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-primary/5 rounded-full blur-[120px]" />

      <div className="container mx-auto px-4 md:px-8 relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6 }}
          className="text-center mb-16"
        >
          <span className="text-sm font-semibold text-solar-gold uppercase tracking-wider">Introducing</span>
          <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold text-foreground mt-3">
            Ceesol: Your Solar <span className="text-gradient-solar">Calculator</span>
          </h2>
          <p className="text-muted-foreground text-lg max-w-2xl mx-auto mt-4">
            Design, size, and price your complete solar system with our intelligent calculator
          </p>
        </motion.div>

        <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
          {/* Phone carousel */}
          <motion.div
            initial={{ opacity: 0, x: -40 }}
            animate={isInView ? { opacity: 1, x: 0 } : {}}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="flex flex-col items-center"
          >
            <div className="relative w-64 sm:w-72 aspect-[9/18] phone-mockup overflow-hidden">
              <AnimatePresence mode="wait">
                <motion.img
                  key={activeScreen}
                  src={screens[activeScreen].img}
                  alt={screens[activeScreen].title}
                  className="w-full h-full object-cover rounded-[1.5rem]"
                  initial={{ opacity: 0, x: 50 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -50 }}
                  transition={{ duration: 0.3 }}
                />
              </AnimatePresence>
            </div>

            {/* Carousel controls */}
            <div className="flex items-center gap-4 mt-6">
              <button onClick={prev} className="p-2 rounded-full bg-secondary border border-border hover:border-primary/30 transition-colors">
                <ChevronLeft className="w-5 h-5 text-foreground" />
              </button>
              <div className="flex gap-2">
                {screens.map((s, i) => (
                  <button
                    key={s.id}
                    onClick={() => setActiveScreen(i)}
                    className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                      activeScreen === i
                        ? "bg-primary/15 text-primary border border-primary/30"
                        : "text-muted-foreground hover:text-foreground bg-secondary/50 border border-transparent"
                    }`}
                  >
                    <s.icon className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">{s.title.split(" ")[0]}</span>
                  </button>
                ))}
              </div>
              <button onClick={next} className="p-2 rounded-full bg-secondary border border-border hover:border-primary/30 transition-colors">
                <ChevronRight className="w-5 h-5 text-foreground" />
              </button>
            </div>
          </motion.div>

          {/* Feature bullets */}
          <motion.div
            initial={{ opacity: 0, x: 40 }}
            animate={isInView ? { opacity: 1, x: 0 } : {}}
            transition={{ duration: 0.8, delay: 0.4 }}
            className="space-y-5"
          >
            <h3 className="font-display text-2xl font-bold text-foreground mb-6">
              Everything you need to <span className="text-primary">own your energy</span>
            </h3>
            {bullets.map((b, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, x: 20 }}
                animate={isInView ? { opacity: 1, x: 0 } : {}}
                transition={{ duration: 0.5, delay: 0.5 + i * 0.1 }}
                className="flex items-start gap-4 group"
              >
                <div className="w-10 h-10 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0 group-hover:bg-primary/20 transition-colors">
                  <b.icon className="w-5 h-5 text-primary" />
                </div>
                <p className="text-muted-foreground text-base pt-2 leading-relaxed">{b.text}</p>
              </motion.div>
            ))}

            {/* App badges */}
            <div className="flex items-center gap-4 pt-4">
              <div className="flex items-center gap-2 bg-secondary/50 border border-border rounded-xl px-4 py-2.5">
                <span className="text-2xl">⭐</span>
                <div>
                  <p className="text-sm font-bold text-foreground">4.8 Rating</p>
                  <p className="text-[10px] text-muted-foreground">App Store</p>
                </div>
              </div>
              <div className="flex items-center gap-2 bg-secondary/50 border border-border rounded-xl px-4 py-2.5">
                <span className="text-2xl">⭐</span>
                <div>
                  <p className="text-sm font-bold text-foreground">4.8 Rating</p>
                  <p className="text-[10px] text-muted-foreground">Google Play</p>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
};

export default AppShowcase;
