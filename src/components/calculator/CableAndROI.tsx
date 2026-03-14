import { SystemConfig, SystemVoltage, recommendedCableSize, voltageDrop } from "@/lib/solar-calculations";
import { Cable, DollarSign } from "lucide-react";

interface Props {
  config: SystemConfig;
  setConfig: (c: SystemConfig) => void;
  dailyEnergyKwh: number;
}

const NumberField = ({ label, value, min, max, step, unit, onChange }: { label: string; value: number; min: number; max: number; step?: number; unit?: string; onChange: (v: number) => void }) => (
  <div>
    <label className="text-xs text-muted-foreground uppercase tracking-wider block mb-1.5">{label}</label>
    <div className="relative">
      <input
        type="number"
        min={min}
        max={max}
        step={step || 1}
        value={value}
        onChange={(e) => onChange(Math.max(min, Math.min(max, Number(e.target.value))))}
        className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground text-sm pr-12"
      />
      {unit && <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">{unit}</span>}
    </div>
  </div>
);

const SelectField = ({ label, value, options, onChange }: { label: string; value: string | number; options: { label: string; value: string | number }[]; onChange: (v: string) => void }) => (
  <div>
    <label className="text-xs text-muted-foreground uppercase tracking-wider block mb-1.5">{label}</label>
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground text-sm"
    >
      {options.map((o) => (
        <option key={o.value} value={o.value}>{o.label}</option>
      ))}
    </select>
  </div>
);

const CableAndROI = ({ config, setConfig, dailyEnergyKwh }: Props) => {
  const cable = recommendedCableSize(config.cableCurrentAmps);
  const vDrop = voltageDrop(config.cableCurrentAmps, config.cableLengthMeters, cable.mm2, config.cableVoltage);

  const monthlySavings = dailyEnergyKwh * 30 * config.electricityCostPerKwh;
  const annualSavings = monthlySavings * 12;
  const paybackMonths = annualSavings > 0 ? Math.ceil(config.systemCost / monthlySavings) : 0;
  const paybackYears = (paybackMonths / 12).toFixed(1);
  const roi25yr = annualSavings * 25 - config.systemCost;

  return (
    <div className="space-y-8">
      {/* Cable Sizing */}
      <div>
        <h3 className="font-display text-lg font-semibold text-foreground flex items-center gap-2 mb-4">
          <Cable className="w-5 h-5 text-primary" /> Cable Size Calculator
        </h3>
        <div className="grid sm:grid-cols-3 gap-4 mb-5">
          <NumberField label="Current" value={config.cableCurrentAmps} min={1} max={200} unit="A" onChange={(v) => setConfig({ ...config, cableCurrentAmps: v })} />
          <NumberField label="Cable Length" value={config.cableLengthMeters} min={1} max={500} unit="m" onChange={(v) => setConfig({ ...config, cableLengthMeters: v })} />
          <SelectField
            label="System Voltage"
            value={config.cableVoltage}
            options={[
              { label: "12V", value: 12 },
              { label: "24V", value: 24 },
              { label: "48V", value: 48 },
            ]}
            onChange={(v) => setConfig({ ...config, cableVoltage: Number(v) as SystemVoltage })}
          />
        </div>
        <div className="bg-card border border-border rounded-xl p-6">
          <div className="grid grid-cols-3 gap-6 text-center">
            <div>
              <p className="text-xs text-muted-foreground mb-1">Recommended Size</p>
              <p className="font-display text-2xl font-bold text-foreground">{cable.mm2} mm²</p>
              <p className="text-xs text-muted-foreground">{cable.awg}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground mb-1">Voltage Drop</p>
              <p className={`font-display text-2xl font-bold ${vDrop > 5 ? "text-destructive" : vDrop > 3 ? "text-solar-warm" : "text-accent"}`}>
                {vDrop}%
              </p>
              <p className="text-xs text-muted-foreground">{vDrop > 5 ? "Too high!" : vDrop > 3 ? "Marginal" : "Acceptable"}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground mb-1">For Current</p>
              <p className="font-display text-2xl font-bold text-foreground">{config.cableCurrentAmps} A</p>
              <p className="text-xs text-muted-foreground">{config.cableLengthMeters}m run</p>
            </div>
          </div>
        </div>
      </div>

      {/* ROI Calculator */}
      <div>
        <h3 className="font-display text-lg font-semibold text-foreground flex items-center gap-2 mb-4">
          <DollarSign className="w-5 h-5 text-primary" /> Solar ROI & Payback
        </h3>
        <div className="grid sm:grid-cols-2 gap-4 mb-5">
          <NumberField label="System Cost" value={config.systemCost} min={0} max={500000} step={100} unit="$" onChange={(v) => setConfig({ ...config, systemCost: v })} />
          <NumberField label="Electricity Cost" value={config.electricityCostPerKwh} min={0.01} max={2} step={0.01} unit="$/kWh" onChange={(v) => setConfig({ ...config, electricityCostPerKwh: v })} />
        </div>
        <div className="bg-card border border-border rounded-xl p-6">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-center">
            <div>
              <p className="text-xs text-muted-foreground mb-1">Monthly Savings</p>
              <p className="font-display text-xl font-bold text-accent">${Math.round(monthlySavings).toLocaleString()}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground mb-1">Annual Savings</p>
              <p className="font-display text-xl font-bold text-accent">${Math.round(annualSavings).toLocaleString()}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground mb-1">Payback Period</p>
              <p className="font-display text-xl font-bold text-primary">{paybackYears} yrs</p>
              <p className="text-xs text-muted-foreground">{paybackMonths} months</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground mb-1">25yr Net Profit</p>
              <p className={`font-display text-xl font-bold ${roi25yr > 0 ? "text-accent" : "text-destructive"}`}>
                ${Math.round(roi25yr).toLocaleString()}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CableAndROI;
