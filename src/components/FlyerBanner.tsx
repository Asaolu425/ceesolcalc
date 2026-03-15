import { motion } from "framer-motion";
import flyerImg from "@/assets/ceejay-flyer.png";

const FlyerBanner = () => {
  return (
    <section className="py-16 bg-secondary/30 border-y border-border">
      <div className="container mx-auto px-4 md:px-8">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="flex flex-col lg:flex-row items-center gap-10"
        >
          {/* Flyer image */}
          <motion.div
            initial={{ opacity: 0, scale: 0.92 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.7, delay: 0.2 }}
            className="relative flex-shrink-0"
          >
            <div className="absolute -inset-4 rounded-3xl bg-primary/10 blur-2xl" />
            <img
              src={flyerImg}
              alt="CeeJay Solar promotional flyer — solar installation and maintenance services in Lagos"
              className="relative w-full max-w-sm rounded-2xl shadow-2xl border border-border"
            />
          </motion.div>

          {/* CTA text */}
          <motion.div
            initial={{ opacity: 0, x: 30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, delay: 0.4 }}
            className="text-center lg:text-left"
          >
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-foreground mb-4">
              Your Trusted Solar <span className="text-gradient-solar">Partner in Lagos</span>
            </h2>
            <p className="text-muted-foreground text-lg mb-6 max-w-md">
              From consultation to installation and maintenance — CeeJay Solar delivers reliable, affordable solar energy solutions tailored for Nigerian homes and businesses.
            </p>
            <div className="flex flex-wrap gap-4 justify-center lg:justify-start">
              <a
                href="#contact"
                className="bg-gradient-solar text-primary-foreground px-6 py-3 rounded-xl font-semibold transition-all hover:shadow-[0_0_30px_-5px_hsl(166_100%_70%/0.4)] hover:scale-[1.02]"
              >
                Book Free Consultation
              </a>
              <a
                href="tel:+2348000000000"
                className="border border-border text-foreground px-6 py-3 rounded-xl font-semibold hover:bg-secondary transition-all"
              >
                Call Us Now
              </a>
            </div>
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
};

export default FlyerBanner;
