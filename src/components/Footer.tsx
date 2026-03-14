import { Sun } from "lucide-react";
import logo from "@/assets/cj-solar-logo.png";

const Footer = () => {
  return (
    <footer className="bg-secondary text-secondary-foreground py-16">
      <div className="container mx-auto px-4 md:px-8">
        <div className="grid md:grid-cols-4 gap-10">
          {/* Brand */}
          <div className="md:col-span-2">
            <div className="flex items-center gap-2 mb-4">
              <img src={logo} alt="Ceejay Solar" className="h-8 w-8 object-contain" />
              <span className="font-display text-xl font-bold">
                Ceejay <span className="text-primary">Solar</span>
              </span>
            </div>
            <p className="text-secondary-foreground/60 max-w-sm leading-relaxed">
              Premium solar installations for homes and businesses. Powering a
              sustainable future, one rooftop at a time.
            </p>
          </div>

          {/* Links */}
          <div>
            <h4 className="font-display font-semibold mb-4">Quick Links</h4>
            <div className="flex flex-col gap-2">
              {["Home", "Services", "About", "Benefits", "Contact"].map((link) => (
                <a
                  key={link}
                  href={`#${link.toLowerCase()}`}
                  className="text-sm text-secondary-foreground/50 hover:text-primary transition-colors"
                >
                  {link}
                </a>
              ))}
            </div>
          </div>

          {/* Services */}
          <div>
            <h4 className="font-display font-semibold mb-4">Services</h4>
            <div className="flex flex-col gap-2">
              {["Residential Solar", "Commercial Solar", "Battery Storage", "Maintenance", "Consulting"].map((s) => (
                <span key={s} className="text-sm text-secondary-foreground/50">{s}</span>
              ))}
            </div>
          </div>
        </div>

        <div className="border-t border-secondary-foreground/10 mt-12 pt-8 flex flex-col sm:flex-row justify-between items-center gap-4">
          <p className="text-sm text-secondary-foreground/40">
            © {new Date().getFullYear()} Ceejay Solar. All rights reserved.
          </p>
          <div className="flex gap-6">
            <a href="#" className="text-sm text-secondary-foreground/40 hover:text-primary transition-colors">Privacy</a>
            <a href="#" className="text-sm text-secondary-foreground/40 hover:text-primary transition-colors">Terms</a>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
