import { useState } from "react";
import { motion } from "framer-motion";
import { Calculator, Zap, DollarSign, Leaf } from "lucide-react";
import { Link } from "react-router-dom";

const SolarCalculator = () => {
  const [bill, setBill] = useState(150);
  const roofSize = 30; // average panels
  const costPerWatt = 2.8;
  const systemSize = Math.min(Math.round(bill / 15), roofSize);
  const systemCostRaw = systemSize * 1000 * costPerWatt;
  const taxCredit = systemCostRaw * 0.3;
  const netCost = systemCostRaw - taxCredit;
  const monthlySavings = Math.round(bill * 0.7);
  const annualSavings = monthlySavings * 12;
  const paybackYears = Math.round(netCost / annualSavings * 10) / 10;
  const co2Offset = Math.round(systemSize * 1.5);

  return (
    <section id="calculator" className="py-24 bg-background">
      <div className="container mx-auto px-4 md:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center mb-16"
        >
          <span className="text-sm font-semibold text-primary uppercase tracking-wider">Savings Calculator</span>
          <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold text-foreground mt-3 mb-4">
            See How Much You Can <span className="text-gradient-solar">Save</span>
          </h2>
          <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
            Enter your monthly electricity bill to estimate your solar savings
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, delay: 0.1 }}
          className="max-w-4xl mx-auto"
        >
          <div className="bg-card rounded-2xl border border-border p-8 sm:p-12">
            {/* Slider input */}
            <div className="mb-10">
              <label className="flex items-center justify-between mb-4">
                <span className="font-display text-lg font-semibold text-foreground flex items-center gap-2">
                  <Calculator className="w-5 h-5 text-primary" />
                  Monthly Electricity Bill
                </span>
                <span className="font-display text-3xl font-bold text-gradient-solar">${bill}</span>
              </label>
              <input
                type="range"
                min={50}
                max={500}
                step={10}
                value={bill}
                onChange={(e) => setBill(Number(e.target.value))}
                className="w-full h-2 rounded-full appearance-none cursor-pointer bg-muted accent-primary"
                style={{
                  background: `linear-gradient(to right, hsl(45 100% 51%) 0%, hsl(45 100% 51%) ${((bill - 50) / 450) * 100}%, hsl(var(--muted)) ${((bill - 50) / 450) * 100}%, hsl(var(--muted)) 100%)`,
                }}
              />
              <div className="flex justify-between text-xs text-muted-foreground mt-2">
                <span>$50</span>
                <span>$500</span>
              </div>
            </div>

            {/* Results grid */}
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                {
                  icon: DollarSign,
                  label: "Monthly Savings",
                  value: `$${monthlySavings}`,
                  sub: `$${annualSavings.toLocaleString()}/yr`,
                },
                {
                  icon: Zap,
                  label: "System Size",
                  value: `${systemSize} kW`,
                  sub: `${systemSize * 3} panels approx.`,
                },
                {
                  icon: Calculator,
                  label: "Payback Period",
                  value: `${paybackYears} yrs`,
                  sub: `Net cost: $${netCost.toLocaleString()}`,
                },
                {
                  icon: Leaf,
                  label: "CO₂ Offset",
                  value: `${co2Offset} T`,
                  sub: "tonnes per year",
                },
              ].map((item, i) => (
                <div
                  key={item.label}
                  className="bg-muted/50 rounded-xl p-6 text-center border border-border"
                >
                  <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center mx-auto mb-3">
                    <item.icon className="w-5 h-5 text-primary" />
                  </div>
                  <p className="text-sm text-muted-foreground mb-1">{item.label}</p>
                  <p className="font-display text-2xl font-bold text-foreground">{item.value}</p>
                  <p className="text-xs text-muted-foreground mt-1">{item.sub}</p>
                </div>
              ))}
            </div>

            <div className="mt-8 text-center space-y-3">
              <a
                href="#contact"
                className="inline-flex bg-gradient-solar text-primary-foreground px-8 py-3.5 rounded-lg font-semibold hover:opacity-90 transition-opacity"
              >
                Get Your Custom Quote
              </a>
              <div>
                <Link
                  to="/calculator"
                  className="inline-flex items-center gap-2 text-sm font-medium text-primary hover:text-primary/80 transition-colors"
                >
                  <Calculator className="w-4 h-4" />
                  Open Professional Solar Design Calculator →
                </Link>
              </div>
              <p className="text-xs text-muted-foreground">
                *Estimates based on average solar irradiance. Actual savings may vary.
              </p>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
};

export default SolarCalculator;
