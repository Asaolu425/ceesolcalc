import { useState } from "react";
import { motion } from "framer-motion";
import { Package, Sun, Cpu, Battery, Sparkles, ChevronDown, ChevronUp, Check, Star, Zap, Clock, Settings } from "lucide-react";
import { SOLAR_PANELS, INVERTERS, BATTERIES, autoMatchSystem, type SolarPanel, type Inverter, type BatteryProduct, type SystemRecommendation } from "@/lib/solar-equipment";
import { Appliance, SystemConfig, totalRunningLoad, totalDailyEnergy, recommendedInverterW, inverterKva, batteryEnergyWh, batteryCapacityAh, solarSizeRequired, panelsRequired } from "@/lib/solar-calculations";

interface Props {
  appliances: Appliance[];
  config: SystemConfig;
  setConfig: (c: SystemConfig) => void;
}

const tierColors = {
  Budget: "text-muted-foreground border-border",
  "Mid-Range": "text-primary border-primary/30",
  Premium: "text-accent border-accent/30",
};

const tierBg = {
  Budget: "bg-muted/50",
  "Mid-Range": "bg-primary/5",
  Premium: "bg-accent/5",
};

const TierBadge = ({ tier }: { tier: string }) => (
  <span className={`text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full border ${tierColors[tier as keyof typeof tierColors]}`}>
    {tier}
  </span>
);

// ─── Panel Card ─────────────────────────────────────────────────
const PanelCard = ({ panel, selected, onSelect }: { panel: SolarPanel; selected: boolean; onSelect: () => void }) => (
  <button
    onClick={onSelect}
    className={`w-full text-left p-4 rounded-xl border transition-all duration-200 ${
      selected ? "border-primary bg-primary/5 glow-green-sm" : "border-border bg-card hover:border-primary/20"
    }`}
  >
    <div className="flex items-start justify-between mb-2">
      <div>
        <p className="font-display font-semibold text-foreground text-sm">{panel.brand}</p>
        <p className="text-xs text-muted-foreground">{panel.model}</p>
      </div>
      <div className="flex items-center gap-2">
        <TierBadge tier={panel.tier} />
        {selected && <Check className="w-4 h-4 text-primary" />}
      </div>
    </div>
    <div className="grid grid-cols-3 gap-2 mt-3">
      <div>
        <p className="text-[10px] text-muted-foreground">Watts</p>
        <p className="font-display text-base font-bold text-primary">{panel.watts}W</p>
      </div>
      <div>
        <p className="text-[10px] text-muted-foreground">Efficiency</p>
        <p className="font-display text-base font-bold text-foreground">{panel.efficiency}%</p>
      </div>
      <div>
        <p className="text-[10px] text-muted-foreground">Type</p>
        <p className="font-display text-base font-bold text-foreground">{panel.type}</p>
      </div>
    </div>
    <div className="flex items-center gap-3 mt-2 text-[10px] text-muted-foreground">
      <span>Vmp: {panel.voltage}V</span>
      <span>Imp: {panel.current}A</span>
      <span>{panel.warranty}yr warranty</span>
    </div>
  </button>
);

// ─── Inverter Card ──────────────────────────────────────────────
const InverterCard = ({ inverter, selected, onSelect }: { inverter: Inverter; selected: boolean; onSelect: () => void }) => (
  <button
    onClick={onSelect}
    className={`w-full text-left p-4 rounded-xl border transition-all duration-200 ${
      selected ? "border-primary bg-primary/5 glow-green-sm" : "border-border bg-card hover:border-primary/20"
    }`}
  >
    <div className="flex items-start justify-between mb-2">
      <div>
        <p className="font-display font-semibold text-foreground text-sm">{inverter.brand}</p>
        <p className="text-xs text-muted-foreground">{inverter.model}</p>
      </div>
      <div className="flex items-center gap-2">
        <TierBadge tier={inverter.tier} />
        {selected && <Check className="w-4 h-4 text-primary" />}
      </div>
    </div>
    <div className="grid grid-cols-3 gap-2 mt-3">
      <div>
        <p className="text-[10px] text-muted-foreground">Power</p>
        <p className="font-display text-base font-bold text-primary">{(inverter.ratedPowerW / 1000).toFixed(1)}kW</p>
      </div>
      <div>
        <p className="text-[10px] text-muted-foreground">kVA</p>
        <p className="font-display text-base font-bold text-foreground">{inverter.ratedKva}</p>
      </div>
      <div>
        <p className="text-[10px] text-muted-foreground">Type</p>
        <p className="font-display text-base font-bold text-foreground">{inverter.type}</p>
      </div>
    </div>
    <div className="flex items-center gap-3 mt-2 text-[10px] text-muted-foreground">
      <span>PV: {inverter.maxPvInputW}W max</span>
      <span>{inverter.mpptChannels} MPPT</span>
      <span>Eff: {inverter.efficiency}%</span>
    </div>
  </button>
);

// ─── Battery Card ───────────────────────────────────────────────
const BatteryCard = ({ battery, selected, onSelect }: { battery: BatteryProduct; selected: boolean; onSelect: () => void }) => (
  <button
    onClick={onSelect}
    className={`w-full text-left p-4 rounded-xl border transition-all duration-200 ${
      selected ? "border-primary bg-primary/5 glow-green-sm" : "border-border bg-card hover:border-primary/20"
    }`}
  >
    <div className="flex items-start justify-between mb-2">
      <div>
        <p className="font-display font-semibold text-foreground text-sm">{battery.brand}</p>
        <p className="text-xs text-muted-foreground">{battery.model}</p>
      </div>
      <div className="flex items-center gap-2">
        <TierBadge tier={battery.tier} />
        {selected && <Check className="w-4 h-4 text-primary" />}
      </div>
    </div>
    <div className="grid grid-cols-3 gap-2 mt-3">
      <div>
        <p className="text-[10px] text-muted-foreground">Capacity</p>
        <p className="font-display text-base font-bold text-primary">{battery.capacityAh}Ah</p>
      </div>
      <div>
        <p className="text-[10px] text-muted-foreground">Energy</p>
        <p className="font-display text-base font-bold text-foreground">{battery.energyKwh}kWh</p>
      </div>
      <div>
        <p className="text-[10px] text-muted-foreground">Type</p>
        <p className="font-display text-xs font-bold text-foreground">{battery.type.replace("Lithium (", "").replace(")", "")}</p>
      </div>
    </div>
    <div className="flex items-center gap-3 mt-2 text-[10px] text-muted-foreground">
      <span>{battery.voltage}V</span>
      <span>DoD: {battery.dod}%</span>
      <span>{battery.cycles} cycles</span>
      <span>{battery.warranty}yr</span>
    </div>
  </button>
);

// ─── Recommendation Card ────────────────────────────────────────
const RecommendationCard = ({ rec, index }: { rec: SystemRecommendation; index: number }) => {
  const [expanded, setExpanded] = useState(false);
  const labels = { Budget: "Value Pick", "Mid-Range": "Best Balance", Premium: "Top Performance" };

  return (
    <div className={`rounded-xl border p-5 ${tierBg[rec.tier]} ${tierColors[rec.tier]}`}>
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          {index === 1 && <Star className="w-4 h-4 text-primary fill-primary" />}
          <p className="font-display font-bold text-foreground">{labels[rec.tier]}</p>
        </div>
        <TierBadge tier={rec.tier} />
      </div>

      <div className="grid grid-cols-3 gap-3 mb-3">
        <div className="text-center">
          <Sun className="w-4 h-4 text-primary mx-auto mb-1" />
          <p className="text-[10px] text-muted-foreground">Solar</p>
          <p className="font-display text-sm font-bold text-foreground">{rec.totalSolarW}W</p>
          <p className="text-[10px] text-muted-foreground">{rec.panelCount}× {rec.panel.watts}W</p>
          
        </div>
        <div className="text-center">
          <Cpu className="w-4 h-4 text-primary mx-auto mb-1" />
          <p className="text-[10px] text-muted-foreground">Inverter</p>
          <p className="font-display text-sm font-bold text-foreground">{(rec.inverter.ratedPowerW / 1000).toFixed(1)}kW</p>
          <p className="text-[10px] text-muted-foreground">{rec.inverter.type}</p>
          
        </div>
        <div className="text-center">
          <Battery className="w-4 h-4 text-primary mx-auto mb-1" />
          <p className="text-[10px] text-muted-foreground">Battery</p>
          <p className="font-display text-sm font-bold text-foreground">{rec.totalStorageKwh}kWh</p>
          <p className="text-[10px] text-muted-foreground">{rec.batteryCount}× {rec.battery.energyKwh}kWh</p>
          
        </div>
      </div>


      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center justify-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors py-1"
      >
        {expanded ? "Hide" : "Show"} details
        {expanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
      </button>

      {expanded && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          className="mt-3 space-y-2 text-xs text-muted-foreground border-t border-border pt-3"
        >
          <p><span className="text-foreground font-medium">Panel:</span> {rec.panel.brand} {rec.panel.model} — {rec.panel.type}, {rec.panel.efficiency}% eff, {rec.panel.warranty}yr warranty</p>
          <p><span className="text-foreground font-medium">Inverter:</span> {rec.inverter.brand} {rec.inverter.model} — {rec.inverter.ratedKva}kVA, {rec.inverter.mpptChannels} MPPT, {rec.inverter.efficiency}% eff</p>
          <p><span className="text-foreground font-medium">Battery:</span> {rec.battery.brand} {rec.battery.model} — {rec.battery.type}, {rec.battery.dod}% DoD, {rec.battery.cycles} cycles, {rec.battery.warranty}yr warranty</p>
        </motion.div>
      )}
    </div>
  );
};

// ─── Main Component ─────────────────────────────────────────────
type SubTab = "panels" | "inverters" | "batteries" | "auto-match";

const EquipmentSelector = ({ appliances, config, setConfig }: Props) => {
  const [subTab, setSubTab] = useState<SubTab>("auto-match");
  const [selectedPanel, setSelectedPanel] = useState<string>("");
  const [selectedInverter, setSelectedInverter] = useState<string>("");
  const [selectedBattery, setSelectedBattery] = useState<string>("");
  const [tierFilter, setTierFilter] = useState<string>("all");

  const load = totalRunningLoad(appliances);
  const daily = totalDailyEnergy(appliances);
  const invW = recommendedInverterW(appliances);
  const invKva2 = inverterKva(invW);
  const batWh = batteryEnergyWh(load, config.backupHours);
  const batAh = batteryCapacityAh(batWh, config.voltage, config.batteryType);
  const solarW = solarSizeRequired(daily, config.peakSunHours, batWh);
  const numPanels = panelsRequired(solarW, config.panelWattage);
  const recommendations = appliances.length > 0
    ? autoMatchSystem(load, daily, config.backupHours, config.peakSunHours)
    : [];

  const filterByTier = <T extends { tier: string }>(items: T[]) =>
    tierFilter === "all" ? items : items.filter((i) => i.tier === tierFilter);

  const handleSelectPanel = (panel: SolarPanel) => {
    setSelectedPanel(panel.id);
    setConfig({ ...config, panelWattage: panel.watts });
  };

  const subTabs = [
    { id: "auto-match" as SubTab, label: "Auto-Match", icon: Sparkles },
    { id: "panels" as SubTab, label: "Panels", icon: Sun },
    { id: "inverters" as SubTab, label: "Inverters", icon: Cpu },
    { id: "batteries" as SubTab, label: "Batteries", icon: Battery },
  ];

  return (
    <div className="space-y-6">
      {/* System Sizing Requirements */}
      {appliances.length > 0 && (
        <div className="bg-primary/5 border border-primary/20 rounded-xl p-4">
          <div className="flex items-center gap-2 mb-3">
            <Settings className="w-4 h-4 text-primary" />
            <p className="text-sm font-semibold text-foreground">System Sizing Requirements</p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="text-center">
              <Zap className="w-4 h-4 text-primary mx-auto mb-1" />
              <p className="text-[10px] text-muted-foreground uppercase">Inverter</p>
              <p className="font-display text-sm font-bold text-foreground">{(invW / 1000).toFixed(1)}kW</p>
              <p className="text-[10px] text-muted-foreground">{invKva2} kVA</p>
            </div>
            <div className="text-center">
              <Battery className="w-4 h-4 text-primary mx-auto mb-1" />
              <p className="text-[10px] text-muted-foreground uppercase">Battery</p>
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
              <p className="text-[10px] text-muted-foreground">{config.peakSunHours}h sun</p>
            </div>
          </div>
          <p className="text-[10px] text-muted-foreground mt-2 text-center">Equipment below is matched to these system sizing parameters</p>
        </div>
      )}

      <div className="flex items-center gap-2 mb-2">
        <Package className="w-5 h-5 text-primary" />
        <h3 className="font-display text-xl font-semibold text-foreground">Equipment Catalog</h3>
      </div>

      {/* Sub-tabs */}
      <div className="flex flex-wrap gap-2">
        {subTabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setSubTab(tab.id)}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium transition-all ${
              subTab === tab.id
                ? "bg-gradient-solar text-primary-foreground"
                : "bg-secondary/50 border border-border text-muted-foreground hover:text-foreground"
            }`}
          >
            <tab.icon className="w-3.5 h-3.5" />
            {tab.label}
          </button>
        ))}
      </div>

      {/* Auto-Match */}
      {subTab === "auto-match" && (
        <div className="space-y-4">
          {appliances.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <Sparkles className="w-10 h-10 mx-auto mb-3 opacity-30" />
              <p className="font-medium">Add appliances first</p>
              <p className="text-sm">Go to Load Sizing to add your appliances, then come back for auto-matched recommendations.</p>
            </div>
          ) : (
            <>
              <div className="bg-secondary/50 border border-border rounded-xl p-4">
                <p className="text-sm text-muted-foreground mb-1">Based on your load analysis:</p>
                <p className="text-sm text-foreground">
                  <span className="font-semibold text-primary">{load.toLocaleString()}W</span> peak load,{" "}
                  <span className="font-semibold text-primary">{Math.round(daily / 1000)}kWh</span>/day,{" "}
                  <span className="font-semibold">{config.backupHours}h</span> backup,{" "}
                  <span className="font-semibold">{config.peakSunHours}h</span> peak sun
                </p>
              </div>

              <div className="grid md:grid-cols-3 gap-4">
                {recommendations.map((rec, i) => (
                  <RecommendationCard key={rec.tier} rec={rec} index={i} />
                ))}
              </div>
              {recommendations.length === 0 && (
                <p className="text-center text-sm text-muted-foreground py-8">
                  No matching equipment found for this load. Try adjusting your appliances or backup hours.
                </p>
              )}
            </>
          )}
        </div>
      )}

      {/* Catalog views */}
      {subTab !== "auto-match" && (
        <>
          {/* Tier filter */}
          <div className="flex gap-2">
            {["all", "Budget", "Mid-Range", "Premium"].map((tier) => (
              <button
                key={tier}
                onClick={() => setTierFilter(tier)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                  tierFilter === tier
                    ? "bg-primary/10 text-primary border border-primary/20"
                    : "bg-secondary/50 border border-border text-muted-foreground hover:text-foreground"
                }`}
              >
                {tier === "all" ? "All Tiers" : tier}
              </button>
            ))}
          </div>

          {/* Panels */}
          {subTab === "panels" && (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {filterByTier(SOLAR_PANELS).map((panel) => (
                <PanelCard
                  key={panel.id}
                  panel={panel}
                  selected={selectedPanel === panel.id}
                  onSelect={() => handleSelectPanel(panel)}
                />
              ))}
            </div>
          )}

          {/* Inverters */}
          {subTab === "inverters" && (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {filterByTier(INVERTERS).map((inverter) => (
                <InverterCard
                  key={inverter.id}
                  inverter={inverter}
                  selected={selectedInverter === inverter.id}
                  onSelect={() => setSelectedInverter(inverter.id)}
                />
              ))}
            </div>
          )}

          {/* Batteries */}
          {subTab === "batteries" && (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {filterByTier(BATTERIES).map((battery) => (
                <BatteryCard
                  key={battery.id}
                  battery={battery}
                  selected={selectedBattery === battery.id}
                  onSelect={() => setSelectedBattery(battery.id)}
                />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default EquipmentSelector;
