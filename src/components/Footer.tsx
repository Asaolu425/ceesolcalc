import logo from "@/assets/cj-solar-logo.png";
import { Link } from "react-router-dom";

const Footer = () => {
  return (
    <footer className="bg-card border-t border-border py-16">
      <div className="container mx-auto px-4 md:px-8">
        <div className="grid md:grid-cols-4 gap-10">
          {/* Brand */}
          <div className="md:col-span-2">
            <div className="flex items-center gap-2 mb-4">
              <img src={logo} alt="CeeJay Solar" className="h-8 w-8 object-contain" />
              <span className="font-display text-xl font-bold text-foreground">
                CeeJay <span className="text-gradient-solar">Solar</span>
              </span>
            </div>
            <p className="text-muted-foreground max-w-sm leading-relaxed">
              Professional solar design, installation, and energy management powered by the Ceesol intelligent monitoring platform.
            </p>
            <p className="text-xs text-muted-foreground mt-3">
              Engineer: <span className="text-foreground">Engr Asaolu Emmanuel</span>
            </p>
          </div>

          {/* Links */}
          <div>
            <h4 className="font-display font-semibold text-foreground mb-4">Quick Links</h4>
            <div className="flex flex-col gap-2">
              {[
                { label: "Home", href: "#home" },
                { label: "Features", href: "#ceesol" },
                { label: "How It Works", href: "#how-it-works" },
                { label: "Pricing", href: "#pricing" },
                { label: "Testimonials", href: "#testimonials" },
                { label: "Contact", href: "#contact" },
              ].map((link) => (
                <a key={link.label} href={link.href}
                  className="text-sm text-muted-foreground hover:text-primary transition-colors">
                  {link.label}
                </a>
              ))}
              <Link to="/calculator" className="text-sm text-muted-foreground hover:text-primary transition-colors">
                Solar Calculator
              </Link>
            </div>
          </div>

          {/* Services */}
          <div>
            <h4 className="font-display font-semibold text-foreground mb-4">Solutions</h4>
            <div className="flex flex-col gap-2">
              {["Residential Solar", "Commercial Solar", "Battery Storage", "Ceesol App", "Maintenance"].map((s) => (
                <span key={s} className="text-sm text-muted-foreground">{s}</span>
              ))}
            </div>
          </div>
        </div>

        <div className="border-t border-border mt-12 pt-8 flex flex-col sm:flex-row justify-between items-center gap-4">
          <p className="text-sm text-muted-foreground">
            © {new Date().getFullYear()} CeeJay Solar. All rights reserved.
          </p>
          <p className="text-xs text-muted-foreground">
            Powered by <span className="text-primary font-semibold">Ceesol</span> Energy Platform
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
