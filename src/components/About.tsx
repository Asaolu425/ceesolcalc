import { motion } from "framer-motion";
import { CheckCircle2 } from "lucide-react";

const highlights = [
  "Licensed and insured solar professionals",
  "Premium tier-1 solar panels and inverters",
  "Custom system design for every property",
  "Full project management from start to finish",
  "25-year performance warranty",
  "Local team with deep community roots",
];

const About = () => {
  return (
    <section id="about" className="py-24 bg-secondary/50">
      <div className="container mx-auto px-4 md:px-8">
        <div className="grid lg:grid-cols-2 gap-16 items-center">
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
          >
            <span className="text-sm font-semibold text-primary uppercase tracking-wider">About Ceejay Solar</span>
            <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold text-foreground mt-3 mb-6">
              Your Trusted Local{" "}
              <span className="text-gradient-solar">Solar Partner</span>
            </h2>
            <p className="text-muted-foreground text-lg mb-6 leading-relaxed">
              Ceejay Solar has been transforming homes and businesses with clean,
              renewable energy for over a decade. Our team of certified solar
              professionals is committed to delivering exceptional quality and
              service on every project.
            </p>
            <p className="text-muted-foreground text-lg mb-8 leading-relaxed">
              We believe every property deserves a solar solution tailored to its
              unique needs. From initial consultation to ongoing support, we're
              with you every step of the way.
            </p>

            <div className="grid sm:grid-cols-2 gap-3">
              {highlights.map((item) => (
                <div key={item} className="flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-primary mt-0.5 shrink-0" />
                  <span className="text-sm text-foreground">{item}</span>
                </div>
              ))}
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="relative"
          >
            <div className="bg-gradient-solar rounded-2xl p-[1px] glow-green">
              <div className="bg-card rounded-xl p-8 sm:p-12">
                <div className="grid grid-cols-2 gap-8">
                  {[
                    { value: "10+", label: "Years Experience" },
                    { value: "500+", label: "Projects Completed" },
                    { value: "98%", label: "Customer Satisfaction" },
                    { value: "5MW+", label: "Energy Generated" },
                  ].map((stat) => (
                    <div key={stat.label} className="text-center">
                      <p className="font-display text-3xl sm:text-4xl font-bold text-gradient-solar">
                        {stat.value}
                      </p>
                      <p className="text-sm text-muted-foreground mt-1">{stat.label}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            {/* Floating decoration */}
            <div className="absolute -top-4 -right-4 w-24 h-24 bg-primary/5 border border-primary/10 rounded-full animate-float" />
            <div className="absolute -bottom-6 -left-6 w-16 h-16 bg-accent/5 border border-accent/10 rounded-full animate-float" style={{ animationDelay: "2s" }} />
          </motion.div>
        </div>
      </div>
    </section>
  );
};

export default About;
