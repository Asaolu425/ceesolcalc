import { useMemo } from "react";
import { motion } from "framer-motion";
import { Package, Sun, Cpu, Battery, Zap, Clock, Settings, Check, Info } from "lucide-react";
import { SOLAR_PANELS, INVERTERS, BATTERIES, type SolarPanel, type Inverter, type BatteryProduct } from "@/lib/solar-equipment";
import { Appliance, SystemConfig, totalRunningLoad, totalDailyEnergy, recommendedInverterW, inverterKva, batteryEnergyWh, batteryCapacityAh, solarSizeRequired, panelsRequired } from "@/lib/solar-calculations";

interface Props {
  appliances: Appliance[];
  config: SystemConfig;
  setConfig: (c: SystemConfig) => void;
}

/** Find the best-fit inverter from catalog based on system sizing */
function findInverter(requiredW: number): Inverter | null {
  return INVERTERS
    .filter(inv => inv.ratedPowerW >= requiredW)
    .sort((a, b) => a.ratedPowerW - b.ratedPowerW)[0] || null;
}

/** Find the best-fit panel from catalog based on config wattage */
function findPanel(panelWattage: number): SolarPanel | null {
  // Exact match first, then closest >= wattage
  return SOLAR_PANELS.find(p => p.watts === panelWattage)
    || SOLAR_PANELS.filter(p => p.watts >= panelWattage).sort((a, b) => a.watts - b.watts)[0]
    || SOLAR_PANELS.sort((a, b) => b.watts - a.watts)[0]
    || null;
}

/** Find the best-fit battery from catalog */
function findBattery(requiredAh: number, voltage: number, batteryType: string): { battery: BatteryProduct; count: number } | null {
  // Filter by type match
  const typeMatch = BATTERIES.filter(b => {
    if (batteryType === "Lithium") return b.type.includes("Lithium");
    if (batteryType === "Gel") return b.type === "Gel";
    if (batteryType === "AGM") return b.type === "AGM";
    if (batteryType === "Tubular") return b.type === "Tubular";
    return true;
  });

  const candidates = typeMatch.length > 0 ? typeMatch : BATTERIES;
  // Sort by capacity descending to minimize count
  const sorted = [...candidates].sort((a, b) => b.capacityAh - a.capacityAh);
  const battery = sorted[0];
  if (!battery) return null;

  const requiredWh = requiredAh * voltage;
  const usablePerBattery = battery.energyKwh * 1000 * (battery.dod / 100);
  const count = Math.max(1, Math.ceil(requiredWh / usablePerBattery));

  return { battery, count };
}

// ─── Equipment Card ─────────────────────────────────────────────
const EquipCard = ({ icon: Icon, title, subtitle, specs, highlight }: {
  icon: typeof Sun; title: string; subtitle: string;
  specs: { label: string; value: string }[];
  highlight?: boolean;
}) => (
  <div className={`rounded-xl border p-5 ${highlight ? "border-primary/30 bg-primary/5" : "border-border bg-card"}`}>
    <div className="flex items-center gap-3 mb-4">
      <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
        <Icon className="w-5 h-5 text-primary" />
      </div>
      <div>
        <p className="font-display font-semibold text-foreground">{title}</p>
        <p className="text-xs text-muted-foreground">{subtitle}</p>
      </div>
    </div>
    <div className="grid grid-cols-2 gap-3">
      {specs.map((s, i) => (
        <div key={i}>
          <p className="text-[10px] text-muted-foreground uppercase">{s.label}</p>
          <p className="font-display text-sm font-bold text-foreground">{s.value}</p>
        </div>
      ))}
    </div>
  </div>
);

const EquipmentSelector = ({ appliances, config, setConfig }: Props) => {
  const load = totalRunningLoad(appliances);
  const daily = totalDailyEnergy(appliances);
  const invW = recommendedInverterW(appliances);
  const invKva2 = inverterKva(invW);
  const batWh = batteryEnergyWh(load, config.backupHours);
  const batAh = batteryCapacityAh(batWh, config.voltage, config.batteryType);
  const solarW = solarSizeRequired(daily, config.peakSunHours, batWh);
  const numPanels = panelsRequired(solarW, config.panelWattage);

  const matched = useMemo(() => {
    if (appliances.length === 0) return null;
    const panel = findPanel(config.panelWattage);
    const inverter = findInverter(invW);
    const batteryResult = findBattery(batAh, config.voltage, config.batteryType);
    return { panel, inverter, batteryResult };
  }, [appliances, config, invW, batAh]);

  if (appliances.length === 0) {
    return (
      <div className="text-center py-16 text-muted-foreground">
        <Package className="w-12 h-12 mx-auto mb-4 opacity-30" />
        <p className="font-display text-lg font-medium">No appliances added</p>
        <p className="text-sm mt-1">Go to Load Sizing to add your appliances, then System Sizing to configure parameters.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* System Sizing Summary */}
      <div className="bg-primary/5 border border-primary/20 rounded-xl p-4">
        <div className="flex items-center gap-2 mb-3">
          <Settings className="w-4 h-4 text-primary" />
          <p className="text-sm font-semibold text-foreground">System Sizing Parameters</p>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="text-center">
            <Zap className="w-4 h-4 text-primary mx-auto mb-1" />
            <p className="text-[10px] text-muted-foreground uppercase">Inverter Need</p>
            <p className="font-display text-sm font-bold text-foreground">{(invW / 1000).toFixed(1)}kW</p>
            <p className="text-[10px] text-muted-foreground">{invKva2} kVA</p>
          </div>
          <div className="text-center">
            <Battery className="w-4 h-4 text-primary mx-auto mb-1" />
            <p className="text-[10px] text-muted-foreground uppercase">Battery Need</p>
            <p className="font-display text-sm font-bold text-foreground">{batAh} Ah</p>
            <p className="text-[10px] text-muted-foreground">{config.voltage}V {config.batteryType}</p>
          </div>
          <div className="text-center">
            <Sun className="w-4 h-4 text-primary mx-auto mb-1" />
            <p className="text-[10px] text-muted-foreground uppercase">Solar Array</p>
            <p className="font-display text-sm font-bold text-foreground">{solarW.toLocaleString()}W</p>
            <p className="text-[10px] text-muted-foreground">{numPanels}× {config.panelWattage}W</p>
          </div>
          <div className="text-center">
            <Clock className="w-4 h-4 text-primary mx-auto mb-1" />
            <p className="text-[10px] text-muted-foreground uppercase">Backup</p>
            <p className="font-display text-sm font-bold text-foreground">{config.backupHours}h</p>
            <p className="text-[10px] text-muted-foreground">{config.peakSunHours}h peak sun</p>
          </div>
        </div>
      </div>

      {/* Matched Equipment */}
      <div>
        <div className="flex items-center gap-2 mb-4">
          <Package className="w-5 h-5 text-primary" />
          <h3 className="font-display text-xl font-semibold text-foreground">Matched Equipment</h3>
        </div>
        <div className="flex items-center gap-2 mb-4 text-xs text-muted-foreground bg-secondary/30 border border-border rounded-lg px-3 py-2">
          <Info className="w-3.5 h-3.5 shrink-0" />
          <span>Equipment is selected based on your System Sizing configuration. Adjust voltage, backup hours, battery type, or panel wattage in the System Sizing tab to change the selection.</span>
        </div>

        <div className="grid md:grid-cols-3 gap-4">
          {/* Panel */}
          {matched?.panel && (
            <EquipCard
              icon={Sun}
              title={`${matched.panel.brand} ${matched.panel.watts}W`}
              subtitle={matched.panel.model}
              highlight
              specs={[
                { label: "Quantity", value: `${numPanels} panels` },
                { label: "Total", value: `${(numPanels * matched.panel.watts / 1000).toFixed(1)} kWp` },
                { label: "Type", value: matched.panel.type },
                { label: "Efficiency", value: `${matched.panel.efficiency}%` },
                { label: "Vmp", value: `${matched.panel.voltage}V` },
                { label: "Warranty", value: `${matched.panel.warranty} yrs` },
              ]}
            />
          )}

          {/* Inverter */}
          {matched?.inverter && (
            <EquipCard
              icon={Cpu}
              title={`${matched.inverter.brand} ${matched.inverter.ratedKva}kVA`}
              subtitle={matched.inverter.model}
              highlight
              specs={[
                { label: "Power", value: `${(matched.inverter.ratedPowerW / 1000).toFixed(1)}kW` },
                { label: "Type", value: matched.inverter.type },
                { label: "MPPT", value: `${matched.inverter.mpptChannels} channels` },
                { label: "Max PV", value: `${matched.inverter.maxPvInputW}W` },
                { label: "Efficiency", value: `${matched.inverter.efficiency}%` },
                { label: "Warranty", value: `${matched.inverter.warranty} yrs` },
              ]}
            />
          )}

          {/* Battery */}
          {matched?.batteryResult && (
            <EquipCard
              icon={Battery}
              title={`${matched.batteryResult.battery.brand} ${matched.batteryResult.battery.capacityAh}Ah`}
              subtitle={matched.batteryResult.battery.model}
              highlight
              specs={[
                { label: "Quantity", value: `${matched.batteryResult.count} units` },
                { label: "Total Energy", value: `${(matched.batteryResult.count * matched.batteryResult.battery.energyKwh).toFixed(1)} kWh` },
                { label: "Type", value: matched.batteryResult.battery.type.replace("Lithium (", "").replace(")", "") },
                { label: "DoD", value: `${matched.batteryResult.battery.dod}%` },
                { label: "Cycles", value: `${matched.batteryResult.battery.cycles.toLocaleString()}` },
                { label: "Warranty", value: `${matched.batteryResult.battery.warranty} yrs` },
              ]}
            />
          )}
        </div>

        {(!matched?.panel || !matched?.inverter || !matched?.batteryResult) && (
          <p className="text-center text-sm text-muted-foreground py-6">
            No matching equipment found for current sizing. Try adjusting system parameters.
          </p>
        )}
      </div>
    </div>
  );
};

export default EquipmentSelector;
