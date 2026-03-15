import logo from "@/assets/cj-solar-logo.png";
import { Link } from "react-router-dom";
import { Phone, Mail, MessageCircle } from "lucide-react";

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
              One-stop solution for all your solar power needs — end-to-end installation, maintenance, consultation, and the Ceesol intelligent solar calculator.
            </p>
            <p className="text-xs text-muted-foreground mt-3">
              Engineer: <span className="text-foreground">Engr Asaolu Emmanuel</span>
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              📍 6 Ahmed Tijani Street, Ahmaddiya, Lagos State
            </p>

            {/* Contact info */}
            <div className="mt-4 space-y-2">
              <a href="tel:+2349050471379" className="flex items-center gap-2 text-sm text-muted-foreground hover:text-primary transition-colors">
                <Phone className="w-4 h-4" /> +234 905 047 1379
              </a>
              <a href="mailto:ceejaysolar@gmail.com" className="flex items-center gap-2 text-sm text-muted-foreground hover:text-primary transition-colors">
                <Mail className="w-4 h-4" /> ceejaysolar@gmail.com
              </a>
              </a>
              <a href="https://wa.me/2349166354417" target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-sm text-muted-foreground hover:text-primary transition-colors">
                <MessageCircle className="w-4 h-4" /> WhatsApp
              </a>
            </div>

            {/* Social */}
            <div className="mt-4 flex items-center gap-3">
              <a
                href="https://www.tiktok.com/@ceejay_solar"
                target="_blank"
                rel="noopener noreferrer"
                className="w-9 h-9 rounded-lg bg-secondary border border-border flex items-center justify-center text-muted-foreground hover:text-primary hover:border-primary/30 transition-colors"
                aria-label="TikTok"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1v-3.5a6.37 6.37 0 0 0-.79-.05A6.34 6.34 0 0 0 3.15 15a6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.34-6.34V8.65a8.35 8.35 0 0 0 4.76 1.49V6.69h-1z" />
                </svg>
              </a>
            </div>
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
              {["Residential Solar", "Commercial Solar", "Battery Storage", "Ceesol Calculator", "Maintenance"].map((s) => (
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
            Powered by <span className="text-primary font-semibold">Ceesol</span> Solar Calculator
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
