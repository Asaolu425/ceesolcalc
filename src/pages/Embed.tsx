import { useEffect, useMemo, useRef, useState } from "react";
import { Zap, Settings, Package, Cable, LayoutDashboard } from "lucide-react";
import {
  Appliance,
  SystemConfig,
  DEFAULT_CONFIG,
  totalDailyEnergy,
  totalRunningLoad,
  recommendedInverterW,
  inverterKva,
  batteryEnergyWh,
  batteryCapacityAh,
  batteryStorageKwh,
  solarSizeRequired,
  panelsRequired,
} from "@/lib/solar-calculations";
import LoadSizing from "@/components/calculator/LoadSizing";
import SystemSizing from "@/components/calculator/SystemSizing";
import EquipmentSelector from "@/components/calculator/EquipmentSelector";
import CableAndROI from "@/components/calculator/CableAndROI";
import Dashboard from "@/components/calculator/Dashboard";
import {
  CeeSolCalcResult,
  HEIGHT_MESSAGE_TYPE,
  READY_MESSAGE_TYPE,
  RESULT_MESSAGE_TYPE,
  postToParent,
} from "@/lib/embed";

const tabs = [
  { id: "load", label: "Load", icon: Zap },
  { id: "system", label: "System", icon: Settings },
  { id: "equipment", label: "Equipment", icon: Package },
  { id: "cable", label: "Cable", icon: Cable },
  { id: "results", label: "Results", icon: LayoutDashboard },
] as const;

type TabId = (typeof tabs)[number]["id"];

const Embed = () => {
  const [activeTab, setActiveTab] = useState<TabId>("load");
  const [appliances, setAppliances] = useState<Appliance[]>([]);
  const [config, setConfig] = useState<SystemConfig>(DEFAULT_CONFIG);
  const rootRef = useRef<HTMLDivElement>(null);

  const dailyKwh = totalDailyEnergy(appliances) / 1000;

  // Derived results, straight from the existing calculation engine
  const result = useMemo<CeeSolCalcResult | null>(() => {
    if (appliances.length === 0) return null;
    const load = totalRunningLoad(appliances);
    const dailyWh = totalDailyEnergy(appliances);
    const invW = recommendedInverterW(appliances);
    const kva = inverterKva(invW);
    const batWh = batteryEnergyWh(load, config.backupHours);
    const batAh = batteryCapacityAh(batWh, config.voltage, config.batteryType);
    const batKwh = batteryStorageKwh(batAh, config.voltage);
    const solarW = solarSizeRequired(dailyWh, config.peakSunHours, batWh);
    const panelQty = panelsRequired(solarW, config.panelWattage);
    const arrayW = panelQty * config.panelWattage;
    const controllerA = Math.ceil(arrayW / config.voltage / 10) * 10;

    return {
      inverter: `${kva} kVA / ${config.voltage}V inverter`,
      inverter_capacity: `${kva} kVA`,
      inverter_watts: invW,
      panel_quantity: panelQty,
      panel_wattage: config.panelWattage,
      total_pv_capacity: `${(arrayW / 1000).toFixed(2)} kW`,
      battery_capacity: `${batAh} Ah @ ${config.voltage}V (${batKwh.toFixed(2)} kWh, ${config.batteryType})`,
      charge_controller: `MPPT ${controllerA}A @ ${config.voltage}V`,
      estimated_daily_energy: `${(dailyWh / 1000).toFixed(2)} kWh/day`,
      recommended_system: `${panelQty} x ${config.panelWattage}W panels + ${kva} kVA inverter + ${batKwh.toFixed(1)} kWh battery`,
    };
  }, [appliances, config]);

  // Announce readiness to the parent page
  useEffect(() => {
    postToParent(READY_MESSAGE_TYPE);
  }, []);

  // Push results to the parent whenever the calculation changes (null once the list is empty)
  useEffect(() => {
    postToParent(RESULT_MESSAGE_TYPE, result);
  }, [result]);

  // Keep the parent iframe sized to the content
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const send = () =>
      postToParent(HEIGHT_MESSAGE_TYPE, { height: Math.ceil(el.scrollHeight) });
    send();
    const ro = new ResizeObserver(send);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <div ref={rootRef} className="min-h-screen w-full bg-background overflow-x-hidden">
      <div className="w-full max-w-full px-3 sm:px-5 py-4">
        <div className="flex overflow-x-auto gap-1.5 mb-4 pb-1 scrollbar-hide">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs sm:text-sm font-medium transition-all whitespace-nowrap shrink-0 ${
                activeTab === tab.id
                  ? "bg-gradient-solar text-primary-foreground shadow-md"
                  : "bg-card border border-border text-muted-foreground hover:text-foreground hover:border-primary/30"
              }`}
            >
              <tab.icon className="w-3.5 h-3.5" />
              {tab.label}
            </button>
          ))}
        </div>

        {appliances.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-4 text-xs sm:text-sm">
            <span className="bg-secondary/50 border border-border rounded-lg px-3 py-1.5">
              <span className="text-muted-foreground">Appliances:</span>{" "}
              <span className="font-semibold text-foreground">{appliances.length}</span>
            </span>
            <span className="bg-secondary/50 border border-border rounded-lg px-3 py-1.5">
              <span className="text-muted-foreground">Daily:</span>{" "}
              <span className="font-semibold text-primary">{dailyKwh.toFixed(1)} kWh</span>
            </span>
          </div>
        )}

        <div className="bg-card rounded-xl border border-border p-3 sm:p-5 w-full max-w-full overflow-x-hidden">
          {activeTab === "load" && (
            <LoadSizing appliances={appliances} setAppliances={setAppliances} />
          )}
          {activeTab === "system" && (
            <SystemSizing appliances={appliances} config={config} setConfig={setConfig} />
          )}
          {activeTab === "equipment" && (
            <EquipmentSelector appliances={appliances} config={config} setConfig={setConfig} />
          )}
          {activeTab === "cable" && (
            <CableAndROI config={config} setConfig={setConfig} dailyEnergyKwh={dailyKwh} />
          )}
          {activeTab === "results" && <Dashboard appliances={appliances} config={config} />}
        </div>
      </div>
    </div>
  );
};

export default Embed;
