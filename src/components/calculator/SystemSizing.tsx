import { useState, useEffect } from "react";
import { Appliance, SystemConfig, SystemVoltage, BatteryType, totalRunningLoad, totalSurgeLoad, hasMotorLoads, totalDailyEnergy, recommendedInverterW, inverterKva, batteryEnergyWh, batteryCapacityAh, batteryStorageKwh, backupTime, solarSizeRequired, panelsRequired, solarDailyProduction, solarRechargeTime } from "@/lib/solar-calculations";
import { NIGERIA_SOLAR_DATA, findNearestState, type NigeriaStateData } from "@/lib/nigeria-solar-data";
import { Cpu, Battery, Sun, Clock, MapPin, Locate } from "lucide-react";

interface Props {
  appliances: Appliance[];
  config: SystemConfig;
  setConfig: (c: SystemConfig) => void;
}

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

const ResultCard = ({ icon: Icon, label, value, sub }: { icon: React.ElementType; label: string; value: string; sub?: string }) => (
  <div className="bg-card border border-border rounded-xl p-5 text-center">
    <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center mx-auto mb-2">
      <Icon className="w-4 h-4 text-primary" />
    </div>
    <p className="text-xs text-muted-foreground mb-1">{label}</p>
    <p className="font-display text-xl font-bold text-foreground">{value}</p>
    {sub && <p className="text-xs text-muted-foreground mt-0.5">{sub}</p>}
  </div>
);

const SystemSizing = ({ appliances, config, setConfig }: Props) => {
  const [detectedState, setDetectedState] = useState<NigeriaStateData | null>(null);
  const [selectedState, setSelectedState] = useState<string>("");
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState<string>("");

  const detectLocation = () => {
    if (!navigator.geolocation) {
      setLocationError("Geolocation not supported by your browser");
      return;
    }

    setLocating(true);
    setLocationError("");

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        const nearest = findNearestState(latitude, longitude);
        if (nearest) {
          setDetectedState(nearest);
          setSelectedState(nearest.state);
          setConfig({ ...config, peakSunHours: nearest.peakSunHours });
        } else {
          setLocationError("Location detected is outside Nigeria. Select a state manually.");
        }
        setLocating(false);
      },
      (error) => {
        setLocationError(
          error.code === 1
            ? "Location access denied. Please select a state manually."
            : "Could not detect location. Please select a state manually."
        );
        setLocating(false);
      },
      { enableHighAccuracy: false, timeout: 10000 }
    );
  };

  const handleStateChange = (stateName: string) => {
    setSelectedState(stateName);
    const stateData = NIGERIA_SOLAR_DATA.find((s) => s.state === stateName);
    if (stateData) {
      setConfig({ ...config, peakSunHours: stateData.peakSunHours });
    }
  };

  // Auto-detect on mount
  useEffect(() => {
    if (!detectedState && !selectedState) {
      detectLocation();
    }
  }, []);

  const load = totalRunningLoad(appliances);
  const surge = totalSurgeLoad(appliances);
  const hasMotors = hasMotorLoads(appliances);
  const daily = totalDailyEnergy(appliances);
  const invW = recommendedInverterW(appliances);
  const invKva = inverterKva(invW);
  const batEnergyWh = batteryEnergyWh(load, config.backupHours);
  const batAh = batteryCapacityAh(batEnergyWh, config.voltage, config.batteryType);
  const batKwh = batteryStorageKwh(batAh, config.voltage);
  const solarW = solarSizeRequired(daily, config.peakSunHours, batEnergyWh);
  const numPanels = panelsRequired(solarW, config.panelWattage);
  const actualSolarW = numPanels * config.panelWattage;
  const solarProd = solarDailyProduction(actualSolarW, config.peakSunHours);
  const rechargeH = solarRechargeTime(batEnergyWh, actualSolarW);

  const manualBatWh = config.manualBatteryAh * config.manualBatteryVoltage;
  const manualBackup = backupTime(config.manualBatteryAh, config.manualBatteryVoltage, config.batteryType, load);

  // Sorted states for dropdown
  const stateOptions = NIGERIA_SOLAR_DATA
    .slice()
    .sort((a, b) => a.state.localeCompare(b.state))
    .map((s) => ({
      label: `${s.state} — ${s.peakSunHours}h (${s.zone})`,
      value: s.state,
    }));

  return (
    <div className="space-y-8">
      {/* Inverter */}
      <div>
        <h3 className="font-display text-lg font-semibold text-foreground flex items-center gap-2 mb-4">
          <Cpu className="w-5 h-5 text-primary" /> Inverter Recommendation
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <ResultCard icon={Cpu} label="Running Load" value={`${load.toLocaleString()} W`} />
          <ResultCard icon={Cpu} label="Surge Load" value={`${surge.toLocaleString()} W`} sub={hasMotors ? "1.5× motor loads" : "No motors"} />
          <ResultCard icon={Cpu} label="Recommended" value={`${invW.toLocaleString()} W`} sub={hasMotors ? "Surge-based + 20%" : "20% buffer"} />
          <ResultCard icon={Cpu} label="Rating (kVA)" value={`${invKva} kVA`} sub="PF = 0.8" />
        </div>
      </div>

      {/* Battery Sizing */}
      <div>
        <h3 className="font-display text-lg font-semibold text-foreground flex items-center gap-2 mb-4">
          <Battery className="w-5 h-5 text-primary" /> Battery Sizing
        </h3>
        <div className="grid sm:grid-cols-3 gap-4 mb-5">
          <SelectField
            label="System Voltage"
            value={config.voltage}
            options={[
              { label: "12V", value: 12 },
              { label: "24V", value: 24 },
              { label: "48V", value: 48 },
            ]}
            onChange={(v) => setConfig({ ...config, voltage: Number(v) as SystemVoltage })}
          />
          <NumberField label="Backup Hours" value={config.backupHours} min={1} max={48} unit="hrs" onChange={(v) => setConfig({ ...config, backupHours: v })} />
          <SelectField
            label="Battery Type"
            value={config.batteryType}
            options={[
              { label: "Lithium (90% DoD)", value: "lithium" },
              { label: "Lead-Acid (50% DoD)", value: "lead-acid" },
            ]}
            onChange={(v) => setConfig({ ...config, batteryType: v as BatteryType })}
          />
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
          <ResultCard icon={Battery} label="Energy Required" value={`${batEnergyWh.toLocaleString()} Wh`} />
          <ResultCard icon={Battery} label="Battery Capacity" value={`${batAh} Ah`} sub={`${config.voltage}V system`} />
          <ResultCard icon={Battery} label="Storage" value={`${batKwh} kWh`} />
        </div>
      </div>

      {/* Backup Time Simulator */}
      <div>
        <h3 className="font-display text-lg font-semibold text-foreground flex items-center gap-2 mb-4">
          <Clock className="w-5 h-5 text-primary" /> Backup Time Simulator
        </h3>
        <p className="text-sm text-muted-foreground mb-4">Enter your actual battery specs to estimate backup duration.</p>
        <div className="grid sm:grid-cols-3 gap-4 mb-5">
          <NumberField label="Battery Ah" value={config.manualBatteryAh} min={1} max={10000} unit="Ah" onChange={(v) => setConfig({ ...config, manualBatteryAh: v })} />
          <SelectField
            label="Battery Voltage"
            value={config.manualBatteryVoltage}
            options={[
              { label: "12V", value: 12 },
              { label: "24V", value: 24 },
              { label: "48V", value: 48 },
            ]}
            onChange={(v) => setConfig({ ...config, manualBatteryVoltage: Number(v) as SystemVoltage })}
          />
          <ResultCard icon={Clock} label="Estimated Backup" value={`${manualBackup} hrs`} sub={`${Math.round(manualBatWh / 1000)} kWh total`} />
        </div>
      </div>

      {/* Solar Panel Sizing */}
      <div>
        <h3 className="font-display text-lg font-semibold text-foreground flex items-center gap-2 mb-4">
          <Sun className="w-5 h-5 text-primary" /> Solar Panel Sizing
        </h3>

        {/* Location-based Peak Sun Hours */}
        <div className="bg-secondary/50 border border-border rounded-xl p-5 mb-5">
          <div className="flex items-center gap-2 mb-3">
            <MapPin className="w-4 h-4 text-primary" />
            <p className="text-sm font-semibold text-foreground">Location & Peak Sun Hours (Nigeria)</p>
          </div>

          <div className="grid sm:grid-cols-2 gap-4 mb-3">
            <div>
              <label className="text-xs text-muted-foreground uppercase tracking-wider block mb-1.5">Select State</label>
              <select
                value={selectedState}
                onChange={(e) => handleStateChange(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground text-sm"
              >
                <option value="">— Select a state —</option>
                {stateOptions.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs text-muted-foreground uppercase tracking-wider block mb-1.5">Or detect automatically</label>
              <button
                onClick={detectLocation}
                disabled={locating}
                className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-primary/20 bg-primary/5 text-primary text-sm font-medium hover:bg-primary/10 transition-colors disabled:opacity-50"
              >
                <Locate className={`w-4 h-4 ${locating ? "animate-spin" : ""}`} />
                {locating ? "Detecting..." : "Detect My Location"}
              </button>
            </div>
          </div>

          {/* Detection result */}
          {detectedState && (
            <div className="flex items-center gap-2 p-2.5 rounded-lg bg-primary/10 border border-primary/20 text-sm">
              <MapPin className="w-4 h-4 text-primary shrink-0" />
              <span className="text-foreground">
                Detected: <span className="font-semibold text-primary">{detectedState.state}</span> ({detectedState.zone}) — <span className="font-semibold">{detectedState.peakSunHours}h</span> peak sun
              </span>
            </div>
          )}

          {locationError && (
            <p className="text-xs text-destructive mt-2">{locationError}</p>
          )}

          {selectedState && (
            <div className="mt-3 grid grid-cols-3 gap-3">
              <div className="text-center">
                <p className="text-[10px] text-muted-foreground uppercase">State</p>
                <p className="font-display text-sm font-bold text-foreground">{selectedState}</p>
              </div>
              <div className="text-center">
                <p className="text-[10px] text-muted-foreground uppercase">Zone</p>
                <p className="font-display text-sm font-bold text-foreground">
                  {NIGERIA_SOLAR_DATA.find((s) => s.state === selectedState)?.zone}
                </p>
              </div>
              <div className="text-center">
                <p className="text-[10px] text-muted-foreground uppercase">Peak Sun Hours</p>
                <p className="font-display text-sm font-bold text-primary">{config.peakSunHours}h/day</p>
              </div>
            </div>
          )}
        </div>

        <div className="grid sm:grid-cols-2 gap-4 mb-5">
          <NumberField label="Peak Sun Hours" value={config.peakSunHours} min={1} max={10} step={0.1} unit="hrs" onChange={(v) => setConfig({ ...config, peakSunHours: v })} />
          <NumberField label="Panel Wattage" value={config.panelWattage} min={50} max={1000} unit="W" onChange={(v) => setConfig({ ...config, panelWattage: v })} />
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <ResultCard icon={Sun} label="Array Size" value={`${solarW.toLocaleString()} W`} sub="+20% buffer" />
          <ResultCard icon={Sun} label="Panels Needed" value={`${numPanels}`} sub={`× ${config.panelWattage}W`} />
          <ResultCard icon={Sun} label="Daily Output" value={`${Math.round(solarProd / 1000)} kWh`} />
          <ResultCard icon={Clock} label="Recharge Time" value={`${rechargeH} hrs`} sub="battery recharge" />
        </div>
      </div>
    </div>
  );
};

export default SystemSizing;
