import { motion, useInView } from "framer-motion";
import { useRef } from "react";
import { Search, Wrench, Wifi, Brain } from "lucide-react";

const steps = [
  {
    num: "01",
    icon: Search,
    title: "Consult",
    desc: "Free home assessment and custom solar system design tailored to your energy needs",
    color: "text-primary",
    border: "border-primary/30",
    bg: "bg-primary/10",
  },
  {
    num: "02",
    icon: Wrench,
    title: "Install",
    desc: "Professional 1-2 day installation with equipment sized by the Ceesol calculator",
    color: "text-solar-gold",
    border: "border-solar-gold/30",
    bg: "bg-solar-gold/10",
  },
  {
    num: "03",
    icon: Wifi,
    title: "Connect",
    desc: "Use the Ceesol calculator to verify your system design and track performance",
    color: "text-primary",
    border: "border-primary/30",
    bg: "bg-primary/10",
  },
  {
    num: "04",
    icon: Brain,
    title: "Optimize",
    desc: "AI learns your patterns to maximize energy savings and solar returns",
    color: "text-solar-gold",
    border: "border-solar-gold/30",
    bg: "bg-solar-gold/10",
  },
];

const HowItWorks = () => {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-100px" });

  return (
    <section className="py-24 relative" ref={ref}>
      <div className="absolute inset-0 bg-gradient-to-b from-background via-card/30 to-background" />
      <div className="container mx-auto px-4 md:px-8 relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6 }}
          className="text-center mb-16"
        >
          <span className="text-sm font-semibold text-primary uppercase tracking-wider">Simple Process</span>
          <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold text-foreground mt-3">
            How It <span className="text-gradient-solar">Works</span>
          </h2>
        </motion.div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6 relative">
          {/* Connection line (desktop) */}
          <div className="hidden lg:block absolute top-20 left-[12.5%] right-[12.5%] h-px bg-gradient-to-r from-primary/30 via-solar-gold/30 to-primary/30" />

          {steps.map((step, i) => (
            <motion.div
              key={step.num}
              initial={{ opacity: 0, y: 30 }}
              animate={isInView ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.6, delay: 0.2 + i * 0.15 }}
              className="relative text-center"
            >
              {/* Step circle */}
              <div className={`mx-auto w-16 h-16 rounded-2xl ${step.bg} border ${step.border} flex items-center justify-center mb-5 relative z-10`}>
                <step.icon className={`w-7 h-7 ${step.color}`} />
              </div>
              
              <span className={`text-xs font-bold ${step.color} tracking-widest mb-2 block`}>{step.num}</span>
              <h3 className="font-display text-xl font-bold text-foreground mb-2">{step.title}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed max-w-xs mx-auto">{step.desc}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default HowItWorks;
