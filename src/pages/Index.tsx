import Navbar from "@/components/Navbar";
import Hero from "@/components/Hero";
import FlyerBanner from "@/components/FlyerBanner";
import FeaturesGrid from "@/components/FeaturesGrid";
import AppShowcase from "@/components/AppShowcase";
import HowItWorks from "@/components/HowItWorks";
import Testimonials from "@/components/Testimonials";
import Pricing from "@/components/Pricing";
import SolarEquipmentShowcase from "@/components/SolarEquipmentShowcase";
import FinalCTA from "@/components/FinalCTA";
import Footer from "@/components/Footer";

const Index = () => {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <Hero />
      <FlyerBanner />
      <FeaturesGrid />
      <AppShowcase />
      <section id="how-it-works">
        <HowItWorks />
      </section>
      <SolarEquipmentShowcase />
      <Testimonials />
      <Pricing />
      <FinalCTA />
      <Footer />
    </div>
  );
};

export default Index;
