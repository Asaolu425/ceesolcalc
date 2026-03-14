import logo from "@/assets/cj-solar-logo.png";

const Footer = () => {
  return (
    <footer className="bg-card border-t border-border py-16">
      <div className="container mx-auto px-4 md:px-8">
        <div className="grid md:grid-cols-4 gap-10">
          {/* Brand */}
          <div className="md:col-span-2">
            <div className="flex items-center gap-2 mb-4">
              <img src={logo} alt="CeeSol" className="h-8 w-8 object-contain" />
              <span className="font-display text-xl font-bold text-foreground">
                Cee<span className="text-gradient-solar">Sol</span>
              </span>
            </div>
            <p className="text-muted-foreground max-w-sm leading-relaxed">
              Professional solar design, installation, and engineering by Ceejay Solar.
              Powering homes and businesses with clean energy.
            </p>
            <p className="text-xs text-muted-foreground mt-3">
              Engineer: <span className="text-foreground">Engr Asaolu Emmanuel</span>
            </p>
          </div>

          {/* Links */}
          <div>
            <h4 className="font-display font-semibold text-foreground mb-4">Quick Links</h4>
            <div className="flex flex-col gap-2">
              {["Home", "Services", "About", "Benefits", "Contact"].map((link) => (
                <a key={link} href={`#${link.toLowerCase()}`}
                  className="text-sm text-muted-foreground hover:text-primary transition-colors">
                  {link}
                </a>
              ))}
            </div>
          </div>

          {/* Services */}
          <div>
            <h4 className="font-display font-semibold text-foreground mb-4">Services</h4>
            <div className="flex flex-col gap-2">
              {["Residential Solar", "Commercial Solar", "Battery Storage", "Maintenance", "Consulting"].map((s) => (
                <span key={s} className="text-sm text-muted-foreground">{s}</span>
              ))}
            </div>
          </div>
        </div>

        <div className="border-t border-border mt-12 pt-8 flex flex-col sm:flex-row justify-between items-center gap-4">
          <p className="text-sm text-muted-foreground">
            © {new Date().getFullYear()} Ceejay Solar. All rights reserved.
          </p>
          <p className="text-xs text-muted-foreground">
            Powered by <span className="text-primary font-semibold">CeeSol</span> Solar Calculator
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
